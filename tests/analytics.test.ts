import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  BASELINE_BUSINESS_SUPPLY_INPUTS,
  calculateBusinessSupply,
} from '../src/engine/businessSupply.js';
import {
  calculateSensitivity,
  generateImpactAnalysis,
  generateAnalyticalInsights,
} from '../src/engine/analytics/index.js';
import type { BusinessSupplyInputs } from '../src/engine/types.js';

describe('WhatIf Analytics - Deterministic Sensitivity Sweep', () => {
  test('evaluates sweep across input range without mutating active simulation state', () => {
    const activeInputs: BusinessSupplyInputs = {
      productPrice: 60,
      customerDemand: 1000,
      productionCapacity: 1000,
      productionCostPerUnit: 20,
      initialInventory: 200,
    };

    // Deep freeze / snapshot to verify immutability
    const snapshot = JSON.stringify(activeInputs);

    const sensitivity = calculateSensitivity(activeInputs, 'productPrice', 9);

    // 1. Verify active state remains 100% untouched
    assert.equal(JSON.stringify(activeInputs), snapshot);
    assert.equal(sensitivity.currentValue, 60);
    assert.equal(sensitivity.baselineValue, 50);

    // 2. Verify points span range and respect boundaries
    assert.ok(sensitivity.points.length >= 7);
    assert.equal(sensitivity.points[0].inputValue, sensitivity.min);
    assert.equal(sensitivity.points[sensitivity.points.length - 1].inputValue, sensitivity.max);

    // 3. Verify other inputs remained strictly fixed at every point
    for (const pt of sensitivity.points) {
      assert.ok(pt.outputs.revenue >= 0);
      assert.ok(Number.isFinite(pt.outputs.profit));
      // Demand was fixed at 1000 and capacity at 1000, so unitsSold is always 1000
      assert.equal(pt.outputs.unitsSold, 1000);
      assert.equal(pt.outputs.productionQuantity, 800);
      assert.equal(pt.outputs.productionCost, 16000);
    }

    // 4. Verify point matching current active inputs yields identical profit
    const currentPoint = sensitivity.points.find((p) => p.isCurrent);
    assert.ok(currentPoint);
    assert.equal(currentPoint.inputValue, 60);
    const expectedActiveProfit = calculateBusinessSupply(activeInputs).profit;
    assert.equal(currentPoint.outputs.profit, expectedActiveProfit);

    // 5. Verify point matching baseline yields baseline profit
    const baselinePoint = sensitivity.points.find((p) => p.isBaseline);
    assert.ok(baselinePoint);
    assert.equal(baselinePoint.inputValue, 50);
    assert.equal(baselinePoint.outputs.profit, 34000);

    // 6. Verify profit elasticity is positive for price
    assert.ok(sensitivity.profitElasticity !== null);
    assert.ok(sensitivity.profitElasticity > 0);
  });

  test('correctly handles volume sweeps (customerDemand)', () => {
    const activeInputs = { ...BASELINE_BUSINESS_SUPPLY_INPUTS };
    const sensitivity = calculateSensitivity(activeInputs, 'customerDemand', 9);

    assert.equal(sensitivity.targetVariable, 'customerDemand');
    assert.equal(sensitivity.min, 0);
    assert.equal(sensitivity.max, 5000);

    // At 0 demand, units sold is 0
    const zeroDemandPoint = sensitivity.points.find((p) => p.inputValue === 0);
    assert.ok(zeroDemandPoint);
    assert.equal(zeroDemandPoint.outputs.unitsSold, 0);
    assert.equal(zeroDemandPoint.outputs.revenue, 0);

    // At high demand, units sold is capped by capacity (1000) + inventory (200) = 1200
    const highDemandPoint = sensitivity.points.find((p) => p.inputValue === 5000);
    assert.ok(highDemandPoint);
    assert.equal(highDemandPoint.outputs.totalAvailableInventory, 1200);
    assert.equal(highDemandPoint.outputs.unitsSold, 1200);
    assert.equal(highDemandPoint.outputs.unmetDemand, 3800);
  });
});

