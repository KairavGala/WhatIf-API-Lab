import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  BASELINE_BUSINESS_SUPPLY_INPUTS,
  calculateBusinessSupply,
} from '../src/engine/businessSupply.js';
import {
  loadScenarios,
  saveScenarios,
  createScenario,
  duplicateScenario,
  updateScenario,
  deleteScenario,
  toggleFavorite,
  exportScenariosJson,
  importScenariosJson,
  resetScenariosStorage,
  compareScenarios,
} from '../src/engine/scenarios/index.js';
import type { BusinessSupplyInputs } from '../src/engine/types.js';

describe('WhatIf Scenario Management - Creation, Duplication & Lifecycle', () => {
  beforeEach(() => {
    resetScenariosStorage();
  });

  test('creates a scenario from simulation input snapshot with independent state', () => {
    const liveInputs: BusinessSupplyInputs = {
      productPrice: 75,
      customerDemand: 1200,
      productionCapacity: 1000,
      productionCostPerUnit: 25,
      initialInventory: 300,
    };

    const scenario = createScenario(
      'Q3 Expansion Strategy',
      'High price target with inventory buffer',
      liveInputs,
      'Strategy',
      '#10b981'
    );

    assert.ok(scenario.id.startsWith('scenario-'));
    assert.equal(scenario.name, 'Q3 Expansion Strategy');
    assert.equal(scenario.category, 'Strategy');
    assert.equal(scenario.isBaseline, false);
    assert.equal(scenario.inputs.productPrice, 75);

    // Verify snapshot independence: mutating liveInputs must NOT change the saved scenario
    liveInputs.productPrice = 999;
    const reloaded = loadScenarios().find((s) => s.id === scenario.id)!;
    assert.equal(reloaded.inputs.productPrice, 75);
  });

  test('duplicates an existing scenario with an independent copy', () => {
    const original = createScenario(
      'Pilot Test',
      'Base assumptions',
      BASELINE_BUSINESS_SUPPLY_INPUTS,
      'Exploration'
    );

    const clone = duplicateScenario(original.id);

    assert.notEqual(clone.id, original.id);
    assert.equal(clone.name, '[Copy] Pilot Test');
    assert.equal(clone.isBaseline, false);
    assert.deepEqual(clone.inputs, original.inputs);

    // Modify clone inputs; original must remain untouched
    updateScenario(clone.id, {
      inputs: { ...clone.inputs, customerDemand: 4000 },
    });

    const refreshedOriginal = loadScenarios().find((s) => s.id === original.id)!;
    const refreshedClone = loadScenarios().find((s) => s.id === clone.id)!;

    assert.equal(refreshedOriginal.inputs.customerDemand, 1000);
    assert.equal(refreshedClone.inputs.customerDemand, 4000);
  });

  test('renames and updates an existing scenario', () => {
    const scenario = createScenario('Draft Plan', 'Initial thoughts', BASELINE_BUSINESS_SUPPLY_INPUTS);

    const updated = updateScenario(scenario.id, {
      name: 'Approved Operating Plan',
      description: 'Signed off by board',
      category: 'Approved',
    });

    assert.equal(updated.name, 'Approved Operating Plan');
    assert.equal(updated.description, 'Signed off by board');
    assert.equal(updated.category, 'Approved');

    const reloaded = loadScenarios().find((s) => s.id === scenario.id)!;
    assert.equal(reloaded.name, 'Approved Operating Plan');
  });

  test('toggles favorite status of scenarios', () => {
    const scenario = createScenario('Star Target', 'Key metric', BASELINE_BUSINESS_SUPPLY_INPUTS);
    assert.equal(scenario.isFavorite, false);

    const isFavNow = toggleFavorite(scenario.id);
    assert.equal(isFavNow, true);

    const isFavAfter = toggleFavorite(scenario.id);
    assert.equal(isFavAfter, false);
  });

  test('deletes user scenarios but strictly protects baseline scenario from deletion', () => {
    const scenario = createScenario('Temporary Test', 'Will delete', BASELINE_BUSINESS_SUPPLY_INPUTS);
    assert.ok(loadScenarios().some((s) => s.id === scenario.id));

    const deleted = deleteScenario(scenario.id);
    assert.equal(deleted, true);
    assert.ok(!loadScenarios().some((s) => s.id === scenario.id));

    // Attempt to delete protected baseline
    const baseline = loadScenarios().find((s) => s.isBaseline)!;
    assert.throws(() => deleteScenario(baseline.id), /protected and cannot be deleted/);
  });
});

