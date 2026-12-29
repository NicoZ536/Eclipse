/**
 * Der ausgelieferte Dienst unter Last: 16 laufen in der Zuflucht umher und schreiben, dazu spielen zwei Gruppen zu viert Mission auf Mission, reißen ab, kommen wieder, verlassen und brechen neu auf.
 * Gemessen werden Prozessorzeit, Speicher je Runde, Daten je Spieler und das Alter des letzten Schnappschusses. Zum Schluss gehen alle: Der Dienst muss leer sein.
 * node e2e/last.mjs [--minuten 4] [--fertig]
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { buildAll, game, soon, steps, wait } from './spielserver.mjs';
import { crew, go, parts, player } from './leitungen.mjs';
const args = process.argv.slice(2), minutes = Number(args.includes('--minuten') ? args[args.indexOf('--minuten') + 1] : 4), s = steps(minutes * 60 + 240, () => spawnSync('pkill', ['-KILL', '-P', String(process.pid)])), ok = s.ok;
await buildAll(args.includes('--fertig')); const k = await parts(), g = await game('/', { ECLIPSE_MAX_ROOMS: '4', NODE_OPTIONS: '--expose-gc' }); await g.start(true);
const pid = Number(spawnSync('pgrep', ['-P', String(process.pid), '-f', 'dist-server/main.mjs']).stdout.toString().trim().split('\n')[0]); const stat = () => { const f = readFileSync(`/proc/${pid}/stat`, 'utf8').split(' '); return { cpu: (Number(f[13]) + Number(f[14])) / 100, mb: Number(/VmRSS:\s+(\d+)/.exec(readFileSync(`/proc/${pid}/status`, 'utf8'))[1]) / 1024 }; }, status = async () => (await fetch(`${g.url}api/status`)).json();
let code = 0; const timers = [];
try {
  const hall = [], a = [], b = []; for (let i = 0; i < 16; i++) hall.push(await player(g, k, i)); for (let i = 0; i < 4; i++) a.push(await player(g, k, 16 + i)); for (let i = 0; i < 4; i++) b.push(await player(g, k, 20 + i)); ok('24 Konten angemeldet');
  for (const p of hall) p.home(); await soon('16 in der Zuflucht', async () => hall.every((p) => p.hub === 1), 30_000); const t0 = Date.now(), quiet = stat(); await wait(4000); console.log(`  16 stehen: ${((stat().cpu - quiet.cpu) / 4 * 100).toFixed(1)} % eines Kerns, ${stat().mb.toFixed(0)} MB`);
  hall.forEach((p, i) => timers.push(setInterval(() => { const w = i + (Date.now() - t0) / 2000; p.say({ t: 'move', x: 40 + Math.sin(w) * 5, z: 40 + Math.cos(w) * 5, f: w }); }, 100), setInterval(() => p.say({ t: 'ping', at: Date.now() }), 5000), setInterval(() => p.say({ t: 'chat', ch: 'near', text: `Hallo ${Math.floor(Math.random() * 1e6)}` }), 9000 + i * 130)));
  const c0 = stat(), n0 = hall.map((p) => p.bytes); await wait(6000); console.log(`  16 laufen: ${((stat().cpu - c0.cpu) / 6 * 100).toFixed(1)} % eines Kerns, ${(hall.reduce((n, p, i) => n + p.bytes - n0[i], 0) / 16 / 6 / 1000).toFixed(1)} kB/s je Spieler`); ok('Volle Zuflucht');

  for (const l of [a, b]) { for (const p of l) p.home(); await soon('daheim', async () => l.every((p) => p.hub), 30_000); await crew(l); } assert.equal((await status()).ok ?? true, true);
  const act = [...a, ...b]; act.forEach((p, i) => timers.push(setInterval(() => { const t = Date.now() / 1000 + i; p.play({ mx: Math.sin(t / 3), mz: Math.cos(t / 3), aimX: 60, aimZ: 60, buttons: (Math.floor(t * 4) % 2) | (Math.floor(t) % 5 === 0 ? 4 : 0) }); }, 1000 / 30), setInterval(() => p.say({ t: 'ping', at: Date.now(), seen: p.seen }), 1000)));
  const rounds = [], end = Date.now() + minutes * 60_000; let n = 0;
  while (Date.now() < end) {
    for (const l of [a, b]) await go(l); const c1 = stat(), d1 = act.map((p) => p.bytes), t1 = Date.now(); let late = 0; const watch = setInterval(() => { for (const p of act) if (p.run && p.open) { const had = p.had ?? [0, Date.now()]; if (had[0] !== p.seen) p.had = [p.seen, Date.now()]; else late = Math.max(late, Date.now() - had[1]); } }, 20);
    await wait(9000); const sec = (Date.now() - t1) / 1000, cpu = ((stat().cpu - c1.cpu) / sec) * 100, kb = act.reduce((q, p, i) => q + p.bytes - d1[i], 0) / 8 / sec / 1000; clearInterval(watch);
    const x = a[n % 4], y = b[(n + 1) % 4]; x.cut(); await wait(700); await x.connect(); await soon('zurück im Platz', async () => x.run, 20_000); y.say({ t: 'leave' }); await wait(500); for (const p of act) if (p !== y) p.say({ t: 'leave' }); await soon('alle verbucht', async () => act.every((p) => !p.run), 30_000); for (const p of act) { p.had = null; p.home(); } await soon('alle daheim', async () => act.every((p) => p.hub), 30_000);
    rounds.push({ mb: stat().mb, cpu, kb, late }); n++; if (n % 3 === 1) console.log(`  Runde ${n}: ${stat().mb.toFixed(0)} MB, ${cpu.toFixed(0)} % eines Kerns, ${kb.toFixed(0)} kB/s je Spieler, längste Lücke ${late} ms`);
  }
  const half = rounds.slice(Math.floor(rounds.length / 2)), third = Math.max(1, Math.floor(half.length / 3)), mean = (l) => l.reduce((q, r) => q + r.mb, 0) / l.length, grow = mean(half.slice(-third)) - mean(half.slice(0, third)); console.log(`  ${n} Runden, zweite Hälfte wächst um ${grow.toFixed(1)} MB`);
  for (const p of act) { const v = (await p.save()).characters[0]; assert.equal(new Set(p.booked.map((r) => r.runId)).size, n, `${p.name}: je Mission eine Abrechnung`); assert.equal(v.inventory.length + Object.values(v.equipment).filter(Boolean).length, new Set([...v.inventory, ...Object.values(v.equipment).filter(Boolean)].map((i) => i.uid)).size, `${p.name}: kein Stück doppelt`); } ok(`Jede der ${n} Missionen bei allen acht genau einmal verbucht`);
  for (const p of [...hall, ...act]) assert.deepEqual(p.refused, [], p.name); for (const t of timers.splice(0)) clearInterval(t); for (const p of [...hall, ...act]) p.cut(); await wait(4000); const idle = stat(); await wait(5000); const rest = ((stat().cpu - idle.cpu) / 5) * 100; console.log(`  leer: ${rest.toFixed(1)} % eines Kerns, ${stat().mb.toFixed(0)} MB`); assert.ok(rest < 5, 'der leere Dienst ruht');
  assert.ok(grow < 25, `Speicher wächst: ${grow.toFixed(1)} MB`); ok('Speicher wächst nicht mehr, der Dienst ist danach ruhig');
} catch (e) { code = 1; console.error('✗ nach:', s.last, '\n', e, '\n', g.log()); } finally { for (const t of timers) clearInterval(t); await g.close(); await k.vite.close(); process.exit(code); }