describe('WhatIf Analytics - Impact Analysis & Attribution', () => {
  test('accurately identifies changed inputs, unaffected inputs, and outputs', () => {
    const baselineInputs = { ...BASELINE_BUSINESS_SUPPLY_INPUTS };
    const baselineOutputs = calculateBusinessSupply(baselineInputs);

    // Change only product price to 75
    const modifiedInputs: BusinessSupplyInputs = {
      ...baselineInputs,
      productPrice: 75,
    };
    const modifiedOutputs = calculateBusinessSupply(modifiedInputs);

    const report = generateImpactAnalysis(
      modifiedInputs,
      baselineInputs,
      modifiedOutputs,
      baselineOutputs
    );

    // 1. Changed inputs
    assert.equal(report.changedInputs.length, 1);
    assert.equal(report.changedInputs[0].id, 'productPrice');
    assert.equal(report.changedInputs[0].baselineValue, 50);
    assert.equal(report.changedInputs[0].currentValue, 75);
    assert.equal(report.changedInputs[0].delta, 25);
    assert.equal(report.changedInputs[0].deltaPercent, 50.0);

    // 2. Unaffected inputs
    assert.equal(report.unaffectedInputs.length, 4);
    assert.ok(report.unaffectedInputs.some((i) => i.id === 'customerDemand'));
    assert.ok(report.unaffectedInputs.some((i) => i.id === 'productionCapacity'));

    // 3. Affected outputs: revenue, profit, profitMarginPercent
    assert.ok(report.affectedOutputs.some((o) => o.id === 'revenue'));
    assert.ok(report.affectedOutputs.some((o) => o.id === 'profit'));
    assert.ok(report.affectedOutputs.some((o) => o.id === 'profitMarginPercent'));

    // 4. Operational outputs unaffected
    assert.ok(report.unaffectedOutputs.some((o) => o.id === 'unitsSold'));
    assert.ok(report.unaffectedOutputs.some((o) => o.id === 'productionQuantity'));
    assert.ok(report.unaffectedOutputs.some((o) => o.id === 'totalCost'));

    // 5. Net profit shift: $59,000 - $34,000 = $25,000 (+73.5%)
    assert.equal(report.netProfitDelta, 25000);
    assert.equal(report.netProfitDeltaPercent, 73.5);
    assert.equal(report.largestPositiveDrivers[0].id, 'profit');
  });

  test('reports zero changed inputs and zero deltas at baseline', () => {
    const baselineInputs = { ...BASELINE_BUSINESS_SUPPLY_INPUTS };
    const baselineOutputs = calculateBusinessSupply(baselineInputs);

    const report = generateImpactAnalysis(
      baselineInputs,
      baselineInputs,
      baselineOutputs,
      baselineOutputs
    );

    assert.equal(report.changedInputs.length, 0);
    assert.equal(report.unaffectedInputs.length, 5);
    assert.equal(report.affectedOutputs.length, 0);
    assert.equal(report.unaffectedOutputs.length, 11);
    assert.equal(report.netProfitDelta, 0);
    assert.equal(report.netProfitDeltaPercent, 0);
  });
});

describe('WhatIf Analytics - Rule-Based Analytical Insights Generation', () => {
  const baselineInputs = { ...BASELINE_BUSINESS_SUPPLY_INPUTS };
  const baselineOutputs = calculateBusinessSupply(baselineInputs);

  test('triggers operating loss critical warning when cost exceeds price', () => {
    const inputs: BusinessSupplyInputs = {
      ...baselineInputs,
      productPrice: 30,
      productionCostPerUnit: 50, // Cost > Price
    };
    const outputs = calculateBusinessSupply(inputs);

    const insights = generateAnalyticalInsights(
      inputs,
      outputs,
      baselineInputs,
      baselineOutputs
    );

    assert.ok(insights.some((i) => i.type === 'loss' && i.severity === 'critical'));
    assert.ok(insights.some((i) => i.title.includes('Operating Loss Warning')));
  });

  test('triggers production capacity bottleneck warning when demand outstrips throughput', () => {
    const inputs: BusinessSupplyInputs = {
      ...baselineInputs,
      customerDemand: 2500, // Very high demand
      productionCapacity: 1000,
    };
    const outputs = calculateBusinessSupply(inputs);

    const insights = generateAnalyticalInsights(
      inputs,
      outputs,
      baselineInputs,
      baselineOutputs
    );

    assert.ok(insights.some((i) => i.type === 'bottleneck' && i.severity === 'warning'));
    const bottleneck = insights.find((i) => i.id === 'capacity-cap');
    assert.ok(bottleneck);
    assert.ok(bottleneck.description.includes('1,300 customer orders unserved'));
  });

  test('triggers revenue-profit divergence warning when revenue expands but profit drops', () => {
    const inputs: BusinessSupplyInputs = {
      ...baselineInputs,
      customerDemand: 1500,
      productionCostPerUnit: 35, // Higher costs wipe out extra volume
    };
    const outputs = calculateBusinessSupply(inputs);

    const insights = generateAnalyticalInsights(
      inputs,
      outputs,
      baselineInputs,
      baselineOutputs
    );

    // Revenue grew (1200 sold * 50 = 60,000 vs 50,000 base), but profit dropped ($25,000 vs $34,000 base)
    assert.ok(outputs.revenue > baselineOutputs.revenue);
    assert.ok(outputs.profit < baselineOutputs.profit);
    assert.ok(insights.some((i) => i.id === 'revenue-profit-divergence'));
  });

  test('triggers low capacity utilization info when factory runs below 50%', () => {
    const inputs: BusinessSupplyInputs = {
      ...baselineInputs,
      customerDemand: 400, // Only 200 units need to be produced (20% utilization)
    };
    const outputs = calculateBusinessSupply(inputs);

    const insights = generateAnalyticalInsights(
      inputs,
      outputs,
      baselineInputs,
      baselineOutputs
    );

    assert.ok(insights.some((i) => i.id === 'low-utilization' && i.severity === 'info'));
  });

  test('reports balanced system equilibrium at baseline state', () => {
    const insights = generateAnalyticalInsights(
      baselineInputs,
      baselineOutputs,
      baselineInputs,
      baselineOutputs
    );

    assert.ok(insights.some((i) => i.id === 'equilibrium' && i.severity === 'positive'));
  });
});
