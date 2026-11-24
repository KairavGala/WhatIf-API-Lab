import React, { useState } from 'react';
import type { SensitivityResult, SensitivityPoint } from '../../engine/analytics/types.js';

interface SensitivityLineChartProps {
  sensitivity: SensitivityResult;
  selectedMetric?: 'profit' | 'revenue' | 'unitsSold';
  onChangeMetric?: (metric: 'profit' | 'revenue' | 'unitsSold') => void;
}

export const SensitivityLineChart: React.FC<SensitivityLineChartProps> = ({
  sensitivity,
  selectedMetric = 'profit',
  onChangeMetric,
}) => {
  const [hoveredPoint, setHoveredPoint] = useState<SensitivityPoint | null>(null);

  const points = sensitivity.points;
  if (points.length === 0) return null;

  const metricMeta = {
    profit: { label: 'Net Profit', unit: '$', color: '#10b981', format: (v: number) => `$${Math.round(v).toLocaleString()}` },
    revenue: { label: 'Gross Revenue', unit: '$', color: '#38bdf8', format: (v: number) => `$${Math.round(v).toLocaleString()}` },
    unitsSold: { label: 'Units Sold', unit: 'u', color: '#f59e0b', format: (v: number) => `${Math.round(v).toLocaleString()} u` },
  }[selectedMetric];

  // Min / Max X
  const minX = points[0].inputValue;
  const maxX = points[points.length - 1].inputValue;
  const spanX = Math.max(1, maxX - minX);

  // Min / Max Y
  const valuesY = points.map((p) => p.outputs[selectedMetric]);
  const maxY = Math.max(...valuesY, 100);
  const minY = Math.min(...valuesY, 0);
  const spanY = Math.max(1, maxY - minY);

  const chartWidth = 560;
  const chartHeight = 220;
  const padLeft = 65;
  const padRight = 35;
  const padTop = 25;
  const padBottom = 35;

  const innerW = chartWidth - padLeft - padRight;
  const innerH = chartHeight - padTop - padBottom;

  const getX = (val: number) => padLeft + ((val - minX) / spanX) * innerW;
  const getY = (val: number) => padTop + innerH - ((val - minY) / spanY) * innerH;

  // Zero line if negative values exist
  const zeroY = minY < 0 ? getY(0) : null;

  // Path coordinates
  const pathD = points
    .map((p, idx) => {
      const x = getX(p.inputValue);
      const y = getY(p.outputs[selectedMetric]);
      return `${idx === 0 ? 'M' : 'L'} ${x} ${y}`;
    })
    .join(' ');

  // Current simulation point coordinates
  const currentPt = points.find((p) => p.isCurrent) || points[0];
  const curX = getX(currentPt.inputValue);
  const curY = getY(currentPt.outputs[selectedMetric]);

  // Baseline point coordinates
  const baselinePt = points.find((p) => p.isBaseline);
  const baseX = baselinePt ? getX(baselinePt.inputValue) : null;

  return (
    <div className="chart-card">
      <div className="chart-header">
        <div>
          <h4 className="chart-title">Sensitivity Curve: {sensitivity.targetLabel} &rarr; {metricMeta.label}</h4>
          <p className="chart-subtitle">
            Hypothetical deterministic sweep varying {sensitivity.targetLabel} across operational boundaries.
          </p>
        </div>

        {/* Metric Selector Tabs */}
        {onChangeMetric && (
          <div className="metric-toggle-group">
            <button
              className={`metric-toggle-btn ${selectedMetric === 'profit' ? 'active' : ''}`}
              onClick={() => onChangeMetric('profit')}
            >
              Profit
            </button>
            <button
              className={`metric-toggle-btn ${selectedMetric === 'revenue' ? 'active' : ''}`}
              onClick={() => onChangeMetric('revenue')}
            >
              Revenue
            </button>
            <button
              className={`metric-toggle-btn ${selectedMetric === 'unitsSold' ? 'active' : ''}`}
              onClick={() => onChangeMetric('unitsSold')}
            >
              Volume
            </button>
          </div>
        )}
      </div>

      <div className="svg-container">
        <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="analytics-svg" aria-label="Sensitivity curve">
          {/* Grid lines */}
          <line x1={padLeft} y1={padTop} x2={chartWidth - padRight} y2={padTop} stroke="#334155" strokeDasharray="3,3" strokeWidth="1" />
          <line x1={padLeft} y1={padTop + innerH / 2} x2={chartWidth - padRight} y2={padTop + innerH / 2} stroke="#334155" strokeDasharray="3,3" strokeWidth="1" />
          <line x1={padLeft} y1={padTop + innerH} x2={chartWidth - padRight} y2={padTop + innerH} stroke="#475569" strokeWidth="1" />

          {/* Zero horizontal axis if exists */}
          {zeroY !== null && (
            <line x1={padLeft} y1={zeroY} x2={chartWidth - padRight} y2={zeroY} stroke="#94a3b8" strokeDasharray="2,2" strokeWidth="1" />
          )}

          {/* Baseline Vertical Reference Line */}
          {baseX !== null && (
            <g className="baseline-reference-marker">
              <line x1={baseX} y1={padTop} x2={baseX} y2={padTop + innerH} stroke="#64748b" strokeDasharray="4,4" strokeWidth="1.5" />
              <text x={baseX} y={padTop - 8} textAnchor="middle" className="chart-ref-label">
                Baseline
              </text>
            </g>
          )}

          {/* Current Simulation Vertical Reference Line */}
          <line x1={curX} y1={padTop} x2={curX} y2={padTop + innerH} stroke="rgba(56, 189, 248, 0.4)" strokeWidth="1.5" />

          {/* Sensitivity Polyline */}
          <path d={pathD} fill="none" stroke={metricMeta.color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

          {/* Data Points */}
          {points.map((pt, idx) => {
            const x = getX(pt.inputValue);
            const y = getY(pt.outputs[selectedMetric]);
            const isHovered = hoveredPoint === pt;

            return (
              <g
                key={idx}
                className="sensitivity-dot-group"
                onMouseEnter={() => setHoveredPoint(pt)}
                onMouseLeave={() => setHoveredPoint(null)}
              >
                <circle
                  cx={x}
                  cy={y}
                  r={pt.isCurrent ? 7 : isHovered ? 6 : 4}
                  fill={pt.isCurrent ? '#38bdf8' : metricMeta.color}
                  stroke="#0f172a"
                  strokeWidth="2"
                  className={pt.isCurrent ? 'pulse-dot-circle' : ''}
                />
              </g>
            );
          })}

          {/* Current Point Halo / Pin Callout */}
          <circle cx={curX} cy={curY} r="10" fill="none" stroke="#38bdf8" strokeWidth="1.5" opacity="0.7" />
          <text x={curX} y={curY - 14} textAnchor="middle" className="chart-active-tag">
            Current Active ({metricMeta.format(currentPt.outputs[selectedMetric])})
          </text>

          {/* Y-Axis Labels */}
          <text x={padLeft - 8} y={padTop + 4} textAnchor="end" className="chart-axis-label">
            {metricMeta.format(maxY)}
          </text>
          <text x={padLeft - 8} y={padTop + innerH} textAnchor="end" className="chart-axis-label">
            {metricMeta.format(minY)}
          </text>

          {/* X-Axis Labels */}
          <text x={padLeft} y={chartHeight - 10} textAnchor="start" className="chart-axis-label">
            {sensitivity.targetVariable.includes('Price') || sensitivity.targetVariable.includes('Cost') ? `$${minX}` : `${minX} u`}
          </text>
          <text x={chartWidth - padRight} y={chartHeight - 10} textAnchor="end" className="chart-axis-label">
            {sensitivity.targetVariable.includes('Price') || sensitivity.targetVariable.includes('Cost') ? `$${maxX}` : `${maxX} u`}
          </text>
        </svg>
      </div>

      {/* Tooltip / Active Point Details */}
      <div className="sensitivity-status-bar">
        {hoveredPoint ? (
          <div className="status-hover-detail">
            <span>Swept Value: <strong>{sensitivity.targetLabel} = {hoveredPoint.inputValue.toLocaleString()}</strong></span>
            <span>Profit: <strong>${Math.round(hoveredPoint.outputs.profit).toLocaleString()}</strong></span>
            <span>Revenue: <strong>${Math.round(hoveredPoint.outputs.revenue).toLocaleString()}</strong></span>
            <span>Margin: <strong>{Number(hoveredPoint.outputs?.profitMarginPercent ?? 0).toFixed(1)}%</strong></span>
          </div>
        ) : (
          <div className="status-current-detail">
            <span>Active Position: <strong>{sensitivity.targetLabel} = {sensitivity.currentValue.toLocaleString()}</strong></span>
            <span>Active Profit: <strong>${Math.round(currentPt.outputs.profit).toLocaleString()}</strong></span>
            {sensitivity.profitElasticity !== null && (
              <span className="elasticity-badge">
                Elasticity: <strong>{Number(sensitivity.profitElasticity ?? 0).toFixed(2)}x</strong>
                <small> (+10% {sensitivity.targetLabel} &rarr; {(Number(sensitivity.profitElasticity ?? 0) * 10).toFixed(1)}% profit)</small>
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
