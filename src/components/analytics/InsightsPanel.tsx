import React from 'react';
import type { AnalyticalInsight } from '../../engine/analytics/types.js';

interface InsightsPanelProps {
  insights: AnalyticalInsight[];
  onSelectNode?: (nodeId: string | null) => void;
}

export const InsightsPanel: React.FC<InsightsPanelProps> = ({
  insights,
  onSelectNode,
}) => {
  const getSeverityBadgeClass = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'severity-critical';
      case 'warning':
        return 'severity-warning';
      case 'positive':
        return 'severity-positive';
      default:
        return 'severity-info';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical':
        return '⛔';
      case 'warning':
        return '⚠️';
      case 'positive':
        return '✅';
      default:
        return 'ℹ️';
    }
  };

  return (
    <div className="insights-panel">
      <div className="insights-header">
        <div>
          <h3 className="panel-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
            </svg>
            Analytical Observations &amp; Rule-Based Insights
          </h3>
          <p className="panel-subtitle">
            Deterministic diagnostic observations derived from verified mathematical engine outputs.
          </p>
        </div>
        <span className="insights-count-pill">{insights.length} Detected</span>
      </div>

      <div className="insights-grid">
        {insights.map((insight) => (
          <div
            key={insight.id}
            className={`insight-card card-${insight.severity}`}
          >
            <div className="insight-card-top">
              <span className="insight-icon">{getSeverityIcon(insight.severity)}</span>
              <span className={`insight-severity-badge ${getSeverityBadgeClass(insight.severity)}`}>
                {insight.severity.toUpperCase()}
              </span>
              <h4 className="insight-title">{insight.title}</h4>
            </div>

            <p className="insight-body">{insight.description}</p>

            {insight.metricRefs && insight.metricRefs.length > 0 && (
              <div className="insight-metric-refs">
                <span className="refs-label">Related Variables:</span>
                {insight.metricRefs.map((refId) => (
                  <button
                    key={refId}
                    className="insight-ref-btn"
                    onClick={() => onSelectNode?.(refId)}
                    title={`Inspect ${refId} in Dependency Graph`}
                  >
                    {refId} &rarr;
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
