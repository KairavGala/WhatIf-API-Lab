/**
 * WhatIf AI Context Builder & Evidence Grounding Engine
 *
 * Milestone M7: Formulates concise, validated, and structured context packages
 * based strictly on verified deterministic simulation outputs.
 * Zero data bloat; zero hallucinated facts.
 */

import type { BusinessSupplyInputs, BusinessSupplyOutputs } from '../types.js';
import type { TimeSimulationResult } from '../timeline/types.js';
import type { SavedScenario, MultiScenarioComparisonResult } from '../scenarios/types.js';
import type { AnalyticalInsight } from '../analytics/types.js';
import type {
  ExplanationContextData,
  ExplanationContextType,
} from '../../../api/_lib/explanationSchemas.js';

export interface BuiltSimulationContext {
  contextType: ExplanationContextType;
  contextTitle: string;
  contextSummaryBadge: string;
  contextData: ExplanationContextData;
  suggestedQuestions: string[];
}

/**
 * Builds evidence context for the active Static Simulation workspace.
 */
export function buildStaticSimulationContext(
  inputs: BusinessSupplyInputs,
  outputs: BusinessSupplyOutputs,
  baselineInputs: BusinessSupplyInputs,
  baselineOutputs: BusinessSupplyOutputs
): BuiltSimulationContext {
  const changedInputs: Array<{
    variableId: string;
    from: number;
    to: number;
    delta: number;
  }> = [];

  for (const [key, val] of Object.entries(inputs)) {
    const baseVal = (baselineInputs as unknown as Record<string, number>)[key];
    if (baseVal !== undefined && Math.abs(val - baseVal) > 0.0001) {
      changedInputs.push({
        variableId: key,
        from: baseVal,
        to: val,
        delta: Math.round((val - baseVal) * 100) / 100,
      });
    }
  }

  const contextData: ExplanationContextData = {
    currentInputs: { ...inputs },
    currentOutputs: {
      profit: (outputs as any).profit ?? (outputs as any).grossCashSurplus ?? (outputs as any).operatingProfit ?? (outputs as any).infrastructureCost ?? 0,
      profitMarginPercent: (outputs as any).profitMarginPercent ?? (outputs as any).operatingMarginPercent ?? (outputs as any).savingsRatioPercent ?? 0,
      revenue: (outputs as any).revenue ?? (outputs as any).monthlyIncome ?? (outputs as any).mrr ?? 0,
      totalCost: (outputs as any).totalCost ?? (outputs as any).monthlyExpenses ?? (outputs as any).totalCosts ?? (outputs as any).infrastructureCost ?? 0,
      productionCost: (outputs as any).productionCost ?? 0,
      productionQuantity: (outputs as any).productionQuantity ?? 0,
      unitsSold: (outputs as any).unitsSold ?? (outputs as any).endingCustomers ?? 0,
      remainingInventory: (outputs as any).remainingInventory ?? 0,
      unmetDemand: (outputs as any).unmetDemand ?? (outputs as any).unservedWorkload ?? 0,
      capacityUtilizationPercent: (outputs as any).capacityUtilizationPercent ?? (outputs as any).utilizationPercent ?? 0,
    },
    baselineOutputs: {
      profit: (baselineOutputs as any).profit ?? (baselineOutputs as any).grossCashSurplus ?? (baselineOutputs as any).operatingProfit ?? 0,
      profitMarginPercent: (baselineOutputs as any).profitMarginPercent ?? (baselineOutputs as any).operatingMarginPercent ?? 0,
      revenue: (baselineOutputs as any).revenue ?? (baselineOutputs as any).monthlyIncome ?? (baselineOutputs as any).mrr ?? 0,
      totalCost: (baselineOutputs as any).totalCost ?? (baselineOutputs as any).monthlyExpenses ?? (baselineOutputs as any).totalCosts ?? 0,
      productionQuantity: (baselineOutputs as any).productionQuantity ?? 0,
      unitsSold: (baselineOutputs as any).unitsSold ?? (baselineOutputs as any).endingCustomers ?? 0,
      remainingInventory: (baselineOutputs as any).remainingInventory ?? 0,
      unmetDemand: (baselineOutputs as any).unmetDemand ?? (baselineOutputs as any).unservedWorkload ?? 0,
    },
    changedInputs,
    calculationProof: (outputs as any).calculationProof || [],
  };

  const curProfit = (outputs as any).profit ?? (outputs as any).grossCashSurplus ?? (outputs as any).operatingProfit ?? 0;
  const baseProfit = (baselineOutputs as any).profit ?? (baselineOutputs as any).grossCashSurplus ?? (baselineOutputs as any).operatingProfit ?? 0;
  const isProfitDown = curProfit < baseProfit;
  const hasUnmetDemand = Number((outputs as any).unmetDemand ?? (outputs as any).unservedWorkload ?? 0) > 0;
  const isLoss = curProfit < 0;

  const suggestedQuestions = [
    isLoss
      ? 'Why is the system or business operating at an unexpected loss or deficit?'
      : isProfitDown
        ? 'Why did net financial outcomes decrease compared to baseline?'
        : 'What is the primary driver of this performance level?',
    hasUnmetDemand
      ? 'Why was demand or workload unserved?'
      : 'What is the throughput capacity utilization?',
    'Which variable has the largest sensitivity or impact on performance?',
    'What hypothetical changes would improve operating margins?',
  ];

  const profitVal = (outputs as any).profit ?? (outputs as any).grossCashSurplus ?? (outputs as any).operatingProfit ?? (outputs as any).totalNetWorth ?? (outputs as any).infrastructureCost ?? 0;
  const marginVal = (outputs as any).profitMarginPercent ?? (outputs as any).operatingMarginPercent ?? (outputs as any).savingsRatioPercent ?? (outputs as any).utilizationPercent;
  const marginBadge = marginVal !== undefined && Number.isFinite(Number(marginVal)) ? ` (${Number(marginVal).toFixed(1)}% margin)` : '';

  return {
    contextType: 'static_simulation',
    contextTitle: 'Static Simulation Workspace',
    contextSummaryBadge: `Outcome: $${Math.round(profitVal).toLocaleString()}${marginBadge}`,
    contextData,
    suggestedQuestions,
  };
}

