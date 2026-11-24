import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  BASELINE_BUSINESS_SUPPLY_INPUTS,
  calculateBusinessSupply,
  propagateBusinessSupply,
  validateBusinessSupplyInputs,
  computeOutputsDiff,
} from '../src/engine/businessSupply.js';
import type { BusinessSupplyInputs } from '../src/engine/types.js';

describe('WhatIf Business & Supply Engine - Baseline Calculations', () => {
  test('calculates exact baseline outputs correctly with M2 dependency engine', () => {
    const outputs = calculateBusinessSupply(BASELINE_BUSINESS_SUPPLY_INPUTS);

    // Initial: 200, Demand: 1000, Capacity: 1000
    // Net demand to produce = 1000 - 200 = 800 units
    // Actual production quantity = min(1000, 800) = 800 units
    assert.equal(outputs.productionQuantity, 800);

    // Total available supply = 200 + 800 = 1000 units
    assert.equal(outputs.totalAvailableInventory, 1000);

    // Demand: 1000, Available: 1000 => Sold: 1000
    assert.equal(outputs.unitsSold, 1000);
    assert.equal(outputs.unmetDemand, 0);

    // Remaining inventory = 1000 - 1000 = 0
    assert.equal(outputs.remainingInventory, 0);

    // Revenue: 1000 * $50 = $50,000
    assert.equal(outputs.revenue, 50000);

    // Production Cost: 800 produced units * $20 = $16,000 (Never pay for unproduced capacity)
    assert.equal(outputs.productionCost, 16000);
    assert.equal(outputs.totalCost, 16000);

    // Net Profit: $50,000 - $16,000 = $34,000
    assert.equal(outputs.profit, 34000);

    // Margin: 34000 / 50000 = 68.0%
    assert.equal(outputs.profitMarginPercent, 68.0);

    // Capacity utilization: 800 / 1000 = 80.0%
    assert.equal(outputs.capacityUtilizationPercent, 80.0);

    // Deterministic arithmetic proof contains all required steps
    assert.ok(outputs.calculationProof.length >= 6);
  });
});

describe('WhatIf Business & Supply Engine - Price and Demand Changes', () => {
  test('increasing price increases revenue and profit without affecting unit volumes', () => {
    const inputs: BusinessSupplyInputs = {
      ...BASELINE_BUSINESS_SUPPLY_INPUTS,
      productPrice: 75,
    };
    const outputs = calculateBusinessSupply(inputs);

    assert.equal(outputs.productionQuantity, 800);
    assert.equal(outputs.unitsSold, 1000);
    assert.equal(outputs.revenue, 75000);
    assert.equal(outputs.totalCost, 16000);
    assert.equal(outputs.profit, 59000);
    assert.equal(outputs.remainingInventory, 0);
    assert.equal(outputs.profitMarginPercent, 78.7);
  });

  test('dropping demand below available supply reduces scheduled production and prevents excess cost', () => {
    const inputs: BusinessSupplyInputs = {
      ...BASELINE_BUSINESS_SUPPLY_INPUTS,
      customerDemand: 400,
    };
    const outputs = calculateBusinessSupply(inputs);

    // Net demand = 400 - 200 = 200 units produced
    assert.equal(outputs.productionQuantity, 200);
    assert.equal(outputs.totalAvailableInventory, 400);
    assert.equal(outputs.unitsSold, 400);
    assert.equal(outputs.unmetDemand, 0);
    assert.equal(outputs.remainingInventory, 0);
    assert.equal(outputs.revenue, 20000);
    // Cost is paid only for the 200 units produced = $4,000
    assert.equal(outputs.totalCost, 4000);
    assert.equal(outputs.profit, 16000);
    assert.equal(outputs.capacityUtilizationPercent, 20.0);
  });

  test('demand below initial inventory results in zero production and preserves stock', () => {
    const inputs: BusinessSupplyInputs = {
      ...BASELINE_BUSINESS_SUPPLY_INPUTS,
      customerDemand: 100, // Initial inventory is 200
    };
    const outputs = calculateBusinessSupply(inputs);

    assert.equal(outputs.productionQuantity, 0);
    assert.equal(outputs.totalAvailableInventory, 200);
    assert.equal(outputs.unitsSold, 100);
    assert.equal(outputs.remainingInventory, 100);
    assert.equal(outputs.productionCost, 0);
    assert.equal(outputs.revenue, 5000);
    assert.equal(outputs.profit, 5000);
  });
});

