'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || '';
const POLL_INTERVAL = 30_000; // 30 seconds

interface DashboardData {
  user_growth: {
    dates: string[];
    daily_new: number[];
    cumulative: number[];
    total_users: number;
    growth_rate: number;
  };
  activity: {
    dau: number;
    wau: number;
    mau: number;
    avg_session_seconds: number;
  };
  retention: {
    d1: number;
    d7: number;
    d30: number;
  };
  feature_usage: {
    dates: string[];
    uploads: number[];
    queries: number[];
    exports: number[];
    total_queries: number;
    queries_per_user: number;
  };
  quality: {
    dates: string[];
    success_rates: number[];
    retry_rates: number[];
    avg_response_ms: number[];
    overall_success_rate: number;
    overall_avg_ms: number;
  };
  generated_at: string;
}

interface UseDashboardReturn {
  data: DashboardData | null;
  isLoading: boolean;
  error: string | null;
  lastUpdated: string | null;
  refresh: () => void;
}

export function useDashboard(): UseDashboardReturn {
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch(`${API_BASE}/api/admin/dashboard`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json: DashboardData = await res.json();
      setData(json);
      setLastUpdated(new Date().toLocaleTimeString('zh-CN'));
    } catch (e: any) {
      setError(e.message || 'Failed to fetch dashboard data');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refresh = useCallback(() => {
    setIsLoading(true);
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    fetchData();
    timerRef.current = setInterval(fetchData, POLL_INTERVAL);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [fetchData]);

  return { data, isLoading, error, lastUpdated, refresh };
}
