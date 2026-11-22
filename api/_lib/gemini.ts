/**
 * Native REST Client for Google Gemini API.
 * Uses standard fetch with explicit timeouts, headers authentication,
 * and strict error categorization.
 */

import { getConfig, sanitizeLogOutput } from './config.ts';
import { AppError } from './errors.ts';

export interface GeminiModelInfo {
  name: string;
  version: string;
  displayName: string;
  description: string;
  inputTokenLimit?: number;
  outputTokenLimit?: number;
  supportedGenerationMethods?: string[];
}

export interface GenerationResult {
  text: string;
  rawResponse: unknown;
  model: string;
  durationMs: number;
}

/**
 * Standard structured output schema for Gemini responseSchema.
 * Kept intentionally simple and compatible with Gemini's OpenAPI subset.
 */
export const GEMINI_PROPOSAL_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    summary: {
      type: 'STRING',
      description: 'Concise summary of the proposed changes',
    },
    changes: {
      type: 'ARRAY',
      description: 'List of proposed variable changes',
      items: {
        type: 'OBJECT',
        properties: {
          variable_id: {
            type: 'STRING',
            description: 'Identifier of the variable to change (e.g. product_price, marketing_budget)',
          },
          value: {
            type: 'NUMBER',
            description: 'New numeric value for the variable',
          },
        },
        required: ['variable_id', 'value'],
      },
    },
    assumptions: {
      type: 'ARRAY',
      description: 'Assumptions made when interpreting the request',
      items: {
        type: 'STRING',
      },
    },
    clarification_needed: {
      type: 'BOOLEAN',
      description: 'Whether further clarification from the user is required',
    },
    clarification_question: {
      type: 'STRING',
      description: 'Clarification question to present to user if clarification_needed is true, or empty string',
    },
  },
  required: ['summary', 'changes', 'assumptions', 'clarification_needed', 'clarification_question'],
};

/**
 * Maps upstream HTTP statuses and errors to standardized AppError.
 */
export function mapUpstreamError(status: number, responseText: string, secret?: string | null): AppError {
  const sanitized = sanitizeLogOutput(responseText, secret);
  let parsedMessage = sanitized;
  try {
    const json = JSON.parse(responseText);
    if (json.error?.message) {
      parsedMessage = sanitizeLogOutput(json.error.message, secret);
    }
  } catch {
    // Keep raw sanitized text if not JSON
  }

  if (status === 400) {
    return new AppError('MODEL_ERROR', `Gemini API rejected request: ${parsedMessage}`, 400, status);
  }
  if (status === 401 || status === 403) {
    return new AppError('AUTHENTICATION_ERROR', 'Gemini API authentication failed. Check your API key.', 401, status);
  }
  if (status === 404) {
    return new AppError('MODEL_ERROR', `Gemini model not found: ${parsedMessage}`, 400, status);
  }
  if (status === 429) {
    return new AppError('RATE_LIMIT_ERROR', `Gemini API rate limit exceeded: ${parsedMessage}`, 429, status);
  }
  if (status === 503) {
    return new AppError('PROVIDER_UNAVAILABLE', `Gemini API temporarily unavailable: ${parsedMessage}`, 503, status);
  }
  if (status === 504) {
    return new AppError('PROVIDER_TIMEOUT', `Gemini upstream timeout: ${parsedMessage}`, 504, status);
  }

  return new AppError(
    'INVALID_PROVIDER_RESPONSE',
    `Gemini API returned error ${status}: ${parsedMessage}`,
    502,
    status
  );
}

/**
 * List available models using native REST.
 */
export async function listGeminiModels(clientSignal?: AbortSignal): Promise<{ models: GeminiModelInfo[]; durationMs: number }> {
  const config = getConfig();
  if (!config.geminiApiKey) {
    throw new AppError('CONFIGURATION_ERROR', 'GEMINI_API_KEY is not configured on the server.', 500);
  }

  const url = `${config.geminiBaseUrl}/models`;
  const startTime = Date.now();

  const timeoutSignal = AbortSignal.timeout(config.upstreamTimeoutMs);
  const combinedSignal = clientSignal ? AbortSignal.any([clientSignal, timeoutSignal]) : timeoutSignal;

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'x-goog-api-key': config.geminiApiKey,
        'Accept': 'application/json',
      },
      signal: combinedSignal,
    });

    const durationMs = Date.now() - startTime;

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw mapUpstreamError(res.status, errText, config.geminiApiKey);
    }

    const data = await res.json() as { models?: GeminiModelInfo[] };
    return {
      models: data.models || [],
      durationMs,
    };
  } catch (err: unknown) {
    if (err instanceof AppError) throw err;
    if ((err as Error)?.name === 'TimeoutError') {
      throw new AppError('PROVIDER_TIMEOUT', `Gemini API model listing timed out after ${config.upstreamTimeoutMs}ms`, 504);
    }
    if ((err as Error)?.name === 'AbortError') {
      throw new AppError('INTERNAL_ERROR', 'Request aborted by client', 499);
    }
    throw new AppError('PROVIDER_UNAVAILABLE', `Network error contacting Gemini API: ${(err as Error)?.message}`, 503);
  }
}

