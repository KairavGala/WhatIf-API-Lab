import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleHealth } from './api/_lib/handlers/health.js';
import { handleModels } from './api/_lib/handlers/models.js';
import { handleAiTest } from './api/_lib/handlers/aiTest.js';
import { handleInterpretTest } from './api/_lib/handlers/interpretTest.js';
import { handleSimulationTest } from './api/_lib/handlers/simulationTest.js';
import { handleInterpretScenario } from './api/_lib/handlers/interpretScenario.js';
import { handleExplainSimulation } from './api/_lib/handlers/explainSimulation.js';

/**
 * Local development middleware that maps `/api/*` directly to the
 * shared Web standard (Request -> Response) serverless handlers.
 * Guarantees 100% logic parity between local Vite and Vercel production.
 */
function apiServerMiddlewarePlugin(): Plugin {
  return {
    name: 'api-server-middleware',
    configureServer(server) {
      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
        const rawUrl = req.url || '';
        const urlObj = new URL(rawUrl, `http://${req.headers.host || 'localhost:5173'}`);
        const pathname = urlObj.pathname;

        if (!pathname.startsWith('/api/')) {
          return next();
        }

        // Match the shared handler
        let handler: ((request: Request) => Promise<Response>) | null = null;
        if (pathname === '/api/health') handler = handleHealth;
        else if (pathname === '/api/models') handler = handleModels;
        else if (pathname === '/api/ai-test') handler = handleAiTest;
        else if (pathname === '/api/interpret-test') handler = handleInterpretTest;
        else if (pathname === '/api/interpret-scenario') handler = handleInterpretScenario;
        else if (pathname === '/api/explain-simulation') handler = handleExplainSimulation;
        else if (pathname === '/api/simulation-test') handler = handleSimulationTest;

        if (!handler) {
          return next();
        }

        try {
          // Convert Node IncomingMessage to Web Standard Request
          const headers = new Headers();
          for (const [key, val] of Object.entries(req.headers)) {
            if (val !== undefined) {
              if (Array.isArray(val)) {
                for (const item of val) headers.append(key, item);
              } else {
                headers.set(key, val);
              }
            }
          }

          let body: BodyInit | undefined = undefined;
          if (req.method !== 'GET' && req.method !== 'HEAD') {
            const chunks: Uint8Array[] = [];
            for await (const chunk of req) {
              chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
            }
            body = Buffer.concat(chunks);
          }

          const webRequest = new Request(urlObj.toString(), {
            method: req.method,
            headers,
            body,
            // @ts-expect-error Node fetch supports duplex
            duplex: body ? 'half' : undefined,
          });

          // Invoke the shared handler
          const webResponse = await handler(webRequest);

          // Write back Web Response to Node ServerResponse
          res.statusCode = webResponse.status;
          webResponse.headers.forEach((val, key) => {
            res.setHeader(key, val);
          });

          const resBuffer = await webResponse.arrayBuffer();
          res.end(Buffer.from(resBuffer));
        } catch (err: unknown) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              ok: false,
              error: {
                category: 'INTERNAL_ERROR',
                message: `Local API middleware error: ${(err as Error)?.message || 'Unknown error'}`,
              },
            })
          );
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  // Load local env files (.env, .env.local) into process.env so server handlers can access them
  const env = loadEnv(mode, process.cwd(), '');
  for (const [key, val] of Object.entries(env)) {
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }

  return {
    plugins: [react(), apiServerMiddlewarePlugin()],
    server: {
      port: 5173,
    },
  };
});
