"""
DataBrain: LLM-Powered Data Analysis Engine with Context Window Protection
==========================================================================

CRITICAL DESIGN PRINCIPLE: "Metadata-Only" Strategy
---------------------------------------------------
The LLM must NEVER see the full dataset. This module ensures:
1. Only metadata (columns, dtypes, sample rows) is sent to the LLM.
2. Execution results are filtered and truncated before being sent back.
3. Large dataframes are automatically summarized to prevent token explosion.

Author: Cansolve Team
Last Updated: 2026-02-05
"""

import os
import io
import json
import base64
import ast
import pandas as pd
import numpy as np
from typing import Dict, Any, Optional, List, Tuple
from pathlib import Path
import matplotlib
matplotlib.use('Agg')  # 非交互式后端
import matplotlib.pyplot as plt
import seaborn as sns
from openai import OpenAI
from dotenv import load_dotenv

# 加载环境变量（关键修复：确保在初始化 client 前加载 .env）
load_dotenv()

# ====================================================================
# CONSTANTS & CONFIGURATION
# ====================================================================

# 最大允许的输出行数（超过此值将被截断）
MAX_OUTPUT_ROWS = 20
# 截断时保留的头部行数
TRUNCATE_HEAD_ROWS = 10
# 采样行数（用于 LLM 上下文 - LLM 只看 3 行）
SAMPLE_ROWS_FOR_LLM = 3
# 预览行数（用于前端显示 - 用户看 20 行）
PREVIEW_ROWS = 20

# ====================================================================
# ReAct Pattern: 自我修复配置
# ====================================================================
# 最大重试次数（代码执行失败时）
MAX_RETRY_ATTEMPTS = 3
# 是否启用详细的错误反馈（开发模式）
# ⚠️ Windows: 设为 False 避免 emoji 编码问题
VERBOSE_ERROR_FEEDBACK = False

# DeepSeek API Configuration
DEEPSEEK_API_KEY = os.getenv("DEEPSEEK_API_KEY", "")
DEEPSEEK_BASE_URL = "https://api.deepseek.com"

# Initialize DeepSeek Client
client = OpenAI(
    api_key=DEEPSEEK_API_KEY,
    base_url=DEEPSEEK_BASE_URL
)


# ====================================================================
# DATA PROFILING: Extract Metadata ONLY
# ====================================================================

def profile_data(file_path: str) -> Dict[str, Any]:
    """
    安全地分析数据文件，提取**仅元数据**，绝不暴露完整数据集。
    
    Args:
        file_path: 上传文件的路径
    
    Returns:
        包含元数据的字典：
        {
            "columns": ["col1", "col2", ...],
            "dtypes": {"col1": "int64", "col2": "object", ...},
            "shape": [rows, cols],
            "sample_data": "markdown表格（仅3行）",
            "summary_stats": "describe()的markdown输出",
            "null_counts": {"col1": 10, "col2": 0, ...}
        }
    """
    try:
        # 检测文件类型并加载
        file_ext = Path(file_path).suffix.lower()
        
        if file_ext == '.csv':
            df = pd.read_csv(file_path)
        elif file_ext in ['.xlsx', '.xls']:
            df = pd.read_excel(file_path)
        elif file_ext == '.json':
            df = pd.read_json(file_path)
        else:
            raise ValueError(f"不支持的文件格式: {file_ext}")
        
        # ===== 提取元数据 =====
        # LLM 只看 3 行（避免 token 浪费）
        sample_for_llm = df.head(SAMPLE_ROWS_FOR_LLM)
        # 用户预览看 20 行（更好的数据感知）
        preview_df = df.head(PREVIEW_ROWS)
        
        # 关键修复：将 NaN 替换为 None（JSON 序列化为 null）
        preview_clean = preview_df.replace({np.nan: None}).to_dict('records')
        
        metadata = {
            "columns": df.columns.tolist(),
            "dtypes": {col: str(dtype) for col, dtype in df.dtypes.items()},
            "shape": df.shape,
            "sample_data": sample_for_llm.to_markdown(index=False),  # LLM 用
            "sample": preview_clean,  # 前端用（20 行）
            "summary_stats": df.describe(include='all').to_markdown(),
            "null_counts": df.isnull().sum().to_dict()
        }
        
        summary = f"已成功加载文件，共 {df.shape[0]} 行 × {df.shape[1]} 列。包含以下字段：{', '.join(df.columns.tolist()[:8])}{'...' if len(df.columns) > 8 else ''}。请问您想分析什么？"

        return {
            "status": "success",
            "metadata": metadata,
            "summary": summary,
            "message": summary
        }
    
    except Exception as e:
        return {
            "status": "error",
            "message": f"❌ 文件分析失败: {str(e)}"
        }