describe('WhatIf Business & Supply Engine - Production & Inventory Constraints', () => {
  test('units sold is strictly capped by production capacity + inventory when demand is high', () => {
    const inputs: BusinessSupplyInputs = {
      productPrice: 50,
      customerDemand: 3000, // Very high demand
      productionCapacity: 800,
      productionCostPerUnit: 20,
      initialInventory: 100,
    };
    const outputs = calculateBusinessSupply(inputs);

    // Net demand is 2900, but capacity is capped at 800
    assert.equal(outputs.productionQuantity, 800);
    assert.equal(outputs.totalAvailableInventory, 900);
    // Sold capped at 900, despite 3000 demand
    assert.equal(outputs.unitsSold, 900);
    assert.ok(outputs.unitsSold <= inputs.customerDemand);
    assert.ok(outputs.unitsSold <= outputs.totalAvailableInventory);
    assert.equal(outputs.unmetDemand, 2100);
    assert.equal(outputs.remainingInventory, 0);
    assert.equal(outputs.capacityUtilizationPercent, 100.0);
    assert.equal(outputs.totalCost, 16000);
    assert.equal(outputs.revenue, 45000);
    assert.equal(outputs.profit, 29000);
  });

  test('zero capacity results in zero production cost and sales drawn strictly from inventory', () => {
    const inputs: BusinessSupplyInputs = {
      productPrice: 50,
      customerDemand: 500,
      productionCapacity: 0,
      productionCostPerUnit: 20,
      initialInventory: 300,
    };
    const outputs = calculateBusinessSupply(inputs);

    assert.equal(outputs.productionQuantity, 0);
    assert.equal(outputs.totalAvailableInventory, 300);
    assert.equal(outputs.unitsSold, 300);
    assert.equal(outputs.unmetDemand, 200);
    assert.equal(outputs.remainingInventory, 0);
    assert.equal(outputs.productionCost, 0);
    assert.equal(outputs.revenue, 15000);
    assert.equal(outputs.profit, 15000);
  });

  test('zero initial inventory means total available is strictly equal to production quantity', () => {
    const inputs: BusinessSupplyInputs = {
      ...BASELINE_BUSINESS_SUPPLY_INPUTS,
      initialInventory: 0,
      customerDemand: 1500,
      productionCapacity: 1000,
    };
    const outputs = calculateBusinessSupply(inputs);

    assert.equal(outputs.productionQuantity, 1000);
    assert.equal(outputs.totalAvailableInventory, 1000);
    assert.equal(outputs.unitsSold, 1000);
    assert.equal(outputs.unmetDemand, 500);
    assert.equal(outputs.remainingInventory, 0);
  });

  test('remaining inventory is never negative', () => {
    const inputs: BusinessSupplyInputs = {
      ...BASELINE_BUSINESS_SUPPLY_INPUTS,
      customerDemand: 999999,
    };
    const outputs = calculateBusinessSupply(inputs);

    assert.ok(outputs.remainingInventory >= 0);
    assert.equal(outputs.remainingInventory, 0);
  });
});

describe('WhatIf Business & Supply Engine - Profit and Cost Calculations', () => {
  test('higher cost per unit shrinks profit and can trigger an operating loss', () => {
    const inputs: BusinessSupplyInputs = {
      ...BASELINE_BUSINESS_SUPPLY_INPUTS,
      productPrice: 50,
      productionCostPerUnit: 70, // Cost exceeds price
    };
    const outputs = calculateBusinessSupply(inputs);

    // 800 produced * $70 = $56,000 cost vs $50,000 revenue
    assert.equal(outputs.revenue, 50000);
    assert.equal(outputs.totalCost, 56000);
    assert.equal(outputs.profit, -6000); // Loss
    assert.equal(outputs.profitMarginPercent, -12.0);
  });

  test('zero demand results in zero production, zero cost, and zero loss', () => {
    const inputs: BusinessSupplyInputs = {
      ...BASELINE_BUSINESS_SUPPLY_INPUTS,
      customerDemand: 0,
    };
    const outputs = calculateBusinessSupply(inputs);

    // With 0 demand and 200 initial stock, 0 units are produced
    assert.equal(outputs.productionQuantity, 0);
    assert.equal(outputs.unitsSold, 0);
    assert.equal(outputs.revenue, 0);
    assert.equal(outputs.totalCost, 0); // No production cost incurred!
    assert.equal(outputs.profit, 0);
    assert.equal(outputs.remainingInventory, 200); // Starting inventory preserved
  });
});

