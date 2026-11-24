import React from 'react';
import type { PeriodState, PeriodTransition } from '../../engine/timeline/types.js';

interface HistoricalInspectorProps {
  currentPeriod: PeriodState;
  transition: PeriodTransition | null;
  totalPeriods: number;
  onStepForward: () => void;
  onStepBackward: () => void;
}

export const HistoricalInspector: React.FC<HistoricalInspectorProps> = ({
  currentPeriod,
  transition,
  totalPeriods,
  onStepForward,
  onStepBackward,
}) => {
  const isProfitable = currentPeriod.periodProfit >= 0;
  const isFirst = currentPeriod.periodIndex === 0;
  const isLast = currentPeriod.periodIndex === totalPeriods - 1;

  return (
    <div className="historical-inspector-card">
      <div className="inspector-header">
        <div className="inspector-title-area">
          <span className="inspector-badge">Historical Inspector</span>
          <h3 className="inspector-period-heading">{currentPeriod.periodLabel} State Audit</h3>
        </div>

        <div className="inspector-nav-buttons">
          <button
            className="inspector-nav-btn"
            onClick={onStepBackward}
            disabled={isFirst}
            title="Inspect previous period"
          >
            &larr; Prev
          </button>
          <span className="inspector-nav-indicator">
            {currentPeriod.periodIndex + 1} / {totalPeriods}
          </span>
          <button
            className="inspector-nav-btn"
            onClick={onStepForward}
            disabled={isLast}
            title="Inspect next period"
          >
            Next &rarr;
          </button>
        </div>
      </div>

      {/* Stock Conservation Flow Card */}
      <div className="stock-conservation-card">
        <div className="conservation-title">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#38BDF8" strokeWidth="2.5">
            <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
          </svg>
          Physical Stock Balance &amp; State Transition
        </div>
        <div className="conservation-equation">
          <div className="eq-term">
            <span className="eq-label">Starting Stock</span>
            <span className="eq-val">{currentPeriod.startingInventory.toLocaleString()}</span>
            <span className="eq-sub">from Prev Period</span>
          </div>
          <div className="eq-op">+</div>
          <div className="eq-term">
            <span className="eq-label">Production</span>
            <span className="eq-val text-amber">{currentPeriod.productionQuantity.toLocaleString()}</span>
            <span className="eq-sub">{currentPeriod.capacityUtilizationPercent}% cap</span>
          </div>
          <div className="eq-op">&minus;</div>
          <div className="eq-term">
            <span className="eq-label">Fulfilled Orders</span>
            <span className="eq-val text-emerald">{currentPeriod.unitsSold.toLocaleString()}</span>
            <span className="eq-sub">{currentPeriod.customerDemand.toLocaleString()} demand</span>
          </div>
          <div className="eq-op">=</div>
          <div className="eq-term result-term">
            <span className="eq-label">Ending Inventory</span>
            <span className="eq-val text-purple">{currentPeriod.remainingInventory.toLocaleString()}</span>
            <span className="eq-sub">carried forward</span>
          </div>
        </div>

        {/* Unmet demand alert if applicable */}
        {currentPeriod.unmetDemand > 0 && (
          <div className="stockout-banner">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#EF4444" strokeWidth="2.5">
              <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <span>
              <strong>Stockout Occurred:</strong> Supply exhausted. {currentPeriod.unmetDemand.toLocaleString()} units of customer demand were left unmet.
            </span>
          </div>
        )}
      </div>

      {/* Grid of Key Period Metrics */}
      <div className="inspector-metrics-grid">
        {/* Metric 1: Profit */}
        <div className="inspector-metric-box">
          <span className="metric-box-label">Period Profit</span>
          <div className="metric-box-main">
            <span className={`metric-box-val ${isProfitable ? 'text-emerald' : 'text-rose'}`}>
              {isProfitable ? '$' : '-$'}{Math.abs(Math.round(currentPeriod.periodProfit)).toLocaleString()}
            </span>
            <span className={`metric-box-badge ${isProfitable ? 'badge-pos' : 'badge-neg'}`}>
              {Number(currentPeriod.periodProfitMarginPercent ?? 0).toFixed(1)}% margin
            </span>
          </div>
          <span className="metric-box-sub">
            Cum. Profit: ${Math.round(currentPeriod.cumulativeProfit).toLocaleString()}
          </span>
        </div>

        {/* Metric 2: Revenue */}
        <div className="inspector-metric-box">
          <span className="metric-box-label">Period Revenue</span>
          <div className="metric-box-main">
            <span className="metric-box-val text-emerald">
              ${Math.round(currentPeriod.periodRevenue).toLocaleString()}
            </span>
            <span className="metric-box-sub-right">
              {currentPeriod.inputs?.productPrice != null ? `@${Number(currentPeriod.inputs.productPrice).toFixed(0)}/unit` : ''}
            </span>
          </div>
          <span className="metric-box-sub">
            Cum. Revenue: ${Math.round(currentPeriod.cumulativeRevenue).toLocaleString()}
          </span>
        </div>

        {/* Metric 3: Total Costs */}
        <div className="inspector-metric-box">
          <span className="metric-box-label">Period Costs</span>
          <div className="metric-box-main">
            <span className="metric-box-val text-rose">
              ${Math.round(currentPeriod.periodTotalCost).toLocaleString()}
            </span>
            <span className="metric-box-sub-right">
              ${Math.round(currentPeriod.periodProductionCost).toLocaleString()} prod
              {currentPeriod.periodHoldingCost > 0 && ` + $${Math.round(currentPeriod.periodHoldingCost).toLocaleString()} hold`}
            </span>
          </div>
          <span className="metric-box-sub">
            Cum. Costs: ${Math.round(currentPeriod.cumulativeCost).toLocaleString()}
          </span>
        </div>

        {/* Metric 4: Capacity & Fulfillment */}
        <div className="inspector-metric-box">
          <span className="metric-box-label">Factory Throughput</span>
          <div className="metric-box-main">
            <span className="metric-box-val text-cyan">
              {currentPeriod.capacityUtilizationPercent}%
            </span>
            <span className="metric-box-sub-right">
              {currentPeriod.productionQuantity} / {currentPeriod.inputs.productionCapacity} units
            </span>
          </div>
          <div className="progress-track">
            <div
              className={`progress-fill ${currentPeriod.capacityUtilizationPercent >= 99.9 ? 'full' : ''}`}
              style={{ width: `${currentPeriod.capacityUtilizationPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Transition Deltas from Previous Period */}
      {transition && (
        <div className="inspector-transition-panel">
          <span className="transition-title">Deltas from {currentPeriod.periodIndex === 1 ? 'Period 1' : `Period ${currentPeriod.periodIndex}`}</span>
          <div className="transition-deltas-row">
            <div className="delta-chip">
              <span className="delta-name">Profit:</span>
              <span className={`delta-val ${transition.profitDelta >= 0 ? 'text-emerald' : 'text-rose'}`}>
                {transition.profitDelta >= 0 ? '+$' : '-$'}{Math.abs(Math.round(transition.profitDelta)).toLocaleString()}
              </span>
            </div>
            <div className="delta-chip">
              <span className="delta-name">Demand:</span>
              <span className={`delta-val ${transition.demandDelta >= 0 ? 'text-indigo' : 'text-slate'}`}>
                {transition.demandDelta >= 0 ? '+' : ''}{transition.demandDelta.toLocaleString()} units
              </span>
            </div>
            <div className="delta-chip">
              <span className="delta-name">Units Sold:</span>
              <span className={`delta-val ${transition.unitsSoldDelta >= 0 ? 'text-emerald' : 'text-slate'}`}>
                {transition.unitsSoldDelta >= 0 ? '+' : ''}{transition.unitsSoldDelta.toLocaleString()} units
              </span>
            </div>
            <div className="delta-chip">
              <span className="delta-name">Inventory:</span>
              <span className={`delta-val ${transition.inventoryDelta >= 0 ? 'text-purple' : 'text-amber'}`}>
                {transition.inventoryDelta >= 0 ? '+' : ''}{transition.inventoryDelta.toLocaleString()} units
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Events / Notices for this period */}
      {currentPeriod.events.length > 0 && (
        <div className="inspector-events-section">
          <span className="events-section-title">Period Events &amp; Observations:</span>
          <div className="events-list">
            {currentPeriod.events.map((evt, i) => (
              <div key={i} className={`event-callout event-border-${evt.severity}`}>
                <div className="event-callout-header">
                  <span className={`event-dot dot-${evt.severity}`} />
                  <strong>{evt.title}</strong>
                </div>
                <p className="event-callout-desc">{evt.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
