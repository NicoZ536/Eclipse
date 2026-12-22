/**
 * Überdeckung der Effekte im Kampf, siehe cover.ts: je Effektnetz gerechnete und sichtbare Bildflächen (1 = einmal das ganze Bild) im Mittel über mehrere Kampfbilder.
 * node src/render/dev/deckung.mjs [--regions woods] [--kind crowd,boss] [--bilder 10] [--zeit 0] [--q medium] [--baum pfad]     --zeit 5: dazu Rechenzeit im Softwarerenderer, kleinster von fünf Läufen
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { rmSync } from 'node:fs';
const a = process.argv.slice(2), take = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a.splice(i, 2)[1]; };
const root = take('baum', process.cwd()), regions = take('regions', 'woods').split(','), kinds = take('kind', 'crowd,boss').split(','), n = +take('bilder', '10'), rep = +take('zeit', '0'), q = take('q', 'medium');
const cacheDir = `node_modules/.vite-dev-${process.pid}`, server = await createServer({ root, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const region of regions) for (const kind of kinds) {
  const page = await browser.newPage({ viewport: { width: 393, height: 760 }, deviceScaleFactor: 1 }); page.setDefaultTimeout(0); page.on('pageerror', (e) => console.log('Fehler', e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/GPU stall/.test(m.text())) console.log('Fehler', m.text().slice(0, 900)); });
  await page.addInitScript(() => { let s = 1; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/environment.html?region=${region}&seed=7&real&party&q=${q}`, { timeout: 240000 }); await page.waitForFunction(() => window.__dev, null, { timeout: 240000 });
  const rows = await page.evaluate(([kind, n, rep]) => { const sum = {}; let from = 0; for (let i = 0; i < n; i++) { __dev.partyLoad(kind, { sec: i ? 0.55 : 3, from, setup: !i, dry: true }); from += Math.round((i ? 0.55 : 3) * 60); __dev.step(1, 1 / 60); for (const c of __dev.cover(rep)) { const s = (sum[c.name] ??= { all: 0, seen: 0, ms: 0, tris: 0, max: 0 }); s.all += c.all / n; s.seen += c.seen / n; s.ms += c.ms / n; s.tris += c.tris / n; s.max = Math.max(s.max, c.all); } } return Object.entries(sum).sort((x, y) => (rep ? y[1].ms - x[1].ms : y[1].all - x[1].all)); }, [kind, n, rep]);
  console.log(`\n${region} ${kind}: gerechnet · sichtbar · höchstens · Dreiecke${rep ? ' · ms' : ''}`); let A = 0, S = 0, M = 0; for (const [k, v] of rows) { A += v.all; S += v.seen; M += v.ms; console.log(`  ${k.padEnd(14)} ${v.all.toFixed(3)} · ${v.seen.toFixed(3)} · ${v.max.toFixed(2)} · ${Math.round(v.tris)}${rep ? ' · ' + v.ms.toFixed(2) : ''}`); } console.log(`  ${'Summe'.padEnd(14)} ${A.toFixed(3)} · ${S.toFixed(3)}${rep ? ' · ' + M.toFixed(1) + ' ms' : ''}`); await page.close();
}
await browser.close(); await server.close(); rmSync(cacheDir, { recursive: true, force: true }); process.exit(0);
