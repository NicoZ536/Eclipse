import { describe, expect, it } from 'vitest';
import { BTN, type Actor, type SimEvent } from '../src/contracts/sim';
import { SOLDIER_IDS, type ClassId, type EnemyId, type SoldierId } from '../src/contracts/ids';
import type { World } from '../src/sim/World';
import { Enemies, Regions } from '../src/sim/registry';
import { CAPTAINS } from '../src/data/hunts/captains';
import { compose, startFight, waveBudget } from '../src/sim/world/encounters';
import { STAKES } from '../src/sim/ai/soldierKit';
import { angleDiff, angleTo, dist } from '../src/core/math';
import { arenaWorld, drive, fight, hero } from './ai.bot';
import { WorldDiff, applyPatch, emptyState, fullPatch, tickDerived } from '../src/net/replicate';
import { input, run } from './helpers';

const each = (w: World, sec: number, fn: (ev: SimEvent[]) => void) => { for (let i = 0; i < sec * 60; i++) { w.step(); fn(w.drain()); } };
const tough = (a: Actor) => { a.stats.maxHp = a.hp = 1e6; return a; };
const world = (seed = 3) => arenaWorld({ region: 'valtheris', seed, r: 16 });
const add = (w: World, id: EnemyId, x: number, z: number) => { const a = w.spawnEnemy(id, x, z, { level: 5, roomId: 0 }); a.facing = 0; a.mem.alert = true; return a; };
const slay = (w: World, by: Actor, a: Actor) => w.damage(by, a, { amount: 1e7, flat: true, element: 'poison', dot: true });

describe('Soldaten: Arsenal', () => {
  it.each(SOLDIER_IDS)('%s nutzt alles, was er kann, und trifft einen reglosen Helden', (id) => {
    const seen = new Set<string>(); let hurt = 0;
    for (const n of [1, 3]) for (const seed of [3, 4]) {
      const w = world(seed), p = tough(hero(w, 'guardian', 5)), foes = Array.from({ length: n }, (_, k) => tough(add(w, id, 38 + k * 2, 36))); const mate = id === 'sol_medic' ? add(w, 'sol_pike', 42, 38) : null;
      each(w, 40, (ev) => {
        for (const e of ev) { if (e.type === 'cast' && e.phase === 'active') seen.add(e.ability); if (e.type === 'hit' && e.dstId === p.id) hurt += e.amount; }
        if (mate && !mate.dead) { mate.hp = mate.stats.maxHp * 0.4; if (w.state.tick === 700) slay(w, p, mate); }
        if (w.state.tick % 400 === 0) { const s = w.freeSpot(foes[0]!.x + 1, foes[0]!.z, 0.45); p.x = p.px = s.x; p.z = p.pz = s.z; } // Nahkampfdruck
      });
    }
    expect(hurt).toBeGreaterThan(0); for (const a of Enemies.get(id).abilities) expect([...seen], `${id} nutzt ${a}`).toContain(a);
  });
});

