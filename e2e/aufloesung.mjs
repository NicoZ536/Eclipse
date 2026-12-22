/**
 * Die Auflösung bleibt: im Menü, beim Wählen eines Segens und danach, allein und zu zweit. Gestellt wird ein iPhone 15 Pro (393×800, Dichte 3, „Apple GPU“).
 * node e2e/aufloesung.mjs [--nur solo|koop] [--quer] [--fertig: vorhandenen Bau benutzen] [--protokoll datei.json]
 * Die Zeichenaufrufe selbst entfallen: Die gestellte Grafikkarte hat also nichts zu tun, und jede Senkung wäre falsch. Rechenarbeit und Bildtakt sind echt.
 * Nach der Wahl hält die Seite zusätzlich fünfmal 130 ms an, so wie es beim Schließen des Fensters gemessen wurde; sonst hinge das Ergebnis vom Rechner ab.
 */
import { createServer } from 'vite';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { PASSWORD, buildAll, game, launch, steps, until, wait } from './spielserver.mjs';

const args = process.argv.slice(2), arg = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null), only = arg('--nur'), log = arg('--protokoll'), viewport = args.includes('--quer') ? { width: 852, height: 393 } : { width: 393, height: 800 }, out = {};
const s = steps(420, () => spawnSync('pkill', ['-KILL', '-P', String(process.pid)])); // nur eigene Kindprozesse
const phone = () => {
  const P = WebGL2RenderingContext.prototype, get = P.getParameter; P.getParameter = function (k) { return k === 37446 || k === 7937 ? 'Apple GPU' : get.call(this, k); }; Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 5 });
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'blitFramebuffer', 'clear', 'clearBufferfv', 'clearBufferfi']) P[k] = () => {};
  const link = P.linkProgram; window.__links = 0; P.linkProgram = function (p) { window.__links++; return link.call(this, p); };
};
const browser = await launch(), errors = [];
async function open(url, name) {
  const c = await browser.newContext({ viewport, screen: viewport, deviceScaleFactor: 3, hasTouch: true, isMobile: true, extraHTTPHeaders: name ? { 'x-forwarded-for': `10.0.1.${name.length}` } : {} }), p = await c.newPage(); await p.addInitScript(phone); p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(url); await until(p, () => window.__app?.screen === 'title');
  await p.evaluate(() => { const r = window.__app.render, draw = r.frame.bind(r), L = (window.__bilder = []); let last = performance.now(); r.frame = (g, dt) => { const n = performance.now(); draw(g, dt); L.push({ t: Math.round(n), ms: +(n - last).toFixed(1), scale: r.gov.scale, tier: r.gov.tier, ratio: +r.perf.pixelRatio.toFixed(3) }); last = n; }; });
  return p;
}
const now = (p) => p.evaluate(() => { const r = window.__app.render, c = document.getElementById('game'); return { ratio: r.perf.pixelRatio, tier: r.gov.tier, canvas: c.width / c.clientWidth, links: window.__links, t: performance.now() }; });
/** Segen anbieten, wählen, stocken, acht Sekunden weiterspielen: Kein Bild darf unschärfer sein als das vor dem Fenster */
async function boon(p, offer, name) {
  await wait(4000); const before = await now(p); await offer(); await until(p, () => !!document.querySelector('button.gift')); await wait(1500);
  await p.evaluate(() => document.querySelector('button.gift').click()); await until(p, () => !document.querySelector('.dialog-veil'), null, 20_000);
  await p.evaluate(() => new Promise((ok) => { let n = 0; const f = () => { const t = performance.now(); while (performance.now() - t < 130); if (++n < 5) setTimeout(f, 40); else ok(); }; f(); }));
  await wait(8000); const after = await now(p), L = (await p.evaluate(() => window.__bilder)).filter((b) => b.t >= before.t), low = Math.min(...L.map((b) => b.ratio)); out[name] = { before, after, low, bilder: L };
  assert.ok(L.length > 100, `nur ${L.length} Bilder`); assert.equal(low, +before.ratio.toFixed(3), `${name}: Auflösung fiel von ${before.ratio.toFixed(2)} auf ${low} Pixel je Punkt`); assert.equal(after.tier, before.tier); assert.equal(after.canvas, before.canvas); assert.equal(after.links, before.links, 'nach dem Laden noch Programme übersetzt');
  s.ok(`${name}: ${before.ratio.toFixed(2)} Pixel je Punkt vor, während und nach der Wahl, längstes Bild ${Math.max(...L.map((b) => b.ms))} ms, nichts übersetzt`);
}
let code = 0, server = null, g = null;
try {
  if (only !== 'koop') {
    server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'silent' }); await server.listen(); const p = await open(`http://127.0.0.1:${server.httpServer.address().port}/`);
    await wait(4000); const menu = await now(p); assert.ok(menu.ratio >= 2, `Hauptmenü mit ${menu.ratio.toFixed(2)} Pixeln je Punkt`); s.ok(`Hauptmenü: ${menu.ratio.toFixed(2)} Pixel je Punkt`);
    await p.evaluate(() => { const a = window.__app; a.createCharacter('Nyxa', 'shade'); a.profile.story.unlockedRegions = ['woods']; a.startExpedition('woods', 'wanderer'); });
    await boon(p, () => p.evaluate(async () => { const { offerBoons } = await import('/src/sim/world/api.ts'), w = window.__app.session.world; offerBoons(w, w.players[0].id, { title: 'Der Kampf hallt nach' }); }), 'Allein');
    await p.evaluate(() => window.__app.quitToTitle()); await wait(3000); assert.equal((await now(p)).ratio, menu.ratio); s.ok('Zurück im Hauptmenü: gleiche Schärfe'); await p.context().close();
  }
  if (only !== 'solo') {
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
