import React, { useState, useRef, useCallback, useEffect } from 'react';
import type { BusinessSupplyInputs, BusinessSupplyOutputs } from '../../engine/types.js';
import type { SimulationRunConfig } from '../../engine/timeline/types.js';
import {
  resolveAndValidateProposal,
  type ProposalResolutionResult,
} from '../../engine/ai/proposalValidator.js';
import { ProposalReviewModal } from './ProposalReviewModal.js';
import type { ScenarioProposal } from '../../../api/_lib/scenarioSchemas.js';
import type { DomainId } from '../../engine/domains/types.js';

interface AiScenarioAssistantProps {
  currentInputs: Record<string, number> | BusinessSupplyInputs;
  currentOutputs: Record<string, any> | BusinessSupplyOutputs;
  currentTimeConfig?: SimulationRunConfig;
  domainId?: DomainId;
  onApplyStaticInputs: (inputs: any) => void;
  onApplyTimeConfig: (config: SimulationRunConfig) => void;
  isTimeMode?: boolean;
}

const DOMAIN_PROMPTS: Record<DomainId, string[]> = {
  business_supply: [
    'Increase product price to $75 and expand demand by 15%',
    'Reduce production capacity by 30% due to maintenance',
    'Increase demand by 4% monthly for 12 months',
    'Cut manufacturing cost per unit to $15 and hold price at $50',
  ],
  personal_finance: [
    'Increase savings rate to 35% and cut monthly expenses by $400',
    'Boost monthly income to $9,500 and raise investment contributions to $1,500',
    'Simulate a 10% expected return with starting cash of $25,000',
    'Reduce monthly expenses by 15% to extend financial runway',
  ],
  saas_metrics: [
    'Reduce customer churn to 2.5% and double new customer acquisition',
    'Increase ARPU to $120 and optimize CAC down to $400',
    'Simulate 200 new monthly customers with $35,000 operating expenses',
    'Raise prices by 20% to reach profitability',
  ],
  cloud_infrastructure: [
    'Simulate a 50% workload spike with 25% reserve capacity',
    'Increase current capacity to 8,000 units and cut cost per unit to $12',
    'Simulate 8% monthly workload growth with resource consumption of 0.8',
    'Reduce incoming workload by 20% through aggressive caching',
  ],
};

