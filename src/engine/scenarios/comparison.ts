/**
 * WhatIf Multi-Scenario Comparison Engine
 * Deterministically evaluates and compares 2 to 4 simulation scenarios side-by-side.
 * Enforces domain isolation so scenarios from different domains cannot be compared.
 */

import { getDomain } from '../domains/index.js';
import type {
  SavedScenario,
  ScenarioComparisonTarget,
  ComparisonMetricRow,
  MultiScenarioComparisonResult,
} from './types.js';

export function compareScenarios(scenarios: SavedScenario[]): MultiScenarioComparisonResult {
  if (!scenarios || scenarios.length < 2) {
    throw new Error('Comparison requires at least 2 scenarios');
  }
  if (scenarios.length > 4) {
    throw new Error('Comparison supports a maximum of 4 scenarios simultaneously');
  }

  // 1. Verify Domain Isolation: Never compare across incompatible domains
  const primaryDomainId = scenarios[0].domainId || 'business_supply';
  for (const s of scenarios) {
    const sDomainId = s.domainId || 'business_supply';
    if (sDomainId !== primaryDomainId) {
      throw new Error(
        `Cannot compare scenarios across different domains: "${primaryDomainId}" vs "${sDomainId}". Simulation models and metrics are incompatible.`
      );
    }
  }

  const domain = getDomain(primaryDomainId);

  // 2. Evaluate every scenario through the deterministic domain calculation engine
  const targets: ScenarioComparisonTarget[] = scenarios.map((scenario) => ({
    scenario,
    outputs: domain.calculate(scenario.inputs as any),
  }));

  // Helper to build a metric row across all selected scenarios
  const buildRow = (
    id: string,
    label: string,
    category: 'Input' | 'Financial' | 'Operational',
    unit: string,
    higherIsBetter: boolean | null,
    format: (v: number) => string,
    getter: (target: ScenarioComparisonTarget) => number
  ): ComparisonMetricRow => {
    const values: Record<string, number> = {};
    for (const t of targets) {
      values[t.scenario.id] = getter(t);
    }

    const valArray = Object.values(values);
    const min = Math.min(...valArray);
    const max = Math.max(...valArray);
    const spread = Math.round((max - min) * 100) / 100;
    const spreadPercent = min !== 0 ? Math.round(((spread / Math.abs(min)) * 100) * 10) / 10 : null;

    let bestScenarioId: string | null = null;
    let worstScenarioId: string | null = null;

    if (higherIsBetter !== null && spread > 0.001) {
      if (higherIsBetter) {
        bestScenarioId = targets.find((t) => Math.abs(getter(t) - max) < 0.001)?.scenario.id || null;
        worstScenarioId = targets.find((t) => Math.abs(getter(t) - min) < 0.001)?.scenario.id || null;
      } else {
        // Lower is better (e.g. costs, unmet demand, shortfall)
        bestScenarioId = targets.find((t) => Math.abs(getter(t) - min) < 0.001)?.scenario.id || null;
        worstScenarioId = targets.find((t) => Math.abs(getter(t) - max) < 0.001)?.scenario.id || null;
      }
    }

    return {
      id,
      label,
      category,
      unit,
      higherIsBetter,
      format,
      values,
      min,
      max,
      bestScenarioId,
      worstScenarioId,
      spread,
      spreadPercent,
    };
  };

  // 3. Dynamic Input Rows from Domain Metadata
  const inputRows: ComparisonMetricRow[] = Object.values(domain.inputsMeta).map((meta) => {
    return buildRow(
      meta.id as string,
      meta.label,
      'Input',
      meta.unit,
      null,
      meta.format,
      (t) => Number((t.scenario.inputs as Record<string, number>)[meta.id as string] ?? 0)
    );
  });

  // 4. Dynamic Output Rows from Domain Metadata
  const outputMetas = primaryDomainId === 'business_supply'
    ? [
        domain.outputsMeta.profit,
        domain.outputsMeta.profitMarginPercent,
        domain.outputsMeta.revenue,
        domain.outputsMeta.totalCost,
        domain.outputsMeta.unitsSold,
        domain.outputsMeta.productionQuantity,
        domain.outputsMeta.capacityUtilizationPercent,
        domain.outputsMeta.remainingInventory,
        domain.outputsMeta.unmetDemand,
      ].filter(Boolean)
    : Object.values(domain.outputsMeta);

  const outputRows: ComparisonMetricRow[] = outputMetas.map((meta) => {
    const isFinancial =
      domain.category === 'Finance' ||
      meta.id === 'profit' ||
      meta.id === 'revenue' ||
      meta.id === 'totalCost' ||
      meta.id === 'mrr' ||
      meta.id === 'arr' ||
      meta.id === 'infrastructureCost';

    const cat: 'Input' | 'Financial' | 'Operational' = isFinancial ? 'Financial' : 'Operational';

    return buildRow(
      meta.id,
      meta.label,
      cat,
      meta.unit,
      meta.higherIsBetter ?? true,
      meta.format,
      (t) => Number((t.outputs as Record<string, any>)[meta.id] ?? 0)
    );
  });

  // 5. Deterministic Comparative Takeaways
  const takeaways: string[] = [];

  if (primaryDomainId === 'business_supply') {
    // Profit Leader
    const profitRow = outputRows.find((r) => r.id === 'profit');
    if (profitRow) {
      const bestProfitTarget = targets.find((t) => t.scenario.id === profitRow.bestScenarioId);
      const worstProfitTarget = targets.find((t) => t.scenario.id === profitRow.worstScenarioId);

      if (bestProfitTarget && worstProfitTarget && bestProfitTarget !== worstProfitTarget) {
        const profitDiff = Math.round(Number(bestProfitTarget.outputs.profit) - Number(worstProfitTarget.outputs.profit));
        takeaways.push(
          `"${bestProfitTarget.scenario.name}" yields the highest net profit ($${Math.round(Number(bestProfitTarget.outputs.profit)).toLocaleString()}), outperforming "${worstProfitTarget.scenario.name}" by +$${profitDiff.toLocaleString()}.`
        );
      }
    }

    // Bottleneck detection
    const unmetTargets = targets.filter((t) => Number(t.outputs.unmetDemand) > 0);
    if (unmetTargets.length > 0) {
      const names = unmetTargets.map((t) => `"${t.scenario.name}" (${Number(t.outputs.unmetDemand).toLocaleString()} lost units)`).join(', ');
      takeaways.push(`Capacity limitations cause unfulfilled customer demand in: ${names}.`);
    }

    // Margin Comparison
    const marginRow = outputRows.find((r) => r.id === 'profitMarginPercent');
    if (marginRow && profitRow) {
      const bestMarginTarget = targets.find((t) => t.scenario.id === marginRow.bestScenarioId);
      if (bestMarginTarget && profitRow.bestScenarioId !== marginRow.bestScenarioId) {
        takeaways.push(
          `"${bestMarginTarget.scenario.name}" achieves the highest operating margin (${Number(bestMarginTarget.outputs.profitMarginPercent).toFixed(1)}%), highlighting strong unit economics.`
        );
      }
    }
  } else {
    // Dynamic domain takeaway based on hero metric
    const heroRow = outputRows.find((r) => r.id === domain.heroMetricId) || outputRows[0];
    if (heroRow) {
      const bestTarget = targets.find((t) => t.scenario.id === heroRow.bestScenarioId);
      const worstTarget = targets.find((t) => t.scenario.id === heroRow.worstScenarioId);
      if (bestTarget && worstTarget && bestTarget !== worstTarget) {
        const bestVal = Number((bestTarget.outputs as any)[heroRow.id] ?? 0);
        const worstVal = Number((worstTarget.outputs as any)[heroRow.id] ?? 0);
        takeaways.push(
          `"${bestTarget.scenario.name}" achieves the best ${heroRow.label} (${heroRow.format(bestVal)}), outperforming "${worstTarget.scenario.name}" (${heroRow.format(worstVal)}).`
        );
      }
    }
  }

  return {
    targets,
    inputRows,
    outputRows,
    takeaways,
  };
}
