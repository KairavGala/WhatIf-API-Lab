import { handleInterpretTest } from './_lib/handlers/interpretTest.js';

export async function POST(request: Request): Promise<Response> {
  return handleInterpretTest(request);
}

export default async function handler(request: Request): Promise<Response> {
  return handleInterpretTest(request);
}
