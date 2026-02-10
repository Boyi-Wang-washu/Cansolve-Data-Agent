'use client';

import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import dynamic from 'next/dynamic';
import ReactMarkdown from 'react-markdown';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { exportToPDF, exportToHTML, exportToPNG } from '@/lib/export-utils';

// Dynamic import ECharts (no SSR - requires browser APIs)
// Must use .then(mod => mod.default) to resolve ESM default export for Next.js dynamic()
const ReactECharts = dynamic(
  () => import('echarts-for-react').then((mod) => mod.default),
  {
    ssr: false,
    loading: () => (
      <div className="h-[350px] flex items-center justify-center bg-slate-50/30 rounded-lg animate-pulse">
        <span className="text-xs text-slate-400 font-light">Loading chart...</span>
      </div>
    ),
  }
);

// ====================================================================
// Types
// ====================================================================

export interface ChartItem {
  title: string;
  chart_type: string;
  echarts_option: any;
}

export interface AnalysisResult {
  id: string;
  query: string;
  charts: ChartItem[];
  report: string;
  timestamp: Date;
}

interface AnalysisResultPanelProps {
  metadata: {
    columns: string[];
    dtypes: Record<string, string>;
    shape: [number, number];
    sample: any[];
  };
  fileName: string;
  analysisResults: AnalysisResult[];
}

// ====================================================================
// Component
// ====================================================================

