import { handleHealth } from './_lib/handlers/health.ts';

export async function GET(request: Request): Promise<Response> {
  return handleHealth(request);
}

export default async function handler(request: Request): Promise<Response> {
  return handleHealth(request);
}
