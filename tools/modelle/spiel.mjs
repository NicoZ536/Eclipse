/**
 * Prüfmodelle im echten Spiel (Handy quer, 852 × 393, dreifache Pixeldichte): node tools/modelle/spiel.mjs [ordner]
 * Drei Läufe: bisher, neu, und neu mit fehlenden Dateien (dann muss alles aussehen wie bisher). Schreibt spiel_<lauf>.png und nennt Zeichenaufrufe, Dreiecke und Ladezeiten.
 */
import { copyFileSync, mkdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';
import { chromium } from '../../e2e/browser.mjs';
import { ROOT } from './start.mjs';

const folder = resolve(process.argv[2] ?? join(ROOT, 'test-results/modelle')), data = join(ROOT, 'src/render/imported/data'), names = ['guardian', 'cursed_knight', 'brunnen']; mkdirSync(data, { recursive: true });
const copies = names.map((n) => { const to = join(data, `pruef_${n}.bin`); copyFileSync(join(folder, `${n}.bin`), to); return to; });
const RUNS = { bisher: '', neu: 'pruef_', fehlt: 'pruef_fehlt_' };
const server = await createServer({ root: ROOT, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let bad = 0;
async function run(name, prefix) {
  const page = await browser.newPage({ viewport: { width: 852, height: 393 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }), errors = [], file = (n) => (prefix ? prefix + n : '');
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/502/.test(m.text()) /* kein Dienst nebenher */) errors.push(m.text().slice(0, 300)); });
  await page.addInitScript((t) => { window.__imported = t; }, { figures: { guardian: file('guardian'), cursed_knight: file('cursed_knight') }, props: { well: file('brunnen') } });
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 90_000 });
  const started = Date.now();
  await page.evaluate(() => { const app = window.__app, r = app.render; app.updateSettings((s) => { s.quality = 'medium'; }); r.gov.frame = () => 'none'; r.gov.scale = 1; r.resize(); app.createCharacter('Test', 'guardian'); app.profile.story.unlockedRegions = ['woods', 'valtheris']; app.startExpedition('valtheris', 'wanderer'); });
  await page.waitForFunction(() => window.__app.screen !== 'loading' && window.__app.screen !== 'title' && !window.__app.curtain.up, null, { timeout: 170_000 }); const loaded = Date.now() - started;
  await page.evaluate(() => { const w = window.__app.session.world, me = w.state.actors.find((a) => a.kind === 'player'); for (let i = 0; i < 3; i++) { const a = w.spawnEnemy('cursed_knight', me.x + 1.4 + i * 0.5, me.z - 1.6 + i * 1.7, { level: 1, roomId: -1 }); a.stats.moveSpeed = 0; } me.stats.maxHp = me.hp = 1e6; });
  await page.addStyleTag({ content: '#ui { display: none !important; }' }); await page.waitForTimeout(6000);
  const info = await page.evaluate(() => { const r = window.__app.render, figs = [...r.stage.figs.values()].map((f) => `${f.who}:${(f.mesh.geometry.userData.body / 3) | 0}`); return { ...(window.__renderPerf ?? r.perf), figs: [...new Set(figs)] }; }).catch((e) => ({ error: e.message }));
  await page.screenshot({ path: join(folder, `spiel_${name}.png`) });
  const times = prefix ? await page.evaluate(() => performance.getEntriesByType('resource').filter((e) => /pruef_.*\.bin/.test(e.name)).map((e) => `${e.name.split('/').pop().split('?')[0]} ${Math.round(e.duration)} ms`)) : [];
  console.log(`${name}: geladen in ${(loaded / 1000).toFixed(1)} s`, JSON.stringify(info), times.join(', '), errors.length ? `FEHLER ${errors.join(' | ')}` : 'ohne Fehler'); bad += errors.length; await page.close();
}
try { for (const [name, prefix] of Object.entries(RUNS)) if (!process.argv[3] || process.argv[3] === name) await run(name, prefix); } finally { await browser.close(); await server.close(); for (const c of copies) rmSync(c, { force: true }); }
process.exit(bad ? 1 : 0);
