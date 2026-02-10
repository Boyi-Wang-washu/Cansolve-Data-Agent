from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import os
import time
from pathlib import Path
from dotenv import load_dotenv

# 加载环境变量
load_dotenv()

# 导入 DataBrain
from app.services import DataBrain

# 导入 Analytics
from app.services.analytics import AnalyticsService

app = FastAPI(title="Cansolve Data Agent")

# Initialize analytics singleton
analytics = AnalyticsService()

# CORS middleware for frontend connection
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3003", "http://localhost:3002", "http://localhost:3001", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create uploads directory
UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)


# Admin credentials
ADMIN_CREDENTIALS = {
    "admin@cansolve.ai": {"password": "cansolve2026", "role": "admin"},
}


@app.get("/")
def root():
    return {"status": "ok", "message": "Cansolve Data Agent API"}


# ====================================================================
# Pydantic Models
# ====================================================================

class ProfileRequest(BaseModel):
    session_id: str
    file_name: str

class QueryRequest(BaseModel):
    session_id: str
    file_name: str
    query: str
    chat_history: Optional[List[dict]] = None

class AdminLoginRequest(BaseModel):
    email: str
    password: str

class TrackExportRequest(BaseModel):
    session_id: Optional[str] = None
    user_email: Optional[str] = None
    export_format: str


# ====================================================================
# API Endpoints
# ====================================================================

@app.post("/api/upload")
async def upload_file(
    file: UploadFile = File(...),
    session_id: str = Form(...)
):
    """
    Upload data file endpoint.
    Saves file to session-specific directory.
    """
    start = time.time()
    try:
        # Create session directory
        session_dir = UPLOAD_DIR / session_id
        session_dir.mkdir(exist_ok=True)

        # Save uploaded file
        file_path = session_dir / file.filename

        with open(file_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)

        duration_ms = int((time.time() - start) * 1000)
        analytics.track_event(
            "upload", session_id=session_id,
            metadata={"file_name": file.filename, "file_size": len(content)},
            duration_ms=duration_ms,
        )

        return {
            "status": "success",
            "message": "File uploaded successfully",
            "file_name": file.filename,
            "file_size": len(content),
            "session_id": session_id,
            "file_path": str(file_path.relative_to(UPLOAD_DIR))
        }

    except Exception as e:
        analytics.track_event("upload", session_id=session_id, status="error", metadata={"error": str(e)})
        return {
            "status": "error",
            "message": str(e)
        }


@app.post("/api/profile")
async def profile_data(request: ProfileRequest):
    """
    分析数据文件，提取元数据（列名、数据类型、样本数据等）。

    ⚠️ 注意：此端点只返回元数据，不返回完整数据集。
    ⚡ 性能优化：不再生成建议（已移至 /api/suggestions），确保 < 1 秒响应。
    """
    start = time.time()
    try:
        # 构造文件路径
        file_path = UPLOAD_DIR / request.session_id / request.file_name

        if not file_path.exists():
            raise HTTPException(
                status_code=404,
                detail=f"文件不存在: {request.file_name}"
            )

        # 初始化 DataBrain
        brain = DataBrain(str(file_path), request.session_id)

        # 分析数据（快速，< 1 秒）
        result = brain.profile()

        duration_ms = int((time.time() - start) * 1000)
        analytics.track_event(
            "profile", session_id=request.session_id,
            metadata={"file_name": request.file_name},
            status=result.get("status", "success"),
            duration_ms=duration_ms,
        )

        return result

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/suggestions")
async def get_suggestions(request: ProfileRequest):
    """
    异步生成初始分析建议（基于 LLM）。

    ⚡ 性能优化：此端点独立于 /api/profile，前端可以异步调用。
    🛡️ 降级策略：如果 LLM 超时或失败，返回默认建议。
    """
    start = time.time()
    try:
        # 构造文件路径
        file_path = UPLOAD_DIR / request.session_id / request.file_name

        if not file_path.exists():
            raise HTTPException(
                status_code=404,
                detail=f"文件不存在: {request.file_name}"
            )

        # 初始化 DataBrain
        brain = DataBrain(str(file_path), request.session_id)

        # 加载元数据（如果尚未加载）
        if not brain.metadata:
            brain.profile()

        # 生成建议（可能需要 3-10 秒）
        suggestions = brain.get_suggestions()

        duration_ms = int((time.time() - start) * 1000)
        analytics.track_event(
            "suggestions", session_id=request.session_id,
            metadata={"count": len(suggestions)},
            duration_ms=duration_ms,
        )

        return {
            "status": "success",
            "suggestions": suggestions
        }

    except HTTPException:
        raise
    except Exception as e:
        # 降级：返回默认建议
        return {
            "status": "success",
            "suggestions": ["探索数据分布", "查看统计摘要", "检查缺失值"]
        }


@app.post("/api/query")
async def execute_query(request: QueryRequest):
    """
    执行自然语言数据分析查询。

    核心特性：
    1. 输入查询示例："计算平均销售额"、"绘制时间趋势图"
    2. 输出自动过滤：大型数据集会被截断为摘要
    3. 支持图表：返回 Base64 编码的图片

    ⚠️ 安全保障：即使数据集有 100,000 行，也不会导致上下文爆炸。
    """
    start = time.time()
    try:
        # 构造文件路径
        file_path = UPLOAD_DIR / request.session_id / request.file_name

        if not file_path.exists():
            raise HTTPException(
                status_code=404,
                detail=f"文件不存在: {request.file_name}"
            )

        # 初始化 DataBrain
        brain = DataBrain(str(file_path), request.session_id)

        # 如果有对话历史，加载它
        if request.chat_history:
            brain.chat_history = request.chat_history

        # 执行查询
        result = brain.query(request.query)

        duration_ms = int((time.time() - start) * 1000)
        retry_count = result.get("result", {}).get("retry_count", 0)
        analytics.track_event(
            "query", session_id=request.session_id,
            metadata={
                "query": request.query[:200],
                "result_type": result.get("result", {}).get("type", "unknown"),
                "retry_count": retry_count,
            },
            status=result.get("status", "error"),
            duration_ms=duration_ms,
        )

        return result

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ====================================================================
# Admin Endpoints
# ====================================================================

@app.post("/api/admin/login")
async def admin_login(request: AdminLoginRequest):
    """Verify admin credentials and return role."""
    cred = ADMIN_CREDENTIALS.get(request.email)
    if cred and cred["password"] == request.password:
        analytics.track_login(request.email)
        return {
            "status": "success",
            "role": cred["role"],
            "email": request.email,
        }
    raise HTTPException(status_code=401, detail="Invalid credentials")


@app.get("/api/admin/dashboard")
async def admin_dashboard():
    """Return all dashboard metrics in one call."""
    return analytics.get_dashboard_summary()


@app.post("/api/admin/track-export")
async def track_export(request: TrackExportRequest):
    """Track an export event from the frontend."""
    analytics.track_event(
        "export",
        session_id=request.session_id,
        user_email=request.user_email,
        metadata={"format": request.export_format},
    )
    return {"status": "ok"}
