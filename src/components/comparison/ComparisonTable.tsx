import React from 'react';
import type { MultiScenarioComparisonResult, SavedScenario } from '../../engine/scenarios/types.js';

interface ComparisonTableProps {
  comparison: MultiScenarioComparisonResult;
  onLoadScenario: (scenario: SavedScenario) => void;
}

export const ComparisonTable: React.FC<ComparisonTableProps> = ({
  comparison,
  onLoadScenario,
}) => {
  const { targets, inputRows, outputRows } = comparison;

  return (
    <div className="comparison-table-card">
      <div className="comparison-table-header">
        <h3 className="panel-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <line x1="3" y1="9" x2="21" y2="9" />
            <line x1="9" y1="21" x2="9" y2="9" />
          </svg>
          Side-by-Side Comparison Matrix
        </h3>
        <span className="comparison-count-tag">{targets.length} Scenarios Evaluated</span>
      </div>

      <div className="table-wrapper">
        <table className="comparison-matrix-table">
          <thead>
            {/* Top Scenario Headers */}
            <tr className="header-scenarios-row">
              <th className="th-metric-header">Simulation Metric</th>
              {targets.map((t) => (
                <th key={t.scenario.id} className="th-scenario">
                  <div className="scenario-col-header">
                    <div className="scenario-title-row">
                      <span className="scenario-color-bar" style={{ background: t.scenario.color }} />
                      <span className="scenario-name-text">{t.scenario.name}</span>
                      {t.scenario.isBaseline && <span className="baseline-tag">Baseline</span>}
                    </div>
                    <span className="scenario-cat-label">{t.scenario.category}</span>
                    <button
                      className="btn-load-scenario"
                      onClick={() => onLoadScenario(t.scenario)}
                      title="Load these inputs into the active workspace"
                    >
                      Load into Active &rarr;
                    </button>
                  </div>
                </th>
              ))}
              <th className="th-spread">Delta Spread</th>
            </tr>
          </thead>

          <tbody>
            {/* Section 1: Inputs */}
            <tr className="section-separator-row">
              <td colSpan={targets.length + 2}>
                <span className="section-tag">System Input Variables (Initial Settings)</span>
              </td>
            </tr>

            {inputRows.map((row) => (
              <tr key={row.id} className="row-metric">
                <td className="cell-metric-name">{row.label}</td>
                {targets.map((t) => {
                  const val = row.values[t.scenario.id];
                  return (
                    <td key={t.scenario.id} className="cell-value">
                      <span className="val-text">{row.format(val)}</span>
                    </td>
                  );
                })}
                <td className="cell-spread">
                  {row.spread > 0 ? (
                    <span className="spread-chip">
                      &plusmn;{row.format(row.spread)}
                    </span>
                  ) : (
                    <span className="spread-none">Identical</span>
                  )}
                </td>
              </tr>
            ))}

            {/* Section 2: Calculated Outputs */}
            <tr className="section-separator-row">
              <td colSpan={targets.length + 2}>
                <span className="section-tag">Deterministic Engine Outputs (Results)</span>
              </td>
            </tr>

            {outputRows.map((row) => (
              <tr key={row.id} className={`row-metric ${row.id === 'profit' ? 'row-profit-hero' : ''}`}>
                <td className="cell-metric-name font-bold">
                  {row.label}
                  {row.id === 'profit' && <span className="hero-kpi-tag">Key KPI</span>}
                </td>

                {targets.map((t) => {
                  const val = row.values[t.scenario.id];
                  const isBest = row.bestScenarioId === t.scenario.id && row.spread > 0;
                  const isWorst = row.worstScenarioId === t.scenario.id && row.spread > 0;

                  return (
                    <td key={t.scenario.id} className={`cell-value ${isBest ? 'cell-best' : isWorst ? 'cell-worst' : ''}`}>
                      <div className="value-cell-inner">
                        <span className={`val-text ${row.id === 'profit' ? (val >= 0 ? 'text-success' : 'text-danger') : ''}`}>
                          {row.format(val)}
                        </span>
                        {isBest && <span className="rank-tag tag-best">Best</span>}
                        {isWorst && <span className="rank-tag tag-worst">Worst</span>}
                      </div>
                    </td>
                  );
                })}

                <td className="cell-spread">
                  {row.spread > 0 ? (
                    <span className="spread-chip chip-diff">
                      &Delta; {row.format(row.spread)}
                      {row.spreadPercent !== null && ` (${row.spreadPercent}%)`}
                    </span>
                  ) : (
                    <span className="spread-none">0%</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
