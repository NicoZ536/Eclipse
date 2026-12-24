/** Kartenbau der Frostkrone: Feuerschalen, Zwischenboss, Schlittenhof und Erreichbarkeit über viele Startwerte. */
import { describe, expect, it } from 'vitest';
import '../src/data/events';
import type { LevelMap, MapSpec } from '../src/contracts/sim';
import { bodiesOf, bodyDist } from '../src/sim/colliders';
import { generateLevel } from '../src/sim/world/generator';
import { LAYOUTS } from '../src/sim/world/gen/layouts';
import { frostcrown } from '../src/sim/world/gen/regions/frostcrown';
import { flood, reached, walkMask } from '../src/sim/world/gen/validate';

const spec = (seed: number): MapSpec => ({ regionId: 'frostcrown', seed, difficulty: 'wanderer', buildings: { smithy: 1, archive: 1, sanctuary: 1, market: 1, training: 1, portal: 1 } });
const maps = Array.from({ length: 80 }, (_, i) => generateLevel(spec(i < 40 ? i + 1 : i * 7919 + 3)));
const bowls = (m: LevelMap) => m.interactables.filter((i) => i.kind === 'firebowl');
/** Schalen, die ein Ereignis mitbringt, gehören nicht zum Netz der Karte. */
const own = (m: LevelMap) => bowls(m).filter((i) => !i.data.event && !['event', 'merchant'].includes(m.rooms.find((r) => r.id === i.roomId)?.type ?? ''));
const gap = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const each = (fn: (m: LevelMap, name: string) => void) => { for (const m of maps) fn(m, `Startwert ${m.seed}`); };
const pack = (m: LevelMap) => JSON.stringify({ ...m, solid: [...m.solid].join(''), ground: [...m.ground].join(''), fill: [...m.fill].join('') });

/** Laufweg in Metern von den Punkten `from` zu jeder Halbmeterzelle, Schrittweiten gerade und schräg */
function walk(m: LevelMap, from: { x: number; z: number }[], mask = walkMask(m, 0.5)): Float32Array {
  const W = m.w * 2, d = new Float32Array(mask.length).fill(Infinity), rings: number[][] = [], push = (i: number, v: number) => { if (mask[i] || v >= d[i]! - 1e-4) return; d[i] = v; (rings[Math.floor(v * 4)] ??= []).push(i); };
  for (const q of from) push(Math.floor(q.z * 2) * W + Math.floor(q.x * 2), 0);
  for (let k = 0; k < rings.length; k++) for (const i of rings[k] ?? []) { if (Math.floor(d[i]! * 4) !== k) continue; for (const [o, s] of [[1, 0.5], [-1, 0.5], [W, 0.5], [-W, 0.5], [W + 1, 0.7071], [W - 1, 0.7071], [1 - W, 0.7071], [-W - 1, 0.7071]] as const) push(i + o, d[i]! + s); }
  return d;
}
const least = (m: LevelMap, d: Float32Array, q: { x: number; z: number }, r: number) => { let v = Infinity; for (let z = q.z - r; z <= q.z + r; z += 0.5) for (let x = q.x - r; x <= q.x + r; x += 0.5) v = Math.min(v, d[Math.floor(z * 2) * m.w * 2 + Math.floor(x * 2)] ?? Infinity); return v; };
/** Hauptwege des Grundrisses als Paare von Räumen; Raumnummern folgen der Reihenfolge der Knoten. */
function mains(m: LevelMap) {
  const type = { start: 'start', fight: 'combat', key: 'elite', camp: 'camp', secret: 'secret', boss: 'boss', side: '' }, l = LAYOUTS.frostcrown.find((o) => { const n = Object.values(o.nodes); return n.length === m.rooms.length && n.every(([slot], i) => !type[slot] || type[slot] === m.rooms[i]!.type); })!, keys = Object.keys(l.nodes);
  return l.links.split(' ').filter((s) => s[1] === '-').map((s) => [m.rooms[keys.indexOf(s[0]!)]!, m.rooms[keys.indexOf(s[2]!)]!] as const);
}

