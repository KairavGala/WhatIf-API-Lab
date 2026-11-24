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
          <svg width="28" height="28" viewBox="0 0 512 512" fill="none">
            <rect width="512" height="512" rx="112" fill="url(#nav-bg)" />
            <rect width="510" height="510" x="1" y="1" rx="111" fill="none" stroke="url(#nav-border)" stroke-width="3" opacity="0.8" />
            <circle cx="256" cy="240" r="220" fill="url(#nav-ambient)" />
            {/* Ripple waves */}
            <circle cx="256" cy="230" r="96" fill="none" stroke="#38BDF8" stroke-width="3.5" stroke-dasharray="14 10" opacity="0.6" />
            <circle cx="256" cy="230" r="170" fill="none" stroke="#818CF8" stroke-width="3" stroke-dasharray="22 14" opacity="0.35" />
            {/* Primary DAG W Edges */}
            <line x1="256" y1="230" x2="168" y2="368" stroke="url(#nav-edge-cl)" stroke-width="26" stroke-linecap="round" />
            <line x1="168" y1="368" x2="84" y2="148" stroke="url(#nav-edge-lu)" stroke-width="26" stroke-linecap="round" />
            <line x1="256" y1="230" x2="344" y2="368" stroke="url(#nav-edge-cr)" stroke-width="26" stroke-linecap="round" />
            <line x1="344" y1="368" x2="428" y2="148" stroke="url(#nav-edge-ru)" stroke-width="26" stroke-linecap="round" />
            {/* Inner highlight cores */}
            <line x1="256" y1="230" x2="168" y2="368" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity="0.45" />
            <line x1="168" y1="368" x2="84" y2="148" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity="0.3" />
            <line x1="256" y1="230" x2="344" y2="368" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity="0.45" />
            <line x1="344" y1="368" x2="428" y2="148" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round" opacity="0.3" />
            {/* Nodes */}
            <circle cx="84" cy="148" r="32" fill="#090D18" stroke="#818CF8" stroke-width="9" />
            <circle cx="84" cy="148" r="17" fill="#818CF8" />
            <circle cx="428" cy="148" r="32" fill="#090D18" stroke="#A855F7" stroke-width="9" />
            <circle cx="428" cy="148" r="17" fill="#A855F7" />
            <circle cx="168" cy="368" r="34" fill="#090D18" stroke="#3B82F6" stroke-width="10" />
            <circle cx="168" cy="368" r="19" fill="#3B82F6" />
            <circle cx="344" cy="368" r="34" fill="#090D18" stroke="#6366F1" stroke-width="10" />
            <circle cx="344" cy="368" r="19" fill="#6366F1" />
            {/* Center Catalyst Node */}
            <circle cx="256" cy="230" r="70" fill="url(#nav-catalyst-glow)" />
            <circle cx="256" cy="230" r="46" fill="#030508" stroke="#38BDF8" stroke-width="11" />
            <circle cx="256" cy="230" r="28" fill="#38BDF8" />
            <circle cx="256" cy="230" r="14" fill="#FFFFFF" />
            <defs>
              <linearGradient id="nav-bg" x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#0E1526" />
                <stop offset="50%" stop-color="#090D18" />
                <stop offset="100%" stop-color="#04060A" />
              </linearGradient>
              <linearGradient id="nav-border" x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.85" />
                <stop offset="100%" stop-color="#6366F1" stop-opacity="0.4" />
              </linearGradient>
              <radialGradient id="nav-ambient" cx="256" cy="240" r="220" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.3" />
                <stop offset="100%" stop-color="#000000" stop-opacity="0" />
              </radialGradient>
              <radialGradient id="nav-catalyst-glow" cx="256" cy="230" r="70" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.9" />
                <stop offset="100%" stop-color="#0284C7" stop-opacity="0" />
              </radialGradient>
              <linearGradient id="nav-edge-cl" x1="256" y1="230" x2="168" y2="368" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#38BDF8" />
                <stop offset="100%" stop-color="#3B82F6" />
              </linearGradient>
              <linearGradient id="nav-edge-lu" x1="168" y1="368" x2="84" y2="148" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#3B82F6" />
                <stop offset="100%" stop-color="#818CF8" />
              </linearGradient>
              <linearGradient id="nav-edge-cr" x1="256" y1="230" x2="344" y2="368" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#38BDF8" />
                <stop offset="100%" stop-color="#6366F1" />
              </linearGradient>
              <linearGradient id="nav-edge-ru" x1="344" y1="368" x2="428" y2="148" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stop-color="#6366F1" />
                <stop offset="100%" stop-color="#A855F7" />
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
