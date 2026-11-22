/**
 * Server-side configuration for WhatIf M0 API Reliability Lab.
 * Credentials are NEVER exposed to the client.
 */

// Timeout Budget Hierarchy and Rationales:
// 1. Upstream Gemini REST Timeout (UPSTREAM_TIMEOUT_MS):
//    Default: 8000ms.
//    Rationale: Real Gemini REST text generation typically completes in 1-3 seconds.
//    An 8-second cutoff catches socket hangs or cold-start freezes while remaining
//    well below backend and hosting execution limits.
//
// 2. Backend Function Execution Timeout (BACKEND_TIMEOUT_MS):
//    Default: 10000ms.
//    Rationale: Vercel standard serverless function timeout is 15 seconds.
//    A 10-second backend budget guarantees that the function can finalize logging,
//    handle timeouts gracefully, and return a structured JSON response before Vercel kills it.
//
// 3. Frontend Client Timeout (FRONTEND_TIMEOUT_MS):
//    Default: 12000ms.
//    Rationale: Gives the backend function sufficient time to report upstream timeouts
//    gracefully to the browser diagnostics panel rather than triggering a premature client abort.

export interface AppConfig {
  geminiApiKey: string | null;
  geminiBaseUrl: string;
  upstreamTimeoutMs: number;
  backendTimeoutMs: number;
  frontendTimeoutMs: number;
}

export function getConfig(): AppConfig {
  const geminiApiKey = process.env.GEMINI_API_KEY?.trim() || null;
  const geminiBaseUrl = (process.env.GEMINI_BASE_URL?.trim() || 'https://generativelanguage.googleapis.com/v1beta').replace(/\/+$/, '');

  const upstreamTimeoutMs = parsePositiveInt(process.env.UPSTREAM_TIMEOUT_MS, 8000);
  const backendTimeoutMs = parsePositiveInt(process.env.BACKEND_TIMEOUT_MS, 10000);
  const frontendTimeoutMs = parsePositiveInt(process.env.FRONTEND_TIMEOUT_MS, 12000);

  return {
    geminiApiKey,
    geminiBaseUrl,
    upstreamTimeoutMs,
    backendTimeoutMs,
    frontendTimeoutMs,
  };
}

function parsePositiveInt(val: string | undefined, defaultVal: number): number {
  if (!val) return defaultVal;
  const parsed = parseInt(val, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : defaultVal;
}

/**
 * Sanitizes any string (such as URLs, error messages, or logs)
 * to ensure that API keys or authorization headers never leak.
 */
export function sanitizeLogOutput(text: string, secret?: string | null): string {
  if (!text) return '';
  let sanitized = text;
  if (secret && secret.length > 4) {
    sanitized = sanitized.split(secret).join('[REDACTED_KEY]');
  }
  // Redact any Google API key pattern (AIza...)
  sanitized = sanitized.replace(/AIza[0-9A-Za-z\-_]{30,45}/g, '[REDACTED_KEY]');
  // Redact key query parameter if present: ?key=... or &key=...
  sanitized = sanitized.replace(/([?&]key=)[^&\s]+/gi, '$1[REDACTED_KEY]');
  // Redact x-goog-api-key header if present
  sanitized = sanitized.replace(/(x-goog-api-key:\s*)[^\r\n]+/gi, '$1[REDACTED_KEY]');
  // Redact Authorization header if present
  sanitized = sanitized.replace(/(authorization:\s*Bearer\s+)[^\r\n\s]+/gi, '$1[REDACTED_KEY]');
  return sanitized;
}
