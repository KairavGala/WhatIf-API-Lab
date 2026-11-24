import React, { useMemo } from 'react';
import type { SavedScenario } from '../../engine/scenarios/types.js';
import { compareScenarios } from '../../engine/scenarios/comparison.js';
import { ComparisonGroupedChart } from './ComparisonGroupedChart.js';
import { ComparisonTable } from './ComparisonTable.js';
import { ComparisonTakeaways } from './ComparisonTakeaways.js';

interface ComparisonViewProps {
  allScenarios: SavedScenario[];
  selectedScenarioIds: string[];
  onToggleScenarioId: (id: string) => void;
  onLoadScenario: (scenario: SavedScenario) => void;
  onSwitchToHub: () => void;
}

export const ComparisonView: React.FC<ComparisonViewProps> = ({
  allScenarios,
  selectedScenarioIds,
  onToggleScenarioId,
  onLoadScenario,
  onSwitchToHub,
}) => {
  // Resolve selected scenarios
  const selectedScenarios = useMemo(() => {
    return allScenarios.filter((s) => selectedScenarioIds.includes(s.id));
  }, [allScenarios, selectedScenarioIds]);

  // Compute multi-scenario comparison
  const comparisonResult = useMemo(() => {
    if (selectedScenarios.length < 2) return null;
    try {
      return compareScenarios(selectedScenarios);
    } catch {
      return null;
    }
  }, [selectedScenarios]);

  return (
    <div className="comparison-view-container">
      {/* Header & Scenario Selection Bar */}
      <div className="comparison-view-header">
        <div className="comparison-header-left">
          <div className="title-row">
            <button className="btn-back-hub" onClick={onSwitchToHub} title="Back to Scenarios Hub">
              &larr; Scenarios Hub
            </button>
            <h2 className="comparison-view-title">
              Side-by-Side Simulation Comparison
            </h2>
          </div>
          <p className="comparison-view-subtitle">
            Evaluating {selectedScenarios.length} scenarios. Select between 2 and 4 scenarios to analyze comparative outcomes.
          </p>
        </div>

        {/* Quick Scenario Picker Pills */}
        <div className="scenario-selector-pills">
          <span className="selector-label">Comparing:</span>
          {allScenarios.map((s) => {
            const isSelected = selectedScenarioIds.includes(s.id);
            const isMax = selectedScenarioIds.length >= 4 && !isSelected;

            return (
              <button
                key={s.id}
                className={`scenario-select-chip ${isSelected ? 'active' : ''}`}
                style={isSelected ? { borderColor: s.color, background: `${s.color}22` } : {}}
                onClick={() => onToggleScenarioId(s.id)}
                disabled={isMax}
                title={isMax ? 'Maximum of 4 scenarios can be compared' : `Toggle ${s.name}`}
              >
                <span className="chip-dot" style={{ background: s.color }} />
                <span>{s.name}</span>
                <span className="chip-check">{isSelected ? '✓' : '+'}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Warning State if fewer than 2 selected */}
      {selectedScenarios.length < 2 ? (
        <div className="comparison-empty-state">
          <h3>Please select at least 2 scenarios to compare</h3>
          <p>Use the chips above or the Scenarios Hub to pick 2 to 4 scenarios for side-by-side analysis.</p>
          <button className="btn-primary" onClick={onSwitchToHub}>
            Go to Scenarios Hub &rarr;
          </button>
        </div>
      ) : comparisonResult ? (
        <div className="comparison-content-grid">
          {/* 1. Comparison Insights Banner */}
          <ComparisonTakeaways
            takeaways={comparisonResult.takeaways}
            targets={comparisonResult.targets}
          />

          {/* 2. Grouped Visual Comparison Chart */}
          <ComparisonGroupedChart targets={comparisonResult.targets} />

          {/* 3. Detailed Matrix Table */}
          <ComparisonTable
            comparison={comparisonResult}
            onLoadScenario={onLoadScenario}
          />
        </div>
      ) : (
        <div className="comparison-empty-state">
          <h3>Failed to evaluate comparison</h3>
          <p>Ensure valid numeric scenario inputs are selected.</p>
        </div>
      )}
    </div>
  );
};
