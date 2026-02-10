'use client';

import { motion } from 'framer-motion';

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: number; // percentage change
  jarvis?: boolean; // enable jarvis breathe animation
  delay?: number;
}

export default function MetricCard({ title, value, subtitle, trend, jarvis = false, delay = 0 }: MetricCardProps) {
  return (
    <motion.div
      className={`
        relative rounded-2xl p-5
        backdrop-blur-xl bg-white/70 border border-white/40
        shadow-lg shadow-slate-200/30
        ${jarvis ? 'jarvis-breathe' : 'chart-breathe'}
      `}
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
    >
      <p className="text-xs text-slate-400 font-light uppercase tracking-wider mb-2">
        {title}
      </p>
      <p className="text-3xl font-extralight text-slate-900 tracking-tight">
        {value}
      </p>
      <div className="flex items-center gap-2 mt-2">
        {subtitle && (
          <span className="text-xs text-slate-400 font-light">{subtitle}</span>
        )}
        {trend !== undefined && (
          <span
            className={`text-xs font-medium px-1.5 py-0.5 rounded-full ${
              trend >= 0
                ? 'text-emerald-600 bg-emerald-50'
                : 'text-red-500 bg-red-50'
            }`}
          >
            {trend >= 0 ? '+' : ''}{trend}%
          </span>
        )}
      </div>
    </motion.div>
  );
}
