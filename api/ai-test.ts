import { handleAiTest } from './_lib/handlers/aiTest.js';

export async function POST(request: Request): Promise<Response> {
  return handleAiTest(request);
}

