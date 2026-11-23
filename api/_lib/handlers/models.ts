import { listGeminiModels } from '../gemini.js';
import { createErrorResponse, AppError } from '../errors.js';

export async function handleModels(request: Request): Promise<Response> {
  if (request.method !== 'GET') {
    return createErrorResponse('INTERNAL_ERROR', 'Method Not Allowed. Use GET.', 405);
  }

  try {
    const { models, durationMs } = await listGeminiModels(request.signal);

    // Filter and annotate candidate models suitable for text/structured generation
    const candidates = models
      .filter((m) => {
        const methods = m.supportedGenerationMethods || [];
        return methods.includes('generateContent');
      })
      .map((m) => {
        const id = m.name.replace(/^models\//, '');
        const isFlash = id.includes('flash');
        const isPro = id.includes('pro');
        return {
          id,
          name: m.name,
          displayName: m.displayName || id,
          description: m.description || '',
          isFlash,
          isPro,
          supportedGenerationMethods: m.supportedGenerationMethods,
        };
      });

    const body = {
      ok: true,
      count: models.length,
      candidatesCount: candidates.length,
      durationMs,
      candidates,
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
