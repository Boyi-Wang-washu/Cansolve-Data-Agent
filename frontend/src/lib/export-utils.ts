/**
 * Export Utilities for Cansolve Data Agent
 * =========================================
 * Phase 2.2: PDF / HTML / PNG export functionality
 */

import type { ChartItem } from '@/components/vibe/AnalysisResultPanel';

// ====================================================================
// Analytics tracking helper
// ====================================================================

function trackExport(format: string) {
  try {
    const stored = localStorage.getItem('cansolve_auth');
    const email = stored ? JSON.parse(stored).email : undefined;
    const apiBase = process.env.NEXT_PUBLIC_API_URL || '';
    fetch(`${apiBase}/api/admin/track-export`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ export_format: format, user_email: email }),
    }).catch(() => {});
  } catch {}
}

// ====================================================================
// PDF Export (html2canvas + jsPDF)
// ====================================================================

export async function exportToPDF(element: HTMLElement, title: string): Promise<void> {
  trackExport('pdf');
  // Dynamic import to avoid SSR issues
  const html2canvas = (await import('html2canvas')).default;
  const { jsPDF } = await import('jspdf');

  const canvas = await html2canvas(element, {
    scale: 2,
    backgroundColor: '#f8fafc',
    useCORS: true,
    logging: false,
    windowWidth: element.scrollWidth,
    windowHeight: element.scrollHeight,
  });

  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const imgWidth = pageWidth;
  const imgHeight = (canvas.height * imgWidth) / canvas.width;

  // Handle multi-page PDF
  let heightLeft = imgHeight;
  let position = 0;

  pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
  heightLeft -= pageHeight;

  while (heightLeft > 0) {
    position = heightLeft - imgHeight;
    pdf.addPage();
    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;
  }

  pdf.save(`${title}_analysis_report.pdf`);
}

// ====================================================================
// HTML Export (Standalone file with embedded ECharts)
// ====================================================================

export function exportToHTML(
  charts: ChartItem[],
  report: string,
  title: string
): void {
  trackExport('html');
  const chartsJSON = charts.map((c) => ({
    title: c.title,
    type: c.chart_type,
    option: c.echarts_option,
  }));

  const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHTML(title)} - Analysis Report | Cansolve</title>
  <script src="https://cdn.jsdelivr.net/npm/echarts@5/dist/echarts.min.js"><\/script>
  <script src="https://cdn.jsdelivr.net/npm/marked@12/marked.min.js"><\/script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      max-width: 1000px;
      margin: 0 auto;
      padding: 40px 24px;
      background: linear-gradient(to bottom right, #f8fafc, #f1f5f9);
      color: #334155;
      line-height: 1.6;
    }
    .header {
      text-align: center;
      margin-bottom: 40px;
      padding-bottom: 24px;
      border-bottom: 1px solid #e2e8f0;
    }
    .header h1 { font-size: 24px; color: #1e293b; font-weight: 500; }
    .header p { font-size: 12px; color: #94a3b8; margin-top: 8px; }
    .chart-card {
      background: white;
      border-radius: 16px;
      padding: 20px;
      margin-bottom: 24px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04);
    }
    .chart-card h3 {
      font-size: 14px;
      color: #1e293b;
      font-weight: 500;
      margin-bottom: 4px;
    }
    .chart-card .type-badge {
      font-size: 10px;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .chart { height: 400px; margin-top: 12px; }
    .report-card {
      background: white;
      border-radius: 16px;
      padding: 32px;
      margin-top: 24px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.06), 0 1px 2px rgba(0,0,0,0.04);
    }
    .report-card h1 { font-size: 20px; color: #1e293b; margin: 16px 0 12px; font-weight: 500; }
    .report-card h2 { font-size: 16px; color: #334155; margin: 20px 0 8px; font-weight: 500; padding-bottom: 6px; border-bottom: 1px solid #f1f5f9; }
    .report-card h3 { font-size: 14px; color: #475569; margin: 16px 0 6px; font-weight: 500; }
    .report-card p { font-size: 14px; color: #475569; margin-bottom: 8px; }
    .report-card ul, .report-card ol { padding-left: 20px; margin-bottom: 12px; }
    .report-card li { font-size: 14px; color: #475569; margin-bottom: 4px; }
    .report-card strong { color: #1e293b; }
    .report-card code { background: #f0f9ff; color: #2563eb; padding: 2px 6px; border-radius: 4px; font-size: 12px; }
    .footer { text-align: center; margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #94a3b8; }
  </style>
</head>
<body>
  <div class="header">
    <h1>${escapeHTML(title)} - Analysis Report</h1>
    <p>Generated by Cansolve Data Agent · ${new Date().toLocaleString('zh-CN')}</p>
  </div>

  ${charts
    .map(
      (chart, i) => `
  <div class="chart-card">
    <h3>${escapeHTML(chart.title)}</h3>
    <span class="type-badge">${escapeHTML(chart.chart_type)}</span>
    <div id="chart-${i}" class="chart"></div>
  </div>`
    )
    .join('\n')}

  <div class="report-card" id="report-content"></div>

  <div class="footer">
    <p>Powered by Cansolve &copy; ${new Date().getFullYear()}</p>
  </div>

  <script>
    // Render Charts
    var chartConfigs = ${JSON.stringify(chartsJSON)};
    chartConfigs.forEach(function(cfg, i) {
      var el = document.getElementById('chart-' + i);
      if (el) {
        var chart = echarts.init(el);
        var opt = cfg.option;
        opt.backgroundColor = 'transparent';
        chart.setOption(opt);
      }
    });

    // Render Report
    var reportMD = ${JSON.stringify(report)};
    if (typeof marked !== 'undefined' && reportMD) {
      document.getElementById('report-content').innerHTML = marked.parse(reportMD);
    }

    // Responsive
    window.addEventListener('resize', function() {
      chartConfigs.forEach(function(_, i) {
        var el = document.getElementById('chart-' + i);
        if (el) {
          var inst = echarts.getInstanceByDom(el);
          if (inst) inst.resize();
        }
      });
    });
  <\/script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${title}_analysis_report.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ====================================================================
// PNG Export (html2canvas)
// ====================================================================

export async function exportToPNG(element: HTMLElement, title: string): Promise<void> {
  trackExport('png');
  const html2canvas = (await import('html2canvas')).default;

  const canvas = await html2canvas(element, {
    scale: 2,
    backgroundColor: '#f8fafc',
    useCORS: true,
    logging: false,
    windowWidth: element.scrollWidth,
    windowHeight: element.scrollHeight,
  });

  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = `${title}_analysis_report.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

// ====================================================================
// Helpers
// ====================================================================

function escapeHTML(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
