import { generateText } from '../gemini.ts';
import { AiTestRequestSchema } from '../schemas.ts';
import { createErrorResponse, AppError } from '../errors.ts';

export async function handleAiTest(request: Request): Promise<Response> {
  if (request.method !== 'POST') {
    return createErrorResponse('INTERNAL_ERROR', 'Method Not Allowed. Use POST.', 405);
  }

  let bodyData: unknown = {};
  try {
    const text = await request.text();
    if (text.trim()) {
      bodyData = JSON.parse(text);
    }
  } catch {
    return createErrorResponse('SCHEMA_VALIDATION_ERROR', 'Malformed JSON in request body', 400);
  }

  const parseResult = AiTestRequestSchema.safeParse(bodyData);
  if (!parseResult.success) {
    return createErrorResponse(
      'SCHEMA_VALIDATION_ERROR',
      'Invalid request payload',
      422,
      undefined,
      parseResult.error.format()
    );
  }

  const model = parseResult.data.model || 'gemini-3.5-flash-lite';
  const prompt = parseResult.data.prompt || 'Hello! Respond with: WhatIf M0 connection verified.';

  try {
    const result = await generateText(model, prompt, request.signal);

    const body = {
      ok: true,
      model: result.model,
      prompt,
      text: result.text,
      durationMs: result.durationMs,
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
