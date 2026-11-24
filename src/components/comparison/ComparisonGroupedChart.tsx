import React, { useState } from 'react';
import type { ScenarioComparisonTarget } from '../../engine/scenarios/types.js';

interface ComparisonGroupedChartProps {
  targets: ScenarioComparisonTarget[];
}

export const ComparisonGroupedChart: React.FC<ComparisonGroupedChartProps> = ({ targets }) => {
  const [metricMode, setMetricMode] = useState<'financial' | 'operational'>('financial');
  const [hoveredScenarioId, setHoveredScenarioId] = useState<string | null>(null);

  const metrics = metricMode === 'financial'
    ? [
        { id: 'revenue', label: 'Revenue ($)', getter: (t: ScenarioComparisonTarget) => t.outputs.revenue },
        { id: 'totalCost', label: 'Total Cost ($)', getter: (t: ScenarioComparisonTarget) => t.outputs.totalCost },
        { id: 'profit', label: 'Profit ($)', getter: (t: ScenarioComparisonTarget) => t.outputs.profit },
      ]
    : [
        { id: 'customerDemand', label: 'Demand (u)', getter: (t: ScenarioComparisonTarget) => t.scenario.inputs.customerDemand },
        { id: 'unitsSold', label: 'Sold (u)', getter: (t: ScenarioComparisonTarget) => t.outputs.unitsSold },
        { id: 'productionQuantity', label: 'Produced (u)', getter: (t: ScenarioComparisonTarget) => t.outputs.productionQuantity },
        { id: 'remainingInventory', label: 'Ending Stock (u)', getter: (t: ScenarioComparisonTarget) => t.outputs.remainingInventory },
      ];

  const allValues = targets.flatMap((t) => metrics.map((m) => m.getter(t)));
  const maxVal = Math.max(...allValues, 100);
  const minVal = Math.min(...allValues, 0);

  const chartHeight = 220;
  const chartWidth = 580;
  const zeroY = minVal < 0 ? chartHeight * (maxVal / (maxVal - minVal)) : chartHeight;

  const getY = (val: number) => {
    if (minVal < 0) {
      return zeroY - (val / (maxVal - minVal)) * chartHeight;
    }
    return chartHeight - (val / maxVal) * chartHeight;
  };

  const groupCount = metrics.length;
  const scenarioCount = targets.length;
  const groupWidth = chartWidth / (groupCount + 0.5);
  const barWidth = Math.max(14, Math.min(28, (groupWidth - 30) / scenarioCount));

  return (
    <div className="chart-card">
      <div className="chart-header">
        <div>
          <h4 className="chart-title">Multi-Scenario Grouped Comparison</h4>
          <p className="chart-subtitle">Side-by-side metric comparison across {targets.length} selected scenarios.</p>
        </div>

        <div className="metric-toggle-group">
          <button
            className={`metric-toggle-btn ${metricMode === 'financial' ? 'active' : ''}`}
            onClick={() => setMetricMode('financial')}
          >
            Financials ($)
          </button>
          <button
            className={`metric-toggle-btn ${metricMode === 'operational' ? 'active' : ''}`}
            onClick={() => setMetricMode('operational')}
          >
            Volumes (Units)
          </button>
        </div>
      </div>

      {/* Scenario Color Legend */}
      <div className="scenario-legend-bar">
        {targets.map((t) => (
          <span
            key={t.scenario.id}
            className={`scenario-legend-pill ${hoveredScenarioId === t.scenario.id ? 'active' : ''}`}
            onMouseEnter={() => setHoveredScenarioId(t.scenario.id)}
            onMouseLeave={() => setHoveredScenarioId(null)}
          >
            <span className="legend-color-dot" style={{ background: t.scenario.color }} />
            <span className="legend-name">{t.scenario.name}</span>
          </span>
        ))}
      </div>

      <div className="svg-container">
        <svg viewBox={`0 0 ${chartWidth} ${chartHeight + 40}`} className="analytics-svg" aria-label="Grouped scenario comparison chart">
          {/* Grid lines */}
          <line x1="20" y1="20" x2={chartWidth - 20} y2="20" stroke="#334155" strokeDasharray="3,3" strokeWidth="1" />
          <line x1="20" y1={chartHeight / 2} x2={chartWidth - 20} y2={chartHeight / 2} stroke="#334155" strokeDasharray="3,3" strokeWidth="1" />
          <line x1="20" y1={zeroY} x2={chartWidth - 20} y2={zeroY} stroke="#64748b" strokeWidth="1.5" />

          {/* Metric Groups */}
          {metrics.map((m, gIdx) => {
            const groupCenterX = 40 + gIdx * groupWidth + groupWidth / 2;
            const groupStartX = groupCenterX - (scenarioCount * barWidth) / 2;

            return (
              <g key={m.id} className="grouped-chart-metric">
                {/* Metric Label */}
                <text x={groupCenterX} y={chartHeight + 25} textAnchor="middle" className="chart-axis-label font-bold">
                  {m.label}
                </text>

                {/* Scenario Bars */}
                {targets.map((t, sIdx) => {
                  const val = m.getter(t);
                  const barX = groupStartX + sIdx * barWidth;
                  const barY = val >= 0 ? getY(val) : zeroY;
                  const barH = Math.max(2, Math.abs(getY(val) - zeroY));
                  const isHovered = hoveredScenarioId === t.scenario.id;

                  return (
                    <g
                      key={t.scenario.id}
                      onMouseEnter={() => setHoveredScenarioId(t.scenario.id)}
                      onMouseLeave={() => setHoveredScenarioId(null)}
                    >
                      <rect
                        x={barX}
                        y={barY}
                        width={barWidth - 4}
                        height={barH}
                        rx="3"
                        fill={t.scenario.color}
                        opacity={hoveredScenarioId && !isHovered ? 0.35 : 0.9}
                        className="transition-bar"
                      />
                      <text
                        x={barX + (barWidth - 4) / 2}
                        y={val >= 0 ? barY - 4 : barY + barH + 10}
                        textAnchor="middle"
                        className="chart-bar-label"
                        fill="#cbd5e1"
                      >
                        {metricMode === 'financial' ? `$${Math.round(val / 1000)}k` : `${Math.round(val)}`}
                      </text>
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
