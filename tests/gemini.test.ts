import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  mapUpstreamError,
  GEMINI_PROPOSAL_RESPONSE_SCHEMA,
} from '../api/_lib/gemini.js';
import { sanitizeLogOutput } from '../api/_lib/config.js';

describe('Gemini Provider - Error Categorization', () => {
  test('maps 401/403 to AUTHENTICATION_ERROR', () => {
    const err = mapUpstreamError(401, '{"error":{"message":"API_KEY_INVALID"}}', 'secret_key_123');
    assert.equal(err.category, 'AUTHENTICATION_ERROR');
    assert.equal(err.statusCode, 401);
    assert.equal(err.upstreamStatus, 401);
  });

  test('maps 404 to MODEL_ERROR', () => {
    const err = mapUpstreamError(404, '{"error":{"message":"models/not-found is not found"}}');
    assert.equal(err.category, 'MODEL_ERROR');
    assert.equal(err.statusCode, 400);
    assert.equal(err.upstreamStatus, 404);
  });

  test('maps 429 to RATE_LIMIT_ERROR', () => {
    const err = mapUpstreamError(429, '{"error":{"message":"Resource exhausted"}}');
    assert.equal(err.category, 'RATE_LIMIT_ERROR');
    assert.equal(err.statusCode, 429);
  });

  test('maps 503 to PROVIDER_UNAVAILABLE', () => {
    const err = mapUpstreamError(503, '{"error":{"message":"The model is overloaded"}}');
    assert.equal(err.category, 'PROVIDER_UNAVAILABLE');
    assert.equal(err.statusCode, 503);
  });

  test('maps 504 to PROVIDER_TIMEOUT', () => {
    const err = mapUpstreamError(504, 'Gateway Timeout');
    assert.equal(err.category, 'PROVIDER_TIMEOUT');
    assert.equal(err.statusCode, 504);
  });
});

describe('Security & Sanitization', () => {
  test('redacts secret keys from error strings and query parameters', () => {
    const fakeKey = 'AIzaSySecretApiKey123456';
    const rawError = `Request failed: https://generativelanguage.googleapis.com/v1beta/models?key=${fakeKey} with key ${fakeKey}`;

    const sanitized = sanitizeLogOutput(rawError, fakeKey);
    assert.ok(!sanitized.includes(fakeKey));
    assert.ok(sanitized.includes('[REDACTED_KEY]'));
  });

  test('redacts AIza Google API keys without explicit secret argument', () => {
    const rawError = 'Failed with AIzaSyD9876543210zyxwvutsrqponmlkjihg in trace';
    const sanitized = sanitizeLogOutput(rawError);
    assert.ok(!sanitized.includes('AIzaSyD9876543210zyxwvutsrqponmlkjihg'));
    assert.ok(sanitized.includes('[REDACTED_KEY]'));
  });

  test('redacts authorization headers and x-goog-api-key', () => {
    const raw = 'Headers: x-goog-api-key: secret123\nauthorization: Bearer token456';
    const sanitized = sanitizeLogOutput(raw);
    assert.ok(!sanitized.includes('secret123'));
    assert.ok(!sanitized.includes('token456'));
  });

  test('validates GEMINI_PROPOSAL_RESPONSE_SCHEMA OpenAPI definition', () => {
    assert.equal(GEMINI_PROPOSAL_RESPONSE_SCHEMA.type, 'OBJECT');
    assert.ok('summary' in GEMINI_PROPOSAL_RESPONSE_SCHEMA.properties);
    assert.ok('changes' in GEMINI_PROPOSAL_RESPONSE_SCHEMA.properties);
    assert.ok('assumptions' in GEMINI_PROPOSAL_RESPONSE_SCHEMA.properties);
    assert.ok('clarification_needed' in GEMINI_PROPOSAL_RESPONSE_SCHEMA.properties);
    assert.ok('clarification_question' in GEMINI_PROPOSAL_RESPONSE_SCHEMA.properties);
    assert.deepEqual(GEMINI_PROPOSAL_RESPONSE_SCHEMA.required, [
      'summary',
      'changes',
      'assumptions',
      'clarification_needed',
      'clarification_question',
    ]);
  });
});
