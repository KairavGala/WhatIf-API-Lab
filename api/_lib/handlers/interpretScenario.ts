import { generateStructuredScenarioProposal } from '../gemini.js';
import {
  InterpretScenarioRequestSchema,
  ScenarioProposalSchema,
  DOMAIN_VARIABLE_MAP,
} from '../scenarioSchemas.js';
import { createErrorResponse, AppError } from '../errors.js';

export async function handleInterpretScenario(request: Request): Promise<Response> {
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

  const reqParse = InterpretScenarioRequestSchema.safeParse(bodyData);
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
  const currentInputs = reqParse.data.currentInputs;
  const domainId = reqParse.data.domainId || 'business_supply';

  try {
    const { rawJson, parsedJson, durationMs } = await generateStructuredScenarioProposal(
      model,
      prompt,
      currentInputs,
      request.signal,
      domainId
    );

    // Strict server-side Zod validation of Gemini output against ScenarioProposalSchema
    const validationResult = ScenarioProposalSchema.safeParse(parsedJson);

    if (!validationResult.success) {
      return createErrorResponse(
        'SCHEMA_VALIDATION_ERROR',
        'Gemini returned output that failed server-side scenario schema validation',
        422,
        undefined,
        {
          rawOutput: rawJson,
          validationIssues: validationResult.error.issues,
        }
      );
    }

    const validatedProposal = validationResult.data;

    // Reject unsupported variables for active domain (atomic rejection)
    const allowedVars = new Set(
      DOMAIN_VARIABLE_MAP[domainId] || DOMAIN_VARIABLE_MAP.business_supply
    );

    for (const change of validatedProposal.staticChanges) {
      if (!allowedVars.has(change.variable_id)) {
        return createErrorResponse(
          'UNSUPPORTED_VARIABLE',
          `Variable "${change.variable_id}" is not supported in simulation domain "${domainId}"`,
          422,
          undefined,
          {
            unsupportedVariable: change.variable_id,
            domainId,
            allowedVariables: Array.from(allowedVars),
          }
        );
      }
    }

    // Reject negative values for set_absolute operations
    for (const change of validatedProposal.staticChanges) {
      if (change.operation === 'set_absolute' && change.value < 0) {
        return createErrorResponse(
          'SCHEMA_VALIDATION_ERROR',
          `Cannot set negative absolute value for variable "${change.variable_id}"`,
          422
        );
      }
    }

    const body = {
      ok: true,
      model,
      prompt,
      domainId,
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
