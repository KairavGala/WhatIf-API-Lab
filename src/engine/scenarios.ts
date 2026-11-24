/**
 * Preset Scenarios for WhatIf Business & Supply Simulation
 * Instant exploration of interconnected system dynamics.
 */

import type { PresetScenario } from './types.js';
import { BASELINE_BUSINESS_SUPPLY_INPUTS } from './businessSupply.js';

export const PRESET_SCENARIOS: PresetScenario[] = [
  {
    id: 'baseline',
    title: 'Standard Equilibrium',
    icon: '🎯',
    summary: 'Balanced operational equilibrium. 800 units produced from 1,000 capacity to fulfill 1,000 customer demand, yielding $34,000 profit (68% margin).',
    inputs: { ...BASELINE_BUSINESS_SUPPLY_INPUTS },
  },
  {
    id: 'supply_crunch',
    title: 'Supply Chain Crunch',
    icon: '⚡',
    summary: 'Production capacity halved to 500 units. Demand severely outstrips supply, capping sales at 600 units with 600 lost customer orders.',
    inputs: {
      productPrice: 50,
      customerDemand: 1200,
      productionCapacity: 500,
      productionCostPerUnit: 20,
      initialInventory: 100,
    },
  },
  {
    id: 'demand_surge',
    title: 'Viral Demand Surge',
    icon: '📈',
    summary: 'Customer demand spikes to 2,500 units. Full 100% capacity is utilized, generating $40,000 profit but leaving 1,300 unfulfilled orders.',
    inputs: {
      productPrice: 50,
      customerDemand: 2500,
      productionCapacity: 1000,
      productionCostPerUnit: 20,
      initialInventory: 200,
    },
  },
  {
    id: 'premium_pricing',
    title: 'Premium Brand Pivot',
    icon: '💎',
    summary: 'Price raised to $95. Demand softens to 750 units, but profit jumps to $60,250 with an 84.6% profit margin.',
    inputs: {
      productPrice: 95,
      customerDemand: 750,
      productionCapacity: 1000,
      productionCostPerUnit: 20,
      initialInventory: 200,
    },
  },
  {
    id: 'cost_inflation',
    title: 'Cost Inflation Squeeze',
    icon: '📉',
    summary: 'Raw materials spike unit cost to $44. Revenue holds steady, but profit drops to $14,800 due to severe margin compression.',
    inputs: {
      productPrice: 50,
      customerDemand: 1000,
      productionCapacity: 1000,
      productionCostPerUnit: 44,
      initialInventory: 200,
    },
  },
  {
    id: 'overproduction',
    title: 'Overcapacity & Glut',
    icon: '📦',
    summary: 'Capacity doubled to 2,000 units against flat demand (800 units). Utilization plunges to 30%, but disciplined accounting avoids producing excess glut.',
    inputs: {
      productPrice: 50,
      customerDemand: 800,
      productionCapacity: 2000,
      productionCostPerUnit: 22,
      initialInventory: 200,
    },
  },
];
