'use client';

import { motion } from 'framer-motion';

interface DashboardHeaderProps {
  lastUpdated: string | null;
  onRefresh: () => void;
  isLoading: boolean;
}

export default function DashboardHeader({ lastUpdated, onRefresh, isLoading }: DashboardHeaderProps) {
  return (
    <motion.div
      className="flex items-center justify-between mb-6"
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div>
        <h1 className="text-3xl font-extralight tracking-tighter text-slate-900">
          Dashboard
        </h1>
        <p className="text-sm text-slate-400 font-light mt-1">
          Cansolve Operations Analytics
        </p>
      </div>

      <div className="flex items-center gap-4">
        {lastUpdated && (
          <span className="text-xs text-slate-400 font-light">
            Last updated: {lastUpdated}
          </span>
        )}
        <motion.button
          onClick={onRefresh}
          disabled={isLoading}
          className="
            px-4 py-2 rounded-xl text-xs font-medium text-slate-600
            bg-white/60 backdrop-blur-sm border border-white/40
            hover:bg-white/80 hover:shadow-[0_0_20px_-5px_rgba(59,130,246,0.3)]
            transition-all duration-300
            disabled:opacity-50
          "
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
        >
          {isLoading ? (
            <span className="flex items-center gap-2">
              <motion.span
                className="inline-block w-3 h-3 border-2 border-slate-300 border-t-blue-500 rounded-full"
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              />
              Refreshing...
            </span>
          ) : (
            'Refresh'
          )}
        </motion.button>
      </div>
    </motion.div>
  );
}
