/**
 * WhatIf Scenario Management & Comparison - Types
 * Strict contracts for scenario snapshots, persistence, JSON envelopes, and multi-scenario comparison.
 */

import type { BusinessSupplyInputs, BusinessSupplyOutputs } from '../types.js';
import type { DomainId } from '../domains/types.js';

export interface SavedScenario {
  /** Unique scenario identifier */
  id: string;
  /** User-defined display name */
  name: string;
  /** Detailed description or operational rationale */
  description: string;
  /** Categorization tag (e.g. Strategy, Stress Test, Exploration) */
  category: string;
  /** Domain identifier (defaults to 'business_supply') */
  domainId?: DomainId;
  /** Whether this scenario represents the immutable system baseline */
  isBaseline: boolean;
  /** Favorite marker for quick access */
  isFavorite: boolean;
  /** ISO timestamp of creation */
  createdAt: string;
  /** ISO timestamp of last update */
  updatedAt: string;
  /** Distinct snapshot of simulation inputs */
  inputs: Record<string, number> | BusinessSupplyInputs;
  /** Dedicated accent color for charts and badges */
  color: string;
}

export interface ScenarioExportEnvelope {
  /** Schema envelope version */
  version: 1;
  /** Export timestamp */
  exportedAt: string;
  /** Application namespace */
  app: 'WhatIf';
  /** System domain identifier */
  domainId?: DomainId;
  /** System domain display name */
  domain: string;
  /** Array of exported scenario snapshots */
  scenarios: SavedScenario[];
}

export interface ScenarioComparisonTarget {
  scenario: SavedScenario;
  outputs: Record<string, any> | BusinessSupplyOutputs;
}

export interface ComparisonMetricRow {
  id: string;
  label: string;
  category: 'Input' | 'Financial' | 'Operational';
  unit: string;
  higherIsBetter: boolean | null;
  format: (val: number) => string;
  /** Scenario ID -> Numeric value */
  values: Record<string, number>;
  min: number;
  max: number;
  /** ID of the scenario with the most favorable outcome */
  bestScenarioId: string | null;
  /** ID of the scenario with the least favorable outcome */
  worstScenarioId: string | null;
  /** Absolute spread between max and min */
  spread: number;
  /** Percentage spread relative to baseline/minimum */
  spreadPercent: number | null;
}

export interface MultiScenarioComparisonResult {
  /** 2 to 4 evaluated scenario comparison targets */
  targets: ScenarioComparisonTarget[];
  /** Detailed row-by-row input comparison */
  inputRows: ComparisonMetricRow[];
  /** Detailed row-by-row output comparison */
  outputRows: ComparisonMetricRow[];
  /** Deterministic comparative insights and takeaways */
  takeaways: string[];
}