describe('Soldaten: Rollen', () => {
  it('Pikenier hält Abstand', () => { const w = world(), p = tough(hero(w, 'guardian', 5)), a = tough(add(w, 'sol_pike', 40, 38)); run(w, 4); let sum = 0, n = 0; each(w, 15, () => { sum += dist(a.x, a.z, p.x, p.z) - a.radius - p.radius; n++; }); expect(sum / n).toBeGreaterThan(2); expect(sum / n).toBeLessThan(4.5); });
  it('Schildknecht steht vor dem Schützen und blockt von vorn', () => {
    const w = world(), p = tough(hero(w, 'guardian', 5)), s = tough(add(w, 'sol_shield', 34, 28)), x = tough(add(w, 'sol_crossbow', 40, 30)); run(w, 4); let between = 0, n = 0, block = 0;
    each(w, 15, () => { n++; if (dist(s.x, s.z, p.x, p.z) < dist(x.x, x.z, p.x, p.z) && Math.abs(angleDiff(angleTo(x.x, x.z, p.x, p.z), angleTo(x.x, x.z, s.x, s.z))) < 0.7) between++; if (s.guarding && Math.abs(angleDiff(s.facing, angleTo(s.x, s.z, p.x, p.z))) < 0.8) block++; });
    expect(between / n).toBeGreaterThan(0.6); expect(block / n).toBeGreaterThan(0.6);
  });
  it('Armbrustschütze zielt lange, trifft hart und muss dann spannen', () => {
    const w = world(), p = tough(hero(w, 'guardian', 5)), a = tough(add(w, 'sol_crossbow', 40, 34)); const shots: number[] = []; let reloads = 0, hit = 0;
    each(w, 30, (ev) => { for (const e of ev) { if (e.type === 'cast' && e.phase === 'active' && e.ability === 'xbow_bolt') shots.push(w.state.time); if (e.type === 'cast' && e.phase === 'active' && e.ability === 'xbow_reload') reloads++; if (e.type === 'hit' && e.dstId === p.id && e.heavy) hit++; } });
    expect(shots.length).toBeGreaterThan(3); expect(hit).toBeGreaterThan(2); expect(reloads).toBeGreaterThanOrEqual(shots.length - 1); for (let i = 1; i < shots.length; i++) expect(shots[i]! - shots[i - 1]!).toBeGreaterThan(4); void a;
  });
  it('Trommlerin treibt an, bis man sie ins Taumeln bringt', () => {
    const w = world(), p = tough(hero(w, 'guardian', 5)), d = tough(add(w, 'sol_drum', 40, 30)), a = tough(add(w, 'sol_pike', 40, 34)); let on = 0;
    each(w, 15, () => { if (d.action?.id !== 'drum_march' || d.action.phase !== 'active' || d.action.t < 2) return; if (w.has(a, 'haste') && w.has(a, 'empower') && w.state.zones.some((z) => z.look === 'drum_circle')) on++; }); expect(on).toBeGreaterThan(60);
    d.cooldowns = {}; for (let i = 0; i < 1200 && d.action?.phase !== 'active'; i++) { d.cooldowns = {}; w.step(); if (d.action?.id !== 'drum_march') continue; } w.damage(p, d, { amount: 1, flat: true, element: 'physical', poise: 999 }); d.mem.next = 1e9; run(w, 1.4);
    expect(w.has(a, 'empower')).toBe(false); expect(w.state.zones.some((z) => z.look === 'drum_circle')).toBe(false);
  });
  it('Kettenwerfer zieht heran; Blocken und Ausweichen verhindern es', () => {
    for (const how of ['stand', 'block', 'dodge'] as const) {
      const w = world(), p = tough(hero(w, 'guardian', 5)), a = tough(add(w, 'sol_hook', 40, 34)); p.x = p.px = 40; p.z = p.pz = 42; let from = 0, near = 99, thrown = false, wind = 0, over = -1;
      each(w, 12, (ev) => {
        for (const e of ev) if (e.type === 'cast' && e.ability === 'hook_throw' && !thrown) { if (e.phase === 'windup') wind = w.state.time; else { thrown = true; from = dist(a.x, a.z, p.x, p.z); over = w.state.time + 0.9; expect(w.state.time - wind).toBeGreaterThan(0.75); } }
        const h = w.state.projectiles.find((q) => q.look === 'chain_hook'), dir = angleTo(p.x, p.z, a.x, a.z); if (how === 'block') input(w, p.id, { buttons: BTN.guard, aimX: a.x, aimZ: a.z }); else if (how === 'dodge') input(w, p.id, h && dist(h.x, h.z, p.x, p.z) < 3 ? { mx: Math.cos(dir), mz: -Math.sin(dir), buttons: BTN.dodge } : {});
        if (thrown && w.state.time < over) near = Math.min(near, dist(a.x, a.z, p.x, p.z)); if (over > 0 && w.state.time > over) a.mem.next = 1e9;
      });
      expect(thrown, how).toBe(true); if (how === 'stand') expect(near).toBeLessThan(2.8); else expect(near, how).toBeGreaterThan(from - 1.6);
    }
  });
  it('Kriegshund umkreist und beißt überwiegend von hinten', () => {
    const w = world(), p = tough(hero(w, 'guardian', 5)); tough(add(w, 'war_hound', 40, 37)); tough(add(w, 'war_hound', 43, 37)); let back = 0, all = 0; each(w, 30, (ev) => { p.facing = 0; for (const e of ev) if (e.type === 'hit' && e.dstId === p.id) { all++; const s = w.actor(e.srcId)!; if (Math.abs(angleDiff(p.facing, angleTo(p.x, p.z, s.x, s.z))) > 1.5) back++; } }); expect(all).toBeGreaterThan(4); expect(back / all).toBeGreaterThan(0.6);
  });
});

