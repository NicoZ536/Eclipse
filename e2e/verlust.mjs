/**
 * Kein Fund geht verloren, keiner verdoppelt sich, gleich wann etwas abreißt: Drei Spieler reisen Runde um Runde, finden Gegenstände, legen sie an, verlieren mitten darin die Leitung, gehen von selbst,
 * verbinden sich doppelt; der Dienst wird geordnet neu gestartet oder stürzt hart ab. Danach muss jeder Fund genau einmal bei seinem Finder liegen: getragen, im Gepäck oder als Ertrag in der Abrechnung.
 * node e2e/verlust.mjs [--runden 12] [--start 1] [--fertig]
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { buildAll, game, soon, steps, wait } from './spielserver.mjs';
import { crew, go, parts, player } from './leitungen.mjs';
const args = process.argv.slice(2), num = (n, d) => (args.includes(n) ? Number(args[args.indexOf(n) + 1]) : d), rounds = num('--runden', 12), first = num('--start', 1), s = steps(rounds * 60 + 120, () => spawnSync('pkill', ['-KILL', '-P', String(process.pid)])), ok = s.ok;
/** gestellter Zufall: Ein Fehlschlag lässt sich mit --start wiederholen */ let r0 = first * 7919; const rnd = () => { r0 = (r0 + 0x6d2b79f5) | 0; let t = Math.imul(r0 ^ (r0 >>> 15), 1 | r0); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; }, pick = (l) => l[Math.floor(rnd() * l.length)];
/** So alt darf ein Fund bei einem harten Absturz höchstens sein, um verloren zu gehen: der Abstand der Zwischenstände */ const FRESH = 6500;
await buildAll(args.includes('--fertig')); const k = await parts(), g = await game('/'); await g.start(); let code = 0, seed = first * 1000;
const owned = (p) => { const l = [...(p.stash ?? [])]; for (const c of p.characters) l.push(...c.inventory, ...Object.values(c.equipment).filter(Boolean)); return l.map((i) => i.uid); };
try {
  const l = []; for (let i = 0; i < 3; i++) l.push(await player(g, k, i)); for (const p of l) { p.found = []; p.every = new Set(); p.home(); } await soon('alle daheim', async () => l.every((p) => p.hub), 30_000); await crew(l); const start = new Map(); for (const p of l) start.set(p, new Set(owned(await p.save()))); ok('Drei Spieler in einer Gruppe');
  const online = async () => { for (const p of l) if (!p.open) await p.connect(); await soon('alle online', async () => l.every((p) => p.open), 20_000); };
  const tally = { Abriss: 0, Gehen: 0, Doppelt: 0, Neustart: 0, Absturz: 0, Angelegt: 0 }; let lost = 0;
  for (let n = 1; n <= rounds; n++) {
    await go(l); const inside = new Set(l), end = Date.now() + 5000 + rnd() * 5000, last = pick(['Sieg', 'Niederlage', 'Neustart', 'Absturz', 'Gehen']); let crashed = 0;
    while (Date.now() < end && inside.size) {
      await wait(100 + rnd() * 700); const p = pick([...inside]), what = pick(['Fund', 'Fund', 'Fund', 'Anlegen', 'Anlegen', 'Abriss', 'Doppelt', 'Gehen']);
      if (what === 'Fund') { const a = await g.act({ do: 'find', name: p.name, seed: ++seed }).catch(() => null); if (a?.item) { p.found.push({ uid: a.item.uid, at: Date.now(), n }); p.every.add(a.item.uid); } }
      else if (what === 'Anlegen' && p.open) { const f = p.found.filter((x) => x.n === n).at(-1); if (f) { const rev = Number(/\d+/.exec((await fetch(`${g.url}api/save`, { headers: p.head })).headers.get('etag'))?.[0] ?? 0); p.say({ t: 'wear', uid: f.uid, rev }); tally.Angelegt++; if (rnd() < 0.4) p.cut(); } }
      else if (what === 'Abriss') { p.cut(); tally.Abriss++; if (rnd() < 0.7) void wait(rnd() * 1500).then(() => p.ws || p.connect()).catch(() => {}); /* der Dienst kann gerade liegen */ }
      else if (what === 'Doppelt' && p.open) { const old = p.ws; await p.connect(); old.terminate(); tally.Doppelt++; }
      else if (what === 'Gehen' && rnd() < 0.25 && p.open) { p.say({ t: 'leave' }); inside.delete(p); tally.Gehen++; if (rnd() < 0.5) { await wait(rnd() * 50); p.cut(); } }
    }
    if (last === 'Absturz') { crashed = Date.now(); await g.kill(); await g.start(); tally.Absturz++; } else if (last === 'Neustart') { await g.stop(); await g.start(); tally.Neustart++; } else if (last === 'Gehen') { await online(); for (const p of inside) p.say({ t: 'leave' }); } else if (inside.size) await g.act({ do: 'end', victory: last === 'Sieg' }).catch(() => {});
    await wait(500); await online(); await soon('Mission vorbei', async () => (await g.act({ do: 'state' })).rooms === 0, 30_000); await wait(4500);
    for (const p of l) {
      const save = await p.save(), have = owned(save), twice = have.filter((u, i) => have.indexOf(u) !== i); assert.deepEqual(twice, [], `Runde ${n} (${last}), ${p.name}: doppelt`);
      const paid = new Set(); for (const x of save.lastSummary ? [save.lastSummary] : []) for (const i of x.salvagedItems ?? []) paid.add(i.uid); for (const b of p.booked) for (const i of b.summary.salvagedItems ?? []) paid.add(i.uid);
      const un = await (await fetch(`${g.url}api/runs/unseen`, { headers: p.head })).json(); for (const b of un.runs ?? un ?? []) for (const i of b.summary?.salvagedItems ?? []) paid.add(i.uid);
      const gone = p.found.filter((f) => !have.includes(f.uid) && !paid.has(f.uid)); for (const f of gone) { assert.ok(f.n === n && crashed && crashed - f.at < FRESH, `Runde ${n} (${last}), ${p.name}: ${f.uid} fehlt, gefunden ${((crashed || Date.now()) - f.at) / 1000} s vorher`); lost++; } p.found = p.found.filter((f) => !gone.includes(f) && !paid.has(f.uid));
      /* Ein doppelt verbuchtes Stück bekäme eine neue Kennung: Unbekannt darf nur die Beute des ersten Siegs sein */ const strange = have.filter((u) => !start.get(p).has(u) && !p.every.has(u)); assert.ok(strange.length <= 1, `Runde ${n} (${last}), ${p.name}: ${strange.length} Stücke unbekannter Herkunft`); const mine = new Set([...p.found.map((f) => f.uid), ...start.get(p)]); for (const o of l) if (o !== p) for (const f of o.found) assert.ok(!have.includes(f.uid), `${f.uid} liegt bei zweien`); assert.ok(mine.size);
    }
    // Platz schaffen, damit niemand am vollen Gepäck hängen bleibt
    for (const p of l) { const r = await fetch(`${g.url}api/save`, { headers: p.head }), rev = r.headers.get('etag'), q = k.importText(await r.text()).profile; if (q.characters[0].inventory.length > 12) { q.characters[0].inventory = []; const have = new Set(owned(q)); p.found = p.found.filter((f) => have.has(f.uid)); const put = await fetch(`${g.url}api/save`, { method: 'PUT', headers: { ...p.head, 'content-type': 'text/plain', 'if-match': rev }, body: k.seal(q, Date.now(), 'gast', Date.now()) }); assert.equal(put.status, 200, await put.text()); } }
    for (const p of l) p.home(); await soon('alle daheim in der Gruppe', async () => l.every((p) => p.hub && p.party?.members.length === 3 && p.party.members.every((m) => m.online && m.where === 'hub' && !m.inRun)), 60_000); if (n % 3 === 0 || n === rounds) ok(`Runde ${n}: ${JSON.stringify(tally)}, frische Funde beim Absturz verloren: ${lost}`);
  }
} catch (e) { code = 1; console.error('✗ Startwert', first, 'nach:', s.last, '\n', e, '\n', g.log()); } finally { await g.close(); await k.vite.close(); process.exit(code); }
