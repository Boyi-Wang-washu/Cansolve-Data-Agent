'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/use-auth';

export default function LoginCard() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoggingIn(true);

    // 1.5s 模拟加载
    await new Promise((resolve) => setTimeout(resolve, 1500));

    const success = await login(email, password);
    if (success) {
      // Role-based redirect: read fresh auth from localStorage
      try {
        const stored = localStorage.getItem('cansolve_auth');
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed.role === 'admin') {
            router.push('/admin/dashboard');
            return;
          }
        }
      } catch {}
      router.push('/');
    } else {
      setError('Invalid credentials. This platform is invitation-only.');
      setIsLoggingIn(false);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0, y: 30, scale: 0.95 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: {
        duration: 0.8,
        ease: [0.22, 1, 0.36, 1],
        staggerChildren: 0.1,
        delayChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 15 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
    },
  };

  return (
    <motion.div
      className={`
        relative max-w-md w-full rounded-3xl p-10
        backdrop-blur-xl bg-white/70 border border-white/40
        shadow-xl shadow-slate-200/40
        animate-edge-flow
        ${isLoggingIn ? 'glass-panel-active' : 'animate-breathe-idle'}
      `}
      variants={containerVariants}
      initial="hidden"
      animate="visible"
    >
      {/* Login Card Glow (入场后渐亮) */}
      <div className="absolute inset-0 rounded-3xl login-card-glow pointer-events-none" />

      <form onSubmit={handleSubmit} className="relative z-10 space-y-6">
        {/* Brand Title */}
        <motion.div className="text-center" variants={itemVariants}>
          <h1 className="text-5xl font-extralight tracking-tighter text-slate-900 mb-2">
            Cansolve
          </h1>
          <p className="text-sm text-slate-400 font-light tracking-wide">
            Data Intelligence, Clarified.
          </p>
        </motion.div>

        {/* Invitation Badge */}
        <motion.div className="flex justify-center" variants={itemVariants}>
          <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-500/15 border border-blue-400/30">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500" />
            </span>
            <span className="text-xs text-blue-600 font-medium tracking-wide">
              Invitation Only &middot; Internal Beta
            </span>
          </div>
        </motion.div>

        {/* Email Input */}
        <motion.div variants={itemVariants}>
          <label className="block text-xs text-slate-500 font-light mb-1.5 ml-1">
            Email
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="your@email.com"
            required
            disabled={isLoggingIn}
            className="
              w-full px-4 py-3 rounded-xl text-sm text-slate-800
              bg-slate-100/50 backdrop-blur-sm
              border border-transparent
              outline-none
              transition-all duration-300
              placeholder:text-slate-300
              focus:shadow-[0_0_20px_-5px_rgba(59,130,246,0.4)]
              focus:border-blue-200/50
              disabled:opacity-60
            "
          />
        </motion.div>

        {/* Password Input */}
        <motion.div variants={itemVariants}>
          <label className="block text-xs text-slate-500 font-light mb-1.5 ml-1">
            Password
          </label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              disabled={isLoggingIn}
              className="
                w-full px-4 py-3 pr-11 rounded-xl text-sm text-slate-800
                bg-slate-100/50 backdrop-blur-sm
                border border-transparent
                outline-none
                transition-all duration-300
                placeholder:text-slate-300
                focus:shadow-[0_0_20px_-5px_rgba(59,130,246,0.4)]
                focus:border-blue-200/50
                disabled:opacity-60
              "
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
              tabIndex={-1}
            >
              {showPassword ? (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                </svg>
              ) : (
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              )}
            </button>
          </div>
        </motion.div>

        {/* Remember Me */}
        <motion.div className="flex items-center gap-2" variants={itemVariants}>
          <button
            type="button"
            onClick={() => setRememberMe(!rememberMe)}
            className={`
              w-4 h-4 rounded border transition-all duration-200 flex items-center justify-center
              ${rememberMe
                ? 'bg-blue-500/80 border-blue-400/50'
                : 'bg-white/50 border-slate-300/50 hover:border-slate-400/50'
              }
            `}
          >
            {rememberMe && (
              <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            )}
          </button>
          <span className="text-xs text-slate-500 font-light">Remember me</span>
        </motion.div>

        {/* Error Message */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8, height: 0 }}
              animate={{ opacity: 1, y: 0, height: 'auto' }}
              exit={{ opacity: 0, y: -8, height: 0 }}
              className="px-4 py-3 rounded-xl bg-red-50/50 border border-red-200/40"
            >
              <p className="text-xs text-red-500 font-light">{error}</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Sign In Button */}
        <motion.div variants={itemVariants}>
          <motion.button
            type="submit"
            disabled={isLoggingIn}
            className="
              w-full py-3 rounded-xl text-sm font-medium text-white
              bg-blue-500/80 border border-blue-400/30
              transition-all duration-300
              hover:bg-blue-500/90 hover:shadow-[0_0_30px_-5px_rgba(59,130,246,0.5)]
              disabled:opacity-70 disabled:cursor-wait
            "
            whileHover={!isLoggingIn ? { scale: 1.01 } : undefined}
            whileTap={!isLoggingIn ? { scale: 0.98 } : undefined}
          >
            {isLoggingIn ? (
              <div className="flex items-center justify-center gap-2">
                <motion.div
                  className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                />
                <span>Signing in...</span>
              </div>
            ) : (
              'Sign In'
            )}
          </motion.button>
        </motion.div>

        {/* Footer */}
        <motion.p
          className="text-center text-xs text-slate-300 font-light"
          variants={itemVariants}
        >
          Secured by Cansolve AI
        </motion.p>
      </form>
    </motion.div>
  );
}
