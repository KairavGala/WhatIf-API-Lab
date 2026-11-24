import React from 'react';
import type { PresetScenario, BusinessSupplyInputs } from '../engine/types.js';
import { PRESET_SCENARIOS } from '../engine/scenarios.js';
import type { DomainDefinition } from '../engine/domains/types.js';

interface PresetBarProps {
  currentInputs: Record<string, number> | BusinessSupplyInputs;
  onSelectScenario: (scenario: PresetScenario) => void;
  domain?: DomainDefinition;
  presets?: PresetScenario[];
}

export const PresetBar: React.FC<PresetBarProps> = ({
  currentInputs,
  onSelectScenario,
  domain,
  presets: customPresets,
}) => {
  const activePresets = domain ? domain.presets : (customPresets || PRESET_SCENARIOS);

  // Determine if current inputs match any preset
  const isScenarioActive = (scenario: PresetScenario): boolean => {
    const keys = Object.keys(scenario.inputs);
    return keys.every((k) => (currentInputs as Record<string, number>)[k] === (scenario.inputs as Record<string, number>)[k]);
  };

  return (
    <div className="preset-bar">
      <div className="preset-bar-header">
        <span className="preset-bar-label">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
          </svg>
          Quick Scenario Presets:
        </span>
      </div>
      <div className="preset-pill-list">
        {activePresets.map((scenario) => {
          const active = isScenarioActive(scenario);
          const title = scenario.name || scenario.title;
          const summary = scenario.description || scenario.summary;

          return (
            <button
              key={scenario.id}
              className={`preset-pill ${active ? 'active' : ''}`}
              onClick={() => onSelectScenario(scenario)}
              title={summary}
            >
              {scenario.icon && <span className="preset-icon">{scenario.icon}</span>}
              <span className="preset-title">{title}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
