import React, { useState } from 'react';
import type { PeriodState, TimeStepUnit } from '../../engine/timeline/types.js';

export type ChartDomain = 'financials' | 'operations' | 'utilization';
export type MetricMode = 'period' | 'cumulative';

interface TimeSeriesChartsProps {
  periods: PeriodState[];
  currentPeriodIndex: number;
  onSelectPeriod: (index: number) => void;
  timeStep: TimeStepUnit;
}

export const TimeSeriesCharts: React.FC<TimeSeriesChartsProps> = ({
  periods,
  currentPeriodIndex,
  onSelectPeriod,
}) => {
  const [domain, setDomain] = useState<ChartDomain>('financials');
  const [metricMode, setMetricMode] = useState<MetricMode>('period');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (!periods || periods.length === 0) {
    return <div className="time-chart-empty">No simulation periods to display.</div>;
  }

  const activeIndex = hoveredIndex !== null ? hoveredIndex : currentPeriodIndex;
  const activePeriod = periods[activeIndex] || periods[0];

  // SVG dimensions
  const width = 840;
  const height = 300;
  const padding = { top: 30, right: 30, bottom: 40, left: 65 };
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;

  // Determine series to display based on domain and metricMode
  interface SeriesConfig {
    key: string;
    label: string;
    color: string;
    unit: string;
    getValue: (p: PeriodState) => number;
  }

  let series: SeriesConfig[] = [];

  if (domain === 'financials') {
    if (metricMode === 'period') {
      series = [
        { key: 'periodRevenue', label: 'Period Revenue', color: '#10B981', unit: '$', getValue: (p) => p.periodRevenue },
        { key: 'periodTotalCost', label: 'Period Costs', color: '#F43F5E', unit: '$', getValue: (p) => p.periodTotalCost },
        { key: 'periodProfit', label: 'Period Profit', color: '#38BDF8', unit: '$', getValue: (p) => p.periodProfit },
      ];
    } else {
      series = [
        { key: 'cumulativeRevenue', label: 'Cumulative Revenue', color: '#10B981', unit: '$', getValue: (p) => p.cumulativeRevenue },
        { key: 'cumulativeCost', label: 'Cumulative Costs', color: '#F43F5E', unit: '$', getValue: (p) => p.cumulativeCost },
        { key: 'cumulativeProfit', label: 'Cumulative Profit', color: '#38BDF8', unit: '$', getValue: (p) => p.cumulativeProfit },
      ];
    }
  } else if (domain === 'operations') {
    if (metricMode === 'period') {
      series = [
        { key: 'customerDemand', label: 'Customer Demand', color: '#818CF8', unit: ' units', getValue: (p) => p.customerDemand },
        { key: 'productionQuantity', label: 'Production Throughput', color: '#F59E0B', unit: ' units', getValue: (p) => p.productionQuantity },
        { key: 'remainingInventory', label: 'Ending Inventory', color: '#A855F7', unit: ' units', getValue: (p) => p.remainingInventory },
        { key: 'unmetDemand', label: 'Unmet Demand', color: '#EF4444', unit: ' units', getValue: (p) => p.unmetDemand },
      ];
    } else {
      series = [
        { key: 'cumulativeUnitsSold', label: 'Cumulative Units Sold', color: '#10B981', unit: ' units', getValue: (p) => p.cumulativeUnitsSold },
        { key: 'cumulativeUnmetDemand', label: 'Cumulative Lost Demand', color: '#EF4444', unit: ' units', getValue: (p) => p.cumulativeUnmetDemand },
      ];
    }
  } else {
    // Utilization
    series = [
      { key: 'capacityUtilizationPercent', label: 'Capacity Utilization %', color: '#38BDF8', unit: '%', getValue: (p) => p.capacityUtilizationPercent },
    ];
  }

  // Calculate scales
  let allValues: number[] = [];
  series.forEach((s) => {
    periods.forEach((p) => allValues.push(s.getValue(p)));
  });

  let minValue = Math.min(0, ...allValues);
  let maxValue = Math.max(10, ...allValues);
  if (minValue === maxValue) maxValue += 10;

  // Add 10% headroom
  const valueRange = maxValue - minValue;
  const domainMin = minValue < 0 ? minValue - valueRange * 0.05 : 0;
  const domainMax = maxValue + valueRange * 0.08;

  const getX = (index: number) => {
    if (periods.length <= 1) return padding.left + innerWidth / 2;
    return padding.left + (index / (periods.length - 1)) * innerWidth;
  };

  const getY = (val: number) => {
    const ratio = (val - domainMin) / (domainMax - domainMin);
    return padding.top + innerHeight - ratio * innerHeight;
  };

  // Build SVG path
  const makePath = (s: SeriesConfig) => {
    return periods
      .map((p, idx) => {
        const x = getX(idx);
        const y = getY(s.getValue(p));
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const zeroY = getY(0);

  // Y-axis ticks (4 ticks)
  const yTicks = [0, 0.33, 0.66, 1].map((pct) => {
    const val = domainMin + pct * (domainMax - domainMin);
    return {
      value: val,
      y: getY(val),
    };
  });

  return (
    <div className="time-series-card">
      <div className="time-series-header">
        <div className="time-series-title-group">
          <h3 className="time-series-heading">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#38BDF8" strokeWidth="2.2">
              <path d="M3 3v18h18" />
              <path d="m19 9-5 5-4-4-3 3" />
            </svg>
            System Evolution Trajectory
          </h3>
          <span className="time-series-subtitle">
            Hover or click along the timeline to inspect period state
          </span>
        </div>

        <div className="time-series-controls">
          {/* Domain tabs */}
          <div className="time-tab-group">
            <button
              className={`time-tab-btn ${domain === 'financials' ? 'active' : ''}`}
              onClick={() => setDomain('financials')}
            >
              Financials
            </button>
            <button
              className={`time-tab-btn ${domain === 'operations' ? 'active' : ''}`}
              onClick={() => setDomain('operations')}
            >
              Supply &amp; Demand
            </button>
            <button
              className={`time-tab-btn ${domain === 'utilization' ? 'active' : ''}`}
              onClick={() => setDomain('utilization')}
            >
              Utilization
            </button>
          </div>

          {/* Metric mode toggle */}
          {domain !== 'utilization' && (
            <div className="time-mode-toggle">
              <button
                className={`mode-toggle-btn ${metricMode === 'period' ? 'active' : ''}`}
                onClick={() => setMetricMode('period')}
              >
                Per-Period
              </button>
              <button
                className={`mode-toggle-btn ${metricMode === 'cumulative' ? 'active' : ''}`}
                onClick={() => setMetricMode('cumulative')}
              >
                Cumulative
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="time-chart-legend">
        {series.map((s) => {
          const val = s.getValue(activePeriod);
          const formattedVal =
            s.unit === '$'
              ? `$${Math.round(val).toLocaleString()}`
              : `${Math.round(val).toLocaleString()}${s.unit}`;
          return (
            <div key={s.key} className="legend-chip">
              <span className="legend-dot" style={{ backgroundColor: s.color }} />
              <span className="legend-label">{s.label}:</span>
              <span className="legend-val" style={{ color: s.color }}>
                {formattedVal}
              </span>
            </div>
          );
        })}
      </div>

      {/* SVG Canvas */}
      <div className="time-chart-svg-container">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="time-series-svg"
          onMouseLeave={() => setHoveredIndex(null)}
        >
          <defs>
            {series.map((s) => (
              <linearGradient key={`grad-${s.key}`} id={`grad-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color} stopOpacity="0.25" />
                <stop offset="100%" stopColor={s.color} stopOpacity="0.0" />
              </linearGradient>
            ))}
          </defs>

          {/* Grid lines */}
          {yTicks.map((tick, i) => (
            <g key={`ytick-${i}`} className="grid-group">
              <line
                x1={padding.left}
                y1={tick.y}
                x2={width - padding.right}
                y2={tick.y}
                stroke="#334155"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <text
                x={padding.left - 8}
                y={tick.y + 4}
                textAnchor="end"
                className="axis-text"
              >
                {domain === 'financials'
                  ? `$${(tick.value / 1000).toFixed(0)}k`
                  : Math.round(tick.value).toLocaleString()}
              </text>
            </g>
          ))}

          {/* Zero baseline if in range */}
          {zeroY >= padding.top && zeroY <= padding.top + innerHeight && (
            <line
              x1={padding.left}
              y1={zeroY}
              x2={width - padding.right}
              y2={zeroY}
              stroke="#64748B"
              strokeWidth="1.5"
            />
          )}

          {/* 100% capacity reference line in utilization view */}
          {domain === 'utilization' && (
            <g>
              <line
                x1={padding.left}
                y1={getY(100)}
                x2={width - padding.right}
                y2={getY(100)}
                stroke="#EF4444"
                strokeDasharray="4 4"
                strokeWidth="1.5"
              />
              <text
                x={width - padding.right + 4}
                y={getY(100) + 4}
                fill="#EF4444"
                fontSize="10"
                fontFamily="monospace"
              >
                100% Cap
              </text>
            </g>
          )}

          {/* Series lines */}
          {series.map((s) => (
            <path
              key={`path-${s.key}`}
              d={makePath(s)}
              fill="none"
              stroke={s.color}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}

          {/* Active scrubber line */}
          <line
            x1={getX(currentPeriodIndex)}
            y1={padding.top}
            x2={getX(currentPeriodIndex)}
            y2={height - padding.bottom}
            stroke="#38BDF8"
            strokeWidth="2"
            strokeDasharray="4 2"
          />

          {/* Hovered scrubber line if different */}
          {hoveredIndex !== null && hoveredIndex !== currentPeriodIndex && (
            <line
              x1={getX(hoveredIndex)}
              y1={padding.top}
              x2={getX(hoveredIndex)}
              y2={height - padding.bottom}
              stroke="#94A3B8"
              strokeWidth="1.5"
              strokeDasharray="2 2"
            />
          )}

          {/* Nodes & interactive click targets */}
          {periods.map((p, idx) => {
            const cx = getX(idx);
            const isCurrent = idx === currentPeriodIndex;
            const isHovered = idx === hoveredIndex;

            return (
              <g
                key={`col-${idx}`}
                className="period-column-interactive"
                onMouseEnter={() => setHoveredIndex(idx)}
                onClick={() => onSelectPeriod(idx)}
                style={{ cursor: 'pointer' }}
              >
                {/* Wide invisible click target */}
                <rect
                  x={cx - innerWidth / (periods.length * 2)}
                  y={padding.top}
                  width={innerWidth / periods.length}
                  height={innerHeight}
                  fill="transparent"
                />

                {/* X-axis label */}
                <text
                  x={cx}
                  y={height - padding.bottom + 18}
                  textAnchor="middle"
                  className={`axis-text ${isCurrent ? 'active-axis-text' : ''}`}
                >
                  {p.periodIndex + 1}
                </text>

                {/* Event indicator marker at bottom */}
                {p.events.length > 0 && (
                  <circle
                    cx={cx}
                    cy={height - padding.bottom + 28}
                    r={p.isStockout ? 4 : 3}
                    fill={p.isStockout ? '#EF4444' : p.isBottleneck ? '#F59E0B' : '#38BDF8'}
                  />
                )}

                {/* Data points for each series */}
                {series.map((s) => {
                  const cy = getY(s.getValue(p));
                  return (
                    <circle
                      key={`pt-${s.key}-${idx}`}
                      cx={cx}
                      cy={cy}
                      r={isCurrent ? 5 : isHovered ? 4 : 2.5}
                      fill={s.color}
                      stroke="#0F172A"
                      strokeWidth={isCurrent ? 2 : 1.5}
                    />
                  );
                })}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="time-chart-footer">
        <span className="time-chart-hint">
          Showing <strong>{activePeriod.periodLabel}</strong> &bull; Click any point on the chart to jump the timeline scrubber
        </span>
        {activePeriod.events.length > 0 && (
          <div className="period-event-chips">
            {activePeriod.events.map((e, ei) => (
              <span key={ei} className={`event-chip severity-${e.severity}`}>
                {e.title}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
