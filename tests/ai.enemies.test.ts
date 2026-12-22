import { describe, expect, it } from 'vitest';
import { BTN, type SimEvent } from '../src/contracts/sim';
import type { EnemyId } from '../src/contracts/ids';
import type { World } from '../src/sim/World';
import { Abilities, Brains, Companions, Enemies, Regions, Summons } from '../src/sim/registry';

import { angleDiff, angleTo, dist } from '../src/core/math';
import { input, run } from './helpers';
import { arenaWorld, fight, hero } from './ai.bot';
import { area } from '../src/sim/ai/kit';
import { canPerceive } from '../src/sim/ai/senses';

const NORMAL: EnemyId[] = ['lost', 'shadow_hunter', 'cursed_knight', 'mist_witch', 'soul_eater', 'colossus', 'shadeling', 'thorn_beast', 'ruin_archer', 'drowned', 'tide_priest', 'ember_fiend', 'ash_shaman', 'eclipse_acolyte'];
/** Gegner blicken zum Helden: Mit zufälliger Blickrichtung bliebe er im Rücken (9 m) teils lange unbemerkt, siehe `canPerceive`. */
const duel = (id: EnemyId, n = 1, o: { x?: number; z?: number; level?: number; seed?: number } = {}) => { const w = arenaWorld({ seed: o.seed ?? 3, r: 16 }), p = hero(w, 'guardian', 1); p.stats.maxHp = p.hp = 1e6; const e = Array.from({ length: n }, (_, i) => { const a = w.spawnEnemy(id, (o.x ?? 38) + i * 1.5, o.z ?? 37, { level: o.level ?? 1 }); a.facing = angleTo(a.x, a.z, p.x, p.z); return a; }); return { w, p, e }; };
const casts = (ev: SimEvent[]) => new Set(ev.flatMap((x) => (x.type === 'cast' ? [x.ability] : [])));
/** Schritt für Schritt mit Zugriff auf jeden Tick */
const each = (w: World, sec: number, fn: (ev: SimEvent[]) => void) => { for (let i = 0; i < sec * 60; i++) { w.step(); fn(w.drain()); } };

describe('KI: Gegnerdaten', () => {
  it('hat für jeden Akteur ein Hirn und vorhandene Fähigkeiten', () => {
    for (const d of [...Enemies.all(), ...Companions.all(), ...Summons.all()]) { expect(Brains.find(d.brain), d.brain).toBeDefined(); for (const id of d.abilities) expect(Abilities.find(id), id).toBeDefined(); }
    for (const id of NORMAL) expect(Enemies.get(id).abilities.length, id).toBeGreaterThanOrEqual(2);
  });
  it('kündigt Angriffe fair an: leicht ≥ 0,45 s, schwer und unblockbar ≥ 0,8 s', () => {
    for (const d of Abilities.all().filter((x) => x.slot === 'enemy')) { expect(d.windup, d.id).toBeGreaterThanOrEqual(0.45); expect(d.hasted ?? false, d.id).toBe(false); if (d.unblockable || d.hits?.some((h) => h.heavy)) expect(d.windup, d.id).toBeGreaterThanOrEqual(0.8); }
  });
});

