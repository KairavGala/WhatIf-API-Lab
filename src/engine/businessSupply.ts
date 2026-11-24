/**
 * WhatIf Core Simulation Engine - Business & Supply Domain
 *
 * Powered by the M2 Dependency Graph Engine:
 * - Truly interconnected DAG system.
 * - Topological calculation ordering.
 * - Incremental propagation of affected descendants.
 * - Internally consistent inventory & production accounting:
 *   Capacity is distinguished from actual production quantity;
 *   Costs are never calculated for production that did not occur.
 */

import type {
  BusinessSupplyInputs,
  BusinessSupplyOutputs,
  InputVariableMeta,
  OutputMetricMeta,
  OutputsDiffMap,
} from './types.js';
import {
  DependencyGraph,
  type GraphNodeDefinition,
  type GraphPropagationResult,
} from './graph/index.js';

export const BASELINE_BUSINESS_SUPPLY_INPUTS: Readonly<BusinessSupplyInputs> = Object.freeze({
  productPrice: 50,
  customerDemand: 1000,
  productionCapacity: 1000,
  productionCostPerUnit: 20,
  initialInventory: 200,
});

export const INPUT_VARIABLES_META: Record<keyof BusinessSupplyInputs, InputVariableMeta> = {
  productPrice: {
    id: 'productPrice',
    label: 'Product Price',
    category: 'Commercial',
    description: 'Unit selling price charged to customers in the market.',
    unit: 'USD',
    unitPrefix: '$',
    unitSuffix: '',
    min: 1,
    max: 500,
    step: 1,
    baseline: 50,
    format: (v: number) => `$${v.toFixed(2)}`,
  },
  customerDemand: {
    id: 'customerDemand',
    label: 'Customer Demand',
    category: 'Commercial',
    description: 'Total volume of units customers are willing and seeking to buy.',
    unit: 'units',
    unitPrefix: '',
    unitSuffix: ' units',
    min: 0,
    max: 5000,
    step: 25,
    baseline: 1000,
    format: (v: number) => `${Math.round(v).toLocaleString()} units`,
  },
  productionCapacity: {
    id: 'productionCapacity',
    label: 'Production Capacity',
    category: 'Operations',
    description: 'Maximum manufacturing throughput volume for the operating period.',
    unit: 'units',
    unitPrefix: '',
    unitSuffix: ' units',
    min: 0,
    max: 5000,
    step: 25,
    baseline: 1000,
    format: (v: number) => `${Math.round(v).toLocaleString()} units`,
  },
  productionCostPerUnit: {
    id: 'productionCostPerUnit',
    label: 'Production Cost per Unit',
    category: 'Finance',
    description: 'Direct variable manufacturing and materials cost per unit produced.',
    unit: 'USD/unit',
    unitPrefix: '$',
    unitSuffix: '/unit',
    min: 1,
    max: 200,
    step: 0.5,
    baseline: 20,
    format: (v: number) => `$${v.toFixed(2)}/unit`,
  },
  initialInventory: {
    id: 'initialInventory',
    label: 'Initial Inventory',
    category: 'Operations',
    description: 'Existing finished goods stored in warehouse at period start.',
    unit: 'units',
    unitPrefix: '',
    unitSuffix: ' units',
    min: 0,
    max: 2000,
    step: 10,
    baseline: 200,
    format: (v: number) => `${Math.round(v).toLocaleString()} units`,
  },
};

