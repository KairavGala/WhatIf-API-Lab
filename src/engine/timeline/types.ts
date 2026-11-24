/**
 * WhatIf Time-Based Simulation Engine - Types & Interfaces
 *
 * Milestone M5: Deterministic multi-period system evolution.
 * Supports:
 * - Daily, Weekly, and Monthly time steps.
 * - Accurate inventory carryover and stock conservation equations.
 * - Per-period vs. Cumulative metrics.
 * - Dynamic demand & capacity adjustments, scheduled shocks, and policy constraints.
 */

import type { BusinessSupplyInputs } from '../types.js';

export type TimeStepUnit = 'day' | 'week' | 'month';

export type ProductionPolicy = 'chase_demand' | 'level_capacity';

export interface TimeShock {
  id: string;
  periodIndex: number;
  label: string;
  description: string;
  target: 'customerDemand' | 'productionCapacity' | 'productPrice' | 'productionCostPerUnit';
  type: 'override' | 'multiplier' | 'delta';
  value: number;
  /** Number of consecutive periods this shock persists (defaults to 1) */
  durationPeriods?: number;
}

export interface SimulationRunConfig {
  /** Total number of simulation periods (e.g., 6, 12, 24, 36) */
  duration: number;
  /** Unit of time step */
  timeStep: TimeStepUnit;
  /** Initial conditions and baseline variable inputs */
  initialInputs: BusinessSupplyInputs | Record<string, number>;
  /** Compounded customer demand growth rate per period as a percentage (e.g., 2.5 for +2.5%) */
  demandGrowthRatePercent: number;
  /** Compounded capacity growth rate per period as a percentage (e.g., 1.0 for +1.0%) */
  capacityGrowthRatePercent?: number;
  /** Warehousing inventory holding cost per remaining unit per period in USD ($) */
  holdingCostPerUnit?: number;
  /** Production scheduling rule */
  productionPolicy?: ProductionPolicy;
  /** Scheduled external economic or operational shocks */
  shocks?: TimeShock[];
}

export interface PeriodEvent {
  type: 'stockout' | 'bottleneck' | 'loss' | 'shock' | 'idle_capacity';
  title: string;
  description: string;
  severity: 'info' | 'warning' | 'critical';
}

export interface PeriodState {
  /** Zero-based period index (0, 1, 2, ..., T-1) */
  periodIndex: number;
  /** Human-readable label (e.g., "Month 1", "Week 12") */
  periodLabel: string;
  /** Effective input parameters applied in this period */
  inputs: BusinessSupplyInputs | Record<string, number>;
  /** Finished goods on hand at the start of period (equals ending inventory of previous period) */
  startingInventory: number;
  /** Actual scheduled manufacturing throughput produced this period */
  productionQuantity: number;
  /** Total stock available for fulfillment (startingInventory + productionQuantity) */
  totalAvailableSupply: number;
  /** Effective customer market demand for this period */
  customerDemand: number;
  /** Products successfully delivered to customers */
  unitsSold: number;
  /** Unsold inventory stored at period end (strictly >= 0) */
  remainingInventory: number;
  /** Customer orders that could not be satisfied due to supply limits */
  unmetDemand: number;
  /** Percentage of maximum production capacity utilized (%) */
  capacityUtilizationPercent: number;

  // Financials - Per Period
  /** Revenue earned in this period ($) */
  periodRevenue: number;
  /** Direct manufacturing variable cost ($) */
  periodProductionCost: number;
  /** Warehousing inventory holding cost ($) */
  periodHoldingCost: number;
  /** Total cost for this period (production + holding) ($) */
  periodTotalCost: number;
  /** Net operating profit for this period ($) */
  periodProfit: number;
  /** Profit margin for this period (%) */
  periodProfitMarginPercent: number;
  periodMarginPercent?: number;

  // Financials - Cumulative Totals
  /** Cumulative revenue accumulated from period 0 through this period ($) */
  cumulativeRevenue: number;
  /** Cumulative cost incurred from period 0 through this period ($) */
  cumulativeCost: number;
  cumulativeTotalCost?: number;
  /** Cumulative profit earned from period 0 through this period ($) */
  cumulativeProfit: number;
  /** Cumulative units sold through this period */
  cumulativeUnitsSold: number;
  /** Cumulative unmet customer demand through this period */
  cumulativeUnmetDemand: number;

  // System State Indicators & Events
  /** Qualitative events triggered in this period */
  events: PeriodEvent[];
  /** True if unmet demand > 0 */
  isStockout: boolean;
  /** True if capacity utilization is maxed and unmet demand occurred */
  isBottleneck: boolean;
}

export interface PeriodTransition {
  fromPeriod: number;
  toPeriod: number;
  inventoryDelta: number;
  profitDelta: number;
  demandDelta: number;
  unitsSoldDelta: number;
  summary: string;
}

export interface TimeSimulationSummary {
  totalPeriods: number;
  timeStep: TimeStepUnit;
  totalRevenue: number;
  totalCost: number;
  totalProfit: number;
  overallMarginPercent: number;
  totalUnitsSold: number;
  totalUnmetDemand: number;
  endingInventory: number;
  peakProfitPeriod: number;
  lowestProfitPeriod: number;
  stockoutPeriodsCount: number;
  bottleneckPeriodsCount: number;
  averageUtilizationPercent: number;
  profitablePeriodsCount: number;
}

export interface TimeSimulationResult {
  config: SimulationRunConfig;
  periods: PeriodState[];
  summary: TimeSimulationSummary;
}

export interface TimeSimulationPreset {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  badge: string;
  config: SimulationRunConfig;
}
