import React, { useState } from 'react';
import type { BusinessSupplyInputs, BusinessSupplyOutputs } from '../engine/types.js';
import type { DomainDefinition } from '../engine/domains/types.js';

interface SystemOverviewProps {
  inputs: Record<string, number> | BusinessSupplyInputs;
  outputs: Record<string, any> | BusinessSupplyOutputs;
  domain?: DomainDefinition;
}

export const SystemOverview: React.FC<SystemOverviewProps> = ({ inputs, outputs, domain }) => {
  const [showProof, setShowProof] = useState<boolean>(true);
  const calculationProof: string[] = outputs.calculationProof || [];

  // Non-business domain layout
  if (domain && domain.id !== 'business_supply') {
    return (
      <div className="overview-container">
        <div className="overview-card">
          <div className="card-header-clean">
            <h3 className="panel-title">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 20V10" />
                <path d="M12 20V4" />
                <path d="M6 20v-6" />
              </svg>
              {domain.name} &mdash; System Dynamics &amp; Health
            </h3>
            <span className="badge-neutral-soft">{domain.category} Model</span>
          </div>

          <div className="domain-overview-summary">
            <p className="domain-desc-text">{domain.description}</p>
          </div>

          {/* Proof Audit Log */}
          <div className="proof-section" style={{ marginTop: '1rem' }}>
            <button
              className="btn-proof-toggle"
              onClick={() => setShowProof(!showProof)}
              aria-expanded={showProof}
            >
              <span>Deterministic Calculation Proof ({calculationProof.length} steps)</span>
              <span>{showProof ? '▲ Hide' : '▼ View'}</span>
            </button>

            {showProof && (
              <div className="proof-log">
                {calculationProof.map((step, idx) => (
                  <div key={idx} className="proof-step">
                    <span className="step-num">{idx + 1}</span>
                    <span className="step-text">{step}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="overview-card">
          <div className="card-header-clean">
            <h3 className="panel-title">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              Key Economics &amp; Operating Ratios
            </h3>
          </div>

          <div className="economics-grid">
            {Object.entries(domain.inputsMeta).slice(0, 4).map(([key, meta]) => {
              const val = (inputs as Record<string, number>)[key];
              return (
                <div key={key} className="econ-box">
                  <span className="econ-label">{meta.label}</span>
                  <span className="econ-value text-accent">{meta.format(val ?? 0)}</span>
                  <span className="econ-sub">{meta.unit}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Business supply domain
  const bInputs = inputs as BusinessSupplyInputs;
  const bOutputs = outputs as BusinessSupplyOutputs;
  const unitMargin = bInputs.productPrice - bInputs.productionCostPerUnit;
  const isStockout = bOutputs.remainingInventory === 0 && bOutputs.unmetDemand > 0;

  // Supply / demand breakdown calculations
  const maxVolume = Math.max(bInputs.customerDemand, bOutputs.totalAvailableInventory, bInputs.productionCapacity, 1);
  const demandPercent = Math.min(100, Math.round((bInputs.customerDemand / maxVolume) * 100));
  const capacityPercent = Math.min(100, Math.round((bInputs.productionCapacity / maxVolume) * 100));
  const supplyPercent = Math.min(100, Math.round((bOutputs.totalAvailableInventory / maxVolume) * 100));
  const soldPercent = Math.min(100, Math.round((bOutputs.unitsSold / maxVolume) * 100));

  return (
    <div className="overview-container">
      {/* Panel A: Visual Supply & Demand Dynamics */}
      <div className="overview-card">
        <div className="card-header-clean">
          <h3 className="panel-title">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 20V10" />
              <path d="M12 20V4" />
              <path d="M6 20v-6" />
            </svg>
            Supply &amp; Demand Flow Dynamics
          </h3>
          {isStockout ? (
            <span className="badge-warning-soft">Supply Constrained</span>
          ) : outputs.unmetDemand === 0 && outputs.remainingInventory > 0 ? (
            <span className="badge-success-soft">Demand Fulfilled</span>
          ) : (
            <span className="badge-neutral-soft">Equilibrium</span>
          )}
        </div>

        <div className="balance-metrics">
          <div className="balance-metric-row">
            <div className="balance-label-col">
              <span className="balance-name">Customer Demand</span>
              <span className="balance-val">{inputs.customerDemand.toLocaleString()} units</span>
            </div>
            <div className="bar-track">
              <div className="bar-fill bar-demand" style={{ width: `${demandPercent}%` }} />
            </div>
          </div>

          <div className="balance-metric-row">
            <div className="balance-label-col">
              <span className="balance-name">Plant Capacity &rarr; Actual Production</span>
              <span className="balance-val text-accent">
                {Number(outputs?.productionQuantity ?? 0).toLocaleString()} / {Number(inputs?.productionCapacity ?? 0).toLocaleString()} units ({Number(outputs?.capacityUtilizationPercent ?? 0).toFixed(1)}%)
              </span>
            </div>
            <div className="bar-track">
              <div className="bar-fill bar-capacity" style={{ width: `${capacityPercent}%`, position: 'relative' }}>
                <div className="bar-subfill-production" style={{ width: `${outputs.capacityUtilizationPercent}%` }} />
              </div>
            </div>
          </div>

          <div className="balance-metric-row">
            <div className="balance-label-col">
              <span className="balance-name">Total Available Supply (Initial + Produced)</span>
              <span className="balance-val">{outputs.totalAvailableInventory.toLocaleString()} units</span>
            </div>
            <div className="bar-track">
              <div className="bar-fill bar-supply" style={{ width: `${supplyPercent}%` }} />
            </div>
          </div>

          <div className="balance-metric-row">
            <div className="balance-label-col">
              <span className="balance-name">Fulfilled Units Sold</span>
              <span className="balance-val font-bold text-success">{outputs.unitsSold.toLocaleString()} units</span>
            </div>
            <div className="bar-track">
              <div className="bar-fill bar-sold" style={{ width: `${soldPercent}%` }} />
            </div>
          </div>
        </div>

        <div className="balance-footer-stats">
          <div className="stat-pill">
            <span className="stat-pill-label">Unmet Lost Sales:</span>
            <span className={`stat-pill-val ${outputs.unmetDemand > 0 ? 'text-danger' : 'text-muted'}`}>
              {outputs.unmetDemand.toLocaleString()} units
            </span>
          </div>
          <div className="stat-pill">
            <span className="stat-pill-label">Ending Inventory:</span>
            <span className="stat-pill-val text-accent">
              {outputs.remainingInventory.toLocaleString()} units
            </span>
          </div>
        </div>
      </div>

      {/* Panel B: Unit Economics & Margins */}
      <div className="overview-card">
        <div className="card-header-clean">
          <h3 className="panel-title">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            Unit Economics &amp; Margin
          </h3>
          <span className={`badge-pill ${(unitMargin ?? 0) >= 0 ? 'badge-profit' : 'badge-loss'}`}>
            ${Number(unitMargin ?? 0).toFixed(2)}/unit margin
          </span>
        </div>

        <div className="economics-grid">
          <div className="econ-box">
            <span className="econ-label">Selling Price</span>
            <span className="econ-value text-accent">${Number(inputs?.productPrice ?? 0).toFixed(2)}</span>
            <span className="econ-sub">per unit</span>
          </div>

          <div className="econ-box">
            <span className="econ-label">Production Cost</span>
            <span className="econ-value text-danger">−${Number(inputs?.productionCostPerUnit ?? 0).toFixed(2)}</span>
            <span className="econ-sub">per unit</span>
          </div>

          <div className="econ-box">
            <span className="econ-label">Unit Contribution</span>
            <span className={`econ-value ${(unitMargin ?? 0) >= 0 ? 'text-success' : 'text-danger'}`}>
              ${Number(unitMargin ?? 0).toFixed(2)}
            </span>
            <span className="econ-sub">net per unit</span>
          </div>

          <div className="econ-box">
            <span className="econ-label">Capacity Utilized</span>
            <span className="econ-value text-main">{Number(outputs?.capacityUtilizationPercent ?? 0).toFixed(1)}%</span>
            <span className="econ-sub">{Number(outputs?.productionQuantity ?? 0)}/{Number(inputs?.productionCapacity ?? 0)} units</span>
          </div>
        </div>

        {/* Audit Log / Deterministic Proof toggle */}
        <div className="proof-section">
          <button
            className="btn-proof-toggle"
            onClick={() => setShowProof(!showProof)}
            aria-expanded={showProof}
          >
            <span>Deterministic Math Proof ({calculationProof.length} steps)</span>
            <span>{showProof ? '▲ Hide' : '▼ View'}</span>
          </button>

          {showProof && (
            <div className="proof-log">
              {calculationProof.map((step: string, idx: number) => (
                <div key={idx} className="proof-step">
                  <span className="step-num">{idx + 1}</span>
                  <span className="step-text">{step}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
