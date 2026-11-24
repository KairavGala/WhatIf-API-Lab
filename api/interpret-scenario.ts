import { handleInterpretScenario } from './_lib/handlers/interpretScenario.js';

export async function POST(request: Request): Promise<Response> {
  return handleInterpretScenario(request);
}
