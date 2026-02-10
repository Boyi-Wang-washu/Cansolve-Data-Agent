'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/use-auth';
import LoginCard from '@/components/LoginCard';
import FloatingParticles from '@/components/FloatingParticles';

export default function LoginPage() {
  const { isAuthenticated, isLoading, isAdmin } = useAuth();
  const router = useRouter();

  // 已登录根据角色跳转
  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.push(isAdmin ? '/admin/dashboard' : '/');
    }
  }, [isLoading, isAuthenticated, isAdmin, router]);

  // Loading 或已认证时不渲染
  if (isLoading || isAuthenticated) return null;

  return (
    <>
      {/* 全屏渐变背景 */}
      <div className="fixed inset-0 bg-gradient-to-br from-slate-50 via-slate-100 to-blue-50/30 -z-10" />

      {/* 浮动粒子 */}
      <FloatingParticles />

      {/* 居中 LoginCard */}
      <div className="flex items-center justify-center min-h-screen px-4">
        <LoginCard />
      </div>
    </>
  );
}