describe('Schanzgräber: Pfähle', () => {
  const row = (seed = 3) => { const w = world(seed), p = tough(hero(w, 'guardian', 5)), a = tough(add(w, 'sol_sapper', 40, 36)); for (let i = 0; i < 900 && !w.state.zones.some((z) => z.look === 'stakes'); i++) w.step(); w.drain(); const z = w.state.zones.find((o) => o.look === 'stakes')!; expect(z).toBeDefined(); a.mem.next = 1e9; a.action = null; return { w, p, a, z }; };
  const middle = (z: { x: number; z: number; rot: number; shape: any }) => ({ x: z.x + Math.sin(z.rot) * z.shape.l / 2, z: z.z + Math.cos(z.rot) * z.shape.l / 2 });
  it('stehen acht Sekunden, bremsen, lassen aber jeden hindurch', () => {
    const { w, p, a, z } = row(); a.x = 30; a.z = 24; a.stats.moveSpeed = 0; run(w, 0.9); const m = middle(z), nx = Math.cos(z.rot), nz = -Math.sin(z.rot); p.x = p.px = m.x - nx * 1.6; p.z = p.pz = m.z - nz * 1.6; p.kx = p.kz = 0;
    let t = 0; for (; t < 5; t += 1 / 60) { input(w, p.id, { mx: nx, mz: nz }); w.step(); if ((p.x - m.x) * nx + (p.z - m.z) * nz > 1.4) break; } expect(t).toBeGreaterThan(1); expect(t).toBeLessThan(4);
    input(w, p.id, {}); run(w, STAKES - t - 1.2); expect(w.state.zones).toContain(z); run(w, 2.2); expect(w.state.zones).not.toContain(z);
  });
  it('zerbrechen nach wenigen Schlägen', () => {
    const { w, p, a, z } = row(); a.x = 30; a.z = 24; a.stats.moveSpeed = 0; run(w, 0.9); const m = middle(z), nx = Math.cos(z.rot), nz = -Math.sin(z.rot); p.x = p.px = m.x - nx * 1.2; p.z = p.pz = m.z - nz * 1.2; const ev: SimEvent[] = [];
    for (let i = 0; i < 300 && w.state.zones.includes(z); i++) { input(w, p.id, { aimX: m.x, aimZ: m.z, buttons: i % 12 < 4 ? BTN.attack : 0 }); w.step(); ev.push(...w.drain()); } expect(w.state.zones).not.toContain(z); expect(ev.some((e) => e.type === 'fx' && e.fx === 'stakes_break')).toBe(true); expect(ev.filter((e) => e.type === 'fx' && e.fx === 'stakes_hit').length).toBeGreaterThan(0);
  });
  it('zerbrechen auch an Geschossen', () => { const { w, z } = row(), p = tough(hero(w, 'arcanist', 5)); run(w, 0.9); const m = middle(z), dir = z.rot + Math.PI / 2; for (let i = 0; i < 3; i++) { w.spawnProjectile({ look: 't', element: 'arcane', team: 'heroes', ownerId: p.id, x: m.x - Math.sin(dir) * 2, z: m.z - Math.cos(dir) * 2, dir, speed: 12 }); run(w, 0.4); } expect(w.state.zones).not.toContain(z); });
  it('halten Begleiter nicht auf', () => { const { w, z, a } = row(), p = w.players[0]!, c = w.addCompanion(p.id, 'c_guardian', 5); tough(c); run(w, 0.9); const m = middle(z), nx = Math.cos(z.rot), nz = -Math.sin(z.rot); const s = (a.x - m.x) * nx + (a.z - m.z) * nz > 0 ? 1 : -1; c.x = c.px = m.x - nx * 2 * s; c.z = c.pz = m.z - nz * 2 * s; run(w, 5); expect(dist(c.x, c.z, a.x, a.z)).toBeLessThan(4); });
});

