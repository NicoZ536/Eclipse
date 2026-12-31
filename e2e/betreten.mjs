/**
 * Die ersten Sekunden in einer Karte, zwei Fassungen im Vergleich: Wie lang dauert die Rechenzeit der Bilder, sobald das Ladebild weg ist? Dort laufen Vorarbeiten nebenher (src/core/turns.ts).
 * node e2e/betreten.mjs dist [andererBau] [--orte hub,woods] [--sek 5] [--laeufe 2]
 */
import { preview } from 'vite';
import { chromium } from './browser.mjs';
const args = process.argv.slice(2), take = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args.splice(i, 2)[1]; }, places = take('orte', 'hub,woods').split(','), SEC = +take('sek', 5), RUNS = +take('laeufe', 2), builds = args.length ? args : ['dist'];
const servers = await Promise.all(builds.map((outDir) => preview({ configFile: false, base: './', build: { outDir }, preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' }))), browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const q = (l, p) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * p))], out = new Map();
for (let r = 0; r < RUNS; r++) for (const i of r % 2 ? [...builds.keys()].reverse() : builds.keys()) {
  const page = await browser.newPage({ viewport: { width: 852, height: 393 }, hasTouch: true, isMobile: true }); page.setDefaultTimeout(90000); page.on('pageerror', (e) => console.log('Seitenfehler', builds[i], e.message));
  await page.addInitScript(() => { const G = WebGL2RenderingContext.prototype; for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements', 'clear', 'blitFramebuffer']) G[k] = () => {}; });
  await page.goto(`http://127.0.0.1:${servers[i].httpServer.address().port}/?debug`); await page.waitForFunction(() => window.__app?.screen === 'title'); await page.mouse.click(5, 5);
  await page.evaluate(() => { const app = window.__app, f = app.frame.bind(app); app.createCharacter('Torvald', 'guardian'); app.render.gov.frame = () => 'none'; window.__ms = []; app.frame = (dt) => { const t = performance.now(); f(dt); if (app.screen === 'game' && !app.curtain?.up) window.__ms.push(performance.now() - t); }; });
  for (const place of places) {
    await page.evaluate((p) => { window.__ms = []; const app = window.__app; p === 'hub' ? app.enterHub() : app.startExpedition(p, 'wanderer'); window.__ms = []; }, place); await page.waitForFunction(() => window.__app.screen === 'game' && !window.__app.curtain?.up && !window.__app.loader.busy); await page.waitForTimeout(SEC * 1000);
    const ms = (await page.evaluate(() => window.__ms)).slice(0, SEC * 60), key = `${builds[i]} ${place}`; (out.get(key) ?? out.set(key, []).get(key)).push(ms);
  } await page.close();
}
for (const [k, l] of out) console.log(k, l.map((ms) => `| Mitte ${q(ms, 0.5).toFixed(1)} p95 ${q(ms, 0.95).toFixed(1)} höchstens ${q(ms, 1).toFixed(1)} ms, über 8: ${ms.filter((v) => v > 8).length}, über 12: ${ms.filter((v) => v > 12).length}, über 16: ${ms.filter((v) => v > 16).length}`).join('  '));
await browser.close(); for (const s of servers) await s.close(); process.exit(0);
