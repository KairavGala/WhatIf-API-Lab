import React, { useState } from 'react';
import type { DomainId } from '../../engine/domains/types.js';
import { getAllDomains } from '../../engine/domains/registry.js';

interface OnboardingModalProps {
  isOpen: boolean;
  activeDomainId: DomainId;
  onSelectDomain: (domainId: DomainId) => void;
  onClose: () => void;
  onTrySampleChange?: () => void;
}

interface OnboardingSlide {
  badge: string;
  title: string;
  subtitle: string;
  iconSvg: React.ReactNode;
  content: React.ReactNode;
}

const ONBOARDING_STORAGE_KEY = 'whatif_onboarding_completed_v1';

export function hasCompletedOnboarding(): boolean {
  try {
    return localStorage.getItem(ONBOARDING_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function markOnboardingCompleted(): void {
  try {
    localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
  } catch {
    // ignore
  }
}

export function resetOnboardingStatus(): void {
  try {
    localStorage.removeItem(ONBOARDING_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  isOpen,
  activeDomainId,
  onSelectDomain,
  onClose,
  onTrySampleChange,
}) => {
  const [currentStep, setCurrentStep] = useState<number>(0);
  const domains = getAllDomains();

  if (!isOpen) return null;

  const handleFinish = () => {
    markOnboardingCompleted();
    onClose();
  };

  const handleSkip = () => {
    markOnboardingCompleted();
    onClose();
  };

  const slides: OnboardingSlide[] = [
    {
      badge: 'Core Philosophy',
      title: 'Change one thing. See what happens to everything else.',
      subtitle:
        'WhatIf is an interconnected system simulation platform. Instead of guessing the impact of decisions, test them dynamically with mathematical certainty.',
      iconSvg: (
        <svg width="40" height="40" viewBox="0 0 32 32" fill="none">
          <rect width="32" height="32" rx="8" fill="url(#onboard-grad-1)" />
          <path
            d="M9 16C9 12.134 12.134 9 16 9C19.866 9 23 12.134 23 16C23 19.866 19.866 23 16 23"
            stroke="#FFFFFF"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <circle cx="16" cy="16" r="3" fill="#38BDF8" />
          <defs>
            <linearGradient id="onboard-grad-1" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
              <stop stopColor="#0284C7" />
              <stop offset="1" stopColor="#0F172A" />
            </linearGradient>
          </defs>
        </svg>
      ),
      content: (
        <div className="onboarding-slide-body">
          <div className="onboarding-cards-grid">
            <div className="onboarding-feature-card">
              <div className="feature-card-header">
                <span className="feature-icon">⚡</span>
                <h4>Deterministic Engine</h4>
              </div>
              <p>
                Every calculation follows strict arithmetic formulas. Zero AI hallucinations in our numbers—100% verified math.
              </p>
            </div>
            <div className="onboarding-feature-card">
              <div className="feature-card-header">
                <span className="feature-icon">🕸️</span>
                <h4>Topological DAG Graph</h4>
              </div>
              <p>
                Changing an input recalculates only affected downstream nodes in exact topological order, visible in real time.
              </p>
            </div>
            <div className="onboarding-feature-card">
              <div className="feature-card-header">
                <span className="feature-icon">📊</span>
                <h4>Deep Analytics</h4>
              </div>
              <p>
                Automatic sensitivity sweeps, rule-based bottleneck insights, and step-by-step arithmetic proofs for total auditability.
              </p>
            </div>
          </div>
          <div className="onboarding-quote-callout">
            <span className="quote-mark">&ldquo;</span>
            <span>Real systems are interconnected. When demand shifts, capacity limits bind, inventory moves, and unit margins react simultaneously.</span>
          </div>
        </div>
      ),
    },
    {
      badge: 'Four Simulation Domains',
      title: 'Pick a domain tailored to your operational questions',
      subtitle:
        'WhatIf supports four distinct simulation environments, each equipped with its own variables, formulas, constraints, and dynamic rules.',
      iconSvg: (
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#38BDF8" strokeWidth="2">
          <rect x="2" y="3" width="20" height="14" rx="2" />
          <line x1="8" y1="21" x2="16" y2="21" />
          <line x1="12" y1="17" x2="12" y2="21" />
        </svg>
      ),
      content: (
        <div className="onboarding-slide-body">
          <div className="onboarding-domains-selector">
            {domains.map((dom) => {
              const isSelected = dom.id === activeDomainId;
              return (
                <div
                  key={dom.id}
                  className={`onboarding-domain-card ${isSelected ? 'selected' : ''}`}
                  onClick={() => onSelectDomain(dom.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      onSelectDomain(dom.id);
                    }
                  }}
                >
                  <div className="card-top-row">
                    <span className="domain-cat-tag">{dom.category}</span>
                    {isSelected && <span className="active-domain-check">✓ Active</span>}
                  </div>
                  <h4 className="domain-card-name" style={{ color: dom.accentColor }}>
                    {dom.name}
                  </h4>
                  <p className="domain-card-desc">{dom.description}</p>
                  <div className="domain-stats-pill">
                    <span>{Object.keys(dom.inputsMeta).length} Inputs</span>
                    <span>&bull;</span>
                    <span>{Object.keys(dom.outputsMeta).length} Metrics</span>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="domain-switch-hint">
            💡 You can switch domains at any time by clicking the domain badge in the top navigation bar.
          </p>
        </div>
      ),
    },
    {
      badge: 'How to Simulate',
      title: 'Adjust variables and watch topological propagation',
      subtitle:
        'Interact with input controls, inspect the dependency visualizer, or try pre-configured scenario presets.',
      iconSvg: (
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="2">
          <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
        </svg>
      ),
      content: (
        <div className="onboarding-slide-body">
          <div className="onboarding-step-timeline">
            <div className="timeline-item">
              <div className="timeline-step-badge">1</div>
              <div className="timeline-step-content">
                <strong>Adjust Input Controls on the Left</strong>
                <p>Drag any slider or use step buttons (+10%, -10%). Baseline hints tell you where you started.</p>
              </div>
            </div>
            <div className="timeline-item">
              <div className="timeline-step-badge">2</div>
              <div className="timeline-step-content">
                <strong>Observe KPI Cards Recalculating</strong>
                <p>Cards flash with recalculation badges and show live deltas against baseline (beneficial in green, detrimental in red).</p>
              </div>
            </div>
            <div className="timeline-item">
              <div className="timeline-step-badge">3</div>
              <div className="timeline-step-content">
                <strong>Click any Node in the Dependency Graph</strong>
                <p>Inspect upstream drivers and downstream children. Understand exactly why a metric changed.</p>
              </div>
            </div>
            <div className="timeline-item">
              <div className="timeline-step-badge">4</div>
              <div className="timeline-step-content">
                <strong>Explore Scenarios, Comparison &amp; Time Sim</strong>
                <p>Snapshot independent scenarios, compare them side-by-side, or simulate multi-period evolution with scheduled shocks.</p>
              </div>
            </div>
          </div>
        </div>
      ),
    },
    {
      badge: 'Human-in-the-Loop AI',
      title: 'Natural language assistance with zero hallucination',
      subtitle:
        'Use Gemini to propose scenario modifications or explain complex outcomes. You remain in complete control.',
      iconSvg: (
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <path d="m4.93 4.93 4.24 4.24" />
          <path d="m14.83 9.17 4.24-4.24" />
          <path d="m14.83 14.83 4.24 4.24" />
          <path d="m9.17 14.83-4.24 4.24" />
        </svg>
      ),
      content: (
        <div className="onboarding-slide-body">
          <div className="ai-safety-breakdown">
            <div className="safety-pillar">
              <div className="pillar-header">
                <span className="pillar-badge badge-proposal">Proposals Only</span>
                <strong>Explicit Human Approval</strong>
              </div>
              <p>
                When you ask Gemini to &ldquo;Increase price to 600&rdquo;, it generates a structured proposal. WhatIf reviews the delta and downstream impacts before you click <strong>Approve</strong>.
              </p>
            </div>
            <div className="safety-pillar">
              <div className="pillar-header">
                <span className="pillar-badge badge-grounded">Grounded Explanations</span>
                <strong>Evidence-Based Insights</strong>
              </div>
              <p>
                Click <strong>&ldquo;Ask AI&rdquo;</strong> in the navigation to ask questions like &ldquo;Why did profit drop?&rdquo; Explanations are strictly grounded in simulation facts and graph paths.
              </p>
            </div>
          </div>
          <div className="onboarding-ready-box">
            <h4>Ready to explore WhatIf?</h4>
            <p>Start simulating with the default baseline, or pick a scenario preset from the quick-access bar.</p>
          </div>
        </div>
      ),
    },
  ];

  const activeSlide = slides[currentStep];

  return (
    <div className="modal-backdrop" onClick={handleSkip} role="dialog" aria-modal="true" aria-labelledby="onboarding-title">
      <div className="modal-content modal-onboarding" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="onboarding-header">
          <div className="onboarding-brand-group">
            {activeSlide.iconSvg}
            <div>
              <span className="onboarding-badge">{activeSlide.badge}</span>
              <h2 id="onboarding-title" className="onboarding-title">
                {activeSlide.title}
              </h2>
            </div>
          </div>
          <button className="btn-close-modal" onClick={handleSkip} aria-label="Skip onboarding">
            &times;
          </button>
        </div>

        <p className="onboarding-subtitle">{activeSlide.subtitle}</p>

        {/* Slide Content */}
        <div className="onboarding-body">{activeSlide.content}</div>

        {/* Footer with Step Indicator and Actions */}
        <div className="onboarding-footer">
          <div className="step-dots" role="tablist" aria-label="Onboarding Steps">
            {slides.map((_, idx) => (
              <button
                key={idx}
                className={`step-dot ${idx === currentStep ? 'active' : ''}`}
                onClick={() => setCurrentStep(idx)}
                aria-label={`Go to step ${idx + 1}`}
                role="tab"
                aria-selected={idx === currentStep}
              />
            ))}
          </div>

          <div className="onboarding-btn-group">
            <button className="btn-onboarding-skip" onClick={handleSkip}>
              Skip Tour
            </button>

            {currentStep > 0 && (
              <button className="btn-onboarding-secondary" onClick={() => setCurrentStep((prev) => prev - 1)}>
                &larr; Back
              </button>
            )}

            {currentStep < slides.length - 1 ? (
              <button className="btn-onboarding-primary" onClick={() => setCurrentStep((prev) => prev + 1)}>
                Next Step &rarr;
              </button>
            ) : (
              <button
                className="btn-onboarding-primary finish"
                onClick={() => {
                  handleFinish();
                  if (onTrySampleChange) onTrySampleChange();
                }}
              >
                Launch Simulation &rarr;
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
