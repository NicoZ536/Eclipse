/**
 * Laufprobe des Messblatts im gebauten Spiel. Gewöhnlich: Ablauf, Abbruch, Bericht, und danach ist alles wie vorher.
 *   npx vite build && node e2e/laufprobe.mjs [--bilder ordner]
 * Mit --last name[,name]: nennt der Bericht die richtige Ursache? Eine künstliche Last steckt dann in genau diesem Teil (karte, anzeige, uploads, schatten, boden, punkte, regler, finger), `keine` steht für den Lauf ohne Last, bei `bodenlos` kostet das Malen OHNE Vorabdruck mehr.
 * Gezeichnet wird dabei nicht (ohne Grafikkarte bestimmte sonst das Zeichnen allein die Bildrate), nur gerechnet, hochgeladen und gewartet. Die Last ist Warten auf dem Hauptfaden an genau der Stelle, die der Teil sonst braucht.
 *   KERN=webkit nimmt den Kern von Safari · LAUT=1 zeigt ganze Berichte · MS=24 Last je Bild
 */
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { preview } from 'vite';
import { chromium, draussen } from './browser.mjs';

const args = process.argv.slice(2), value = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : ''), loads = value('--last').split(',').filter(Boolean), dir = value('--bilder'), wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), cost = Number(process.env.MS ?? 24);
if (dir) { assert.ok(draussen(dir), 'Prüfbilder gehören nicht in den Arbeitsbaum'); mkdirSync(dir, { recursive: true }); }
const server = await preview({ preview: { port: 0, host: '127.0.0.1' }, logLevel: 'error' }), url = server.resolvedUrls.local[0], errors = [];
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 852, height: 283 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
await ctx.addInitScript((mute) => {
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { window.__copied = t; } } });
  const load = (window.__load = { part: '', ms: 0, busy() { const end = performance.now() + this.ms; while (performance.now() < end); }, hit(part) { if (this.part === part) this.busy(); } }), gl = WebGL2RenderingContext.prototype;
  // Höchstens einmal je Bild: Ein Teil wird so viel teurer, gleich wie oft er ruft
  let frame = 0; const once = (part) => { const key = `${part}At`; if (load.part === part && load[key] !== frame) { load[key] = frame; load.busy(); } }; const tick = () => { frame++; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
  for (const k of ['bufferSubData', 'texSubImage2D']) { const own = gl[k]; gl[k] = function (...a) { if (!(a[6] instanceof Element)) once('uploads'); return own.apply(this, a); }; }
  const clear = CanvasRenderingContext2D.prototype.clearRect; CanvasRenderingContext2D.prototype.clearRect = function (...a) { if (this.canvas.parentElement?.classList.contains('minimap')) once('karte'); return clear.apply(this, a); };
  if (mute) for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements', 'clear', 'blitFramebuffer']) { const own = gl[k]; gl[k] = function (...a) { if (!window.__mute) return own.apply(this, a); }; }
  if (mute) { const ext = gl.getExtension; gl.getExtension = function (n) { const e = ext.call(this, n); if (e && n === 'WEBGL_multi_draw' && !e.__quiet) { e.__quiet = true; for (const k of ['multiDrawArraysWEBGL', 'multiDrawElementsWEBGL', 'multiDrawElementsInstancedWEBGL', 'multiDrawArraysInstancedWEBGL']) { const own = e[k]; if (own) e[k] = function (...a) { if (!window.__mute) return own.apply(e, a); }; } } return e; }; }
}, loads.length > 0);
const page = await ctx.newPage(); page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' || /GL_INVALID|INVALID_/.test(m.text())) errors.push(m.text()); });
const shot = async (name) => { if (dir) await page.screenshot({ path: `${dir}/${name}.png` }); };
const press = (text) => page.getByText(text, { exact: true }).locator('visible=true').first().tap(), seen = (text, timeout = 8000) => page.getByText(text, { exact: false }).locator('visible=true').first().waitFor({ timeout });
const open = async () => { for (let i = 0; i < 12 && !(await page.getByText('Laufprobe', { exact: true }).locator('visible=true').count()); i++) { await page.getByLabel('Messblatt ein- oder ausklappen').tap(); await wait(400); } };
const ask = async () => { await open(); await press('Laufprobe'); }, report = async () => { await page.evaluate(() => { window.__copied = ''; }); await press('Bericht kopieren'); await page.waitForFunction(() => !!window.__copied, null, { timeout: 8000 }); return page.evaluate(() => window.__copied); };
const start = async () => { for (let i = 0; i < 5; i++) { await press('Starten'); try { await seen('Probe läuft', 3000); return; } catch { /* sehr schwere Bilder: aus dem Tipp wurde ein langer Druck */ } } throw new Error('startet nicht'); };
/** Alles, was die Probe verstellen könnte */
const setup = () => page.evaluate(() => {
  const a = window.__app, r = a.render, c = r.gl.getContext(), g = document.querySelector('.minimap canvas').getContext('2d');
  return { tour: r.tour, scale: r.gov.scale, tier: r.perf.tier, ratio: r.perf.pixelRatio, size: [r.gl.domElement.width, r.gl.domElement.height], every: r.pacer.every, tick: r.pacer.tick, settled: r.pacer.settled, shadows: r.gl.shadowMap.autoUpdate, print: [r.env.print.off, r.env.print.missing], meter: r.meter.every, styles: document.head.querySelectorAll('style').length, sample: String(a.input.sample).slice(0, 80), emit: String(a.emit).slice(0, 80), sub: String(c.bufferSubData).slice(0, 80), tex: String(c.texSubImage2D).slice(0, 80), map: String(g.clearRect).slice(0, 60) };
});
/** Was dem Spieler gehört: Charakter ohne Spielzeit, Kasse und Gebäude, Lauf und Funde */
const owned = () => page.evaluate(() => { const a = window.__app, { playTime, playedAt, ...hero } = a.character, run = a.session.state.run; void playTime; void playedAt; return JSON.parse(JSON.stringify({ hero, story: a.profile.story, sanctuary: a.profile.sanctuary, loot: run.loot, phase: run.phase, discovered: run.discovered, cleared: run.cleared, left: run.enemiesLeft, boons: run.boons, secrets: run.secrets, things: a.session.state.interactables.map((i) => [i.kind, i.state]), drops: a.session.state.pickups.length })); });
/** Fehlt auf der Grafikkarte etwas? Dasselbe Bild einmal wie es ist und einmal, nachdem alles neu hinüberging; dazu zweimal unverändert als Maßstab. Zahl der Bildpunkte, die um mehr als 8 von 255 abweichen */
const stale = () => page.evaluate(() => {
  const a = window.__app, r = a.render, cv = document.createElement('canvas'), { width: w, height: h } = r.gl.domElement; cv.width = w; cv.height = h; const g = cv.getContext('2d', { willReadFrequently: true }), still = () => { r.frame(a.session, 0); g.drawImage(r.gl.domElement, 0, 0); return g.getImageData(0, 0, w, h).data; }, off = (x, y) => { let n = 0; for (let i = 0; i < x.length; i += 4) if (Math.max(Math.abs(x[i] - y[i]), Math.abs(x[i + 1] - y[i + 1]), Math.abs(x[i + 2] - y[i + 2])) > 8) n++; return n; };
  still(); const one = still(), two = still(); let sent = 0; const anew = (x) => { if (!x) return; x.clearUpdateRanges?.(); if (x.updateRanges) x.updateRanges.length = 0; x.needsUpdate = true; sent++; };
  r.scene.traverse((o) => { if (o.geometry) { for (const k in o.geometry.attributes) { const q = o.geometry.attributes[k]; anew(q.isInterleavedBufferAttribute ? q.data : q); } anew(o.geometry.index); } anew(o.instanceMatrix); anew(o.instanceColor); if (o.isBatchedMesh) { anew(o._matricesTexture); anew(o._indirectTexture); anew(o._colorsTexture); } if (o.skeleton) anew(o.skeleton.boneTexture); });
  const three = still(); return { same: off(one, two), anew: off(two, three), sent };
});
const spot = () => page.evaluate(() => { const s = window.__app.session, m = s.state.actors.find((a) => a.id === s.localId); return { x: m.x, z: m.z }; });