# ====================================================================
# LLM INTERACTION: Generate Initial Suggestions
# ====================================================================

def generate_initial_suggestions(metadata: Dict[str, Any], timeout: int = 15) -> List[str]:
    """
    基于**仅元数据**生成初始分析建议（LLM 不会看到完整数据）。
    
    Args:
        metadata: 从 profile_data() 提取的元数据
        timeout: API 超时时间（秒），默认 15 秒
    
    Returns:
        建议列表，例如：["查看销售额趋势", "按类别分组统计", ...]
    
    ⚡ 性能优化：添加超时保护和降级策略
    """
    try:
        # 构造给 LLM 的元数据提示（严格禁止传递完整数据）
        prompt = f"""
你是一个数据分析专家。用户上传了一个数据文件，请根据**以下元数据**生成 3-5 条分析建议。

**重要约束：**
- 你只能看到元数据，不能看到完整数据。
- 建议应该具体、可执行，例如"绘制销售额的时间趋势图"。

**元数据：**
- 列名: {metadata['columns']}
- 数据类型: {json.dumps(metadata['dtypes'], ensure_ascii=False)}
- 数据维度: {metadata['shape'][0]} 行 × {metadata['shape'][1]} 列
- 样本数据（前3行）:
{metadata['sample_data']}

**统计摘要：**
{metadata['summary_stats']}

**缺失值情况：**
{json.dumps(metadata['null_counts'], ensure_ascii=False)}

请以JSON数组格式返回建议，例如：
["建议1", "建议2", "建议3"]
"""
        
        response = client.chat.completions.create(
            model="deepseek-chat",
            messages=[
                {"role": "system", "content": "你是 Cansolve 数据分析助手。你只能根据元数据生成分析建议，绝不能要求查看完整数据。"},
                {"role": "user", "content": prompt}
            ],
            temperature=0.7,
            max_tokens=500,
            timeout=timeout  # 添加超时保护
        )
        
        # 解析 LLM 响应
        suggestions_text = response.choices[0].message.content.strip()
        
        # 尝试解析为 JSON 数组
        try:
            suggestions = json.loads(suggestions_text)
            if isinstance(suggestions, list):
                return suggestions[:5]  # 最多返回5条
        except json.JSONDecodeError:
            # 如果不是有效 JSON，按行分割
            suggestions = [line.strip('- ').strip() for line in suggestions_text.split('\n') if line.strip()]
            return suggestions[:5]
        
        return ["数据已加载，请输入分析需求"]
    
    except Exception as e:
        print(f"⚠️ 生成建议失败: {str(e)}")
        return ["探索数据分布", "查看统计摘要", "检查缺失值"]


# ====================================================================
# CODE SANITIZATION: Remove JavaScript from ECharts configs
# ====================================================================

import re

