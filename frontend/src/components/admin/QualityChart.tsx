'use client';

import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

interface QualityChartProps {
  dates: string[];
  successRates: number[];
  avgResponseMs: number[];
}

export default function QualityChart({ dates, successRates, avgResponseMs }: QualityChartProps) {
  const chartRef = useRef<HTMLDivElement>(null);
  const instanceRef = useRef<any>(null);

  useEffect(() => {
    let chart: any;
    const initChart = async () => {
      const echarts = await import('echarts');
      if (!chartRef.current) return;

      if (instanceRef.current) {
        instanceRef.current.dispose();
      }

      chart = echarts.init(chartRef.current);
      instanceRef.current = chart;

      chart.setOption({
        tooltip: { trigger: 'axis' },
        legend: {
          data: ['Success Rate (%)', 'Avg Response (ms)'],
          top: 4,
          right: 16,
          textStyle: { fontSize: 11, color: '#94a3b8' },
        },
        grid: { left: '3%', right: '4%', bottom: '3%', top: 50, containLabel: true },
        xAxis: {
          type: 'category',
          data: dates,
          axisLabel: { fontSize: 10, color: '#94a3b8', rotate: dates.length > 15 ? 45 : 0 },
          axisLine: { lineStyle: { color: '#e2e8f0' } },
        },
        yAxis: [
          {
            type: 'value',
            name: '%',
            min: 0,
            max: 100,
            nameTextStyle: { fontSize: 10, color: '#94a3b8' },
            axisLabel: { fontSize: 10, color: '#94a3b8' },
            splitLine: { lineStyle: { color: '#f1f5f9' } },
          },
          {
            type: 'value',
            name: 'ms',
            nameTextStyle: { fontSize: 10, color: '#94a3b8' },
            axisLabel: { fontSize: 10, color: '#94a3b8' },
            splitLine: { show: false },
          },
        ],
        series: [
          {
            name: 'Success Rate (%)',
            type: 'line',
            data: successRates,
            smooth: true,
            lineStyle: { width: 2, color: '#10B981' },
            areaStyle: { color: 'rgba(16, 185, 129, 0.08)' },
            symbol: 'circle',
            symbolSize: 4,
          },
          {
            name: 'Avg Response (ms)',
            type: 'bar',
            yAxisIndex: 1,
            data: avgResponseMs,
            itemStyle: { color: 'rgba(245, 158, 11, 0.5)', borderRadius: [4, 4, 0, 0] },
          },
        ],
        backgroundColor: 'transparent',
      });

      const handleResize = () => chart?.resize();
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    };

    initChart();

    return () => {
      if (instanceRef.current) {
        instanceRef.current.dispose();
        instanceRef.current = null;
      }
    };
  }, [dates, successRates, avgResponseMs]);

  return (
    <motion.div
      className="rounded-2xl p-5 backdrop-blur-xl bg-white/70 border border-white/40 shadow-lg shadow-slate-200/30 chart-breathe"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.5 }}
    >
      <h3 className="text-sm font-medium text-slate-700 mb-3">Quality Metrics</h3>
      <div ref={chartRef} style={{ width: '100%', height: 320 }} />
    </motion.div>
  );
}
