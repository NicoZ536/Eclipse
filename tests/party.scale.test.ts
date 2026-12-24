import { describe, expect, it } from 'vitest';
import { run, setupFor, spec, world } from './helpers';
import type { Actor } from '../src/contracts/sim';
import type { ClassId, RegionId } from '../src/contracts/ids';
import { World } from '../src/sim/World';
import { Enemies } from '../src/sim/registry';
import { rollDrops } from '../src/sim/loot';
import { partyXp, PARTY, inTurn, livingFoes, partyScale, type PartySize } from '../src/sim/party';
import { usePace, withPace } from '../src/data/pace';
import { compose, fightsOf, startFight, waveBudget } from '../src/sim/world/encounters';
usePace(false); // prüft die bisherige Stellung, auch wenn CHAPTERS_LIVE an ist

const CLASSES: ClassId[] = ['guardian', 'arcanist', 'shade', 'soulcaller'], SIZES: PartySize[] = [1, 2, 3, 4];
const group = (n: number, region: RegionId = 'woods', seed = 5, empty = true) => { const { w, p } = world({ region, seed, empty }), all = [p]; for (const c of CLASSES.slice(1, n)) all.push(w.addPlayer(setupFor(c))); return { w, all }; };
const put = (a: Actor, x: number, z: number) => { a.x = a.px = x; a.z = a.pz = z; a.vx = a.vz = a.kx = a.kz = 0; };
const slay = (w: World) => { for (const a of w.state.actors) if (a.team === 'foes' && !a.dead) { a.statuses = []; w.damage(w.players[0]!, a, { amount: 1e9, flat: true, element: 'physical', secondary: true }); } };

describe('Skalierung nach Gruppengröße', () => {
  it('lässt allein und zu zweit die bisherigen Werte stehen', () => {
    expect(PARTY[1]).toMatchObject({ foeHp: 1.25, foeDamage: 1, foePoise: 1, bossHp: 1, bossPoise: 1, bossDamage: 1, bossRest: 1, waveBudget: 1, maxWave: 9, keyElites: 1, reward: 1, eliteReward: 1, synergyCooldown: 1, salvo: 1 });
    expect(PARTY[2]).toMatchObject({ foeHp: 1.6, foeDamage: 1, foePoise: 1, bossHp: 1.28, bossPoise: 1, bossDamage: 1, bossRest: 1, waveBudget: 1.3, maxWave: 9, keyElites: 2, reward: 1, eliteReward: 1, synergyCooldown: 1, salvo: 1 });
  });
  it('steigt mit jedem Spieler, der Ertrag je Gegner sinkt; Unsinn fällt auf gültige Größen', () => {
    for (const n of [2, 3, 4] as const) { const a = PARTY[(n - 1) as PartySize], b = PARTY[n]; for (const k of ['foeHp', 'foeDamage', 'foePoise', 'bossHp', 'bossPoise', 'bossDamage', 'waveBudget', 'maxWave', 'keyElites'] as const) expect(b[k], `${k} ${n}`).toBeGreaterThanOrEqual(a[k]); expect(b.reward).toBeLessThanOrEqual(a.reward); expect(b.eliteReward).toBeLessThanOrEqual(a.eliteReward); expect(b.bossRest).toBeLessThanOrEqual(a.bossRest); }
    expect(partyScale(0)).toBe(PARTY[1]); expect(partyScale(7)).toBe(PARTY[4]); expect(partyScale(NaN)).toBe(PARTY[1]);
  });
  it.each(SIZES)('zu %i: Leben, Schaden und Standfestigkeit gewöhnlicher Gegner', (n) => {
    const a = group(1).w.spawnEnemy('lost', 10, 10, { level: 3 }), g = group(n), b = g.w.spawnEnemy('lost', 10, 10, { level: 3 }), k = PARTY[n];
    expect(b.stats.maxHp / a.stats.maxHp).toBeCloseTo(k.foeHp / PARTY[1].foeHp, 1); expect(b.stats.power / a.stats.power).toBeCloseTo(k.foeDamage, 5); b.hp = b.stats.maxHp = 1e6;
    const before = b.poise; g.w.damage(g.all[0]!, b, { amount: 1, element: 'physical', poise: 10 }); a.hp = a.stats.maxHp = 1e6; const lost = before - b.poise; expect(lost).toBeGreaterThan(0); expect(lost * k.foePoise).toBeCloseTo(10, 0);
  });
  it.each(SIZES)('zu %i: der Boss wird beim Auftritt für die Gruppe bemessen', (n) => {
    const g = group(n, 'woods'), at = g.w.map.arena!; if (n === 1) put(g.w.addCompanion(g.all[0]!.id, 'c_healer', 1), at.x, at.z + 6); // ganz ohne Begleiter gilt der Nachlass für Einzelne
    for (const h of g.all) { put(h, at.x, at.z + 5); h.hp = h.stats.maxHp = 1e7; } const b = g.w.spawnEnemy('hollow_stag', at.x, at.z, { level: 1 }), hp = b.stats.maxHp, power = b.stats.power; run(g.w, 3);
    expect(b.stats.maxHp).toBe(Math.round(hp * PARTY[n].bossHp)); expect(b.hp).toBeGreaterThan(b.stats.maxHp * 0.99); expect(b.stats.power / power).toBeCloseTo(PARTY[n].bossDamage, 5); expect(b.mem.steady).toBe(PARTY[n].bossPoise);
  });
  it.each(SIZES)('zu %i: Startplätze sind frei und überlappen nicht', (n) => {
    for (const region of ['woods', 'valtheris', 'citadel', 'hub'] as const) { const { w, all } = group(n, region); for (let i = 0; i < n; i++) { const a = all[i]!; expect(w.map.solid[Math.floor(a.z) * w.map.w + Math.floor(a.x)], region).toBe(0); expect(Math.hypot(a.x - w.map.spawn.x, a.z - w.map.spawn.z)).toBeLessThan(4); for (let k = 0; k < i; k++) expect(Math.hypot(a.x - all[k]!.x, a.z - all[k]!.z), `${region} ${i}/${k}`).toBeGreaterThan(0.9); } }
  });
});

