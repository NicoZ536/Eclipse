/**
 * Regler für Schärfe und Bildtakt im gebauten Spiel, mit künstlicher Last: Reagieren sie auf echte Last, lassen sie sich von Aussetzern und groben Zeitgebern nicht täuschen, und stimmt das Bild danach?
 *   npx vite build && node e2e/regler.mjs          KERN=webkit nimmt den Kern von Safari
 * Gezeichnet wird währenddessen nicht (ohne Grafikkarte bestimmte sonst das Zeichnen allein die Bildrate). An die Stelle der Grafikeinheit tritt eine gerechnete: Jedes Bild belegt sie so lange, wie es die Fläche
 * verlangt, fenceSync meldet danach fertig, und geweckt wird erst, wenn höchstens ein Bild wartet. Grobe Zeitgeber rasten wie in WebKit auf 30 ms ein. Alles andere ist das echte Spiel.
 */
import assert from 'node:assert/strict';
import { preview } from 'vite';
import { chromium } from './browser.mjs';

const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), errors = [], server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 852, height: 283 }, screen: { width: 852, height: 393 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true });
await ctx.addInitScript(() => {
  const L = (window.__last = { mute: false, /** ms je Bild bei voller Schärfe */ gpu: 0, fixed: 0.3, /** Raster der Zeitgeber */ raster: 0, /** ms zwischen zwei Weckrufen */ wake: 0, /** Aussetzer je Sekunde, Dauer */ stalls: 0, stall: 0, idle: 0, asked: 0 }), P = WebGL2RenderingContext.prototype, now = () => performance.now();
  const get = P.getParameter; P.getParameter = function (k) { return k === 37446 || k === 7937 ? 'Apple GPU' : get.call(this, k); }; if (navigator.maxTouchPoints < 2) Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 });
  for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements', 'clear', 'blitFramebuffer']) { const own = P[k]; P[k] = function (...a) { if (!L.mute) return own.apply(this, a); }; }
  const ext = P.getExtension; P.getExtension = function (n) { const e = ext.call(this, n); if (e && n === 'WEBGL_multi_draw' && !e.__quiet) { e.__quiet = true; for (const k of ['multiDrawArraysWEBGL', 'multiDrawElementsWEBGL', 'multiDrawElementsInstancedWEBGL', 'multiDrawArraysInstancedWEBGL']) { const own = e[k]; if (own) e[k] = function (...a) { if (!L.mute) return own.apply(e, a); }; } } return e; };
  const ends = new WeakMap(), fence = P.fenceSync, ask = P.getSyncParameter; P.fenceSync = function (...a) { const s = fence.apply(this, a); if (s) ends.set(s, L.idle); return s; };
  P.getSyncParameter = function (s, k) { L.asked++; return L.mute && k === this.SYNC_STATUS ? (now() >= (ends.get(s) ?? 0) ? this.SIGNALED : this.UNSIGNALED) : ask.call(this, s, k); };
  const later = window.setTimeout.bind(window); window.setTimeout = (f, ms = 0, ...a) => { const due = now() + Math.max(0, ms); return later(f, L.raster ? Math.ceil(due / L.raster) * L.raster - now() : ms, ...a); };
  const raf = window.requestAnimationFrame.bind(window); let next = 0; window.requestAnimationFrame = (f) => { const go = (t) => { const at = now(); if (L.mute && (L.idle > at + 17 || (L.wake && at < next - 4))) { raf(go); return; } if (L.wake) next = Math.max(next + L.wake, at + L.wake / 2); f(t); }; return raf(go); };
});
const page = await ctx.newPage(); page.on('pageerror', (e) => errors.push(e.message));
await page.goto(`${server.resolvedUrls.local[0]}?debug`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 90000 });
await page.evaluate(() => { const a = window.__app; a.createCharacter('Probe', 'shade'); a.profile.story.unlockedRegions = ['woods']; a.startExpedition('woods', 'wanderer'); });
await page.waitForFunction(() => window.__app.screen === 'game' && !window.__app.curtain?.up, null, { timeout: 180000 }); await wait(2000);