export default function AnalysisResultPanel({
  metadata,
  fileName,
  analysisResults,
}: AnalysisResultPanelProps) {
  const [isDataCollapsed, setIsDataCollapsed] = useState(true);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  const { columns, shape, sample } = metadata;

  // Flatten all charts from all analysis results (Phase 2.1: accumulation)
  const allCharts = analysisResults.flatMap((r) => r.charts);

  // Latest report
  const latestReport =
    analysisResults.length > 0
      ? analysisResults[analysisResults.length - 1].report
      : '';

  // ====================================================================
  // Export Handlers (Phase 2.2)
  // ====================================================================

  const handleExport = async (format: 'pdf' | 'html' | 'png') => {
    const title = fileName.replace(/\.[^/.]+$/, '');
    try {
      if (format === 'pdf' && contentRef.current) {
        await exportToPDF(contentRef.current, title);
      } else if (format === 'html') {
        exportToHTML(allCharts, latestReport, title);
      } else if (format === 'png' && contentRef.current) {
        await exportToPNG(contentRef.current, title);
      }
    } catch (err) {
      console.error('Export failed:', err);
    }
  };

  // ====================================================================
  // Render
  // ====================================================================

  return (
    <motion.div
      className="h-full flex flex-col backdrop-blur-xl bg-white/70 rounded-2xl border border-white/40 shadow-xl shadow-slate-200/40 overflow-hidden"
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* ── Header with Export ── */}
      <div className="px-5 py-4 border-b border-white/40 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          <svg
            className="w-5 h-5 text-blue-500"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
            />
          </svg>
          <div>
            <h3 className="text-sm font-medium text-slate-900">
              Analysis Results
            </h3>
            <p className="text-xs text-slate-500 font-light mt-0.5">
              {allCharts.length} chart{allCharts.length !== 1 ? 's' : ''} ·{' '}
              {analysisResults.length} analysis
            </p>
          </div>
        </div>

        {/* Export Dropdown */}
        <div className="relative">
          <motion.button
            onClick={() => setExportMenuOpen(!exportMenuOpen)}
            className="px-3 py-1.5 rounded-lg bg-blue-500/15 border border-blue-400/30 backdrop-blur-sm text-xs text-slate-700 font-medium hover:bg-blue-500/20 hover:shadow-[0_0_15px_-3px_rgba(59,130,246,0.25)] transition-all flex items-center gap-1.5"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Export
          </motion.button>

          <AnimatePresence>
            {exportMenuOpen && (
              <>
                {/* Backdrop to close menu */}
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setExportMenuOpen(false)}
                />
                <motion.div
                  initial={{ opacity: 0, y: -5, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -5, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 top-full mt-1 z-50 bg-white/90 backdrop-blur-xl border border-white/50 rounded-lg shadow-xl shadow-slate-200/50 overflow-hidden min-w-[140px]"
                >
                  <button
                    onClick={() => { handleExport('pdf'); setExportMenuOpen(false); }}
                    className="flex items-center gap-2 w-full px-4 py-2.5 text-xs text-slate-700 hover:bg-blue-500/10 transition-colors text-left"
                  >
                    <span>📄</span> Export PDF
                  </button>
                  <button
                    onClick={() => { handleExport('html'); setExportMenuOpen(false); }}
                    className="flex items-center gap-2 w-full px-4 py-2.5 text-xs text-slate-700 hover:bg-blue-500/10 transition-colors text-left"
                  >
                    <span>🌐</span> Export HTML
                  </button>
                  <button
                    onClick={() => { handleExport('png'); setExportMenuOpen(false); }}
                    className="flex items-center gap-2 w-full px-4 py-2.5 text-xs text-slate-700 hover:bg-blue-500/10 transition-colors text-left"
                  >
                    <span>🖼️</span> Export PNG
                  </button>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ── Scrollable Content ── */}
      <div ref={contentRef} className="flex-1 overflow-y-auto px-5 py-4 space-y-5">

        {/* ── Collapsible Data Preview ── */}
        <div className="rounded-xl border border-white/40 overflow-hidden bg-white/30 backdrop-blur-sm">
          <button
            onClick={() => setIsDataCollapsed(!isDataCollapsed)}
            className="w-full flex items-center justify-between px-4 py-3 hover:bg-white/40 transition-colors"
          >
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              <span className="text-xs font-medium text-slate-700">{fileName}</span>
              <span className="text-[10px] text-slate-400 font-light">
                {shape[0].toLocaleString()} rows × {shape[1]} cols
              </span>
            </div>
            <motion.svg
              className="w-4 h-4 text-slate-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              animate={{ rotate: isDataCollapsed ? 0 : 180 }}
              transition={{ duration: 0.2 }}
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </motion.svg>
          </button>

          <AnimatePresence>
            {!isDataCollapsed && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <div className="max-h-52 overflow-auto px-2 pb-2">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-b border-slate-200/30 bg-transparent hover:bg-transparent">
                        {columns.map((col, idx) => (
                          <TableHead
                            key={idx}
                            className="text-[10px] font-medium text-slate-700 whitespace-nowrap bg-transparent py-1.5"
                          >
                            {col}
                          </TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(sample || []).slice(0, 5).map((row, rowIdx) => (
                        <TableRow
                          key={rowIdx}
                          className="border-b border-slate-200/20 bg-transparent hover:bg-white/30"
                        >
                          {columns.map((col, colIdx) => (
                            <TableCell
                              key={colIdx}
                              className="text-[10px] text-slate-600 font-light py-1"
                            >
                              {row[col] !== null && row[col] !== undefined
                                ? String(row[col])
                                : '—'}
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ── Charts Section (Phase 2.1: accumulated, Phase 2.3: breathing) ── */}
        {allCharts.map((chart, idx) => (
          <motion.div
            key={`chart-${idx}-${chart.title}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.12, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-xl border border-white/40 bg-white/50 backdrop-blur-md overflow-hidden chart-breathe"
          >
            {/* Chart Header */}
            <div className="px-4 py-3 border-b border-white/30 flex items-center justify-between">
              <div>
                <h4 className="text-sm font-medium text-slate-800">{chart.title}</h4>
                <span className="text-[10px] text-slate-400 font-light uppercase tracking-wider">
                  {chart.chart_type}
                </span>
              </div>
              <div className="w-2 h-2 rounded-full bg-blue-400/60 animate-pulse" />
            </div>

            {/* ECharts Render */}
            <div className="p-3">
              <ReactECharts
                option={{
                  ...chart.echarts_option,
                  backgroundColor: 'transparent',
                  animation: true,
                  animationDuration: 1500,
                  animationEasing: 'cubicInOut',
                }}
                style={{ height: '380px', width: '100%' }}
                opts={{ renderer: 'canvas' }}
                notMerge={true}
              />
            </div>
          </motion.div>
        ))}

        {/* ── Report Section ── */}
        {latestReport && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.5 }}
            className="rounded-xl border border-white/40 bg-white/60 backdrop-blur-md overflow-hidden"
          >
            {/* Report Header */}
            <div className="px-4 py-3 border-b border-white/30 flex items-center gap-2">
              <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <h4 className="text-sm font-medium text-slate-800">Analysis Report</h4>
            </div>

            {/* Markdown Rendered Report */}
            <div className="px-5 py-4">
              <ReactMarkdown
                components={{
                  h1: ({ children }) => (
                    <h1 className="text-lg font-medium text-slate-800 mb-3 mt-1">{children}</h1>
                  ),
                  h2: ({ children }) => (
                    <h2 className="text-base font-medium text-slate-700 mb-2 mt-4 pb-1 border-b border-slate-200/30">{children}</h2>
                  ),
                  h3: ({ children }) => (
                    <h3 className="text-sm font-medium text-slate-700 mb-1.5 mt-3">{children}</h3>
                  ),
                  p: ({ children }) => (
                    <p className="text-sm text-slate-600 font-light leading-relaxed mb-2">{children}</p>
                  ),
                  ul: ({ children }) => (
                    <ul className="text-sm text-slate-600 font-light space-y-1 mb-3 ml-4 list-disc">{children}</ul>
                  ),
                  ol: ({ children }) => (
                    <ol className="text-sm text-slate-600 font-light space-y-1 mb-3 ml-4 list-decimal">{children}</ol>
                  ),
                  li: ({ children }) => (
                    <li className="text-sm text-slate-600 font-light leading-relaxed">{children}</li>
                  ),
                  strong: ({ children }) => (
                    <strong className="text-slate-700 font-medium">{children}</strong>
                  ),
                  code: ({ children }) => (
                    <code className="text-blue-600 bg-blue-50/50 px-1.5 py-0.5 rounded text-xs font-mono">{children}</code>
                  ),
                  blockquote: ({ children }) => (
                    <blockquote className="border-l-2 border-blue-400/40 pl-3 my-2 text-sm text-slate-500 italic">{children}</blockquote>
                  ),
                  hr: () => <hr className="my-4 border-slate-200/30" />,
                  table: ({ children }) => (
                    <div className="overflow-x-auto my-3">
                      <table className="w-full text-xs text-slate-600">{children}</table>
                    </div>
                  ),
                  th: ({ children }) => (
                    <th className="px-3 py-1.5 text-left font-medium text-slate-700 border-b border-slate-200/40">{children}</th>
                  ),
                  td: ({ children }) => (
                    <td className="px-3 py-1.5 border-b border-slate-200/20 font-light">{children}</td>
                  ),
                }}
              >
                {latestReport}
              </ReactMarkdown>
            </div>
          </motion.div>
        )}

        {/* ── Empty State ── */}
        {allCharts.length === 0 && !latestReport && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <motion.div
              className="w-16 h-16 mb-4 rounded-full bg-blue-500/10 flex items-center justify-center"
              animate={{
                boxShadow: [
                  '0 0 20px -8px rgba(59,130,246,0.15)',
                  '0 0 30px -5px rgba(59,130,246,0.25)',
                  '0 0 20px -8px rgba(59,130,246,0.15)',
                ],
              }}
              transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
            >
              <svg className="w-8 h-8 text-blue-400/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </motion.div>
            <p className="text-sm text-slate-500 font-light">Charts & reports will appear here</p>
            <p className="text-xs text-slate-400 font-light mt-1">Ask Jarvis to analyze your data</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}
