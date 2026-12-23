/**
 * Naht zwischen Film und Mission am Telefon: längste Blockade des Hauptfadens von der Heldenerstellung bis in die Mission, letztes Filmbild neben erstem Spielbild, Anzeige nach dem Überspringen.
 * node e2e/uebergang.mjs <bildordner> [--cls guardian] [--size 393x660] [--teile film,naht,halten]
 * film: misst ohne Zeichenaufrufe, also das Spiel und nicht die Softwaregrafik · naht: springt kurz vor die Übergabe und zeichnet wirklich · halten: überspringt mit dem Finger
 */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { Thumbs, wait } from './solo/kit.mjs';
const a = process.argv.slice(2), opt = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a[i + 1]; }, dir = a[0], cls = opt('cls', 'guardian'), [width, height] = opt('size', '393x660').split('x').map(Number), parts = opt('teile', 'film,naht,halten').split(','); mkdirSync(dir, { recursive: true });
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' }); await server.listen(); const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let code = 0;
const stage = async (blind = true) => {
  const c = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.on('pageerror', (e) => { code = 1; console.log('Fehler:', e.message.slice(0, 300)); });
  await p.addInitScript((v) => {
    window.__blind = v; for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const f = WebGL2RenderingContext.prototype[k]; WebGL2RenderingContext.prototype[k] = function (...q) { if (!window.__blind) f.apply(this, q); }; }
    window.__long = []; const where = () => { const x = window.__app; return !x ? 'laden' : x.prolog?.filming ? (window.__deck?.now?.rolling ? `film ${window.__clock()}` : 'vorbau') : x.screen; }; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push({ ms: Math.round(e.duration), at: Math.round(e.startTime), where: where() }); }).observe({ type: 'longtask', buffered: true });
  }, blind);
  await p.goto(`http://127.0.0.1:${server.httpServer.address().port}/?debug`); await p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 120000 });
  // Ohne Attrappe entfallen nur die Zeichenaufrufe der laufenden Bilder; einmalig gezeichnete Texturen (Boden, Himmel) und alles kurz vor der Übergabe entstehen echt
  if (!blind) await p.evaluate(() => { const r = window.__app.render, f = r.frame.bind(r); r.frame = (...q) => { window.__blind = !window.__deck?.now ? window.__app.screen !== 'game' : window.__deck.now.clock.t < 90.5; try { f(...q); } finally { window.__blind = false; } }; }); const t = await Thumbs.on(p);
  await p.evaluate(async () => { const { theDeck } = await import('/src/film/deck.ts'); window.__deck = theDeck; window.__clock = () => theDeck.now?.clock.t.toFixed(1); window.__app.updateSettings((s) => { s.quality = 'high'; }); }); await wait(500);
  await t.tap('.menu-entry', 'Neues Spiel'); await t.tap(`.class-row[data-fk="${cls}"]`); await t.tap('input.field'); await p.keyboard.type('Nyx'); await p.keyboard.press('Enter'); await wait(4000); await t.tap('.name-row button', 'Erstellen'); await p.waitForFunction(() => window.__deck.now?.rolling, null, { timeout: 120000 }); return { p, t, c };
};
const inside = () => { const x = window.__app; return x.screen === 'game' && x.session?.map.scene === 'prolog'; };
try {
  const top = (l) => l.sort((x, y) => y.ms - x.ms).slice(0, 8).map((x) => `${x.ms} ms (${x.where})`).join(', ') || 'keine';
  if (parts.includes('film')) {
    const { p, c } = await stage(), from = Date.now();
    await p.waitForFunction(() => window.__deck.now.clock.t > 91.5, null, { timeout: 400000 }); console.log(`Film bis 91,5 s in ${Math.round((Date.now() - from) / 1000)} s`);
    const report = await p.evaluate(() => window.__long); console.log('Blockaden vor dem Film:', top(report.filter((x) => !/^film/.test(x.where)))); const film = report.filter((x) => /^film/.test(x.where)); console.log(`Blockaden im Film (${film.length} über 50 ms):`, top(film)); await p.waitForFunction(inside, null, { timeout: 200000 }); await wait(4000); console.log('Blockaden danach:', top((await p.evaluate(() => window.__long)).slice(report.length))); await c.close();
  }
  if (parts.includes('naht')) {
    const { p, c } = await stage(false); await p.evaluate(() => { window.__deck.now.clock.seek(86.5); });
    await p.evaluate(() => { window.__shots = []; const r = window.__app.render, f = r.frame.bind(r), cv = r.canvas ?? document.querySelector('canvas'); r.frame = (s, dt) => { f(s, dt); const x = window.__app, k = x.screen === 'game' ? 'spiel' : 'film', l = window.__shots, t = window.__deck.now?.clock.t ?? 0; if (k === 'film' ? t > 90.5 : l.filter((q) => q.k === 'spiel').length < 40) { const w = 393, h = Math.round((w * cv.height) / cv.width), o = new OffscreenCanvas(w, h), g = o.getContext('2d'); g.drawImage(cv, 0, 0, w, h); const e = { k, t, url: null, time: s?.state?.time ?? null, who: s?.state?.actors.filter((q) => q.kind !== 'enemy').map((q) => [q.kind, +q.x.toFixed(2), +q.z.toFixed(2)]) }; l.push(e); void o.convertToBlob({ type: 'image/png' }).then((b) => { const rd = new FileReader(); rd.onload = () => { e.url = rd.result; }; rd.readAsDataURL(b); }); } }; });
    await p.waitForFunction(inside, null, { timeout: 200000 }); await p.waitForFunction(() => window.__shots.filter((q) => q.k === 'spiel').length >= 40, null, { timeout: 200000 }); await wait(500); const l = await p.evaluate(() => window.__shots), k = l.findIndex((q) => q.k === 'spiel'); assert.ok(k > 0, 'Kein Filmbild vor der Übergabe erfasst'); for (const [n, i] of [['film-letztes', k - 1], ['spiel-erstes', k], ['spiel-5', k + 5], ['spiel-30', k + 30]]) { const s = l[i]; writeFileSync(`${dir}/${n}.png`, Buffer.from(s.url.split(',')[1], 'base64')); console.log(n, s.t.toFixed(2), s.time?.toFixed(2) ?? '', JSON.stringify(s.who ?? '')); }
    await p.screenshot({ path: `${dir}/ankunft.png` }); await c.close();
  }
  if (parts.includes('halten')) {
    const { p, t, c } = await stage(); await wait(2500); const n = (await p.evaluate(() => window.__long)).length; await t.touch('touchStart', 7, width / 2, height / 2); await p.waitForFunction(() => !window.__app.prolog.filming, null, { timeout: 60000 }); await t.touch('touchEnd', 7); const skipped = Date.now(); await p.evaluate(() => { window.__blind = false; });
    await p.waitForFunction(inside, null, { timeout: 200000 }); console.log(`Mission ${Date.now() - skipped} ms nach dem Überspringen`); await wait(3000); const v = await p.evaluate(() => ({ device: window.__app.input.device, touch: document.querySelector('.touch') !== null, move: (window.__app.session.state.actors.find((q) => q.id === window.__app.session.localId)).action?.id ?? null })); console.log('Nach dem Halten:', JSON.stringify(v)); await p.screenshot({ path: `${dir}/nach-halten.png` }); assert.equal(v.device, 'touch'); assert.equal(v.move, null, 'Der Finger vom Film löst einen Schlag aus'); void n; await c.close();
  }
} catch (e) { code = 1; console.log('✗', e.message); }
await browser.close(); await server.close(); process.exit(code);
