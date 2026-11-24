/**
 * Standardized error categories and HTTP status mapping for WhatIf M0.
 */

export type ErrorCategory =
  | 'CONFIGURATION_ERROR'
  | 'AUTHENTICATION_ERROR'
  | 'MODEL_ERROR'
  | 'RATE_LIMIT_ERROR'
  | 'PROVIDER_UNAVAILABLE'
  | 'PROVIDER_TIMEOUT'
  | 'INVALID_PROVIDER_RESPONSE'
  | 'SCHEMA_VALIDATION_ERROR'
  | 'SIMULATION_VALIDATION_ERROR'
  | 'UNSUPPORTED_VARIABLE'
  | 'PAYLOAD_TOO_LARGE'
  | 'INTERNAL_ERROR';

export interface AppErrorDetails {
  category: ErrorCategory;
  message: string;
  statusCode: number;
  upstreamStatus?: number;
  details?: unknown;
}

export class AppError extends Error {
  public readonly category: ErrorCategory;
  public readonly statusCode: number;
  public readonly upstreamStatus?: number;
  public readonly details?: unknown;

  constructor(category: ErrorCategory, message: string, statusCode?: number, upstreamStatus?: number, details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.category = category;
    this.statusCode = statusCode ?? defaultStatusCodeForCategory(category);
    this.upstreamStatus = upstreamStatus;
    this.details = details;
  }
}

export function defaultStatusCodeForCategory(category: ErrorCategory): number {
  switch (category) {
    case 'AUTHENTICATION_ERROR':
      return 401;
    case 'MODEL_ERROR':
      return 400;
    case 'SCHEMA_VALIDATION_ERROR':
    case 'SIMULATION_VALIDATION_ERROR':
    case 'UNSUPPORTED_VARIABLE':
      return 422;
    case 'PAYLOAD_TOO_LARGE':
      return 413;
    case 'RATE_LIMIT_ERROR':
      return 429;
    case 'INVALID_PROVIDER_RESPONSE':
      return 502;
    case 'PROVIDER_UNAVAILABLE':
      return 503;
    case 'PROVIDER_TIMEOUT':
      return 504;
    case 'CONFIGURATION_ERROR':
    case 'INTERNAL_ERROR':
    default:
      return 500;
  }
}

export function createErrorResponse(
  category: ErrorCategory,
  message: string,
  statusCode?: number,
  upstreamStatus?: number,
  details?: unknown
): Response {
  const code = statusCode ?? defaultStatusCodeForCategory(category);
  const body = {
    ok: false,
    error: {
      category,
      message,
      statusCode: code,
      upstreamStatus: upstreamStatus ?? null,
      details: details ?? null,
      timestamp: new Date().toISOString(),
    },
  };

  return new Response(JSON.stringify(body, null, 2), {
    status: code,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, max-age=0',
    },
  });
}
