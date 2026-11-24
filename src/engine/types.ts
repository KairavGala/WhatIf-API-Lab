/**
 * WhatIf Core Engine - Types & Interfaces
 * Pure types for the WhatIf System Simulation Platform.
 */

export interface BusinessSupplyInputs {
  /** Selling price per unit in USD ($) */
  productPrice: number;
  /** Customer market demand in units */
  customerDemand: number;
  /** Maximum production capacity of the facility in units */
  productionCapacity: number;
  /** Variable manufacturing cost per unit in USD ($) */
  productionCostPerUnit: number;
  /** Finished goods inventory on hand at start of period in units */
  initialInventory: number;
}

export interface BusinessSupplyOutputs {
  /** Units successfully delivered to customers */
  unitsSold: number;
  /** Gross revenue from units sold ($) */
  revenue: number;
  /** Direct cost incurred from production ($) */
  productionCost: number;
  /** Total operating and manufacturing cost ($) */
  totalCost: number;
  /** Net operating profit or loss ($) */
  profit: number;
  /** Inventory remaining in stock at end of period */
  remainingInventory: number;
  /** Total stock available for sale (initial inventory + actual production quantity) */
  totalAvailableInventory: number;
  /** Customer demand that could not be satisfied due to supply limits */
  unmetDemand: number;
  /** Net profit as a percentage of gross revenue (%) */
  profitMarginPercent: number;
  /** Percentage of production capacity utilized (%) */
  capacityUtilizationPercent: number;
  /** Actual manufacturing throughput scheduled and produced this period */
  productionQuantity: number;
  /** Deterministic mathematical proof steps */
  calculationProof: string[];
}

export interface OutputDiff {
  current: number;
  baseline: number;
  delta: number;
  deltaPercent: number | null;
  direction: 'increased' | 'decreased' | 'unchanged';
  isBeneficial: boolean | null;
}

export type OutputsDiffMap = {
  [K in keyof Omit<BusinessSupplyOutputs, 'calculationProof'>]: OutputDiff;
};

export interface InputVariableMeta {
  id: string;
  label: string;
  category: 'Commercial' | 'Operations' | 'Finance' | string;
  description: string;
  unit: string;
  unitPrefix: string;
  unitSuffix: string;
  min: number;
  max: number;
  step: number;
  baseline: number;
  format: (val: number) => string;
}

export interface OutputMetricMeta {
  id: string;
  label: string;
  description: string;
  unit: string;
  unitPrefix: string;
  unitSuffix: string;
  format: (val: number) => string;
  higherIsBetter: boolean;
}

export interface DependencyNode {
  id: string;
  label: string;
  type: 'input' | 'intermediate' | 'output';
  category?: string;
  dependencies: string[];
}

export interface PresetScenario {
  id: string;
  title: string;
  name?: string;
  icon?: string;
  summary: string;
  description?: string;
  category?: string;
  badge?: string;
  inputs: Record<string, number> | BusinessSupplyInputs;
}