describe('Frostkrone: Karte', () => {
  it('bietet genug handgebaute Räume mit eigenen Namen', () => {
    const sides = Object.values(frostcrown.sides).flat(), all = [...frostcrown.fights, ...frostcrown.keys, ...sides, frostcrown.start, frostcrown.camp, frostcrown.secret, frostcrown.boss, frostcrown.mini!];
    expect(frostcrown.fights.length).toBeGreaterThanOrEqual(10); expect(frostcrown.keys.length).toBe(3); expect(sides.length).toBeGreaterThanOrEqual(9); expect(new Set(all.map((r) => r.name)).size).toBe(all.length); expect(LAYOUTS.frostcrown.filter((l) => !l.quest).length, 'freie Expeditionen').toBe(2);
  });
  it('ist deterministisch', () => { for (const s of [1, 5, 77]) expect(pack(generateLevel(spec(s)))).toBe(pack(generateLevel(spec(s)))); });
  it('macht jeden Raum und jedes Objekt erreichbar', () => each((m, n) => {
    const seen = flood(walkMask(m, 0.55), m.w, m.spawn.x, m.spawn.z), shut = flood(walkMask(m, 0.55, m.gates.filter((g) => g.closed)), m.w, m.spawn.x, m.spawn.z);
    for (const r of m.rooms) { expect(reached(seen, m.w, r.x, r.z, 6), `${n} ${r.name}`).toBe(true); if (r.type !== 'boss' && r.type !== 'secret') expect(reached(shut, m.w, r.x, r.z, 6), `${n} zu: ${r.name}`).toBe(true); }
    for (const i of m.interactables) { expect(reached(seen, m.w, i.x, i.z, i.radius + 1.3), `${n} ${i.kind}`).toBe(true); if (['rune_plate', 'secret_wall', 'sealed_gate'].includes(i.kind) || (i.kind === 'firebowl' && !i.data.arena)) expect(reached(shut, m.w, i.x, i.z, i.radius + 1.3), `${n} zu: ${i.kind}`).toBe(true); }
  }));
  it('schließt Bossarena und Siegelräume dicht ab', () => each((m, n) => { for (const r of m.rooms) if (r.type === 'boss' || r.type === 'elite') { expect(r.tags, `${n} ${r.name}`).not.toContain('leaky'); expect(r.tags, `${n} ${r.name}`).toContain('lock'); } }));
  it('hat genau einen Pass für Halvar, mit Platz für einen großen Boss', () => each((m, n) => {
    const den = m.rooms.filter((r) => r.tags.includes('mini:snow_warden')); expect(den.map((r) => [r.type, r.name]), n).toEqual([['elite', 'Halvars Pass']]);
    const r = den[0]!, mask = walkMask(m, 1.3); let free = 0, all = 0; for (let z = -8; z <= 8; z += 0.5) for (let x = -8; x <= 8; x += 0.5) if (Math.hypot(x, z) <= 8) { all++; if (!mask[Math.floor((r.z + z) * 2) * m.w * 2 + Math.floor((r.x + x) * 2)]) free++; }
    expect(free / all, n).toBeGreaterThan(0.88); // was ineinandersteckte, rückt am Ende ein Stück in den Raum (gen/trim)
  }));
  it('stellt den Brunnen der Königinnen in die Hofmitte', () => { let n = 0; each((m, name) => { const r = m.rooms.find((o) => o.name === 'Brunnenhof der Königinnen'); if (!r) return; n++; expect(m.props.some((p) => p.kind === 'frozen_fountain' && gap(p, r) < 0.5), name).toBe(true); }); expect(n).toBeGreaterThan(5); });
  it('stellt in jedes Kinderzimmer genau ein Bett', () => { let n = 0; each((m, name) => { const r = m.rooms.find((o) => o.name === 'Linns Kinderzimmer'); if (!r) return; n++; expect(m.props.filter((p) => p.kind === 'child_bed' && gap(p, r) < r.r + 2).length, name).toBe(1); }); expect(n).toBeGreaterThan(5); });
  it('hält den Schlittenhof zu mindestens 85 % begehbar', () => each((m, n) => {
    const b = m.rooms.find((r) => r.type === 'boss')!, mask = walkMask(m, 0.45); let free = 0, all = 0; for (let z = -b.r; z <= b.r; z += 0.5) for (let x = -b.r; x <= b.r; x += 0.5) if (Math.hypot(x, z) <= b.r) { all++; if (!mask[Math.floor((b.z + z) * 2) * m.w * 2 + Math.floor((b.x + x) * 2)]) free++; }
    expect(free / all, n).toBeGreaterThanOrEqual(0.85); expect(m.props.filter((p) => p.kind === 'frozen_fountain' && gap(p, b) < b.r + 4).length, n).toBe(1); expect(m.props.some((p) => p.kind === 'sledge' && gap(p, b) < b.r), n).toBe(true);
  }));
});

