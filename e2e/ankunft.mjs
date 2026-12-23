/**
 * Ankunft in einer Karte: Welche Bilder der ersten Sekunden dauern lange, und wer rechnet darin? Allein, als iPhone quer; Zeichenaufrufe werden nur gezählt. Rund eine Minute.
 * node e2e/ankunft.mjs [--regionen woods,hub,citadel] [--grenze 8] [--laeufe 2] [--sek 4]
 * Ausgegeben werden Bilder ab dem Augenblick, in dem die Karte steht (`game`), mit den Teilen Oberfläche, Ton und Bild und den teuersten Funktionen samt Unterfunktionen.
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { rmSync } from 'node:fs';
import { blame, spur } from '../src/render/dev/spur.mjs';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, regions = opt('regionen', 'woods,hub,citadel,hub').split(','), limit = +opt('grenze', '8'), runs = +opt('laeufe', '2'), sec = +opt('sek', '4');
const cacheDir = `node_modules/.vite-ankunft-${process.pid}`, server = await createServer({ configFile: false, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), errors = [], sums = new Map();
for (let run = 0; run < runs; run++) {
  const ctx = await browser.newContext({ viewport: { width: 852, height: 393 }, hasTouch: true, isMobile: true }), page = await ctx.newPage(); page.setDefaultTimeout(0); page.on('pageerror', (e) => errors.push(e.message)); await page.addInitScript(spur, { draw: false }); await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?debug`); await page.waitForFunction(() => window.__app?.screen === 'title'); await page.mouse.click(5, 5); const cdp = await ctx.newCDPSession(page);
  await page.evaluate(() => { const app = window.__app, S = (window.__an = { list: [], cur: {} }); window.__spur.on = false; app.createCharacter('T', 'shade'); app.profile.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel']; app.updateSettings((s) => { s.quality = 'medium'; }); app.render.gov.frame = () => 'none';
    let inner = 0; const time = (o, k, part) => { const f = o[k].bind(o); o[k] = (...x) => { const was = inner, t = performance.now(); inner = 0; try { return f(...x); } finally { const d = performance.now() - t; S.cur[part] = (S.cur[part] ?? 0) + d - inner; inner = was + d; } }; }; time(app, 'emit', 'Oberfläche'); time(app.audio, 'update', 'Ton'); time(app.audio, 'handle', 'Ton'); time(app.render, 'frame', 'Bild');
    const frame = app.frame.bind(app); app.frame = (dt) => { S.cur = {}; const t = performance.now(); frame(dt); S.list.push([t, performance.now(), app.screen, S.cur, app.session?.state.spec.regionId]); }; });
  let first = true; for (const r of regions) {
    await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start'); const clock = {}, anchor = await page.evaluate(() => { const __anker = () => { const t = performance.now(); while (performance.now() - t < 6); return t; }; window.__an.list = []; return __anker(); });
    await page.evaluate((r) => { r === 'hub' ? window.__app.enterHub() : window.__app.startExpedition(r, 'wanderer'); }, r); await page.waitForFunction((r) => window.__app.screen === 'game' && window.__app.session?.state.spec.regionId === r && !window.__app.curtain?.up, r); await page.waitForTimeout(sec * 1000);
    const { profile } = await cdp.send('Profiler.stop'), all = await page.evaluate(() => window.__an.list), hot = all.filter((x) => x[2] === 'game' && x[4] === r && x[1] - x[0] > limit), why = blame(profile, anchor, hot.map((x) => [x[0], x[1]]), clock, 5), t0 = all.find((x) => x[2] === 'game' && x[4] === r)?.[0] ?? 0; console.log(`\n${r}, Lauf ${run + 1}${first ? ' (erste Karte)' : ''}: ${hot.length} Bilder über ${limit} ms`); first = false;
    hot.forEach((x, i) => { const w = why[i]; console.log(`  +${((x[0] - t0) / 1000).toFixed(2)} s ${(x[1] - x[0]).toFixed(0)} ms ${Object.entries(x[3]).filter(([, v]) => v > 1.5).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', ')} | Müll ${w?.gc ?? '?'} | ${w?.all.filter((n) => !/spur|ankunft|main\.ts|App\.ts|namenlos|three\.js|^o\.|<computed>/.test(n)).slice(0, 14).join(' · ')}`); for (const [k, v] of Object.entries(x[3])) { const m = sums.get(`${r} ${k}`) ?? [0]; m[0] = Math.max(m[0], v); sums.set(`${r} ${k}`, m); } });
  } await ctx.close();
}
console.log('\nLängster Teil je Karte:', [...sums].map(([k, v]) => `${k} ${v[0].toFixed(0)} ms`).join(' · ')); if (errors.length) console.log('Fehler', errors); await browser.close(); await server.close(); rmSync(cacheDir, { recursive: true, force: true }); process.exit(errors.length ? 1 : 0);
