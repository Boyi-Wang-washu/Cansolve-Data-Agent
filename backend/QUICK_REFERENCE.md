# ⚡ DataBrain 快速参考

## 📦 一句话总结

**DataBrain 让 LLM 能够分析百万级数据集，而不会导致上下文窗口爆炸。**

核心策略：**元数据优先 + 输出截断**

---

## 🚀 5 分钟快速上手

### 1. 安装依赖
```bash
pip install openai pandas numpy matplotlib seaborn
```

### 2. 配置 API Key
创建 `backend/.env`:
```bash
DEEPSEEK_API_KEY=sk-your-key-here
```

### 3. 运行测试
```bash
cd backend
python test_brain.py
```

### 4. 使用 DataBrain
```python
from app.services import DataBrain

brain = DataBrain("data.csv", "session-123")

# 分析文件
profile = brain.profile()
print(profile["metadata"]["columns"])

# 获取建议
suggestions = brain.get_suggestions()
print(suggestions)

# 执行查询
result = brain.query("计算平均值")
print(result["result"]["data"])
```

---

## 📡 API 端点速查

### `/api/profile` - 分析数据

**Request**:
```json
{
  "session_id": "uuid",
  "file_name": "data.csv"
}
```

**Response**:
```json
{
  "status": "success",
  "metadata": {
    "columns": ["col1", "col2"],
    "shape": [10000, 2],
    "sample_data": "...",
    "summary_stats": "..."
  },
  "suggestions": ["建议1", "建议2"]
}
```

---

### `/api/query` - 执行查询

**Request**:
```json
{
  "session_id": "uuid",
  "file_name": "data.csv",
  "query": "计算平均销售额"
}
```

**Response**:
```json
{
  "status": "success",
  "result": {
    "type": "text|dataframe|chart",
    "data": "...",
    "code": "result = df['sales'].mean()"
  }
}
```

---

## 🔑 核心概念

### 元数据优先
```python
# ❌ 错误：发送完整数据给 LLM
prompt = f"分析这个数据：{df.to_string()}"  # 💥 上下文爆炸

# ✅ 正确：仅发送元数据
metadata = {
    "columns": df.columns.tolist(),
    "shape": df.shape,
    "sample": df.head(3).to_markdown()
}
prompt = f"根据元数据生成代码：{metadata}"  # ✅ 仅 ~500 tokens
```

### 输出截断
```python
result = df.query("sales > 1000")  # 可能返回 50,000 行

# 自动截断
if len(result) > 20:
    output = result.head(10).to_markdown() + "\n..."
else:
    output = result.to_markdown()
```

---

## 🛠️ 故障排查

| 问题 | 解决方案 |
|-----|---------|
| `ModuleNotFoundError: openai` | `pip install openai` |
| `DEEPSEEK_API_KEY not found` | 在 `.env` 文件中配置 |
| `Context length exceeded` | **不应该发生！** 检查过滤器是否失效 |
| `File not found` | 确保文件已上传到 `uploads/session-id/` |

---

## 📊 性能指标

| 数据集大小 | Token 消耗 | 响应时间 |
|-----------|-----------|---------|
| 100 行 | ~1600 | ~2 秒 |
| 10,000 行 | ~2000 | ~3 秒 |
| 100,000 行 | ~2300 | ~5 秒 |

**关键**: Token 消耗与数据大小**几乎无关**！

---

## 🎯 使用场景

### 场景 1: 探索性数据分析
```python
brain.query("显示数据的基本统计信息")
brain.query("找出缺失值最多的列")
brain.query("计算数值列的相关性")
```

### 场景 2: 数据可视化
```python
brain.query("绘制销售额的时间趋势图")
brain.query("创建地区销售额对比柱状图")
brain.query("绘制数据分布的箱线图")
```

### 场景 3: 数据转换
```python
brain.query("将日期列转为 datetime 格式")
brain.query("删除包含缺失值的行")
brain.query("按月份聚合销售额")
```

---

## 🔐 安全保障

1. ✅ **元数据隔离**: LLM 看不到完整数据
2. ✅ **输出过滤**: 自动截断大型结果
3. ✅ **沙箱执行**: 代码在隔离环境中运行
4. ✅ **Token 上限**: 硬编码的截断阈值（20 行）

---

## 📚 相关文档

- **完整文档**: `backend/app/services/README.md`
- **架构设计**: `backend/ARCHITECTURE.md`
- **迁移指南**: `backend/MIGRATION_GUIDE.md`

---

## 💬 示例对话流程

```
用户: [上传 100,000 行的 Excel 文件]

系统: ✅ 文件已上传
      📊 数据维度: 100,000 行 × 12 列
      💡 AI 建议:
          1. 查看销售额趋势
          2. 按地区分组统计
          3. 检查异常值

用户: "绘制销售额的月度趋势图"

系统: [生成代码]
      df['month'] = pd.to_datetime(df['date']).dt.to_period('M')
      monthly = df.groupby('month')['sales'].sum()
      plt.plot(monthly.index.astype(str), monthly.values)
      plt.title('月度销售额趋势')
      
      [执行代码 → 返回图表]
      📈 [显示 Base64 编码的图表]

用户: "找出销售额前 10 名的客户"

系统: [生成代码]
      result = df.nlargest(10, 'sales')[['customer', 'sales']]
      
      [执行代码 → 返回结果]
      📋 | customer | sales |
         |----------|-------|
         | A        | 12345 |
         | B        | 11234 |
         ...
```

---

## ⚡ 核心优势

| 传统方案 | DataBrain |
|---------|-----------|
| 数据大小限制: ~1000 行 | ✅ 支持百万级 |
| Token 消耗: 指数增长 | ✅ 固定消耗 |
| 上下文窗口: 易爆炸 | ✅ 永不爆炸 |
| 成本: 💸💸💸 | ✅ 💸 |

---

**最后更新**: 2026-02-05  
**版本**: 1.0.0  
**作者**: Cansolve Team
