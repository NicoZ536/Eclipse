/** Kartenbau im Land im Morgen: Räume, Lichtplätze, Webhaus, Wintergarten und Erreichbarkeit über viele Startwerte. */
import { describe, expect, it } from 'vitest';
import '../src/data/events';
import { SOLID } from '../src/contracts/ids';
import type { Interactable, LevelMap, MapSpec } from '../src/contracts/sim';
import { bodiesOf, bodyDist } from '../src/sim/colliders';
import { eventDef } from '../src/sim/world/events/registry';
import { generateLevel } from '../src/sim/world/generator';
import { LAYOUTS } from '../src/sim/world/gen/layouts';
import { morningland } from '../src/sim/world/gen/regions/morningland';
import { MORNING_POOL } from '../src/sim/world/gen/regions/morningland_pool';
import { WAYS } from '../src/sim/world/gen/regions/morningland_scenes2';
import { flood, reached, walkMask } from '../src/sim/world/gen/validate';

const spec = (seed: number): MapSpec => ({ regionId: 'morningland', seed, difficulty: 'wanderer', buildings: { smithy: 1, archive: 1, sanctuary: 1, market: 1, training: 1, portal: 1 } });
const maps = Array.from({ length: 90 }, (_, i) => generateLevel(spec(i < 45 ? i + 1 : i * 7919 + 3)));
type Thing = LevelMap['interactables'][number];
const covers = (m: LevelMap) => m.interactables.filter((i) => i.kind === 'sun_cloth' || i.kind === 'sun_shutter');
/** ohne die Tücher, die ein Ereignis mitbringt */ const own = (m: LevelMap) => covers(m).filter((i) => !i.data.of);
const gap = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const each = (fn: (m: LevelMap, name: string) => void) => { for (const m of maps) fn(m, `Startwert ${m.seed}`); };
const pack = (m: LevelMap) => JSON.stringify({ ...m, solid: [...m.solid].join(''), ground: [...m.ground].join(''), fill: [...m.fill].join('') });
const ahead = (i: Pick<Interactable, 'x' | 'z' | 'rot'>, d: number) => ({ x: i.x + Math.sin(i.rot) * d, z: i.z + Math.cos(i.rot) * d });
/** Wo man steht, um es zu öffnen */ const stand = (i: Thing) => (i.kind === 'sun_cloth' ? i : ahead(i, 1.25));
/** Anteil freier Fläche in einem Kreis für einen Akteur mit Radius r */
const freeIn = (m: LevelMap, at: { x: number; z: number }, R: number, r: number) => { const mask = walkMask(m, r); let free = 0, all = 0; for (let z = -R; z <= R; z += 0.5) for (let x = -R; x <= R; x += 0.5) if (Math.hypot(x, z) <= R) { all++; if (!mask[Math.floor((at.z + z) * 2) * m.w * 2 + Math.floor((at.x + x) * 2)]) free++; } return free / all; };

