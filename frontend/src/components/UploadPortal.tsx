'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface UploadPortalProps {
  onFileUpload: (files: FileList) => void;
  isUploading?: boolean;
  progress?: number;
  error?: string | null;
}

export default function UploadPortal({ 
  onFileUpload, 
  isUploading = false,
  progress = 0,
  error = null 
}: UploadPortalProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [isHovering, setIsHovering] = useState(false);

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFileUpload(e.dataTransfer.files);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFileUpload(e.target.files);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-4 py-8">
      <motion.main
        className="flex flex-col items-center gap-20 max-w-5xl w-full"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* Logo / Title */}
        <motion.div
          className="text-center"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3, duration: 0.8 }}
        >
          <h1 className="text-7xl md:text-8xl font-extralight tracking-tighter text-slate-900 mb-4">
            Cansolve
          </h1>
          <p className="text-xl md:text-2xl text-slate-500 font-light tracking-wide">
            Data Intelligence, Clarified.
          </p>
        </motion.div>

        {/* Upload Portal - Enhanced Crystalline Glass with Edge Flow */}
        <motion.div
          className={`
            relative w-full rounded-3xl p-20 text-center overflow-hidden
            transition-all duration-500 ease-out
            backdrop-blur-xl
            ${isUploading 
              ? 'glass-panel-active animate-gradient-wave cursor-wait' 
              : isDragging 
                ? 'glass-panel-active animate-gradient-wave cursor-pointer' 
                : 'animate-breathe-idle animate-gradient-wave animate-edge-flow cursor-pointer'
            }
          `}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          onDragEnter={!isUploading ? handleDragEnter : undefined}
          onDragLeave={!isUploading ? handleDragLeave : undefined}
          onDragOver={!isUploading ? handleDragOver : undefined}
          onDrop={!isUploading ? handleDrop : undefined}
          onMouseEnter={() => !isUploading && setIsHovering(true)}
          onMouseLeave={() => !isUploading && setIsHovering(false)}
          whileHover={!isUploading ? { 
            scale: 1.01,
            transition: { duration: 0.3 }
          } : undefined}
        >
          {/* Crystalline Flow Particles Background */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {[...Array(8)].map((_, i) => (
              <motion.div
                key={i}
                className="absolute w-1 h-1 rounded-full bg-blue-400/30"
                style={{
                  left: `${(i * 12.5) + 5}%`,
                  top: `${20 + (i % 3) * 20}%`,
                }}
                animate={{
                  y: [-20, 20, -20],
                  x: [-10, 10, -10],
                  opacity: [0.2, 0.5, 0.2],
                  scale: [1, 1.5, 1],
                }}
                transition={{
                  duration: 6 + (i * 0.5),
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: i * 0.3,
                }}
              />
            ))}
          </div>

          <motion.div
            className="flex flex-col items-center gap-6 relative z-10"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8, duration: 0.6 }}
          >
            {/* Upload Icon with Enhanced Glow */}
            <motion.div
              className="relative"
              animate={{
                scale: isUploading ? 1.15 : isDragging ? 1.2 : isHovering ? 1.1 : 1,
              }}
              transition={{ duration: 0.3 }}
            >
              {/* Multi-layer Glow Effect */}
              <AnimatePresence>
                {(isDragging || isHovering || isUploading) && (
                  <>
                    <motion.div
                      className="absolute inset-0 rounded-full"
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ 
                        opacity: [0.4, 0.7, 0.4],
                        scale: [1, 1.5, 1],
                      }}
                      exit={{ opacity: 0, scale: 0.8 }}
                      transition={{ 
                        duration: 2,
                        repeat: Infinity,
                        ease: "easeInOut"
                      }}
                      style={{
                        background: 'radial-gradient(circle, rgba(59, 130, 246, 0.5) 0%, transparent 70%)',
                        filter: 'blur(30px)',
                      }}
                    />
                    <motion.div
                      className="absolute inset-0 rounded-full"
                      initial={{ opacity: 0, scale: 0.6 }}
                      animate={{ 
                        opacity: [0.3, 0.6, 0.3],
                        scale: [1.2, 1.8, 1.2],
                      }}
                      exit={{ opacity: 0, scale: 0.6 }}
                      transition={{ 
                        duration: 3,
                        repeat: Infinity,
                        ease: "easeInOut",
                        delay: 0.5
                      }}
                      style={{
                        background: 'radial-gradient(circle, rgba(59, 130, 246, 0.3) 0%, transparent 70%)',
                        filter: 'blur(40px)',
                      }}
                    />
                  </>
                )}
              </AnimatePresence>

              {/* Icon */}
              {isUploading ? (
                // Loading spinner during upload
                <motion.div
                  className="w-20 h-20 relative z-10"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                >
                  <svg
                    className="text-blue-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                  >
                    <circle
                      cx="12"
                      cy="12"
                      r="10"
                      strokeDasharray="60 20"
                      strokeLinecap="round"
                    />
                  </svg>
                </motion.div>
              ) : (
                <svg
                  className={`w-20 h-20 relative z-10 transition-colors duration-300 ${
                    isDragging ? 'text-blue-500' : 'text-slate-300'
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  strokeWidth={1.2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z"
                  />
                </svg>
              )}
            </motion.div>

            {/* Drop Zone Text - Reduced Size */}
            <div className="space-y-2">
              <motion.h3 
                className={`text-lg font-light transition-colors duration-300 ${
                  isUploading ? 'text-blue-600' : isDragging ? 'text-blue-600' : error ? 'text-red-500' : 'text-slate-700'
                }`}
                animate={{
                  scale: isDragging || isUploading ? 1.05 : 1,
                }}
              >
                {isUploading 
                  ? 'Uploading to secure sandbox...' 
                  : isDragging 
                    ? 'Release to begin analysis' 
                    : error
                      ? 'Upload failed - try again'
                      : 'Drop your data here'
                }
              </motion.h3>
              
              {/* Progress indicator */}
              {isUploading && progress > 0 && (
                <motion.div
                  className="max-w-xs mx-auto"
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <div className="h-1 bg-slate-200/50 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full bg-gradient-to-r from-blue-400 to-blue-500"
                      initial={{ width: 0 }}
                      animate={{ width: `${progress}%` }}
                      transition={{ duration: 0.3 }}
                    />
                  </div>
                  <p className="text-xs text-blue-500 mt-2 font-medium">
                    {progress}%
                  </p>
                </motion.div>
              )}
              
              {/* Error message */}
              {error && !isUploading && (
                <motion.p
                  className="text-xs text-red-400 tracking-wide font-light"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  {error}
                </motion.p>
              )}
              
              {/* Normal state */}
              {!isUploading && !error && (
                <p className="text-sm text-slate-400 tracking-wide font-light">
                  Supports CSV, Excel, JSON
                </p>
              )}
            </div>

            {/* Divider */}
            <div className="flex items-center gap-4 w-full max-w-xs mt-2">
              <motion.div 
                className="flex-1 h-px bg-gradient-to-r from-transparent via-slate-300/60 to-transparent"
                animate={{
                  opacity: isDragging ? 0.3 : 0.7,
                }}
              />
              <span className="text-xs text-slate-400 uppercase tracking-[0.25em] font-light">
                or
              </span>
              <motion.div 
                className="flex-1 h-px bg-gradient-to-r from-transparent via-slate-300/60 to-transparent"
                animate={{
                  opacity: isDragging ? 0.3 : 0.7,
                }}
              />
            </div>

            {/* Browse Button */}
            {!isUploading && (
              <label>
                <input
                  type="file"
                  className="hidden"
                  accept=".csv,.xlsx,.xls,.json"
                  onChange={handleFileInput}
                  multiple={false}
                  disabled={isUploading}
                />
                <motion.div
                  className={`
                    px-7 py-2.5 rounded-xl text-sm font-light tracking-wide cursor-pointer
                    transition-all duration-300
                    ${isDragging 
                      ? 'bg-blue-500/20 border border-blue-400/50 text-blue-600' 
                      : 'bg-white/70 border border-white/50 text-slate-700 hover:bg-white/90 hover:border-white/70'
                    }
                  `}
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.98 }}
                >
                  Browse Files
                </motion.div>
              </label>
            )}
          </motion.div>
        </motion.div>

        {/* Footer Hint */}
        <motion.div
          className="flex items-center gap-3 text-xs text-slate-400 tracking-wide"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2, duration: 0.6 }}
        >
          <span className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-blue-400/60 animate-pulse" />
            Powered by DeepSeek V3
          </span>
          <span className="text-slate-300">•</span>
          <span>Secured in Docker Sandbox</span>
        </motion.div>
      </motion.main>
    </div>
  );
}
