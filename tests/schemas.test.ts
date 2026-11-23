import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  InterpretProposalSchema,
  ProposedChangeSchema,
} from '../api/_lib/schemas.js';

describe('Schema Validation - Positive Tests', () => {
  test('validates standard well-formed proposal', () => {
    const validProposal = {
      summary: 'Proposed price increase and marketing expansion',
      changes: [
        { variable_id: 'product_price', value: 600 },
        { variable_id: 'marketing_budget', value: 20000 },
      ],
      assumptions: ['User intends to increase price by 100 units.'],
      clarification_needed: false,
      clarification_question: '',
    };

    const result = InterpretProposalSchema.safeParse(validProposal);
    assert.equal(result.success, true);
    if (result.success) {
      assert.equal(result.data.changes.length, 2);
      assert.equal(result.data.changes[0].value, 600);
    }
  });

  test('validates proposal with empty changes array (no variables changed)', () => {
    const proposalWithNoChanges = {
      summary: 'No changes requested',
      changes: [],
      assumptions: [],
      clarification_needed: true,
      clarification_question: 'Which variable would you like to update?',
    };

    const result = InterpretProposalSchema.safeParse(proposalWithNoChanges);
    assert.equal(result.success, true);
  });
});

describe('Schema Validation - Negative Failure Tests', () => {
  test('rejects unknown variable identifier', () => {
    const invalidChange = {
      variable_id: 'unknown_inventory_stock',
      value: 100,
    };

    const result = ProposedChangeSchema.safeParse(invalidChange);
    assert.equal(result.success, false);
    if (!result.success) {
      const issue = result.error.issues[0];
      assert.match(issue.message, /Invalid variable_id/);
    }
  });

  test('rejects duplicate variable_id in changes array', () => {
    const duplicateProposal = {
      summary: 'Conflicting pricing instructions',
      changes: [
        { variable_id: 'product_price', value: 600 },
        { variable_id: 'product_price', value: 700 }, // Duplicate!
      ],
      assumptions: [],
      clarification_needed: false,
      clarification_question: '',
    };

    const result = InterpretProposalSchema.safeParse(duplicateProposal);
    assert.equal(result.success, false);
    if (!result.success) {
      const issue = result.error.issues[0];
      assert.match(issue.message, /Duplicate variable_id/);
    }
  });

  test('rejects negative numbers for variable values', () => {
    const negativeChange = {
      variable_id: 'product_price',
      value: -50,
    };

    const result = ProposedChangeSchema.safeParse(negativeChange);
    assert.equal(result.success, false);
    if (!result.success) {
      const issue = result.error.issues[0];
      assert.match(issue.message, /non-negative/);
    }
  });

  test('rejects non-finite number (NaN or Infinity)', () => {
    const nanChange = {
      variable_id: 'product_price',
      value: Number.NaN,
    };

    const result = ProposedChangeSchema.safeParse(nanChange);
    assert.equal(result.success, false);
  });

  test('rejects string values (no silent coercion)', () => {
    const stringValueChange = {
      variable_id: 'product_price',
      value: '600', // string instead of number
    };

    const result = ProposedChangeSchema.safeParse(stringValueChange);
    assert.equal(result.success, false);
    if (!result.success) {
      assert.equal(result.error.issues[0].code, 'invalid_type');
    }
  });

  test('rejects unexpected null values in required fields', () => {
    const nullSummaryProposal = {
      summary: null,
      changes: [],
      assumptions: [],
      clarification_needed: false,
      clarification_question: '',
    };

    const result = InterpretProposalSchema.safeParse(nullSummaryProposal);
    assert.equal(result.success, false);
  });

  test('rejects empty summary string', () => {
    const emptySummary = {
      summary: '',
      changes: [],
      assumptions: [],
      clarification_needed: false,
      clarification_question: '',
    };

    const result = InterpretProposalSchema.safeParse(emptySummary);
    assert.equal(result.success, false);
  });

  test('rejects missing required fields', () => {
    const missingFields = {
      summary: 'Partial proposal',
      // missing changes, assumptions, clarification_needed, clarification_question
    };

    const result = InterpretProposalSchema.safeParse(missingFields);
    assert.equal(result.success, false);
    if (!result.success) {
      assert.ok(result.error.issues.length >= 3);
    }
  });

  test('rejects unknown extraneous properties (strict mode)', () => {
    const extraPropertyProposal = {
      summary: 'Extra fields included',
      changes: [],
      assumptions: [],
      clarification_needed: false,
      clarification_question: '',
      unauthorized_extra_field: 'hacker_payload',
    };

    const result = InterpretProposalSchema.safeParse(extraPropertyProposal);
    assert.equal(result.success, false);
    if (!result.success) {
      assert.equal(result.error.issues[0].code, 'unrecognized_keys');
    }
  });
});
