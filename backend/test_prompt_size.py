"""
检查实际发送给 LLM 的 Prompt 大小
"""

import sys
import io
from pathlib import Path

# Windows 编码修复
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

# 添加父目录到 Python 路径
sys.path.insert(0, str(Path(__file__).parent))

from app.services import DataBrain

# 加载测试文件
test_file = "uploads/4e653312-ea52-4ebb-82a4-bd9276edcda0/tesla_stock_data.csv"

if not Path(test_file).exists():
    print(f"❌ 测试文件不存在: {test_file}")
    sys.exit(1)

print("=" * 60)
print("Prompt 大小分析")
print("=" * 60)

# 分析数据
brain = DataBrain(test_file, "test-session")
result = brain.profile()

if result["status"] != "success":
    print(f"❌ 分析失败: {result['message']}")
    sys.exit(1)

metadata = result["metadata"]

# 检查各部分大小
print(f"\n📊 元数据各部分大小:")
print(f"  columns:      {len(str(metadata['columns']))} 字符")
print(f"  dtypes:       {len(str(metadata['dtypes']))} 字符")
print(f"  shape:        {len(str(metadata['shape']))} 字符")
print(f"  sample_data:  {len(metadata['sample_data'])} 字符")
print(f"  summary_stats: {len(metadata['summary_stats'])} 字符")  # ← 可能很大！
print(f"  null_counts:  {len(str(metadata['null_counts']))} 字符")

total_size = sum([
    len(str(metadata['columns'])),
    len(str(metadata['dtypes'])),
    len(str(metadata['shape'])),
    len(metadata['sample_data']),
    len(metadata['summary_stats']),
    len(str(metadata['null_counts']))
])

print(f"\n📏 总大小: {total_size} 字符")
print(f"   约 {total_size // 4} tokens (粗略估算)")

# 显示 summary_stats 内容
print(f"\n📋 summary_stats 内容预览:")
print(metadata['summary_stats'][:500])
print("...")

if total_size > 5000:
    print(f"\n⚠️  警告: Prompt 太大 ({total_size} 字符)")
    print("   这可能触发 DeepSeek 的风控系统")
    print("   建议: 精简 summary_stats 或移除不必要的元数据")
else:
    print(f"\n✅ Prompt 大小合理")

print("\n" + "=" * 60)