def _sanitize_js_in_code(code: str) -> str:
    """
    清洗 LLM 生成代码中混入的 JavaScript 函数。

    LLM 有时会在 ECharts option 的 formatter/label 等字段中写入 JS 函数，
    这在 Python 中会导致 SyntaxError。此函数将这些 JS 函数替换为安全的占位值。
    """
    # Pattern 1: "formatter": "function(params){ ... }" 或 'function(params){ ... }'
    # 匹配被引号包裹的 JS function 字符串
    code = re.sub(
        r'''(["'])function\s*\(.*?\)\s*\{.*?\}\1''',
        'None',
        code,
        flags=re.DOTALL
    )

    # Pattern 2: 未被引号包裹的 JS function（直接作为值）
    # 例如 "formatter": function(params) { ... }
    code = re.sub(
        r':\s*function\s*\(.*?\)\s*\{[^}]*(?:\{[^}]*\}[^}]*)*\}',
        ': None',
        code,
        flags=re.DOTALL
    )

    # Pattern 3: JS 箭头函数 (params) => { ... } 或 (params) => "..."
    code = re.sub(
        r':\s*\(.*?\)\s*=>\s*\{[^}]*(?:\{[^}]*\}[^}]*)*\}',
        ': None',
        code,
        flags=re.DOTALL
    )
    code = re.sub(
        r':\s*\(.*?\)\s*=>\s*["\'].*?["\']',
        ': None',
        code,
        flags=re.DOTALL
    )

    return code


# ====================================================================
# CODE VALIDATION: AST Syntax Check (Phase 1.2)
# ====================================================================

def _validate_code_syntax(code: str) -> Tuple[bool, str]:
    """
    **Phase 1.2: AST 语法检查**
    
    在执行前检查代码语法，提前捕获 SyntaxError。
    
    Args:
        code: 待检查的 Python 代码
    
    Returns:
        (is_valid, error_message)
        - is_valid: True 表示语法正确
        - error_message: 如果语法错误，返回具体错误信息
    
    示例:
        >>> _validate_code_syntax("result = df['Close'].mean()")
        (True, "")
        >>> _validate_code_syntax("result = df['Close'")
        (False, "第1行语法错误: unterminated string literal")
    """
    try:
        ast.parse(code)
        return True, ""
    except SyntaxError as e:
        error_msg = f"第 {e.lineno} 行语法错误: {e.msg}"
        if e.text:
            error_msg += f"\n问题代码: {e.text.strip()}"
        return False, error_msg
    except Exception as e:
        return False, f"代码验证失败: {str(e)}"


# ====================================================================
# CODE EXECUTION: Safe Sandbox with Output Filtering
# ====================================================================

