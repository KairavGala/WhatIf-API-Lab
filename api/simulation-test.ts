import { handleSimulationTest } from './_lib/handlers/simulationTest.js';

export async function POST(request: Request): Promise<Response> {
  return handleSimulationTest(request);
}

