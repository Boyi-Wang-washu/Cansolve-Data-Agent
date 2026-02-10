import { useState } from 'react';
import axios from 'axios';

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || '';

// ====================================================================
// Types
// ====================================================================

export interface ChartItem {
  title: string;
  chart_type: string;
  echarts_option: any;
}

export interface Message {
  id: string;
  role: 'user' | 'ai';
  content: string;
  chart?: any; // Legacy: base64 image from matplotlib
  charts?: ChartItem[]; // NEW: ECharts configs from analysis type
  report?: string; // NEW: Markdown report from analysis type
  code?: string;
  timestamp: Date;
}

interface ProfileResponse {
  status: string;
  summary: string;
  metadata: {
    columns: string[];
    dtypes: Record<string, string>;
    shape: [number, number];
    sample: any[];
  };
  suggestions: string[];
}

interface QueryResponse {
  status: string;
  result: {
    type: 'text' | 'dataframe' | 'chart' | 'error' | 'analysis';
    data: string;
    charts?: ChartItem[];
    report?: string;
    code?: string;
  };
}

// ====================================================================
// Main Hook
// ====================================================================

export function useBrain(sessionId: string, fileName: string) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isThinking, setIsThinking] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [metadata, setMetadata] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  /**
   * Function 1: Initialize Session
   * Uploads file -> Calls /api/profile -> Returns initial insights
   * ⚡ 性能优化：快速返回元数据，建议异步加载
   * 🔧 修复：不使用 useCallback，直接使用最新的 props
   */
  const initSession = async () => {
    // Skip if no valid session/file
    if (!sessionId || !fileName) {
      console.log('[useBrain] Skip initSession: empty sessionId or fileName');
      return;
    }

    console.log('[useBrain] Initializing session:', { sessionId, fileName });

    try {
      setIsThinking(true);
      setError(null);

      // Step 1: 快速获取元数据（< 1 秒）
      const response = await axios.post<ProfileResponse>(
        `${BACKEND_URL}/api/profile`,
        {
          session_id: sessionId,
          file_name: fileName,
        }
      );

      if (response.data.status === 'success') {
        // Store metadata
        setMetadata(response.data.metadata);
        
        // Add initial AI message with summary
        const welcomeMessage: Message = {
          id: Date.now().toString(),
          role: 'ai',
          content: response.data.summary,
          timestamp: new Date(),
        };
        
        setMessages([welcomeMessage]);
        
        // Step 2: 异步加载建议（不阻塞界面显示）
        fetchSuggestions();
      } else {
        throw new Error('Failed to profile data');
      }

      setIsThinking(false);
      return response.data;

    } catch (err: any) {
      const errorMessage = err.response?.data?.detail || err.message || 'Failed to initialize session';
      setError(errorMessage);
      setIsThinking(false);
      throw new Error(errorMessage);
    }
  };

  /**
   * Function: Fetch Suggestions (Async)
   * 异步获取 LLM 生成的建议，不阻塞主流程
   * 🔧 修复：不使用 useCallback，直接使用最新的 props
   */
  const fetchSuggestions = async () => {
    if (!sessionId || !fileName) {
      return;
    }

    try {
      const response = await axios.post(
        `${BACKEND_URL}/api/suggestions`,
        {
          session_id: sessionId,
          file_name: fileName,
        },
        { timeout: 20000 } // 20 秒超时
      );

      if (response.data.status === 'success') {
        setSuggestions(response.data.suggestions || []);
      }
    } catch (err) {
      console.warn('Failed to fetch suggestions, using defaults:', err);
      // 降级：使用默认建议
      setSuggestions(['探索数据分布', '查看统计摘要', '检查缺失值']);
    }
  };

  /**
   * Function 2: Ask Jarvis
   * Calls /api/query -> Returns { text, chart_options, code }
   * 🔧 修复：不使用 useCallback，直接使用最新的 props
   */
  const askJarvis = async (query: string) => {
    // Skip if no valid session/file
    if (!sessionId || !fileName) {
      console.error('Cannot ask Jarvis: No session or file loaded');
      return;
    }

    try {
      setIsThinking(true);
      setError(null);

      // Add user message immediately
      const userMessage: Message = {
        id: Date.now().toString(),
        role: 'user',
        content: query,
        timestamp: new Date(),
      };
      
      setMessages(prev => [...prev, userMessage]);

      // Prepare chat history for context
      const chatHistory = messages.map(msg => ({
        role: msg.role === 'user' ? 'user' : 'assistant',
        content: msg.content,
      }));

      // Call backend
      const response = await axios.post<QueryResponse>(
        `${BACKEND_URL}/api/query`,
        {
          session_id: sessionId,
          file_name: fileName,
          query: query,
          chat_history: chatHistory,
        }
      );

      // 处理后端响应（支持 success 和 error 状态）
      if (response.data.status === 'success' || response.data.status === 'error') {
        const result = response.data.result;
        
        // 构造 AI 消息
        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: 'ai',
          content: '',
          timestamp: new Date(),
        };

        // 根据结果类型设置消息内容
        if (result.type === 'error') {
          aiMessage.content = result.data; // 后端友好错误消息
        } else if (result.type === 'analysis') {
          // NEW: ECharts + Report 分析结果
          const chartCount = result.charts?.length || 0;
          aiMessage.content = `📊 分析完成！已生成 ${chartCount} 个交互式图表和分析报告，请查看左侧面板。`;
          aiMessage.charts = result.charts;
          aiMessage.report = result.report;
        } else if (result.type === 'chart') {
          aiMessage.content = '📊 已生成图表：';
          aiMessage.chart = { type: 'image', data: result.data };
        } else if (result.type === 'dataframe') {
          aiMessage.content = '📋 查询结果：\n\n' + result.data;
        } else {
          aiMessage.content = result.data;
        }

        // 存储执行的代码
        if (result.code) {
          aiMessage.code = result.code;
        }

        setMessages(prev => [...prev, aiMessage]);
        setIsThinking(false);
        return response.data;
      } else {
        throw new Error('Query failed');
      }

    } catch (err: any) {
      const errorMessage = err.response?.data?.detail || err.message || 'Failed to process query';
      setError(errorMessage);
      
      // Add error message to chat
      const errorMsg: Message = {
        id: (Date.now() + 2).toString(),
        role: 'ai',
        content: `❌ Error: ${errorMessage}`,
        timestamp: new Date(),
      };
      
      setMessages(prev => [...prev, errorMsg]);
      setIsThinking(false);
      throw new Error(errorMessage);
    }
  };

  /**
   * Clear chat history
   */
  const clearMessages = () => {
    setMessages([]);
    setError(null);
  };

  return {
    messages,
    isThinking,
    suggestions,
    metadata,
    error,
    initSession,
    askJarvis,
    clearMessages,
  };
}