/** Gleiches Bild wie mit frisch angelegten Bildzielen? Anzahl der Bildpunkte, die um mehr als 8 von 255 abweichen; dazu, wie viele überhaupt etwas zeigen */
const picture = () => page.evaluate(() => {
  const a = window.__app, r = a.render, el = r.gl.domElement, cv = document.createElement('canvas'), w = (cv.width = el.width), h = (cv.height = el.height), g = cv.getContext('2d', { willReadFrequently: true }), still = () => { r.frame(a.session, 0); g.drawImage(el, 0, 0); return g.getImageData(0, 0, w, h).data; };
  still(); const one = still(), s = r.gov.scale; r.gov.scale = 0.75; r.resize(false); still(); r.gov.scale = s; r.resize(false); still(); const two = still(); let off = 0, lit = 0; for (let i = 0; i < one.length; i += 4) { if (Math.max(Math.abs(one[i] - two[i]), Math.abs(one[i + 1] - two[i + 1]), Math.abs(one[i + 2] - two[i + 2])) > 8) off++; if (one[i] + one[i + 1] + one[i + 2] > 30) lit++; }
  return { off, lit: lit / (w * h), size: [w, h], ratio: r.perf.pixelRatio, scale: r.gov.scale, tier: r.perf.tier };
});
const before = await picture(); console.log('Bild vorher', JSON.stringify(before)); assert.equal(before.scale, 1); assert.ok(before.lit > 0.2, 'kein schwarzes Bild');
await page.evaluate(() => {
  const a = window.__app, r = a.render, L = window.__last, post = r.post, paint = post.render, t = post.target, B = (window.__bilder = []); let full = 0, last = performance.now(), hit = 0; L.mute = true;
  post.render = function (...x) { const out = paint.apply(this, x), px = this.target.width * this.target.height; full = Math.max(full, px); L.idle = Math.max(L.idle, performance.now()) + L.gpu * (L.fixed + ((1 - L.fixed) * px) / full); return out; }; void t;
  const frame = r.frame.bind(r); r.frame = (s, dt) => { frame(s, dt); const n = performance.now(); B.push({ t: n, ms: n - last, scale: r.gov.scale, every: r.pacer.every }); last = n; };
  // Aussetzer außerhalb der eigenen Rechenzeit, wie Speicheraufräumen
  setInterval(() => { const n = performance.now(); if (L.stalls && n > hit) { hit = n + (1000 / L.stalls) * (0.6 + Math.random() * 0.8); while (performance.now() - n < L.stall); } }, 5);
});
/** Einen Abschnitt laufen lassen; `done` beendet ihn vorzeitig, sobald die Schärfe passt */
async function phase(name, set, secs, done) {
  const t = await page.evaluate((x) => { Object.assign(window.__last, { gpu: 5, raster: 0, wake: 0, stalls: 0, stall: 0, idle: 0, asked: 0 }, x); return performance.now(); }, set); let took = secs; const from = Date.now();
  while (Date.now() - from < secs * 1000) { await wait(500); if (done && (await page.evaluate(done))) { took = (Date.now() - from) / 1000; break; } }
  const r = await page.evaluate((t0) => { const l = window.__bilder.filter((b) => b.t >= t0), g = window.__app.render.gov, half = l.slice(l.length >> 1), dur = (half.at(-1).t - half[0].t) / 1000, gaps = half.map((b) => b.ms).sort((x, y) => x - y); return { fps: +((half.length - 1) / dur).toFixed(1), low: Math.min(...l.map((b) => b.scale)), end: g.scale, tier: g.tier, held: g.held, changes: l.filter((b, i) => i && b.scale !== l[i - 1].scale).length, mid: +gaps[gaps.length >> 1].toFixed(1), coarse: window.__app.render.meter.coarse, asks: +((window.__last.asked / ((performance.now() - t0) / 1000)).toFixed(1)) }; }, t);
  console.log(`${name.padEnd(44)} ${took.toFixed(0).padStart(3)} s  ${JSON.stringify(r)}`); return { ...r, took };
}
const soft = () => window.__app.render.gov.scale < 1, sharp = () => window.__app.render.gov.scale === 1;
const calm = await phase('leichte Last', {}, 8); assert.equal(calm.low, 1); assert.ok(calm.fps > 50, `der Rechner schafft nur ${calm.fps} Bilder: kein Urteil möglich`);
const rough = await phase('leichte Last, Zeitgeber im 30-ms-Raster', { raster: 30 }, 12); assert.equal(rough.low, 1);
const gaps = await phase('Aussetzer: 12 je Sekunde zu 45 ms', { stalls: 12, stall: 45, gpu: 6 }, 25); assert.equal(gaps.low, 1, 'Aussetzer senken die Schärfe nicht'); assert.ok(gaps.fps < 55, 'sie waren zu sehen');
const load = await phase('echte Last: 26 ms bei voller Schärfe', { gpu: 26 }, 30, soft); assert.ok(load.end < 1, 'echte Last wird erkannt');
const hold = await phase('… anhaltend', { gpu: 26 }, 12); assert.ok(hold.low < 1); assert.ok(hold.changes <= 4, 'ohne Pumpen');
const back = await phase('Last vorbei, Zeitgeber im 30-ms-Raster', { raster: 30 }, 40, sharp); assert.equal(back.end, 1, 'die volle Schärfe ist zurück');
const save = await phase('Stromsparmodus: 30 Weckrufe, 30-ms-Raster', { wake: 1000 / 30, raster: 30, gpu: 8 }, 25); assert.ok(Math.abs(save.fps - 30) < 2.5, `${save.fps} Bilder`); assert.ok(save.low >= 0.75); assert.ok(save.changes <= 6, `${save.changes} Umbauten`); assert.equal(save.tier, calm.tier);
const wake = await phase('Stromsparmodus aus (Schonzeit eine Minute)', {}, 90, sharp); assert.equal(wake.end, 1); assert.ok(wake.fps > 50);
await page.evaluate(() => { window.__last.mute = false; window.__last.gpu = 0; window.__last.idle = 0; }); await wait(1500); await page.evaluate(() => { const g = window.__app.render.gov; g.still(5); });
const after = await picture(); console.log('Bild nachher', JSON.stringify(after)); assert.deepEqual(after.size, before.size); assert.equal(after.ratio, before.ratio); assert.equal(after.scale, 1); assert.equal(after.tier, before.tier); assert.ok(after.off <= before.off + after.size[0] * after.size[1] * 0.001, `${after.off} Bildpunkte anders als mit frischen Bildzielen`); assert.ok(after.lit > 0.2);
await browser.close(); await server.close(); assert.deepEqual(errors, []); console.log('ok'); process.exit(0);
