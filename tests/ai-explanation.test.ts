/**
 * WhatIf AI Explanations, Insights & Simulation Intelligence - Automated Test Suite
 *
 * Verifies M7 milestone requirements:
 * - Structured schema validation for explanation requests and responses
 * - Evidence-grounded context construction across static, time, comparison, and analytics domains
 * - Fact preservation and numerical truth grounding
 * - Recommendation conversion to actionable M6 prompts
 * - HTTP endpoint contract validation (/api/explain-simulation)
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  ExplanationResponseSchema,
  ExplainSimulationRequestSchema,
  type ExplanationResponse,
} from '../api/_lib/explanationSchemas.js';
import {
  buildStaticSimulationContext,
  buildTimeSimulationContext,
  buildScenarioComparisonContext,
  buildAnalyticsContext,
} from '../src/engine/ai/contextBuilder.js';
import {
  BASELINE_BUSINESS_SUPPLY_INPUTS,
  calculateBusinessSupply,
} from '../src/engine/businessSupply.js';
import {
  runTimeSimulation,
  DEFAULT_SIMULATION_CONFIG,
} from '../src/engine/timeline/index.js';
import { compareScenarios } from '../src/engine/scenarios/comparison.js';
import { generateAnalyticalInsights } from '../src/engine/analytics/insights.js';
import { handleExplainSimulation } from '../api/_lib/handlers/explainSimulation.js';

describe('WhatIf AI Explanations - Response Schema Validation', () => {
  it('validates a well-formed explanation response', () => {
    const validExplanation: ExplanationResponse = {
      directAnswer: 'Net profit fell by -$12,000 primarily because customer demand dropped from 1,000 to 600 units while factory capacity remained high.',
      executiveSummary: 'Demand contraction reduced sales volume by 40%, leaving manufacturing overhead unabsorbed.',
      factualGrounding: [
        { metricOrVariable: 'customerDemand', value: '600 units', role: 'Primary external driver of volume contraction' },
        { metricOrVariable: 'unitsSold', value: '600 units', role: 'Fulfillment was strictly limited by market demand' },
        { metricOrVariable: 'profit', value: '$18,000', role: 'Resulting net operating profit down from $30,000 baseline' },
      ],
      causalChain: [
        'Customer demand decreased from 1,000 to 600 units',
        'Factory scheduled production dropped to 400 units to account for 200 units of existing stock',
        'Sales revenue fell from $50,000 to $30,000 at $50/unit',
        'Net profit contracted from $30,000 to $18,000',
      ],
      insights: [
        {
          title: 'Demand-Constrained Regime',
          observation: 'The business has surplus capacity; operations are currently demand-constrained, not supply-constrained.',
          severity: 'warning',
        },
      ],
      recommendations: [
        {
          title: 'Commercial Price Stimulation',
          hypothesis: 'Lowering selling price from $50 to $45 could stimulate customer demand back above 900 units.',
          suggestedPrompt: 'Reduce product price to 45 and increase demand by 30%',
          category: 'pricing',
        },
      ],
    };

    const parseResult = ExplanationResponseSchema.safeParse(validExplanation);
    assert.equal(parseResult.success, true);
    if (parseResult.success) {
      assert.equal(parseResult.data.factualGrounding.length, 3);
      assert.equal(parseResult.data.causalChain.length, 4);
      assert.equal(parseResult.data.recommendations[0].category, 'pricing');
    }
  });

  it('rejects explanation missing directAnswer or executiveSummary', () => {
    const missingFields = {
      factualGrounding: [],
      causalChain: [],
      insights: [],
      recommendations: [],
    };

    const parseResult = ExplanationResponseSchema.safeParse(missingFields);
    assert.equal(parseResult.success, false);
  });

  it('rejects invalid insight severity value', () => {
    const invalidSeverity = {
      directAnswer: 'Valid answer',
      executiveSummary: 'Valid summary',
      factualGrounding: [],
      causalChain: [],
      insights: [
        {
          title: 'Test',
          observation: 'Test obs',
          severity: 'urgent', // Allowed: info, warning, critical
        },
      ],
      recommendations: [],
    };

    const parseResult = ExplanationResponseSchema.safeParse(invalidSeverity);
    assert.equal(parseResult.success, false);
  });

  it('rejects invalid recommendation category', () => {
    const invalidCategory = {
      directAnswer: 'Valid answer',
      executiveSummary: 'Valid summary',
      factualGrounding: [],
      causalChain: [],
      insights: [],
      recommendations: [
        {
          title: 'Test Rec',
          hypothesis: 'Hypo',
          suggestedPrompt: 'Prompt',
          category: 'speculation', // Allowed: pricing, capacity, inventory, cost, growth
        },
      ],
    };

    const parseResult = ExplanationResponseSchema.safeParse(invalidCategory);
    assert.equal(parseResult.success, false);
  });
});

describe('WhatIf AI Explanations - Evidence-Based Context Construction', () => {
  it('builds grounded static simulation context with changed input tracking', () => {
    const baselineInputs = { ...BASELINE_BUSINESS_SUPPLY_INPUTS };
    const baselineOutputs = calculateBusinessSupply(baselineInputs);

    const modifiedInputs = { ...baselineInputs, productPrice: 75, customerDemand: 1200 };
    const modifiedOutputs = calculateBusinessSupply(modifiedInputs);

    const context = buildStaticSimulationContext(
      modifiedInputs,
      modifiedOutputs,
      baselineInputs,
      baselineOutputs
    );

    assert.equal(context.contextType, 'static_simulation');
    assert.ok(context.contextTitle.includes('Static Simulation'));
    assert.equal(context.contextData.changedInputs?.length, 2);

    const priceChange = context.contextData.changedInputs?.find((c) => c.variableId === 'productPrice');
    assert.ok(priceChange);
    assert.equal(priceChange.from, 50);
    assert.equal(priceChange.to, 75);
    assert.equal(priceChange.delta, 25);

    assert.ok(context.suggestedQuestions.length >= 3);
  });

  it('builds grounded time simulation context with active period and events', () => {
    const timeResult = runTimeSimulation({
      ...DEFAULT_SIMULATION_CONFIG,
      duration: 6,
      demandGrowthRatePercent: 5.0,
    });

    const context = buildTimeSimulationContext(timeResult, 3); // Month 4

    assert.equal(context.contextType, 'time_simulation');
    assert.equal(context.contextData.activePeriodLabel, 'Month 4');
    assert.ok(context.contextData.currentOutputs);
    assert.ok(typeof context.contextData.currentOutputs.periodProfit === 'number');
    assert.ok(context.suggestedQuestions.length >= 3);
  });

  it('builds grounded scenario comparison context with metrics and takeaways', () => {
    const scenarioA = {
      id: 'scen-a',
      name: 'Scenario A: Equilibrium',
      description: 'Standard baseline',
      category: 'Baseline' as const,
      color: '#38bdf8',
      inputs: { ...BASELINE_BUSINESS_SUPPLY_INPUTS },
      isBaseline: true,
      isFavorite: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const scenarioB = {
      id: 'scen-b',
      name: 'Scenario B: High Growth',
      description: 'Expanded demand',
      category: 'Growth' as const,
      color: '#10b981',
      inputs: { ...BASELINE_BUSINESS_SUPPLY_INPUTS, customerDemand: 1500 },
      isBaseline: false,
      isFavorite: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const scenarios = [scenarioA, scenarioB];
    const comparison = compareScenarios(scenarios);

    const context = buildScenarioComparisonContext(scenarios, comparison);

    assert.equal(context.contextType, 'scenario_comparison');
    assert.equal(context.contextData.comparisonScenarios?.length, 2);
    assert.ok(context.contextData.comparisonTakeaways && context.contextData.comparisonTakeaways.length > 0);
  });

  it('builds grounded analytics context with rule-based insights', () => {
    const inputs = { ...BASELINE_BUSINESS_SUPPLY_INPUTS, productPrice: 15 }; // Trigger loss (cost $20 > price $15)
    const outputs = calculateBusinessSupply(inputs);
    const baselineOutputs = calculateBusinessSupply(BASELINE_BUSINESS_SUPPLY_INPUTS);
    const insights = generateAnalyticalInsights(inputs, outputs, BASELINE_BUSINESS_SUPPLY_INPUTS, baselineOutputs);

    const context = buildAnalyticsContext(inputs, outputs, baselineOutputs, insights);

    assert.equal(context.contextType, 'analytics');
    assert.ok(context.contextData.analyticsInsights && context.contextData.analyticsInsights.length > 0);
    assert.ok(context.contextData.analyticsInsights.some((i) => i.title.includes('Operating Loss')));
  });
});

describe('WhatIf AI Explanations - HTTP Endpoint Contract (/api/explain-simulation)', () => {
  it('returns 405 Method Not Allowed for GET request', async () => {
    const request = new Request('http://localhost:5173/api/explain-simulation', {
      method: 'GET',
    });
    const response = await handleExplainSimulation(request);
    assert.equal(response.status, 405);
  });

  it('returns 400 for malformed JSON request body', async () => {
    const request = new Request('http://localhost:5173/api/explain-simulation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: 'invalid-json{{',
    });
    const response = await handleExplainSimulation(request);
    assert.equal(response.status, 400);

    const data = await response.json() as { ok: boolean; error: { category: string } };
    assert.equal(data.ok, false);
    assert.equal(data.error.category, 'SCHEMA_VALIDATION_ERROR');
  });

  it('returns 422 for missing required question or contextType', async () => {
    const request = new Request('http://localhost:5173/api/explain-simulation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question: 'Why did profit drop?',
        // missing contextType and contextData
      }),
    });
    const response = await handleExplainSimulation(request);
    assert.equal(response.status, 422);

    const data = await response.json() as { ok: boolean; error: { category: string } };
    assert.equal(data.ok, false);
    assert.equal(data.error.category, 'SCHEMA_VALIDATION_ERROR');
  });

  it('validates request schema with ExplainSimulationRequestSchema', () => {
    const validPayload = {
      question: 'What is limiting production throughput?',
      contextType: 'static_simulation',
      contextData: {
        currentInputs: { productPrice: 50, customerDemand: 1000 },
        currentOutputs: { profit: 30000 },
      },
    };

    const parseResult = ExplainSimulationRequestSchema.safeParse(validPayload);
    assert.equal(parseResult.success, true);
  });
});
