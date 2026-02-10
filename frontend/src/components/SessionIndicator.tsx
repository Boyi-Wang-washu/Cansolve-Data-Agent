'use client';

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/use-auth';

export default function SessionIndicator() {
  const [sessionId, setSessionId] = useState<string>('');
  const { logout } = useAuth();

  useEffect(() => {
    // Generate or retrieve session ID from localStorage
    let session = localStorage.getItem('cansolve_session_id');
    
    if (!session) {
      // Generate UUID-like session ID
      session = generateSessionId();
      localStorage.setItem('cansolve_session_id', session);
    }
    
    setSessionId(session);
  }, []);

  const generateSessionId = (): string => {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    const segments = [4, 4, 4];
    return segments
      .map(len => 
        Array.from({ length: len }, () => 
          chars[Math.floor(Math.random() * chars.length)]
        ).join('')
      )
      .join('-');
  };

  if (!sessionId) return null;

  return (
    <motion.div
      className="fixed top-6 right-6 z-50"
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: 0.5, duration: 0.6 }}
    >
      <div className="flex items-center gap-2 px-4 py-2 rounded-full backdrop-blur-xl bg-white/60 border border-white/30 shadow-lg shadow-slate-200/40">
        <span className="text-xs text-slate-400 font-light">Session:</span>
        <span className="text-xs text-slate-600 font-mono tracking-tight">
          {sessionId}
        </span>
        <div className="flex items-center gap-1">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-xs text-emerald-600 font-light">Active</span>
        </div>
        <div className="w-px h-4 bg-slate-200/60 mx-1" />
        <button
          onClick={logout}
          className="text-slate-400 hover:text-red-400 transition-colors duration-200"
          title="Sign out"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
          </svg>
        </button>
      </div>
    </motion.div>
  );
}