def execute_user_query(
    query: str,
    file_path: str,
    session_id: str,
    chat_history: Optional[List[Dict[str, str]]] = None
) -> Dict[str, Any]:
    """
    执行用户的数据分析查询，带有**严格的输出过滤机制**。
    
    关键安全措施：
    1. LLM 系统提示明确告知：你看不到完整数据，只能根据列信息编写代码。
    2. 执行结果会被自动过滤：
       - 图表 -> Base64 编码
       - 数字/文本 -> 直接返回
       - DataFrame/List -> 如果超过 MAX_OUTPUT_ROWS，自动截断为 head(10) + describe()
    
    Args:
        query: 用户的自然语言查询
        file_path: 数据文件路径
        session_id: 会话ID
        chat_history: 对话历史（可选）
    
    Returns:
        {
            "status": "success" | "error",
            "result": {
                "type": "text" | "dataframe" | "chart",
                "data": "实际数据（已过滤）",
                "code": "生成的Python代码"
            }
        }
    """
    try:
        # Step 1: 加载数据到内存
        file_ext = Path(file_path).suffix.lower()
        if file_ext == '.csv':
            df = pd.read_csv(file_path)
        elif file_ext in ['.xlsx', '.xls']:
            df = pd.read_excel(file_path)
        elif file_ext == '.json':
            df = pd.read_json(file_path)
        else:
            raise ValueError(f"不支持的文件格式: {file_ext}")
        
        # Step 2: 提取元数据（仅用于 LLM 提示）
        metadata_prompt = f"""
**数据集元数据（你无法看到完整数据，只有这些信息）：**
- 列名: {df.columns.tolist()}
- 数据类型: {df.dtypes.to_dict()}
- 数据维度: {df.shape[0]} 行 × {df.shape[1]} 列
- 样本数据（前3行）:
{df.head(3).to_markdown(index=False)}
"""
        
        # Step 3: 构造 LLM 提示（ECharts + 分析报告策略）
        system_prompt = f"""
你是 Cansolve 的数据分析引擎。你的任务是根据用户需求生成 Python 代码，代码必须输出一个包含 ECharts 图表配置和分析报告的 JSON 结构。

**执行环境：**
- 数据已加载到变量 `df`（pandas.DataFrame）
- 可用库：pandas (pd), numpy (np), json
- **禁止使用** matplotlib / seaborn / plt（我们使用 ECharts 前端渲染）

**关键约束：**
1. 你无法看到完整数据，只能根据列名和数据类型编写代码
2. **绝对禁止** print(df)、df.to_string()
3. 代码最后一行必须是 `result = {{...}}`，返回一个字典

**⚠️ 输出格式（极其重要！）：**
代码最后必须赋值 `result` 为以下格式的字典：

```
result = {{
    "charts": [
        {{
            "title": "图表标题",
            "chart_type": "line",  # line / bar / pie / scatter / heatmap / candlestick / radar
            "echarts_option": {{
                # 标准 ECharts option 对象（JSON 兼容）
                "title": {{"text": "图表标题", "left": "center"}},
                "tooltip": {{"trigger": "axis"}},
                "xAxis": {{"type": "category", "data": [...]}},
                "yAxis": {{"type": "value"}},
                "series": [
                    {{
                        "name": "系列名",
                        "type": "line",  # 必须与 chart_type 一致
                        "data": [...],
                        "smooth": True
                    }}
                ]
            }}
        }}
    ],
    "report": "# 分析报告标题\\n\\n## 一、数据概况\\n...\\n## 二、分析发现\\n...\\n## 三、结论\\n..."
}}
```

**⚠️ 常见错误规避（极其重要！）：**
1. **列名严格匹配**：使用元数据中提供的列名，区分大小写
2. **字符串引号配对**：确保所有字符串有正确的开始和结束引号
3. **数据序列化**：ECharts data 数组的值必须是 JSON 兼容的（数字或字符串）
   - 正确：data = df['Close'].tolist()
   - 错误：data = df['Close']（Series 不能 JSON 序列化）
4. **NaN 处理**：在 tolist() 前用 .fillna(0) 或 .dropna() 清理 NaN
   - 正确：data = df['Close'].fillna(0).tolist()
5. **日期处理**：日期列需要转为字符串
   - 正确：dates = df['Date'].astype(str).tolist()
6. **数据量控制**：如果数据超过 500 条，适当采样或聚合（避免前端渲染过慢）
7. **🚫 绝对禁止在 echarts_option 中使用 JavaScript 函数/代码！🚫**
   这是 Python 代码，不是 JavaScript！echarts_option 必须是纯 Python 字典，所有值只能是字符串、数字、列表、字典、布尔值、None。
   - **禁止**：`"formatter": "function(params){{ ... }}"` ← 这会导致 Python 语法错误
   - **禁止**：任何包含 `function`、`let`、`var`、`const`、`=>` 的字符串
   - **禁止**：`"tooltip": {{"formatter": JS_FUNCTION}}` ← 绝对不行
   - **正确**：`"tooltip": {{"trigger": "axis"}}` ← 使用 ECharts 内置声明式配置
   - **正确**：`"tooltip": {{"trigger": "axis", "valueFormatter": "{{c}} 元"}}` ← 简单模板字符串（不含 JS 函数）
   - 如果需要格式化，使用 ECharts 声明式配置（trigger、axisPointer 等），不要写 JS formatter

**report 字段格式：**
- 使用 Markdown 格式
- 包含：数据概况、分析发现、关键指标、建议等
- 由你根据用户需求和数据特征自由发挥
- 用中文撰写
- 语气专业、简洁

**正确示例 1（趋势分析）：**
dates = df['Date'].astype(str).tolist()
close_prices = df['Close'].fillna(0).round(2).tolist()
avg_price = df['Close'].mean()
max_price = df['Close'].max()
min_price = df['Close'].min()

result = {{
    "charts": [
        {{
            "title": "股价趋势图",
            "chart_type": "line",
            "echarts_option": {{
                "title": {{"text": "股价走势趋势", "left": "center", "textStyle": {{"fontSize": 16}}}},
                "tooltip": {{"trigger": "axis"}},
                "grid": {{"left": "3%", "right": "4%", "bottom": "3%", "containLabel": True}},
                "xAxis": {{"type": "category", "data": dates, "axisLabel": {{"rotate": 45}}}},
                "yAxis": {{"type": "value", "name": "Price"}},
                "series": [{{
                    "name": "Close",
                    "type": "line",
                    "data": close_prices,
                    "smooth": True,
                    "lineStyle": {{"width": 2}},
                    "areaStyle": {{"opacity": 0.1}}
                }}]
            }}
        }}
    ],
    "report": f"# 股价趋势分析报告\\n\\n## 一、数据概况\\n- 数据点：{{len(dates)}} 条\\n- 时间范围：{{dates[0]}} ~ {{dates[-1]}}\\n\\n## 二、关键指标\\n- 平均价格：{{avg_price:.2f}}\\n- 最高价格：{{max_price:.2f}}\\n- 最低价格：{{min_price:.2f}}\\n\\n## 三、趋势分析\\n根据数据显示，股价整体呈现一定的波动趋势。"
}}

**正确示例 2（分布分析）：**
volume_data = df['Volume'].fillna(0).astype(float).tolist()
bins = pd.cut(df['Volume'], bins=20).value_counts().sort_index()
bin_labels = [str(x) for x in bins.index.tolist()]
bin_values = bins.values.tolist()

result = {{
    "charts": [
        {{
            "title": "成交量分布",
            "chart_type": "bar",
            "echarts_option": {{
                "title": {{"text": "成交量分布直方图", "left": "center"}},
                "tooltip": {{"trigger": "axis"}},
                "xAxis": {{"type": "category", "data": bin_labels, "axisLabel": {{"rotate": 45}}}},
                "yAxis": {{"type": "value", "name": "频次"}},
                "series": [{{
                    "type": "bar",
                    "data": bin_values,
                    "itemStyle": {{"borderRadius": [4, 4, 0, 0]}}
                }}]
            }}
        }}
    ],
    "report": "# 成交量分布分析\\n\\n..."
}}

**可以生成多个图表：** 在 charts 数组中添加多个对象即可。
"""
        
        # 构造对话历史
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": f"{metadata_prompt}\n\n**用户查询：**\n{query}"}
        ]
        
        if chat_history:
            for msg in chat_history[-5:]:  # 只保留最近5轮对话
                messages.insert(-1, msg)
        
        # Step 4: ReAct Pattern - 生成代码 + 自动重试循环
        error_feedback = ""
        last_error_type = None
        
        for attempt in range(MAX_RETRY_ATTEMPTS + 1):
            try:
                # 如果有错误反馈，更新用户查询以包含错误信息
                if error_feedback:
                    correction_prompt = f"""
**⚠️ 上次代码执行失败，请根据错误信息修正代码：**

**错误类型：** {last_error_type}
**错误信息：**
{error_feedback}

**可用列名（请严格匹配）：** {df.columns.tolist()}
**数据类型：** {dict(df.dtypes)}

**原始需求：** {query}

**修正要求：**
- 只返回纯 Python 代码，不要解释
- echarts_option 必须是纯 Python 字典（字符串、数字、列表、布尔值、None）
- 🚫 绝对禁止在 echarts_option 中写入 JavaScript 函数、function、let、var、const、箭头函数 =>
- tooltip 使用 {{"trigger": "axis"}} 即可，不要写 formatter 函数
"""
                    messages[-1] = {"role": "user", "content": correction_prompt}
                
                # 调用 LLM 生成代码
                if VERBOSE_ERROR_FEEDBACK and attempt > 0:
                    print(f"🔄 第 {attempt + 1} 次尝试生成代码...")
                
                response = client.chat.completions.create(
                    model="deepseek-chat",
                    messages=messages,
                    temperature=0.3,
                    max_tokens=8192
                )
                
                generated_code = response.choices[0].message.content.strip()
                
                # 清理代码（移除 markdown 语法）
                if "```python" in generated_code:
                    generated_code = generated_code.split("```python")[1].split("```")[0].strip()
                elif "```" in generated_code:
                    generated_code = generated_code.split("```")[1].split("```")[0].strip()
                
                # Phase 1.1.5: 清洗混入的 JavaScript 代码
                generated_code = _sanitize_js_in_code(generated_code)

                if VERBOSE_ERROR_FEEDBACK:
                    print(f"📝 生成的代码：\n{generated_code}\n")

                # Phase 1.2: AST 语法检查
                is_valid, syntax_error = _validate_code_syntax(generated_code)
                if not is_valid:
                    if attempt < MAX_RETRY_ATTEMPTS:
                        error_feedback = f"语法错误：{syntax_error}"
                        last_error_type = "SyntaxError"
                        if VERBOSE_ERROR_FEEDBACK:
                            print(f"❌ 语法检查失败：{syntax_error}，准备重试...")
                        continue
                    else:
                        # 最后一次尝试也失败了
                        return {
                            "status": "error",
                            "result": {
                                "type": "error",
                                "data": f"❌ 代码生成失败（语法错误）：{syntax_error}\n\n请尝试用更简单的方式描述需求。"
                            }
                        }
                
                # Phase 1.1: 执行代码（带错误捕获）
                execution_result = _execute_code_safely(generated_code, df)
                
                # 检查是否执行成功
                if execution_result.get("type") == "error":
                    if attempt < MAX_RETRY_ATTEMPTS:
                        # 提取错误信息，准备重试
                        error_feedback = execution_result.get("data", "未知错误")
                        last_error_type = _extract_error_type(error_feedback)
                        
                        if VERBOSE_ERROR_FEEDBACK:
                            print(f"❌ 执行失败：{error_feedback}，准备重试...")
                        continue
                    else:
                        # 最后一次尝试也失败了，返回友好的错误消息
                        return {
                            "status": "error",
                            "result": {
                                "type": "error",
                                "data": f"❌ 抱歉，代码执行失败。已尝试 {MAX_RETRY_ATTEMPTS + 1} 次但未能解决问题。\n\n可能原因：\n- 数据格式与预期不符\n- 列名或数据类型不匹配\n\n请尝试换一种方式描述需求，或提供更多上下文。"
                            }
                        }
                
                # 成功！返回结果
                success_message = f"✅ 代码执行成功"
                if attempt > 0:
                    success_message += f"（经过 {attempt} 次自动修正）"
                
                if VERBOSE_ERROR_FEEDBACK and attempt > 0:
                    print(success_message)
                
                return {
                    "status": "success",
                    "result": {
                        **execution_result,
                        "code": generated_code,
                        "retry_count": attempt,
                    }
                }
            
            except Exception as e:
                if attempt < MAX_RETRY_ATTEMPTS:
                    error_feedback = f"系统错误: {str(e)}"
                    last_error_type = type(e).__name__
                    if VERBOSE_ERROR_FEEDBACK:
                        print(f"❌ 系统异常：{str(e)}，准备重试...")
                    continue
                else:
                    return {
                        "status": "error",
                        "result": {
                            "type": "error",
                            "data": f"❌ 系统错误：{str(e)}"
                        }
                    }
    
    except Exception as e:
        return {
            "status": "error",
            "result": {
                "type": "error",
                "data": f"❌ 执行失败: {str(e)}"
            }
        }


