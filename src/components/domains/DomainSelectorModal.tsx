import React from 'react';
import type { DomainId } from '../../engine/domains/types.js';
import { getAllDomains } from '../../engine/domains/registry.js';

interface DomainSelectorModalProps {
  isOpen: boolean;
  activeDomainId: DomainId;
  onSelectDomain: (domainId: DomainId) => void;
  onClose: () => void;
}

export const DomainSelectorModal: React.FC<DomainSelectorModalProps> = ({
  isOpen,
  activeDomainId,
  onSelectDomain,
  onClose,
}) => {
  if (!isOpen) return null;

  const domains = getAllDomains();

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-container domain-selector-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Select Simulation Domain"
      >
        <div className="modal-header">
          <div>
            <h3 className="modal-title">Select Simulation Domain</h3>
            <p className="modal-subtitle">
              Choose an interconnected system model. Each domain features its own topological dependency graph, presets, and metrics.
            </p>
          </div>
          <button className="modal-close-btn" onClick={onClose} aria-label="Close domain selector">
            &times;
          </button>
        </div>

        <div className="domain-cards-grid">
          {domains.map((domain) => {
            const isActive = domain.id === activeDomainId;
            const inputCount = Object.keys(domain.inputsMeta).length;
            const outputCount = Object.keys(domain.outputsMeta).length;

            return (
              <div
                key={domain.id}
                className={`domain-card ${isActive ? 'active' : ''}`}
                style={{ '--domain-accent': domain.accentColor } as React.CSSProperties}
                onClick={() => {
                  onSelectDomain(domain.id);
                  onClose();
                }}
                role="button"
                tabIndex={0}
              >
                <div className="domain-card-header">
                  <div className="domain-badge-category">{domain.category}</div>
                  {isActive && <span className="domain-active-pill">Active System</span>}
                </div>

                <h4 className="domain-card-title">{domain.name}</h4>
                <p className="domain-card-tagline">{domain.tagline}</p>
                <p className="domain-card-description">{domain.description}</p>

                <div className="domain-card-meta">
                  <div className="meta-item">
                    <span className="meta-label">Inputs</span>
                    <span className="meta-value">{inputCount} variables</span>
                  </div>
                  <div className="meta-item">
                    <span className="meta-label">Outputs</span>
                    <span className="meta-value">{outputCount} metrics</span>
                  </div>
                  <div className="meta-item">
                    <span className="meta-label">Presets</span>
                    <span className="meta-value">{domain.presets.length} scenarios</span>
                  </div>
                </div>

                <div className="domain-card-footer">
                  <button
                    className={`btn-select-domain ${isActive ? 'btn-active' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectDomain(domain.id);
                      onClose();
                    }}
                  >
                    {isActive ? 'Current Domain' : 'Switch to Domain \u2192'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