describe('Feldhelfer', () => {
  /** Kampf im Raum, damit Fight.ids und Beute mitlaufen */
  const scene = (ids: SoldierId[], seed = 3) => { const w = world(seed); w.mem.level = 5; w.map.rooms[0]!.type = 'combat'; const p = tough(hero(w, 'guardian', 5)); let done = 0; const f = startFight(w, 0, { kind: 'ambush', waves: [ids.map((id) => ({ id }))], onDone: () => { done++; } }); run(w, 1.5); const of = (id: SoldierId) => f.ids.map((i) => w.actor(i)!).find((a) => a?.defId === id)!; p.x = p.px = 40; p.z = p.pz = 49; f.ids.forEach((i, k) => { const a = w.actor(i)!; a.x = a.px = 38 + k * 4; a.z = a.pz = 27; }); return { w, p, f, of, done: () => done }; };
  it('richtet einen Gefallenen nach vier Sekunden auf, genau einmal und ohne zweite Beute; der Kampf endet', () => {
    const { w, p, f, of, done } = scene(['sol_pike', 'sol_medic']), a = of('sol_pike'), m = tough(of('sol_medic')); w.status(p, 'invulnerable', 60); const xp = () => w.lootOf(p.id).xp; slay(w, p, a); run(w, 0.1); const got = xp(); expect(got).toBeGreaterThan(0);
    let start = 0, up = 0; each(w, 16, (ev) => { for (const e of ev) if (e.type === 'cast' && e.ability === 'medic_raise' && e.phase === 'active') { start ||= w.state.time; expect(w.state.zones.some((z) => z.look === 'field_dressing')).toBe(true); expect(a.fallen).toBe(true); expect(a.deadT).toBeLessThan(1); } if (!a.dead && !up) up = w.state.time; });
    expect(up - start).toBeGreaterThan(3.8); expect(up - start).toBeLessThan(4.3); expect(a.hp).toBeGreaterThan(a.stats.maxHp * 0.4); expect(f.ids).toContain(a.id); expect(done()).toBe(0);
    slay(w, p, a); run(w, 0.2); expect(xp()).toBe(got); let casts = 0; each(w, 12, (ev) => { casts += ev.filter((e) => e.type === 'cast' && e.ability === 'medic_raise').length; }); expect(casts).toBe(0); expect(w.actor(a.id)).toBeUndefined(); expect(done()).toBe(0);
    slay(w, p, m); run(w, 0.3); expect(done()).toBe(1); expect(w.state.run.cleared).toContain(0);
  });
  it('bricht ab, wenn man ihn trifft', () => {
    const { w, p, of } = scene(['sol_pike', 'sol_medic']), a = of('sol_pike'), m = of('sol_medic'); w.status(p, 'invulnerable', 60); slay(w, p, a); let broken = 0; each(w, 14, (ev) => { if (m.action?.id === 'medic_raise' && m.action.t > 2) { m.hp = m.stats.maxHp; w.damage(p, m, { amount: m.stats.maxHp * 0.15, flat: true, element: 'spirit', poise: 0 }); } broken += ev.filter((e) => e.type === 'fx' && e.fx === 'raise_broken').length; }); expect(broken).toBeGreaterThan(0); expect(a.dead).toBe(true); expect(w.state.zones.some((z) => z.look === 'field_dressing')).toBe(false);
  });
  it('fällt er mitten im Aufrichten, ist der Kampf vorbei und der Körper vergeht', () => {
    const { w, p, of, done } = scene(['sol_pike', 'sol_medic']), a = of('sol_pike'), m = of('sol_medic'); w.status(p, 'invulnerable', 60); slay(w, p, a); for (let i = 0; i < 900 && !(m.action?.id === 'medic_raise' && m.action.t > 2); i++) w.step(); expect(m.action?.id).toBe('medic_raise'); slay(w, p, m); run(w, 0.3); expect(done()).toBe(1); run(w, 5); expect(a.dead).toBe(true); expect(w.actor(a.id)).toBeUndefined(); expect(w.state.zones.some((z) => z.look === 'field_dressing')).toBe(false);
  });
  it('bleibt auch beim Mitspieler liegen und steht dort sichtbar wieder auf', () => {
    const { w, p, of } = scene(['sol_pike', 'sol_medic']), a = of('sol_pike'), d = new WorldDiff(), c = emptyState(w.state.spec); tough(of('sol_medic')); w.status(p, 'invulnerable', 60); applyPatch(c, fullPatch(w.state)); slay(w, p, a); let lay = 0;
    each(w, 12, () => { const q = d.patch(w.state); if (q) applyPatch(c, JSON.parse(JSON.stringify(q))); c.time = w.state.time; tickDerived(c, 1 / 60, 0); const b = c.actors.find((x) => x.id === a.id)!; expect(b, 'noch da').toBeDefined(); expect(b.dead).toBe(a.dead); if (b.dead) { expect(b.deadT).toBeLessThan(1); lay++; } }); expect(lay).toBeGreaterThan(200); expect(a.dead).toBe(false); expect(c.actors.find((x) => x.id === a.id)!.deadT).toBe(0);
  });
  it('lässt Elite, Hunde und Wilde liegen; zwei Helfer teilen sich die Arbeit', () => {
    const w = world(), p = tough(hero(w, 'guardian', 5)); p.z = p.pz = 49; const m = [tough(add(w, 'sol_medic', 38, 26)), tough(add(w, 'sol_medic', 42, 26))], no = [w.spawnEnemy('sol_pike', 36, 28, { elite: ['frenzied'], roomId: 0 }), add(w, 'war_hound', 44, 28), add(w, 'lost', 40, 30)], yes = [add(w, 'sol_pike', 37, 25), add(w, 'sol_pike', 43, 25)]; run(w, 1); for (const a of [...no, ...yes]) slay(w, p, a); let both = false; each(w, 14, () => { both ||= m.every((a) => a.action?.id === 'medic_raise') && m[0]!.mem.patient !== m[1]!.mem.patient; }); expect(both).toBe(true); expect(yes.every((a) => a.mem.risen)).toBe(true); expect(no.some((a) => a.mem.risen)).toBe(false);
  });
});

