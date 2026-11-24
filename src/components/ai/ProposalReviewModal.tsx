import React from 'react';
import type { ProposalResolutionResult } from '../../engine/ai/proposalValidator.js';
import type { BusinessSupplyInputs, BusinessSupplyOutputs } from '../../engine/types.js';
import type { SimulationRunConfig } from '../../engine/timeline/types.js';

interface ProposalReviewModalProps {
  userPrompt: string;
  resolution: ProposalResolutionResult;
  currentOutputs: BusinessSupplyOutputs | Record<string, any>;
  onApply: (
    resolvedInputs?: BusinessSupplyInputs | Record<string, number>,
    resolvedTimeConfig?: SimulationRunConfig
  ) => void;
  onClose: () => void;
}

export const ProposalReviewModal: React.FC<ProposalReviewModalProps> = ({
  userPrompt,
  resolution,
  currentOutputs,
  onApply,
  onClose,
}) => {
  const {
    proposal,
    staticResolution,
    timeResolution,
    validationErrors,
    clarificationRequired,
    clarificationQuestion,
    isValid,
  } = resolution;

  const handleApply = () => {
    if (!isValid) return;
    onApply(
      staticResolution?.resolvedInputs,
      timeResolution?.resolvedConfig
    );
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content modal-proposal-review" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <div className="modal-title-group">
            <span className="modal-badge-ai">Gemini AI Interpretation</span>
            <h2 className="modal-title">Proposal Review &amp; Human Approval</h2>
          </div>
          <button className="btn-close-modal" onClick={onClose} aria-label="Close modal">
            &times;
          </button>
        </div>

        <div className="modal-body-scrollable">
          {/* User Request Quote */}
          <div className="user-request-callout">
            <span className="callout-tag">Original User Request:</span>
            <p className="request-text">&ldquo;{userPrompt}&rdquo;</p>
          </div>

          {/* AI Understanding & Summary */}
          <div className="proposal-summary-section">
            <div className="summary-title-row">
              <span className="summary-title">Executive Summary</span>
              <span className="domain-chip">
                Target: <strong>{proposal.targetDomain.toUpperCase()}</strong>
              </span>
            </div>
            <p className="summary-text">{proposal.summary}</p>
            {proposal.explanation && (
              <p className="explanation-text">{proposal.explanation}</p>
            )}
          </div>

          {/* Clarification Alert if needed */}
          {clarificationRequired && clarificationQuestion && (
            <div className="clarification-banner">
              <div className="clarification-header">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#F59E0B" strokeWidth="2.5">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <strong>Clarification Requested by AI:</strong>
              </div>
              <p className="clarification-question">{clarificationQuestion}</p>
            </div>
          )}

          {/* Validation Errors if invalid */}
          {validationErrors.length > 0 && (
            <div className="validation-errors-banner">
              <div className="val-error-header">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#EF4444" strokeWidth="2.5">
                  <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
                <strong>Proposal Rejected &mdash; Simulation Constraints Violated:</strong>
              </div>
              <ul className="val-errors-list">
                {validationErrors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Static Variable Modifications Table */}
          {staticResolution && staticResolution.diffs.length > 0 && (
            <div className="diff-section">
              <h4 className="section-heading">Proposed Input Modifications</h4>
              <div className="diff-table-wrapper">
                <table className="diff-table">
                  <thead>
                    <tr>
                      <th>Variable</th>
                      <th>Operation</th>
                      <th>Current</th>
                      <th>Proposed</th>
                      <th>Delta</th>
                      <th>Affected Downstream Metrics</th>
                    </tr>
                  </thead>
                  <tbody>
                    {staticResolution.diffs.map((diff) => (
                      <tr key={diff.variableId}>
                        <td className="var-name-cell">
                          <strong>{diff.label}</strong>
                          <span className="var-id-code">{diff.variableId}</span>
                        </td>
                        <td>
                          <span className="op-tag">{diff.operation}</span>
                        </td>
                        <td className="num-cell">{diff.currentValue}</td>
                        <td className="num-cell proposed-cell">
                          <strong>{diff.proposedValue}</strong>
                        </td>
                        <td>
                          <span className={`delta-badge ${diff.delta >= 0 ? 'pos' : 'neg'}`}>
                            {diff.delta >= 0 ? '+' : ''}{diff.delta}
                            {diff.deltaPercent !== null && ` (${diff.deltaPercent >= 0 ? '+' : ''}${diff.deltaPercent}%)`}
                          </span>
                        </td>
                        <td className="affected-cell">
                          {diff.affectedMetrics.length > 0 ? (
                            <div className="affected-tags">
                              {diff.affectedMetrics.map((m) => (
                                <span key={m.id} className="affected-metric-tag">
                                  {m.label}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="none-text">None</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Deterministic Output Preview Scoreboard */}
              {staticResolution.previewOutputs && (
                <div className="preview-scoreboard">
                  {staticResolution.previewOutputs.profit !== undefined && (currentOutputs as any).profit !== undefined && (
                    <div className="preview-score-item">
                      <span className="preview-label">Projected Profit</span>
                      <div className="preview-val-row">
                        <span className="preview-curr">${Math.round((currentOutputs as any).profit).toLocaleString()}</span>
                        <span className="arrow-sep">&rarr;</span>
                        <span className={`preview-next ${staticResolution.previewOutputs.profit >= 0 ? 'text-emerald' : 'text-rose'}`}>
                          ${Math.round(staticResolution.previewOutputs.profit).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  )}

                  {staticResolution.previewOutputs.revenue !== undefined && (currentOutputs as any).revenue !== undefined && (
                    <div className="preview-score-item">
                      <span className="preview-label">Projected Revenue</span>
                      <div className="preview-val-row">
                        <span className="preview-curr">${Math.round((currentOutputs as any).revenue).toLocaleString()}</span>
                        <span className="arrow-sep">&rarr;</span>
                        <span className="preview-next text-emerald">
                          ${Math.round(staticResolution.previewOutputs.revenue).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  )}

                  {staticResolution.previewOutputs.profitMarginPercent !== undefined && (currentOutputs as any).profitMarginPercent !== undefined && (
                    <div className="preview-score-item">
                      <span className="preview-label">Profit Margin</span>
                      <div className="preview-val-row">
                        <span className="preview-curr">{Number((currentOutputs as any).profitMarginPercent ?? 0).toFixed(1)}%</span>
                        <span className="arrow-sep">&rarr;</span>
                        <span className="preview-next text-cyan">
                          {Number(staticResolution.previewOutputs.profitMarginPercent ?? 0).toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  )}

                  {staticResolution.previewOutputs.unitsSold !== undefined && (currentOutputs as any).unitsSold !== undefined && (
                    <div className="preview-score-item">
                      <span className="preview-label">Units Sold</span>
                      <div className="preview-val-row">
                        <span className="preview-curr">{Number((currentOutputs as any).unitsSold).toLocaleString()}</span>
                        <span className="arrow-sep">&rarr;</span>
                        <span className="preview-next text-amber">
                          {Number(staticResolution.previewOutputs.unitsSold).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Time Simulation Parameters Preview */}
          {timeResolution && (
            <div className="time-simulation-preview-section">
              <h4 className="section-heading">Time-Based Simulation Trajectory</h4>
              <div className="time-config-summary">
                {timeResolution.summaryNotes.map((note, i) => (
                  <div key={i} className="time-note-chip">
                    <span className="dot-time" />
                    <span>{note}</span>
                  </div>
                ))}
              </div>

              {proposal.timeSimulation?.shocks && proposal.timeSimulation.shocks.length > 0 && (
                <div className="shocks-preview-table-wrapper">
                  <span className="sub-heading">Scheduled Shocks &amp; Perturbations:</span>
                  <table className="diff-table">
                    <thead>
                      <tr>
                        <th>Target</th>
                        <th>Type</th>
                        <th>Value</th>
                        <th>Trigger Period</th>
                        <th>Duration</th>
                        <th>Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      {proposal.timeSimulation.shocks.map((s, idx) => (
                        <tr key={idx}>
                          <td><strong>{s.target}</strong></td>
                          <td><span className="op-tag">{s.type}</span></td>
                          <td>{s.value}</td>
                          <td>Period {s.periodIndex + 1}</td>
                          <td>{s.durationPeriods} period(s)</td>
                          <td className="shock-desc-cell">{s.label}: {s.description}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Assumptions */}
          {proposal.assumptions && proposal.assumptions.length > 0 && (
            <div className="assumptions-section">
              <span className="sub-heading">AI Assumptions Made:</span>
              <ul className="assumptions-list">
                {proposal.assumptions.map((asm, i) => (
                  <li key={i}>{asm}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="modal-footer">
          <div className="footer-left-info">
            <span className="safety-guarantee">
              <strong>Human-in-the-Loop:</strong> Simulation state remains untouched until you click Apply.
            </span>
          </div>

          <div className="footer-right-buttons">
            <button className="btn-cancel" onClick={onClose}>
              Cancel / Discard
            </button>
            <button
              className="btn-apply-proposal"
              onClick={handleApply}
              disabled={!isValid}
              title={isValid ? 'Execute proposal with deterministic simulation engine' : 'Fix validation errors before applying'}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <span>Apply Proposal to Simulation</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
