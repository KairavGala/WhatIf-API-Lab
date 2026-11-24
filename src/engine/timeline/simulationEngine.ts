/**
 * WhatIf Time-Based Simulation Engine - Core Implementation
 *
 * Deterministic multi-period system evolution engine.
 * Solves the period-by-period dynamic progression where period t
 * strictly depends on the state of period t-1.
 *
 * Core physical conservation equations:
 * 1. StartingInventory_t = (t === 0) ? InitialInventory : RemainingInventory_{t-1}
 * 2. TotalAvailable_t    = StartingInventory_t + ProductionQuantity_t
 * 3. UnitsSold_t         = min(CustomerDemand_t, TotalAvailable_t)
 * 4. RemainingInventory_t= TotalAvailable_t - UnitsSold_t (strictly >= 0)
 * 5. UnmetDemand_t       = max(0, CustomerDemand_t - TotalAvailable_t)
 */

import {
  BASELINE_BUSINESS_SUPPLY_INPUTS,
  validateBusinessSupplyInputs,
} from '../businessSupply.js';
import type { BusinessSupplyInputs } from '../types.js';
import type {
  PeriodEvent,
  PeriodState,
  PeriodTransition,
  SimulationRunConfig,
  TimeShock,
  TimeSimulationPreset,
  TimeSimulationResult,
  TimeSimulationSummary,
  TimeStepUnit,
} from './types.js';

export const DEFAULT_SIMULATION_CONFIG: SimulationRunConfig = {
  duration: 12,
  timeStep: 'month',
  initialInputs: { ...BASELINE_BUSINESS_SUPPLY_INPUTS },
  demandGrowthRatePercent: 0,
  capacityGrowthRatePercent: 0,
  holdingCostPerUnit: 0,
  productionPolicy: 'chase_demand',
  shocks: [],
};

/**
 * Validates the time simulation configuration.
 * Throws clean descriptive errors if parameters violate mathematical or operational limits.
 */
export function validateSimulationConfig(rawConfig: Partial<SimulationRunConfig>): SimulationRunConfig {
  if (!rawConfig) {
    throw new Error('Simulation configuration cannot be empty or undefined');
  }

  const duration = rawConfig.duration ?? 12;
  if (!Number.isInteger(duration) || duration < 1 || duration > 120) {
    throw new Error(`Simulation duration must be an integer between 1 and 120 (received: ${duration})`);
  }

  const timeStep: TimeStepUnit = rawConfig.timeStep ?? 'month';
  if (!['day', 'week', 'month'].includes(timeStep)) {
    throw new Error(`Invalid timeStep: "${timeStep}". Expected 'day', 'week', or 'month'`);
  }

  const validatedInputs = validateBusinessSupplyInputs(
    rawConfig.initialInputs || BASELINE_BUSINESS_SUPPLY_INPUTS
  );

  const demandGrowthRatePercent = Number.isFinite(rawConfig.demandGrowthRatePercent)
    ? (rawConfig.demandGrowthRatePercent as number)
    : 0;

  const capacityGrowthRatePercent = Number.isFinite(rawConfig.capacityGrowthRatePercent)
    ? (rawConfig.capacityGrowthRatePercent as number)
    : 0;

  const holdingCostPerUnit = Math.max(
    0,
    Number.isFinite(rawConfig.holdingCostPerUnit) ? (rawConfig.holdingCostPerUnit as number) : 0
  );

  const productionPolicy = rawConfig.productionPolicy === 'level_capacity'
    ? 'level_capacity'
    : 'chase_demand';

  const shocks: TimeShock[] = (rawConfig.shocks || []).map((shock, index) => {
    if (!shock.label || typeof shock.label !== 'string') {
      throw new Error(`Shock at index ${index} must have a valid label string`);
    }
    if (!Number.isInteger(shock.periodIndex) || shock.periodIndex < 0) {
      throw new Error(`Shock "${shock.label}" periodIndex must be a non-negative integer`);
    }
    if (!Number.isFinite(shock.value)) {
      throw new Error(`Shock "${shock.label}" value must be a finite number`);
    }
    return {
      ...shock,
      durationPeriods: Math.max(1, shock.durationPeriods ?? 1),
    };
  });

  return {
    duration,
    timeStep,
    initialInputs: validatedInputs,
    demandGrowthRatePercent,
    capacityGrowthRatePercent,
    holdingCostPerUnit,
    productionPolicy,
    shocks,
  };
}

