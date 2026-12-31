/**
 * Wie viele Bilder braucht die Übersichtskarte, bis Land zu sehen ist, und wo bleibt die Zeit?
 *   [KERN=webkit] node e2e/webkit-karte.mjs [gebiet,gebiet] [bilderordner]
 * Das Vorzeichnen im Lauf ist abgeschaltet: So steht es, wenn man die Karte gleich nach der Ankunft öffnet.
 */
import { mkdirSync } from 'node:fs';
import { createServer } from 'vite';
import { chromium } from './browser.mjs';
import { char } from '../src/ui/dev/scenes/util.mjs';
process.env.VITE_ETAPPEN ??= 'alle';
const [regions = 'woods', dir] = process.argv.slice(2); if (dir) mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error', plugins: [{ name: 'ohne-dienst', configureServer: (s) => { s.middlewares.use('/api', (_q, r) => { r.statusCode = 503; r.end(); }); } }] }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const region of regions.split(',')) {
  const ctx = await browser.newContext({ viewport: { width: 852, height: 393 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await ctx.newPage(); p.on('pageerror', (e) => console.log('Fehler', e.message));
  await p.addInitScript(() => { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) WebGL2RenderingContext.prototype[k] = () => {}; });
  await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/`, { timeout: 120_000 }); await p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 90_000 }); await p.evaluate(() => window.__app.updateSettings((s) => { s.quality = 'low'; }));
  await p.evaluate(async () => { (await import('/src/ui/hud/sketch.ts')).Sketch.prototype.step = () => {}; }); await char(p);
  await p.evaluate((r) => { const a = window.__app; if (r !== 'hub') a.profile.story.unlockedRegions = ['woods', r]; if (r === 'hub') a.enterHub(); else a.startExpedition(r, 'wanderer'); }, region); await p.waitForFunction(() => window.__app.session && window.__app.screen !== 'loading' && !window.__app.curtain?.up, null, { timeout: 60_000 }); await p.waitForTimeout(700);
  // Einzelne Häppchen am eigenen Blatt: was kostet eines?
  const cost = await p.evaluate(async () => { const { MapSheet } = await import('/src/ui/hud/mapsheet.ts'), { fogOf } = await import('/src/ui/hud/fog.ts'), s = window.__app.session, now = window.__wk?.now ?? performance.now.bind(performance), t0 = now(), m = new MapSheet(s.map, Math.PI / 4, fogOf(s.map)), l = []; for (;;) { const t = now(), d = m.work.next().done; l.push(now() - t); if (d) break; } const top = l.map((ms, i) => [i, +ms.toFixed(1)]).sort((a, b) => b[1] - a[1]).slice(0, 14); return { haeppchen: l.length, summe: Math.round(now() - t0), ueber4: l.filter((x) => x > 4).length, teuerste: top }; });
  console.log(region, JSON.stringify(cost));
  const seen = await p.evaluate(async () => {
    window.__app.emit('panel', 'map'); const t0 = performance.now(); let n = 0, land = 0, landAt = 0; const look = document.createElement('canvas'); look.width = 40; look.height = 20; const g = look.getContext('2d', { willReadFrequently: true });
    for (; n < 400 && !land; n++) { await new Promise((r) => requestAnimationFrame(r)); const c = document.querySelector('.map-cv'); if (!c?.width) continue; g.clearRect(0, 0, 40, 20); g.drawImage(c, 0, 0, 40, 20); if (g.getImageData(0, 0, 40, 20).data.some((v, i) => i % 4 === 3 && v > 20)) { land = n; landAt = performance.now() - t0; } }
    return { bilder: land, ms: Math.round(landAt) };
  });
  console.log(region, 'Land nach', JSON.stringify(seen)); await p.waitForTimeout(1500); if (dir) await p.screenshot({ path: `${dir}/${region}.png` }); await ctx.close();
}
await browser.close(); await server.close(); process.exit(0);
