import React, { useState } from 'react';
import type { DomainDefinition } from '../../engine/domains/types.js';

interface WorkspaceGuideBannerProps {
  domain: DomainDefinition;
  onOpenTour: () => void;
  onSelectPreset?: () => void;
}

const DISMISS_GUIDE_KEY = 'whatif_workspace_guide_dismissed';

export const WorkspaceGuideBanner: React.FC<WorkspaceGuideBannerProps> = ({
  domain,
  onOpenTour,
}) => {
  const [isDismissed, setIsDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DISMISS_GUIDE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  if (isDismissed) return null;

  const handleDismiss = () => {
    setIsDismissed(true);
    try {
      localStorage.setItem(DISMISS_GUIDE_KEY, 'true');
    } catch {
      // ignore
    }
  };

  return (
    <div className="workspace-guide-banner" role="region" aria-label="Interactive Workspace Guide">
      <div className="guide-banner-inner">
        <div className="guide-banner-left">
          <div className="guide-icon-pulse" aria-hidden="true">
            <span className="pulse-ring" />
            <span className="pulse-core" style={{ background: domain.accentColor }} />
          </div>
          <div className="guide-text">
            <div className="guide-headline">
              <strong>Interactive Simulation Workspace</strong>
              <span className="guide-pill-domain" style={{ borderColor: domain.accentColor, color: domain.accentColor }}>
                {domain.name}
              </span>
            </div>
            <p className="guide-subline">
              Adjust any input on the left &bull; Watch topological recalculations in the KPI grid &bull; Click nodes in the graph to inspect upstream and downstream dependencies.
            </p>
          </div>
        </div>

        <div className="guide-banner-actions">
          <button className="btn-guide-tour" onClick={onOpenTour} title="Open Guided Interactive Tour">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
              <circle cx="12" cy="12" r="10" />
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <span>Quick Tour</span>
          </button>
          <button className="btn-guide-dismiss" onClick={handleDismiss} title="Dismiss guide" aria-label="Dismiss guide">
            &times;
          </button>
        </div>
      </div>
    </div>
  );
};