export const AiScenarioAssistant: React.FC<AiScenarioAssistantProps> = ({
  currentInputs,
  currentOutputs,
  currentTimeConfig,
  domainId = 'business_supply',
  onApplyStaticInputs,
  onApplyTimeConfig,
  isTimeMode = false,
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [prompt, setPrompt] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCategory, setErrorCategory] = useState<string | null>(null);

  // Active resolution proposal to display in review modal
  const [activeResolution, setActiveResolution] = useState<ProposalResolutionResult | null>(null);
  const [submittedPrompt, setSubmittedPrompt] = useState<string>('');

  const abortControllerRef = useRef<AbortController | null>(null);

  // Cancel in-flight request and clear stale proposal when domain switches
  useEffect(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsLoading(false);
    setActiveResolution(null);
    setErrorMessage(null);
    setErrorCategory(null);
  }, [domainId]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
    };
  }, []);

  const handleCancelRequest = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsLoading(false);
  }, []);

  const handleSubmit = async (overridePrompt?: string) => {
    const textToSubmit = (overridePrompt ?? prompt).trim();
    if (!textToSubmit || isLoading) return;

    setIsLoading(true);
    setErrorMessage(null);
    setErrorCategory(null);
    setSubmittedPrompt(textToSubmit);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await fetch('/api/interpret-scenario', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: textToSubmit,
          currentInputs,
          domainId,
        }),
        signal: controller.signal,
      });

      const data = await res.json() as {
        ok: boolean;
        proposal?: ScenarioProposal;
        error?: { category: string; message: string };
      };

      if (!res.ok || !data.ok || !data.proposal) {
        setErrorCategory(data.error?.category || 'INTERPRETATION_ERROR');
        setErrorMessage(data.error?.message || 'Failed to interpret scenario request');
        return;
      }

      // Deterministic client-side validation and impact resolution
      const resolution = resolveAndValidateProposal(
        data.proposal,
        currentInputs,
        currentTimeConfig,
        domainId
      );

      setActiveResolution(resolution);
    } catch (err: unknown) {
      if ((err as Error)?.name === 'AbortError') {
        // User cancelled, do not display an error
        return;
      }
      setErrorCategory('NETWORK_ERROR');
      setErrorMessage((err as Error)?.message || 'Network communication error');
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleApplyResolution = (
    resolvedInputs?: BusinessSupplyInputs | Record<string, number>,
    resolvedTimeConfig?: SimulationRunConfig
  ) => {
    // Cross-domain safety guard: verify that active domain still matches proposal domain
    if (activeResolution?.domainId && activeResolution.domainId !== domainId) {
      console.warn(`Prevented applying cross-domain proposal from ${activeResolution.domainId} to ${domainId}`);
      setActiveResolution(null);
      return;
    }

    if (resolvedInputs) {
      onApplyStaticInputs(resolvedInputs);
    }
    if (resolvedTimeConfig) {
      onApplyTimeConfig(resolvedTimeConfig);
    }
    setActiveResolution(null);
    setPrompt('');
  };

  return (
    <div className={`ai-scenario-card ${isExpanded ? 'expanded' : 'collapsed'}`}>
      <div className="ai-card-header" onClick={() => setIsExpanded(!isExpanded)}>
        <div className="ai-header-left">
          <div className="ai-sparkle-icon" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#38BDF8" strokeWidth="2.2">
              <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
            </svg>
          </div>
          <div className="ai-header-titles">
            <div className="ai-title-row">
              <h3 className="ai-title">AI Scenario Assistant</h3>
              <span className="badge-gemini">Gemini-Powered</span>
              {isTimeMode && <span className="badge-context">Time-Sim Mode</span>}
            </div>
            <span className="ai-subtitle">
              Type hypothetical requests in natural language &bull; Reviewed and approved before applying
            </span>
          </div>
        </div>

        <button
          className="btn-toggle-expand"
          onClick={(e) => {
            e.stopPropagation();
            setIsExpanded(!isExpanded);
          }}
          aria-label={isExpanded ? 'Collapse Assistant' : 'Expand Assistant'}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            style={{ transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s ease' }}
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>
      </div>

      {isExpanded && (
        <div className="ai-card-body">
          {/* Example prompt quick chips */}
          <div className="prompt-chips-row">
            <span className="chips-label">Try asking:</span>
            {(DOMAIN_PROMPTS[domainId] || DOMAIN_PROMPTS.business_supply).map((exPrompt, i) => (
              <button
                key={i}
                className="example-prompt-chip"
                onClick={() => {
                  setPrompt(exPrompt);
                  handleSubmit(exPrompt);
                }}
                disabled={isLoading}
              >
                &ldquo;{exPrompt}&rdquo;
              </button>
            ))}
          </div>

          {/* Prompt Input Form */}
          <div className="prompt-input-container">
            <textarea
              className="prompt-textarea"
              rows={2}
              placeholder="Describe hypothetical scenario changes... (e.g. 'Increase product price to $70 and expand demand by 25% for 12 months')"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              disabled={isLoading}
              maxLength={1500}
            />

            <div className="prompt-footer-row">
              <div className="char-count">
                {prompt.length}/1500 chars &bull; <kbd>Ctrl</kbd> + <kbd>Enter</kbd> to interpret
              </div>

              <div className="prompt-actions">
                {isLoading && (
                  <button
                    className="btn-cancel-request"
                    onClick={handleCancelRequest}
                    title="Cancel in-flight request"
                  >
                    Cancel
                  </button>
                )}

                <button
                  className="btn-interpret-submit"
                  onClick={() => handleSubmit()}
                  disabled={!prompt.trim() || isLoading}
                >
                  {isLoading ? (
                    <>
                      <span className="btn-spinner" />
                      <span>Interpreting...</span>
                    </>
                  ) : (
                    <>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                        <polygon points="5 3 19 12 5 21 5 3" />
                      </svg>
                      <span>Interpret Scenario</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Error Banner */}
          {errorMessage && (
            <div className="ai-error-banner">
              <div className="error-title-row">
                <span className="error-category-tag">{errorCategory || 'ERROR'}</span>
                <strong>Interpretation Failed</strong>
              </div>
              <p className="error-text-detail">{errorMessage}</p>
            </div>
          )}
        </div>
      )}

      {/* Review & Approval Modal Dialog */}
      {activeResolution && (
        <ProposalReviewModal
          userPrompt={submittedPrompt}
          resolution={activeResolution}
          currentOutputs={currentOutputs}
          onApply={handleApplyResolution}
          onClose={() => setActiveResolution(null)}
        />
      )}
    </div>
  );
};