describe('WhatIf Scenario Management - Persistence, Migration & Import/Export', () => {
  beforeEach(() => {
    resetScenariosStorage();
  });

  test('survives serialization and deserialization cycles', () => {
    const s1 = createScenario('Scenario A', 'Test A', { ...BASELINE_BUSINESS_SUPPLY_INPUTS, productPrice: 80 });
    const s2 = createScenario('Scenario B', 'Test B', { ...BASELINE_BUSINESS_SUPPLY_INPUTS, customerDemand: 2000 });

    const loaded = loadScenarios();
    assert.ok(loaded.some((s) => s.id === s1.id && s.inputs.productPrice === 80));
    assert.ok(loaded.some((s) => s.id === s2.id && s.inputs.customerDemand === 2000));
  });

  test('handles malformed or corrupted storage gracefully by falling back to starter presets', () => {
    // Inject corrupt JSON into storage
    saveScenarios([
      // @ts-expect-error Testing corrupted raw object
      { id: 'corrupt', invalidField: true },
    ]);

    const scenarios = loadScenarios();
    assert.ok(Array.isArray(scenarios));
    assert.ok(scenarios.length >= 1);
    // Baseline is always preserved
    assert.ok(scenarios.some((s) => s.isBaseline));
  });

  test('exports scenario data as valid versioned JSON envelope', () => {
    const exportedJson = exportScenariosJson();
    const parsed = JSON.parse(exportedJson);

    assert.equal(parsed.version, 1);
    assert.equal(parsed.app, 'WhatIf');
    assert.equal(parsed.domain, 'Business & Supply');
    assert.ok(Array.isArray(parsed.scenarios));
    assert.ok(parsed.scenarios.length >= 1);
  });

  test('imports valid JSON scenarios and assigns non-colliding IDs', () => {
    const sampleEnvelope = {
      version: 1,
      app: 'WhatIf',
      scenarios: [
        {
          id: 'imported-test-1',
          name: 'Imported Partner Plan',
          description: 'Exported from external model',
          category: 'Partner',
          isBaseline: false,
          inputs: {
            productPrice: 65,
            customerDemand: 1500,
            productionCapacity: 1200,
            productionCostPerUnit: 22,
            initialInventory: 150,
          },
        },
      ],
    };

    const result = importScenariosJson(JSON.stringify(sampleEnvelope));
    assert.equal(result.errors.length, 0);
    assert.equal(result.imported.length, 1);
    assert.equal(result.imported[0].name, 'Imported Partner Plan');

    // Verify imported scenario appears in storage
    const all = loadScenarios();
    assert.ok(all.some((s) => s.name === 'Imported Partner Plan' && s.inputs.productPrice === 65));
  });

  test('rejects imported scenarios with negative or invalid inputs', () => {
    const invalidEnvelope = {
      version: 1,
      scenarios: [
        {
          id: 'bad-1',
          name: 'Bad Price Scenario',
          inputs: {
            ...BASELINE_BUSINESS_SUPPLY_INPUTS,
            productPrice: -50, // Negative price
          },
        },
      ],
    };

    const result = importScenariosJson(JSON.stringify(invalidEnvelope));
    assert.ok(result.errors.length > 0);
    assert.equal(result.imported.length, 0);
    assert.ok(result.errors[0].includes('non-negative'));
  });
});

describe('WhatIf Scenario Management - Side-by-Side Comparison Workspace', () => {
  beforeEach(() => {
    resetScenariosStorage();
  });

  test('compares 2 scenarios deterministically with best/worst highlights', () => {
    const s1 = createScenario('High Price Model', 'Price 80', { ...BASELINE_BUSINESS_SUPPLY_INPUTS, productPrice: 80 });
    const s2 = createScenario('Discount Model', 'Price 30', { ...BASELINE_BUSINESS_SUPPLY_INPUTS, productPrice: 30 });

    const result = compareScenarios([s1, s2]);

    assert.equal(result.targets.length, 2);
    assert.equal(result.inputRows.length, 5);
    assert.equal(result.outputRows.length, 9);

    // High Price Model should be best profit
    const profitRow = result.outputRows.find((r) => r.id === 'profit')!;
    assert.equal(profitRow.bestScenarioId, s1.id);
    assert.equal(profitRow.worstScenarioId, s2.id);
    assert.ok(profitRow.spread > 0);

    // Outputs match deterministic engine results exactly
    const expectedS1Profit = calculateBusinessSupply(s1.inputs as BusinessSupplyInputs).profit;
    const expectedS2Profit = calculateBusinessSupply(s2.inputs as BusinessSupplyInputs).profit;
    assert.equal(result.targets[0].outputs.profit, expectedS1Profit);
    assert.equal(result.targets[1].outputs.profit, expectedS2Profit);

    // Takeaways generated
    assert.ok(result.takeaways.length >= 1);
  });

  test('compares 3 and 4 scenarios side-by-side', () => {
    const s1 = createScenario('Base', '', { ...BASELINE_BUSINESS_SUPPLY_INPUTS });
    const s2 = createScenario('High Demand', '', { ...BASELINE_BUSINESS_SUPPLY_INPUTS, customerDemand: 2500 });
    const s3 = createScenario('High Cost', '', { ...BASELINE_BUSINESS_SUPPLY_INPUTS, productionCostPerUnit: 40 });
    const s4 = createScenario('Low Capacity', '', { ...BASELINE_BUSINESS_SUPPLY_INPUTS, productionCapacity: 400 });

    // 3 Scenarios
    const result3 = compareScenarios([s1, s2, s3]);
    assert.equal(result3.targets.length, 3);
    assert.ok(result3.takeaways.length >= 1);

    // 4 Scenarios
    const result4 = compareScenarios([s1, s2, s3, s4]);
    assert.equal(result4.targets.length, 4);

    // Unmet demand should flag High Demand or Low Capacity
    const unmetRow = result4.outputRows.find((r) => r.id === 'unmetDemand')!;
    assert.ok(unmetRow.worstScenarioId !== null);
  });

  test('enforces scenario count constraints (between 2 and 4)', () => {
    const s1 = createScenario('Solo', '', BASELINE_BUSINESS_SUPPLY_INPUTS);

    // Less than 2
    assert.throws(() => compareScenarios([s1]), /at least 2 scenarios/);

    // More than 4
    const s2 = createScenario('S2', '', BASELINE_BUSINESS_SUPPLY_INPUTS);
    const s3 = createScenario('S3', '', BASELINE_BUSINESS_SUPPLY_INPUTS);
    const s4 = createScenario('S4', '', BASELINE_BUSINESS_SUPPLY_INPUTS);
    const s5 = createScenario('S5', '', BASELINE_BUSINESS_SUPPLY_INPUTS);

    assert.throws(() => compareScenarios([s1, s2, s3, s4, s5]), /maximum of 4 scenarios/);
  });
});
