/**
 * WhatIf Analytics Engine - Deterministic Sensitivity Sweep
 * Evaluates hypothetical sweeps across input ranges without mutating active state.
 */

import type { BusinessSupplyInputs } from '../types.js';
import {
  calculateBusinessSupply,
  INPUT_VARIABLES_META,
  BASELINE_BUSINESS_SUPPLY_INPUTS,
} from '../businessSupply.js';
import type { SensitivityResult, SensitivityPoint } from './types.js';

export function calculateSensitivity(
  activeInputs: BusinessSupplyInputs,
  targetVariable: keyof BusinessSupplyInputs,
  pointCount = 9
): SensitivityResult {
  const meta = INPUT_VARIABLES_META[targetVariable];
  const currentValue = activeInputs[targetVariable];
  const baselineValue = BASELINE_BUSINESS_SUPPLY_INPUTS[targetVariable];

  const min = meta.min;
  const max = meta.max;
  const step = meta.step;

  // 1. Generate clean evenly spaced test values across the operational range
  const rawValues = new Set<number>();
  rawValues.add(currentValue);
  rawValues.add(baselineValue);

  const span = max - min;
  const count = Math.max(5, pointCount);
  for (let i = 0; i < count; i++) {
    const rawVal = min + (i / (count - 1)) * span;
    // Snap to nearest step
    const stepped = Math.round(rawVal / step) * step;
    const bounded = Math.min(max, Math.max(min, Math.round(stepped * 100) / 100));
    rawValues.add(bounded);
  }

  // Sorted ascending array of unique sweep values
  const sweepValues = Array.from(rawValues).sort((a, b) => a - b);

  // 2. Deterministically evaluate each hypothetical scenario
  const points: SensitivityPoint[] = sweepValues.map((val) => {
    const hypotheticalInputs: BusinessSupplyInputs = {
      ...activeInputs,
      [targetVariable]: val,
    };

    const outputs = calculateBusinessSupply(hypotheticalInputs);

    return {
      inputValue: val,
      outputs,
      isCurrent: Math.abs(val - currentValue) < 0.001,
      isBaseline: Math.abs(val - baselineValue) < 0.001,
    };
  });

  // 3. Compute Profit Elasticity at Current Point (% change in profit / % change in input)
  let profitElasticity: number | null = null;
  const currentOutputs = calculateBusinessSupply(activeInputs);
  const currentProfit = currentOutputs.profit;

  if (currentValue > 0 && currentProfit !== 0) {
    const deltaInput = Math.max(step, currentValue * 0.05); // 5% bump or minimum step
    const testVal = Math.min(max, currentValue + deltaInput);

    if (testVal !== currentValue) {
      const testInputs = { ...activeInputs, [targetVariable]: testVal };
      const testOutputs = calculateBusinessSupply(testInputs);
      const testProfit = testOutputs.profit;

      const pctChangeInput = (testVal - currentValue) / currentValue;
      const pctChangeProfit = (testProfit - currentProfit) / Math.abs(currentProfit);

      profitElasticity = Math.round((pctChangeProfit / pctChangeInput) * 100) / 100;
    }
  }

  return {
    targetVariable,
    targetLabel: meta.label,
    min,
    max,
    step,
    currentValue,
    baselineValue,
    points,
    profitElasticity,
  };
}
