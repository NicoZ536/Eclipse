/**
 * Baut das Programm für eigene Spiele: `spiel.js` (kommt in das ausgegebene Paket) und `werkstatt.js` (dieselben Teile samt Bearbeiten, nur für den Editor). Beide stehen für sich:
 * kein Programmteil von Eclipse, keine nachgeladene Datei. Beim Entwickeln baut der erste Abruf, beim Bau des Editors landen sie unter `editor/ausgabe/`.
 */
import { join } from 'node:path';
import { type Plugin, build } from 'vite';
import { pageOf } from '../../src/pack/shape/ausgabe';

export const OUT = 'editor/ausgabe/';
const ENTRIES = { 'spiel.js': 'src/pack/view/game/main.ts', 'werkstatt.js': 'src/editor/modules/game/game/werkstatt.ts' } as const, PLAIN = { name: 'Werkstatt', about: '', colors: { back: '#121116', panel: '#1b1a21', text: '#e6e1d6', accent: '#d9b36a' } };
export interface Built { files: Record<string, string>; /** eingebundene Quelltexte je Datei */ modules: Record<string, string[]> }
export async function buildOwn(root: string, only: readonly (keyof typeof ENTRIES)[] = ['spiel.js', 'werkstatt.js'], minify = true): Promise<Built> {
  const out: Built = { files: {}, modules: {} };
  await Promise.all(only.map(async (name) => {
    const r = await build({ root, configFile: false, logLevel: 'error', publicDir: false, base: './', build: { write: false, minify, target: 'es2022', reportCompressedSize: false, modulePreload: false, rolldownOptions: { input: join(root, ENTRIES[name]), output: { format: 'iife', entryFileNames: name, codeSplitting: false } } } });
    const chunks = (Array.isArray(r) ? r : [r]).flatMap((x) => ('output' in x ? x.output : [])); if (chunks.length !== 1 || chunks[0]!.type !== 'chunk') throw new Error(`${name}: Das Programm ist nicht in einer Datei (${chunks.map((c) => c.fileName).join(', ')}).`); out.files[name] = chunks[0]!.code; out.modules[name] = Object.keys(chunks[0]!.modules).filter((m) => !m.startsWith('\0')).map((m) => (m.includes('/node_modules/') ? m.slice(m.lastIndexOf('/node_modules/') + 1) : m.slice(root.length + 1)));
  }));
  if (out.files['werkstatt.js']) out.files['werkstatt.html'] = pageOf(PLAIN, 'de', ['werkstatt.js']).replace('<meta name="viewport"', '<meta name="robots" content="noindex">\n<meta name="viewport"').replace(/<p id="start">[^<]*<\/p>/, ''); return out;
}
const TYPE: Record<string, string> = { js: 'text/javascript; charset=utf-8', html: 'text/html; charset=utf-8' };
export function ownGames(): Plugin {
  let root = process.cwd(), made: Promise<Built> | null = null;
  return {
    name: 'eigene-spiele', configResolved(c) { root = c.root; },
    configureServer(s) {
      s.watcher.on('change', (f) => { if (/src[\\/](pack|core|editor[\\/]modules[\\/]game)[\\/]/.test(f)) made = null; });
      s.middlewares.use((q, res, next) => { const path = (q.url ?? '').split('?')[0]!, i = path.indexOf(`/${OUT}`); if (i < 0) return next(); const name = path.slice(i + OUT.length + 1); (made ??= buildOwn(root)).then(({ files }) => { const f = files[name]; if (f === undefined) { res.statusCode = 404; res.end(); return; } res.setHeader('content-type', TYPE[name.split('.').pop()!] ?? 'text/plain'); res.setHeader('cache-control', 'no-store'); res.end(f); }, (e: Error) => { made = null; res.statusCode = 500; res.end(e.message); }); });
    },
    async generateBundle() { if (this.meta.watchMode) return; const { files } = await buildOwn(root); for (const [name, source] of Object.entries(files)) this.emitFile({ type: 'asset', fileName: OUT + name, source }); },
  };
}