describe('KI: Verhalten der Gegner', () => {
  it.each(NORMAL)('%s nutzt sein Arsenal und trifft einen reglosen Helden', (id) => {
    const seen = new Set<string>(); let hurt = 0; for (const n of [1, 3]) { const { w, p, e } = duel(id, n); if (id === 'tide_priest') { w.spawnEnemy('drowned', 41, 38, { level: 1 }); }
      each(w, 40, (ev) => { for (const c of casts(ev)) seen.add(c); for (const x of ev) if (x.type === 'hit' && x.dstId === p.id) hurt += x.amount; const v = w.state.actors.find((a) => a.defId === 'drowned'); if (v && !v.dead) v.hp = Math.max(1, v.stats.maxHp * 0.4); if (id === 'ember_fiend' && w.state.time > 25) for (const a of e) if (!a.dead) a.hp = Math.min(a.hp, a.stats.maxHp * 0.3);
        // Nahkampfdruck für Fluchtfähigkeiten: Held steht zeitweise direkt am Gegner
        if ((['mist_witch', 'eclipse_acolyte', 'ruin_archer', 'tide_priest'] as string[]).includes(id) && w.state.tick % 400 === 0 && e[0] && !e[0].dead) { const s = w.freeSpot(e[0].x + 1, e[0].z, 0.45); p.x = s.x; p.z = s.z; } }); }
    expect(hurt).toBeGreaterThan(0); for (const a of Enemies.get(id).abilities) expect(seen, `${id} nutzt ${a}`).toContain(a);
  });
  it('greift nicht mit allen zugleich an; der Rest umkreist', () => {
    const { w, p, e } = duel('lost', 8, { x: 34 }); let most = 0, moved = 0; run(w, 2); each(w, 15, () => { most = Math.max(most, e.filter((a) => a.action?.phase === 'windup').length); moved += e.filter((a) => !a.action && Math.hypot(a.vx, a.vz) > 0.3 && dist(a.x, a.z, p.x, p.z) < 7).length; }); expect(most).toBeGreaterThan(0); expect(most).toBeLessThanOrEqual(4); expect(moved).toBeGreaterThan(200);
  });
  it('alarmiert die Gruppe, sobald einer getroffen wird', () => { const w = arenaWorld({ r: 16 }), p = hero(w, 'guardian', 1), a = w.spawnEnemy('lost', 40, 21, { roomId: 1 }), b = w.spawnEnemy('lost', 45, 21, { roomId: 1 }); p.x = 40; p.z = 49; run(w, 1); expect(b.mem.alert).toBeFalsy(); w.damage(p, a, { amount: 0.2, element: 'physical' }); run(w, 1.5); expect(a.mem.alert && b.mem.alert).toBe(true); });
  it('nimmt durch Wände nichts wahr', () => { const w = arenaWorld({ r: 16 }); for (let z = 0; z < w.map.h; z++) w.map.solid[z * w.map.w + 40] = 1; w.map.spawn = { x: 43, z: 35, facing: 0 }; hero(w, 'guardian', 1); const e = w.spawnEnemy('lost', 37, 35); run(w, 3); expect(e.mem.alert).toBeFalsy(); });
  it('bemerkt Helden im Rücken erst aus der Nähe', () => {
    const { w, p, e } = duel('lost'), a = e[0]!, sense = Enemies.get('lost').sense, ahead = a.facing; expect(dist(a.x, a.z, p.x, p.z)).toBeGreaterThan(sense * 0.6); expect(canPerceive(w, a, p, sense)).toBe(true); a.facing = ahead + Math.PI; expect(canPerceive(w, a, p, sense)).toBe(false);
    p.x = a.x + Math.sin(ahead) * sense * 0.5; p.z = a.z + Math.cos(ahead) * sense * 0.5; expect(canPerceive(w, a, p, sense)).toBe(true);
  });
  it('folgt Spott und verliert Unsichtbare', () => {
    const { w, p, e } = duel('lost'), c = w.addCompanion(p.id, 'c_guardian', 1); c.stats.maxHp = c.hp = 1e6; run(w, 2); w.status(e[0]!, 'taunt', 3, { src: c }); run(w, 0.5); expect(e[0]!.mem.target).toBe(c.id);
    const x = duel('lost'); run(x.w, 2); expect(x.e[0]!.mem.target).toBe(x.p.id); x.w.status(x.p, 'invisible', 4); const ev: SimEvent[] = []; run(x.w, 1); each(x.w, 2, (l) => ev.push(...l)); expect(casts(ev).size).toBe(0);
  });
  it('wechselt das Ziel nach Bedrohung', () => { const { w, p, e } = duel('drowned'), q = hero(w, 'arcanist', 1); q.stats.maxHp = q.hp = 1e6; q.x = p.x + 3; run(w, 2); e[0]!.stats.maxHp = e[0]!.hp = 1e6; for (let i = 0; i < 20; i++) { w.damage(q, e[0]!, { amount: 5, element: 'arcane', poise: 0 }); run(w, 0.15); } expect(e[0]!.mem.target).toBe(q.id); });
  it('Ritter blockt frontal, Treffer in den Rücken gehen durch', () => {
    const { w, p, e } = duel('cursed_knight', 1, { x: 40, z: 40 }), k = e[0]!; run(w, 1); const front: number[] = [], rear: number[] = []; for (let i = 0; i < 1200 && (front.length < 4 || rear.length < 4); i++) { w.step(); w.drain(); if (!k.guarding || i % 20) continue; k.stamina = 100; k.hp = k.stats.maxHp; k.poise = k.maxPoise; const back = front.length > rear.length, dir = k.facing + (back ? Math.PI : 0); (back ? rear : front).push(w.damage(p, k, { amount: 1, element: 'physical', canCrit: false, x: k.x + Math.sin(dir) * 2, z: k.z + Math.cos(dir) * 2 })); }
    expect(front.length).toBeGreaterThan(2); expect(Math.max(...front)).toBeLessThan(Math.min(...rear) * 0.5);
  });
  it('Jäger sucht den Rücken', () => { const { w, p, e } = duel('shadow_hunter'); const angles: number[] = []; p.facing = 0; each(w, 25, (ev) => { p.facing = 0; for (const x of ev) if (x.type === 'cast' && x.phase === 'windup' && ['sh_backstab', 'sh_slash'].includes(x.ability)) angles.push(Math.abs(angleDiff(p.facing, angleTo(p.x, p.z, e[0]!.x, e[0]!.z)))); }); expect(angles.length).toBeGreaterThan(3); expect(angles.filter((a) => a > 1.7).length / angles.length).toBeGreaterThan(0.6); });
  it('wendige Gegner verlassen Flächen auch, wenn ein Körper im Weg steht', () => {
    let safe = 0, n = 0; for (const seed of [3, 4, 5]) for (let k = 0; k < 12; k++) { const { w, p, e } = duel('ruin_archer', 1, { x: 40, z: 30, seed }), a = e[0]!; run(w, 1.5); a.action = null; a.x = 40; a.z = 32; a.mem.alert = true; a.mem.evade = true; a.mem.evadeAt = 1e9; const an = (k / 12) * Math.PI * 2, b = w.spawnEnemy('colossus', 40 + Math.sin(an) * 1.9, 32 + Math.cos(an) * 1.9); b.stats.moveSpeed = 0; b.mem.next = 1e9;
      const z = area(w, p, { x: 40, z: 32, shape: { k: 'circle', r: 1.8 }, look: 't', element: 'fire', arm: 1.1, dmg: 1 }); a.mem.evadeSrc = z.ownerId; a.mem.next = 1e9; const h = a.hp; run(w, 1.3); n++; if (a.hp >= h - 0.01) safe++; } expect(safe).toBeGreaterThanOrEqual(n - 4);
  });
  it('Hexe ruft Schattlinge mit Obergrenze; sie vergehen mit ihr', () => { const { w, p, e } = duel('mist_witch'); let most = 0; each(w, 50, () => { most = Math.max(most, w.state.actors.filter((a) => a.defId === 'shadeling' && !a.dead).length); }); expect(most).toBeGreaterThanOrEqual(3); expect(most).toBeLessThanOrEqual(4); w.damage(p, e[0]!, { amount: 1e6, flat: true, element: 'physical' }); run(w, 0.1); expect(w.state.actors.filter((a) => a.defId === 'shadeling' && !a.dead)).toHaveLength(0); });
  it('Fernkämpfer halten Abstand', () => { const { w, p, e } = duel('ruin_archer'); run(w, 4); let sum = 0, n = 0; each(w, 12, () => { sum += dist(e[0]!.x, e[0]!.z, p.x, p.z); n++; }); expect(sum / n).toBeGreaterThan(5.5); });
  it('Priester heilt Verletzte', () => { const { w, e } = duel('tide_priest'), d = w.spawnEnemy('drowned', 41, 38); run(w, 1); d.hp = d.stats.maxHp * 0.2; d.stats.moveSpeed = 0; const ev = run(w, 9); expect(ev.some((x) => x.type === 'heal' && x.srcId === e[0]!.id && x.dstId === d.id)).toBe(true); });
  it('Seelenfresser entzieht Energie und regeneriert ungestört', () => { const { w, p, e } = duel('soul_eater'); p.stats.energyRegen = 0; const before = p.energy; run(w, 15); expect(p.energy).toBeLessThan(before - 10); const s = e[0]!; w.damage(p, s, { amount: s.stats.maxHp * 0.6, flat: true, element: 'physical' }); const low = s.hp; w.status(p, 'invisible', 12); run(w, 10); expect(s.hp).toBeGreaterThan(low + s.stats.maxHp * 0.15); });
  it.each([[true], [false]])('Bestie: Held weicht aus = %s – nur die Wand bringt sie zum Taumeln', (aside) => {
    const { w, p, e } = duel('thorn_beast', 1, { x: 40, z: 24 }), b = e[0]!; let crash = false, hits = 0; run(w, 1); b.action = null; b.cooldowns = {}; b.mem.next = 0; b.x = 40; b.z = 25; b.facing = Math.PI; p.x = 40; p.z = 20.3;
    each(w, 3, (ev) => { if (aside && b.action?.phase === 'active') p.x = 46; for (const x of ev) { crash ||= x.type === 'fx' && x.fx === 'wall_crash'; if (x.type === 'hit' && x.dstId === p.id && x.heavy) hits++; } }); expect(crash).toBe(aside); expect(hits).toBe(aside ? 0 : 1);
  });
  it('Bestie: Ein gerammter Held vor der Wand fängt den Sturm aus jedem Winkel ab', () => {
    for (let k = 0; k < 12; k++) for (const off of [-0.5, -0.25, -0.05, 0.05, 0.25, 0.5]) {
      const { w, p, e } = duel('thorn_beast'), b = e[0]!, A = w.map.arena!, an = k * 0.5236 + 0.1; run(w, 0.1); p.x = A.x + Math.sin(an) * (A.r - 1.5); p.z = A.z + Math.cos(an) * (A.r - 1.5);
      b.x = p.x - Math.sin(an + off) * 4.7; b.z = p.z - Math.cos(an + off) * 4.7; b.facing = an + off; b.vx = b.vz = 0; b.action = null; b.cooldowns = {}; b.mem.alert = true; b.mem.next = 0;
      const ev = run(w, 2.4), at = `Wand ${k}, Anlauf ${off}`; expect(ev.filter((x) => x.type === 'hit' && x.dstId === p.id && x.heavy).length, at).toBe(1); expect(ev.some((x) => x.type === 'fx' && x.fx === 'wall_crash'), at).toBe(false);
    }
  });
  it('Bestie: Wer im letzten Moment aus der Bahn rollt, lässt sie gegen die Wand krachen', () => {
    let clean = 0, crashed = 0; for (let k = 0; k < 12; k++) for (const roll of [0.8, -0.8]) {
      const { w, p, e } = duel('thorn_beast'), b = e[0]!, A = w.map.arena!, an = k * 0.5236 + 0.1; run(w, 0.1); p.x = A.x + Math.sin(an) * (A.r - 1.5); p.z = A.z + Math.cos(an) * (A.r - 1.5); p.stamina = 100;
      b.x = p.x - Math.sin(an) * 4.7; b.z = p.z - Math.cos(an) * 4.7; b.facing = an; b.vx = b.vz = 0; b.action = null; b.cooldowns = {}; b.mem.alert = true; b.mem.next = 0; let hit = false, crash = false;
      each(w, 2.4, (ev) => { const go = b.action?.id === 'tb_charge' && b.action.phase === 'active' && dist(b.x, b.z, p.x, p.z) < 2.4; input(w, p.id, go ? { mx: Math.sin(an + roll), mz: Math.cos(an + roll), buttons: BTN.dodge } : {}); for (const x of ev) { hit ||= x.type === 'hit' && x.dstId === p.id; crash ||= x.type === 'fx' && x.fx === 'wall_crash'; } });
      if (!hit) { clean++; if (crash) crashed++; }
    }
    expect(clean).toBeGreaterThan(12); expect(crashed / clean).toBeGreaterThan(0.9);
  });
  it('Festgesetzte stürmen und springen nicht, Betäubte blocken nicht', () => {
    const { w, p, e } = duel('thorn_beast', 1, { x: 40, z: 30 }); run(w, 1); const used = new Set<string>(); each(w, 8, (ev) => { w.status(e[0]!, 'root', 0.5); e[0]!.mem.cc = undefined; for (const c of casts(ev)) used.add(c); }); expect(used).not.toContain('tb_charge');
    const k = w.spawnEnemy('cursed_knight', 40, 40); for (let i = 0; i < 600 && !k.guarding; i++) { w.step(); w.drain(); } expect(k.guarding).toBe(true); w.status(k, 'stun', 1, { src: p }); run(w, 0.1); expect(k.guarding).toBe(false);
  });
  it('schlägt nicht durch geschlossene Tore', () => { const { w, p, e } = duel('lost', 1, { x: 40, z: 40 }); run(w, 1); w.state.gates.push({ id: 999, x: 40, z: 43.4, rot: 0, len: 40, closed: true, look: 'portcullis' }); p.x = 40; p.z = 44.2; e[0]!.x = 40; e[0]!.z = 42.6; e[0]!.action = null; run(w, 0.5); const ev = run(w, 5); expect(casts(ev).size).toBe(0); });
  it('Glutteufel hinterlässt einen Knall mit Vorwarnung', () => { const { w, p, e } = duel('ember_fiend'); run(w, 1); p.x = e[0]!.x + 1; p.z = e[0]!.z; w.damage(p, e[0]!, { amount: 1e5, flat: true, element: 'physical' }); expect(run(w, 0.8).some((x) => x.type === 'hit' && x.dstId === p.id)).toBe(false); expect(run(w, 0.6).some((x) => x.type === 'hit' && x.dstId === p.id)).toBe(true); });
  it('kehrt heim und erholt sich, wenn alle Helden fort sind', () => { const { w, p, e } = duel('lost', 1, { x: 40, z: 36 }); run(w, 3); const s = e[0]!; s.hp = s.stats.maxHp * 0.5; const hx = s.mem.homeX, hz = s.mem.homeZ; p.x = 120; p.z = 35; w.map.solid[35 * w.map.w + 120] = 0; run(w, 14); expect(dist(s.x, s.z, hx, hz)).toBeLessThan(4.5); expect(s.hp).toBeGreaterThan(s.stats.maxHp * 0.6); expect(s.mem.alert).toBe(false); });
  it('achtet Elementwiderstände', () => { const { w, p } = duel('ember_fiend'), a = w.spawnEnemy('ember_fiend', 45, 30), b = w.spawnEnemy('ember_fiend', 35, 30); run(w, 0.1); const f = w.damage(p, a, { amount: 10, flat: true, element: 'fire', canCrit: false }), i = w.damage(p, b, { amount: 10, flat: true, element: 'ice', canCrit: false }); expect(i).toBeGreaterThan(f * 3); });
});

