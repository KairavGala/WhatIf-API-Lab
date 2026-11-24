import React from 'react';
import type { BusinessSupplyInputs } from '../engine/types.js';
import {
  INPUT_VARIABLES_META,
  BASELINE_BUSINESS_SUPPLY_INPUTS,
} from '../engine/businessSupply.js';
import type { DomainDefinition } from '../engine/domains/types.js';

interface InputControlsProps {
  inputs: Record<string, number> | BusinessSupplyInputs;
  onChangeInput: (key: any, value: number) => void;
  domain?: DomainDefinition;
  onHoverVariable?: (key: any) => void;
  hoveredVariable?: any;
  selectedVariable?: string | null;
  onSelectVariable?: (key: any) => void;
}

export const InputControls: React.FC<InputControlsProps> = ({
  inputs,
  onChangeInput,
  domain,
  onHoverVariable,
  hoveredVariable,
  selectedVariable,
  onSelectVariable,
}) => {
  const inputsMeta = domain ? domain.inputsMeta : (INPUT_VARIABLES_META as any);
  const baselineInputs = domain ? domain.baselineInputs : BASELINE_BUSINESS_SUPPLY_INPUTS;
  const variables = Object.values(inputsMeta) as any[];

  // Group variables by category
  const categories = Array.from(new Set(variables.map((v) => v.category || 'General')));

  const handleSliderChange = (key: string, valStr: string) => {
    const val = parseFloat(valStr);
    if (!Number.isNaN(val) && Number.isFinite(val)) {
      onChangeInput(key, val);
    }
  };

  const handleNumberChange = (key: string, valStr: string) => {
    if (valStr.trim() === '') return;
    const val = parseFloat(valStr);
    if (!Number.isNaN(val) && Number.isFinite(val) && val >= 0) {
      onChangeInput(key, val);
    }
  };

  const handleStep = (key: string, delta: number) => {
    const meta = inputsMeta[key];
    const current = (inputs as Record<string, number>)[key];
    const nextVal = Math.min(meta.max, Math.max(meta.min, current + delta));
    const rounded = Math.round(nextVal * 100) / 100;
    onChangeInput(key, rounded);
  };

  const handlePercentNudge = (key: string, percentDelta: number) => {
    const meta = inputsMeta[key];
    const current = (inputs as Record<string, number>)[key];
    const nextVal = Math.min(meta.max, Math.max(meta.min, current * (1 + percentDelta / 100)));
    const rounded = Math.round(nextVal * 100) / 100;
    onChangeInput(key, rounded);
  };

  const handleResetSingle = (e: React.MouseEvent, key: string) => {
    e.stopPropagation();
    onChangeInput(key, (baselineInputs as Record<string, number>)[key]);
  };

  return (
    <div className="input-panel">
      <div className="input-panel-header">
        <div>
          <div className="panel-title-row">
            <h2 className="panel-title">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="4" y1="21" x2="4" y2="14" />
                <line x1="4" y1="10" x2="4" y2="3" />
                <line x1="12" y1="21" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12" y2="3" />
                <line x1="20" y1="21" x2="20" y2="16" />
                <line x1="20" y1="12" x2="20" y2="3" />
                <line x1="1" y1="14" x2="7" y2="14" />
                <line x1="9" y1="8" x2="15" y2="8" />
                <line x1="17" y1="16" x2="23" y2="16" />
              </svg>
              Simulation Inputs
            </h2>
            <span className="var-count-tag">{variables.length} Variables</span>
          </div>
          <p className="panel-subtitle">
            Adjust inputs below to test hypotheses. Changes propagate topologically down the system graph in real time.
          </p>
        </div>
      </div>

      <div className="variable-list">
        {categories.map((category) => {
          const categoryVars = variables.filter((v) => (v.category || 'General') === category);

          return (
            <div key={category} className="variable-category-group">
              <div className="category-group-header">
                <span className="category-group-title">{category}</span>
                <span className="category-group-count">{categoryVars.length} parameters</span>
              </div>

              {categoryVars.map((meta) => {
                const currentVal = (inputs as Record<string, number>)[meta.id];
                const isModified = currentVal !== meta.baseline;
                const isHovered = hoveredVariable === meta.id;
                const isSelected = selectedVariable === meta.id;

                const deltaFromBase = currentVal - meta.baseline;
                const pctDelta = meta.baseline !== 0
                  ? Math.round(((deltaFromBase / meta.baseline) * 100) * 10) / 10
                  : null;

                return (
                  <div
                    key={meta.id}
                    className={`variable-row ${isModified ? 'is-modified' : ''} ${isHovered ? 'is-hovered' : ''} ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => onSelectVariable?.(isSelected ? null : meta.id)}
                    onMouseEnter={() => onHoverVariable?.(meta.id)}
                    onMouseLeave={() => onHoverVariable?.(null)}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isSelected}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectVariable?.(isSelected ? null : meta.id);
                      }
                    }}
                  >
                    <div className="variable-info">
                      <div className="variable-name-row">
                        <span className="variable-label">{meta.label}</span>
                        <span className="variable-id-code">{meta.id}</span>
                        {isSelected && <span className="selection-badge">Selected in Graph</span>}
                        {isModified && (
                          <span className={`delta-badge-inline ${deltaFromBase > 0 ? 'pos' : 'neg'}`}>
                            {deltaFromBase > 0 ? '+' : ''}{meta.format(deltaFromBase)}
                            {pctDelta !== null && ` (${pctDelta > 0 ? '+' : ''}${pctDelta}%)`}
                          </span>
                        )}
                        {isModified && (
                          <button
                            className="btn-mini-reset"
                            onClick={(e) => handleResetSingle(e, meta.id)}
                            title={`Reset to baseline (${meta.format(meta.baseline)})`}
                            aria-label={`Reset ${meta.label} to baseline`}
                          >
                            ↺ Reset
                          </button>
                        )}
                      </div>
                      <p className="variable-desc">{meta.description}</p>
                      <div className="variable-baseline-hint">
                        Baseline: <strong>{meta.format(meta.baseline)}</strong>
                      </div>
                    </div>

                    <div className="variable-controls" onClick={(e) => e.stopPropagation()}>
                      <div className="slider-wrapper">
                        <input
                          type="range"
                          className="variable-slider"
                          min={meta.min}
                          max={meta.max}
                          step={meta.step}
                          value={currentVal}
                          onChange={(e) => handleSliderChange(meta.id, e.target.value)}
                          aria-label={meta.label}
                        />
                        <div className="slider-bounds">
                          <span>{meta.unitPrefix}{meta.min}{meta.unitSuffix}</span>
                          <span>{meta.unitPrefix}{meta.max}{meta.unitSuffix}</span>
                        </div>
                      </div>

                      <div className="numeric-input-group">
                        <button
                          className="btn-nudge"
                          onClick={() => handlePercentNudge(meta.id, -10)}
                          title="Decrease by 10%"
                          disabled={currentVal <= meta.min}
                        >
                          -10%
                        </button>
                        <button
                          className="btn-stepper"
                          onClick={() => handleStep(meta.id, -meta.step)}
                          title="Step down"
                          disabled={currentVal <= meta.min}
                          aria-label={`Step down ${meta.label}`}
                        >
                          −
                        </button>
                        <div className="input-with-prefix">
                          {meta.unitPrefix && <span className="input-prefix">{meta.unitPrefix}</span>}
                          <input
                            type="number"
                            className="variable-number-input"
                            min={meta.min}
                            max={meta.max}
                            step={meta.step}
                            value={currentVal}
                            onChange={(e) => handleNumberChange(meta.id, e.target.value)}
                            aria-label={`${meta.label} numeric input`}
                          />
                        </div>
                        <button
                          className="btn-stepper"
                          onClick={() => handleStep(meta.id, meta.step)}
                          title="Step up"
                          disabled={currentVal >= meta.max}
                          aria-label={`Step up ${meta.label}`}
                        >
                          +
                        </button>
                        <button
                          className="btn-nudge"
                          onClick={() => handlePercentNudge(meta.id, 10)}
                          title="Increase by 10%"
                          disabled={currentVal >= meta.max}
                        >
                          +10%
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
};
