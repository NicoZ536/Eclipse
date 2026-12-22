/** Koop mit zwei echten Browser-Instanzen über WebRTC. node e2e/coop.mjs [--peerserver] [--shots ordner] */
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { spawn, spawnSync } from 'node:child_process';
import { createServer as createTcp } from 'node:net';
import assert from 'node:assert/strict';
const args = process.argv.slice(2), alt = args.includes('--peerserver'), shots = args.includes('--shots') ? args[args.indexOf('--shots') + 1] : null;
// Freier Port je Lauf: ein fremder oder übrig gebliebener Server darf das Ergebnis nicht verfälschen.
const PORT = await new Promise((r) => { const s = createTcp().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });
const sig = alt ? spawn('node', ['node_modules/peer/dist/bin/peerjs.js', '--port', String(PORT), '--host', '127.0.0.1', '--path', '/'], { stdio: 'inherit' }) : spawn('node', ['server/signaling.mjs'], { env: { ...process.env, PORT: String(PORT) }, stdio: 'inherit' });
process.on('exit', () => sig.kill());
// Harte Grenze: Ein Fehler in der Bildschleife kann sonst auch das geordnete Schließen blockieren.
let step = 'Start'; const abort = (why) => { console.error('✗ abgebrochen:', why, 'nach:', step); spawnSync('pkill', ['-KILL', '-P', String(process.pid)]); process.exit(1); }; // nur eigene Kindprozesse
setTimeout(() => abort('Zeitlimit 280 s'), 280000).unref(); process.on('SIGTERM', () => abort('SIGTERM'));
const server = await createServer({ server: { port: 0, host: '127.0.0.1', hmr: false }, logLevel: 'error' }); await server.listen(); const url = `http://127.0.0.1:${server.httpServer.address().port}/`;
const opts = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-features=WebRtcHideLocalIpsWithMdns'] };
const browsers = [await chromium.launch(opts), await chromium.launch(opts)], errors = [];
const mk = async (b, n, cls, q = '') => { const p = await b.newPage({ viewport: { width: 480, height: 270 } }); p.on('pageerror', (e) => errors.push(`${n}: ${e.message}`)); await p.goto(url + q); await p.waitForFunction(() => window.__app?.screen === 'title', null, { timeout: 90000 }); await p.evaluate(([name, c, port]) => { const a = window.__app; a.updateSettings((s) => { s.signalingUrl = `ws://127.0.0.1:${port}/peerjs`; s.quality = 'low'; }); a.createCharacter(name, c); }, [n, cls, PORT]); await thin(p); return p; };
// Geprüft wird das Netz, nicht das Bild: Nur jedes sechste Bild zeichnen, sonst läuft die Simulation auf langsamen CI-Rechnern weit unter Echtzeit (dt ist auf 0,1 s begrenzt).
const thin = (p) => p.evaluate(() => { const r = window.__app.render, draw = r.frame.bind(r); let n = 0; r.frame = (s, dt) => { if (n++ % 6 === 0) draw(s, dt); }; });
const until = (p, f, arg, ms = 45000) => p.waitForFunction(f, arg, { timeout: ms }); const ok = (s) => { step = s; console.log('✓', s); };
let code = 0;
try {
  await new Promise((r) => setTimeout(r, 1500)); assert.equal(sig.exitCode, null, 'Signalisierungsserver nicht gestartet');
  const A = await mk(browsers[0], 'Astra', 'guardian'); await A.evaluate(() => { window.__app.hostCoop(); window.__app.go('lobby'); }); await until(A, () => window.__app.lobby.status === 'waiting');
  const room = await A.evaluate(() => window.__app.lobby.code); assert.match(room, /^[A-Z0-9]{6}$/); ok('Host erhält Einladungscode');
  // Der Host verschickt den Link, sein Browser verwirft dabei den Tab; der Gast tippt sofort darauf.
  await A.goto('about:blank'); const B = await mk(browsers[1], 'Boreas', 'arcanist'); await B.evaluate((c) => { window.__app.joinCoop(c); window.__app.go('lobby'); }, room);
  await until(B, () => window.__app.lobby.note?.includes('niemand da')); await B.getByText('Bitte deinen Gastgeber, zu Eclipse zurückzukehren.').waitFor(); assert.equal(await B.evaluate(() => window.__app.lobby.status), 'connecting'); if (shots) await B.screenshot({ path: `${shots}/coop-warten.png` }); ok('Gast wartet auf den abwesenden Host, statt zu scheitern');
  await A.goto(url); await until(A, () => window.__app?.screen === 'lobby' && window.__app.lobby.role === 'host' && window.__app.lobby.status !== 'opening', null, 60000); await thin(A); assert.equal(await A.evaluate(() => window.__app.lobby.code), room); ok('Host lädt neu: Einladung wieder unter demselben Code offen');
  await until(B, () => window.__app.lobby.status === 'connected' && window.__app.lobby.players.length === 2, null, 40000); await until(A, () => window.__app.lobby.players.length === 2); ok('Beitritt per Code ohne weiteres Zutun, beide in der Lobby');
  await A.evaluate(() => window.__app.setReady(true)); await B.evaluate(() => window.__app.setReady(true)); for (const p of [A, B]) await until(p, () => window.__app.screen === 'game' && window.__app.session?.state.actors.filter((a) => a.kind === 'player').length === 2); ok('Gemeinsame Heimatbasis');
  await A.evaluate(() => window.__app.startExpedition('woods', 'wanderer')); await until(B, () => window.__app.session?.state.spec.regionId === 'woods' && window.__app.session.state.actors.filter((a) => a.kind === 'player').length === 2); assert.deepEqual(await A.evaluate(() => window.__app.session.state.spec), await B.evaluate(() => window.__app.session.state.spec)); ok('Gemeinsame Expedition mit identischer Karte');
  // Nur der gezielt erzeugte Gegner soll mitspielen: Streifende Gegner könnten die untätige Host-Figur sonst je nach Seed vor der Wiederbelebung fällen.
  await A.evaluate(() => { const w = window.__app.session.world; w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); for (const e of w.state.actors.filter((a) => a.kind === 'enemy')) w.removeActor(e.id); });
  const pos = (p, n) => p.evaluate((name) => { const a = window.__app.session.state.actors.find((x) => x.name === name); return { x: a.x, z: a.z, hp: a.hp }; }, n), d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const b0 = await pos(B, 'Boreas'); await B.keyboard.down('KeyS'); await B.waitForTimeout(700); await B.keyboard.up('KeyS'); await B.waitForTimeout(2500); const b1 = await pos(B, 'Boreas'), b2 = await pos(A, 'Boreas'); assert.ok(d(b0, b1) > 0.5, 'Client bewegt sich'); assert.ok(d(b1, b2) < 0.4, `Abweichung ${d(b1, b2)}`); ok('Client-Bewegung synchron');
  await A.evaluate(() => { const w = window.__app.session.world, p = w.players[1]; const e = w.spawnEnemy('cursed_knight', p.x + 2, p.z, { level: 1 }); e.stats.moveSpeed = 0; window.__e = e.id; w.status(w.players[0], 'invulnerable', 600); }); const eid = await A.evaluate(() => window.__e); await until(B, (id) => window.__app.session.state.actors.some((a) => a.id === id), eid);
  await B.evaluate((id) => { const s = window.__app.session, o = s.update.bind(s); let n = 0; s.update = (dt, i) => { const e = s.state.actors.find((a) => a.id === id); if (e && window.__fight) { i.aimX = e.x; i.aimZ = e.z; i.buttons = ++n % 8 < 4 ? 1 : 0; } o(dt, i); }; window.__fight = true; }, eid); await until(A, (id) => { const e = window.__app.session.state.actors.find((a) => a.id === id); return !e || e.hp < e.stats.maxHp * 0.7; }, eid, 60000); ok('Angriffe des Clients treffen Gegner beim Host');
  if (shots) { await A.screenshot({ path: `${shots}/coop-a.png` }); await B.screenshot({ path: `${shots}/coop-b.png` }); }
  await B.evaluate(() => { window.__fight = false; window.__app.coop.t.pc.close(); window.__app.coop.t.close(); window.__app.coop.lost(); }); await until(B, () => window.__app.lobby.status === 'reconnecting', null, 5000); await until(B, () => window.__app.lobby.status === 'connected', null, 40000); await until(A, () => window.__app.lobby.status === 'connected' && window.__app.coop.link?.entered, null, 40000); await B.waitForTimeout(1500); assert.ok(d(await pos(A, 'Boreas'), await pos(B, 'Boreas')) < 0.5); ok('Wiederverbindung mit derselben Figur');
  await A.evaluate(() => { const w = window.__app.session.world; w.damage(null, w.players[1], { amount: 1e7, flat: true, element: 'physical' }); }); await until(B, () => window.__app.session.state.actors.find((a) => a.name === 'Boreas').downed); ok('Gefallen-Zustand synchron');
  await A.evaluate(() => { const w = window.__app.session.world, p = w.players; p[0].x = p[1].x + 1; p[0].z = p[1].z; const s = window.__app.session, o = s.update.bind(s); s.update = (dt, i) => { i.buttons |= 512; o(dt, i); }; }); await until(B, () => !window.__app.session.state.actors.find((a) => a.name === 'Boreas').downed, null, 60000); ok('Wiederbelebung durch Partner');
  await A.evaluate(() => window.__app.session.world.endRun(true)); for (const p of [A, B]) await until(p, () => window.__app.screen === 'result', null, 90000); /* rund 30 Bilder, CI schafft teils unter 1 je Sekunde */ ok('Gemeinsamer Abschluss, Abrechnung auf beiden Seiten');
  await A.evaluate(() => window.__app.returnToHub()); await B.evaluate(() => window.__app.returnToHub()); await until(B, () => window.__app.screen === 'game' && window.__app.session.state.run.phase === 'hub'); ok('Rückkehr zur Basis');
  await B.evaluate(() => window.__app.quitToTitle()); await until(A, () => window.__app.session.state.actors.some((a) => a.kind === 'companion') && window.__app.session.state.actors.filter((a) => a.kind === 'player').length === 1); ok('Partner geht: Host spielt mit KI-Begleiter weiter');
  assert.deepEqual(errors, []);
} catch (e) {
  code = 1; console.error('✗ nach:', step, '\n', e, errors);
  // Zustand des Hosts ausgeben, damit ein Fehlschlag ohne Wiederholung erklärbar ist.
  for (const b of browsers) {
    const p = b.contexts()[0]?.pages()[0]; if (!p) continue;
    console.error(await p.evaluate(async () => {
      const a = window.__app, st = a.session?.state, r = st?.run, me = st?.actors.find((q) => q.id === a.session.localId); let n = 0; const t0 = performance.now(); while (performance.now() - t0 < 3000) { await new Promise((ok) => requestAnimationFrame(ok)); n++; }
      return JSON.stringify({ screen: a.screen, lobby: a.lobby.status, error: a.lobby.error, paused: a.paused, hidden: document.hidden, bilder3s: n, time: st?.time, phase: r?.phase, endT: r?.endT, actors: st?.actors.filter((q) => q.kind !== 'enemy' || (me && Math.hypot(q.x - me.x, q.z - me.z) < 12)).map((q) => ({ n: q.name || q.defId, x: +q.x.toFixed(1), z: +q.z.toFixed(1), hp: Math.round(q.hp), downed: q.downed, dead: q.dead })) });
    }).catch(String));
  }
} finally { for (const b of browsers) await b.close(); sig.kill(); await server.close(); process.exit(code); }