describe('Trupps', () => {
  const PARTY: ClassId[] = ['guardian', 'arcanist', 'shade', 'soulcaller'], ALL = Object.values(CAPTAINS).flatMap((c) => (['camp', 'hide'] as const).map((k) => [`${c.id} ${k}`, c.region, c[k]] as const));
  it.each(ALL)('%s: mit einem bis vier Spielern besiegbar', (name, region, list) => {
    for (const n of [1, 2, 3, 4]) { const foes = list.slice(0, Math.min(list.length, 1 + Math.max(1, n))), f = fight({ region, party: PARTY.slice(0, n), foes, seed: 11 + n, max: 100, keep: false }); expect(f.won, `${name}, ${n} Spieler, ${f.time.toFixed(0)} s`).toBe(true); expect(f.time).toBeLessThan(75); if (process.env.SHOW) console.log([name, n, f.time.toFixed(1), f.heroes.map((h) => (h.hp / h.stats.maxHp).toFixed(2)).join(' ')].join(' ')); }
  });
  it('verhalten sich bei gleichem Startwert gleich', () => { const f = () => JSON.stringify(fight({ region: 'ashlands', cls: 'shade', foes: ['sol_sapper', 'sol_medic', 'sol_hook', 'sol_drum', 'war_hound'], seed: 8, max: 40 }).w.state); expect(f()).toBe(f()); });
  it('stehen nach dem ersten Kettenglied etwa in jedem fünften Kampf, sonst nie', () => {
    const soldier = (id: string) => (SOLDIER_IDS as string[]).includes(id), roll = (on: boolean) => { const w = arenaWorld({ region: 'frostcrown', seed: 9 }); hero(w, 'guardian', 5); if (on) w.mem.soldiers = true; const l: boolean[] = []; for (let i = 0; i < 600; i++) { w.state.tick++; const d = 0.1 + (i % 9) * 0.1, a = compose(w, waveBudget(w, d), d), b = compose(w, waveBudget(w, d, 0.8), d), s = a.map((x) => soldier(x.id)); expect(new Set([...s, ...b.map((x) => soldier(x.id))]).size).toBe(1); if (d < 0.25) expect(s[0]).toBe(false); else l.push(s[0]!); if (s[0]) { expect(a.length).toBeGreaterThan(1); expect(a.filter((x) => x.id === 'sol_medic').length).toBeLessThan(2); } } return l.filter(Boolean).length / l.length; };
    expect(roll(false)).toBe(0); expect(roll(true)).toBeGreaterThan(0.13); expect(roll(true)).toBeLessThan(0.27);
  });
  it('stehen in keiner Gebietsliste außer auf der Kette, die Karhaz’ Soldaten bewachen', () => { for (const r of Regions.all()) if (r.id !== 'skychain') expect(r.enemies.some((e) => (SOLDIER_IDS as string[]).includes(e.id))).toBe(false); });
  void drive;
});
