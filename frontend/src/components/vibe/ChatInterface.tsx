'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import AIThinkingOrb from '@/components/AIThinkingOrb';
import type { Message } from '@/lib/use-brain';
import Image from 'next/image';

interface ChatInterfaceProps {
  messages: Message[];
  suggestions: string[];
  isThinking: boolean;
  onSendMessage: (message: string) => void;
  onSuggestionClick: (suggestion: string) => void;
}

export default function ChatInterface({
  messages,
  suggestions,
  isThinking,
  onSendMessage,
  onSuggestionClick,
}: ChatInterfaceProps) {
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isThinking]);

  const handleSend = () => {
    if (!inputValue.trim()) return;
    onSendMessage(inputValue);
    setInputValue('');
  };

  const handleSuggestionClick = (suggestion: string) => {
    onSuggestionClick(suggestion);
  };

  return (
    <motion.div
      className="h-full flex flex-col backdrop-blur-xl bg-white/70 rounded-2xl border border-white/40 shadow-xl shadow-slate-200/40 overflow-hidden"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Header - Transparent */}
      <div className="px-5 py-4 border-b border-white/40">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
          <h3 className="text-sm font-light text-slate-900">Jarvis</h3>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        {/* Initial Suggestions or Loading State (show only if no user messages yet) */}
        {messages.length <= 1 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-2"
          >
            {suggestions.length === 0 ? (
              // Loading State: 正在生成建议
              <div className="flex items-center gap-2 text-xs text-slate-400 font-light">
                <div className="w-3 h-3 border-2 border-slate-300 border-t-blue-400 rounded-full animate-spin"></div>
                <span>💡 正在生成智能建议...</span>
              </div>
            ) : (
              // Suggestions Loaded: 显示建议
              <>
                <p className="text-xs text-slate-500 font-light mb-3">
                  💡 Suggested questions:
                </p>
                <div className="flex flex-wrap gap-2">
                  {suggestions.map((suggestion, idx) => (
                    <motion.button
                      key={idx}
                      onClick={() => handleSuggestionClick(suggestion)}
                      className="px-3 py-2 rounded-lg bg-blue-500/15 backdrop-blur-md border border-blue-400/30 text-xs text-slate-700 font-light hover:bg-blue-500/20 hover:border-blue-400/40 hover:shadow-[0_0_15px_-3px_rgba(59,130,246,0.25)] transition-all"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.1 }}
                    >
                      {suggestion}
                    </motion.button>
                  ))}
                </div>
              </>
            )}
          </motion.div>
        )}

        {/* Message Bubbles */}
        <AnimatePresence>
          {messages.map((message, index) => (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`
                  max-w-[85%] rounded-xl text-sm backdrop-blur-md
                  ${
                    message.role === 'user'
                      ? 'bg-blue-500/20 border border-blue-400/30 text-slate-800 px-4 py-2.5 shadow-[0_0_15px_-3px_rgba(59,130,246,0.3)]'
                      : 'bg-white/80 border border-white/50 text-slate-700 px-4 py-3 shadow-sm shadow-slate-200/50'
                  }
                `}
              >
                {/* AI Header */}
                {message.role === 'ai' && (
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                    <span className="text-xs text-slate-500 font-light">AI Assistant</span>
                  </div>
                )}

                {/* Text Content */}
                <p className="font-light leading-relaxed whitespace-pre-wrap">{message.content}</p>

                {/* Chart (if exists) - Transparent Background */}
                {message.chart && (
                  <div className="mt-3 rounded-lg overflow-hidden border border-white/40 bg-transparent">
                    {message.chart.type === 'image' && message.chart.data ? (
                      <div className="relative w-full h-64">
                        <Image
                          src={`data:image/png;base64,${message.chart.data}`}
                          alt="Chart"
                          fill
                          className="object-contain"
                        />
                      </div>
                    ) : (
                      <div className="p-4 text-xs text-slate-500">
                        Chart rendering not yet implemented
                      </div>
                    )}
                  </div>
                )}

                {/* Code (if exists) */}
                {message.code && (
                  <details className="mt-3">
                    <summary className="text-xs text-slate-500 font-light cursor-pointer hover:text-slate-700">
                      View code
                    </summary>
                    <pre className="mt-2 p-3 rounded-lg bg-slate-900/90 text-slate-100 text-xs overflow-x-auto font-mono">
                      <code>{message.code}</code>
                    </pre>
                  </details>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {/* AI Thinking State */}
        <AnimatePresence>
          {isThinking && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="flex justify-start"
            >
              <div className="bg-white/80 backdrop-blur-md border border-white/50 rounded-xl px-4 py-3 shadow-sm shadow-slate-200/50">
                <div className="flex items-center gap-3">
                  <div className="relative w-12 h-12 flex items-center justify-center">
                    <AIThinkingOrb />
                  </div>
                  <span className="text-xs text-slate-600 font-light">Thinking...</span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Scroll anchor */}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="px-5 py-4 border-t border-white/40">
        <div className="flex gap-2">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Ask me anything about your data..."
            disabled={isThinking}
            className="flex-1 px-4 py-2.5 rounded-xl bg-slate-100/50 backdrop-blur-sm border border-transparent text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-transparent focus:shadow-[0_0_20px_-5px_rgba(59,130,246,0.4)] transition-all font-light disabled:opacity-50 disabled:cursor-not-allowed"
          />
          <motion.button
            onClick={handleSend}
            disabled={!inputValue.trim() || isThinking}
            className="px-4 py-2.5 rounded-xl bg-blue-500/80 backdrop-blur-md text-white text-sm font-light disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-[0_0_20px_-5px_rgba(59,130,246,0.4)]"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.98 }}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
              />
            </svg>
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}
