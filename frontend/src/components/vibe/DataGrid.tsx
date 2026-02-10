'use client';

import { motion } from 'framer-motion';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface DataGridProps {
  metadata: {
    columns: string[];
    dtypes: Record<string, string>;
    shape: [number, number];
    sample: any[];
  };
  fileName: string;
}

export default function DataGrid({ metadata, fileName }: DataGridProps) {
  const { columns, dtypes, shape, sample } = metadata || {};
  
  // Safety checks
  if (!metadata || !columns || !sample) {
    return (
      <motion.div
        className="h-full flex flex-col backdrop-blur-xl bg-white/60 rounded-2xl border border-white/40 shadow-xl shadow-slate-200/40 overflow-hidden"
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="flex-1 flex items-center justify-center">
          <p className="text-sm text-slate-500 font-light">Loading data...</p>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      className="h-full flex flex-col backdrop-blur-xl bg-white/70 rounded-2xl border border-white/40 shadow-xl shadow-slate-200/40 overflow-hidden"
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Header - Transparent Glass */}
      <div className="px-5 py-4 border-b border-white/40">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <svg
              className="w-5 h-5 text-slate-700"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
              />
            </svg>
            <div>
              <h3 className="text-sm font-medium text-slate-900">{fileName}</h3>
              <p className="text-xs text-slate-500 font-light mt-0.5">
                {shape[0].toLocaleString()} rows × {shape[1]} columns
              </p>
            </div>
          </div>

          {/* Info Badge - Light Glow */}
          <div className="px-3 py-1 rounded-full bg-blue-500/15 border border-blue-400/30 backdrop-blur-sm shadow-[0_0_12px_-3px_rgba(59,130,246,0.2)]">
            <span className="text-xs text-slate-700 font-medium">Preview</span>
          </div>
        </div>
      </div>

      {/* Data Table - Scrollable - Floating Glass */}
      <div className="flex-1 overflow-auto px-5 py-4">
        <div className="rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-slate-200/30 bg-transparent hover:bg-transparent">
                {columns.map((col, idx) => (
                  <TableHead
                    key={idx}
                    className="text-xs font-medium text-slate-900 whitespace-nowrap bg-transparent"
                  >
                    <div className="flex flex-col gap-0.5">
                      <span>{col}</span>
                      <span className="text-[10px] text-slate-500 font-light">
                        {dtypes[col]}
                      </span>
                    </div>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {sample.map((row, rowIdx) => (
                <TableRow
                  key={rowIdx}
                  className="border-b border-slate-200/30 hover:bg-white/40 transition-colors bg-transparent"
                >
                  {columns.map((col, colIdx) => (
                    <TableCell
                      key={colIdx}
                      className="text-xs text-slate-700 font-light py-2.5"
                    >
                      {row[col] !== null && row[col] !== undefined
                        ? String(row[col])
                        : <span className="text-slate-400">—</span>}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Sample Notice - Light Glow */}
        <div className="mt-3 px-3 py-2 rounded-lg bg-blue-500/10 border border-blue-400/30 backdrop-blur-sm shadow-[0_0_10px_-4px_rgba(59,130,246,0.15)]">
          <p className="text-xs text-slate-700 font-light">
            💡 Showing first {sample.length} rows of {shape[0].toLocaleString()} total
          </p>
        </div>
      </div>
    </motion.div>
  );
}
