/**
 * Die Auflösung bleibt: im Menü (auch mit gemerkter Stufe Niedrig), im 30-Hz-Takt des Stromsparmodus, beim Wählen eines Segens und danach, allein und zu zweit. Gestellt wird ein iPhone 15 Pro (393×800, Dichte 3, „Apple GPU“).
 * node e2e/aufloesung.mjs [--nur solo|takt|koop] [--quer] [--fertig: vorhandenen Bau benutzen] [--protokoll datei.json]
 * Die Zeichenaufrufe selbst entfallen: Die gestellte Grafikkarte hat also nichts zu tun, und jede Senkung wäre falsch. Rechenarbeit und Bildtakt sind echt.
 * Nach der Wahl hält die Seite zusätzlich fünfmal 130 ms an, so wie es beim Schließen des Fensters gemessen wurde; sonst hinge das Ergebnis vom Rechner ab.
 */
import { createServer } from 'vite';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { PASSWORD, buildAll, game, launch, steps, until, wait } from './spielserver.mjs';

const args = process.argv.slice(2), arg = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null), only = arg('--nur'), log = arg('--protokoll'), viewport = args.includes('--quer') ? { width: 852, height: 393 } : { width: 393, height: 800 }, out = {};
const s = steps(900, () => spawnSync('pkill', ['-KILL', '-P', String(process.pid)])); // nur eigene Kindprozesse
const phone = (o) => {
  if (o.low) localStorage.setItem('rd-bildstufe', JSON.stringify({ t: 'low', at: Date.now() }));
  if (o.half) { const raf = window.requestAnimationFrame.bind(window); let next = 0; window.requestAnimationFrame = (f) => { const g = (t) => { if (t >= next - 3) { next = Math.max(next + 33.333, t + 20); f(t); } else raf(g); }; return raf(g); }; }
  const P = WebGL2RenderingContext.prototype, get = P.getParameter; P.getParameter = function (k) { return k === 37446 || k === 7937 ? 'Apple GPU' : get.call(this, k); }; Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 });
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'blitFramebuffer', 'clear', 'clearBufferfv', 'clearBufferfi']) P[k] = () => {};
  const link = P.linkProgram; window.__links = 0; P.linkProgram = function (p) { window.__links++; return link.call(this, p); };
  // Übersetzt ist nicht gezeichnet: Der erste Gebrauch eines Programms kostet am Telefon noch einmal
  const use = P.useProgram, used = new WeakSet(); window.__used = used; window.__first = 0; P.useProgram = function (p) { if (p && !used.has(p)) { used.add(p); window.__first++; } return use.call(this, p); };
};
const browser = await launch(), errors = [];
async function open(url, name, o = {}) {
  const c = await browser.newContext({ viewport, screen: viewport, deviceScaleFactor: 3, hasTouch: true, isMobile: true, extraHTTPHeaders: name ? { 'x-forwarded-for': `10.0.1.${name.length}` } : {} }), p = await c.newPage(); await p.addInitScript(phone, o); p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(url); await until(p, () => window.__app?.screen === 'title');
  await p.evaluate(() => { const r = window.__app.render, draw = r.frame.bind(r), L = (window.__bilder = []); let last = performance.now(); r.frame = (g, dt) => { const n = performance.now(); draw(g, dt); L.push({ t: Math.round(n), ms: +(n - last).toFixed(1), scale: r.gov.scale, tier: r.gov.tier, ratio: +r.perf.pixelRatio.toFixed(3) }); last = n; }; });
  return p;
}
const now = (p) => p.evaluate(() => { const r = window.__app.render, c = document.getElementById('game'); return { ratio: r.perf.pixelRatio, tier: r.gov.tier, canvas: c.width / c.clientWidth, links: window.__links, first: window.__first, idle: r.gl.info.programs.filter((q) => !window.__used.has(q.program)).length, t: performance.now() }; });
/** Segen anbieten, wählen, stocken, acht Sekunden weiterspielen: Kein Bild darf unschärfer sein als das vor dem Fenster */
async function boon(p, offer, name) {
  await wait(4000); const before = await now(p); await offer(); await until(p, () => !!document.querySelector('button.gift')); await wait(1500);
  await p.evaluate(() => document.querySelector('button.gift').click()); await until(p, () => !document.querySelector('.dialog-veil'), null, 20_000);
  await p.evaluate(() => new Promise((ok) => { let n = 0; const f = () => { const t = performance.now(); while (performance.now() - t < 130); if (++n < 5) setTimeout(f, 40); else ok(); }; f(); }));
  await wait(8000); const after = await now(p), L = (await p.evaluate(() => window.__bilder)).filter((b) => b.t >= before.t), low = Math.min(...L.map((b) => b.ratio)); out[name] = { before, after, low, bilder: L };
  assert.ok(L.length > 100, `nur ${L.length} Bilder`); assert.equal(low, +before.ratio.toFixed(3), `${name}: Auflösung fiel von ${before.ratio.toFixed(2)} auf ${low} Pixel je Punkt`); assert.equal(after.tier, before.tier); assert.equal(after.canvas, before.canvas); assert.equal(after.links, before.links, 'nach dem Laden noch Programme übersetzt');
  assert.equal(before.idle, 0, `${before.idle} Programme übersetzt, aber beim Laden nicht gezeichnet`); assert.equal(after.first, before.first, 'ein Programm wurde erst im Spiel zum ersten Mal benutzt');
  s.ok(`${name}: ${before.ratio.toFixed(2)} Pixel je Punkt vor, während und nach der Wahl, längstes Bild ${Math.max(...L.map((b) => b.ms))} ms, nichts übersetzt oder erstmals gezeichnet`);
}
let code = 0, server = null, g = null;
try {
  if (only !== 'koop') { server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'silent' }); await server.listen(); }
  const local = () => `http://127.0.0.1:${server.httpServer.address().port}/`, woods = (p) => p.evaluate(() => { const a = window.__app; if (!a.character) a.createCharacter('Nyxa', 'shade'); a.profile.story.unlockedRegions = ['woods']; a.startExpedition('woods', 'wanderer'); });
  if (!only || only === 'takt') {
    // Gemerkte Senkung: gilt der Welt, nicht dem leichten Menü. Von Hand ist Hoch schärfer als Mittel.
    let p = await open(local(), undefined, { low: true }); await wait(3000); const m = await now(p); assert.equal(m.tier, 'low'); assert.ok(m.ratio >= 2, `Hauptmenü nach gemerkter Stufe Niedrig mit ${m.ratio.toFixed(2)} Pixeln je Punkt`);
    const pick = async (q) => { await p.evaluate((v) => window.__app.updateSettings((t) => { t.quality = v; }), q); await wait(300); return (await now(p)).ratio; }, high = await pick('high'), mid = await pick('medium'); assert.ok(high > mid, `Hoch ${high} gegen Mittel ${mid}`); s.ok(`Hauptmenü mit gemerkter Stufe Niedrig: ${m.ratio.toFixed(2)}; von Hand Mittel ${mid.toFixed(2)}, Hoch ${high.toFixed(2)}`); await p.context().close();
    // Stromsparmodus: 30 Bilder und gebremste Rechenzeit (15 ms) dürfen weder unscharf machen noch eine Stufe kosten
    p = await open(local(), undefined, { half: true }); await p.evaluate(() => { const r = window.__app.render, l = r.load.bind(r); r.load = () => l(15); }); await woods(p); await wait(25_000); await until(p, () => window.__app.render.perf.pixelRatio === 2.25, null, 4000); /* ein laufender Versuch endet in unter drei Sekunden */ const w = await now(p), B = (await p.evaluate(() => window.__bilder)).filter((b) => b.t > w.t - 20_000), soft = B.filter((b) => b.ratio < 2.24).reduce((a, b) => a + b.ms, 0) / 1000;
    assert.ok(soft < 4, `${soft.toFixed(1)} von 20 s unscharf`); await p.evaluate(() => window.__app.quitToTitle()); await wait(1500); const t = await now(p); await woods(p); await wait(2500); const again = await now(p), mem = await p.evaluate(() => localStorage.getItem('rd-bildstufe'));
    assert.deepEqual([w.ratio, t.ratio, again.ratio, again.tier, mem], [2.25, 2.25, 2.25, 'medium', null]); s.ok(`30-Hz-Takt: 2,25 Pixel je Punkt in Wald, Menü und nächster Karte, Versuch ${soft.toFixed(1)} s, keine Stufe verloren`); await p.context().close();
  }
  if (!only || only === 'solo') {
    const p = await open(local());
    await wait(4000); const menu = await now(p); assert.ok(menu.ratio >= 2, `Hauptmenü mit ${menu.ratio.toFixed(2)} Pixeln je Punkt`); s.ok(`Hauptmenü: ${menu.ratio.toFixed(2)} Pixel je Punkt`);
    await woods(p);
    await boon(p, () => p.evaluate(async () => { const { offerBoons } = await import('/src/sim/world/api.ts'), w = window.__app.session.world; offerBoons(w, w.players[0].id, { title: 'Der Kampf hallt nach' }); }), 'Allein');
    await p.evaluate(() => window.__app.quitToTitle()); await wait(3000); assert.equal((await now(p)).ratio, menu.ratio); s.ok('Zurück im Hauptmenü: gleiche Schärfe'); await p.context().close();
  }
  if (!only || only === 'koop') {
    await buildAll(args.includes('--fertig')); g = await game(); await g.start();
    const mk = async (name, cls) => { const p = await open(`${g.url}?debug`, name); await until(p, () => window.__app.account.state.status !== 'checking'); const r = await p.evaluate(([n, w]) => window.__app.account.register(n, w), [name, PASSWORD]); assert.ok(r.ok, r.message); await p.evaluate(([n, k]) => window.__app.createCharacter(n, k), [name, cls]); return p; };
    const A = await mk('Astra', 'guardian'), B = await mk('Boreas', 'arcanist'); await A.evaluate(() => { window.__app.go('lobby'); window.__app.hostCoop(); }); await until(A, () => window.__app.lobby.status === 'waiting');
    await B.evaluate((c) => { window.__app.go('lobby'); window.__app.joinCoop(c); }, await A.evaluate(() => window.__app.lobby.code)); await until(A, () => window.__app.lobby.players.length === 2); await B.evaluate(() => window.__app.setReady(true)); await until(A, () => window.__app.lobby.players.every((q) => q.local || q.ready));
    await A.evaluate(() => window.__app.enterHub()); const both = (r) => window.__app.screen === 'game' && window.__app.session?.state.spec.regionId === r && window.__app.session.state.actors.filter((a) => a.kind === 'player').length === 2; for (const p of [A, B]) await until(p, both, 'hub');
    await until(A, () => window.__app.lobby.players.every((q) => q.inWorld)); await A.evaluate(() => window.__app.startExpedition('woods', 'wanderer')); for (const p of [A, B]) await until(p, both, 'woods'); await g.act({ do: 'calm' }); s.ok('Zu zweit im Wald');
    await boon(A, () => g.act({ do: 'boon', name: 'Astra' }), 'Zu zweit'); await A.context().close(); await B.context().close();
  }
  assert.deepEqual(errors, []);
} catch (e) { code = 1; console.error('✗ nach:', s.last, '\n', e.message, errors); } finally { if (log) writeFileSync(log, JSON.stringify(out)); await browser.close(); await server?.close(); await g?.close(); process.exit(code); }