describe('Obergrenzen', () => {
  it.each(SIZES)('zu %i: keine Welle überschreitet ihren Deckel, Überschuss wird zu höchstens zwei Eliten', (n) => {
    const { w } = group(n); let most = 0; for (let k = 0; k < 150; k++) { const l = compose(w, waveBudget(w, (k % 10) / 10, 1.15), (k % 10) / 10, 1), elites = l.filter((s) => s.elite).length; most = Math.max(most, l.length); expect(l.length).toBeLessThanOrEqual(PARTY[n].maxWave + 1); expect(elites).toBeLessThanOrEqual(n > 2 ? 3 : 1); } expect(most).toBeGreaterThan(3);
  });
  it.each(SIZES)('zu %i: Siegelkampf mit passender Elitezahl in der letzten Welle', (n) => {
    const { w, all } = group(n, 'woods', 5, false), key = w.map.rooms.find((r) => r.tags.includes('key'))!; for (const h of all) { put(h, key.x, key.z); h.hp = h.stats.maxHp = 1e9; } run(w, 0.4); const last = fightsOf(w).find((f) => f.roomId === key.id)!.waves.at(-1)!; expect(last.filter((s) => s.elite).length).toBeGreaterThanOrEqual(Math.min(last.length, PARTY[n].keyElites));
  });
  it.each([3, 4] as const)('zu %i: überzählige Gegner warten auf Platz, keiner geht verloren', (n) => {
    const { w, all } = group(n), room = w.map.rooms.filter((r) => r.type === 'combat').sort((a, b) => b.r - a.r)[0]!, cap = PARTY[n].maxFoes; for (const h of all) { put(h, room.x, room.z); h.hp = h.stats.maxHp = 1e9; }
    const f = startFight(w, room.id, { kind: 'arena', waves: [Array.from({ length: 30 }, () => ({ id: 'lost' as const }))] }), seen = new Set<number>(); expect(livingFoes(w)).toBe(cap); expect(f.waiting).toHaveLength(30 - cap); let most = 0;
    for (let k = 0; k < 200 && !f.done; k++) { for (const id of f.ids) seen.add(id); const one = w.state.actors.find((a) => a.team === 'foes' && !a.dead); if (one) w.damage(all[0]!, one, { amount: 1e9, flat: true, element: 'physical', secondary: true }); run(w, 0.1); most = Math.max(most, livingFoes(w)); }
    expect(f.done).toBe(true); expect(seen.size).toBe(30); expect(most).toBeLessThanOrEqual(cap);
  });
  it('ein laufender Kampf stellt auch bei voller Welt immer vier Gegner, damit kein verschlossener Raum leer bleibt', () => {
    const { w, all } = group(4), rooms = w.map.rooms.filter((r) => r.type === 'combat'); for (const h of all) h.hp = h.stats.maxHp = 1e9; for (let i = 0; i < PARTY[4].maxFoes; i++) w.spawnEnemy('lost', rooms[0]!.x, rooms[0]!.z, { roomId: rooms[0]!.id });
    const f = startFight(w, rooms[1]!.id, { kind: 'arena', waves: [Array.from({ length: 6 }, () => ({ id: 'lost' as const }))] }); expect(f.ids).toHaveLength(4); expect(f.waiting).toHaveLength(2); w.damage(all[0]!, w.actor(f.ids[0]!)!, { amount: 1e9, flat: true, element: 'physical', secondary: true }); run(w, 0.1); expect(f.ids).toHaveLength(5);
  });
  it('reihum: niemand kommt zweimal dran, bevor alle dran waren', () => { const { w, all } = group(4), b = w.spawnEnemy('lost', 10, 10); for (let k = 0; k < 3; k++) expect(new Set([...inTurn(b, 'x', all, 2), ...inTurn(b, 'x', all, 2)]).size).toBe(4); });
});

