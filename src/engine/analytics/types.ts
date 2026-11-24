/**
 * WhatIf Analytics Engine - Types
 * Contracts for deterministic sensitivity analysis, impact attribution, and rule-based insights.
 */

import type { BusinessSupplyInputs, BusinessSupplyOutputs } from '../types.js';

export interface SensitivityPoint {
  /** The hypothetical value of the swept input variable */
  inputValue: number;
  /** Full outputs computed deterministically at this hypothetical value */
  outputs: BusinessSupplyOutputs;
  /** Whether this point matches the active simulation input value */
  isCurrent: boolean;
  /** Whether this point matches the baseline input value */
  isBaseline: boolean;
}

export interface SensitivityResult {
  /** The input variable being varied */
  targetVariable: keyof BusinessSupplyInputs;
  /** Variable display label */
  targetLabel: string;
  /** Minimum swept value */
  min: number;
  /** Maximum swept value */
  max: number;
  /** Step increment */
  step: number;
  /** Current active simulation input value */
  currentValue: number;
  /** Baseline value */
  baselineValue: number;
  /** Evaluated sensitivity data points */
  points: SensitivityPoint[];
  /** Elasticity summary: % change in profit for +10% change in input */
  profitElasticity: number | null;
}

export interface ImpactItem {
  id: string;
  label: string;
  kind: 'input' | 'output';
  category: string;
  baselineValue: number;
  currentValue: number;
  delta: number;
  deltaPercent: number | null;
  direction: 'increased' | 'decreased' | 'unchanged';
  isBeneficial: boolean | null;
  format: (v: number) => string;
}

export interface ImpactAnalysisReport {
  /** User inputs that differ from baseline */
  changedInputs: ImpactItem[];
  /** User inputs that match baseline */
  unaffectedInputs: ImpactItem[];
  /** Output metrics that shifted from baseline */
  affectedOutputs: ImpactItem[];
  /** Output metrics that remained identical to baseline */
  unaffectedOutputs: ImpactItem[];
  /** Top positive financial drivers */
  largestPositiveDrivers: ImpactItem[];
  /** Top negative financial drivers */
  largestNegativeDrivers: ImpactItem[];
  /** Net profit delta */
  netProfitDelta: number;
  /** Net profit percentage delta */
  netProfitDeltaPercent: number | null;
}

export type InsightSeverity = 'positive' | 'warning' | 'critical' | 'info';

export interface AnalyticalInsight {
  id: string;
  type: 'bottleneck' | 'margin' | 'efficiency' | 'inventory' | 'loss' | 'equilibrium' | 'achievement';
  title: string;
  description: string;
  severity: InsightSeverity;
  metricRefs?: string[];
  impactedMetrics?: string[];
  recommendation?: string;
  category?: string;
}
