import React, { useState } from 'react';
import type { DomainDefinition } from '../engine/domains/types.js';

export type ActiveAppView = 'workspace' | 'timeline' | 'scenarios' | 'comparison' | 'analytics' | 'm0-lab';

interface NavbarProps {
  onReset: () => void;
  isModified: boolean;
  activeView: ActiveAppView;
  setActiveView: (view: ActiveAppView) => void;
  activeDomain?: DomainDefinition;
  onOpenDomainSelector?: () => void;
  onOpenSaveModal?: () => void;
  onToggleAssistant?: () => void;
  onOpenTour?: () => void;
  comparisonCount?: number;
  activeScenarioName?: string | null;
}

export const Navbar: React.FC<NavbarProps> = ({
  onReset,
  isModified,
  activeView,
  setActiveView,
  activeDomain,
  onOpenDomainSelector,
  onOpenSaveModal,
  onToggleAssistant,
  onOpenTour,
  comparisonCount = 0,
  activeScenarioName,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems: Array<{ id: ActiveAppView; label: string; badge?: string; count?: number }> = [
    { id: 'workspace', label: 'Simulation' },
    { id: 'timeline', label: 'Time Sim' },
    { id: 'scenarios', label: 'Scenarios Hub' },
    { id: 'comparison', label: 'Compare', count: comparisonCount >= 2 ? comparisonCount : undefined },
    { id: 'analytics', label: 'Analytics' },
    { id: 'm0-lab', label: 'M0 Lab' },
  ];

  return (
    <nav className="navbar" role="navigation" aria-label="Main Navigation">
      <div className="navbar-brand-section">
        <div className="brand-logo" aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 32 32" fill="none">
            <rect width="32" height="32" rx="8" fill="url(#logo-grad)" />
            <path
              d="M9 16C9 12.134 12.134 9 16 9C19.866 9 23 12.134 23 16C23 19.866 19.866 23 16 23"
              stroke="#FFFFFF"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle cx="16" cy="16" r="3" fill="#38BDF8" />
            <defs>
              <linearGradient id="logo-grad" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
                <stop stopColor="#0284C7" />
                <stop offset="1" stopColor="#0F172A" />
              </linearGradient>
            </defs>
          </svg>
        </div>
        <div className="brand-text">
          <div className="brand-title-row">
            <span className="brand-name">WhatIf</span>
            {onOpenDomainSelector ? (
              <button
                className="domain-badge-button"
                onClick={onOpenDomainSelector}
                title="Switch simulation domain (Operations, Finance, SaaS, Cloud)"
                aria-haspopup="dialog"
              >
                <span
                  className="domain-badge-dot"
                  style={{ background: activeDomain?.accentColor || '#38bdf8' }}
                />
                <span>{activeDomain?.shortName || activeDomain?.name || 'Business & Supply'}</span>
                <span className="domain-badge-arrow">▾</span>
              </button>
            ) : (
              <span className="domain-badge">{activeDomain?.shortName || 'Business & Supply'}</span>
            )}
            {activeScenarioName && (
              <span className="loaded-scenario-indicator" title="Active workspace is loaded from this snapshot">
                Loaded: <strong>{activeScenarioName}</strong>
              </span>
            )}
          </div>
          <span className="brand-tagline">
            {activeDomain?.tagline || 'Change one thing. See what happens to everything else.'}
          </span>
        </div>
      </div>

      <div className="navbar-actions">
        {onOpenTour && (
          <button
            className="btn-tour-nav"
            onClick={onOpenTour}
            title="Open guided interactive onboarding tour"
            aria-label="Open guided interactive onboarding tour"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="12" cy="12" r="10" />
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <span className="nav-btn-text">Guide &amp; Tour</span>
          </button>
        )}

        {onOpenSaveModal && (
          <button
            className="btn-save-scenario-nav"
            onClick={onOpenSaveModal}
            title="Save current simulation inputs as a new scenario snapshot"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
              <polyline points="17 21 17 13 7 13 7 21" />
              <polyline points="7 3 7 8 15 8" />
            </svg>
            <span className="nav-btn-text">Save Snapshot</span>
          </button>
        )}

        {onToggleAssistant && (
          <button
            className="btn-assistant-toggle"
            onClick={onToggleAssistant}
            title="Open AI Simulation Intelligence &amp; Explanation Assistant"
          >
            <span className="assistant-btn-dot" />
            <span>Ask AI</span>
          </button>
        )}

        <button
          className={`btn-reset ${isModified ? 'modified' : ''}`}
          onClick={onReset}
          title="Reset all inputs back to baseline (Alt + R)"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
          </svg>
          <span className="nav-btn-text">Reset</span>
          {isModified && <span className="modified-pill">Modified</span>}
        </button>

        {/* View Toggle Tabs */}
        <div className="view-toggle" role="tablist" aria-label="Simulation Views">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                role="tab"
                aria-selected={isActive}
                aria-current={isActive ? 'page' : undefined}
                className={`toggle-tab ${isActive ? 'active' : ''}`}
                onClick={() => setActiveView(item.id)}
              >
                <span>{item.label}</span>
                {item.count !== undefined && <span className="tab-counter-badge">{item.count}</span>}
              </button>
            );
          })}
        </div>

        {/* Mobile Menu Hamburger */}
        <button
          className="btn-mobile-menu"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label={mobileMenuOpen ? 'Close Menu' : 'Open Menu'}
          aria-expanded={mobileMenuOpen}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            {mobileMenuOpen ? (
              <>
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </>
            ) : (
              <>
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </>
            )}
          </svg>
        </button>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="mobile-nav-drawer" role="menu">
          {navItems.map((item) => (
            <button
              key={item.id}
              role="menuitem"
              className={`mobile-tab-btn ${activeView === item.id ? 'active' : ''}`}
              onClick={() => {
                setActiveView(item.id);
                setMobileMenuOpen(false);
              }}
            >
              <span>{item.label}</span>
              {item.count !== undefined && <span className="tab-counter-badge">{item.count}</span>}
            </button>
          ))}
          {onOpenDomainSelector && (
            <button
              role="menuitem"
              className="mobile-tab-btn domain-btn"
              onClick={() => {
                onOpenDomainSelector();
                setMobileMenuOpen(false);
              }}
            >
              🌐 Switch Domain ({activeDomain?.shortName})
            </button>
          )}
          {onOpenTour && (
            <button
              role="menuitem"
              className="mobile-tab-btn tour-btn"
              onClick={() => {
                onOpenTour();
                setMobileMenuOpen(false);
              }}
            >
              ❓ Guide &amp; Interactive Tour
            </button>
          )}
        </div>
      )}
    </nav>
  );
};