/**
 * Generates human-friendly label for a given period index and time unit.
 */
export function formatPeriodLabel(index: number, unit: TimeStepUnit): string {
  const num = index + 1;
  switch (unit) {
    case 'day':
      return `Day ${num}`;
    case 'week':
      return `Week ${num}`;
    case 'month':
    default:
      return `Month ${num}`;
  }
}

/**
 * Runs a deterministic multi-period time-based simulation.
 * Calculates state transitions dynamically where each period depends on the previous period.
 */
export function runTimeSimulation(rawConfig: SimulationRunConfig): TimeSimulationResult {
  const config = validateSimulationConfig(rawConfig);
  const periods: PeriodState[] = [];

  let previousRemainingInventory = config.initialInputs.initialInventory;
  let runningCumulativeRevenue = 0;
  let runningCumulativeCost = 0;
  let runningCumulativeProfit = 0;
  let runningCumulativeUnitsSold = 0;
  let runningCumulativeUnmetDemand = 0;

  let totalUtilizationAccumulator = 0;
  let stockoutCount = 0;
  let bottleneckCount = 0;
  let profitableCount = 0;

  let peakProfitValue = -Infinity;
  let peakProfitPeriod = 0;
  let lowestProfitValue = Infinity;
  let lowestProfitPeriod = 0;

  for (let t = 0; t < config.duration; t++) {
    const periodLabel = formatPeriodLabel(t, config.timeStep);
    const events: PeriodEvent[] = [];

    // 1. Calculate baseline dynamic inputs for period t
    const demandGrowthFactor = Math.pow(1 + config.demandGrowthRatePercent / 100, t);
    const capacityGrowthFactor = Math.pow(1 + (config.capacityGrowthRatePercent ?? 0) / 100, t);

    let customerDemand = Math.max(
      0,
      Math.round(config.initialInputs.customerDemand * demandGrowthFactor)
    );
    let productionCapacity = Math.max(
      0,
      Math.round(config.initialInputs.productionCapacity * capacityGrowthFactor)
    );
    let productPrice = config.initialInputs.productPrice;
    let productionCostPerUnit = config.initialInputs.productionCostPerUnit;

    // 2. Apply any active scheduled shocks for period t
    for (const shock of config.shocks || []) {
      const shockDuration = shock.durationPeriods ?? 1;
      if (t >= shock.periodIndex && t < shock.periodIndex + shockDuration) {
        events.push({
          type: 'shock',
          title: `Shock: ${shock.label}`,
          description: shock.description || `Applied ${shock.type} on ${shock.target}`,
          severity: 'info',
        });

        if (shock.target === 'customerDemand') {
          customerDemand = applyShock(customerDemand, shock.type, shock.value);
        } else if (shock.target === 'productionCapacity') {
          productionCapacity = applyShock(productionCapacity, shock.type, shock.value);
        } else if (shock.target === 'productPrice') {
          productPrice = applyShock(productPrice, shock.type, shock.value);
        } else if (shock.target === 'productionCostPerUnit') {
          productionCostPerUnit = applyShock(productionCostPerUnit, shock.type, shock.value);
        }
      }
    }

    // 3. Physical Inventory & Operations Transitions
    const startingInventory = previousRemainingInventory;

    let productionQuantity = 0;
    if (config.productionPolicy === 'level_capacity') {
      productionQuantity = productionCapacity;
    } else {
      // Default 'chase_demand': produce net demand bounded by capacity
      const netDemand = Math.max(0, customerDemand - startingInventory);
      productionQuantity = Math.min(productionCapacity, netDemand);
    }

    const totalAvailableSupply = startingInventory + productionQuantity;
    const unitsSold = Math.min(customerDemand, totalAvailableSupply);
    const remainingInventory = Math.max(0, totalAvailableSupply - unitsSold);
    const unmetDemand = Math.max(0, customerDemand - totalAvailableSupply);

    const capacityUtilizationPercent =
      productionCapacity > 0
        ? Math.min(100, Math.round(((productionQuantity / productionCapacity) * 100) * 10) / 10)
        : 0;

    // 4. Financial Calculations
    const periodRevenue = Math.round(unitsSold * productPrice * 100) / 100;
    const periodProductionCost = Math.round(productionQuantity * productionCostPerUnit * 100) / 100;
    const periodHoldingCost = Math.round(remainingInventory * (config.holdingCostPerUnit ?? 0) * 100) / 100;
    const periodTotalCost = Math.round((periodProductionCost + periodHoldingCost) * 100) / 100;
    const periodProfit = Math.round((periodRevenue - periodTotalCost) * 100) / 100;

    const periodProfitMarginPercent =
      periodRevenue > 0
        ? Math.round(((periodProfit / periodRevenue) * 100) * 10) / 10
        : 0;

    // 5. Update running cumulative metrics
    runningCumulativeRevenue = Math.round((runningCumulativeRevenue + periodRevenue) * 100) / 100;
    runningCumulativeCost = Math.round((runningCumulativeCost + periodTotalCost) * 100) / 100;
    runningCumulativeProfit = Math.round((runningCumulativeProfit + periodProfit) * 100) / 100;
    runningCumulativeUnitsSold += unitsSold;
    runningCumulativeUnmetDemand += unmetDemand;

    totalUtilizationAccumulator += capacityUtilizationPercent;

    // 6. Indicators & Events Detection
    const isStockout = unmetDemand > 0;
    const isBottleneck = capacityUtilizationPercent >= 99.9 && unmetDemand > 0;

    if (isStockout) {
      stockoutCount++;
      events.push({
        type: 'stockout',
        title: `Stockout (${unmetDemand.toLocaleString()} units)`,
        description: `Customer demand of ${customerDemand.toLocaleString()} exceeded available supply of ${totalAvailableSupply.toLocaleString()}.`,
        severity: 'critical',
      });
    }

    if (isBottleneck) {
      bottleneckCount++;
      events.push({
        type: 'bottleneck',
        title: 'Factory Bottleneck',
        description: `Production hit maximum capacity (${productionCapacity.toLocaleString()} units) while customer demand went unfulfilled.`,
        severity: 'warning',
      });
    }

    if (periodProfit < 0) {
      events.push({
        type: 'loss',
        title: `Operating Loss ($${Math.abs(periodProfit).toLocaleString()})`,
        description: `Operating and holding costs exceeded realized revenue in this period.`,
        severity: 'critical',
      });
    } else {
      profitableCount++;
    }

    if (productionQuantity === 0 && customerDemand > 0) {
      events.push({
        type: 'idle_capacity',
        title: 'Inventory Buffer Consumed',
        description: `Warehouse inventory covered all customer orders; no new production scheduled.`,
        severity: 'info',
      });
    }

    // Peak & trough profit tracking
    if (periodProfit > peakProfitValue) {
      peakProfitValue = periodProfit;
      peakProfitPeriod = t;
    }
    if (periodProfit < lowestProfitValue) {
      lowestProfitValue = periodProfit;
      lowestProfitPeriod = t;
    }

    const currentPeriodInputs: BusinessSupplyInputs = {
      productPrice,
      customerDemand,
      productionCapacity,
      productionCostPerUnit,
      initialInventory: startingInventory,
    };

    periods.push({
      periodIndex: t,
      periodLabel,
      inputs: currentPeriodInputs,
      startingInventory,
      productionQuantity,
      totalAvailableSupply,
      customerDemand,
      unitsSold,
      remainingInventory,
      unmetDemand,
      capacityUtilizationPercent,
      periodRevenue,
      periodProductionCost,
      periodHoldingCost,
      periodTotalCost,
      periodProfit,
      periodProfitMarginPercent,
      cumulativeRevenue: runningCumulativeRevenue,
      cumulativeCost: runningCumulativeCost,
      cumulativeProfit: runningCumulativeProfit,
      cumulativeUnitsSold: runningCumulativeUnitsSold,
      cumulativeUnmetDemand: runningCumulativeUnmetDemand,
      events,
      isStockout,
      isBottleneck,
    });

    // Advance inventory carryover for period t + 1
    previousRemainingInventory = remainingInventory;
  }

  const overallMarginPercent =
    runningCumulativeRevenue > 0
      ? Math.round(((runningCumulativeProfit / runningCumulativeRevenue) * 100) * 10) / 10
      : 0;

  const summary: TimeSimulationSummary = {
    totalPeriods: config.duration,
    timeStep: config.timeStep,
    totalRevenue: runningCumulativeRevenue,
    totalCost: runningCumulativeCost,
    totalProfit: runningCumulativeProfit,
    overallMarginPercent,
    totalUnitsSold: runningCumulativeUnitsSold,
    totalUnmetDemand: runningCumulativeUnmetDemand,
    endingInventory: previousRemainingInventory,
    peakProfitPeriod,
    lowestProfitPeriod,
    stockoutPeriodsCount: stockoutCount,
    bottleneckPeriodsCount: bottleneckCount,
    averageUtilizationPercent:
      config.duration > 0
        ? Math.round((totalUtilizationAccumulator / config.duration) * 10) / 10
        : 0,
    profitablePeriodsCount: profitableCount,
  };

  return {
    config,
    periods,
    summary,
  };
}

