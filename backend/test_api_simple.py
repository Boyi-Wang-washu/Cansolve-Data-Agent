"""
DeepSeek API 简单连接测试
用于诊断 API Key 是否有效
"""

import os
import sys
import io
from dotenv import load_dotenv
from openai import OpenAI

# Windows 编码修复
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8')

# 加载环境变量
load_dotenv()

print("=" * 60)
print("DeepSeek API 连接测试")
print("=" * 60)

# 检查 API Key
api_key = os.getenv("DEEPSEEK_API_KEY", "")
print(f"\n1. API Key 检查:")
print(f"   Key 前缀: {api_key[:10]}...")
print(f"   Key 长度: {len(api_key)}")

if not api_key or api_key == "sk-your-deepseek-api-key-here":
    print("   ❌ API Key 未配置或为示例值")
    sys.exit(1)
else:
    print("   ✅ API Key 已配置")

# 尝试调用 API
print(f"\n2. API 调用测试:")
try:
    client = OpenAI(
        api_key=api_key,
        base_url="https://api.deepseek.com"
    )
    
    print("   发送简单请求...")
    response = client.chat.completions.create(
        model="deepseek-chat",
        messages=[
            {"role": "user", "content": "Hello"}
        ],
        max_tokens=10
    )
    
    print("   ✅ API 调用成功！")
    print(f"   响应内容: {response.choices[0].message.content}")
    print(f"\n✅ 所有测试通过！API Key 工作正常。")
    
except Exception as e:
    print(f"   ❌ API 调用失败")
    print(f"\n错误详情:")
    print(f"   类型: {type(e).__name__}")
    print(f"   消息: {str(e)}")
    
    # 提供具体建议
    error_msg = str(e).lower()
    
    print(f"\n💡 可能的解决方案:")
    
    if "authentication" in error_msg or "governor" in error_msg:
        print("   1. 检查 DeepSeek 控制台 (https://platform.deepseek.com)")
        print("      - API Key 是否处于启用状态")
        print("      - 账号是否有剩余额度")
        print("   2. 尝试重新生成 API Key")
        print("   3. 检查账号是否被风控限制")
    
    elif "quota" in error_msg or "limit" in error_msg:
        print("   1. 检查账号余额/配额")
        print("   2. 升级套餐或充值")
    
    elif "network" in error_msg or "connection" in error_msg:
        print("   1. 检查网络连接")
        print("   2. 尝试使用代理（如果在中国大陆）")
        print("   3. 检查防火墙设置")
    
    else:
        print("   请查看上方的错误消息以获取更多信息")
    
    sys.exit(1)

print("\n" + "=" * 60)
