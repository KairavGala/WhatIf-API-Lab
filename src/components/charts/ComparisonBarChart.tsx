import React, { useState } from 'react';
import type { BusinessSupplyOutputs } from '../../engine/types.js';

interface ComparisonBarChartProps {
  currentOutputs: BusinessSupplyOutputs;
  baselineOutputs: BusinessSupplyOutputs;
}

export const ComparisonBarChart: React.FC<ComparisonBarChartProps> = ({
  currentOutputs,
  baselineOutputs,
}) => {
  const [hoveredMetric, setHoveredMetric] = useState<string | null>(null);

  const metrics = [
    {
      id: 'revenue',
      label: 'Gross Revenue',
      current: currentOutputs.revenue,
      baseline: baselineOutputs.revenue,
      color: '#38bdf8', // Cyan
    },
    {
      id: 'totalCost',
      label: 'Total Cost',
      current: currentOutputs.totalCost,
      baseline: baselineOutputs.totalCost,
      color: '#f59e0b', // Amber
    },
    {
      id: 'profit',
      label: 'Net Profit',
      current: currentOutputs.profit,
      baseline: baselineOutputs.profit,
      color: currentOutputs.profit >= 0 ? '#10b981' : '#ef4444', // Green or Red
    },
  ];

  // Calculate Y-scale bounds
  const allValues = metrics.flatMap((m) => [m.current, m.baseline]);
  const maxVal = Math.max(...allValues, 10000);
  const minVal = Math.min(...allValues, 0);

  const chartHeight = 180;
  const chartWidth = 500;
  const zeroY = minVal < 0 ? chartHeight * (maxVal / (maxVal - minVal)) : chartHeight;

  const getY = (val: number) => {
    if (minVal < 0) {
      return zeroY - (val / (maxVal - minVal)) * chartHeight;
    }
    return chartHeight - (val / maxVal) * chartHeight;
  };

  const groupWidth = 120;
  const barWidth = 36;
  const gap = 12;

  return (
    <div className="chart-card">
      <div className="chart-header">
        <div>
          <h4 className="chart-title">Baseline vs Current Financials</h4>
          <p className="chart-subtitle">Direct comparison of revenue, total cost, and operating profit.</p>
        </div>
        <div className="chart-legend">
          <span className="legend-item"><span className="legend-box box-baseline"></span> Baseline</span>
          <span className="legend-item"><span className="legend-box box-current"></span> Current</span>
        </div>
      </div>

      <div className="svg-container">
        <svg viewBox={`0 0 ${chartWidth} ${chartHeight + 50}`} className="analytics-svg" aria-label="Financial comparison chart">
          {/* Horizontal Gridlines */}
          <line x1="30" y1="20" x2={chartWidth - 20} y2="20" stroke="#334155" strokeDasharray="3,3" strokeWidth="1" />
          <line x1="30" y1={chartHeight / 2} x2={chartWidth - 20} y2={chartHeight / 2} stroke="#334155" strokeDasharray="3,3" strokeWidth="1" />
          <line x1="30" y1={zeroY} x2={chartWidth - 20} y2={zeroY} stroke="#64748b" strokeWidth="1.5" />

          {/* Grouped Bars */}
          {metrics.map((m, idx) => {
            const groupX = 60 + idx * (groupWidth + 30);
            const baseBarX = groupX;
            const curBarX = groupX + barWidth + gap;

            const baseBarY = getY(Math.max(0, m.baseline));
            const baseBarHeight = Math.max(2, Math.abs(getY(m.baseline) - zeroY));

            const curBarY = m.current >= 0 ? getY(m.current) : zeroY;
            const curBarHeight = Math.max(2, Math.abs(getY(m.current) - zeroY));

            const delta = m.current - m.baseline;
            const deltaPct = m.baseline !== 0 ? Math.round(((delta / Math.abs(m.baseline)) * 100) * 10) / 10 : 0;
            const isHovered = hoveredMetric === m.id;

            return (
              <g
                key={m.id}
                className="chart-bar-group"
                onMouseEnter={() => setHoveredMetric(m.id)}
                onMouseLeave={() => setHoveredMetric(null)}
              >
                {/* Baseline Bar */}
                <rect
                  x={baseBarX}
                  y={baseBarY}
                  width={barWidth}
                  height={baseBarHeight}
                  rx="4"
                  fill="#475569"
                  opacity={isHovered ? 0.9 : 0.6}
                  stroke="#64748b"
                  strokeDasharray="2,2"
                />

                {/* Current Bar */}
                <rect
                  x={curBarX}
                  y={curBarY}
                  width={barWidth}
                  height={curBarHeight}
                  rx="4"
                  fill={m.color}
                  opacity={isHovered ? 1 : 0.85}
                />

                {/* Values atop bars */}
                <text
                  x={baseBarX + barWidth / 2}
                  y={baseBarY - 6}
                  textAnchor="middle"
                  className="chart-bar-label bar-label-muted"
                >
                  ${Math.round(m.baseline / 1000)}k
                </text>

                <text
                  x={curBarX + barWidth / 2}
                  y={curBarY - 6}
                  textAnchor="middle"
                  className="chart-bar-label bar-label-bold"
                  fill={m.color}
                >
                  ${Math.round(m.current / 1000)}k
                </text>

                {/* Delta Pill tag */}
                {delta !== 0 && (
                  <text
                    x={groupX + barWidth + gap / 2}
                    y={Math.min(baseBarY, curBarY) - 18}
                    textAnchor="middle"
                    className={`chart-delta-tag ${deltaPct >= 0 ? 'tag-pos' : 'tag-neg'}`}
                  >
                    {deltaPct >= 0 ? '+' : ''}{deltaPct}%
                  </text>
                )}

                {/* Metric X-Axis Label */}
                <text
                  x={groupX + barWidth + gap / 2}
                  y={chartHeight + 30}
                  textAnchor="middle"
                  className="chart-axis-label"
                >
                  {m.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="chart-footer-note">
        <span>Net Profit Shift: <strong>{Number(currentOutputs?.profit ?? 0) >= Number(baselineOutputs?.profit ?? 0) ? '+' : ''}${Math.round(Number(currentOutputs?.profit ?? 0) - Number(baselineOutputs?.profit ?? 0)).toLocaleString()}</strong></span>
        <span>Current Margin: <strong>{Number(currentOutputs?.profitMarginPercent ?? 0).toFixed(1)}%</strong> vs Base: <strong>{Number(baselineOutputs?.profitMarginPercent ?? 0).toFixed(1)}%</strong></span>
      </div>
    </div>
  );
};