def _extract_error_type(error_message: str) -> str:
    """从错误消息中提取错误类型（用于ReAct反馈）"""
    if "KeyError" in error_message:
        return "KeyError (列名不存在)"
    elif "TypeError" in error_message:
        return "TypeError (数据类型不匹配)"
    elif "ValueError" in error_message:
        return "ValueError (值错误)"
    elif "AttributeError" in error_message:
        return "AttributeError (属性不存在)"
    elif "IndexError" in error_message:
        return "IndexError (索引错误)"
    else:
        return "RuntimeError"


def _execute_code_safely(code: str, df: pd.DataFrame) -> Dict[str, Any]:
    """
    **核心过滤器：** 在隔离环境中执行代码，并对输出进行智能截断。
    
    Args:
        code: 待执行的 Python 代码
        df: 数据框对象
    
    Returns:
        {
            "type": "text" | "dataframe" | "chart",
            "data": "过滤后的输出"
        }
    """
    # 创建隔离的执行环境
    exec_globals = {
        "df": df,
        "pd": pd,
        "np": np,
        "plt": plt,
        "sns": sns,
        "result": None  # 用户代码应该将结果赋值给 result
    }
    
    try:
        # 执行代码
        exec(code, exec_globals)
        
        result = exec_globals.get("result")
        
        # ===== 输出类型判断与过滤 =====
        
        # Case 0 (NEW): 分析结果（包含 ECharts + 报告）
        if isinstance(result, dict) and "charts" in result:
            # 清理 charts 中的 NaN/Infinity 值
            charts = result.get("charts", [])
            for chart in charts:
                echarts_opt = chart.get("echarts_option", {})
                # 递归清理 NaN
                chart["echarts_option"] = _sanitize_for_json(echarts_opt)
            
            return {
                "type": "analysis",
                "charts": charts,
                "report": result.get("report", ""),
                "data": result.get("report", "")  # 兼容旧前端
            }
        
        # Case 1: 图表对象 (matplotlib fallback)
        if _is_plot_generated():
            chart_b64 = _capture_plot_as_base64()
            plt.close('all')  # 清理
            return {
                "type": "chart",
                "data": chart_b64
            }
        
        # Case 2: DataFrame
        if isinstance(result, pd.DataFrame):
            return _filter_dataframe_output(result)
        
        # Case 3: Series
        if isinstance(result, pd.Series):
            return _filter_series_output(result)
        
        # Case 4: 数字或简单文本
        if isinstance(result, (int, float, str, bool, type(None))):
            return {
                "type": "text",
                "data": str(result)
            }
        
        # Case 5: 列表或字典
        if isinstance(result, (list, dict)):
            # 检查长度，如果太大则截断
            if isinstance(result, list) and len(result) > MAX_OUTPUT_ROWS:
                truncated = result[:TRUNCATE_HEAD_ROWS]
                return {
                    "type": "text",
                    "data": f"结果（已截断前 {TRUNCATE_HEAD_ROWS} 项，共 {len(result)} 项）:\n{json.dumps(truncated, ensure_ascii=False, indent=2)}\n..."
                }
            return {
                "type": "text",
                "data": json.dumps(result, ensure_ascii=False, indent=2)
            }
        
        # Default: 转为字符串
        return {
            "type": "text",
            "data": str(result) if result is not None else "✅ 代码执行成功（无输出）"
        }
    
    except KeyError as e:
        # 列名不存在的错误 - 提供详细反馈
        return {
            "type": "error",
            "data": f"KeyError: 列 {e} 不存在。\n可用列名: {df.columns.tolist()}"
        }
    except TypeError as e:
        return {
            "type": "error",
            "data": f"TypeError: 数据类型不匹配 - {str(e)}"
        }
    except ValueError as e:
        return {
            "type": "error",
            "data": f"ValueError: 值错误 - {str(e)}"
        }
    except AttributeError as e:
        return {
            "type": "error",
            "data": f"AttributeError: 属性不存在 - {str(e)}"
        }
    except Exception as e:
        # 通用错误
        error_type = type(e).__name__
        return {
            "type": "error",
            "data": f"{error_type}: {str(e)}"
        }