await page.goto(`${url}?debug&messen`); await page.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 90000 });
await page.evaluate(() => { const a = window.__app; a.createCharacter('Nyxa', 'shade'); a.profile.story.unlockedRegions = ['woods']; a.startExpedition('woods', 'wanderer'); });
await page.waitForFunction(() => window.__app.screen === 'game' && !window.__app.curtain?.up, null, { timeout: 180000 }); await wait(3000); assert.equal(await page.evaluate(() => typeof window.__app.render.bench), 'function');

if (!loads.length) {
  // Ein Gegner daneben: höfliche Absage, nichts geschieht
  await page.evaluate(() => { const s = window.__app.session.state, me = s.actors.find((a) => a.id === window.__app.session.localId); s.actors.push({ ...me, id: 9001, team: 'foes', kind: 'enemy', defId: 'lost', x: me.x + 5, mem: {} }); }); await ask(); await seen('Ein Gegner ist in der Nähe'); await shot('gegner'); await press('Verstanden');
  await page.evaluate(() => { const s = window.__app.session.state; s.actors.splice(s.actors.findIndex((a) => a.id === 9001), 1); });
  await ask(); await seen('mit Absicht'); await seen('Das ist kein Fehler'); await shot('ansage'); await press('Abbrechen'); assert.equal((await setup()).tour, null, 'nur angesagt');
  await ask(); let before = await setup(), mine = await owned(); await start(); await wait(9000); await shot('hinweis'); assert.notEqual((await setup()).tour, null); await press('Abbrechen'); await seen('Alles wieder da'); await wait(800); assert.deepEqual(await setup(), before, 'nach dem Abbruch alles wie zuvor'); assert.deepEqual(await owned(), mine, 'Stand unberührt');
  await open(); assert.match(await report(), /Laufprobe[^]*abgebrochen nach \d+ s: von Hand/); await shot('blatt'); await press('Laufprobe'); before = await setup(); mine = await owned(); const from = await spot(); await start(); const t = Date.now(); await page.getByText('Probe fertig').first().waitFor({ timeout: 110000 }); const took = (Date.now() - t) / 1000; console.log(`Probe ${took.toFixed(1)} s`); assert.ok(took <= 80, `${took} s`);
  await shot('ende'); const to = await spot(); console.log(`Abstand vom Anfang ${Math.hypot(to.x - from.x, to.z - from.z).toFixed(2)} m`); const text = await report(); await press('Schließen'); await wait(800); assert.deepEqual(await setup(), before, 'nach der Probe alles wie zuvor'); assert.deepEqual(await owned(), mine, 'Spielstand, Beute und Fortschritt unberührt'); const px = await stale(); console.log(`Bild nach der Probe: ${px.same} Punkte Streuung, ${px.anew} Punkte anders nach ${px.sent} neu geschickten Feldern`); assert.ok(px.anew <= px.same + 20, 'auf der Grafikkarte fehlt etwas');
  console.log(process.env.LAUT ? text : text.slice(0, 7000)); for (const w of ['Laufprobe: dieselbe Strecke', 'laufen wie im Spiel\t', 'laufen, Boden ohne Vorabdruck\t', 'Boden ohne Vorabdruck', 'Danach geprüft: Regler', 'Stehen, Laufen und Kampf', 'gelaufene Strecke m']) assert.ok(text.includes(w), w); assert.ok(!text.includes('Nyxa'), 'kein Name');
}
if (loads.length) {
  const SAYS = { karte: 'das Neumalen der kleinen Karte', anzeige: 'die Oberfläche', uploads: 'das Hochladen', schatten: 'der Neubau der Schattenkarte', boden: 'der Vorabdruck des Bodens', bodenlos: 'Boden ohne Vorabdruck langsamer', punkte: 'die Zahl der Bildpunkte', regler: 'die Regler', finger: 'der Finger', laufen: 'Laufen ist langsamer als Stehen', keine: 'ist nicht belegt: Kein Unterschied' }, rows = [];
  await page.evaluate(() => {
    const a = window.__app, r = a.render, load = window.__load, gov = Object.getPrototypeOf(r.gov), own = gov.frame, shadow = r.gl.shadowMap, cast = shadow.render,  full = () => r.gl.domElement.width * r.gl.domElement.height; window.__mute = true; a.updateSettings((s) => { s.quality = 'medium'; }); // auf der niedrigen Stufe ließen sich die Bildpunkte nicht halbieren
    a.on('frame', () => load.hit('anzeige')); gov.frame = function (...x) { load.hit('regler'); return own.apply(this, x); }; shadow.render = function (...x) { /* der Bodendruck zeichnet ohne Lampen: dort entsteht keine Schattenkarte */ if (x[0].length && (this.autoUpdate || this.needsUpdate)) load.hit('schatten'); return cast.apply(this, x); };
    const { print } = r.env, press = print.print; print.print = function (gl, n) { if (n === undefined) load.hit(this.off ? 'bodenlos' : 'boden'); return press.call(this, gl, n); };
    const post = r.post, paint = post.render; post.render = function (...x) { const { ms } = load; if (load.part === 'punkte') { load.ms = (ms * 1.6 * this.target.width * this.target.height) / full(); load.busy(); load.ms = ms; } return paint.apply(this, x); };
    /* nur die Bewegung selbst */ a.on('frame', () => { const m = a.session?.state.actors.find((q) => q.id === a.session.localId); if (m && Math.hypot(m.x - m.px, m.z - m.pz) > 0.01) load.hit('laufen'); });
    // Ein Daumen, der tut, was dasteht: 60 Meldungen je Sekunde, solange er gebeten wird
    let moved = 0; addEventListener('touchmove', () => { const now = performance.now(); if (now - moved > 12) { moved = now; load.hit('finger'); } }, { passive: true }); setInterval(() => { if (/Jetzt den Daumen/.test(document.body.textContent)) document.getElementById('game').dispatchEvent(Object.assign(new Event('touchmove', { bubbles: true }), { touches: [{ clientX: 80, clientY: 200 }], changedTouches: [{ clientX: 80, clientY: 200 }], targetTouches: [] })); }, 16);
  });
  for (const part of loads) {
    await page.evaluate(([p, ms]) => { window.__load.part = p; window.__load.ms = ms; }, [part, cost]); await wait(1500); await ask(); await start(); await page.getByText('Probe fertig').first().waitFor({ timeout: 110000 }); const text = await report(); await press('Schließen'); await page.evaluate(() => { window.__load.part = ''; });
    const lines = text.slice(text.indexOf('Laufprobe: ')).split('\n'), end = lines.findIndex((l) => l.startsWith('Abschnitt\t')), said = lines.slice(1, end).join(' '), head = ['laufen', 'keine', 'bodenlos'].includes(part) ? said : lines.slice(1, end).find((l) => l.startsWith('Am meisten')) ?? '', right = head.includes(SAYS[part]) && (part !== 'boden' || said.includes('Boden ohne Vorabdruck schneller')); rows.push([part, right ? 'richtig' : 'FALSCH', said.slice(0, 420)]); console.log(rows.at(-1).join('\t')); if (process.env.LAUT || !right) console.log(lines.slice(end, lines.findIndex((l) => l.startsWith('Der Reihe nach')) + 1).join('\n'));
  }
  assert.ok(rows.every((r) => r[1] === 'richtig'), 'falsche Ursache genannt');
}
await browser.close(); await server.close(); const real = errors.filter((e) => !/GL Driver Message|favicon|Failed to load resource/ /* hier läuft kein Kontodienst */.test(e)); assert.deepEqual(real, []); console.log('ok'); process.exit(0);
