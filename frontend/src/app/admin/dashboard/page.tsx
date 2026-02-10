'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/use-auth';
import { useDashboard } from '@/lib/use-dashboard';
import DashboardHeader from '@/components/admin/DashboardHeader';
import MetricCard from '@/components/admin/MetricCard';
import UserGrowthChart from '@/components/admin/UserGrowthChart';
import FeatureUsageChart from '@/components/admin/FeatureUsageChart';
import QualityChart from '@/components/admin/QualityChart';
import RetentionPanel from '@/components/admin/RetentionPanel';
import SessionIndicator from '@/components/SessionIndicator';

export default function AdminDashboardPage() {
  const { isAuthenticated, isLoading: authLoading, isAdmin } = useAuth();
  const { data, isLoading, error, lastUpdated, refresh } = useDashboard();
  const router = useRouter();

  // Auth guard: must be admin
  useEffect(() => {
    if (!authLoading && (!isAuthenticated || !isAdmin)) {
      router.push('/login');
    }
  }, [authLoading, isAuthenticated, isAdmin, router]);

  if (authLoading || !isAuthenticated || !isAdmin) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-50 to-slate-100">
      {/* Top bar (SessionIndicator self-positions as fixed top-right) */}
      <SessionIndicator />

      <div className="max-w-7xl mx-auto px-6 py-8 pt-16">
        <DashboardHeader
          lastUpdated={lastUpdated}
          onRefresh={refresh}
          isLoading={isLoading}
        />

        {error && (
          <div className="mb-6 px-4 py-3 rounded-xl bg-red-50/50 border border-red-200/40">
            <p className="text-xs text-red-500 font-light">{error}</p>
          </div>
        )}

        {/* KPI Cards Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <MetricCard
            title="DAU"
            value={data?.activity.dau ?? '-'}
            subtitle="Daily Active Users"
            jarvis
            delay={0.1}
          />
          <MetricCard
            title="Total Queries"
            value={data?.feature_usage.total_queries ?? '-'}
            subtitle={`${data?.feature_usage.queries_per_user ?? 0} per user`}
            jarvis
            delay={0.15}
          />
          <MetricCard
            title="Success Rate"
            value={data ? `${data.quality.overall_success_rate}%` : '-'}
            subtitle="Query execution"
            jarvis
            delay={0.2}
          />
          <MetricCard
            title="Avg Response"
            value={data ? `${data.quality.overall_avg_ms}ms` : '-'}
            subtitle="Query latency"
            jarvis
            delay={0.25}
          />
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
          <UserGrowthChart
            dates={data?.user_growth.dates ?? []}
            dailyNew={data?.user_growth.daily_new ?? []}
            cumulative={data?.user_growth.cumulative ?? []}
          />
          <FeatureUsageChart
            dates={data?.feature_usage.dates ?? []}
            uploads={data?.feature_usage.uploads ?? []}
            queries={data?.feature_usage.queries ?? []}
            exports={data?.feature_usage.exports ?? []}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <QualityChart
            dates={data?.quality.dates ?? []}
            successRates={data?.quality.success_rates ?? []}
            avgResponseMs={data?.quality.avg_response_ms ?? []}
          />
          <RetentionPanel
            d1={data?.retention.d1 ?? 0}
            d7={data?.retention.d7 ?? 0}
            d30={data?.retention.d30 ?? 0}
          />
        </div>

        {/* Footer */}
        <div className="text-center mt-8 py-4">
          <p className="text-xs text-slate-300 font-light">
            Cansolve Operations Dashboard &middot; Auto-refresh every 30s
          </p>
        </div>
      </div>
    </div>
  );
}
