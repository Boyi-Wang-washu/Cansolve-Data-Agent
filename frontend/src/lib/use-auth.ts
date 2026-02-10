'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';

const CREDENTIALS: Record<string, { password: string; role: 'admin' | 'user' }> = {
  'admin@cansolve.ai': { password: 'cansolve2026', role: 'admin' },
  'user@cansolve.ai': { password: 'cansolve2026', role: 'user' },
};

const AUTH_KEY = 'cansolve_auth';

interface AuthUser {
  email: string;
  role: 'admin' | 'user';
  loginAt: string;
}

interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: AuthUser | null;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
}

export function useAuth(): AuthState {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const router = useRouter();

  // Check localStorage on mount (防止 SSR hydration 闪烁)
  useEffect(() => {
    try {
      const stored = localStorage.getItem(AUTH_KEY);
      if (stored) {
        const parsed: AuthUser = JSON.parse(stored);
        setUser(parsed);
        setIsAuthenticated(true);
      }
    } catch {
      localStorage.removeItem(AUTH_KEY);
    }
    setIsLoading(false);
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<boolean> => {
    const cred = CREDENTIALS[email];
    if (cred && password === cred.password) {
      const authUser: AuthUser = {
        email,
        role: cred.role,
        loginAt: new Date().toISOString(),
      };
      localStorage.setItem(AUTH_KEY, JSON.stringify(authUser));
      setUser(authUser);
      setIsAuthenticated(true);
      return true;
    }
    return false;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(AUTH_KEY);
    setUser(null);
    setIsAuthenticated(false);
    router.push('/login');
  }, [router]);

  const isAdmin = user?.role === 'admin';

  return { isAuthenticated, isLoading, user, isAdmin, login, logout };
}
