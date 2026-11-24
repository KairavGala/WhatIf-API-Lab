import React, { useState } from 'react';
import type { ExplanationResponse, ExplanationRecommendation } from '../../../api/_lib/explanationSchemas.js';

interface ExplanationEvidenceCardProps {
  explanation: ExplanationResponse;
  onExecuteRecommendation?: (recommendation: ExplanationRecommendation) => void;
}

export const ExplanationEvidenceCard: React.FC<ExplanationEvidenceCardProps> = ({
  explanation,
  onExecuteRecommendation,
}) => {
  const [showGroundingDetails, setShowGroundingDetails] = useState(false);

  return (
    <div className="explanation-evidence-card">
      {/* Direct Answer */}
      <div className="explanation-direct-answer">
        <div className="direct-answer-header">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#38BDF8" strokeWidth="2.4">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span className="direct-answer-tag">Direct Answer</span>
        </div>
        <p className="direct-answer-text">{explanation.directAnswer}</p>
      </div>

      {/* Executive Summary */}
      {explanation.executiveSummary && (
        <div className="explanation-summary-box">
          <span className="summary-box-label">Executive Diagnosis:</span>
          <p className="summary-box-text">{explanation.executiveSummary}</p>
        </div>
      )}

      {/* Causal Chain Visualization */}
      {explanation.causalChain && explanation.causalChain.length > 0 && (
        <div className="causal-chain-section">
          <span className="section-label">Topological Causal Chain:</span>
          <div className="causal-chain-flow">
            {explanation.causalChain.map((step, idx) => (
              <React.Fragment key={idx}>
                <div className="causal-node">
                  <span className="causal-step-num">{idx + 1}</span>
                  <span className="causal-step-text">{step}</span>
                </div>
                {idx < explanation.causalChain.length - 1 && (
                  <span className="causal-arrow" aria-hidden="true">&rarr;</span>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      )}

      {/* Grounding Facts & Actual Simulation Numbers */}
      {explanation.factualGrounding && explanation.factualGrounding.length > 0 && (
        <div className="factual-grounding-section">
          <div className="grounding-header" onClick={() => setShowGroundingDetails(!showGroundingDetails)}>
            <div className="grounding-title-group">
              <span className="grounding-badge">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                </svg>
                Grounded in Verified Simulation Traces ({explanation.factualGrounding.length} facts)
              </span>
            </div>
            <button className="btn-toggle-grounding">
              {showGroundingDetails ? 'Collapse Facts' : 'View Verified Facts'}
            </button>
          </div>

          {showGroundingDetails && (
            <div className="grounding-chips-grid">
              {explanation.factualGrounding.map((fact, idx) => (
                <div key={idx} className="grounding-fact-item">
                  <div className="fact-top-row">
                    <span className="fact-metric">{fact.metricOrVariable}</span>
                    <span className="fact-val">{fact.value}</span>
                  </div>
                  <span className="fact-role">{fact.role}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Analytical Insights */}
      {explanation.insights && explanation.insights.length > 0 && (
        <div className="explanation-insights-section">
          <span className="section-label">Analytical Observations:</span>
          <div className="insights-cards-row">
            {explanation.insights.map((insight, idx) => (
              <div key={idx} className={`insight-card severity-${insight.severity}`}>
                <div className="insight-card-header">
                  <span className={`insight-dot dot-${insight.severity}`} />
                  <strong>{insight.title}</strong>
                </div>
                <p className="insight-card-obs">{insight.observation}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actionable Recommendations (Hypothetical Experiments) */}
      {explanation.recommendations && explanation.recommendations.length > 0 && (
        <div className="recommendations-section">
          <div className="recommendations-header">
            <span className="section-label">Suggested Exploratory Experiments (Hypotheses):</span>
            <span className="disclaimer-sub">Never applied automatically &bull; Subject to human review</span>
          </div>
          <div className="recommendations-list">
            {explanation.recommendations.map((rec, idx) => (
              <div key={idx} className="recommendation-item">
                <div className="rec-info-col">
                  <div className="rec-title-row">
                    <span className={`rec-category-badge cat-${rec.category}`}>{rec.category}</span>
                    <strong className="rec-title">{rec.title}</strong>
                  </div>
                  <p className="rec-hypo">{rec.hypothesis}</p>
                  <span className="rec-prompt-preview">
                    Proposed prompt: <em>&ldquo;{rec.suggestedPrompt}&rdquo;</em>
                  </span>
                </div>

                {onExecuteRecommendation && (
                  <button
                    className="btn-test-experiment"
                    onClick={() => onExecuteRecommendation(rec)}
                    title="Load this experiment into the AI Scenario Assistant for review"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                      <polygon points="5 3 19 12 5 21 5 3" />
                    </svg>
                    <span>Test Experiment</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
