import { handleHealth } from './_lib/handlers/health.js';

export async function GET(request: Request): Promise<Response> {
  return handleHealth(request);
}