export const OUTPUT_METRICS_META: Record<keyof Omit<BusinessSupplyOutputs, 'calculationProof'>, OutputMetricMeta> = {
  profit: {
    id: 'profit',
    label: 'Net Profit',
    description: 'Operating profit after subtracting total production costs from revenue.',
    unit: 'USD',
    unitPrefix: '$',
    unitSuffix: '',
    format: (v: number) => `${v < 0 ? '-' : ''}$${Math.abs(Math.round(v)).toLocaleString()}`,
    higherIsBetter: true,
  },
  revenue: {
    id: 'revenue',
    label: 'Gross Revenue',
    description: 'Total sales proceeds realized from fulfilled customer orders.',
    unit: 'USD',
    unitPrefix: '$',
    unitSuffix: '',
    format: (v: number) => `$${Math.round(v).toLocaleString()}`,
    higherIsBetter: true,
  },
  totalCost: {
    id: 'totalCost',
    label: 'Total Cost',
    description: 'Aggregate production and operating expenditure for actual units produced.',
    unit: 'USD',
    unitPrefix: '$',
    unitSuffix: '',
    format: (v: number) => `$${Math.round(v).toLocaleString()}`,
    higherIsBetter: false,
  },
  unitsSold: {
    id: 'unitsSold',
    label: 'Units Sold',
    description: 'Actual volume of products sold, bounded by demand and available stock.',
    unit: 'units',
    unitPrefix: '',
    unitSuffix: ' units',
    format: (v: number) => `${Math.round(v).toLocaleString()} units`,
    higherIsBetter: true,
  },
  remainingInventory: {
    id: 'remainingInventory',
    label: 'Remaining Inventory',
    description: 'Unsold stock remaining in warehouse at end of period.',
    unit: 'units',
    unitPrefix: '',
    unitSuffix: ' units',
    format: (v: number) => `${Math.round(v).toLocaleString()} units`,
    higherIsBetter: true,
  },
  productionCost: {
    id: 'productionCost',
    label: 'Production Cost',
    description: 'Direct manufacturing expenditure incurred for actual scheduled production.',
    unit: 'USD',
    unitPrefix: '$',
    unitSuffix: '',
    format: (v: number) => `$${Math.round(v).toLocaleString()}`,
    higherIsBetter: false,
  },
  productionQuantity: {
    id: 'productionQuantity',
    label: 'Production Quantity',
    description: 'Actual throughput manufactured this period to satisfy customer demand up to capacity limits.',
    unit: 'units',
    unitPrefix: '',
    unitSuffix: ' units',
    format: (v: number) => `${Math.round(v).toLocaleString()} units`,
    higherIsBetter: true,
  },
  totalAvailableInventory: {
    id: 'totalAvailableInventory',
    label: 'Total Available Supply',
    description: 'Total stock available for sale (initial inventory + actual production quantity).',
    unit: 'units',
    unitPrefix: '',
    unitSuffix: ' units',
    format: (v: number) => `${Math.round(v).toLocaleString()} units`,
    higherIsBetter: true,
  },
  unmetDemand: {
    id: 'unmetDemand',
    label: 'Unmet Demand',
    description: 'Lost sales opportunities where customer demand exceeded supply.',
    unit: 'units',
    unitPrefix: '',
    unitSuffix: ' units',
    format: (v: number) => `${Math.round(v).toLocaleString()} units`,
    higherIsBetter: false,
  },
  profitMarginPercent: {
    id: 'profitMarginPercent',
    label: 'Profit Margin',
    description: 'Net operating profit expressed as a percentage of gross revenue.',
    unit: '%',
    unitPrefix: '',
    unitSuffix: '%',
    format: (v: number) => `${v.toFixed(1)}%`,
    higherIsBetter: true,
  },
  capacityUtilizationPercent: {
    id: 'capacityUtilizationPercent',
    label: 'Capacity Utilization',
    description: 'Percentage of manufacturing throughput capacity utilized for actual production.',
    unit: '%',
    unitPrefix: '',
    unitSuffix: '%',
    format: (v: number) => `${v.toFixed(1)}%`,
    higherIsBetter: true,
  },
};

/**
 * Complete Graph Definition for Business & Supply Simulation.
 * Explicitly connects inputs, constraints, operations, and financial metrics.
 */
