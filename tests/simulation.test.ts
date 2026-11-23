import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateRevenue,
  applyChangesToSimulation,
  applyProposal,
  INITIAL_SIMULATION_STATE,
} from '../api/_lib/simulation.js';
import { handleSimulationTest } from '../api/_lib/handlers/simulationTest.js';
import { AppError } from '../api/_lib/errors.js';
import type { InterpretProposal } from '../api/_lib/schemas.js';

describe('Deterministic Simulation Engine - Arithmetic Proofs', () => {
  test('calculates base revenue deterministically: 500 * 100 = 50000', () => {
    const revenue = calculateRevenue(500, 100);
    assert.equal(revenue, 50000);
  });

  test('calculates updated revenue deterministically: 600 * 100 = 60000', () => {
    const revenue = calculateRevenue(600, 100);
    assert.equal(revenue, 60000);
  });

  test('throws on negative price', () => {
    assert.throws(() => calculateRevenue(-10, 100), /Invalid price/);
  });

  test('throws on negative units', () => {
    assert.throws(() => calculateRevenue(500, -5), /Invalid units/);
  });

  test('throws on non-finite number', () => {
    assert.throws(() => calculateRevenue(Number.NaN, 100), /Invalid price/);
    assert.throws(() => calculateRevenue(500, Number.POSITIVE_INFINITY), /Invalid units/);
  });
});

describe('Deterministic Simulation Engine - Capability Validation & Proposal Handoff', () => {
  test('product_price alone: successful execution', () => {
    const proposal: InterpretProposal = {
      summary: 'Increase price to 600',
      changes: [
        { variable_id: 'product_price', value: 600 },
      ],
      assumptions: ['User requested new price of 600.'],
      clarification_needed: false,
      clarification_question: '',
    };

    const result = applyProposal(proposal, INITIAL_SIMULATION_STATE);

    // Verify previous state preserved
    assert.equal(result.previousState.product_price, 500);
    assert.equal(result.previousState.revenue, 50000);

    // Verify next state calculated deterministically
    assert.equal(result.nextState.product_price, 600);
    assert.equal(result.nextState.units_sold, 100);
    assert.equal(result.nextState.revenue, 60000);

    // Verify calculation proof
    assert.equal(result.calculationProof, 'Deterministic calculation: 600 × 100 = 60000');
  });

  test('marketing_budget alone: explicit rejection with UNSUPPORTED_VARIABLE', () => {
    const proposal: InterpretProposal = {
      summary: 'Increase marketing budget to 20000',
      changes: [
        { variable_id: 'marketing_budget', value: 20000 },
      ],
      assumptions: ['User requested new marketing budget.'],
      clarification_needed: false,
      clarification_question: '',
    };

    assert.throws(
      () => applyProposal(proposal, INITIAL_SIMULATION_STATE),
      (err: unknown) => {
        assert.ok(err instanceof AppError);
        assert.equal(err.category, 'UNSUPPORTED_VARIABLE');
        assert.equal(err.statusCode, 422);
        assert.match(err.message, /marketing_budget/);
        return true;
      }
    );
  });

  test('product_price + marketing_budget: entire proposal rejected, no partial application', () => {
    const proposal: InterpretProposal = {
      summary: 'Increase price to 600 and marketing budget to 20000',
      changes: [
        { variable_id: 'product_price', value: 600 },
        { variable_id: 'marketing_budget', value: 20000 },
      ],
      assumptions: ['User requested price and marketing changes.'],
      clarification_needed: false,
      clarification_question: '',
    };

    // Entire proposal must fail: price cannot be partially applied
    assert.throws(
      () => applyProposal(proposal, INITIAL_SIMULATION_STATE),
      (err: unknown) => {
        assert.ok(err instanceof AppError);
        assert.equal(err.category, 'UNSUPPORTED_VARIABLE');
        assert.equal(err.statusCode, 422);
        assert.match(err.message, /marketing_budget/);
        return true;
      }
    );
  });

  test('unknown variable: explicit rejection', () => {
    assert.throws(
      () => applyChangesToSimulation(INITIAL_SIMULATION_STATE, [
        { variable_id: 'unknown_variable' as any, value: 123 },
      ]),
      (err: unknown) => {
        assert.ok(err instanceof AppError);
        assert.equal(err.category, 'UNSUPPORTED_VARIABLE');
        assert.equal(err.statusCode, 422);
        assert.match(err.message, /unknown_variable/);
        return true;
      }
    );
  });

  test('state remains unchanged if changes array is empty', () => {
    const result = applyChangesToSimulation(INITIAL_SIMULATION_STATE, []);
    assert.equal(result.nextState.product_price, 500);
    assert.equal(result.nextState.units_sold, 100);
    assert.equal(result.nextState.revenue, 50000);
  });
});

describe('Simulation API Handler (/api/simulation-test) - HTTP Contract Validation', () => {
  test('returns 200 OK for valid product_price proposal', async () => {
    const req = new Request('http://localhost:5173/api/simulation-test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        proposal: {
          summary: 'Increase price to 600',
          changes: [{ variable_id: 'product_price', value: 600 }],
          assumptions: [],
          clarification_needed: false,
          clarification_question: '',
        },
      }),
    });

    const res = await handleSimulationTest(req);
    assert.equal(res.status, 200);
    const data = await res.json() as any;
    assert.equal(data.ok, true);
    assert.equal(data.result.nextState.product_price, 600);
    assert.equal(data.result.nextState.revenue, 60000);
  });

  test('returns 422 with UNSUPPORTED_VARIABLE for marketing_budget alone', async () => {
    const req = new Request('http://localhost:5173/api/simulation-test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        proposal: {
          summary: 'Increase marketing budget',
          changes: [{ variable_id: 'marketing_budget', value: 20000 }],
          assumptions: [],
          clarification_needed: false,
          clarification_question: '',
        },
      }),
    });

    const res = await handleSimulationTest(req);
    assert.equal(res.status, 422);
    const data = await res.json() as any;
    assert.equal(data.ok, false);
    assert.equal(data.error.category, 'UNSUPPORTED_VARIABLE');
    assert.match(data.error.message, /marketing_budget/);
    assert.equal(data.error.details.unsupportedVariable, 'marketing_budget');
  });

  test('returns 422 with UNSUPPORTED_VARIABLE for product_price + marketing_budget (no partial application)', async () => {
    const req = new Request('http://localhost:5173/api/simulation-test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        proposal: {
          summary: 'Increase price and marketing',
          changes: [
            { variable_id: 'product_price', value: 600 },
            { variable_id: 'marketing_budget', value: 20000 },
          ],
          assumptions: [],
          clarification_needed: false,
          clarification_question: '',
        },
      }),
    });

    const res = await handleSimulationTest(req);
    assert.equal(res.status, 422);
    const data = await res.json() as any;
    assert.equal(data.ok, false);
    assert.equal(data.error.category, 'UNSUPPORTED_VARIABLE');
    assert.match(data.error.message, /marketing_budget/);
  });

  test('returns 422 with SCHEMA_VALIDATION_ERROR for unknown variable', async () => {
    const req = new Request('http://localhost:5173/api/simulation-test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        proposal: {
          summary: 'Unknown variable change',
          changes: [{ variable_id: 'totally_unsupported_id', value: 100 }],
          assumptions: [],
          clarification_needed: false,
          clarification_question: '',
        },
      }),
    });

    const res = await handleSimulationTest(req);
    assert.equal(res.status, 422);
    const data = await res.json() as any;
    assert.equal(data.ok, false);
    assert.equal(data.error.category, 'SCHEMA_VALIDATION_ERROR');
  });
});

