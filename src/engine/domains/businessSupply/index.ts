/**
 * WhatIf Domain 1: Business & Supply Chain
 * Wraps existing verified M1-M7 engine into the unified DomainDefinition interface.
 */

import type { DomainDefinition } from '../types.js';
import {
  BASELINE_BUSINESS_SUPPLY_INPUTS,
  INPUT_VARIABLES_META,
  OUTPUT_METRICS_META,
  BUSINESS_SUPPLY_GRAPH_NODES,
  businessSupplyGraph,
  calculateBusinessSupply,
  validateBusinessSupplyInputs,
  computeOutputsDiff,
} from '../../businessSupply.js';
import { PRESET_SCENARIOS } from '../../scenarios.js';
import { generateAnalyticalInsights } from '../../analytics/insights.js';
import {
  runTimeSimulation,
  TIME_SIMULATION_PRESETS,
} from '../../timeline/index.js';
import type { BusinessSupplyInputs, BusinessSupplyOutputs } from '../../types.js';

export const businessSupplyDomain: DomainDefinition = {
  id: 'business_supply',
  name: 'Business & Supply Chain',
  shortName: 'Supply Chain',
  tagline: 'Price, demand elasticity, production throughput & inventory fulfillment',
  description: 'Simulate the interplay between product pricing, customer market demand, manufacturing throughput capacity, variable costs, and inventory carryover.',
  category: 'Operations',
  icon: 'package',
  accentColor: '#38bdf8',
  inputsMeta: INPUT_VARIABLES_META as any,
  outputsMeta: OUTPUT_METRICS_META as any,
  baselineInputs: { ...BASELINE_BUSINESS_SUPPLY_INPUTS },
  presets: PRESET_SCENARIOS,
  graph: businessSupplyGraph,
  graphNodes: BUSINESS_SUPPLY_GRAPH_NODES,
  heroMetricId: 'profit',
  secondaryMetricIds: ['revenue', 'profitMarginPercent', 'capacityUtilizationPercent'],
  calculate: (inputs) => calculateBusinessSupply(inputs as unknown as BusinessSupplyInputs),
  validateInputs: (inputs) => validateBusinessSupplyInputs(inputs as unknown as Partial<BusinessSupplyInputs>) as any,
  computeDiff: (curr, base) => computeOutputsDiff(curr as BusinessSupplyOutputs, base as BusinessSupplyOutputs) as any,
  generateInsights: (inp, out, baseInp, baseOut) =>
    generateAnalyticalInsights(
      inp as unknown as BusinessSupplyInputs,
      out as unknown as BusinessSupplyOutputs,
      baseInp as unknown as BusinessSupplyInputs,
      baseOut as unknown as BusinessSupplyOutputs
    ),
  timeSimulation: {
    defaultTimeStep: 'month',
    supportedTimeSteps: ['day', 'week', 'month'],
    defaultDuration: 12,
    presets: TIME_SIMULATION_PRESETS,
    runSimulation: (config) => runTimeSimulation(config),
  },
};
