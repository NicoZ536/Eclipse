/**
 * Bilderbogen der Angriffe: je Zeile ein Angriff, je Spalte ein Augenblick (halbes Ausholen, kurz vor dem Schlag, Schlag, 0,1 s, 0,3 s, 0,7 s danach). Danach Auftritt, Wandlung und Tod der Bosse.
 * node src/render/dev/effektbogen.mjs <zielordner> --wer town_crier,cap_shield [--region undercity] [--nur wz_bell,intro,phase,death] [--baum pfad] [--q medium] [--zoom 1] [--handy] [--phase 2]
 * --phase 2 stellt Bosse und Zwischengegner gleich in diese Phase (Auftritt und Tod gibt es dort nicht noch einmal, die Wandlung ist die nächste).
 * Zufall und Uhr sind fest: Vorher und Nachher zeigen denselben Augenblick. Alle Etappen sind eingeschaltet.
 */
process.env.VITE_ETAPPEN = 'alle';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
const a = process.argv.slice(2), take = (n, d) => { const i = a.indexOf('--' + n); return i < 0 ? d : a.splice(i, 2)[1]; }, flag = (n) => { const i = a.indexOf('--' + n); if (i < 0) return false; a.splice(i, 1); return true; };
const root = take('baum', process.cwd()), region = take('region', 'woods'), who = take('wer', '').split(',').filter(Boolean), only = take('nur', '').split(',').filter(Boolean), q = take('q', 'medium'), zoom = +take('zoom', '1'), phase = +take('phase', '1'), phone = flag('handy'), out = a[0]; mkdirSync(out, { recursive: true });
const cacheDir = `node_modules/.vite-bogen-${process.pid}`, server = await createServer({ root, server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, cacheDir, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), size = phone ? { width: 852, height: 393 } : { width: 900, height: 620 }; let bad = 0;
const page = await browser.newPage({ viewport: size, deviceScaleFactor: 1 }); page.setDefaultTimeout(0); page.on('pageerror', (e) => { bad++; console.log('Fehler', e.message); });
await page.addInitScript(() => { let s = 1; window.__saat = (n) => { s = n; }; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; let n = 0; performance.now = () => (n += 0.01); });
await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/environment.html?region=${region}&seed=7&real&q=${q}`); await page.waitForFunction(() => window.__dev);
await page.evaluate(async ([zoom, phase]) => {
  const D = window.__dev, { tryCast } = await import('/src/sim/combat/actions.ts'), { kill } = await import('/src/sim/combat/damage.ts'), { Abilities, Enemies } = await import('/src/sim/registry.ts'), w = D.session.world, r = D.render, post = r.post, cv = document.getElementById('game'), room = w.map.arena ?? w.map.rooms.find((x) => x.type === 'combat') ?? w.map.rooms[0], home = () => w.players[0]; w.mem.spawned = Object.fromEntries(w.map.rooms.map((x) => [x.id, true])); D.look([room.x + 3, room.z + 3], zoom, 0, 30);
  /** rechnet `sec` Sekunden, gezeichnet wird nur das letzte Bild */
  const run = (sec) => { const n = Math.max(1, Math.round(sec * 60)); for (let i = 0; i < n; i++) { const p = home(); p.hp = p.stats.maxHp; p.downed = false; p.dead = false; p.statuses = []; p.x = p.px = room.x + 3; p.z = p.pz = room.z + 3; for (const o of w.state.actors) if (o.kind === 'player') w.inputs.delete(o.id); w.step(1 / 60); for (const e of w.drain()) if (e.type !== 'shake') r.handle(e, { ...D.view, role: 'solo', state: w.state, map: w.map, localId: p.id, alpha: 1 }); if (i < n - 1) post.render = () => {}; else delete post.render; D.step(1, 1 / 60); } return cv.toDataURL('image/jpeg', 0.86); };
  const things = [...w.state.interactables], clear = () => { w.state.interactables = [...things]; w.mem.exit = undefined; w.state.run.bossDown = false; post.render = () => {}; w.state.actors = w.state.actors.filter((x) => x.kind === 'player'); w.state.zones = []; w.state.projectiles = []; w.state.pickups = []; w.state.run.bossId = 0; r.fx.reset(); window.__saat(11); D.step(2, 1 / 60); };
  const spawn = (id, awake) => { clear(); const b = w.spawnEnemy(id, room.x, room.z, { level: 10, roomId: -1 }); b.stats.maxHp = b.hp = 1e7; b.facing = b.pf = Math.PI / 4; if (Enemies.get(id).boss || b.boss || b.midboss) { if (!b.midboss) w.state.run.bossId = b.id; if (awake) { b.mem.introAt = -10; b.mem.introLine = true; b.mem.homeX = b.x; b.mem.homeZ = b.z; b.mem.queue = []; b.mem.next = 1e9; } } b.mem.alert = true; const of = b.boss ?? b.midboss; if (awake && phase > 1 && of) { of.phase = phase; const at = Enemies.get(id).boss?.phases, share = at ? (at[phase - 2] ?? 1) - 0.02 : 0.48; b.hp = b.stats.maxHp * share; } return b; };
  window.__bogen = {
    list: (id) => Enemies.get(id).abilities.map((x) => { const d = Abilities.get(x); return [x, d.name, d.windup]; }), boss: (id) => !!(Enemies.get(id).boss ?? Enemies.get(id).midboss),
    cast(id, ab) { const b = spawn(id, true), d = Abilities.get(ab), p = home(), l = []; run(0.35); b.action = null; b.cooldowns = {}; b.energy = 999; for (let i = 0; i < 9 && b.action?.id !== ab; i++) { b.action = null; tryCast(w, b, ab, p.x, p.z, p.id); if (b.action?.id !== ab) run(1 / 60); } if (b.action?.id !== ab) return null; const W = b.action.windup || d.windup; l.push(run(W * 0.55), run(W * 0.37), run(W * 0.08 + 0.05), run(0.08), run(0.18), run(0.4)); return l; },
    scene(id, what) { const b = spawn(id, what !== 'intro'), l = []; if (what === 'intro') { b.mem.threat = 1; for (const t of [0.35, 0.5, 0.5, 0.33, 0.2, 0.5]) l.push(run(t)); return l; } run(0.4); if (what === 'phase') { const own = Enemies.get(id), t = own.boss ? own.boss.phases[phase - 1] : phase > 1 ? undefined : own.midboss?.turn; if (t === undefined) return null; b.hp = b.stats.maxHp * (t - 0.01); for (const t of [0.3, 0.45, 0.33, 0.1, 0.3, 0.6]) l.push(run(t)); return l; } b.boss && (b.boss.phase = 9); kill(w, b, home()); for (const t of [0.1, 0.4, 0.6, 0.6, 0.9, 1.4]) l.push(run(t)); return l; },
  };
}, [zoom, phase]);
for (const id of who) {
  const all = await page.evaluate((id) => window.__bogen.list(id), id), boss = await page.evaluate((id) => window.__bogen.boss(id), id), rows = [...all.map((x) => x[0]), ...(boss ? (phase > 1 ? ['phase'] : ['intro', 'phase', 'death']) : [])].filter((x) => !only.length || only.includes(x));
  for (const x of rows) { const l = await page.evaluate(([id, x]) => (['intro', 'phase', 'death'].includes(x) ? window.__bogen.scene(id, x) : window.__bogen.cast(id, x)), [id, x]); if (!l) { console.log('  nicht auszulösen:', id, x); continue; } l.forEach((u, i) => writeFileSync(`${out}/${id}-${x}-${i}.jpg`, Buffer.from(u.slice(u.indexOf(',') + 1), 'base64'))); }
  console.log(id, rows.join(' '));
}
await browser.close(); await server.close(); rmSync(cacheDir, { recursive: true, force: true }); process.exit(bad ? 1 : 0);
