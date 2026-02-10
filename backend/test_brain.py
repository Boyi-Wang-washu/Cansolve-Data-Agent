"""
DataBrain 功能测试脚本
========================

运行此脚本以验证 DataBrain 的核心功能：
1. 数据分析（元数据提取）
2. 生成分析建议
3. 执行自然语言查询

使用方式:
    python test_brain.py
"""

import sys
import io
from pathlib import Path

# 设置 UTF-8 编码（Windows 兼容性修复）
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

# 添加父目录到 Python 路径
sys.path.insert(0, str(Path(__file__).parent))

from app.services import DataBrain


def test_profile_data():
    """测试数据分析功能（元数据提取）"""
    print("=" * 60)
    print("测试 1: 数据分析（元数据提取）")
    print("=" * 60)
    
    # 使用已上传的测试文件
    test_file = "uploads/4e653312-ea52-4ebb-82a4-bd9276edcda0/tesla_stock_data.csv"
    
    if not Path(test_file).exists():
        print(f"❌ 测试文件不存在: {test_file}")
        print("请先通过前端上传一个测试文件。")
        return False
    
    brain = DataBrain(test_file, "test-session")
    result = brain.profile()
    
    if result["status"] == "success":
        metadata = result["metadata"]
        print(f"✅ {result['message']}")
        print(f"\n📊 列名: {metadata['columns']}")
        print(f"📏 数据形状: {metadata['shape']}")
        print(f"\n📝 样本数据（前3行）:")
        print(metadata['sample_data'])
        return True
    else:
        print(f"❌ {result['message']}")
        return False


def test_generate_suggestions():
    """测试 AI 生成分析建议"""
    print("\n" + "=" * 60)
    print("测试 2: AI 生成分析建议")
    print("=" * 60)
    
    test_file = "uploads/4e653312-ea52-4ebb-82a4-bd9276edcda0/tesla_stock_data.csv"
    
    if not Path(test_file).exists():
        print(f"❌ 测试文件不存在")
        return False
    
    brain = DataBrain(test_file, "test-session")
    brain.profile()
    
    try:
        suggestions = brain.get_suggestions()
        print("✅ 成功生成分析建议:")
        for i, suggestion in enumerate(suggestions, 1):
            print(f"  {i}. {suggestion}")
        return True
    except Exception as e:
        print(f"❌ 生成建议失败: {str(e)}")
        print("提示: 请检查 .env 文件中的 DEEPSEEK_API_KEY 是否正确配置")
        return False


def test_execute_query():
    """测试执行自然语言查询"""
    print("\n" + "=" * 60)
    print("测试 3: 执行自然语言查询")
    print("=" * 60)
    
    test_file = "uploads/4e653312-ea52-4ebb-82a4-bd9276edcda0/tesla_stock_data.csv"
    
    if not Path(test_file).exists():
        print(f"❌ 测试文件不存在")
        return False
    
    brain = DataBrain(test_file, "test-session")
    brain.profile()
    
    # 测试查询
    test_queries = [
        "显示数据的前5行",
        "计算数值列的平均值",
    ]
    
    try:
        for query in test_queries:
            print(f"\n🔍 查询: {query}")
            result = brain.query(query)
            
            if result["status"] == "success":
                result_data = result["result"]
                print(f"✅ 执行成功 (类型: {result_data['type']})")
                
                # 显示结果预览（截断）
                data_preview = str(result_data['data'])[:200]
                print(f"📤 输出预览:\n{data_preview}...")
                
                # 显示生成的代码
                print(f"\n💻 生成的代码:")
                print(result_data['code'])
            else:
                print(f"❌ 执行失败: {result['message']}")
                return False
        
        return True
    
    except Exception as e:
        print(f"❌ 查询执行失败: {str(e)}")
        print("提示: 请检查 .env 文件中的 DEEPSEEK_API_KEY 是否正确配置")
        return False


def main():
    """运行所有测试"""
    print("\n🧪 DataBrain 功能测试")
    print("=" * 60)
    
    # 检查环境变量
    from dotenv import load_dotenv
    import os
    load_dotenv()
    
    api_key = os.getenv("DEEPSEEK_API_KEY", "")
    if not api_key or api_key == "sk-your-deepseek-api-key-here":
        print("⚠️  警告: DEEPSEEK_API_KEY 未配置")
        print("请在 backend/.env 文件中设置正确的 API Key")
        print("测试将继续，但涉及 AI 的功能会失败。\n")
    
    # 运行测试
    results = []
    
    results.append(("数据分析", test_profile_data()))
    results.append(("生成建议", test_generate_suggestions()))
    results.append(("执行查询", test_execute_query()))
    
    # 汇总结果
    print("\n" + "=" * 60)
    print("📊 测试结果汇总")
    print("=" * 60)
    
    for test_name, passed in results:
        status = "✅ 通过" if passed else "❌ 失败"
        print(f"{test_name}: {status}")
    
    passed_count = sum(1 for _, passed in results if passed)
    total_count = len(results)
    
    print(f"\n总计: {passed_count}/{total_count} 通过")
    
    if passed_count == total_count:
        print("\n🎉 所有测试通过！DataBrain 工作正常。")
    else:
        print("\n⚠️  部分测试失败，请检查配置和依赖。")


if __name__ == "__main__":
    main()
