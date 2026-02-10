'use client';

import { motion } from 'framer-motion';

export default function AIThinkingOrb() {
  return (
    <div className="flex items-center justify-center py-8">
      <div className="relative w-24 h-24">
        {/* Outer Glow Layer 1 - ENHANCED */}
        <motion.div
          className="absolute inset-0 rounded-full"
          animate={{
            scale: [1, 1.5, 1],
            opacity: [0.5, 0.8, 0.5],
          }}
          transition={{
            duration: 2.5,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          style={{
            background: 'radial-gradient(circle, rgba(59, 130, 246, 0.7) 0%, rgba(59, 130, 246, 0.3) 50%, transparent 70%)',
            filter: 'blur(30px)',
          }}
        />

        {/* Outer Glow Layer 2 - ENHANCED */}
        <motion.div
          className="absolute inset-0 rounded-full"
          animate={{
            scale: [1.3, 1.8, 1.3],
            opacity: [0.3, 0.6, 0.3],
          }}
          transition={{
            duration: 3,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 0.5,
          }}
          style={{
            background: 'radial-gradient(circle, rgba(59, 130, 246, 0.5) 0%, rgba(59, 130, 246, 0.2) 50%, transparent 70%)',
            filter: 'blur(40px)',
          }}
        />

        {/* Middle Ring - NEW */}
        <motion.div
          className="absolute inset-0 flex items-center justify-center"
          animate={{
            scale: [1, 1.15, 1],
            opacity: [0.6, 0.9, 0.6],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 0.25,
          }}
        >
          <div 
            className="w-16 h-16 rounded-full"
            style={{
              background: 'radial-gradient(circle at 30% 30%, rgba(147, 197, 253, 0.6) 0%, rgba(59, 130, 246, 0.4) 60%, transparent 100%)',
              filter: 'blur(12px)',
            }}
          />
        </motion.div>

        {/* Core Orb - ENHANCED */}
        <motion.div
          className="absolute inset-0 flex items-center justify-center"
          animate={{
            scale: [1, 1.12, 1],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          <div 
            className="w-14 h-14 rounded-full"
            style={{
              background: 'radial-gradient(circle at 35% 35%, rgba(191, 219, 254, 0.95) 0%, rgba(96, 165, 250, 0.85) 50%, rgba(59, 130, 246, 0.9) 100%)',
              filter: 'blur(6px)',
              boxShadow: '0 0 40px rgba(59, 130, 246, 0.7), inset 0 0 20px rgba(255, 255, 255, 0.4)',
            }}
          />
        </motion.div>

        {/* Inner Core - ENHANCED */}
        <motion.div
          className="absolute inset-0 flex items-center justify-center"
          animate={{
            rotate: [0, 360],
          }}
          transition={{
            duration: 8,
            repeat: Infinity,
            ease: "linear",
          }}
        >
          <div 
            className="w-8 h-8 rounded-full"
            style={{
              background: 'radial-gradient(circle at 40% 40%, rgba(255, 255, 255, 0.95) 0%, rgba(147, 197, 253, 0.9) 60%, rgba(59, 130, 246, 0.95) 100%)',
              filter: 'blur(3px)',
              boxShadow: '0 0 20px rgba(255, 255, 255, 0.6)',
            }}
          />
        </motion.div>

        {/* Center Bright Spot - NEW */}
        <motion.div
          className="absolute inset-0 flex items-center justify-center"
          animate={{
            opacity: [0.7, 1, 0.7],
          }}
          transition={{
            duration: 1.5,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        >
          <div 
            className="w-3 h-3 rounded-full bg-white"
            style={{
              filter: 'blur(2px)',
              boxShadow: '0 0 15px rgba(255, 255, 255, 0.9)',
            }}
          />
        </motion.div>
      </div>
    </div>
  );
}
