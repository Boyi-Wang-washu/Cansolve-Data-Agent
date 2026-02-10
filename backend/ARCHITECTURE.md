# 🏗️ DataBrain 架构设计文档

## 🎯 核心问题

**用户上传一个 100,000 行的 Excel 文件，如何让 LLM 分析它而不导致上下文窗口爆炸？**

## ❌ 错误方案（上下文爆炸）

```python
# 致命错误：将完整数据发送给 LLM
df = pd.read_csv("large_data.csv")  # 100,000 行
prompt = f"分析这个数据：\n{df.to_string()}"

# 结果：
# - Token 数量: ~500,000+ tokens
# - API 调用: ❌ 失败 (Context length exceeded)
# - 成本: 💸 如果成功，费用极高
```

## ✅ 正确方案（元数据优先）

### 架构图

```
┌─────────────────────────────────────────────────────────────────┐
│                         用户上传文件                              │
│                    (data.csv - 100,000 行)                       │
└─────────────────────┬───────────────────────────────────────────┘
                      │
                      ▼
          ┌─────────────────────────┐
          │   profile_data()        │
          │   提取元数据             │
          └───────────┬─────────────┘
                      │
                      ▼
          ┌─────────────────────────┐
          │   元数据（仅 ~500 tokens）│
          │   • columns: [...]       │
          │   • dtypes: {...}        │
          │   • shape: (100000, 10)  │
          │   • sample: head(3)      │
          │   • describe()           │
          └───────────┬─────────────┘
                      │
                      ▼
          ┌─────────────────────────┐
          │   DeepSeek V3 LLM       │◄─── 元数据提示（~500 tokens）
          │   生成 Python 代码       │
          └───────────┬─────────────┘
                      │
                      ▼
          ┌─────────────────────────┐
          │   生成的代码：            │
          │   df.groupby('region')  │
          │      ['sales'].mean()   │
          └───────────┬─────────────┘
                      │
                      ▼
          ┌─────────────────────────┐
          │   exec() 执行代码        │
          │   • 输入: 完整 df        │◄─── 完整数据（100,000 行）
          │   • 输出: result         │     仅在本地执行，不发送给 LLM
          └───────────┬─────────────┘
                      │
                      ▼
          ┌─────────────────────────┐
          │   输出过滤器             │
          │   _filter_dataframe()   │
          └───────────┬─────────────┘
                      │
         ┌────────────┴─────────────┐
         │                          │
         ▼                          ▼
   len(result) > 20?          len(result) ≤ 20?
         │                          │
         ▼                          ▼
   ┌─────────────┐           ┌─────────────┐
   │ 截断输出     │           │ 完整输出     │
   │ head(10)    │           │ to_markdown()│
   │ + describe()│           └──────┬──────┘
   └──────┬──────┘                  │
          │                          │
          └──────────┬───────────────┘
                     │
                     ▼
          ┌─────────────────────────┐
          │   返回给前端（~1000 tokens）│
          │   • type: "dataframe"    │
          │   • data: "截断后的数据"   │
          │   • truncated: true      │
          └─────────────────────────┘
```

### 关键设计原则

#### 1. 三阶段隔离

| 阶段 | 数据暴露范围 | Token 消耗 |
|-----|------------|-----------|
| **阶段 1: 元数据提取** | LLM 看到：列名、类型、3 行样本 | ~500 tokens |
| **阶段 2: 代码执行** | Python 引擎处理完整数据 | 0 tokens (本地) |
| **阶段 3: 结果过滤** | LLM 看到：截断后的结果 | ~1000 tokens |

#### 2. 输出过滤决策树

```
result = exec(code, df)
         │
         ▼
  ┌──────────────┐
  │ 类型判断      │
  └──┬───────────┘
     │
     ├─ matplotlib.Figure?
     │  └─> 转为 Base64 (图片，~20KB)
     │
     ├─ pd.DataFrame?
     │  └─> len(df) > 20?
     │      ├─ Yes: head(10) + describe()
     │      └─ No: 完整 markdown
     │
     ├─ pd.Series?
     │  └─> len(series) > 20?
     │      ├─ Yes: head(10) + "..."
     │      └─ No: 完整输出
     │
     ├─ list/dict?
     │  └─> len > 20?
     │      ├─ Yes: 截断前 10 项
     │      └─ No: JSON 格式
     │
     └─ int/float/str?
        └─> 直接返回
```

## 🔬 技术实现细节

### 1. 元数据提取（`profile_data`）

```python
def profile_data(file_path: str) -> Dict:
    df = pd.read_csv(file_path)  # 可能是 100,000 行
    
    # ⚠️ 关键：只提取摘要信息
    metadata = {
        "columns": df.columns.tolist(),        # ~10 列
        "dtypes": df.dtypes.to_dict(),         # ~10 项
        "shape": df.shape,                     # (100000, 10)
        "sample_data": df.head(3).to_markdown(),  # 仅 3 行！
        "summary_stats": df.describe().to_markdown(),  # 统计摘要
        "null_counts": df.isnull().sum().to_dict()
    }
    
    # Token 估算:
    # columns: ~50 tokens
    # dtypes: ~50 tokens
    # sample_data: ~200 tokens (3 行)
    # summary_stats: ~150 tokens
    # null_counts: ~50 tokens
    # 总计: ~500 tokens
    
    return metadata
```

### 2. LLM 提示模板（`execute_user_query`）

