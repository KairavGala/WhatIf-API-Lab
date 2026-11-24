import React from 'react';
import type { DomainDefinition } from '../engine/domains/types.js';
import type { ActiveAppView } from './Navbar.js';

interface ViewHeaderProps {
  view: ActiveAppView;
  domain: DomainDefinition;
  loadedScenarioName?: string | null;
  isModified?: boolean;
  onOpenDomainSelector?: () => void;
  onOpenSaveModal?: () => void;
  onOpenTour?: () => void;
  onReset?: () => void;
  extraActions?: React.ReactNode;
}

interface ViewMeta {
  title: string;
  tagline: string;
  badge: string;
  iconSvg: React.ReactNode;
}

export const ViewHeader: React.FC<ViewHeaderProps> = ({
  view,
  domain,
  loadedScenarioName,
  isModified,
  onOpenDomainSelector,
  onOpenSaveModal,
  onOpenTour,
  onReset,
  extraActions,
}) => {
  const getViewMeta = (): ViewMeta => {
    switch (view) {
      case 'workspace':
        return {
          title: `${domain.shortName} Simulation Workspace`,
          tagline: domain.tagline || 'Change one thing. See what happens to everything else.',
          badge: 'Live Interactive Simulation',
          iconSvg: (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <rect x="2" y="3" width="20" height="14" rx="2" />
              <line x1="8" y1="21" x2="16" y2="21" />
              <line x1="12" y1="17" x2="12" y2="21" />
            </svg>
          ),
        };
      case 'timeline':
        return {
          title: `${domain.shortName} Multi-Period Time Simulation`,
          tagline: 'Simulate dynamic system evolution over months with inventory conservation, compound growth, and scheduled shocks.',
          badge: 'Time-Series Dynamic Engine',
          iconSvg: (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
          ),
        };
      case 'scenarios':
        return {
          title: `${domain.shortName} Scenario Hub & Management`,
          tagline: 'Save, duplicate, favorite, and organize independent simulation snapshots strictly isolated within this domain.',
          badge: 'Scenario Persistence',
          iconSvg: (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <polygon points="12 2 2 7 12 12 22 7 12 2" />
              <polyline points="2 17 12 22 22 17" />
              <polyline points="2 12 12 17 22 12" />
            </svg>
          ),
        };
      case 'comparison':
        return {
          title: `${domain.shortName} Scenario Comparison Matrix`,
          tagline: 'Compare 2 to 4 saved scenarios side-by-side with automated delta calculation, best/worst highlighting, and key takeaways.',
          badge: 'Side-by-Side Matrix',
          iconSvg: (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <line x1="18" y1="20" x2="18" y2="10" />
              <line x1="12" y1="20" x2="12" y2="4" />
              <line x1="6" y1="20" x2="6" y2="14" />
            </svg>
          ),
        };
      case 'analytics':
        return {
          title: `${domain.shortName} Visualisation & Analytics`,
          tagline: 'Deep sensitivity sweeps across variable ranges, impact attribution, bottleneck diagnosis, and rule-based insights.',
          badge: 'Deterministic Analytics',
          iconSvg: (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
              <polyline points="17 6 23 6 23 12" />
            </svg>
          ),
        };
      case 'm0-lab':
        return {
          title: 'WhatIf M0 API Reliability Lab',
          tagline: 'Production diagnostic lab verifying Gemini API contracts, structured schemas, deterministic arithmetic proofs, and timeout handling.',
          badge: 'Production Diagnostics',
          iconSvg: (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <polyline points="10 9 9 9 8 9" />
            </svg>
          ),
        };
    }
  };

  const meta = getViewMeta();

  return (
    <header className="view-header-banner" role="banner">
      <div className="view-header-left">
        <div className="view-header-icon" style={{ borderColor: domain.accentColor, color: domain.accentColor }}>
          {meta.iconSvg}
        </div>
        <div className="view-header-info">
          <div className="view-header-badge-row">
            <span className="view-category-badge">{meta.badge}</span>
            {onOpenDomainSelector && (
              <button
                className="view-domain-selector-btn"
                onClick={onOpenDomainSelector}
                title="Click to switch simulation domain"
              >
                <span className="domain-dot" style={{ background: domain.accentColor }} />
                <span>{domain.name}</span>
                <span className="chevron-mini">▾</span>
              </button>
            )}
            {loadedScenarioName && (
              <span className="view-scenario-badge" title="Active simulation state is based on this snapshot">
                Snapshot: <strong>{loadedScenarioName}</strong>
              </span>
            )}
            {isModified && (
              <span className="view-modified-pill" title="Parameters have diverged from baseline">
                Modified vs Baseline
              </span>
            )}
          </div>
          <h1 className="view-page-title">{meta.title}</h1>
          <p className="view-page-tagline">{meta.tagline}</p>
        </div>
      </div>

      <div className="view-header-right">
        {onOpenSaveModal && view === 'workspace' && (
          <button
            className="btn-header-action secondary"
            onClick={onOpenSaveModal}
            title="Save current parameters as a new scenario snapshot"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
              <polyline points="17 21 17 13 7 13 7 21" />
              <polyline points="7 3 7 8 15 8" />
            </svg>
            <span>Save Scenario</span>
          </button>
        )}

        {onReset && view === 'workspace' && isModified && (
          <button
            className="btn-header-action reset"
            onClick={onReset}
            title="Reset active simulation back to baseline (Alt+R)"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
            </svg>
            <span>Reset Baseline</span>
          </button>
        )}

        {onOpenTour && (
          <button className="btn-header-action tour" onClick={onOpenTour} title="Open Guided Interactive Tour">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="12" cy="12" r="10" />
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <span>Tour &amp; Help</span>
          </button>
        )}

        {extraActions}
      </div>
    </header>
  );
};