# ====================================================================
# OUTPUT FILTERING HELPERS
# ====================================================================

def _filter_dataframe_output(df: pd.DataFrame) -> Dict[str, Any]:
    """
    **关键过滤器：** 如果 DataFrame 过大，自动截断为 head(10) + describe()。
    
    防止 10,000 行数据进入 LLM 上下文。
    """
    row_count = len(df)
    
    if row_count <= MAX_OUTPUT_ROWS:
        # 小数据集：直接返回 markdown
        return {
            "type": "dataframe",
            "data": df.to_markdown(index=False),
            "row_count": row_count
        }
    else:
        # 大数据集：截断 + 摘要
        head_preview = df.head(TRUNCATE_HEAD_ROWS).to_markdown(index=False)
        summary_stats = df.describe().to_markdown()
        
        truncated_message = f"""
**⚠️ 数据集过大（共 {row_count} 行），已自动截断为前 {TRUNCATE_HEAD_ROWS} 行 + 统计摘要：**

### 前 {TRUNCATE_HEAD_ROWS} 行预览:
{head_preview}

### 统计摘要:
{summary_stats}

**提示:** 如果需要查看更多数据，请使用筛选条件（例如 `df[df['column'] > 100]`）。
"""
        
        return {
            "type": "dataframe",
            "data": truncated_message,
            "row_count": row_count,
            "truncated": True
        }