/**
 * Calculates transition statistics between consecutive periods.
 */
export function getPeriodTransition(
  periods: PeriodState[],
  targetPeriodIndex: number
): PeriodTransition | null {
  if (targetPeriodIndex <= 0 || targetPeriodIndex >= periods.length) {
    return null;
  }

  const prev = periods[targetPeriodIndex - 1];
  const curr = periods[targetPeriodIndex];

  const inventoryDelta = curr.remainingInventory - prev.remainingInventory;
  const profitDelta = Math.round((curr.periodProfit - prev.periodProfit) * 100) / 100;
  const demandDelta = curr.customerDemand - prev.customerDemand;
  const unitsSoldDelta = curr.unitsSold - prev.unitsSold;

  const summary = `From ${prev.periodLabel} to ${curr.periodLabel}: ` +
    `Inventory ${inventoryDelta >= 0 ? '+' : ''}${inventoryDelta} units, ` +
    `Profit ${profitDelta >= 0 ? '+$' : '-$'}${Math.abs(profitDelta).toLocaleString()}, ` +
    `Demand ${demandDelta >= 0 ? '+' : ''}${demandDelta} units.`;

  return {
    fromPeriod: targetPeriodIndex - 1,
    toPeriod: targetPeriodIndex,
    inventoryDelta,
    profitDelta,
    demandDelta,
    unitsSoldDelta,
    summary,
  };
}

