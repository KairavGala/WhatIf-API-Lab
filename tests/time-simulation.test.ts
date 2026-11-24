/**
 * WhatIf Time-Based Simulation Engine - Automated Test Suite
 *
 * Verifies M5 multi-period simulation engine:
 * - Dynamic state evolution across time steps
 * - Inventory carryover and strict physical conservation equations
 * - Capacity constraints and fulfillment boundaries
 * - Cumulative financial tracking and summary metrics
 * - Compounded growth, scheduled shocks, and policy models
 * - Deterministic reproducibility and config validation
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  runTimeSimulation,
  validateSimulationConfig,
  getPeriodTransition,
  DEFAULT_SIMULATION_CONFIG,
  TIME_SIMULATION_PRESETS,
  type SimulationRunConfig,
} from '../src/engine/timeline/index.js';

describe('WhatIf Time Simulation - Multi-Period Calculations & Physical Conservation', () => {
  it('generates the exact requested number of periods with sequential indices', () => {
    const config: SimulationRunConfig = {
      ...DEFAULT_SIMULATION_CONFIG,
      duration: 12,
      timeStep: 'month',
    };

    const result = runTimeSimulation(config);
    assert.equal(result.periods.length, 12);
    assert.equal(result.summary.totalPeriods, 12);

    result.periods.forEach((period, idx) => {
      assert.equal(period.periodIndex, idx);
      assert.equal(period.periodLabel, `Month ${idx + 1}`);
    });
  });

  it('strictly carries over ending inventory to subsequent starting inventory', () => {
    const config: SimulationRunConfig = {
      ...DEFAULT_SIMULATION_CONFIG,
      duration: 6,
      demandGrowthRatePercent: 2.0,
    };

    const result = runTimeSimulation(config);

    // Period 0 starts with configured initial inventory
    assert.equal(result.periods[0].startingInventory, config.initialInputs.initialInventory);

    // Period t starting inventory must exactly equal period t-1 ending inventory
    for (let t = 1; t < result.periods.length; t++) {
      const prevEnding = result.periods[t - 1].remainingInventory;
      const currStarting = result.periods[t].startingInventory;
      assert.equal(
        currStarting,
        prevEnding,
        `Period ${t} starting inventory (${currStarting}) must match Period ${t - 1} ending inventory (${prevEnding})`
      );
    }
  });

  it('guarantees exact physical stock conservation for every period', () => {
    const config: SimulationRunConfig = {
      ...DEFAULT_SIMULATION_CONFIG,
      duration: 12,
      demandGrowthRatePercent: 5.0, // Aggressive growth causing stockout
    };

    const result = runTimeSimulation(config);

    result.periods.forEach((period) => {
      // 1. Available supply must strictly equal starting inventory + production quantity
      assert.equal(
        period.totalAvailableSupply,
        period.startingInventory + period.productionQuantity,
        `Period ${period.periodIndex}: totalAvailableSupply conservation failed`
      );

      // 2. Ending inventory must strictly equal totalAvailableSupply - unitsSold
      assert.equal(
        period.remainingInventory,
        period.totalAvailableSupply - period.unitsSold,
        `Period ${period.periodIndex}: remainingInventory conservation failed`
      );

      // 3. Ending inventory can NEVER be negative
      assert.ok(
        period.remainingInventory >= 0,
        `Period ${period.periodIndex}: remainingInventory is negative (${period.remainingInventory})`
      );

      // 4. Units sold cannot exceed customer demand or total available supply
      assert.ok(period.unitsSold <= period.customerDemand);
      assert.ok(period.unitsSold <= period.totalAvailableSupply);

      // 5. Unmet demand accounting
      assert.equal(
        period.unmetDemand,
        Math.max(0, period.customerDemand - period.totalAvailableSupply)
      );
    });
  });

  it('enforces production capacity constraints in all periods', () => {
    const config: SimulationRunConfig = {
      ...DEFAULT_SIMULATION_CONFIG,
      duration: 6,
      initialInputs: {
        ...DEFAULT_SIMULATION_CONFIG.initialInputs,
        customerDemand: 2500, // Very high demand
        productionCapacity: 800, // Strict capacity
      },
    };

    const result = runTimeSimulation(config);

    result.periods.forEach((period) => {
      // Actual production must never exceed factory capacity
      assert.ok(
        period.productionQuantity <= period.inputs.productionCapacity,
        `Period ${period.periodIndex}: production quantity (${period.productionQuantity}) exceeded capacity (${period.inputs.productionCapacity})`
      );
      assert.equal(period.capacityUtilizationPercent, 100);
      assert.ok(period.isBottleneck);
      assert.ok(period.isStockout);
    });
  });
});

describe('WhatIf Time Simulation - Cumulative Financials & Holding Costs', () => {
  it('correctly calculates period financials and accumulates monotonically', () => {
    const config: SimulationRunConfig = {
      ...DEFAULT_SIMULATION_CONFIG,
      duration: 4,
      holdingCostPerUnit: 1.0, // $1 per unsold unit per period
    };

    const result = runTimeSimulation(config);

    let expectedCumRevenue = 0;
    let expectedCumCost = 0;
    let expectedCumProfit = 0;
    let expectedCumSold = 0;

    result.periods.forEach((period) => {
      // Period financial checks
      const expectedRevenue = Math.round(period.unitsSold * period.inputs.productPrice * 100) / 100;
      assert.equal(period.periodRevenue, expectedRevenue);

      const expectedProdCost = Math.round(period.productionQuantity * period.inputs.productionCostPerUnit * 100) / 100;
      assert.equal(period.periodProductionCost, expectedProdCost);

      const expectedHoldingCost = Math.round(period.remainingInventory * (config.holdingCostPerUnit ?? 0) * 100) / 100;
      assert.equal(period.periodHoldingCost, expectedHoldingCost);

      const expectedTotalCost = Math.round((expectedProdCost + expectedHoldingCost) * 100) / 100;
      assert.equal(period.periodTotalCost, expectedTotalCost);

      const expectedProfit = Math.round((expectedRevenue - expectedTotalCost) * 100) / 100;
      assert.equal(period.periodProfit, expectedProfit);

      // Cumulative checks
      expectedCumRevenue = Math.round((expectedCumRevenue + expectedRevenue) * 100) / 100;
      expectedCumCost = Math.round((expectedCumCost + expectedTotalCost) * 100) / 100;
      expectedCumProfit = Math.round((expectedCumProfit + expectedProfit) * 100) / 100;
      expectedCumSold += period.unitsSold;

      assert.equal(period.cumulativeRevenue, expectedCumRevenue);
      assert.equal(period.cumulativeCost, expectedCumCost);
      assert.equal(period.cumulativeProfit, expectedCumProfit);
      assert.equal(period.cumulativeUnitsSold, expectedCumSold);
    });

    // Final summary matches period T-1 cumulative values
    const last = result.periods[result.periods.length - 1];
    assert.equal(result.summary.totalRevenue, last.cumulativeRevenue);
    assert.equal(result.summary.totalCost, last.cumulativeCost);
    assert.equal(result.summary.totalProfit, last.cumulativeProfit);
    assert.equal(result.summary.totalUnitsSold, last.cumulativeUnitsSold);
    assert.equal(result.summary.endingInventory, last.remainingInventory);
  });
});

describe('WhatIf Time Simulation - Scheduled Shocks & Growth Trajectories', () => {
  it('applies compounded demand growth across periods', () => {
    const config: SimulationRunConfig = {
      ...DEFAULT_SIMULATION_CONFIG,
      duration: 4,
      demandGrowthRatePercent: 10, // +10% per month
      initialInputs: {
        ...DEFAULT_SIMULATION_CONFIG.initialInputs,
        customerDemand: 1000,
      },
    };

    const result = runTimeSimulation(config);

    // Period 0: 1000 * 1.10^0 = 1000
    assert.equal(result.periods[0].customerDemand, 1000);
    // Period 1: 1000 * 1.10^1 = 1100
    assert.equal(result.periods[1].customerDemand, 1100);
    // Period 2: 1000 * 1.10^2 = 1210
    assert.equal(result.periods[2].customerDemand, 1210);
    // Period 3: 1000 * 1.10^3 = 1331
    assert.equal(result.periods[3].customerDemand, 1331);
  });

  it('applies scheduled shocks during designated periods and reverts afterwards', () => {
    const config: SimulationRunConfig = {
      ...DEFAULT_SIMULATION_CONFIG,
      duration: 6,
      shocks: [
        {
          id: 'capacity-cut',
          periodIndex: 2, // Month 3
          durationPeriods: 2, // Active in period 2 and 3
          label: 'Temporary Maintenance',
          description: 'Factory capacity reduced to 400',
          target: 'productionCapacity',
          type: 'override',
          value: 400,
        },
      ],
    };

    const result = runTimeSimulation(config);

    // Period 0 & 1: Baseline capacity (1000)
    assert.equal(result.periods[0].inputs.productionCapacity, 1000);
    assert.equal(result.periods[1].inputs.productionCapacity, 1000);

    // Period 2 & 3: Shock active (400)
    assert.equal(result.periods[2].inputs.productionCapacity, 400);
    assert.equal(result.periods[3].inputs.productionCapacity, 400);
    assert.ok(result.periods[2].events.some((e) => e.title.includes('Temporary Maintenance')));
    assert.ok(result.periods[3].events.some((e) => e.title.includes('Temporary Maintenance')));

    // Period 4 & 5: Shock expired, reverts to baseline (1000)
    assert.equal(result.periods[4].inputs.productionCapacity, 1000);
    assert.equal(result.periods[5].inputs.productionCapacity, 1000);
  });
});

describe('WhatIf Time Simulation - Determinism, Transitions & Integrity', () => {
  it('yields byte-for-byte identical results for multiple runs with identical inputs', () => {
    const preset = TIME_SIMULATION_PRESETS[1]; // Rapid Growth Preset
    const run1 = runTimeSimulation(preset.config);
    const run2 = runTimeSimulation(preset.config);

    assert.deepEqual(run1, run2);
    assert.equal(JSON.stringify(run1), JSON.stringify(run2));
  });

  it('correctly calculates state transitions between periods', () => {
    const result = runTimeSimulation(DEFAULT_SIMULATION_CONFIG);

    const transition = getPeriodTransition(result.periods, 1);
    assert.ok(transition);
    assert.equal(transition.fromPeriod, 0);
    assert.equal(transition.toPeriod, 1);
    assert.ok(typeof transition.summary === 'string');

    // Index 0 or out of bounds returns null
    assert.equal(getPeriodTransition(result.periods, 0), null);
    assert.equal(getPeriodTransition(result.periods, 999), null);
  });

  it('rejects invalid or out-of-range simulation configurations', () => {
    // Duration <= 0
    assert.throws(() => {
      validateSimulationConfig({ duration: 0 });
    }, /duration must be an integer between 1 and 120/);

    // Duration > 120
    assert.throws(() => {
      validateSimulationConfig({ duration: 150 });
    }, /duration must be an integer between 1 and 120/);

    // Invalid timeStep
    assert.throws(() => {
      // @ts-expect-error Testing invalid runtime input
      validateSimulationConfig({ timeStep: 'decade' });
    }, /Invalid timeStep/);

    // Invalid shock
    assert.throws(() => {
      validateSimulationConfig({
        shocks: [
          // @ts-expect-error Testing invalid runtime input
          { label: 'bad', periodIndex: -1, value: 10, target: 'customerDemand', type: 'override' },
        ],
      });
    }, /periodIndex must be a non-negative integer/);
  });
});