def _filter_series_output(series: pd.Series) -> Dict[str, Any]:
    """过滤 Series 输出（类似 DataFrame 的逻辑）。"""
    length = len(series)
    
    if length <= MAX_OUTPUT_ROWS:
        return {
            "type": "text",
            "data": series.to_markdown()
        }
    else:
        head_preview = series.head(TRUNCATE_HEAD_ROWS).to_markdown()
        return {
            "type": "text",
            "data": f"**结果（已截断前 {TRUNCATE_HEAD_ROWS} 项，共 {length} 项）：**\n{head_preview}\n..."
        }


def _sanitize_for_json(obj):
    """递归清理 Python 对象中的 NaN/Infinity，使其 JSON 兼容。"""
    if isinstance(obj, dict):
        return {k: _sanitize_for_json(v) for k, v in obj.items()}
    elif isinstance(obj, list):
        return [_sanitize_for_json(item) for item in obj]
    elif isinstance(obj, float):
        if np.isnan(obj) or np.isinf(obj):
            return None
        return obj
    elif isinstance(obj, (np.integer,)):
        return int(obj)
    elif isinstance(obj, (np.floating,)):
        if np.isnan(obj) or np.isinf(obj):
            return None
        return float(obj)
    elif isinstance(obj, np.ndarray):
        return _sanitize_for_json(obj.tolist())
    elif isinstance(obj, (np.bool_,)):
        return bool(obj)
    return obj