/**
 * Builds evidence context for the active Time-Based Simulation.
 */
export function buildTimeSimulationContext(
  simulationResult: TimeSimulationResult,
  activePeriodIndex: number
): BuiltSimulationContext {
  const activePeriod = simulationResult.periods[activePeriodIndex] || simulationResult.periods[0];
  const summary = simulationResult.summary;

  const contextData: ExplanationContextData = {
    activePeriodLabel: activePeriod.periodLabel,
    currentInputs: { ...activePeriod.inputs },
    currentOutputs: {
      periodProfit: activePeriod.periodProfit,
      periodProfitMarginPercent: activePeriod.periodProfitMarginPercent,
      periodRevenue: activePeriod.periodRevenue,
      periodTotalCost: activePeriod.periodTotalCost,
      periodHoldingCost: activePeriod.periodHoldingCost,
      startingInventory: activePeriod.startingInventory,
      productionQuantity: activePeriod.productionQuantity,
      unitsSold: activePeriod.unitsSold,
      remainingInventory: activePeriod.remainingInventory,
      unmetDemand: activePeriod.unmetDemand,
      capacityUtilizationPercent: activePeriod.capacityUtilizationPercent,
      cumulativeProfit: activePeriod.cumulativeProfit,
      cumulativeRevenue: activePeriod.cumulativeRevenue,
      cumulativeUnitsSold: activePeriod.cumulativeUnitsSold,
      cumulativeUnmetDemand: activePeriod.cumulativeUnmetDemand,
    },
    events: activePeriod.events.map((e) => ({
      title: e.title,
      description: e.description,
      severity: e.severity,
    })),
  };

  const suggestedQuestions = [
    activePeriod.isStockout
      ? `Why did a stockout happen in ${activePeriod.periodLabel}?`
      : `How did ${activePeriod.periodLabel} inventory transition from previous stock?`,
    activePeriod.periodProfit < 0
      ? `What caused the operating loss in ${activePeriod.periodLabel}?`
      : `Why is ${activePeriod.periodLabel} profitable?`,
    'How did cumulative profit evolve over the entire simulation duration?',
    'What was the most critical operational bottleneck across all periods?',
  ];

  return {
    contextType: 'time_simulation',
    contextTitle: `Time Simulation: ${activePeriod.periodLabel}`,
    contextSummaryBadge: `Cum. Profit: $${Math.round(summary.totalProfit).toLocaleString()} &bull; ${summary.totalPeriods} ${summary.timeStep}s`,
    contextData,
    suggestedQuestions,
  };
}

