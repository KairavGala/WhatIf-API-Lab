import React from 'react';
import { OUTPUT_METRICS_META } from '../engine/businessSupply.js';
import type { DomainDefinition } from '../engine/domains/types.js';

interface KpiGridProps {
  outputs: any;
  diff: any;
  domain?: DomainDefinition;
  recalculatedNodeIds?: string[];
  selectedNodeId?: string | null;
  onSelectNode?: (nodeId: string | null) => void;
}

export const KpiGrid: React.FC<KpiGridProps> = ({
  outputs,
  diff,
  domain,
  recalculatedNodeIds = [],
  selectedNodeId,
  onSelectNode,
}) => {
  const isSelected = (id: string) => selectedNodeId === id;
  const isRecalc = (id: string) => recalculatedNodeIds.includes(id);

  // If non-business domain, render domain-tailored metrics
  if (domain && domain.id !== 'business_supply') {
    const heroId = domain.heroMetricId;
    const heroMeta = domain.outputsMeta[heroId];
    const heroVal = Number(outputs[heroId] ?? 0);
    const heroDiff = diff[heroId];

    const secondaryIds = domain.secondaryMetricIds.slice(0, 5);

    return (
      <section className="kpi-section" aria-label={`Live ${domain.name} Outcomes`}>
        <div className="kpi-grid">
          {/* Hero Metric Card */}
          {heroMeta && (
            <div
              className={`kpi-card hero-card ${isSelected(heroId) ? 'kpi-card-selected' : ''} ${isRecalc(heroId) ? 'kpi-card-recalc' : ''}`}
              onClick={() => onSelectNode?.(selectedNodeId === heroId ? null : heroId)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectNode?.(selectedNodeId === heroId ? null : heroId);
                }
              }}
              role="button"
              tabIndex={0}
              style={{ borderLeftColor: domain.accentColor }}
            >
              <div className="kpi-top">
                <span className="kpi-title">{heroMeta.label}</span>
                <span className="kpi-badge badge-ok">{domain.shortName}</span>
              </div>
              <div className="kpi-value-row">
                <span className="kpi-value" style={{ color: domain.accentColor }}>
                  {heroMeta.format(heroVal)}
                </span>
                {isRecalc(heroId) && <span className="kpi-recalc-pill">Recalculated</span>}
              </div>
              {heroDiff && (
                <div className="kpi-bottom">
                  <span className="kpi-baseline">Base: {heroMeta.format(heroDiff.baseline)}</span>
                  <span
                    className={`kpi-delta ${
                      heroDiff.direction === 'unchanged'
                        ? 'delta-neutral'
                        : heroDiff.isBeneficial
                        ? 'delta-positive'
                        : 'delta-negative'
                    }`}
                  >
                    {heroDiff.delta > 0 ? '+' : ''}
                    {heroMeta.format(heroDiff.delta)}
                    {heroDiff.deltaPercent != null && !Number.isNaN(heroDiff.deltaPercent) && ` (${heroDiff.deltaPercent > 0 ? '+' : ''}${Number(heroDiff.deltaPercent).toFixed(1)}%)`}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Secondary Metric Cards */}
          {secondaryIds.map((secId) => {
            const meta = domain.outputsMeta[secId];
            if (!meta) return null;
            const val = Number(outputs[secId] ?? 0);
            const metricDiff = diff[secId];

            return (
              <div
                key={secId}
                className={`kpi-card ${isSelected(secId) ? 'kpi-card-selected' : ''} ${isRecalc(secId) ? 'kpi-card-recalc' : ''}`}
                onClick={() => onSelectNode?.(selectedNodeId === secId ? null : secId)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectNode?.(selectedNodeId === secId ? null : secId);
                  }
                }}
                role="button"
                tabIndex={0}
              >
                <div className="kpi-top">
                  <span className="kpi-title">{meta.label}</span>
                </div>
                <div className="kpi-value-row">
                  <span className="kpi-value">{meta.format(val)}</span>
                  {isRecalc(secId) && <span className="kpi-recalc-pill">Recalculated</span>}
                </div>
                {metricDiff && (
                  <div className="kpi-bottom">
                    <span className="kpi-baseline">Base: {meta.format(metricDiff.baseline)}</span>
                    <span
                      className={`kpi-delta ${
                        metricDiff.direction === 'unchanged'
                          ? 'delta-neutral'
                          : metricDiff.isBeneficial
                          ? 'delta-positive'
                          : 'delta-negative'
                      }`}
                    >
                      {metricDiff.delta > 0 ? '+' : ''}
                      {meta.format(metricDiff.delta)}
                      {metricDiff.deltaPercent != null && !Number.isNaN(metricDiff.deltaPercent) && ` (${metricDiff.deltaPercent > 0 ? '+' : ''}${Number(metricDiff.deltaPercent).toFixed(1)}%)`}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    );
  }

  // Baseline Business Supply Simulation Grid
  const fulfillmentRate = outputs.unitsSold > 0 && (outputs.unitsSold + outputs.unmetDemand) > 0
    ? Math.round((outputs.unitsSold / (outputs.unitsSold + outputs.unmetDemand)) * 100)
    : 100;

  const isStockout = outputs.remainingInventory === 0 && outputs.unmetDemand > 0;
  const isLoss = outputs.profit < 0;

  return (
    <section className="kpi-section" aria-label="Live KPI Simulation Outcomes">
      <div className="kpi-grid">
        {/* Card 1: Net Profit (Hero) */}
        <div
          className={`kpi-card hero-card ${isLoss ? 'state-loss' : 'state-profit'} ${isSelected('profit') ? 'kpi-card-selected' : ''} ${isRecalc('profit') ? 'kpi-card-recalc' : ''}`}
          onClick={() => onSelectNode?.(selectedNodeId === 'profit' ? null : 'profit')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectNode?.(selectedNodeId === 'profit' ? null : 'profit');
            }
          }}
          role="button"
          tabIndex={0}
          title="Click to inspect dependencies in Graph"
        >
          <div className="kpi-top">
            <span className="kpi-title">{OUTPUT_METRICS_META.profit.label}</span>
            <span className={`kpi-badge ${(outputs.profitMarginPercent ?? 0) >= 0 ? 'badge-margin-positive' : 'badge-margin-negative'}`}>
              {(outputs.profitMarginPercent ?? 0).toFixed(1)}% margin
            </span>
          </div>

          <div className="kpi-value-row">
            <span className="kpi-value">{OUTPUT_METRICS_META.profit.format(outputs.profit)}</span>
            {isRecalc('profit') && <span className="kpi-recalc-pill">Recalculated</span>}
          </div>

          <div className="kpi-bottom">
            <span className="kpi-baseline">
              Base: {OUTPUT_METRICS_META.profit.format(diff.profit.baseline)}
            </span>
            <span
              className={`kpi-delta ${
                diff.profit.direction === 'unchanged'
                  ? 'delta-neutral'
                  : diff.profit.isBeneficial
                  ? 'delta-positive'
                  : 'delta-negative'
              }`}
            >
              {diff.profit.delta > 0 ? '+' : ''}
              ${Math.round(diff.profit.delta).toLocaleString()}
              {diff?.profit?.deltaPercent != null && !Number.isNaN(diff.profit.deltaPercent) && ` (${diff.profit.deltaPercent > 0 ? '+' : ''}${Number(diff.profit.deltaPercent).toFixed(1)}%)`}
            </span>
          </div>
        </div>

        {/* Card 2: Gross Revenue */}
        <div
          className={`kpi-card ${isSelected('revenue') ? 'kpi-card-selected' : ''} ${isRecalc('revenue') ? 'kpi-card-recalc' : ''}`}
          onClick={() => onSelectNode?.(selectedNodeId === 'revenue' ? null : 'revenue')}
          role="button"
          tabIndex={0}
          title="Click to inspect dependencies in Graph"
        >
          <div className="kpi-top">
            <span className="kpi-title">{OUTPUT_METRICS_META.revenue.label}</span>
            <span className="kpi-subtext">From sales</span>
          </div>

          <div className="kpi-value-row">
            <span className="kpi-value">{OUTPUT_METRICS_META.revenue.format(outputs.revenue)}</span>
            {isRecalc('revenue') && <span className="kpi-recalc-pill">Recalculated</span>}
          </div>

          <div className="kpi-bottom">
            <span className="kpi-baseline">
              Base: {OUTPUT_METRICS_META.revenue.format(diff.revenue.baseline)}
            </span>
            <span
              className={`kpi-delta ${
                diff.revenue.direction === 'unchanged'
                  ? 'delta-neutral'
                  : diff.revenue.isBeneficial
                  ? 'delta-positive'
                  : 'delta-negative'
              }`}
            >
              {diff.revenue.delta > 0 ? '+' : ''}
              ${Math.round(diff.revenue.delta).toLocaleString()}
              {diff?.revenue?.deltaPercent != null && !Number.isNaN(diff.revenue.deltaPercent) && ` (${diff.revenue.deltaPercent > 0 ? '+' : ''}${Number(diff.revenue.deltaPercent).toFixed(1)}%)`}
            </span>
          </div>
        </div>

        {/* Card 3: Total Cost */}
        <div
          className={`kpi-card ${isSelected('totalCost') ? 'kpi-card-selected' : ''} ${isRecalc('totalCost') ? 'kpi-card-recalc' : ''}`}
          onClick={() => onSelectNode?.(selectedNodeId === 'totalCost' ? null : 'totalCost')}
          role="button"
          tabIndex={0}
          title="Click to inspect dependencies in Graph"
        >
          <div className="kpi-top">
            <span className="kpi-title">{OUTPUT_METRICS_META.totalCost.label}</span>
            <span className="kpi-subtext">Operating &amp; mfg</span>
          </div>

          <div className="kpi-value-row">
            <span className="kpi-value">{OUTPUT_METRICS_META.totalCost.format(outputs.totalCost)}</span>
            {isRecalc('totalCost') && <span className="kpi-recalc-pill">Recalculated</span>}
          </div>

          <div className="kpi-bottom">
            <span className="kpi-baseline">
              Base: {OUTPUT_METRICS_META.totalCost.format(diff.totalCost.baseline)}
            </span>
            <span
              className={`kpi-delta ${
                diff.totalCost.direction === 'unchanged'
                  ? 'delta-neutral'
                  : diff.totalCost.isBeneficial
                  ? 'delta-positive'
                  : 'delta-negative'
              }`}
            >
              {diff.totalCost.delta > 0 ? '+' : ''}
              ${Math.round(diff.totalCost.delta).toLocaleString()}
              {diff?.totalCost?.deltaPercent != null && !Number.isNaN(diff.totalCost.deltaPercent) && ` (${diff.totalCost.deltaPercent > 0 ? '+' : ''}${Number(diff.totalCost.deltaPercent).toFixed(1)}%)`}
            </span>
          </div>
        </div>

        {/* Card 4: Units Sold */}
        <div
          className={`kpi-card ${isSelected('unitsSold') ? 'kpi-card-selected' : ''} ${isRecalc('unitsSold') ? 'kpi-card-recalc' : ''}`}
          onClick={() => onSelectNode?.(selectedNodeId === 'unitsSold' ? null : 'unitsSold')}
          role="button"
          tabIndex={0}
          title="Click to inspect dependencies in Graph"
        >
          <div className="kpi-top">
            <span className="kpi-title">{OUTPUT_METRICS_META.unitsSold.label}</span>
            <span className={`kpi-badge ${fulfillmentRate === 100 ? 'badge-ok' : 'badge-alert'}`}>
              {fulfillmentRate}% fulfilled
            </span>
          </div>

          <div className="kpi-value-row">
            <span className="kpi-value">{OUTPUT_METRICS_META.unitsSold.format(outputs.unitsSold)}</span>
            {isRecalc('unitsSold') && <span className="kpi-recalc-pill">Recalculated</span>}
          </div>

          <div className="kpi-bottom">
            <span className="kpi-baseline">
              Base: {OUTPUT_METRICS_META.unitsSold.format(diff?.unitsSold?.baseline ?? 0)}
            </span>
            <span
              className={`kpi-delta ${
                diff?.unitsSold?.direction === 'unchanged'
                  ? 'delta-neutral'
                  : diff?.unitsSold?.isBeneficial
                  ? 'delta-positive'
                  : 'delta-negative'
              }`}
            >
              {(diff?.unitsSold?.delta ?? 0) > 0 ? '+' : ''}
              {Math.round(diff?.unitsSold?.delta ?? 0).toLocaleString()}
              {diff?.unitsSold?.deltaPercent != null && !Number.isNaN(diff.unitsSold.deltaPercent) && ` (${diff.unitsSold.deltaPercent > 0 ? '+' : ''}${Number(diff.unitsSold.deltaPercent).toFixed(1)}%)`}
            </span>
          </div>
        </div>

        {/* Card 5: Remaining Inventory */}
        <div
          className={`kpi-card ${isSelected('remainingInventory') ? 'kpi-card-selected' : ''} ${isRecalc('remainingInventory') ? 'kpi-card-recalc' : ''}`}
          onClick={() => onSelectNode?.(selectedNodeId === 'remainingInventory' ? null : 'remainingInventory')}
          role="button"
          tabIndex={0}
          title="Click to inspect dependencies in Graph"
        >
          <div className="kpi-top">
            <span className="kpi-title">{OUTPUT_METRICS_META.remainingInventory.label}</span>
            {isStockout ? (
              <span className="kpi-badge badge-danger">Stockout</span>
            ) : (
              <span className="kpi-subtext">End of period</span>
            )}
          </div>

          <div className="kpi-value-row">
            <span className="kpi-value">{OUTPUT_METRICS_META.remainingInventory.format(outputs.remainingInventory)}</span>
            {isRecalc('remainingInventory') && <span className="kpi-recalc-pill">Recalculated</span>}
          </div>

          <div className="kpi-bottom">
            <span className="kpi-baseline">
              Base: {OUTPUT_METRICS_META.remainingInventory.format(diff?.remainingInventory?.baseline ?? 0)}
            </span>
            <span
              className={`kpi-delta ${
                diff?.remainingInventory?.direction === 'unchanged'
                  ? 'delta-neutral'
                  : 'delta-info'
              }`}
            >
              {(diff?.remainingInventory?.delta ?? 0) > 0 ? '+' : ''}
              {Math.round(diff?.remainingInventory?.delta ?? 0).toLocaleString()}
              {diff?.remainingInventory?.deltaPercent != null && !Number.isNaN(diff.remainingInventory.deltaPercent) && ` (${diff.remainingInventory.deltaPercent > 0 ? '+' : ''}${Number(diff.remainingInventory.deltaPercent).toFixed(1)}%)`}
            </span>
          </div>
        </div>

        {/* Card 6: Production Cost / Scheduled Throughput */}
        <div
          className={`kpi-card ${isSelected('productionCost') ? 'kpi-card-selected' : ''} ${isRecalc('productionCost') ? 'kpi-card-recalc' : ''}`}
          onClick={() => onSelectNode?.(selectedNodeId === 'productionCost' ? null : 'productionCost')}
          role="button"
          tabIndex={0}
          title="Click to inspect dependencies in Graph"
        >
          <div className="kpi-top">
            <span className="kpi-title">{OUTPUT_METRICS_META.productionCost.label}</span>
            <span className="kpi-subtext">
              {Number(outputs?.productionQuantity ?? 0).toLocaleString()} u mfg
            </span>
          </div>

          <div className="kpi-value-row">
            <span className="kpi-value">{OUTPUT_METRICS_META.productionCost.format(outputs.productionCost)}</span>
            {isRecalc('productionCost') && <span className="kpi-recalc-pill">Recalculated</span>}
          </div>

          <div className="kpi-bottom">
            <span className="kpi-baseline">
              Util: {Number(outputs?.capacityUtilizationPercent ?? 0).toFixed(1)}%
            </span>
            <span
              className={`kpi-delta ${
                diff?.productionCost?.direction === 'unchanged'
                  ? 'delta-neutral'
                  : diff?.productionCost?.isBeneficial
                  ? 'delta-positive'
                  : 'delta-negative'
              }`}
            >
              {(diff?.productionCost?.delta ?? 0) > 0 ? '+' : ''}
              ${Math.round(diff?.productionCost?.delta ?? 0).toLocaleString()}
              {diff?.productionCost?.deltaPercent != null && !Number.isNaN(diff.productionCost.deltaPercent) && ` (${diff.productionCost.deltaPercent > 0 ? '+' : ''}${Number(diff.productionCost.deltaPercent).toFixed(1)}%)`}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
