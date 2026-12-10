import Chart from 'chart.js/auto';
import { getLang, t } from '../i18n.js';
import { formatForecastLabel } from '../utils/datetime.js';
import { summarizeTrend } from '../utils/transform.js';

Chart.defaults.font.family =
  "'Segoe UI', system-ui, -apple-system, 'Helvetica Neue', Arial, sans-serif";

let chartInstance = null;
let lastRender = null;

function cssVar(name, fallback) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

function hexToRgba(color, alpha) {
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim());
  if (!match) return `rgba(2, 132, 199, ${alpha})`;
  const hex = match[1].length === 3 ? match[1].split('').map((c) => c + c).join('') : match[1];
  const int = Number.parseInt(hex, 16);
  const r = (int >> 16) & 255;
  const g = (int >> 8) & 255;
  const b = int & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function buildChartSummary(points) {
  const { min, max, direction } = summarizeTrend(points);
  const trendKey =
    direction === 'rising'
      ? 'chart.summary.rising'
      : direction === 'falling'
        ? 'chart.summary.falling'
        : 'chart.summary.stable';
  return t('chart.summary.text', { trend: t(trendKey), min, max });
}

export function renderChart(canvas, points, { withDate = false } = {}) {
  if (!canvas || !points) return '';

  lastRender = { canvas, points, withDate };

  const accent = cssVar('--chart-line', '#0284c7');
  const grid = cssVar('--chart-grid', 'rgba(15, 23, 42, 0.08)');
  const tick = cssVar('--chart-tick', '#64748b');
  const tooltipBg = cssVar('--chart-tooltip-bg', '#0f172a');
  const tooltipText = cssVar('--chart-tooltip-text', '#f8fafc');
  const surface = cssVar('--surface-solid', '#ffffff');
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const labels = points.map((point) =>
    formatForecastLabel(point.dt, point.timezone ?? 0, getLang(), withDate),
  );
  const temps = points.map((point) => point.temp);

  const config = {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: t('forecast.series'),
          data: temps,
          borderColor: accent,
          backgroundColor: (context) => {
            const { ctx, chartArea } = context.chart;
            if (!chartArea) return hexToRgba(accent, 0.12);
            const gradient = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
            gradient.addColorStop(0, hexToRgba(accent, 0.32));
            gradient.addColorStop(1, hexToRgba(accent, 0.02));
            return gradient;
          },
          fill: true,
          tension: 0.35,
          borderWidth: 2.5,
          pointRadius: points.length > 20 ? 0 : 3,
          pointHoverRadius: 5,
          pointBackgroundColor: accent,
          pointBorderColor: surface,
          pointBorderWidth: 2,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: reduceMotion ? false : { duration: 450 },
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: tooltipBg,
          titleColor: tooltipText,
          bodyColor: tooltipText,
          borderColor: accent,
          borderWidth: 1,
          padding: 10,
          displayColors: false,
          callbacks: {
            label: (context) => `${context.parsed.y} °C`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: {
            color: tick,
            maxRotation: 0,
            autoSkip: true,
            maxTicksLimit: 8,
            font: { size: 11 },
          },
        },
        y: {
          grid: { color: grid },
          border: { display: false },
          grace: '10%',
          ticks: {
            color: tick,
            callback: (value) => `${value}°`,
            font: { size: 11 },
          },
        },
      },
    },
  };

  chartInstance?.destroy();
  chartInstance = new Chart(canvas.getContext('2d'), config);

  return buildChartSummary(points);
}

export function redrawChart() {
  if (!lastRender) return '';
  return renderChart(lastRender.canvas, lastRender.points, { withDate: lastRender.withDate });
}

export function destroyChart() {
  chartInstance?.destroy();
  chartInstance = null;
  lastRender = null;
}