/**
 * Builds evidence context for Multi-Scenario Comparison.
 */
export function buildScenarioComparisonContext(
  scenarios: SavedScenario[],
  comparison: MultiScenarioComparisonResult
): BuiltSimulationContext {
  const comparisonScenarios = comparison.targets.map((t) => ({
    id: t.scenario.id,
    name: t.scenario.name,
    keyOutputs: {
      profit: t.outputs.profit,
      profitMarginPercent: t.outputs.profitMarginPercent,
      revenue: t.outputs.revenue,
      totalCost: t.outputs.totalCost,
      unitsSold: t.outputs.unitsSold,
      unmetDemand: t.outputs.unmetDemand,
    },
  }));

  const takeaways = comparison.takeaways;

  const contextData: ExplanationContextData = {
    comparisonScenarios,
    comparisonTakeaways: takeaways,
  };

  const scenarioNames = scenarios.map((s) => s.name).join(' vs ');

  const suggestedQuestions = [
    `Why is ${scenarios[0]?.name || 'Scenario 1'} different in profit compared to ${scenarios[1]?.name || 'Scenario 2'}?`,
    'Which scenario achieves the highest capital and margin efficiency?',
    'What are the primary operational trade-offs between these scenarios?',
    'What changes could help the lowest performing scenario catch up?',
  ];

  return {
    contextType: 'scenario_comparison',
    contextTitle: `Scenario Comparison (${scenarios.length} Scenarios)`,
    contextSummaryBadge: scenarioNames.slice(0, 40) + (scenarioNames.length > 40 ? '...' : ''),
    contextData,
    suggestedQuestions,
  };
}

/**
 * Builds evidence context for Analytics View.
 */
export function buildAnalyticsContext(
  inputs: BusinessSupplyInputs,
  outputs: BusinessSupplyOutputs,
  baselineOutputs: BusinessSupplyOutputs,
  insights: AnalyticalInsight[]
): BuiltSimulationContext {
  const contextData: ExplanationContextData = {
    currentInputs: { ...inputs },
    currentOutputs: {
      profit: (outputs as any).profit ?? (outputs as any).grossCashSurplus ?? (outputs as any).operatingProfit ?? (outputs as any).infrastructureCost ?? 0,
      profitMarginPercent: (outputs as any).profitMarginPercent ?? (outputs as any).operatingMarginPercent ?? (outputs as any).savingsRatioPercent ?? 0,
      revenue: (outputs as any).revenue ?? (outputs as any).monthlyIncome ?? (outputs as any).mrr ?? 0,
      totalCost: (outputs as any).totalCost ?? (outputs as any).monthlyExpenses ?? (outputs as any).totalCosts ?? (outputs as any).infrastructureCost ?? 0,
      unitsSold: (outputs as any).unitsSold ?? (outputs as any).endingCustomers ?? 0,
      unmetDemand: (outputs as any).unmetDemand ?? (outputs as any).unservedWorkload ?? 0,
    },
    baselineOutputs: {
      profit: (baselineOutputs as any).profit ?? (baselineOutputs as any).grossCashSurplus ?? (baselineOutputs as any).operatingProfit ?? 0,
      revenue: (baselineOutputs as any).revenue ?? (baselineOutputs as any).monthlyIncome ?? (baselineOutputs as any).mrr ?? 0,
    },
    analyticsInsights: insights.map((i) => ({
      title: i.title,
      description: i.description,
      severity: i.severity,
    })),
  };

  const suggestedQuestions = [
    'Explain the primary risk warning identified in the analytics panel.',
    'Is revenue expansion translating efficiently into bottom-line profit?',
    'What does the price vs demand sensitivity curve indicate for our strategy?',
    'What operational experiment should we test next?',
  ];

  return {
    contextType: 'analytics',
    contextTitle: 'Advanced Analytics & Insights',
    contextSummaryBadge: `${insights.length} analytical observations active`,
    contextData,
    suggestedQuestions,
  };
}
