import React, { useState } from 'react';
import type { BusinessSupplyInputs, BusinessSupplyOutputs } from '../../engine/types.js';

interface BreakdownChartProps {
  inputs: BusinessSupplyInputs;
  outputs: BusinessSupplyOutputs;
}

export const BreakdownChart: React.FC<BreakdownChartProps> = ({
  inputs,
  outputs,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const items = [
    {
      id: 'customerDemand',
      label: 'Customer Demand',
      value: inputs.customerDemand,
      category: 'Market Request',
      color: '#38bdf8', // Cyan
    },
    {
      id: 'productionCapacity',
      label: 'Production Capacity',
      value: inputs.productionCapacity,
      category: 'Plant Ceiling',
      color: '#64748b', // Slate
    },
    {
      id: 'productionQuantity',
      label: 'Actual Manufactured',
      value: outputs.productionQuantity,
      category: 'Operational Output',
      color: '#f59e0b', // Amber
    },
    {
      id: 'totalAvailableInventory',
      label: 'Total Available Supply',
      value: outputs.totalAvailableInventory,
      category: 'Stock on Hand',
      color: '#a855f7', // Purple
    },
    {
      id: 'unitsSold',
      label: 'Units Sold (Fulfilled)',
      value: outputs.unitsSold,
      category: 'Revenue Generating',
      color: '#10b981', // Emerald
    },
    {
      id: 'remainingInventory',
      label: 'Ending Inventory',
      value: outputs.remainingInventory,
      category: 'Surplus Warehouse',
      color: '#06b6d4', // Teal
    },
    {
      id: 'unmetDemand',
      label: 'Unmet Demand',
      value: outputs.unmetDemand,
      category: 'Lost Sales',
      color: outputs.unmetDemand > 0 ? '#ef4444' : '#475569', // Red or Muted
    },
  ];

  const maxVal = Math.max(...items.map((i) => i.value), 100);
  const chartHeight = 220;
  const chartWidth = 520;
  const barHeight = 18;
  const rowGap = 28;

  return (
    <div className="chart-card">
      <div className="chart-header">
        <div>
          <h4 className="chart-title">Demand, Production &amp; Inventory Breakdown</h4>
          <p className="chart-subtitle">End-to-end volume distribution through manufacturing and fulfillment.</p>
        </div>
        <div className="chart-badge-util">
          Plant Utilization: <strong>{Number(outputs?.capacityUtilizationPercent ?? 0).toFixed(1)}%</strong>
        </div>
      </div>

      <div className="svg-container">
        <svg viewBox={`0 0 ${chartWidth} ${chartHeight + 10}`} className="analytics-svg" aria-label="Breakdown volume chart">
          {items.map((item, idx) => {
            const y = 14 + idx * rowGap;
            const barWidth = Math.max(2, (item.value / maxVal) * (chartWidth - 210));
            const isHovered = hoveredIdx === idx;

            return (
              <g
                key={item.id}
                className="chart-row-group"
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                {/* Row Label */}
                <text
                  x="150"
                  y={y + barHeight - 4}
                  textAnchor="end"
                  className={`chart-row-label ${isHovered ? 'label-active' : ''}`}
                >
                  {item.label}
                </text>

                {/* Background track */}
                <rect
                  x="160"
                  y={y}
                  width={chartWidth - 210}
                  height={barHeight}
                  rx="4"
                  fill="rgba(255, 255, 255, 0.04)"
                />

                {/* Filled Bar */}
                <rect
                  x="160"
                  y={y}
                  width={barWidth}
                  height={barHeight}
                  rx="4"
                  fill={item.color}
                  opacity={isHovered ? 1 : 0.85}
                  className="transition-bar"
                />

                {/* Value text at bar end */}
                <text
                  x={168 + barWidth}
                  y={y + barHeight - 4}
                  className="chart-row-val"
                  fill={isHovered ? '#ffffff' : '#cbd5e1'}
                >
                  {item.value.toLocaleString()} u
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="chart-footer-note">
        <span>Fulfillment: <strong>{outputs.unitsSold.toLocaleString()} / {inputs.customerDemand.toLocaleString()} units ({inputs.customerDemand > 0 ? Math.round((outputs.unitsSold / inputs.customerDemand) * 100) : 100}%)</strong></span>
        <span>Storage Ratio: <strong>{outputs.remainingInventory.toLocaleString()} units remaining</strong></span>
      </div>
    </div>
  );
};