def _is_plot_generated() -> bool:
    """检测当前是否有生成的图表对象。"""
    return len(plt.get_fignums()) > 0


def _capture_plot_as_base64() -> str:
    """捕获当前 matplotlib 图表并转为 Base64 编码字符串。"""
    buf = io.BytesIO()
    plt.savefig(buf, format='png', dpi=100, bbox_inches='tight', transparent=True)
    buf.seek(0)
    img_b64 = base64.b64encode(buf.read()).decode('utf-8')
    buf.close()
    return img_b64


# ====================================================================
# MAIN API FACADE
# ====================================================================

class DataBrain:
    """
    数据分析大脑的主入口类（Facade 模式）。
    
    使用方式：
    >>> brain = DataBrain(file_path, session_id)
    >>> profile = brain.profile()
    >>> suggestions = brain.get_suggestions()
    >>> result = brain.query("计算平均销售额")
    """
    
    def __init__(self, file_path: str, session_id: str):
        self.file_path = file_path
        self.session_id = session_id
        self.metadata = None
        self.chat_history = []
    
    def profile(self) -> Dict[str, Any]:
        """分析数据文件，提取元数据。"""
        result = profile_data(self.file_path)
        if result["status"] == "success":
            self.metadata = result["metadata"]
        return result
    
    def get_suggestions(self) -> List[str]:
        """基于元数据生成初始分析建议。"""
        if not self.metadata:
            self.profile()
        return generate_initial_suggestions(self.metadata)
    
    def query(self, user_query: str) -> Dict[str, Any]:
        """执行用户的自然语言查询。"""
        result = execute_user_query(
            query=user_query,
            file_path=self.file_path,
            session_id=self.session_id,
            chat_history=self.chat_history
        )
        
        # 更新对话历史（仅保留元数据，不保留完整结果）
        self.chat_history.append({
            "role": "user",
            "content": user_query
        })
        
        if result["status"] == "success":
            # 只保留摘要，不保留完整输出
            summary = f"✅ 已执行：{result['result']['type']} 类型的输出"
            self.chat_history.append({
                "role": "assistant",
                "content": summary
            })
        
        return result