```python
system_prompt = """
你是数据分析代码生成引擎。

**关键约束：**
1. 数据已加载到变量 `df`（pandas.DataFrame）
2. **你无法看到完整数据，只能根据列名和类型编写代码**
3. **绝对禁止** print(df) 或 df.to_string()
4. 使用 `result = ...` 返回结果

**你看到的数据信息：**
- 列名: ['date', 'sales', 'region', 'quantity']
- 数据类型: {'date': 'object', 'sales': 'float64', ...}
- 数据维度: 100000 行 × 4 列
- 样本（前3行）:
  | date       | sales  | region | quantity |
  |------------|--------|--------|----------|
  | 2023-01-01 | 1234.5 | A      | 10       |
  | 2023-01-02 | 2345.6 | B      | 20       |
  | 2023-01-03 | 3456.7 | A      | 15       |
"""

user_query = "计算每个地区的总销售额"

# LLM 生成:
# result = df.groupby('region')['sales'].sum()

# Token 消耗:
# - System Prompt: ~300 tokens
# - 元数据: ~500 tokens
# - 用户查询: ~20 tokens
# 总计: ~820 tokens
```

### 3. 代码执行（`_execute_code_safely`）

```python
def _execute_code_safely(code: str, df: pd.DataFrame):
    exec_globals = {
        "df": df,  # ← 完整数据（100,000 行）在这里
        "pd": pd,
        "np": np,
        "plt": plt,
        "result": None
    }
    
    exec(code, exec_globals)  # 本地执行，不涉及 API 调用
    
    result = exec_globals["result"]
    
    # 示例结果:
    # region
    # A    1234567.89
    # B    2345678.90
    # C    3456789.01
    # Name: sales, dtype: float64
    
    # 如果这是一个 100,000 行的 DataFrame，
    # 则会被 _filter_dataframe_output 截断
```

### 4. 输出过滤（`_filter_dataframe_output`）

```python
def _filter_dataframe_output(df: pd.DataFrame):
    if len(df) <= 20:
        return {"type": "dataframe", "data": df.to_markdown()}
    
    # 大数据集：强制截断
    head = df.head(10).to_markdown()
    stats = df.describe().to_markdown()
    
    message = f"""
**⚠️ 数据集过大（{len(df)} 行），已截断**

前 10 行:
{head}

统计摘要:
{stats}
"""
    
    return {
        "type": "dataframe",
        "data": message,
        "truncated": True
    }
```

## 📊 性能分析

### 场景 1: 小数据集（100 行）

```
元数据提取: ~500 tokens
代码生成: ~800 tokens
结果返回: ~300 tokens (完整数据)
─────────────────────────
总 Token 消耗: ~1600 tokens
API 调用次数: 1 次
```

### 场景 2: 大数据集（100,000 行）

```
元数据提取: ~500 tokens (与数据大小无关！)
代码生成: ~800 tokens
结果返回: ~1000 tokens (截断后)
─────────────────────────
总 Token 消耗: ~2300 tokens
API 调用次数: 1 次
```

**关键洞察**: Token 消耗几乎与数据集大小无关，因为：
1. LLM 只看元数据（固定大小）
2. 代码在本地执行（无 Token 消耗）
3. 结果被截断（固定上限）

## 🛡️ 安全保障机制

### 1. 硬截断（Hard Limit）

```python
MAX_OUTPUT_ROWS = 20  # 任何超过此值的输出都会被截断
TRUNCATE_HEAD_ROWS = 10  # 截断时保留的行数
```

### 2. 多层过滤

```python
# 第一层：DataFrame 过滤
if isinstance(result, pd.DataFrame) and len(result) > 20:
    result = truncate(result)

# 第二层：List 过滤
if isinstance(result, list) and len(result) > 20:
    result = result[:10] + ["..."]

# 第三层：Series 过滤
if isinstance(result, pd.Series) and len(result) > 20:
    result = result.head(10)
```

### 3. 防御性编程

```python
# 即使 LLM 尝试返回完整数据，也会被拦截
generated_code = """
result = df  # 尝试返回完整 DataFrame
"""

# 执行后，_filter_dataframe_output 会自动截断
# 用户看到的：head(10) + describe()
```

## 🧪 测试用例

### 测试 1: 元数据提取

```python
brain = DataBrain("100k_rows.csv", "session-1")
result = brain.profile()

assert result["metadata"]["shape"] == (100000, 10)
assert len(result["metadata"]["sample_data"]) < 1000  # 仅样本数据
```

### 测试 2: 大数据集查询

```python
result = brain.query("显示所有数据")

assert result["result"]["truncated"] == True
assert "前 10 行" in result["result"]["data"]
assert len(result["result"]["data"]) < 5000  # Token 上限
```

### 测试 3: 图表生成

```python
result = brain.query("绘制销售额柱状图")

assert result["result"]["type"] == "chart"
assert result["result"]["data"].startswith("iVBORw0KGgo")  # Base64
```

## 💡 关键优势

| 传统方案 | DataBrain 方案 |
|---------|---------------|
| 将完整数据发送给 LLM | 仅发送元数据 |
| Token 消耗: O(n) | Token 消耗: O(1) |
| 上下文窗口: 易爆炸 | 上下文窗口: 固定 |
| 支持数据量: < 1000 行 | 支持数据量: 百万级 |
| 成本: 💸💸💸 | 成本: 💸 |

## 🔮 未来优化方向

1. **流式输出**: 对于超长代码执行，支持流式返回结果
2. **智能采样**: 根据数据分布智能选择样本行（而非固定 head(3)）
3. **缓存机制**: 缓存元数据和常见查询结果
4. **并行执行**: 支持多个查询并行执行

---

**总结**: DataBrain 的核心创新在于将"看数据"和"处理数据"分离。LLM 负责编写代码（只需元数据），Python 负责执行代码（处理完整数据），过滤器负责截断输出（保护上下文）。
