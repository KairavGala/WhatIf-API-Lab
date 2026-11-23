import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateRevenue,
  applyChangesToSimulation,
  applyProposal,
  INITIAL_SIMULATION_STATE,
} from '../api/_lib/simulation.js';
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

describe('Deterministic Simulation Engine - Proposal Handoff', () => {
  test('applies validated AI proposal cleanly to simulation state', () => {
    // Conceptual flow:
    // User: "Increase the product price to 600 and increase marketing budget to 20000"
    // Gemini proposed: { product_price: 600, marketing_budget: 20000 }
    // Handoff to deterministic engine:
    const proposal: InterpretProposal = {
      summary: 'Increase price to 600',
      changes: [
        { variable_id: 'product_price', value: 600 },
        { variable_id: 'marketing_budget', value: 20000 },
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

  test('state remains unchanged if changes array is empty', () => {
    const result = applyChangesToSimulation(INITIAL_SIMULATION_STATE, []);
    assert.equal(result.nextState.product_price, 500);
    assert.equal(result.nextState.units_sold, 100);
    assert.equal(result.nextState.revenue, 50000);
  });
});