export const BUSINESS_SUPPLY_GRAPH_NODES: GraphNodeDefinition[] = [
  // 1. User-controlled Inputs
  {
    id: 'productPrice',
    label: 'Product Price',
    kind: 'input',
    category: 'Commercial',
    description: 'Unit selling price charged to customers in the market.',
    unit: 'USD',
    unitPrefix: '$',
    defaultValue: 50,
    dependencies: [],
    format: (v) => `$${v.toFixed(2)}`,
  },
  {
    id: 'customerDemand',
    label: 'Customer Demand',
    kind: 'input',
    category: 'Commercial',
    description: 'Total market volume of units customers desire to purchase.',
    unit: 'units',
    defaultValue: 1000,
    dependencies: [],
    format: (v) => `${Math.round(v).toLocaleString()} units`,
  },
  {
    id: 'productionCapacity',
    label: 'Production Capacity',
    kind: 'input',
    category: 'Operations',
    description: 'Maximum manufacturing throughput volume attainable in the operating period.',
    unit: 'units',
    defaultValue: 1000,
    dependencies: [],
    format: (v) => `${Math.round(v).toLocaleString()} units`,
  },
  {
    id: 'productionCostPerUnit',
    label: 'Unit Cost',
    kind: 'input',
    category: 'Finance',
    description: 'Direct variable manufacturing and materials cost per unit produced.',
    unit: 'USD/unit',
    unitPrefix: '$',
    defaultValue: 20,
    dependencies: [],
    format: (v) => `$${v.toFixed(2)}/unit`,
  },
  {
    id: 'initialInventory',
    label: 'Initial Inventory',
    kind: 'input',
    category: 'Operations',
    description: 'Stock of finished goods on hand at the start of the period.',
    unit: 'units',
    defaultValue: 200,
    dependencies: [],
    format: (v) => `${Math.round(v).toLocaleString()} units`,
  },

  // 2. Operations & Manufacturing Constraint Nodes
  {
    id: 'productionQuantity',
    label: 'Production Quantity',
    kind: 'intermediate',
    category: 'Operations',
    description: 'Actual units scheduled and manufactured this period, bounded by net demand and capacity.',
    unit: 'units',
    dependencies: ['customerDemand', 'initialInventory', 'productionCapacity'],
    calculate: (deps) => {
      // Net demand needing new manufacturing
      const netDemand = Math.max(0, deps.customerDemand - deps.initialInventory);
      // Scheduled production cannot exceed maximum throughput capacity
      return Math.min(deps.productionCapacity, netDemand);
    },
    format: (v) => `${Math.round(v).toLocaleString()} units`,
  },
  {
    id: 'totalAvailableInventory',
    label: 'Available Supply',
    kind: 'intermediate',
    category: 'Operations',
    description: 'Total stock available for sale (initial inventory + actual production quantity).',
    unit: 'units',
    dependencies: ['initialInventory', 'productionQuantity'],
    calculate: (deps) => {
      return Math.max(0, deps.initialInventory + deps.productionQuantity);
    },
    format: (v) => `${Math.round(v).toLocaleString()} units`,
  },
  {
    id: 'capacityUtilizationPercent',
    label: 'Capacity Utilization',
    kind: 'intermediate',
    category: 'Operations',
    description: 'Percentage of factory throughput capacity utilized for production.',
    unit: '%',
    dependencies: ['productionQuantity', 'productionCapacity'],
    calculate: (deps) => {
      if (deps.productionCapacity <= 0) return 0;
      return Math.min(100, Math.round(((deps.productionQuantity / deps.productionCapacity) * 100) * 10) / 10);
    },
    format: (v) => `${v.toFixed(1)}%`,
  },

  // 3. Commercial & Sales Fulfillment Nodes
  {
    id: 'unitsSold',
    label: 'Units Sold',
    kind: 'intermediate',
    category: 'Commercial',
    description: 'Actual volume of products sold, bounded by market demand and available inventory.',
    unit: 'units',
    dependencies: ['customerDemand', 'totalAvailableInventory'],
    calculate: (deps) => {
      return Math.min(deps.customerDemand, deps.totalAvailableInventory);
    },
    format: (v) => `${Math.round(v).toLocaleString()} units`,
  },
  {
    id: 'unmetDemand',
    label: 'Unmet Demand',
    kind: 'intermediate',
    category: 'Commercial',
    description: 'Lost sales opportunities where customer demand exceeded available supply.',
    unit: 'units',
    dependencies: ['customerDemand', 'unitsSold'],
    calculate: (deps) => {
      return Math.max(0, deps.customerDemand - deps.unitsSold);
    },
    format: (v) => `${Math.round(v).toLocaleString()} units`,
  },
  {
    id: 'remainingInventory',
    label: 'Ending Inventory',
    kind: 'output',
    category: 'Operations',
    description: 'Unsold inventory remaining in warehouse at end of period.',
    unit: 'units',
    dependencies: ['totalAvailableInventory', 'unitsSold'],
    calculate: (deps) => {
      return Math.max(0, deps.totalAvailableInventory - deps.unitsSold);
    },
    format: (v) => `${Math.round(v).toLocaleString()} units`,
  },

  // 4. Financial & Profitability Outputs
  {
    id: 'revenue',
    label: 'Gross Revenue',
    kind: 'output',
    category: 'Finance',
    description: 'Total sales proceeds realized from fulfilled customer orders.',
    unit: 'USD',
    dependencies: ['unitsSold', 'productPrice'],
    calculate: (deps) => {
      return Math.round(deps.unitsSold * deps.productPrice * 100) / 100;
    },
    format: (v) => `$${Math.round(v).toLocaleString()}`,
  },
  {
    id: 'productionCost',
    label: 'Production Cost',
    kind: 'intermediate',
    category: 'Finance',
    description: 'Direct manufacturing costs incurred for actual scheduled production quantity.',
    unit: 'USD',
    dependencies: ['productionQuantity', 'productionCostPerUnit'],
    calculate: (deps) => {
      return Math.round(deps.productionQuantity * deps.productionCostPerUnit * 100) / 100;
    },
    format: (v) => `$${Math.round(v).toLocaleString()}`,
  },
  {
    id: 'totalCost',
    label: 'Total Cost',
    kind: 'output',
    category: 'Finance',
    description: 'Aggregate production and operating expenditure for the period.',
    unit: 'USD',
    dependencies: ['productionCost'],
    calculate: (deps) => {
      return deps.productionCost;
    },
    format: (v) => `$${Math.round(v).toLocaleString()}`,
  },
  {
    id: 'profit',
    label: 'Net Operating Profit',
    kind: 'output',
    category: 'Finance',
    description: 'Operating profit after subtracting total production costs from revenue.',
    unit: 'USD',
    dependencies: ['revenue', 'totalCost'],
    calculate: (deps) => {
      return Math.round((deps.revenue - deps.totalCost) * 100) / 100;
    },
    format: (v) => `${v < 0 ? '-' : ''}$${Math.abs(Math.round(v)).toLocaleString()}`,
  },
  {
    id: 'profitMarginPercent',
    label: 'Profit Margin',
    kind: 'output',
    category: 'Finance',
    description: 'Net operating profit expressed as a percentage of gross revenue.',
    unit: '%',
    dependencies: ['profit', 'revenue'],
    calculate: (deps) => {
      if (deps.revenue <= 0) return 0;
      return Math.round(((deps.profit / deps.revenue) * 100) * 10) / 10;
    },
    format: (v) => `${v.toFixed(1)}%`,
  },
];

