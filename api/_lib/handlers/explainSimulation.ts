import { generateSimulationExplanation } from '../gemini.js';
import {
  ExplainSimulationRequestSchema,
  ExplanationResponseSchema,
} from '../explanationSchemas.js';
import { createErrorResponse, AppError } from '../errors.js';

export async function handleExplainSimulation(request: Request): Promise<Response> {
  if (request.method !== 'POST') {
    return createErrorResponse('INTERNAL_ERROR', 'Method Not Allowed. Use POST.', 405);
  }

  let bodyData: unknown = {};
  try {
    const text = await request.text();
    if (text.length > 65_536) {
      return createErrorResponse('PAYLOAD_TOO_LARGE', 'Payload exceeds maximum allowed size of 64KB', 413);
    }
    if (text.trim()) {
      bodyData = JSON.parse(text);
    }
  } catch {
    return createErrorResponse('SCHEMA_VALIDATION_ERROR', 'Malformed JSON in request body', 400);
  }

  const reqParse = ExplainSimulationRequestSchema.safeParse(bodyData);
  if (!reqParse.success) {
    return createErrorResponse(
      'SCHEMA_VALIDATION_ERROR',
      'Invalid request payload',
      422,
      undefined,
      reqParse.error.format()
    );
  }

  const model = reqParse.data.model || 'gemini-3.5-flash-lite';
  const { question, contextType, contextData, domainId } = reqParse.data;

  try {
    const { rawJson, parsedJson, durationMs } = await generateSimulationExplanation(
      model,
      question,
      contextType,
      contextData,
      request.signal,
      domainId || 'business_supply'
    );

    // Normalize recommendations category values before validation to handle minor phrasing variations
    const VALID_CATEGORIES = new Set([
      'pricing',
      'capacity',
      'inventory',
      'cost',
      'growth',
      'savings',
      'investment',
      'retention',
      'infrastructure',
      'efficiency',
      'general',
    ]);
    if (parsedJson && typeof parsedJson === 'object' && Array.isArray((parsedJson as Record<string, unknown>).recommendations)) {
      for (const rec of (parsedJson as Record<string, unknown>).recommendations as Array<Record<string, unknown>>) {
        if (rec && typeof rec.category === 'string') {
          const lower = rec.category.toLowerCase().trim();
          if (VALID_CATEGORIES.has(lower)) {
            rec.category = lower;
          } else if (lower.includes('price') || lower.includes('pricing')) {
            rec.category = 'pricing';
          } else if (lower.includes('capacity')) {
            rec.category = 'capacity';
          } else if (lower.includes('inventor') || lower.includes('stock')) {
            rec.category = 'inventory';
          } else if (lower.includes('cost') || lower.includes('expense')) {
            rec.category = 'cost';
          } else if (lower.includes('growth') || lower.includes('demand')) {
            rec.category = 'growth';
          } else if (lower.includes('saving')) {
            rec.category = 'savings';
          } else if (lower.includes('invest')) {
            rec.category = 'investment';
          } else if (lower.includes('retention') || lower.includes('churn')) {
            rec.category = 'retention';
          } else if (lower.includes('infra') || lower.includes('cloud')) {
            rec.category = 'infrastructure';
          } else if (lower.includes('efficien')) {
            rec.category = 'efficiency';
          } else {
            rec.category = 'general';
          }
        }
      }
    }

    // Strict server-side Zod validation of Gemini output
    const validationResult = ExplanationResponseSchema.safeParse(parsedJson);

    if (!validationResult.success) {
      return createErrorResponse(
        'SCHEMA_VALIDATION_ERROR',
        'Gemini returned output that failed server-side explanation schema validation',
        422,
        undefined,
        {
          rawOutput: rawJson,
          validationIssues: validationResult.error.issues,
        }
      );
    }

    const validatedExplanation = validationResult.data;

    const body = {
      ok: true,
      model,
      question,
      contextType,
      explanation: validatedExplanation,
      durationMs,
      timestamp: new Date().toISOString(),
    };

    return new Response(JSON.stringify(body, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store, max-age=0',
      },
    });
  } catch (err: unknown) {
    if (err instanceof AppError) {
      return createErrorResponse(err.category, err.message, err.statusCode, err.upstreamStatus, err.details);
    }
    return createErrorResponse('INTERNAL_ERROR', (err as Error)?.message || 'Unknown error');
  }
}
