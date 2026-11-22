import { getConfig } from '../config.ts';

export async function handleHealth(_request: Request): Promise<Response> {
  const config = getConfig();

  const body = {
    ok: true,
    service: 'WhatIf M0 API Reliability Lab',
    timestamp: new Date().toISOString(),
    runtime: {
      nodeVersion: process.version,
      platform: process.platform,
    },
    gemini: {
      configured: Boolean(config.geminiApiKey),
      baseUrl: config.geminiBaseUrl,
      // API key value is NEVER included here or anywhere in HTTP responses
    },
    timeouts: {
      upstreamTimeoutMs: config.upstreamTimeoutMs,
      backendTimeoutMs: config.backendTimeoutMs,
      frontendTimeoutMs: config.frontendTimeoutMs,
    },
  };

  return new Response(JSON.stringify(body, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, max-age=0',
    },
  });
}
