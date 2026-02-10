'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import SessionIndicator from '@/components/SessionIndicator';
import UploadPortal from '@/components/UploadPortal';
import { useUpload } from '@/lib/use-upload';
import { useBrain } from '@/lib/use-brain';
import { useAuth } from '@/lib/use-auth';
import DataGrid from '@/components/vibe/DataGrid';
import ChatInterface from '@/components/vibe/ChatInterface';
import AnalysisResultPanel from '@/components/vibe/AnalysisResultPanel';
import type { AnalysisResult } from '@/components/vibe/AnalysisResultPanel';

const BACKEND_URL = process.env.NEXT_PUBLIC_API_URL || '';

type AppState = 'upload' | 'analysis';

export default function Home() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const router = useRouter();

  // Auth guard: 未登录跳 /login
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, router]);

  const [appState, setAppState] = useState<AppState>('upload');
  const [uploadedData, setUploadedData] = useState<any>(null);
  const [metadata, setMetadata] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isThinking, setIsThinking] = useState(false);

  // Phase 2.1: Accumulated analysis results (charts + reports)
  const [analysisResults, setAnalysisResults] = useState<AnalysisResult[]>([]);
  const [showAnalysis, setShowAnalysis] = useState(false);
  
  // Upload hook with real backend integration
  const { uploadFile, isUploading, progress, error } = useUpload();

  // Brain hook for AI interactions (always call, but only for chat functionality)
  // DO NOT use this for initialization - we do that directly in handleFileUpload
  const brain = useBrain(
    uploadedData?.sessionId || '',
    uploadedData?.fileName || ''
  );

  const handleFileUpload = async (files: FileList) => {
    const file = files[0];
    console.log('[handleFileUpload] START - File:', file.name);

    try {
      // Step 1: Upload to backend
      console.log('[handleFileUpload] Step 1: Uploading file...');
      const response = await uploadFile(file);
      console.log('[handleFileUpload] Step 1: Upload SUCCESS:', response);
      
      // Step 2: Store uploaded data
      const newUploadedData = {
        fileName: response.file_name,
        fileSize: response.file_size,
        filePath: response.file_path,
        sessionId: response.session_id,
      };
      console.log('[handleFileUpload] Step 2: Setting uploadedData:', newUploadedData);
      setUploadedData(newUploadedData);
      
      // Step 3: Switch to analysis view immediately (show loading state)
      console.log('[handleFileUpload] Step 3: Switching to analysis view');
      setAppState('analysis');
      
      // Step 4: Initialize session directly here
      console.log('[handleFileUpload] Step 4: Fetching profile from backend...');
      console.log('[handleFileUpload] Step 4: URL:', `${BACKEND_URL}/api/profile`);
      console.log('[handleFileUpload] Step 4: Payload:', {
        session_id: newUploadedData.sessionId,
        file_name: newUploadedData.fileName,
      });
      
      setIsThinking(true);
      
      try {
        const profileRes = await axios.post(`${BACKEND_URL}/api/profile`, {
          session_id: newUploadedData.sessionId,
          file_name: newUploadedData.fileName,
        });
        
        console.log('[handleFileUpload] Step 4: Profile SUCCESS:', profileRes.data);
        
        if (profileRes.data.status === 'success') {
          console.log('[handleFileUpload] Step 5: Setting metadata');
          setMetadata(profileRes.data.metadata);
          
          console.log('[handleFileUpload] Step 6: Setting welcome message');
          setMessages([{
            id: Date.now().toString(),
            role: 'ai',
            content: profileRes.data.summary,
            timestamp: new Date(),
          }]);
          
          // Async fetch suggestions
          console.log('[handleFileUpload] Step 7: Fetching suggestions (async)');
          axios.post(`${BACKEND_URL}/api/suggestions`, {
            session_id: newUploadedData.sessionId,
            file_name: newUploadedData.fileName,
          }).then(res => {
            console.log('[handleFileUpload] Suggestions SUCCESS:', res.data);
            if (res.data.status === 'success') {
              setSuggestions(res.data.suggestions || []);
            }
          }).catch(err => {
            console.warn('[handleFileUpload] Suggestions FAILED, using defaults:', err);
            setSuggestions(['探索数据分布', '查看统计摘要', '检查缺失值']);
          });
        }
        
        setIsThinking(false);
        console.log('[handleFileUpload] COMPLETE');
      } catch (err: any) {
        console.error('[handleFileUpload] Profile request FAILED:', err);
        console.error('[handleFileUpload] Error details:', err.response?.data || err.message);
        setIsThinking(false);
        throw err;
      }
      
    } catch (err) {
      console.error('[handleFileUpload] Overall FAILED:', err);
    }
  };

  // Handle analysis results from askJarvis response
  const processAnalysisResponse = (response: any, query: string) => {
    if (response?.result?.type === 'analysis') {
      const newResult: AnalysisResult = {
        id: Date.now().toString(),
        query,
        charts: response.result.charts || [],
        report: response.result.report || '',
        timestamp: new Date(),
      };
      setAnalysisResults((prev) => [...prev, newResult]);
      setShowAnalysis(true);
    }
  };

  const handleSendMessage = async (message: string) => {
    try {
      const response = await brain.askJarvis(message);
      processAnalysisResponse(response, message);
    } catch (err) {
      console.error('Query failed:', err);
    }
  };

  const handleSuggestionClick = async (suggestion: string) => {
    try {
      const response = await brain.askJarvis(suggestion);
      processAnalysisResponse(response, suggestion);
    } catch (err) {
      console.error('Query failed:', err);
    }
  };

  // Auth guard: loading 或未认证时不渲染
  if (authLoading || !isAuthenticated) return null;

  return (
    <>
      {/* Global Gradient Background Canvas - Crystalline Flow */}
      <div className="fixed inset-0 bg-gradient-to-br from-slate-50 via-slate-50 to-slate-100 -z-10" />
      
      {/* Session ID Indicator (Always visible) */}
      <SessionIndicator />

      {/* Main Content - State-based rendering with smooth transitions */}
      <AnimatePresence mode="wait">
        {appState === 'upload' && (
          <motion.div
            key="upload"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            <UploadPortal 
              onFileUpload={handleFileUpload}
              isUploading={isUploading}
              progress={progress}
              error={error}
            />
          </motion.div>
        )}

        {appState === 'analysis' && uploadedData && (
          <motion.div
            key="analysis"
            initial={{ opacity: 0, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="min-h-screen p-6"
          >
            {/* Loading State: Waiting for metadata */}
            {!metadata && (
              <div className="flex items-center justify-center h-[calc(100vh-3rem)]">
                <div className="text-center space-y-4">
                  <div className="relative w-16 h-16 mx-auto">
                    <div className="absolute inset-0 rounded-full border-4 border-slate-200"></div>
                    <div className="absolute inset-0 rounded-full border-4 border-blue-500 border-t-transparent animate-spin"></div>
                  </div>
                  <p className="text-sm text-slate-600 font-light">Analyzing your data...</p>
                </div>
              </div>
            )}

            {/* Split View Layout */}
            {metadata && (
              <div className="grid grid-cols-1 lg:grid-cols-[70%_30%] gap-6 h-[calc(100vh-3rem)]">
                {/* Left Panel: DataGrid OR AnalysisResultPanel (70%) */}
                <AnimatePresence mode="wait">
                  {showAnalysis ? (
                    <motion.div
                      key="analysis-panel"
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.98 }}
                      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full"
                    >
                      <AnalysisResultPanel
                        metadata={metadata}
                        fileName={uploadedData.fileName}
                        analysisResults={analysisResults}
                      />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="data-grid"
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.98 }}
                      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full"
                    >
                      <DataGrid 
                        metadata={metadata}
                        fileName={uploadedData.fileName}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Right Panel: Chat Interface (30%) */}
                <ChatInterface
                  messages={brain.messages.length > 0 ? brain.messages : messages}
                  suggestions={suggestions}
                  isThinking={brain.isThinking || isThinking}
                  onSendMessage={handleSendMessage}
                  onSuggestionClick={handleSuggestionClick}
                />
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