describe('Land im Morgen: Karte', () => {
  it('bietet genug handgebaute Räume und Wege mit eigenen Namen', () => {
    const sides = Object.values(morningland.sides).flat(), all = [...morningland.fights, ...morningland.keys, ...sides, ...[...MORNING_POOL.start, ...MORNING_POOL.camp, ...MORNING_POOL.secret].map((q) => q.m), morningland.boss, morningland.mini!];
    expect(morningland.fights.length).toBeGreaterThanOrEqual(59); expect(morningland.keys.length).toBeGreaterThanOrEqual(13); expect(sides.length).toBeGreaterThanOrEqual(26); expect(MORNING_POOL.start.length).toBeGreaterThanOrEqual(10); expect(MORNING_POOL.camp.length).toBeGreaterThanOrEqual(4); expect(new Set(all.map((r) => r.name)).size).toBe(all.length); expect(all.length).toBeGreaterThanOrEqual(115); expect(new Set(WAYS.map((w) => w.name)).size).toBe(16); expect(LAYOUTS.morningland.map((l) => l.name)).toEqual(['Bachtal', 'Obsthang', /* nur für Aufträge */ 'Talgrund']);
    const seen = new Set(maps.flatMap((m) => m.rooms.map((r) => r.name))); expect(all.filter((r) => !seen.has(r.name)).map((r) => r.name)).toEqual([]);
  });
  it('ist deterministisch', () => { for (const s of [1, 5, 77]) expect(pack(generateLevel(spec(s)))).toBe(pack(generateLevel(spec(s)))); });
  it('führt immer von Westen nach Osten, mit genau zwei Gartentoren', () => each((m, n) => { const b = m.rooms.find((r) => r.type === 'boss')!; expect(b.x - m.spawn.x, n).toBeGreaterThan(m.w * 0.6); expect(m.rooms.filter((r) => r.tags.includes('key')).length, n).toBe(2); for (const t of ['camp', 'secret', 'start']) expect(m.rooms.filter((r) => r.type === t).length, n).toBe(1); }));
  it('macht jeden Raum und jedes Objekt erreichbar, Lichtplätze auch bei geschlossenen Toren', () => each((m, n) => {
    const seen = flood(walkMask(m, 0.55), m.w, m.spawn.x, m.spawn.z), shut = flood(walkMask(m, 0.55, m.gates.filter((g) => g.closed)), m.w, m.spawn.x, m.spawn.z), locked = walkMask(m, 0.55, m.gates), inside = new Map<number, Uint8Array>();
    for (const r of m.rooms) { expect(reached(seen, m.w, r.x, r.z, 6), `${n} ${r.name}`).toBe(true); if (r.type !== 'boss' && r.type !== 'secret') expect(reached(shut, m.w, r.x, r.z, 6), `${n} zu: ${r.name}`).toBe(true); }
    for (const i of m.interactables) { expect(reached(seen, m.w, i.x, i.z, i.radius + 1.3), `${n} ${i.kind}`).toBe(true); if (['rune_plate', 'secret_wall', 'sealed_gate'].includes(i.kind)) expect(reached(shut, m.w, i.x, i.z, i.radius + 1.3), `${n} zu: ${i.kind}`).toBe(true); }
    for (const i of covers(m)) { const p = stand(i), r = m.rooms.find((o) => o.id === i.roomId); if (!i.data.arena) expect(reached(shut, m.w, p.x, p.z, 0.5), `${n} zu: ${i.kind} ${r?.name}`).toBe(true); if (!r) continue;
      if (!inside.has(r.id)) { let at: { x: number; z: number } = r; if (locked[Math.floor(r.z * 2) * m.w * 2 + Math.floor(r.x * 2)]) at = { x: r.x + 4.5, z: r.z }; inside.set(r.id, flood(locked, m.w, at.x, at.z)); } expect(reached(inside.get(r.id)!, m.w, p.x, p.z, 0.5), `${n} im Raum: ${i.kind} ${r.name}`).toBe(true); }
  }));
  it('schließt Arena und Siegelräume dicht ab', () => each((m, n) => { for (const r of m.rooms) if (r.type === 'boss' || r.type === 'elite') { expect(r.tags, `${n} ${r.name}`).not.toContain('leaky'); expect(r.tags, `${n} ${r.name}`).toContain('lock'); } }));
  it('hat genau ein Webhaus mit vier Tüchern und Platz für Mechthild', () => each((m, n) => {
    const den = m.rooms.filter((r) => r.tags.includes('mini:cloth_weaver')); expect(den.map((r) => [r.type, r.name]), n).toEqual([['elite', 'Mechthilds Webhaus']]); expect(own(m).filter((i) => i.roomId === den[0]!.id).map((i) => i.kind), n).toEqual(['sun_cloth', 'sun_cloth', 'sun_cloth', 'sun_cloth']); expect(freeIn(m, den[0]!, 8, 1.3), n).toBeGreaterThan(0.9);
  }));
  it('hält den Wintergarten zu mindestens 85 % begehbar und stellt Linns Bank hinein', () => each((m, n) => { const b = m.rooms.find((r) => r.type === 'boss')!; expect(b.r, n).toBe(17); expect(freeIn(m, b, b.r, 0.45), n).toBeGreaterThanOrEqual(0.85); const l = m.interactables.filter((i) => i.data.event === 'morning_lantern'); expect(l.map((i) => [i.roomId, i.prompt]), n).toEqual([[b.id, '']]); for (const i of covers(m)) expect(gap(i, l[0]!), n).toBeGreaterThan(2); }));
});

