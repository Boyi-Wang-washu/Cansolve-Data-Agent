"""
详细调试 DeepSeek API 调用
"""

import sys
import io
import os
import json
from pathlib import Path
from dotenv import load_dotenv
from openai import OpenAI

# Windows 编码修复
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

load_dotenv()

# 添加父目录到 Python 路径
sys.path.insert(0, str(Path(__file__).parent))

from app.services import profile_data

print("=" * 60)
print("DeepSeek API 详细调试")
print("=" * 60)

# 1. 加载数据
test_file = "uploads/4e653312-ea52-4ebb-82a4-bd9276edcda0/tesla_stock_data.csv"
if not Path(test_file).exists():
    print(f"❌ 测试文件不存在: {test_file}")
    sys.exit(1)

result = profile_data(test_file)
if result["status"] != "success":
    print(f"❌ 分析失败: {result['message']}")
    sys.exit(1)

metadata = result["metadata"]
print(f"\n✅ 数据已加载: {metadata['shape']}")

# 2. 测试不同复杂度的 Prompt

client = OpenAI(
    api_key=os.getenv("DEEPSEEK_API_KEY"),
    base_url="https://api.deepseek.com"
)

# Test 1: 极简 Prompt
print(f"\n" + "=" * 60)
print("测试 1: 极简 Prompt")
print("=" * 60)
try:
    response = client.chat.completions.create(
        model="deepseek-chat",
        messages=[
            {"role": "user", "content": "说你好"}
        ],
        max_tokens=20
    )
    print(f"✅ 成功: {response.choices[0].message.content}")
except Exception as e:
    print(f"❌ 失败: {str(e)}")

# Test 2: 带 System Prompt
print(f"\n" + "=" * 60)
print("测试 2: 带 System Prompt")
print("=" * 60)
try:
    response = client.chat.completions.create(
        model="deepseek-chat",
        messages=[
            {"role": "system", "content": "你是一个数据分析专家。"},
            {"role": "user", "content": "生成3条数据分析建议"}
        ],
        temperature=0.7,
        max_tokens=500
    )
    print(f"✅ 成功: {response.choices[0].message.content[:100]}...")
except Exception as e:
    print(f"❌ 失败: {str(e)}")

# Test 3: 使用真实元数据（简化版）
print(f"\n" + "=" * 60)
print("测试 3: 简化元数据 Prompt")
print("=" * 60)
try:
    simple_prompt = f"""
用户上传了一个数据文件，请生成3条分析建议。

列名: {metadata['columns']}
数据维度: {metadata['shape']}

请以JSON数组格式返回，例如：["建议1", "建议2", "建议3"]
"""
    
    response = client.chat.completions.create(
        model="deepseek-chat",
        messages=[
            {"role": "system", "content": "你是数据分析助手。"},
            {"role": "user", "content": simple_prompt}
        ],
        temperature=0.7,
        max_tokens=500
    )
    print(f"✅ 成功: {response.choices[0].message.content}")
except Exception as e:
    print(f"❌ 失败: {str(e)}")

# Test 4: 完整元数据（原始代码）
print(f"\n" + "=" * 60)
print("测试 4: 完整元数据 Prompt（原始代码）")
print("=" * 60)
try:
    full_prompt = f"""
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
            {"role": "user", "content": full_prompt}
        ],
        temperature=0.7,
        max_tokens=500
    )
    print(f"✅ 成功: {response.choices[0].message.content}")
except Exception as e:
    print(f"❌ 失败: {str(e)}")
    print(f"   错误类型: {type(e).__name__}")
    
    # 尝试捕获更多错误信息
    if hasattr(e, 'response'):
        print(f"   Response: {e.response}")
    if hasattr(e, 'status_code'):
        print(f"   Status Code: {e.status_code}")

print("\n" + "=" * 60)
print("调试完成")
print("=" * 60)
