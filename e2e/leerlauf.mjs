/**
 * Was kostet Nichtstun? Zählt je Fenster und Menü Zeichenaufrufe, Bilder und Rechenzeit je Sekunde und prüft, dass nach dem Schließen sofort wieder gezeichnet wird.
 * npm run build && node e2e/leerlauf.mjs [--dist dist] [--size 852x393] [--orte hub,woods]
 * Bildfüllende Fenster dürfen keinen Zeichenaufruf auslösen und nichts darf sich endlos bewegen, was niemand sieht, sonst scheitert der Lauf. Kleinere (am PC) zeigen die Welt und zeichnen weiter.
 */
import { preview } from 'vite';
import { chromium } from './browser.mjs';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, [width, height] = opt('size', '852x393').split('x').map(Number), phone = height < 500, places = opt('orte', 'hub,woods').split(',');
const server = await preview({ configFile: false, base: './', build: { outDir: opt('dist', 'dist') }, preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' }), browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), page = await browser.newPage({ viewport: { width, height }, hasTouch: phone, isMobile: phone }); let bad = 0; page.on('pageerror', (e) => { bad++; console.log('Fehler', e.message); });
await page.addInitScript(() => { const P = WebGL2RenderingContext.prototype, C = (window.__zahl = { zeichnen: 0, bilder: 0, ms: 0 }); for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) P[k] = () => { C.zeichnen++; }; });
await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?debug`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 60000 });
await page.evaluate(() => { const app = window.__app, f = app.frame.bind(app); app.frame = (dt) => { const t = performance.now(); f(dt); window.__zahl.bilder++; window.__zahl.ms += performance.now() - t; }; app.render.gov.frame = () => 'none'; });
const count = (ms) => page.evaluate(async (ms) => { const C = window.__zahl, a = { ...C }, t = performance.now(); await new Promise((r) => setTimeout(r, ms)); const s = (performance.now() - t) / 1000; return { zeichnen: Math.round((C.zeichnen - a.zeichnen) / s), bilder: Math.round((C.bilder - a.bilder) / s), ms: +((C.ms - a.ms) / s).toFixed(0) }; }, ms);
/** Endlose Bewegungen des Stylesheets, die gerade laufen: Jede hält die Anzeige wach, auch wenn ihr Element unsichtbar ist */
const moving = () => page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity).map((a) => { const t = a.effect.target, seen = t.checkVisibility({ opacityProperty: true, visibilityProperty: true }); return `${seen ? '' : 'UNSICHTBAR '}${t.parentElement?.className || t.className} ${a.animationName}`; }));
const endless = async (n) => { const l = await moving(); if (l.length) console.log(`   ${n}, endlos bewegt: ${l.join(' · ')}`); if (l.some((x) => x.startsWith('UNSICHTBAR'))) bad++; };
const line = (n, c, note = '') => console.log(`${n.padEnd(22)} ${String(c.zeichnen).padStart(6)} Aufrufe/s  ${String(c.bilder).padStart(3)} Bilder/s  ${String(c.ms).padStart(4)} ms Rechnen/s ${note}`);
await page.waitForTimeout(2500); line('Titel', await count(1500)); await endless('Titel'); await page.evaluate(() => { window.__app.createCharacter('Test', 'arcanist'); });
for (const place of places) {
  await page.evaluate((p) => { const app = window.__app; p === 'hub' ? app.enterHub() : app.startExpedition(p, 'wanderer'); }, place); await page.waitForFunction(() => window.__app.screen === 'game' && !window.__app.curtain.up, null, { timeout: 90000 }); await page.waitForTimeout(2500); line(place, await count(1500)); await endless(place);
  for (const n of ['pause', 'inventory', 'character', 'map', 'settings', ...(place === 'hub' ? ['portal'] : [])]) {
    await page.evaluate((n) => window.__app.emit('panel', n), n); await page.waitForTimeout(1300); const c = await count(1000), full = await page.evaluate(() => { const r = document.querySelector('.layer-panel .window')?.getBoundingClientRect(); return !!r && r.width >= innerWidth && r.height >= innerHeight; });
    await endless(n); await page.evaluate(() => { while (document.querySelector('.layer-panel .window')) dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })), document.querySelector('.layer-panel .window-shut')?.click(); }); const back = await count(400); if ((full && c.zeichnen) || !back.zeichnen) bad++;
    line(`  ${n}`, c, `${full ? 'füllt das Bild' : ''}${full && c.zeichnen ? ' ZEICHNET TROTZDEM' : ''}${back.zeichnen ? '' : ' DANACH KEIN BILD'}`);
  }
}
await browser.close(); await server.close(); process.exit(bad ? 1 : 0);
