# DataBrain Service Documentation

## 📋 概述

`DataBrain` 是 Cansolve 的核心数据分析引擎，采用**"元数据优先"**策略防止上下文窗口爆炸。

## 🎯 核心设计原则

### 1. 元数据优先策略
LLM **绝不会看到完整数据集**，只会接收：
- 列名和数据类型
- 数据形状 (rows × cols)
- 前 3 行样本数据
- 统计摘要 (`describe()`)
- 缺失值统计

### 2. 输出过滤机制
执行用户查询后，输出会被自动过滤：

| 输出类型 | 处理方式 |
|---------|---------|
| 图表 (matplotlib) | Base64 编码字符串 |
| 小型 DataFrame (≤20 行) | 完整 Markdown 表格 |
| 大型 DataFrame (>20 行) | `head(10)` + `describe()` 摘要 |
| 数字/文本 | 直接返回 |
| 列表/字典 | JSON 格式（超过 20 项则截断） |

## 🚀 使用示例

### 基础用法

```python
from app.services import DataBrain

# 初始化
brain = DataBrain(
    file_path="uploads/session-123/data.csv",
    session_id="session-123"
)

# 1. 分析数据文件（提取元数据）
profile_result = brain.profile()
print(profile_result["metadata"])

# 2. 获取 AI 生成的分析建议
suggestions = brain.get_suggestions()
# Output: ["查看销售额趋势", "按类别统计", ...]

# 3. 执行自然语言查询
result = brain.query("计算每月的平均销售额")
print(result["result"]["type"])  # "text" | "dataframe" | "chart"
print(result["result"]["data"])  # 过滤后的输出
```

### FastAPI 集成示例

```python
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from app.services import DataBrain

app = FastAPI()

class QueryRequest(BaseModel):
    session_id: str
    query: str

@app.post("/api/analyze")
async def analyze_data(request: QueryRequest):
    """
    执行数据分析查询
    """
    file_path = f"uploads/{request.session_id}/uploaded_file.csv"
    
    try:
        brain = DataBrain(file_path, request.session_id)
        
        # 首次请求时分析文件
        if not brain.metadata:
            brain.profile()
        
        # 执行查询
        result = brain.query(request.query)
        
        return result
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
```

## ⚙️ 配置

确保在 `.env` 文件中设置 DeepSeek API Key：

```bash
DEEPSEEK_API_KEY=sk-your-api-key-here
```

## 🔒 安全特性

1. **沙箱执行**: 代码在隔离的 `exec()` 环境中运行
2. **输出限制**: 自动截断大型输出
3. **元数据隔离**: LLM 无法访问原始数据
4. **对话历史管理**: 仅保留最近 5 轮对话摘要

## 📊 支持的文件格式

- CSV (`.csv`)
- Excel (`.xlsx`, `.xls`)
- JSON (`.json`)

## 🧪 测试建议

使用不同规模的数据集测试：
- 小数据集 (< 100 行): 验证基础功能
- 中等数据集 (1,000 - 10,000 行): 验证截断逻辑
- 大数据集 (> 100,000 行): 验证性能和内存使用

## 🎓 技术细节

### 为什么是"元数据优先"？

假设用户上传一个 100,000 行的 Excel 文件：

❌ **错误做法**:
```python
# 将完整数据发送给 LLM
prompt = f"这是数据：\n{df.to_string()}"
# 结果: 上下文窗口爆炸，API 调用失败
```

✅ **正确做法**:
```python
# 仅发送元数据
metadata = {
    "columns": ["date", "sales", "region"],
    "shape": (100000, 3),
    "sample": df.head(3).to_markdown()
}
prompt = f"根据这些元数据生成代码：\n{metadata}"
# 结果: LLM 可以基于列信息编写 `df.groupby('region')['sales'].sum()` 等代码
```

### 执行流程

```
用户查询 → LLM (仅元数据) → 生成 Python 代码
                                    ↓
                              exec(code, df)
                                    ↓
                              结果过滤器
                                    ↓
                  大 DataFrame? → 截断为 head(10) + describe()
                  图表? → Base64 编码
                  小数据? → 直接返回
                                    ↓
                              返回给前端
```

## 📝 贡献指南

修改此模块时，请确保：
1. 所有 LLM 提示中**绝不包含完整数据**
2. 新增的输出类型必须实现过滤逻辑
3. 保持 `MAX_OUTPUT_ROWS = 20` 的限制
4. 添加相应的单元测试
