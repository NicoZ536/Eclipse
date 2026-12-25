/** Lädt die Werkzeuge (TypeScript) samt dem Spielcode über Vite. */
import { createServer } from 'vite';
export const ROOT = new URL('../../', import.meta.url).pathname;
export async function withTools(run) {
  process.env.VITE_ETAPPEN ??= 'alle';
  const server = await createServer({ root: ROOT, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
  try { return await run((path) => server.ssrLoadModule(`/tools/modelle/${path}`)); } finally { await server.close(); }
}
