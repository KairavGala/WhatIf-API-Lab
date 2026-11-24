import React from 'react';
import type { ScenarioComparisonTarget } from '../../engine/scenarios/types.js';

interface ComparisonTakeawaysProps {
  takeaways: string[];
  targets: ScenarioComparisonTarget[];
}

export const ComparisonTakeaways: React.FC<ComparisonTakeawaysProps> = ({
  takeaways,
  targets,
}) => {
  return (
    <div className="takeaways-card">
      <div className="takeaways-header">
        <h4 className="takeaways-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
          </svg>
          Deterministic Comparison Insights
        </h4>
        <span className="takeaways-meta">{takeaways.length} Key Takeaways</span>
      </div>

      <div className="takeaways-list">
        {takeaways.map((takeaway, idx) => (
          <div key={idx} className="takeaway-item">
            <span className="takeaway-bullet">{idx + 1}</span>
            <p className="takeaway-text">{takeaway}</p>
          </div>
        ))}
      </div>

      <div className="takeaways-footer">
        <span>Scenarios evaluated: <strong>{targets.map((t) => t.scenario.name).join(' vs ')}</strong></span>
        <span>Engine: <strong>Pure Deterministic Topological Simulation</strong></span>
      </div>
    </div>
  );
};