describe('KI: Begegnungen', () => {
  const groups: [string, EnemyId[]][] = [['woods', ['lost', 'lost', 'shadow_hunter', 'mist_witch']], ['valtheris', ['cursed_knight', 'ruin_archer', 'ruin_archer', 'lost']], ['sanctum', ['drowned', 'drowned', 'drowned', 'tide_priest']], ['ashlands', ['ember_fiend', 'ember_fiend', 'ash_shaman', 'cursed_knight']], ['citadel', ['eclipse_acolyte', 'shadow_hunter', 'shadow_hunter', 'cursed_knight']]];
  it.each(groups)('%s: gemischte Gruppe ist mit Begleiter in vernünftiger Zeit schlagbar', (region, foes) => {
    let sum = 0; for (const [i, cls] of (['guardian', 'shade', 'arcanist', 'soulcaller'] as const).entries()) { const f = fight({ region: region as 'woods', cls, foes, companion: (['c_healer', 'c_guardian', 'c_hunter', 'c_arcanist'] as const)[i]!, max: 90, seed: 20 + i }); expect(f.won, cls).toBe(true); sum += f.time; } expect(sum / 4).toBeGreaterThan(7); expect(sum / 4).toBeLessThan(40);
  });
  it('jede Region stellt nur Gegner mit eigenem Hirn', () => { for (const r of Regions.all()) for (const e of r.enemies) expect(Enemies.get(e.id).brain).toBe(e.id); });
  it('verhält sich bei gleichem Startwert gleich', () => { const f = () => JSON.stringify(fight({ region: 'valtheris', cls: 'shade', foes: ['cursed_knight', 'soul_eater', 'ruin_archer'], seed: 8 }).w.state); expect(f()).toBe(f()); });
});