/**
 * Singleton DependencyGraph instance powering the Business & Supply simulation.
 */
export const businessSupplyGraph = new DependencyGraph(BUSINESS_SUPPLY_GRAPH_NODES);

/**
 * Validates inputs against mathematical and operational constraints.
 * Throws a clean descriptive error if validation fails.
 */
export function validateBusinessSupplyInputs(inputs: Partial<BusinessSupplyInputs>): BusinessSupplyInputs {
  const fields: Array<keyof BusinessSupplyInputs> = [
    'productPrice',
    'customerDemand',
    'productionCapacity',
    'productionCostPerUnit',
    'initialInventory',
  ];

  for (const field of fields) {
    const val = inputs[field];
    if (val === undefined || val === null) {
      throw new Error(`Missing required input variable: ${field}`);
    }
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      throw new Error(`Input variable '${field}' must be a finite number. Received: ${String(val)}`);
    }
    if (val < 0) {
      throw new Error(`Input variable '${field}' must be non-negative. Received: ${val}`);
    }
  }

  return inputs as BusinessSupplyInputs;
}

/**
 * Maps raw graph values record into typed BusinessSupplyOutputs.
 */
function mapGraphValuesToOutputs(
  values: Record<string, number>
): BusinessSupplyOutputs {
  const calculationProof: string[] = [
    `Production Quantity = min(Capacity ${values.productionCapacity}, max(0, Demand ${values.customerDemand} − Initial Stock ${values.initialInventory})) = ${values.productionQuantity} units`,
    `Total Available Supply = Initial Inventory (${values.initialInventory}) + Production (${values.productionQuantity}) = ${values.totalAvailableInventory} units`,
    `Units Sold = min(Demand ${values.customerDemand}, Available Supply ${values.totalAvailableInventory}) = ${values.unitsSold} units`,
    `Gross Revenue = ${values.unitsSold} units × $${values.productPrice.toFixed(2)} = $${values.revenue.toLocaleString()}`,
    `Production Cost = ${values.productionQuantity} produced units × $${values.productionCostPerUnit.toFixed(2)} = $${values.productionCost.toLocaleString()}`,
    `Net Profit = Revenue ($${values.revenue.toLocaleString()}) − Total Cost ($${values.totalCost.toLocaleString()}) = $${values.profit.toLocaleString()}`,
    `Ending Inventory = Available (${values.totalAvailableInventory}) − Sold (${values.unitsSold}) = ${values.remainingInventory} units`,
  ];

  return {
    unitsSold: values.unitsSold,
    revenue: values.revenue,
    productionCost: values.productionCost,
    totalCost: values.totalCost,
    profit: values.profit,
    remainingInventory: values.remainingInventory,
    totalAvailableInventory: values.totalAvailableInventory,
    unmetDemand: values.unmetDemand,
    profitMarginPercent: values.profitMarginPercent,
    capacityUtilizationPercent: values.capacityUtilizationPercent,
    productionQuantity: values.productionQuantity,
    calculationProof,
  };
}

