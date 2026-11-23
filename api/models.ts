import { handleModels } from './_lib/handlers/models.js';

export async function GET(request: Request): Promise<Response> {
  return handleModels(request);
}

