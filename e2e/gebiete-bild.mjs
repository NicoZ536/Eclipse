/**
 * Jedes Gebiet einmal wirklich gezeichnet, mit Gegnern im Bild: für den Blick in einem anderen Kern. Meldet Fehler der Seite und des Übersetzers der Grafikkarte.
 *   [KERN=firefox|webkit] node e2e/gebiete-bild.mjs <ordner> [gebiet,…] [low|medium|high]
 */
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';
import { chromium } from './browser.mjs';
import { char } from '../src/ui/dev/scenes/util.mjs';
process.env.VITE_ETAPPEN ??= 'alle'; const ALL = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel', 'frostcrown', 'lightsands', 'skychain', 'mistsea', 'undercity', 'morningland'];
const [dir, want, quality = 'medium'] = process.argv.slice(2); if (!dir) { console.error('Aufruf: node e2e/gebiete-bild.mjs <ordner> [gebiet,…] [güte]'); process.exit(2); } mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error', plugins: [{ name: 'ohne-dienst', configureServer: (s) => { s.middlewares.use('/api', (_q, r) => { r.statusCode = 503; r.end(); }); } }] }); await server.listen(); const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0;
for (const region of want?.split(',') ?? ALL) {
  const c = await browser.newContext({ viewport: { width: 960, height: 540 } }), p = await c.newPage(), errors = []; p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (/^(error|warning)$/.test(m.type()) && !/WEBGL_multi_draw extension not supported/.test(m.text()) /* Firefox; dafür gibt es core/drawRuns.ts */ && !/503|api\//.test(m.text() + (m.location?.().url ?? ''))) errors.push(`${m.type()}: ${m.text()}`); });
  try {
    await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/`, { timeout: 120_000 }); await p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 90_000 }); await char(p, 'guardian', 32);
    await p.evaluate(([r, all, q]) => { const a = window.__app, s = a.profile.story; a.updateSettings((x) => { x.quality = q; x.seenHints = ['tip_turn', 'tip_keep']; }); a.render.gov.frame = () => 'none'; a.render.gov.scale = 1; s.unlockedRegions = all; for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart', 'frost_nurse', 'light_keeper']) s.bosses[b] = 'wanderer'; const g = a.startExpedition(r, 'wanderer', 'free'); if (!g.ok) throw new Error(g.message); }, [region, ALL, quality]);
    await p.waitForFunction(() => window.__app.session?.state.run.phase === 'active' && window.__app.screen === 'game' && !window.__app.curtain?.up, null, { timeout: 120_000 }); await p.evaluate(async (r) => { const { Regions } = await import('/src/sim/registry.ts'), w = window.__app.session.world, me = w.actor(window.__app.session.localId); w.status(me, 'invulnerable', 900); Regions.get(r).enemies.slice(0, 5).forEach((e, i) => { const a = i * 1.25 + 0.4, f = w.freeSpot(me.x + Math.sin(a) * 4, me.z + Math.cos(a) * 4, 0.5); w.spawnEnemy(e.id, f.x, f.z, { level: 30 }); }); }, region); await p.waitForTimeout(6000); await p.screenshot({ path: `${dir}/${region}.png`, timeout: 90_000 });
  } catch (e) { errors.push(String(e.message).split('\n')[0]); }
  if (errors.length) bad++; console.log(`${errors.length ? '✗' : '✓'} ${region}${[...new Set(errors)].slice(0, 4).map((x) => `\n   ${x.slice(0, 240)}`).join('')}`); await c.close();
}
await browser.close(); await server.close(); process.exit(bad ? 1 : 0);