/**
 * Full deterministic calculation for the Business & Supply Simulation via the Dependency Graph.
 */
export function calculateBusinessSupply(rawInputs: BusinessSupplyInputs): BusinessSupplyOutputs {
  const inputs = validateBusinessSupplyInputs(rawInputs);
  const inputsRecord = inputs as unknown as Record<string, number>;
  const result = businessSupplyGraph.evaluate(inputsRecord);
  return mapGraphValuesToOutputs(result.values);
}

/**
 * Incremental propagation helper:
 * Recalculates only the affected descendants when specific inputs change.
 */
export function propagateBusinessSupply(
  changedKeys: (keyof BusinessSupplyInputs)[],
  currentOutputs: BusinessSupplyOutputs,
  newInputs: BusinessSupplyInputs
): {
  outputs: BusinessSupplyOutputs;
  propagation: GraphPropagationResult;
} {
  const inputs = validateBusinessSupplyInputs(newInputs);

  // Construct current graph values map from inputs and outputs
  const currentValues: Record<string, number> = {
    productPrice: inputs.productPrice,
    customerDemand: inputs.customerDemand,
    productionCapacity: inputs.productionCapacity,
    productionCostPerUnit: inputs.productionCostPerUnit,
    initialInventory: inputs.initialInventory,
    productionQuantity: currentOutputs.productionQuantity,
    totalAvailableInventory: currentOutputs.totalAvailableInventory,
    unitsSold: currentOutputs.unitsSold,
    unmetDemand: currentOutputs.unmetDemand,
    remainingInventory: currentOutputs.remainingInventory,
    capacityUtilizationPercent: currentOutputs.capacityUtilizationPercent,
    revenue: currentOutputs.revenue,
    productionCost: currentOutputs.productionCost,
    totalCost: currentOutputs.totalCost,
    profit: currentOutputs.profit,
    profitMarginPercent: currentOutputs.profitMarginPercent,
  };

  const inputsRecord = inputs as unknown as Record<string, number>;
  const propagation = businessSupplyGraph.propagate(
    changedKeys,
    currentValues,
    inputsRecord
  );

  return {
    outputs: mapGraphValuesToOutputs(propagation.values),
    propagation,
  };
}

/**
 * Computes comparative deltas and percentage changes against a baseline.
 */
export function computeOutputsDiff(
  current: BusinessSupplyOutputs,
  baseline: BusinessSupplyOutputs
): OutputsDiffMap {
  const metricKeys = Object.keys(OUTPUT_METRICS_META) as Array<keyof typeof OUTPUT_METRICS_META>;
  const result: Partial<OutputsDiffMap> = {};

  for (const key of metricKeys) {
    const curVal = current[key];
    const baseVal = baseline[key];
    const delta = Math.round((curVal - baseVal) * 100) / 100;

    let deltaPercent: number | null = null;
    if (baseVal !== 0) {
      deltaPercent = Math.round(((delta / Math.abs(baseVal)) * 100) * 10) / 10;
    }

    const direction: 'increased' | 'decreased' | 'unchanged' =
      delta > 0.001 ? 'increased' : delta < -0.001 ? 'decreased' : 'unchanged';

    const higherIsBetter = OUTPUT_METRICS_META[key].higherIsBetter;
    let isBeneficial: boolean | null = null;
    if (direction === 'increased') {
      isBeneficial = higherIsBetter;
    } else if (direction === 'decreased') {
      isBeneficial = !higherIsBetter;
    }

    result[key] = {
      current: curVal,
      baseline: baseVal,
      delta,
      deltaPercent,
      direction,
      isBeneficial,
    };
  }

  return result as OutputsDiffMap;
}
