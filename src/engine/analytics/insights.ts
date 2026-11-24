/**
 * WhatIf Analytics Engine - Rule-Based Analytical Insights
 * Generates verified, deterministic observations derived strictly from simulation engine outputs.
 */

import type { BusinessSupplyInputs, BusinessSupplyOutputs } from '../types.js';
import type { AnalyticalInsight } from './types.js';

export function generateAnalyticalInsights(
  inputs: BusinessSupplyInputs,
  outputs: BusinessSupplyOutputs,
  baselineInputs: BusinessSupplyInputs,
  baselineOutputs: BusinessSupplyOutputs
): AnalyticalInsight[] {
  const insights: AnalyticalInsight[] = [];

  // 1. Operating Loss
  if (outputs.profit < 0) {
    insights.push({
      id: 'operating-loss',
      type: 'loss',
      title: 'Operating Loss Warning',
      description: `The business is operating at a net loss of -$${Math.abs(Math.round(outputs.profit)).toLocaleString()} (${outputs.profitMarginPercent.toFixed(1)}% margin). Production costs exceed customer revenue.`,
      severity: 'critical',
      metricRefs: ['profit', 'totalCost', 'revenue'],
    });
  }

  // 2. Production Capacity Cap / Lost Sales
  if (outputs.unmetDemand > 0) {
    if (outputs.productionQuantity >= inputs.productionCapacity && inputs.productionCapacity > 0) {
      insights.push({
        id: 'capacity-cap',
        type: 'bottleneck',
        title: 'Production Capacity Bottleneck',
        description: `Factory throughput reached 100% capacity (${inputs.productionCapacity.toLocaleString()} units). Insufficient capacity is preventing full demand fulfillment, leaving ${outputs.unmetDemand.toLocaleString()} customer orders unserved ($${Math.round(outputs.unmetDemand * inputs.productPrice).toLocaleString()} lost revenue).`,
        severity: 'warning',
        metricRefs: ['productionCapacity', 'unmetDemand', 'customerDemand'],
      });
    } else {
      insights.push({
        id: 'inventory-shortage',
        type: 'bottleneck',
        title: 'Inventory Supply Shortage',
        description: `Customer demand (${inputs.customerDemand.toLocaleString()} units) outstripped available stock (${outputs.totalAvailableInventory.toLocaleString()} units), resulting in ${outputs.unmetDemand.toLocaleString()} lost customer orders.`,
        severity: 'warning',
        metricRefs: ['totalAvailableInventory', 'unmetDemand'],
      });
    }
  }

  // 3. Revenue-Profit Divergence (Margin Squeeze)
  if (outputs.revenue > baselineOutputs.revenue && outputs.profit < baselineOutputs.profit) {
    insights.push({
      id: 'revenue-profit-divergence',
      type: 'margin',
      title: 'Revenue-Profit Divergence (Cost Drag)',
      description: `Gross sales revenue increased by +$${Math.round(outputs.revenue - baselineOutputs.revenue).toLocaleString()}, yet net profit fell by -$${Math.round(baselineOutputs.profit - outputs.profit).toLocaleString()} due to disproportionate unit manufacturing expenses.`,
      severity: 'warning',
      metricRefs: ['revenue', 'profit', 'totalCost'],
    });
  }

  // 4. Unit Cost Inflation Compression
  if (
    inputs.productionCostPerUnit > baselineInputs.productionCostPerUnit &&
    outputs.profitMarginPercent < baselineOutputs.profitMarginPercent &&
    outputs.profit >= 0
  ) {
    insights.push({
      id: 'cost-inflation',
      type: 'margin',
      title: 'Unit Cost Inflation Squeeze',
      description: `Unit production cost increased from $${baselineInputs.productionCostPerUnit.toFixed(2)} to $${inputs.productionCostPerUnit.toFixed(2)}, compressing profit margin from ${baselineOutputs.profitMarginPercent.toFixed(1)}% to ${outputs.profitMarginPercent.toFixed(1)}%.`,
      severity: 'warning',
      metricRefs: ['productionCostPerUnit', 'profitMarginPercent'],
    });
  }

  // 5. Underutilized Manufacturing Capacity
  if (outputs.capacityUtilizationPercent < 50 && inputs.productionCapacity > 0) {
    const idleUnits = Math.max(0, inputs.productionCapacity - outputs.productionQuantity);
    insights.push({
      id: 'low-utilization',
      type: 'efficiency',
      title: 'Low Factory Capacity Utilization',
      description: `Only ${outputs.capacityUtilizationPercent.toFixed(1)}% of available factory capacity is utilized (${outputs.productionQuantity.toLocaleString()} of ${inputs.productionCapacity.toLocaleString()} units). The plant possesses ${idleUnits.toLocaleString()} units of idle throughput.`,
      severity: 'info',
      metricRefs: ['capacityUtilizationPercent', 'productionQuantity', 'productionCapacity'],
    });
  }

  // 6. Zero Production (Drawdown of Existing Inventory)
  if (outputs.productionQuantity === 0 && outputs.unitsSold > 0) {
    insights.push({
      id: 'zero-production-fulfillment',
      type: 'inventory',
      title: 'Zero Production: Fulfilled from Storage',
      description: `Customer demand (${outputs.unitsSold.toLocaleString()} units) was satisfied entirely from existing warehouse stock without incurring new manufacturing expenses.`,
      severity: 'positive',
      metricRefs: ['productionQuantity', 'initialInventory', 'unitsSold'],
    });
  }

  // 7. High Margin Expansion
  if (outputs.profitMarginPercent >= 75 && outputs.profit > baselineOutputs.profit) {
    insights.push({
      id: 'high-margin',
      type: 'efficiency',
      title: 'High Profit Margin Expansion',
      description: `Favorable pricing power and controlled costs generated an exceptional ${outputs.profitMarginPercent.toFixed(1)}% profit margin ($${Math.round(outputs.profit).toLocaleString()} profit on $${Math.round(outputs.revenue).toLocaleString()} sales).`,
      severity: 'positive',
      metricRefs: ['profitMarginPercent', 'profit', 'productPrice'],
    });
  }

  // 8. Balanced Equilibrium
  if (insights.length === 0) {
    insights.push({
      id: 'equilibrium',
      type: 'equilibrium',
      title: 'Balanced System Equilibrium',
      description: `Customer demand is fully fulfilled (${outputs.unitsSold.toLocaleString()} units) with stable operational throughput (${outputs.capacityUtilizationPercent.toFixed(1)}% utilization) and healthy profit margins (${outputs.profitMarginPercent.toFixed(1)}%).`,
      severity: 'positive',
      metricRefs: ['unitsSold', 'profitMarginPercent'],
    });
  }

  return insights;
}