describe('WhatIf Business & Supply Engine - Incremental Live Propagation', () => {
  test('propagateBusinessSupply recalculates affected nodes and preserves unaffected nodes', () => {
    const baselineOutputs = calculateBusinessSupply(BASELINE_BUSINESS_SUPPLY_INPUTS);

    // Change only product price
    const newInputs: BusinessSupplyInputs = {
      ...BASELINE_BUSINESS_SUPPLY_INPUTS,
      productPrice: 80,
    };

    const { outputs, propagation } = propagateBusinessSupply(
      ['productPrice'],
      baselineOutputs,
      newInputs
    );

    // Only revenue, profit, profitMarginPercent are recalculated
    assert.ok(propagation.recalculatedNodeIds.includes('revenue'));
    assert.ok(propagation.recalculatedNodeIds.includes('profit'));
    assert.ok(propagation.recalculatedNodeIds.includes('profitMarginPercent'));

    // Operational nodes are NOT recalculated
    assert.ok(!propagation.recalculatedNodeIds.includes('productionQuantity'));
    assert.ok(!propagation.recalculatedNodeIds.includes('totalCost'));
    assert.ok(!propagation.recalculatedNodeIds.includes('unitsSold'));

    // Values verified
    assert.equal(outputs.revenue, 80000);
    assert.equal(outputs.totalCost, 16000); // Preserved
    assert.equal(outputs.profit, 64000);
  });
});

describe('WhatIf Business & Supply Engine - Input Validation', () => {
  test('rejects negative numbers for all variables', () => {
    assert.throws(() => validateBusinessSupplyInputs({ ...BASELINE_BUSINESS_SUPPLY_INPUTS, productPrice: -5 }), /non-negative/);
    assert.throws(() => validateBusinessSupplyInputs({ ...BASELINE_BUSINESS_SUPPLY_INPUTS, customerDemand: -1 }), /non-negative/);
    assert.throws(() => validateBusinessSupplyInputs({ ...BASELINE_BUSINESS_SUPPLY_INPUTS, productionCapacity: -10 }), /non-negative/);
    assert.throws(() => validateBusinessSupplyInputs({ ...BASELINE_BUSINESS_SUPPLY_INPUTS, productionCostPerUnit: -1 }), /non-negative/);
    assert.throws(() => validateBusinessSupplyInputs({ ...BASELINE_BUSINESS_SUPPLY_INPUTS, initialInventory: -50 }), /non-negative/);
  });

  test('rejects non-finite numbers (NaN and Infinity)', () => {
    assert.throws(() => validateBusinessSupplyInputs({ ...BASELINE_BUSINESS_SUPPLY_INPUTS, productPrice: Number.NaN }), /finite number/);
    assert.throws(() => validateBusinessSupplyInputs({ ...BASELINE_BUSINESS_SUPPLY_INPUTS, customerDemand: Number.POSITIVE_INFINITY }), /finite number/);
  });

  test('rejects missing or null fields', () => {
    assert.throws(() => validateBusinessSupplyInputs({ productPrice: 50 }), /Missing required input/);
  });
});

describe('WhatIf Business & Supply Engine - Reset & Diff Behaviour', () => {
  test('resetting to baseline yields zero delta on all metrics', () => {
    const baselineOutputs = calculateBusinessSupply(BASELINE_BUSINESS_SUPPLY_INPUTS);
    const diff = computeOutputsDiff(baselineOutputs, baselineOutputs);

    assert.equal(diff.profit.delta, 0);
    assert.equal(diff.profit.direction, 'unchanged');
    assert.equal(diff.revenue.delta, 0);
    assert.equal(diff.totalCost.delta, 0);
    assert.equal(diff.unitsSold.delta, 0);
    assert.equal(diff.remainingInventory.delta, 0);
    assert.equal(diff.productionQuantity.delta, 0);
  });

  test('properly categorizes direction and beneficial polarity', () => {
    const baselineOutputs = calculateBusinessSupply(BASELINE_BUSINESS_SUPPLY_INPUTS);
    const modifiedOutputs = calculateBusinessSupply({
      ...BASELINE_BUSINESS_SUPPLY_INPUTS,
      productPrice: 60, // Higher price
      productionCostPerUnit: 25, // Higher cost
    });
    const diff = computeOutputsDiff(modifiedOutputs, baselineOutputs);

    // Profit increased: beneficial
    assert.equal(diff.profit.direction, 'increased');
    assert.equal(diff.profit.isBeneficial, true);

    // Cost increased: not beneficial
    assert.equal(diff.totalCost.direction, 'increased');
    assert.equal(diff.totalCost.isBeneficial, false);
  });
});