describe('Frostkrone: Feuerschalen', () => {
  it('stehen in der vorgeschriebenen Zahl', () => each((m, n) => {
    for (const r of m.rooms) { const l = own(m).filter((i) => i.roomId === r.id), at = `${n} ${r.name}: ${l.length}`; if (r.type === 'start') expect(l.map((i) => i.state), at).toEqual([1]); else if (r.type === 'boss') expect(l.length, at).toBe(4); else if (r.type === 'combat' || r.type === 'elite') { expect(l.length, at).toBeGreaterThanOrEqual(1); expect(l.length, at).toBeLessThanOrEqual(2); } else expect(l.length, at).toBe(0); }
    for (const i of own(m)) { expect([i.hold, i.radius]).toEqual([1, 0.9]); if (i.state === 0) expect(i.prompt).toBe('Feuer entzünden'); }
    expect(own(m).length, n).toBeLessThanOrEqual(40);
  }));
  it('bilden in der Arena ein Kreuz bei 0,62 r', () => each((m, n) => {
    const b = m.rooms.find((r) => r.type === 'boss')!, l = own(m).filter((i) => i.data.arena); expect(l.length, n).toBe(4);
    for (const i of l) { expect(gap(i, b), n).toBeCloseTo(b.r * 0.62, 3); expect(l.filter((o) => Math.abs(gap(i, o) - b.r * 0.62 * Math.SQRT2) < 0.01).length, n).toBe(2); }
  }));
  it('liegen auf Hauptwegen höchstens 45 m auseinander und sind von überall zu erlaufen', () => each((m, n) => {
    const mask = walkMask(m, 0.5), d = walk(m, own(m), mask), from = new Map(m.rooms.map((r) => [r.id, null as Float32Array | null])), of = (r: { id: number; x: number; z: number }) => { const w = from.get(r.id) ?? walk(m, [r], mask); from.set(r.id, w); return w; };
    for (const r of m.rooms) if (r.type !== 'secret' && r.type !== 'camp') /* im Lager brennt das Lagerfeuer */ expect(least(m, d, r, 4), `${n} ${r.name}`).toBeLessThan(r.type === 'combat' || r.type === 'elite' || r.type === 'start' ? 16 : 45);
    // Wer einen Hauptweg geht, ist nie weiter als den halben Abstand vom nächsten Feuer entfernt
    for (const [a, b] of mains(m)) { const da = of(a), db = of(b), way = least(m, da, b, 3); let far = 0; for (let i = 0; i < d.length; i++) if (da[i]! + db[i]! < way + 1.5 && d[i]! < Infinity) far = Math.max(far, d[i]!); expect(far, `${n} ${a.name} – ${b.name}`).toBeLessThan(22.5); }
  }), 120000);
  it('stehen frei, sichtbar und nicht im Weg', () => each((m, n) => {
    const tall = new Set(['tower_ruin', 'house_ruin', 'forge_ruin', 'statue', 'pillar', 'tree_pine', 'ice_spire', 'frozen_fountain', 'bookshelf', 'gatehouse']);
    for (const i of own(m)) for (const p of m.props) { if (gap(i, p) > 9) continue; for (const b of bodiesOf(p)) expect(bodyDist(b, i.x, i.z), `${n} ${p.kind}`).toBeGreaterThan(1.2); if (!tall.has(p.kind) || p.collide <= 0) continue; const dx = p.x - i.x, dz = p.z - i.z, along = (dx + dz) * 0.7071; expect(along > 0 && along < 4 && Math.abs(dx - dz) * 0.7071 < p.collide + 0.8, `${n} ${p.kind} verdeckt eine Schale`).toBe(false); }
    for (const i of own(m)) for (const o of m.interactables) if (o !== i) expect(gap(i, o), `${n} ${o.kind}`).toBeGreaterThan(1.6);
    // Kampffläche: die Mitte jedes Raums bleibt frei, nur die Arena trägt ihre vier Feuer
    for (const i of own(m)) for (const r of m.rooms) if (!i.data.arena) expect(gap(i, r), `${n} ${r.name}`).toBeGreaterThan(r.r * 0.4);
  }));
});
