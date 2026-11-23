import { generateStructuredProposal } from '../gemini.js';
import { InterpretRequestSchema, InterpretProposalSchema } from '../schemas.js';
import { createErrorResponse, AppError } from '../errors.js';

export async function handleInterpretTest(request: Request): Promise<Response> {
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

  const reqParse = InterpretRequestSchema.safeParse(bodyData);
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
  const prompt = reqParse.data.prompt;

  try {
    const { rawJson, parsedJson, durationMs } = await generateStructuredProposal(model, prompt, request.signal);

    // Strict server-side Zod validation of Gemini output
    const validationResult = InterpretProposalSchema.safeParse(parsedJson);

    if (!validationResult.success) {
      return createErrorResponse(
        'SCHEMA_VALIDATION_ERROR',
        'Gemini returned output that failed server-side Zod schema validation',
        422,
        undefined,
        {
          rawOutput: rawJson,
          validationIssues: validationResult.error.issues,
        }
      );
    }

    const validatedProposal = validationResult.data;

    const body = {
      ok: true,
      model,
      prompt,
      durationMs,
      proposal: validatedProposal,
      validationPassed: true,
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
