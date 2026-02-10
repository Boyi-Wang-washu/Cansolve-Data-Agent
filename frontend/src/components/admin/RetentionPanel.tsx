'use client';

import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

interface RetentionPanelProps {
  d1: number;
  d7: number;
  d30: number;
}

export default function RetentionPanel({ d1, d7, d30 }: RetentionPanelProps) {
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

      const makeGauge = (name: string, value: number, center: [string, string], color: string) => ({
        type: 'gauge',
        center,
        radius: '70%',
        startAngle: 220,
        endAngle: -40,
        min: 0,
        max: 100,
        detail: {
          valueAnimation: true,
          fontSize: 18,
          fontWeight: 300,
          color: '#334155',
          offsetCenter: [0, '70%'],
        },
        title: {
          fontSize: 11,
          color: '#94a3b8',
          offsetCenter: [0, '90%'],
        },
        data: [{ value, name }],
        axisLine: {
          lineStyle: {
            width: 12,
            color: [
              [value / 100, color],
              [1, '#f1f5f9'],
            ],
          },
        },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { show: false },
        pointer: { show: false },
        progress: { show: false },
      });

      chart.setOption({
        series: [
          makeGauge('D1', d1, ['17%', '50%'], 'rgba(59, 130, 246, 0.7)'),
          makeGauge('D7', d7, ['50%', '50%'], 'rgba(139, 92, 246, 0.7)'),
          makeGauge('D30', d30, ['83%', '50%'], 'rgba(16, 185, 129, 0.7)'),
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
  }, [d1, d7, d30]);

  return (
    <motion.div
      className="rounded-2xl p-5 backdrop-blur-xl bg-white/70 border border-white/40 shadow-lg shadow-slate-200/30 chart-breathe"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.6 }}
    >
      <h3 className="text-sm font-medium text-slate-700 mb-3">User Retention</h3>
      <div ref={chartRef} style={{ width: '100%', height: 320 }} />
    </motion.div>
  );
}
