import React, { useState } from 'react';
import type { ImpactAnalysisReport } from '../../engine/analytics/types.js';

interface InputOutputImpactChartProps {
  report: ImpactAnalysisReport;
}

export const InputOutputImpactChart: React.FC<InputOutputImpactChartProps> = ({ report }) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  // Combine changed inputs and affected outputs to compare input causes vs output effects
  const items = [
    ...report.changedInputs.map((i) => ({ ...i, type: 'Input Variable' })),
    ...report.affectedOutputs.map((o) => ({ ...o, type: 'Output Metric' })),
  ];

  if (items.length === 0) {
    return (
      <div className="chart-card chart-empty-state">
        <h4 className="chart-title">Input vs Output Impact Divergence</h4>
        <p className="chart-empty-msg">No variables modified. System is currently at baseline.</p>
      </div>
    );
  }

  // Calculate percentage limits (capped between -100% and +200% for readability)
  const maxPct = Math.max(...items.map((i) => Math.abs(i.deltaPercent ?? 0)), 20);
  const chartWidth = 540;
  const chartHeight = Math.max(160, items.length * 28 + 40);
  const centerX = 270;
  const barHeight = 16;
  const maxBarLength = 190;

  return (
    <div className="chart-card">
      <div className="chart-header">
        <div>
          <h4 className="chart-title">Input vs Output Relative Impact (% Shift from Baseline)</h4>
          <p className="chart-subtitle">Directly observe whether outputs amplify or dampen input adjustments.</p>
        </div>
        <div className="chart-legend">
          <span className="legend-item"><span className="legend-box box-beneficial"></span> Beneficial</span>
          <span className="legend-item"><span className="legend-box box-detrimental"></span> Adverse</span>
        </div>
      </div>

      <div className="svg-container">
        <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="analytics-svg" aria-label="Input vs output impact chart">
          {/* Center zero line */}
          <line x1={centerX} y1="20" x2={centerX} y2={chartHeight - 10} stroke="#64748b" strokeWidth="1.5" />
          <text x={centerX} y="14" textAnchor="middle" className="chart-axis-label">0% (Baseline)</text>

          {items.map((item, idx) => {
            const y = 30 + idx * 26;
            const pct = item.deltaPercent ?? 0;
            const barLen = Math.min(maxBarLength, Math.max(2, (Math.abs(pct) / maxPct) * maxBarLength));

            const isPositive = pct >= 0;
            const barX = isPositive ? centerX : centerX - barLen;

            // Color: inputs are cyan/amber, outputs are green/red based on beneficial status
            let barColor = '#38bdf8';
            if (item.kind === 'output') {
              barColor = item.isBeneficial ? '#10b981' : '#ef4444';
            } else {
              barColor = '#f59e0b';
            }

            const isHovered = hoveredId === item.id;

            return (
              <g
                key={item.id}
                className="divergence-row"
                onMouseEnter={() => setHoveredId(item.id)}
                onMouseLeave={() => setHoveredId(null)}
              >
                {/* Variable Label on the left */}
                <text
                  x={centerX - 10}
                  y={y + barHeight - 4}
                  textAnchor="end"
                  className={`chart-row-label ${isHovered ? 'label-active' : ''}`}
                  fill={item.kind === 'input' ? '#38bdf8' : '#e2e8f0'}
                >
                  {item.label} ({item.kind})
                </text>

                {/* Divergence Bar */}
                <rect
                  x={barX}
                  y={y}
                  width={barLen}
                  height={barHeight}
                  rx="3"
                  fill={barColor}
                  opacity={isHovered ? 1 : 0.85}
                  className="transition-bar"
                />

                {/* Percentage Text Label */}
                <text
                  x={isPositive ? barX + barLen + 8 : barX - 8}
                  y={y + barHeight - 4}
                  textAnchor={isPositive ? 'start' : 'end'}
                  className="chart-row-val"
                  fill="#ffffff"
                >
                  {isPositive ? '+' : ''}{pct.toFixed(1)}%
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="chart-footer-note">
        <span>Drivers analyzed: <strong>{items.length} variables displaced</strong></span>
        <span>Profit Shift: <strong>{report.netProfitDeltaPercent !== null ? `${report.netProfitDeltaPercent > 0 ? '+' : ''}${report.netProfitDeltaPercent}%` : '0%'}</strong></span>
      </div>
    </div>
  );
};