describe('Land im Morgen: Lichtplätze', () => {
  it('stehen in der vorgeschriebenen Zahl und mit den vereinbarten Werten', () => each((m, n) => {
    for (const r of m.rooms) { const l = own(m).filter((i) => i.roomId === r.id).length, at = `${n} ${r.name}: ${l}`; if (r.type === 'boss') expect(l, at).toBe(8); else if (r.type === 'combat' || r.type === 'elite') { expect(l, at).toBeGreaterThanOrEqual(2); expect(l, at).toBeLessThanOrEqual(4); } else expect(l, at).toBe(r.type === 'camp' ? 1 : 0); }
    for (const i of own(m)) expect([i.prompt, i.hold, i.radius, i.state], n).toEqual(i.kind === 'sun_cloth' ? ['Tuch herunterreißen', 0.8, 0.9, 0] : ['Laden öffnen', 0.5, 0.9, 0]);
    const way = own(m).filter((i) => i.roomId < 0).length; expect(way, n).toBeGreaterThanOrEqual(3); expect(way, n).toBeLessThanOrEqual(20);
  }));
  it('bilden im Wintergarten ein Kreuz aus vier Fenstern mit vier Tüchern dazwischen', () => each((m, n) => {
    const b = m.rooms.find((r) => r.type === 'boss')!, l = own(m).filter((i) => i.data.arena), s = l.filter((i) => i.kind === 'sun_shutter'), c = l.filter((i) => i.kind === 'sun_cloth'); expect([s.length, c.length], n).toEqual([4, 4]);
    for (const i of s) { expect(gap(i, b), n).toBeGreaterThan(b.r - 1.2); const mid = ahead(i, gap(i, b)); expect(gap(mid, b), n).toBeLessThan(0.1); expect(s.filter((o) => Math.abs(gap(i, o) - gap(i, b) * Math.SQRT2) < 0.1).length, n).toBe(2); expect(Math.min(...c.map((o) => gap(i, o))), n).toBeGreaterThan(6); for (const g of m.gates.filter((o) => o.roomId === b.id)) expect(gap(g, i), `${n} Fenster am Tor`).toBeGreaterThan(3.2); }
  }));
  it('haben 1,2 m Platz und nichts Hohes davor', () => each((m, n) => {
    const tall = new Set(['farmhouse', 'statue', 'pillar', 'apple_tree', 'forge_ruin', 'bookshelf', 'loom', 'cloth_line']);
    for (const i of own(m)) { const p = stand(i), at = `${n} ${m.rooms.find((r) => r.id === i.roomId)?.name ?? 'Weg'}`; for (let a = 0; a < 6.28; a += 0.4) expect(m.solid[Math.floor(p.z + Math.cos(a) * 0.7) * m.w + Math.floor(p.x + Math.sin(a) * 0.7)], `${at} ${i.kind} in der Wand`).toBe(0);
      for (const q of m.props) { if (gap(i, q) > 9) continue; for (const b of bodiesOf(q)) expect(bodyDist(b, p.x, p.z), `${at} ${q.kind}`).toBeGreaterThan(1.2 - 0.001); if (i.kind !== 'sun_cloth' || !tall.has(q.kind) || q.collide <= 0) continue; const dx = q.x - i.x, dz = q.z - i.z, along = (dx + dz) * 0.7071; expect(along > 0.2 && along < 4 && Math.abs(dx - dz) * 0.7071 < q.collide + 0.6 && q.kind !== 'farmhouse', `${at} ${q.kind} verdeckt ein Tuch`).toBe(false); }
      for (const o of m.interactables) if (o !== i) expect(gap(i, o), `${at} ${o.kind}`).toBeGreaterThan(1.6);
    }
  }));
  it('Läden sitzen an Mauer, Glas oder Haus, und ihr Licht fällt in den Raum', () => each((m, n) => {
    for (const i of covers(m).filter((o) => o.kind === 'sun_shutter')) { const at = `${n} ${m.rooms.find((r) => r.id === i.roomId)?.name}`, back = [0.5, 1, 1.5].map((d) => ahead(i, -d)); expect(back.some((p) => !!m.solid[Math.floor(p.z) * m.w + Math.floor(p.x)] || m.props.some((q) => (q.kind === 'farmhouse' && gap(q, p) < 3.3) || (q.kind.startsWith('greenhouse') && gap(q, p) < 1.2))), `${at} ohne Wand`).toBe(true);
      let lit = 0; for (let d = 1; d <= 6; d++) { const p = ahead(i, d); if (!m.solid[Math.floor(p.z) * m.w + Math.floor(p.x)]) lit++; } expect(lit, `${at} Licht ins Leere`).toBeGreaterThanOrEqual(i.data.of ? 3 : 5); }
  }));
  it('Kampfräume werden zu einem guten Teil hell, sobald alles offen ist', () => {
    const byRoom = new Map<string, number[]>(); let sum = 0, count = 0; each((m) => { for (const r of m.rooms.filter((o) => o.type === 'combat' || o.type === 'elite')) { const l = own(m).filter((i) => i.roomId === r.id); let lit = 0, all = 0; for (let z = -r.r; z <= r.r; z++) for (let x = -r.r; x <= r.r; x++) { if (Math.hypot(x, z) > r.r || m.solid[Math.floor(r.z + z) * m.w + Math.floor(r.x + x)]) continue; all++; const p = { x: r.x + x, z: r.z + z }; if (l.some((i) => { if (i.kind === 'sun_cloth') return gap(i, p) < 8; const dx = p.x - i.x, dz = p.z - i.z, f = dx * Math.sin(i.rot) + dz * Math.cos(i.rot), q = dx * Math.cos(i.rot) - dz * Math.sin(i.rot); return f > 0 && f < 16 && Math.abs(q) < 2; })) lit++; } sum += lit / all; count++; const list = byRoom.get(r.name) ?? []; list.push(lit / all); byRoom.set(r.name, list); } });
    expect(sum / count).toBeGreaterThan(0.62); for (const [room, l] of byRoom) expect(l.reduce((a, b) => a + b, 0) / l.length, room).toBeGreaterThan(0.6); console.info(`hell bei voller Sonne: ${(100 * sum / count).toFixed(0)} %`);
  });
  it('Räume mit eigenem Gelände behalten es auch nach Wegen und Lichtplätzen', () => {
    const inside = (m: LevelMap, r: LevelMap['rooms'][number], R: number, fill: number) => { let n = 0; for (let z = -R; z <= R; z++) for (let x = -R; x <= R; x++) if (Math.hypot(x, z) <= R) { const i = Math.floor(r.z + z) * m.w + Math.floor(r.x + x); if (m.solid[i] && m.fill[i] === fill) n++; } return n; }, count = (m: LevelMap, r: LevelMap['rooms'][number], kind: string, R: number) => m.props.filter((p) => p.kind === kind && gap(p, r) < R).length;
    const own: Record<string, (m: LevelMap, r: LevelMap['rooms'][number]) => number> = { 'Steg am Mühlwehr': (m, r) => inside(m, r, 10, SOLID.water) / 20, 'Insel im Seerosenteich': (m, r) => inside(m, r, 10, SOLID.water) / 40, 'Der alte Kornspeicher': (m, r) => inside(m, r, 9, SOLID.wall) / 16, 'Hof am Taubenhaus': (m, r) => count(m, r, 'farmhouse', 0.5), 'Irrgarten des Sommerhauses': (m, r) => count(m, r, 'fence', 11) / 8, 'Kreuzgang hinter der Kapelle': (m, r) => (count(m, r, 'pillar', 10) + count(m, r, 'pillar_broken', 10)) / 5 };
    /* Wo vier Wege zusammenlaufen, bleibt weniger stehen, aber nie nichts */ const met = new Map<string, number[]>(); each((m, n) => { for (const r of m.rooms) if (own[r.name]) { const v = own[r.name]!(m, r); met.set(r.name, [...(met.get(r.name) ?? []), v]); expect(v, `${n} ${r.name}`).toBeGreaterThanOrEqual(0.6); } }); expect(met.size).toBe(6); for (const [k, l] of met) expect(l.reduce((a, b) => a + b, 0) / l.length, k).toBeGreaterThanOrEqual(k === 'Hof am Taubenhaus' ? 1 : 1.3);
  });
  it('jedes Ereignis hat seinen Raum', () => { const seen = new Set(maps.flatMap((m) => m.rooms.flatMap((r) => r.tags.filter((t) => t.startsWith('event:morning_')).map((t) => t.slice(6))))); expect([...seen].sort()).toEqual(['morning_beekeeper', 'morning_farewell', 'morning_rooster', 'morning_shutters', 'morning_sleepers', 'morning_sundial', 'morning_swing']); expect(eventDef('morning_lantern')).toBeDefined(); });
});
