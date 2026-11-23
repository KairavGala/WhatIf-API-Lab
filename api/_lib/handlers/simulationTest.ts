import { SimulationTestRequestSchema } from '../schemas.js';
import {
  INITIAL_SIMULATION_STATE,
  applyChangesToSimulation,
  applyProposal,
} from '../simulation.js';
import { createErrorResponse, AppError } from '../errors.js';

export async function handleSimulationTest(request: Request): Promise<Response> {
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

  const parseResult = SimulationTestRequestSchema.safeParse(bodyData);
  if (!parseResult.success) {
    return createErrorResponse(
      'SCHEMA_VALIDATION_ERROR',
      'Invalid simulation request payload',
      422,
      undefined,
      parseResult.error.format()
    );
  }

  const { baseState, proposal, directChanges } = parseResult.data;

  const currentSimulationState = baseState
    ? {
        product_price: baseState.price,
        units_sold: baseState.units,
        revenue: Math.round(baseState.price * baseState.units * 100) / 100,
      }
    : INITIAL_SIMULATION_STATE;

  try {
    let result;
    if (proposal) {
      result = applyProposal(proposal, currentSimulationState);
    } else if (directChanges && directChanges.length > 0) {
      result = applyChangesToSimulation(currentSimulationState, directChanges);
    } else {
      // Default demonstration change: price to 600
      result = applyChangesToSimulation(currentSimulationState, [
        { variable_id: 'product_price', value: 600 },
      ]);
    }

    const body = {
      ok: true,
      engine: 'Deterministic TypeScript Simulation Engine',
      aiCalculated: false,
      deterministicVerification: true,
      result,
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
