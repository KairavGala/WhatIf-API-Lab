/**
 * WhatIf Analytics Engine - Impact Attribution
 * Analyzes input displacements, affected outputs, and largest contributing drivers.
 */

import type { BusinessSupplyInputs, BusinessSupplyOutputs } from '../types.js';
import {
  INPUT_VARIABLES_META,
  OUTPUT_METRICS_META,
} from '../businessSupply.js';
import type { ImpactAnalysisReport, ImpactItem } from './types.js';

export function generateImpactAnalysis(
  currentInputs: BusinessSupplyInputs,
  baselineInputs: BusinessSupplyInputs,
  currentOutputs: BusinessSupplyOutputs,
  baselineOutputs: BusinessSupplyOutputs
): ImpactAnalysisReport {
  const inputKeys = Object.keys(INPUT_VARIABLES_META) as (keyof BusinessSupplyInputs)[];
  const outputKeys = Object.keys(OUTPUT_METRICS_META) as (keyof typeof OUTPUT_METRICS_META)[];

  const changedInputs: ImpactItem[] = [];
  const unaffectedInputs: ImpactItem[] = [];

  for (const key of inputKeys) {
    const meta = INPUT_VARIABLES_META[key];
    const cur = currentInputs[key];
    const base = baselineInputs[key];
    const delta = Math.round((cur - base) * 100) / 100;
    const deltaPercent = base !== 0 ? Math.round(((delta / Math.abs(base)) * 100) * 10) / 10 : null;
    const direction = delta > 0.001 ? 'increased' : delta < -0.001 ? 'decreased' : 'unchanged';

    const item: ImpactItem = {
      id: key,
      label: meta.label,
      kind: 'input',
      category: meta.category,
      baselineValue: base,
      currentValue: cur,
      delta,
      deltaPercent,
      direction,
      isBeneficial: null,
      format: meta.format,
    };

    if (direction === 'unchanged') {
      unaffectedInputs.push(item);
    } else {
      changedInputs.push(item);
    }
  }

  const affectedOutputs: ImpactItem[] = [];
  const unaffectedOutputs: ImpactItem[] = [];

  for (const key of outputKeys) {
    const meta = OUTPUT_METRICS_META[key];
    const cur = currentOutputs[key];
    const base = baselineOutputs[key];
    const delta = Math.round((cur - base) * 100) / 100;
    const deltaPercent = base !== 0 ? Math.round(((delta / Math.abs(base)) * 100) * 10) / 10 : null;
    const direction = delta > 0.001 ? 'increased' : delta < -0.001 ? 'decreased' : 'unchanged';

    let isBeneficial: boolean | null = null;
    if (direction === 'increased') {
      isBeneficial = meta.higherIsBetter;
    } else if (direction === 'decreased') {
      isBeneficial = !meta.higherIsBetter;
    }

    const item: ImpactItem = {
      id: key,
      label: meta.label,
      kind: 'output',
      category: 'Output',
      baselineValue: base,
      currentValue: cur,
      delta,
      deltaPercent,
      direction,
      isBeneficial,
      format: meta.format,
    };

    if (direction === 'unchanged') {
      unaffectedOutputs.push(item);
    } else {
      affectedOutputs.push(item);
    }
  }

  // Sort drivers by magnitude of percentage or absolute delta
  const positiveDrivers = affectedOutputs
    .filter((o) => o.isBeneficial === true)
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));

  const negativeDrivers = affectedOutputs
    .filter((o) => o.isBeneficial === false)
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));

  const netProfitDelta = Math.round((currentOutputs.profit - baselineOutputs.profit) * 100) / 100;
  const netProfitDeltaPercent =
    baselineOutputs.profit !== 0
      ? Math.round(((netProfitDelta / Math.abs(baselineOutputs.profit)) * 100) * 10) / 10
      : null;

  return {
    changedInputs,
    unaffectedInputs,
    affectedOutputs,
    unaffectedOutputs,
    largestPositiveDrivers: positiveDrivers,
    largestNegativeDrivers: negativeDrivers,
    netProfitDelta,
    netProfitDeltaPercent,
  };
}
