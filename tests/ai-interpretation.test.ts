/**
 * WhatIf AI-Powered Natural Language Scenario Interpretation - Automated Test Suite
 *
 * Verifies M6 milestone requirements:
 * - Strict schema validation for AI scenario proposals
 * - Rejection of unknown variables and unsupported operations
 * - Deterministic client-side resolution of relative/percentage changes
 * - Downstream dependency impact identification
 * - Time simulation parameter and scheduled shock translation
 * - Human-in-the-loop isolation (pure resolution without mutation)
 * - HTTP endpoint contract validation (/api/interpret-scenario)
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  ScenarioProposalSchema,
} from '../api/_lib/scenarioSchemas.js';
import {
  resolveAndValidateProposal,
  type ProposalResolutionResult,
} from '../src/engine/ai/proposalValidator.js';
import {
  BASELINE_BUSINESS_SUPPLY_INPUTS,
} from '../src/engine/businessSupply.js';
import { handleInterpretScenario } from '../api/_lib/handlers/interpretScenario.js';

describe('WhatIf AI Interpretation - Scenario Proposal Schema Validation', () => {
  it('validates a well-formed static scenario proposal', () => {
    const validProposal = {
      targetDomain: 'static',
      summary: 'Increase product price to $75 and expand demand by 15%',
      explanation: 'Evaluating elasticity and gross revenue response to higher pricing.',
      staticChanges: [
        { variable_id: 'productPrice', operation: 'set_absolute', value: 75 },
        { variable_id: 'customerDemand', operation: 'percentage_delta', value: 15 },
      ],
      assumptions: ['Capacity remains unchanged at baseline throughput.'],
      clarification_needed: false,
      clarification_question: '',
    };

    const parseResult = ScenarioProposalSchema.safeParse(validProposal);
    assert.equal(parseResult.success, true);
    if (parseResult.success) {
      assert.equal(parseResult.data.staticChanges.length, 2);
      assert.equal(parseResult.data.staticChanges[0].variable_id, 'productPrice');
      assert.equal(parseResult.data.staticChanges[0].value, 75);
    }
  });

  it('validates a time-based multi-period proposal with shocks', () => {
    const timeProposal = {
      targetDomain: 'time_series',
      summary: 'Simulate 12-month trajectory with 4% monthly demand growth and maintenance shock',
      explanation: 'Tests facility capacity limits and buffer inventory exhaustion.',
      staticChanges: [],
      timeSimulation: {
        duration: 12,
        timeStep: 'month',
        demandGrowthRatePercent: 4.0,
        capacityGrowthRatePercent: 0,
        holdingCostPerUnit: 0.5,
        shocks: [
          {
            periodIndex: 2, // Month 3
            durationPeriods: 2, // Months 3 & 4
            target: 'productionCapacity',
            type: 'override',
            value: 500,
            label: 'Scheduled Plant Overhaul',
            description: 'Factory capacity reduced by 50% for scheduled maintenance.',
          },
        ],
      },
      assumptions: ['Demand growth compounds monthly.'],
      clarification_needed: false,
      clarification_question: '',
    };

    const parseResult = ScenarioProposalSchema.safeParse(timeProposal);
    assert.equal(parseResult.success, true);
    if (parseResult.success) {
      assert.equal(parseResult.data.timeSimulation?.duration, 12);
      assert.equal(parseResult.data.timeSimulation?.shocks?.length, 1);
    }
  });

  it('validates an ambiguous request requiring user clarification', () => {
    const ambiguousProposal = {
      targetDomain: 'static',
      summary: 'Ambiguous request for operational expansion',
      explanation: 'User did not specify whether to increase capacity or demand.',
      staticChanges: [],
      assumptions: [],
      clarification_needed: true,
      clarification_question: 'Would you like to increase customer demand or factory throughput capacity?',
    };

    const parseResult = ScenarioProposalSchema.safeParse(ambiguousProposal);
    assert.equal(parseResult.success, true);
    if (parseResult.success) {
      assert.equal(parseResult.data.clarification_needed, true);
      assert.ok(parseResult.data.clarification_question.length > 0);
    }
  });

  it('rejects unknown variable identifiers strictly', () => {
    const invalidProposal = {
      targetDomain: 'static',
      summary: 'Invalid variable proposal',
      explanation: '',
      staticChanges: [
        { variable_id: 'marketing_budget', operation: 'set_absolute', value: 5000 },
      ],
      assumptions: [],
      clarification_needed: false,
      clarification_question: '',
    };

    const parseResult = ScenarioProposalSchema.safeParse(invalidProposal);
    assert.equal(parseResult.success, false);
    if (!parseResult.success) {
      const issues = parseResult.error.issues;
      assert.ok(issues.some((i) => i.message.includes('Invalid variable_id')));
    }
  });

  it('rejects duplicate variable_id modifications in staticChanges', () => {
    const duplicateProposal = {
      targetDomain: 'static',
      summary: 'Duplicate variable modification',
      explanation: '',
      staticChanges: [
        { variable_id: 'productPrice', operation: 'set_absolute', value: 60 },
        { variable_id: 'productPrice', operation: 'value_delta', value: 10 },
      ],
      assumptions: [],
      clarification_needed: false,
      clarification_question: '',
    };

    const parseResult = ScenarioProposalSchema.safeParse(duplicateProposal);
    assert.equal(parseResult.success, false);
    if (!parseResult.success) {
      assert.ok(parseResult.error.issues.some((i) => i.message.includes('Duplicate variable_id')));
    }
  });

  it('rejects invalid time shock configurations', () => {
    const invalidShockProposal = {
      targetDomain: 'time_series',
      summary: 'Invalid shock',
      explanation: '',
      staticChanges: [],
      timeSimulation: {
        duration: 12,
        shocks: [
          {
            periodIndex: -1, // Invalid negative index
            durationPeriods: 0, // Invalid duration
            target: 'customerDemand',
            type: 'override',
            value: 500,
            label: 'Bad Shock',
            description: '',
          },
        ],
      },
      assumptions: [],
      clarification_needed: false,
      clarification_question: '',
    };

    const parseResult = ScenarioProposalSchema.safeParse(invalidShockProposal);
    assert.equal(parseResult.success, false);
  });
});

describe('WhatIf AI Interpretation - Deterministic Proposal Resolution & Human Approval', () => {
  it('resolves absolute, percentage, and value delta changes deterministically', () => {
    const currentInputs = { ...BASELINE_BUSINESS_SUPPLY_INPUTS }; // price: 50, demand: 1000, capacity: 1000

    const proposal = {
      targetDomain: 'static' as const,
      summary: 'Price hike and demand expansion',
      explanation: '',
      staticChanges: [
        { variable_id: 'productPrice', operation: 'set_absolute' as const, value: 75 },
        { variable_id: 'customerDemand', operation: 'percentage_delta' as const, value: 20 }, // 1000 * 1.2 = 1200
        { variable_id: 'productionCapacity', operation: 'value_delta' as const, value: -200 }, // 1000 - 200 = 800
      ],
      assumptions: [],
      clarification_needed: false,
      clarification_question: '',
    };

    const resolution: ProposalResolutionResult = resolveAndValidateProposal(proposal, currentInputs);

    assert.equal(resolution.isValid, true);
    assert.ok(resolution.staticResolution);

    const resolved = resolution.staticResolution.resolvedInputs;
    assert.equal(resolved.productPrice, 75);
    assert.equal(resolved.customerDemand, 1200);
    assert.equal(resolved.productionCapacity, 800);

    // Current inputs must remain unmutated (purity guarantee)
    assert.equal(currentInputs.productPrice, 50);
    assert.equal(currentInputs.customerDemand, 1000);
  });

  it('accurately identifies downstream affected nodes using the dependency graph', () => {
    const currentInputs = { ...BASELINE_BUSINESS_SUPPLY_INPUTS };

    const proposal = {
      targetDomain: 'static' as const,
      summary: 'Change price only',
      explanation: '',
      staticChanges: [
        { variable_id: 'productPrice', operation: 'set_absolute' as const, value: 65 },
      ],
      assumptions: [],
      clarification_needed: false,
      clarification_question: '',
    };

    const resolution = resolveAndValidateProposal(proposal, currentInputs);
    assert.equal(resolution.isValid, true);
    assert.ok(resolution.staticResolution);

    const priceDiff = resolution.staticResolution.diffs.find((d) => d.variableId === 'productPrice');
    assert.ok(priceDiff);
    assert.equal(priceDiff.proposedValue, 65);

    // Changing price affects revenue, profit, and profit margin (not unit volumes)
    const affectedIds = priceDiff.affectedMetrics.map((m) => m.id);
    assert.ok(affectedIds.includes('revenue'));
    assert.ok(affectedIds.includes('profit'));
    assert.ok(affectedIds.includes('profitMarginPercent'));
    assert.ok(!affectedIds.includes('productionQuantity')); // Price does not affect factory scheduling
  });

  it('rejects out-of-boundary proposed values', () => {
    const currentInputs = { ...BASELINE_BUSINESS_SUPPLY_INPUTS };

    const outOfBoundsProposal = {
      targetDomain: 'static' as const,
      summary: 'Extreme price increase',
      explanation: '',
      staticChanges: [
        { variable_id: 'productPrice', operation: 'set_absolute' as const, value: 99999 }, // Max is 500
      ],
      assumptions: [],
      clarification_needed: false,
      clarification_question: '',
    };

    const resolution = resolveAndValidateProposal(outOfBoundsProposal, currentInputs);
    assert.equal(resolution.isValid, false);
    assert.ok(resolution.validationErrors.some((e) => e.includes('exceeds maximum allowed')));
  });

  it('resolves time simulation assumptions into a validated configuration', () => {
    const currentInputs = { ...BASELINE_BUSINESS_SUPPLY_INPUTS };

    const timeProposal = {
      targetDomain: 'time_series' as const,
      summary: '24-week simulation with 2% weekly growth',
      explanation: '',
      staticChanges: [],
      timeSimulation: {
        duration: 24,
        timeStep: 'week' as const,
        demandGrowthRatePercent: 2.0,
        holdingCostPerUnit: 0.25,
        shocks: [],
      },
      assumptions: [],
      clarification_needed: false,
      clarification_question: '',
    };

    const resolution = resolveAndValidateProposal(timeProposal, currentInputs);
    assert.equal(resolution.isValid, true);
    assert.ok(resolution.timeResolution);
    assert.equal(resolution.timeResolution.resolvedConfig.duration, 24);
    assert.equal(resolution.timeResolution.resolvedConfig.timeStep, 'week');
    assert.equal(resolution.timeResolution.resolvedConfig.demandGrowthRatePercent, 2.0);
  });
});

describe('WhatIf AI Interpretation - HTTP Endpoint Contract (/api/interpret-scenario)', () => {
  it('returns 405 Method Not Allowed for GET request', async () => {
    const request = new Request('http://localhost:5173/api/interpret-scenario', {
      method: 'GET',
    });
    const response = await handleInterpretScenario(request);
    assert.equal(response.status, 405);
  });

  it('returns 400 for malformed JSON request body', async () => {
    const request = new Request('http://localhost:5173/api/interpret-scenario', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: 'this is {not valid json}',
    });
    const response = await handleInterpretScenario(request);
    assert.equal(response.status, 400);

    const data = await response.json() as { ok: boolean; error: { category: string } };
    assert.equal(data.ok, false);
    assert.equal(data.error.category, 'SCHEMA_VALIDATION_ERROR');
  });

  it('returns 422 for missing required prompt field', async () => {
    const request = new Request('http://localhost:5173/api/interpret-scenario', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    const response = await handleInterpretScenario(request);
    assert.equal(response.status, 422);

    const data = await response.json() as { ok: boolean; error: { category: string } };
    assert.equal(data.ok, false);
    assert.equal(data.error.category, 'SCHEMA_VALIDATION_ERROR');
  });
});