/**
 * Helper to apply shocks to a numerical value.
 */
function applyShock(
  base: number,
  type: 'override' | 'multiplier' | 'delta',
  val: number
): number {
  let res = base;
  if (type === 'override') {
    res = val;
  } else if (type === 'multiplier') {
    res = Math.round(base * val);
  } else if (type === 'delta') {
    res = Math.round(base + val);
  }
  return Math.max(0, res);
}

/**
 * Pre-configured dynamic simulation presets for rapid scenario exploration.
 */
export const TIME_SIMULATION_PRESETS: TimeSimulationPreset[] = [
  {
    id: 'steady-annual',
    title: '12-Month Steady Equilibrium',
    subtitle: 'Stable Operations Baseline',
    description: 'Year-long operations at standard equilibrium. Constant demand and capacity with zero shocks.',
    badge: 'Baseline',
    config: {
      duration: 12,
      timeStep: 'month',
      initialInputs: { ...BASELINE_BUSINESS_SUPPLY_INPUTS },
      demandGrowthRatePercent: 0,
      capacityGrowthRatePercent: 0,
      holdingCostPerUnit: 0.5,
      productionPolicy: 'chase_demand',
      shocks: [],
    },
  },
  {
    id: 'rapid-demand-surge',
    title: '12-Month High Growth Expansion',
    subtitle: 'Rapid Market Traction',
    description: 'Demand expands at +4.0% compounded monthly. Buffer inventory exhausts by Month 5, hitting a strict capacity ceiling.',
    badge: 'Growth & Bottleneck',
    config: {
      duration: 12,
      timeStep: 'month',
      initialInputs: { ...BASELINE_BUSINESS_SUPPLY_INPUTS },
      demandGrowthRatePercent: 4.0,
      capacityGrowthRatePercent: 0,
      holdingCostPerUnit: 0.5,
      productionPolicy: 'chase_demand',
      shocks: [],
    },
  },
  {
    id: 'supply-chain-disruption',
    title: '24-Week Supply Chain Shock',
    subtitle: 'Factory Downtime Resilience',
    description: '24-week timeline with a 50% capacity shutdown in Weeks 8–11. Tests warehouse inventory buffer survival.',
    badge: 'Risk & Resilience',
    config: {
      duration: 24,
      timeStep: 'week',
      initialInputs: {
        productPrice: 50,
        customerDemand: 250,
        productionCapacity: 300,
        productionCostPerUnit: 20,
        initialInventory: 600, // Large buffer
      },
      demandGrowthRatePercent: 0,
      capacityGrowthRatePercent: 0,
      holdingCostPerUnit: 0.2,
      productionPolicy: 'chase_demand',
      shocks: [
        {
          id: 'capacity-cut',
          periodIndex: 7, // Week 8
          durationPeriods: 4,
          label: 'Supply Chain Bottleneck',
          description: 'Factory throughput halved to 150 units due to component delays.',
          target: 'productionCapacity',
          type: 'override',
          value: 150,
        },
      ],
    },
  },
  {
    id: 'seasonal-holiday-spike',
    title: '12-Month Seasonal Holiday Peak',
    subtitle: 'Q4 Black Friday & Christmas Spike',
    description: 'Modest baseline across Q1-Q3 with massive +70% demand spike in Months 11 and 12.',
    badge: 'Seasonality',
    config: {
      duration: 12,
      timeStep: 'month',
      initialInputs: { ...BASELINE_BUSINESS_SUPPLY_INPUTS },
      demandGrowthRatePercent: 0,
      capacityGrowthRatePercent: 0,
      holdingCostPerUnit: 0.5,
      productionPolicy: 'chase_demand',
      shocks: [
        {
          id: 'holiday-surge',
          periodIndex: 10, // Month 11
          durationPeriods: 2,
          label: 'Holiday Shopping Surge',
          description: 'Customer demand increases by 70% during holiday shopping season.',
          target: 'customerDemand',
          type: 'multiplier',
          value: 1.7,
        },
      ],
    },
  },
  {
    id: 'price-elasticity-shift',
    title: '12-Month Price Elasticity Test',
    subtitle: 'Mid-Year Price Hike Strategy',
    description: 'Price increases from $50 to $70 at Month 6 with a -15% demand contraction. Analyzes profit impact.',
    badge: 'Commercial Strategy',
    config: {
      duration: 12,
      timeStep: 'month',
      initialInputs: { ...BASELINE_BUSINESS_SUPPLY_INPUTS },
      demandGrowthRatePercent: 0,
      capacityGrowthRatePercent: 0,
      holdingCostPerUnit: 0.5,
      productionPolicy: 'chase_demand',
      shocks: [
        {
          id: 'price-increase',
          periodIndex: 5, // Month 6
          durationPeriods: 7,
          label: 'Strategic Price Hike',
          description: 'Unit selling price raised to $70/unit.',
          target: 'productPrice',
          type: 'override',
          value: 70,
        },
        {
          id: 'demand-drop',
          periodIndex: 5,
          durationPeriods: 7,
          label: 'Elasticity Drop',
          description: 'Customer demand contracts to 850 units following price hike.',
          target: 'customerDemand',
          type: 'override',
          value: 850,
        },
      ],
    },
  },
];
