import { handleExplainSimulation } from './_lib/handlers/explainSimulation.js';

export async function POST(request: Request): Promise<Response> {
  return handleExplainSimulation(request);
}
