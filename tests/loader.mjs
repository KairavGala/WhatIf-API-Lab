import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export async function resolve(specifier, context, nextResolve) {
  try {
    return await nextResolve(specifier, context);
  } catch (err) {
    if (specifier.endsWith('.js') && (specifier.startsWith('./') || specifier.startsWith('../'))) {
      const parentURL = context.parentURL;
      if (parentURL) {
        const resolvedUrl = new URL(specifier.slice(0, -3) + '.ts', parentURL);
        const resolvedPath = fileURLToPath(resolvedUrl);
        if (existsSync(resolvedPath)) {
          return nextResolve(resolvedUrl.href, context);
        }
      }
    }
    throw err;
  }
}