describe('Erfahrung und Beute je Spieler', () => {
  it.each(SIZES)('zu %i: jeder erhält gleich viel, gewöhnliche Gegner geben den Gruppenanteil', (n) => {
    const { w, all } = group(n); const e = w.spawnEnemy('lost', all[0]!.x + 5, all[0]!.z); w.damage(all[0]!, e, { amount: 1e6, flat: true, element: 'physical' }); run(w, 0.1); for (const h of all) expect(w.lootOf(h.id).xp).toBeCloseTo(Enemies.get('lost').xp * PARTY[n].reward, -0.5);
  });
  it('Eliten geben je Kopf so viel weniger, wie die Gruppe mehr davon trifft; Bosse geben voll', () => {
    const finds = (n: number, r: 'elite' | 'boss') => { const { w, all } = group(n); let k = 0; for (let i = 0; i < 400; i++) { rollDrops(w, 'lost', 10, 10, r); k += w.state.pickups.filter((o) => o.kind === 'item').length; w.state.pickups = []; } return k / 400 / all.length; };
    const elite = finds(1, 'elite'), boss = finds(1, 'boss'); for (const n of SIZES.slice(1)) { expect(finds(n, 'elite') / elite, `Elite ${n}`).toBeCloseTo(PARTY[n].eliteReward, 0.7); expect(finds(n, 'boss') / boss, `Boss ${n}`).toBeCloseTo(1, 0.7); }
    expect(PARTY[4].eliteReward).toBeLessThan(0.6);
  });
  it.each(SIZES)('zu %i: der Boss gibt jedem volle Erfahrung und eigene Beute', (n) => {
    const xp = (k: number) => { const { w, all } = group(k), at = w.map.arena!; for (const h of all) put(h, at.x, at.z + 5); const b = w.spawnEnemy('hollow_stag', at.x, at.z, { level: 1 }); w.state.run.bossId = b.id; w.damage(all[0]!, b, { amount: 1e9, flat: true, element: 'physical' }); run(w, 0.1); return all.map((h) => ({ xp: w.lootOf(h.id).xp, own: w.state.pickups.some((o) => o.ownerId === h.id) || w.lootOf(h.id).items.length > 0 })); };
    const one = xp(1)[0]!.xp; for (const h of xp(n)) { expect(h.xp).toBe(one); expect(h.own).toBe(true); }
  });
});

describe('Mehrere Welten in einem Prozess', () => {
  const hash = (w: World) => JSON.stringify([w.state.time, w.state.actors.map((a) => [a.id, a.defId, a.x, a.z, a.hp, a.poise]), w.state.pickups.length, w.rng.next()]);
  const make = (n: number, region: RegionId, seed: number) => { const w = new World(spec(region, seed)), all = CLASSES.slice(0, n).map((c) => w.addPlayer(setupFor(c))), key = w.map.rooms.find((r) => r.tags.includes('key'))!; for (const h of all) { put(h, key.x, key.z); h.hp = h.stats.maxHp = 1e6; } return w; };
  const play = (w: World, t: number) => { for (const p of w.players) w.inputs.set(p.id, { seq: t, mx: Math.sin(t / 40 + p.id), mz: Math.cos(t / 40 + p.id), aimX: p.x + 3, aimZ: p.z, buttons: (t >> 3) % 2, targetId: 0 }); w.step(); w.drain(); };
  it('acht verschränkt laufende Welten verlaufen genau wie jede für sich', () => {
    const plans = [1, 2, 3, 4].flatMap((n) => [[n, 'woods', 5], [n, 'valtheris', 9]] as [number, RegionId, number][]), T = 600, alone = plans.map((p) => { const w = make(...p); for (let t = 0; t < T; t++) play(w, t); return hash(w); });
    const all = plans.map((p) => make(...p)); for (let t = 0; t < T; t++) for (const w of t % 2 ? all : [...all].reverse()) play(w, t); expect(all.map(hash)).toEqual(alone);
  });
  it('Räumen einer Welt lässt die andere unberührt', () => { const a = make(4, 'woods', 5), b = make(4, 'woods', 5); run(a, 0.5); run(b, 0.5); const n = livingFoes(b); expect(n).toBeGreaterThan(0); slay(a); run(a, 0.1); expect(livingFoes(b)).toBe(n); });
});
it('neues Tempo: Erfahrung je Kopf sinkt mit der Gruppe, je Lauf bleibt sie für alle zusammen mehr', () => {
  expect([1, 2, 3, 4].map((n) => [partyXp(n), PARTY[n as PartySize].reward])).toEqual([1, 2, 3, 4].map((n) => [PARTY[n as PartySize].reward, PARTY[n as PartySize].reward])); // bisherige Stellung: wie die Fundchance
  withPace(true, () => { for (const n of [2, 3, 4]) { expect(partyXp(n)).toBeLessThan(partyXp(n - 1)); expect(partyXp(n) * n).toBeGreaterThan(partyXp(n - 1) * (n - 1)); } });
});