/**
 * Generates plain text using native REST.
 */
export async function generateText(
  model: string,
  prompt: string,
  clientSignal?: AbortSignal
): Promise<GenerationResult> {
  const config = getConfig();
  if (!config.geminiApiKey) {
    throw new AppError('CONFIGURATION_ERROR', 'GEMINI_API_KEY is not configured on the server.', 500);
  }

  const cleanModel = model.replace(/^models\//, '');
  const url = `${config.geminiBaseUrl}/models/${encodeURIComponent(cleanModel)}:generateContent`;
  const startTime = Date.now();

  const payload = {
    contents: [
      {
        parts: [{ text: prompt }],
      },
    ],
  };

  const timeoutSignal = AbortSignal.timeout(config.upstreamTimeoutMs);
  const combinedSignal = clientSignal ? AbortSignal.any([clientSignal, timeoutSignal]) : timeoutSignal;

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': config.geminiApiKey,
      },
      body: JSON.stringify(payload),
      signal: combinedSignal,
    });

    const durationMs = Date.now() - startTime;

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw mapUpstreamError(res.status, errText, config.geminiApiKey);
    }

    const data = await res.json() as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string }>;
        };
      }>;
    };

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    return {
      text,
      rawResponse: data,
      model: cleanModel,
      durationMs,
    };
  } catch (err: unknown) {
    if (err instanceof AppError) throw err;
    if ((err as Error)?.name === 'TimeoutError') {
      throw new AppError('PROVIDER_TIMEOUT', `Gemini generateContent timed out after ${config.upstreamTimeoutMs}ms`, 504);
    }
    if ((err as Error)?.name === 'AbortError') {
      throw new AppError('INTERNAL_ERROR', 'Request aborted by client', 499);
    }
    throw new AppError('PROVIDER_UNAVAILABLE', `Network error generating content: ${(err as Error)?.message}`, 503);
  }
}

/**
 * Generates structured JSON proposal using Gemini's responseSchema.
 */
export async function generateStructuredProposal(
  model: string,
  userPrompt: string,
  clientSignal?: AbortSignal
): Promise<{ rawJson: string; parsedJson: unknown; durationMs: number }> {
  const config = getConfig();
  if (!config.geminiApiKey) {
    throw new AppError('CONFIGURATION_ERROR', 'GEMINI_API_KEY is not configured on the server.', 500);
  }

  const cleanModel = model.replace(/^models\//, '');
  const url = `${config.geminiBaseUrl}/models/${encodeURIComponent(cleanModel)}:generateContent`;
  const startTime = Date.now();

  const systemInstruction = `You are a simulation parameter interpreter for WhatIf.
Interpret the user's scenario change request into variable modifications.
Allowed variables are:
- 'product_price': numeric price of the product
- 'marketing_budget': numeric marketing spend budget

Rules:
1. Extract variable changes accurately into the 'changes' array.
2. If the user does not specify a change for a variable, do NOT include it.
3. Every value must be a non-negative finite number.
4. If the request is ambiguous, set 'clarification_needed' to true and formulate 'clarification_question'.
5. Always return strict JSON matching the schema.`;

  const payload = {
    contents: [
      {
        parts: [{ text: userPrompt }],
      },
    ],
    systemInstruction: {
      parts: [{ text: systemInstruction }],
    },
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: GEMINI_PROPOSAL_RESPONSE_SCHEMA,
    },
  };

  const timeoutSignal = AbortSignal.timeout(config.upstreamTimeoutMs);
  const combinedSignal = clientSignal ? AbortSignal.any([clientSignal, timeoutSignal]) : timeoutSignal;

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': config.geminiApiKey,
      },
      body: JSON.stringify(payload),
      signal: combinedSignal,
    });

    const durationMs = Date.now() - startTime;

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw mapUpstreamError(res.status, errText, config.geminiApiKey);
    }

    const data = await res.json() as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string }>;
        };
      }>;
    };

    const rawJson = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    if (!rawJson.trim()) {
      throw new AppError('INVALID_PROVIDER_RESPONSE', 'Gemini returned empty structured output', 502);
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawJson);
    } catch (parseErr) {
      throw new AppError(
        'INVALID_PROVIDER_RESPONSE',
        `Gemini returned malformed JSON: ${(parseErr as Error)?.message}`,
        502
      );
    }

    return { rawJson, parsedJson, durationMs };
  } catch (err: unknown) {
    if (err instanceof AppError) throw err;
    if ((err as Error)?.name === 'TimeoutError') {
      throw new AppError('PROVIDER_TIMEOUT', `Gemini structured generation timed out after ${config.upstreamTimeoutMs}ms`, 504);
    }
    if ((err as Error)?.name === 'AbortError') {
      throw new AppError('INTERNAL_ERROR', 'Request aborted by client', 499);
    }
    throw new AppError('PROVIDER_UNAVAILABLE', `Network error during structured generation: ${(err as Error)?.message}`, 503);
  }
}
