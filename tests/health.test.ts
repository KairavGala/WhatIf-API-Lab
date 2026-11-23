import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { handleHealth } from '../api/_lib/handlers/health.js';

describe('Health Handler', () => {
  test('returns 200 OK with valid health structure and no secret leaks', async () => {
    const request = new Request('http://localhost:5173/api/health', { method: 'GET' });
    const response = await handleHealth(request);

    assert.equal(response.status, 200);
    assert.equal(response.headers.get('Content-Type'), 'application/json; charset=utf-8');

    const data = await response.json() as {
      ok: boolean;
      service: string;
      runtime: { nodeVersion: string; platform: string };
      gemini: { configured: boolean; baseUrl: string };
      timeouts: { upstreamTimeoutMs: number; backendTimeoutMs: number; frontendTimeoutMs: number };
    };

    assert.equal(data.ok, true);
    assert.equal(data.service, 'WhatIf M0 API Reliability Lab');
    assert.ok(typeof data.runtime.nodeVersion === 'string');
    assert.ok(typeof data.gemini.configured === 'boolean');
    assert.ok(data.timeouts.upstreamTimeoutMs > 0);
    assert.ok(data.timeouts.backendTimeoutMs > 0);
    assert.ok(data.timeouts.frontendTimeoutMs > 0);

    // Verify secrets are strictly absent from response
    const rawText = JSON.stringify(data);
    assert.ok(!rawText.includes('AIzaSy'));
    assert.ok(!rawText.includes('key='));
    assert.ok(!('geminiApiKey' in (data.gemini as Record<string, unknown>)));
  });

  test('reports CONFIGURATION_ERROR safely when GEMINI_API_KEY is not configured', async () => {
    // Ensure GEMINI_API_KEY is absent
    const originalKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    try {
      const { handleModels } = await import('../api/_lib/handlers/models.js');
      const req = new Request('http://localhost:5173/api/models', { method: 'GET' });
      const res = await handleModels(req);

      assert.equal(res.status, 500);
      const json = await res.json() as { ok: boolean; error: { category: string; message: string } };
      assert.equal(json.ok, false);
      assert.equal(json.error.category, 'CONFIGURATION_ERROR');
      assert.match(json.error.message, /GEMINI_API_KEY is not configured/);
    } finally {
      if (originalKey !== undefined) {
        process.env.GEMINI_API_KEY = originalKey;
      }
    }
  });
});
