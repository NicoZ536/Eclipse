/** Mehrspieler mit vier echten Browserkontexten gegen den Probedienst. node e2e/coop.mjs [--base /Eclipse/] [--shots ordner] [--fertig: vorhandenen Bau benutzen] */
import { chromium } from '@playwright/test';
import { build } from 'vite';
import { spawn, spawnSync } from 'node:child_process';
import { createServer as createTcp } from 'node:net';
import assert from 'node:assert/strict';
const args = process.argv.slice(2), arg = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : null), shots = arg('--shots'), base = arg('--base') ?? '/';
// Harte Grenze: Ein Fehler in der Bildschleife kann sonst auch das geordnete Schließen blockieren.
let step = 'Start'; const abort = (why) => { console.error('✗ abgebrochen:', why, 'nach:', step); spawnSync('pkill', ['-KILL', '-P', String(process.pid)]); process.exit(1); }; // nur eigene Kindprozesse
setTimeout(() => abort('Zeitlimit 900 s'), 900000).unref(); process.on('SIGTERM', () => abort('SIGTERM'));
if (!args.includes('--fertig')) { await build({ logLevel: 'error' }); await build({ logLevel: 'error', build: { ssr: 'server/probe.ts', outDir: 'dist-probe' } }); }
// Freier Port je Lauf: ein fremder oder übrig gebliebener Dienst darf das Ergebnis nicht verfälschen.
const PORT = await new Promise((r) => { const s = createTcp().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });
const service = spawn('node', ['dist-probe/probe.js'], { env: { ...process.env, ECLIPSE_PORT: String(PORT), ECLIPSE_BASE: base, ECLIPSE_PROBE: '1' }, stdio: ['ignore', 'pipe', 'inherit'] }); process.on('exit', () => service.kill());
await new Promise((ok, no) => { service.stdout.once('data', ok); service.once('exit', () => no(new Error('Probedienst nicht gestartet'))); });
const origin = `http://127.0.0.1:${PORT}`, url = origin + base, errors = [], outside = [];
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
// Geprüft wird das Netz, nicht das Bild: Nur jedes sechste Bild zeichnen, sonst läuft die Simulation auf langsamen CI-Rechnern weit unter Echtzeit (dt ist auf 0,1 s begrenzt).
const thin = (p) => p.evaluate(() => { const r = window.__app.render, draw = r.frame.bind(r); let n = 0; r.frame = (s, dt) => { if (n++ % 6 === 0) draw(s, dt); }; });
// Vier Seiten mit Softwarezeichnung überfordern kleine Rechner schon beim Laden. Ohne --shots entfallen darum die Zeichenaufrufe selbst; alles andere läuft unverändert.
const blind = () => { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) WebGL2RenderingContext.prototype[k] = () => {}; };
const until = (p, f, arg, ms = 150000) => p.waitForFunction(f, arg, { timeout: ms }), from = Date.now(), ok = (s) => { step = s; console.log('✓', s, `(${Math.round((Date.now() - from) / 1000)} s)`); };
const probe = async (x) => (await fetch(`${url}api/probe`, { method: 'POST', body: JSON.stringify(x) })).json();
const hero = async (name) => (await probe({ do: 'state' })).actors?.find((a) => a.name === name), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const soon = async (what, f, ms = 150000) => { const t = Date.now(); for (;;) { const r = await f(); if (r) return r; if (Date.now() - t > ms) throw new Error(`Zeitlimit: ${what}`); await wait(250); } };
const visit = async (p, q = '') => { await p.goto(`${url}?debug${q}`); await until(p, () => !!window.__app && window.__app.screen !== 'loading', null, 150000); await thin(p); };
const pages = new Map();
const mk = async (name, cls, q = '') => {
  const c = await browser.newContext({ viewport: { width: 320, height: 180 } }), p = await c.newPage(); pages.set(name, p); if (!shots) await p.addInitScript(blind); p.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  for (const type of ['request', 'websocket']) p.on(type, (r) => { const u = new URL(r.url()); if (/^(http|ws)/.test(u.protocol) && !u.pathname.startsWith(base)) outside.push(u.pathname); });
  await visit(p, q); assert.equal(await p.evaluate(async (n) => (await fetch('api/register', { method: 'POST', body: JSON.stringify({ name: n, password: 'nur im Probedienst' }) })).status, name), 200);
  await p.evaluate(([n, k]) => { const a = window.__app; a.updateSettings((s) => { s.quality = 'low'; }); a.createCharacter(n, k); }, [name, cls]); return p;
};
const join = (p, code) => p.evaluate((c) => { window.__app.go('lobby'); window.__app.joinCoop(c); }, code);
/** Der Spieler tut in jedem Bild, was `window.__act` sagt. */
const steer = (p) => p.evaluate(() => { const s = window.__app.session, o = s.update.bind(s); let n = 0; s.update = (dt, i) => { window.__act?.(i, s, n++); o(dt, i); }; });
let code = 0;
try {
  const A = await mk('Astra', 'guardian'); await A.evaluate(() => { window.__app.go('lobby'); window.__app.hostCoop(); }); await until(A, () => window.__app.lobby.status === 'waiting');
  const { room, link } = await A.evaluate(() => ({ room: window.__app.lobby.code, link: window.__app.lobby.link })); assert.match(room, /^[A-HJKMNP-Z2-9]{6}$/); assert.equal(link, `${url}?koop=${room}`); ok('Raum offen, Einladungslink zeigt auf die Spielseite');
  // Der Link geht über den Messenger, das Telefon verwirft dabei den Tab.
  await A.goto('about:blank'); const B = await mk('Boreas', 'guardian', `&koop=${room}`); assert.equal(await B.evaluate(() => window.__app.invite), room);
  await join(B, room); await until(B, () => window.__app.lobby.needClass?.taken.includes('guardian')); if (shots) await B.screenshot({ path: `${shots}/klasse.png` }); ok('Doppelte Klasse abgewiesen, obwohl die Leitung gerade fort ist');
  await B.evaluate(() => { const a = window.__app; a.createCharacter('Boreas', 'arcanist'); a.enterHub(); }); await until(B, () => window.__app.lobby.players.length === 2); ok('Wechsel auf freie Klasse führt in den Raum');
  await visit(A); await until(A, () => window.__app.screen === 'lobby' && window.__app.lobby.role === 'host' && window.__app.lobby.players.length === 2); assert.equal(await A.evaluate(() => window.__app.lobby.code), room); ok('Leitung lädt neu und sitzt wieder auf ihrem Platz');
  const C = await mk('Cyra', 'shade'), D = await mk('Doran', 'soulcaller'); await join(C, room); await join(D, room); await until(A, () => window.__app.lobby.players.length === 4); ok('Vier Spieler, vier Klassen');
  const E = await mk('Edda', 'shade'); await join(E, room); await until(E, () => window.__app.lobby.status === 'failed' || window.__app.lobby.needClass); assert.equal(await A.evaluate(() => window.__app.lobby.players.length), 4); await E.context().close(); pages.delete('Edda'); ok('Der Fünfte wird abgewiesen');
  const all = [A, B, C, D]; await A.evaluate(() => window.__app.enterHub()); await until(A, () => document.body.textContent.includes('nicht alle bereit')); for (const p of [B, C, D]) await p.evaluate(() => window.__app.setReady(true)); await until(A, () => window.__app.lobby.players.filter((p) => !p.local).every((p) => p.ready)); if (shots) await A.screenshot({ path: `${shots}/lobby.png` });
  await A.evaluate(() => window.__app.enterHub()); const four = () => window.__app.screen === 'game' && window.__app.session?.state.actors.filter((a) => a.kind === 'player').length === 4; for (const p of all) await until(p, four); ok('Gemeinsame Zuflucht erst, wenn alle bereit sind');
  await until(A, () => window.__app.lobby.players.every((p) => p.inWorld)); assert.equal(await B.evaluate(() => window.__app.startExpedition('woods', 'wanderer').ok), false); assert.equal(await A.evaluate(() => window.__app.startExpedition('woods', 'wanderer').ok), true);
  for (const p of all) await until(p, () => window.__app.session?.state.spec.regionId === 'woods' && window.__app.session.state.actors.filter((a) => a.kind === 'player').length === 4); await probe({ do: 'calm' });
  const maps = await Promise.all(all.map((p) => p.evaluate(() => { const s = window.__app.session, m = s.map; return JSON.stringify([s.state.spec, m.rooms.map((r) => [r.id, r.x, r.z, r.r])]); }))); for (const m of maps) assert.equal(m, maps[0]); await until(A, () => window.__app.lobby.players.every((p) => p.inWorld)); ok('Gemeinsame Expedition mit gleicher Karte');

  const at = (p, n) => p.evaluate((name) => { const a = window.__app.session.state.actors.find((x) => x.name === name); return { x: a.x, z: a.z }; }, n), far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  for (const p of all) await steer(p); const b0 = await hero('Boreas'); await B.evaluate(() => { window.__act = (i) => { i.mz = 1; }; }); await soon('Boreas läuft', async () => far(await hero('Boreas'), b0) > 1.5); await B.evaluate(() => { window.__act = null; }); await soon('gleicher Ort überall', async () => { const s = await hero('Boreas'); return (await Promise.all([A, B, D].map((p) => at(p, 'Boreas')))).every((q) => far(q, s) < 0.3); }); ok('Bewegung bei Server und Mitspielern gleich');
  const { id } = await probe({ do: 'foe', name: 'Boreas' }); await until(B, (e) => window.__app.session.state.actors.some((a) => a.id === e), id); await B.evaluate((e) => { window.__act = (i, s, n) => { const x = s.state.actors.find((a) => a.id === e); if (x) { i.aimX = x.x; i.aimZ = x.z; i.buttons = n % 8 < 4 ? 1 : 0; } }; }, id);
  await soon('Gegner verliert Leben', async () => { const e = (await probe({ do: 'state' })).actors.find((a) => a.id === id); return !e || e.dead || e.hp < e.max * 0.7; }); await until(C, (e) => { const x = window.__app.session.state.actors.find((a) => a.id === e); return !x || x.dead || x.hp < x.stats.maxHp * 0.75; }, id); await B.evaluate(() => { window.__act = null; }); if (shots) await C.screenshot({ path: `${shots}/kampf.png` }); await probe({ do: 'calm' }); ok('Kampf wirkt beim Server und bei allen');
  await probe({ do: 'fell', name: 'Boreas' }); for (const p of all) await until(p, () => window.__app.session.state.actors.find((a) => a.name === 'Boreas').downed); await probe({ do: 'gather', name: 'Boreas' }); await C.evaluate(() => { window.__act = (i) => { i.buttons |= 512; }; });
  for (const p of all) await until(p, () => !window.__app.session.state.actors.find((a) => a.name === 'Boreas').downed); await C.evaluate(() => { window.__act = null; }); assert.equal((await hero('Boreas')).dead, false); ok('Gefallen und von einem Gefährten aufgerichtet');

  await D.evaluate(() => window.__app.leaveCoop()); await until(D, () => window.__app.screen === 'result' && window.__app.character.stats.runs === 1 && !window.__app.summary.victory); await until(A, () => window.__app.session.state.actors.filter((a) => a.kind === 'player').length === 3 && !window.__app.session.state.actors.some((a) => a.kind === 'companion')); ok('Einer geht und wird abgerechnet, die anderen spielen weiter');
  const own = await B.evaluate(() => window.__app.session.localId); await B.goto('about:blank'); await until(A, () => window.__app.lobby.players.some((p) => p.name === 'Boreas' && !p.connected)); await visit(B); await until(B, () => window.__app.screen === 'game' && window.__app.session?.state.spec.regionId === 'woods'); assert.equal(await B.evaluate(() => window.__app.session.localId), own); await until(A, () => window.__app.lobby.players.every((p) => p.connected && p.inWorld)); ok('Einer lädt neu und kehrt in dieselbe Figur zurück');
  await C.evaluate(() => window.__app.coop.t.ws.close()); await until(C, () => window.__app.lobby.status === 'reconnecting', null, 5000).catch(() => {}); await until(C, () => window.__app.lobby.status === 'connected' && window.__app.lobby.players.every((p) => p.inWorld)); ok('Abgerissene Leitung verbindet sich von selbst neu');
  await A.evaluate(() => window.__app.quitToTitle()); await until(A, () => window.__app.screen === 'title' && window.__app.character.stats.runs === 1); await until(B, () => window.__app.lobby.role === 'host'); assert.equal(await C.evaluate(() => window.__app.lobby.players.find((p) => p.host).name), 'Boreas'); ok('Leitung geht, der Nächste führt');
  await probe({ do: 'end', victory: true }); for (const p of [B, C]) await until(p, () => window.__app.screen === 'result' && window.__app.summary.victory && window.__app.character.stats.runs === 1, null, 90000); if (shots) await B.screenshot({ path: `${shots}/ergebnis.png` }); ok('Gemeinsamer Abschluss, Abrechnung für jeden');
  for (const p of [B, C]) await p.evaluate(() => window.__app.returnToHub()); for (const p of [B, C]) await until(p, () => window.__app.screen === 'game' && window.__app.session.state.run.phase === 'hub'); await C.evaluate(() => window.__app.quitToTitle()); await until(B, () => { const l = window.__app.session.state.actors; return l.some((a) => a.kind === 'companion') && l.filter((a) => a.kind === 'player').length === 1; }); ok('Der Letzte bleibt mit seinem Begleiter am Feuer');
  assert.deepEqual(errors, []); assert.deepEqual(outside, []); if (base !== '/') { const r = await fetch(origin + base.slice(0, -1) + '?koop=ABCDEF', { redirect: 'manual' }); assert.equal(r.headers.get('location'), `${base}?koop=ABCDEF`); ok('Alles bleibt unter dem Unterpfad'); }
} catch (e) {
  code = 1; console.error('✗ nach:', step, '\n', e, errors);
  // Zustand aller Seiten ausgeben, damit ein Fehlschlag ohne Wiederholung erklärbar ist.
  for (const [name, p] of pages) console.error(name, await Promise.race([wait(8000).then(() => 'antwortet nicht'), p.evaluate(async () => {
    const a = window.__app; if (!a) return location.href; const st = a.session?.state; let n = 0; const t0 = performance.now(); while (performance.now() - t0 < 1500) { await new Promise((r) => requestAnimationFrame(r)); n++; }
    return JSON.stringify({ screen: a.screen, lobby: { ...a.lobby, players: a.lobby.players.map((q) => [q.name, q.classId, q.ready, q.connected, q.inWorld]) }, bilder: n, phase: st?.run.phase, region: st?.spec.regionId, actors: st?.actors.filter((q) => q.kind !== 'enemy').map((q) => [q.name, +q.x.toFixed(1), +q.z.toFixed(1), Math.round(q.hp), q.downed]) });
  }).catch(String)])); console.error('Dienst', JSON.stringify(await probe({ do: 'state' }).catch(String)).slice(0, 1500));
} finally { await browser.close(); service.kill(); process.exit(code); }
