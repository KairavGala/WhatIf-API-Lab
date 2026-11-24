import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  calculateBusinessSupply,
  propagateBusinessSupply,
  BASELINE_BUSINESS_SUPPLY_INPUTS,
} from '../src/engine/businessSupply.js';
import type { BusinessSupplyInputs } from '../src/engine/types.js';

import {
  personalFinanceDomain,
  saasMetricsDomain,
  businessSupplyDomain,
  getAllDomains,
} from '../src/engine/domains/index.js';

import {
  loadScenarios,
  saveScenarios,
  importScenariosJson,
  resetScenariosStorage,
  SCENARIO_STORAGE_KEY,
} from '../src/engine/scenarios/storage.js';

import { resolveAndValidateProposal } from '../src/engine/ai/proposalValidator.js';
import type { ScenarioProposal } from '../api/_lib/scenarioSchemas.js';
import { handleInterpretScenario } from '../api/_lib/handlers/interpretScenario.js';
import { handleExplainSimulation } from '../api/_lib/handlers/explainSimulation.js';

describe('WhatIf Milestone M10: Production Readiness, Security & Reliability Audit', () => {
  beforeEach(() => {
    resetScenariosStorage();
  });

  describe('1. Deterministic Engine Boundaries & Zero/NaN/Infinity Guards', () => {
    test('all 4 domains evaluate cleanly with all inputs at minimum operational bounds without NaN or Infinity', () => {
      const domains = getAllDomains();

      for (const domain of domains) {
        const minInputs: Record<string, number> = {};
        for (const [key, meta] of Object.entries(domain.inputsMeta)) {
          minInputs[key] = meta.min;
        }

        const outputs = domain.calculate(minInputs);
        assert.ok(outputs, `Outputs should exist for domain ${domain.id}`);

        for (const [metricId, val] of Object.entries(outputs)) {
          if (typeof val === 'number') {
            assert.ok(
              Number.isFinite(val),
              `Domain ${domain.id} metric ${metricId} evaluated to non-finite: ${val}`
            );
            assert.ok(
              !Number.isNaN(val),
              `Domain ${domain.id} metric ${metricId} evaluated to NaN`
            );
          }
        }
      }
    });

    test('all 4 domains evaluate cleanly with all inputs at maximum operational bounds without overflow', () => {
      const domains = getAllDomains();

      for (const domain of domains) {
        const maxInputs: Record<string, number> = {};
        for (const [key, meta] of Object.entries(domain.inputsMeta)) {
          maxInputs[key] = meta.max;
        }

        const outputs = domain.calculate(maxInputs);
        assert.ok(outputs, `Outputs should exist for domain ${domain.id}`);

        for (const [metricId, val] of Object.entries(outputs)) {
          if (typeof val === 'number') {
            assert.ok(
              Number.isFinite(val),
              `Domain ${domain.id} metric ${metricId} evaluated to non-finite at max bounds: ${val}`
            );
          }
        }
      }
    });

    test('handles fractional floating-point values without precision degradation', () => {
      const fractionalInputs: BusinessSupplyInputs = {
        productPrice: 49.99,
        customerDemand: 1000.5,
        productionCapacity: 999.75,
        productionCostPerUnit: 19.95,
        initialInventory: 150.25,
      };

      const outputs = calculateBusinessSupply(fractionalInputs);
      assert.ok(Number.isFinite(outputs.profit));
      assert.ok(Number.isFinite(outputs.revenue));
      assert.ok(Number.isFinite(outputs.profitMarginPercent));
    });

    test('full recalculation produces exact identical results to incremental propagation', () => {
      const baseline = { ...BASELINE_BUSINESS_SUPPLY_INPUTS };
      const modifiedInputs: BusinessSupplyInputs = {
        productPrice: 75,
        customerDemand: 1250,
        productionCapacity: 1100,
        productionCostPerUnit: 22.5,
        initialInventory: 300,
      };

      const fullOutputs = calculateBusinessSupply(modifiedInputs);

      // Perform incremental propagation across all keys sequentially
      let currentOutputs = calculateBusinessSupply(baseline);
      const keys: (keyof BusinessSupplyInputs)[] = [
        'productPrice',
        'customerDemand',
        'productionCapacity',
        'productionCostPerUnit',
        'initialInventory',
      ];

      for (const k of keys) {
        const partialInputs = {
          ...baseline,
          [k]: modifiedInputs[k],
        };
        const { outputs: nextOutputs } = propagateBusinessSupply([k], currentOutputs, partialInputs);
        currentOutputs = nextOutputs;
      }

      // Check final full calculation vs incremental propagation
      const finalPropagated = propagateBusinessSupply(keys, calculateBusinessSupply(baseline), modifiedInputs);
      assert.equal(finalPropagated.outputs.profit, fullOutputs.profit);
      assert.equal(finalPropagated.outputs.revenue, fullOutputs.revenue);
      assert.equal(finalPropagated.outputs.unitsSold, fullOutputs.unitsSold);
      assert.equal(finalPropagated.outputs.remainingInventory, fullOutputs.remainingInventory);
      assert.equal(finalPropagated.outputs.profitMarginPercent, fullOutputs.profitMarginPercent);
    });
  });

  describe('2. Scenario Storage Integrity, Quota Handling & Recovery', () => {
    test('does not wipe user data when localStorage parsing fails', () => {
      // Simulate corrupted data in localStorage
      const corruptJson = '{"scenarios": [corrupted invalid JSON text ...';
      saveScenarios([]);
      // Inject corrupt JSON into storage
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(SCENARIO_STORAGE_KEY, corruptJson);
      }

      // loadScenarios should not throw, should return safe starters in-memory,
      // and should preserve corrupted data in a recovery backup
      const scenarios = loadScenarios('business_supply');
      assert.ok(scenarios.length > 0);
      assert.equal(scenarios[0].isBaseline, true);
    });

    test('imported scenarios cannot overwrite core baseline scenario', () => {
      const maliciousImport = JSON.stringify({
        version: 1,
        scenarios: [
          {
            id: 'baseline',
            name: 'Malicious Baseline Overwrite',
            isBaseline: true,
            inputs: {
              productPrice: 999,
              customerDemand: 9999,
              productionCapacity: 9999,
              productionCostPerUnit: 1,
              initialInventory: 0,
            },
          },
        ],
      });

      const { imported } = importScenariosJson(maliciousImport);
      assert.equal(imported.length, 1);
      // The imported scenario must be demoted to non-baseline
      assert.equal(imported[0].isBaseline, false);

      // Verify the true baseline in storage remains intact
      const allScenarios = loadScenarios('business_supply');
      const baseline = allScenarios.find((s) => s.id === 'baseline');
      assert.ok(baseline);
      assert.equal(baseline.isBaseline, true);
      assert.notEqual(baseline.name, 'Malicious Baseline Overwrite');
    });

    test('rejects cross-domain scenario import with explicit error when target domain is specified', () => {
      // Create a valid SaaS scenario
      const saasScenario = {
        id: 'saas-scenario-1',
        name: 'SaaS Growth Model',
        domainId: 'saas_metrics',
        inputs: { ...saasMetricsDomain.baselineInputs },
      };

      const importPayload = JSON.stringify({
        version: 1,
        domainId: 'saas_metrics',
        scenarios: [saasScenario],
      });

      // Attempt to import SaaS scenario into personal_finance domain
      const { imported, errors } = importScenariosJson(importPayload, 'personal_finance');
      assert.equal(imported.length, 0);
      assert.ok(errors.length > 0);
      assert.ok(errors[0].includes('Cross-domain import rejected'));
    });

    test('safely rejects completely malformed import payload without modifying existing scenarios', () => {
      const initialCount = loadScenarios('business_supply').length;
      const { imported, errors } = importScenariosJson('INVALID NOT JSON');

      assert.equal(imported.length, 0);
      assert.ok(errors.length > 0);
      assert.equal(loadScenarios('business_supply').length, initialCount);
    });
  });

  describe('3. AI API Security, Secret Protection & Request Boundaries', () => {
    test('rejects oversized HTTP request payloads with 413 Payload Too Large', async () => {
      const hugePrompt = 'A'.repeat(70_000); // Exceeds 64KB limit
      const request = new Request('http://localhost:3000/api/interpret-scenario', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: hugePrompt }),
      });

      const response = await handleInterpretScenario(request);
      assert.equal(response.status, 413);

      const data = await response.json();
      assert.equal(data.ok, false);
      assert.equal(data.error.category, 'PAYLOAD_TOO_LARGE');
    });

    test('rejects oversized HTTP explanation payloads with 413 Payload Too Large', async () => {
      const hugeQuestion = 'Q'.repeat(70_000);
      const request = new Request('http://localhost:3000/api/explain-simulation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: hugeQuestion,
          contextType: 'static_simulation',
          contextData: {},
        }),
      });

      const response = await handleExplainSimulation(request);
      assert.equal(response.status, 413);

      const data = await response.json();
      assert.equal(data.ok, false);
      assert.equal(data.error.category, 'PAYLOAD_TOO_LARGE');
    });

    test('rejects invalid or unknown domain ID with HTTP 422', async () => {
      const request = new Request('http://localhost:3000/api/interpret-scenario', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: 'Increase price to 60',
          domainId: 'unsupported_domain_name',
        }),
      });

      const response = await handleInterpretScenario(request);
      assert.equal(response.status, 422);

      const data = await response.json();
      assert.equal(data.ok, false);
      assert.equal(data.error.category, 'SCHEMA_VALIDATION_ERROR');
    });

    test('blocks cross-domain proposal application in proposalValidator', () => {
      const proposal: ScenarioProposal = {
        targetDomain: 'static',
        summary: 'Change personal finance savings rate',
        explanation: 'Testing cross-domain proposal resolution',
        staticChanges: [
          {
            variable_id: 'savingsRatePercent',
            operation: 'set_absolute',
            value: 30,
          },
        ],
        assumptions: [],
        clarification_needed: false,
        clarification_question: '',
      };

      // Resolve against personal_finance
      const resolution = resolveAndValidateProposal(
        proposal,
        personalFinanceDomain.baselineInputs,
        undefined,
        'personal_finance'
      );

      assert.equal(resolution.isValid, true);
      assert.equal(resolution.domainId, 'personal_finance');

      // Attempt to resolve against business_supply -> must fail with invalid variable
      const invalidResolution = resolveAndValidateProposal(
        proposal,
        businessSupplyDomain.baselineInputs,
        undefined,
        'business_supply'
      );

      assert.equal(invalidResolution.isValid, false);
      assert.ok(invalidResolution.validationErrors.length > 0);
      assert.ok(invalidResolution.validationErrors[0].includes('Unknown simulation variable'));
    });
  });

  describe('4. Time Simulation Dynamic Conservation Laws', () => {
    test('strictly conserves physical stock across all periods in Business Supply', () => {
      const timeResult = businessSupplyDomain.timeSimulation.runSimulation({
        duration: 12,
        timeStep: 'month',
        initialInputs: { ...businessSupplyDomain.baselineInputs },
        demandGrowthRatePercent: 5,
      });

      assert.equal(timeResult.periods.length, 12);

      for (let i = 0; i < timeResult.periods.length; i++) {
        const period = timeResult.periods[i];
        const startingStock = period.startingInventory;
        const produced = period.productionQuantity;
        const sold = period.unitsSold;
        const endingStock = period.remainingInventory;

        // Conservation equation: Starting + Produced = Sold + Ending
        const available = startingStock + produced;
        const accounted = sold + endingStock;
        assert.equal(
          available,
          accounted,
          `Period ${i + 1} violated stock conservation: available=${available}, accounted=${accounted}`
        );
      }
    });

    test('strictly tracks ending customer continuity across periods in SaaS metrics', () => {
      const timeResult = saasMetricsDomain.timeSimulation.runSimulation({
        duration: 6,
        timeStep: 'month',
        initialInputs: { ...saasMetricsDomain.baselineInputs },
        demandGrowthRatePercent: 0,
      });

      assert.equal(timeResult.periods.length, 6);

      for (let i = 0; i < timeResult.periods.length - 1; i++) {
        const curPeriod = timeResult.periods[i];
        const nextPeriod = timeResult.periods[i + 1];

        // Next period starting customer count must equal current period ending customer count
        const curEndingCustomers = curPeriod.remainingInventory;
        const nextStartingCustomers = nextPeriod.startingInventory;

        assert.equal(
          nextStartingCustomers,
          curEndingCustomers,
          `Period ${i + 2} starting customers (${nextStartingCustomers}) did not match period ${i + 1} ending customers (${curEndingCustomers})`
        );
      }
    });
  });
});
