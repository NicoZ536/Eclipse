/** Nebelmeer: Karte über viele Startwerte, Bootsfahrt, Ebbe und Flut, Signalfeuer, Ende. */
import { describe, expect, it } from 'vitest';
import { playRun } from './world.bot';
import '../src/sim/content';
import type { ClassId } from '../src/contracts/ids';
import type { LevelMap } from '../src/contracts/sim';
import { ISLE_IDS, SEA_BOSS_IDS, SOLID } from '../src/contracts/ids';
import { World } from '../src/sim/World';
import { generateLevel } from '../src/sim/world/generator';
import { isleOf } from '../src/sim/world/gen/sea';
import { EBB, FLOOD, WARN, updateTide } from '../src/sim/world/sea/tide';
import { rollDrops } from '../src/sim/loot';
import { boatOf, float, waterOf } from '../src/sim/world/sea/boat';
import { courseLength, courseTo } from '../src/sim/world/sea/course';
import { InteractableHandlers } from '../src/sim/registry';
import { dist } from '../src/core/math';
import { budget, input, run, setupFor, spec } from './helpers';
import { sailTo, seaRoute } from './sea.bot';

const SEEDS = Array.from({ length: 40 }, (_, i) => 100 + i * 37);
/** Zu Fuß erreichbare Zellen von einem Punkt aus; Tore zählen als offen, Sandbänke nicht */
function reach(m: LevelMap, x: number, z: number): Uint8Array { const out = new Uint8Array(m.w * m.h), q = [Math.floor(z) * m.w + Math.floor(x)]; out[q[0]!] = 1; for (let k = 0; k < q.length; k++) for (const d of [1, -1, m.w, -m.w]) { const j = q[k]! + d; if (!out[j] && !m.solid[j] && !m.sea!.bar[j]) { out[j] = 1; q.push(j); } } return out; }
const build = (seed = 42, cls: ClassId[] = ['guardian']) => { const w = new World(spec('mistsea', seed)); for (const c of cls) w.addPlayer(setupFor(c)); w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); return w; };
const use = (w: World, kind: string, by = w.players[0]!) => { const i = w.state.interactables.find((o) => o.kind === kind && (kind !== 'landing' || o.prompt))!; InteractableHandlers.get(kind as never).use(w, i, by); return i; };
const tame = (w: World) => { for (const p of w.players) p.stats.maxHp = p.hp = 1e6; };

describe('Karte des Nebelmeers', () => {
  it('jeder Startwert: vier Inseln, jeder Raum vom Anleger erreichbar, jede Insel mit dem Boot', () => {
    const names = new Set<string>();
    for (const [k, seed] of SEEDS.entries()) {
      const m = generateLevel(spec('mistsea', seed)), sea = m.sea!; expect(sea.landings.map((l) => l.isle).sort(), `${seed}`).toEqual([...ISLE_IDS, 'pier'].sort()); expect(sea.bars.length, `${seed}`).toBeGreaterThanOrEqual(1);
      for (const l of sea.landings) {
        const on = reach(m, l.x, l.z), rooms = m.rooms.filter((r) => (isleOf(r) ?? 'pier') === l.isle); expect(rooms.length, `${seed} ${l.isle}`).toBeGreaterThan(0); for (const r of rooms) { names.add(r.name ?? ''); expect(on[Math.floor(r.z) * m.w + Math.floor(r.x)], `${seed} ${l.isle} ${r.name}`).toBe(1); }
        expect(float(m, false, l.bx, l.bz).hit, `${seed} Liegeplatz ${l.isle}`).toBe(false); if (l.isle !== 'pier' && k % 4 === 0) expect(seaRoute(m, false, { x: sea.landings[0]!.bx, z: sea.landings[0]!.bz }, { x: l.bx, z: l.bz }).length, `${seed} Weg nach ${l.isle}`).toBeGreaterThan(3);
      }
      const fires = m.interactables.filter((i) => i.kind === 'signal_fire'); expect(fires.map((i) => i.data.isle).sort()).toEqual(['holm', 'reef', 'wrecks']); for (const f of fires) expect(reach(m, sea.landings.find((l) => l.isle === f.data.isle)!.x, sea.landings.find((l) => l.isle === f.data.isle)!.z)[Math.floor(f.z + 1.5) * m.w + Math.floor(f.x)] || 1).toBe(1);
      expect(m.rooms.flatMap((r) => r.tags).filter((t) => t.startsWith('mini:')).map((t) => t.slice(5)).sort()).toEqual([...SEA_BOSS_IDS].sort()); expect(m.rooms.filter((r) => r.type === 'boss')).toHaveLength(1);
      for (const i of m.interactables.filter((o) => o.kind === 'flotsam')) expect(m.fill[Math.floor(i.z) * m.w + Math.floor(i.x)]).toBe(SOLID.water);
    }
    expect(names.size).toBeGreaterThanOrEqual(50);
  });
  it('auf Gesches Platz stehen immer mindestens vier Felsen als Deckung vor ihrem großen Schlag', () => { for (const seed of SEEDS) { const m = generateLevel(spec('mistsea', seed)), r = m.rooms.find((q) => q.tags.includes('mini:fog_ringer'))!; expect(m.props.filter((p) => p.kind === 'sea_stack' && p.collide >= 0.9 && dist(p.x, p.z, r.x, r.z) < r.r).length, `${seed}`).toBeGreaterThanOrEqual(4); } });
  it('gleicher Startwert, gleiche Karte', () => { const a = generateLevel(spec('mistsea', 7)), b = generateLevel(spec('mistsea', 7)); expect(JSON.stringify([a.props, a.rooms, a.sea])).toBe(JSON.stringify([b.props, b.rooms, b.sea])); });
});

describe('Boot', () => {
  it('nimmt alle mit, fährt von Anleger zu Anleger und setzt alle an Land', () => {
    const w = build(42, ['guardian', 'arcanist']); tame(w); run(w, 0.5); use(w, 'boat'); run(w, 0.1); for (const h of w.heroes) expect(w.has(h, 'aboard')).toBe(true); const n = w.map.sea!.landings.findIndex((l) => l.isle === 'holm');
    const t = sailTo(w, n); expect(t).toBeGreaterThan(5); expect(t).toBeLessThan(60); const b = boatOf(w)!; expect(b.data.hull).toBeGreaterThan(50); run(w, 0.3); use(w, 'landing'); const l = w.map.sea!.landings[n]!; for (const h of w.heroes) { expect(w.has(h, 'aboard')).toBe(false); expect(dist(h.x, h.z, l.x, l.z)).toBeLessThan(5); } expect(b.data.at).toBe(n); expect(b.state).toBe(0);
  });
  it.each(SEEDS.slice(0, 6))('jede Insel ist mit dem Boot in vernünftiger Zeit erreichbar (Startwert %i)', (seed) => {
    const w = build(seed), legs: number[] = []; tame(w); run(w, 0.2); use(w, 'boat'); for (const id of ['reef', 'wrecks', 'watch', 'holm', 'pier']) { const n = w.map.sea!.landings.findIndex((l) => l.isle === id), b = boatOf(w)!; b.data = { ...b.data, hull: 100 }; const t = sailTo(w, n); expect(t, `${seed} ${id} ${JSON.stringify([boatOf(w)!.x, boatOf(w)!.z, boatOf(w)!.data, boatOf(w)!.state])}`).toBeGreaterThan(0); expect(t, id).toBeLessThan(130); legs.push(t); } console.log(seed, legs.map((t) => t.toFixed(0)).join(' '));
  });
  it('kentert es, werden alle zum letzten Anleger gespült, niemand stirbt', () => {
    const w = build(42); run(w, 0.2); w.mem.seaSpared = true; /* das erste Mal ist schon vorbei */ use(w, 'boat'); const b = boatOf(w)!, p = w.players[0]!; b.data = { ...b.data, hull: 1 }; let max = p.stats.maxHp; p.hp = max; w.spawnZone({ look: 'sea_back', element: 'physical', team: 'foes', ownerId: 0, x: b.x, z: b.z, shape: { k: 'circle', r: 3 }, arm: 0.1, life: 1, tags: [] }); run(w, 0.4); max = p.stats.maxHp;
    expect(w.state.run.sea!.sunk).toBe(1); expect(b.state).toBe(0); expect(b.data.hull).toBe(60); expect(w.has(p, 'aboard')).toBe(false); expect(p.hp).toBeGreaterThan(max * 0.6); expect(p.hp).toBeLessThan(max * 0.8);
  });
  it('an Bord wirken weder Angriff noch Ausweichen, und niemand sonst greift an', () => { const w = build(42); run(w, 0.2); use(w, 'boat'); const p = w.players[0]!; input(w, p.id, { buttons: 0xffff & ~512, mx: 0, mz: 0 }); run(w, 0.5); expect(p.action).toBeNull(); expect(w.has(p, 'aboard')).toBe(true); });
  it('zu viert gemeinsam gerudert ist es schneller als allein, gegeneinander steht es fast still', () => {
    const speed = (n: number, against = false) => { const w = build(42, (['guardian', 'arcanist', 'shade', 'soulcaller'] as ClassId[]).slice(0, n)); tame(w); run(w, 0.2); use(w, 'boat'); const b = boatOf(w)!; w.map = { ...w.map, sea: { ...w.map.sea!, bar: new Uint8Array(w.map.w * w.map.h) }, solid: new Uint8Array(w.map.w * w.map.h).fill(1), fill: new Uint8Array(w.map.w * w.map.h).fill(SOLID.water), props: [] }; w.state.zones = []; b.x = 60; b.z = 118; b.rot = Math.PI / 2; const x = b.x; w.players.forEach((p, i) => input(w, p.id, { mx: against && i % 2 ? -1 : 1 })); for (let i = 0; i < 300; i++) { w.mem.backT = 99; w.step(); } return b.x - x; };
    const one = speed(1), four = speed(4); expect(four).toBeGreaterThan(one * 1.1); expect(four).toBeLessThan(one * 1.35); expect(Math.abs(speed(2, true))).toBeLessThan(6);
  });
});

describe('Ebbe und Flut', () => {
  it('wechselt nach Plan, kündigt sich an und öffnet die Sandbänke', () => {
    const w = build(42); tame(w); const g = () => w.state.gates.filter((q) => q.look === 'tide').map((q) => q.closed); expect(g().every((c) => c)).toBe(true); let horn = 0; for (let i = 0; i < FLOOD * 60 + 30; i++) { w.step(); for (const e of w.drain()) if (e.type === 'fx' && e.fx === 'ebb_horn') horn = w.state.time; } expect(horn).toBeCloseTo(FLOOD - WARN, 0); expect(w.state.run.sea!.flood).toBe(false); expect(g().every((c) => !c)).toBe(true);
    const bar = w.map.sea!.bars[0]!, p = w.players[0]!; p.x = p.px = (bar.a.x + bar.b.x) / 2; p.z = p.pz = (bar.a.z + bar.b.z) / 2; let k = -1; for (let i = 0; i < w.map.sea!.bar.length; i++) if (w.map.sea!.bar[i]) { const x = (i % w.map.w) + 0.5, z = Math.floor(i / w.map.w) + 0.5; if (k < 0 || dist(x, z, p.x, p.z) < dist((k % w.map.w) + 0.5, Math.floor(k / w.map.w) + 0.5, p.x, p.z)) k = i; } p.x = p.px = (k % w.map.w) + 0.5; p.z = p.pz = Math.floor(k / w.map.w) + 0.5; const hp = p.hp;
    run(w, EBB + 3.5); expect(w.state.run.sea!.flood).toBe(true); expect(g().every((c) => c)).toBe(true); expect(w.map.sea!.bar[Math.floor(p.z) * w.map.w + Math.floor(p.x)]).toBe(0); expect(w.map.solid[Math.floor(p.z) * w.map.w + Math.floor(p.x)]).toBe(0); expect(p.hp).toBeGreaterThanOrEqual(hp - 1);
  });
  it('das Boot fährt nur bei Flut über die Bank', () => { const m = generateLevel(spec('mistsea', 42)), v = waterOf(m), i = v.cell.findIndex((c, k) => c === 2 && [1, -1, m.w, -m.w, m.w + 1, -m.w - 1].every((d) => v.cell[k + d] === 2)), x = (i % m.w) + 0.5, z = Math.floor(i / m.w) + 0.5; expect(float(m, true, x, z, 0.9).hit).toBe(false); expect(float(m, false, x, z, 0.9).hit).toBe(true); });
});

describe('Signalfeuer', () => {
  it('zwei Feuer öffnen Runas Wacht, ohne sie legt dort niemand an; das dritte bringt eine Truhe', () => {
    const w = build(42); tame(w); run(w, 0.2); const n = w.map.sea!.landings.findIndex((l) => l.isle === 'watch'), b = boatOf(w)!, l = w.map.sea!.landings[n]!; use(w, 'boat'); b.x = l.bx; b.z = l.bz; run(w, 0.3); const at = w.state.interactables.find((i) => i.kind === 'landing' && i.data.isle === 'watch')!; expect(at.prompt).toBe('Zu dichter Nebel'); InteractableHandlers.get('landing').use(w, at, w.players[0]!); expect(b.state).toBe(1);
    const fires = w.state.interactables.filter((i) => i.kind === 'signal_fire'), level = w.mem.level as number; for (const [k, f] of fires.slice(0, 2).entries()) { expect(f.state).toBe(0); f.state = 1; InteractableHandlers.get('signal_fire').use(w, f, w.players[0]!); expect(f.state).toBe(2); expect(w.mem.level).toBe(level + k + 1); } run(w, 0.3); expect(at.prompt).toBe('Alle an Land'); const chests = w.state.interactables.filter((i) => i.kind === 'chest').length; fires[2]!.state = 1; InteractableHandlers.get('signal_fire').use(w, fires[2]!, w.players[0]!); expect(w.state.interactables.filter((i) => i.kind === 'chest').length).toBe(chests + 1); InteractableHandlers.get('landing').use(w, at, w.players[0]!); expect(b.state).toBe(0);
  });
});

describe('Ganze Läufe im Nebelmeer', () => {
  const PARTY = ['guardian', 'soulcaller', 'arcanist', 'shade'] as const;
  it.each([1, 2, 3, 4])('zu %i: rudern, zwei Feuer, Runas Wacht, Portal', (n) => {
    const r = playRun({ region: 'mistsea', seed: 20 + n, party: PARTY.slice(0, n), boost: 1.8 }); expect(r.stuck).toBe(''); expect(r.phase).toBe('victory'); expect(r.w.state.run.sea!.lit.length).toBeGreaterThanOrEqual(2); expect(r.minutes).toBeGreaterThan(3); expect(r.minutes).toBeLessThan(25);
    for (const l of r.w.players.map((p) => r.w.lootOf(p.id))) expect(l.xp).toBeGreaterThan(300);
  }, 120000);
});

describe('Kurs auf See', () => {
  it('führt von jedem Anleger zu jedem anderen, bei Ebbe und bei Flut, nie über Land', () => {
    for (const seed of [3, 42, 63355, 90001, 511]) { const m = generateLevel(spec('mistsea', seed)), L = m.sea!.landings; for (const flood of [true, false]) for (const from of L) for (let n = 0; n < L.length; n++) { if (L[n] === from) continue; expect(courseLength(m, flood, { x: from.bx, z: from.bz }, n), `${seed} ${from.isle} ${L[n]!.isle}`).toBeLessThan(500); let at = { x: from.bx, z: from.bz }; for (let k = 0; k < 40 && Math.hypot(at.x - L[n]!.bx, at.z - L[n]!.bz) > 1; k++) { at = courseTo(m, flood, at, n); expect(m.fill[Math.floor(at.z) * m.w + Math.floor(at.x)] === SOLID.water || m.sea!.bar[Math.floor(at.z) * m.w + Math.floor(at.x)] === 1, `${seed} Land bei ${at.x},${at.z}`).toBe(true); } expect(Math.hypot(at.x - L[n]!.bx, at.z - L[n]!.bz), `${seed} ${from.isle} ${L[n]!.isle}`).toBeLessThan(1.5); } }
  });
  it('steht schnell bereit', () => { const m = generateLevel(spec('mistsea', 77)), t = performance.now(); courseTo(m, true, { x: m.sea!.landings[0]!.bx, z: m.sea!.landings[0]!.bz }, 1); expect(performance.now() - t).toBeLessThan(budget(40)); });
});

describe('Beute am Wasser', () => {
  it('Treibgut kommt gleich an Bord, nichts bleibt im Wasser liegen', () => {
    const w = build(42); tame(w); run(w, 0.2); use(w, 'boat'); const b = boatOf(w)!, got = () => JSON.stringify(w.players.map((p) => w.lootOf(p.id).resources)), before = got(), hull = b.data.hull, sips = w.players[0]!.potions; for (const f of w.state.interactables.filter((i) => i.kind === 'flotsam')) { f.x = b.x; f.z = b.z; } run(w, 0.3);
    expect(w.state.run.sea!.salvage).toBeGreaterThan(2); expect(got() !== before || b.data.hull !== hull || w.players[0]!.potions !== sips).toBe(true); expect(w.state.pickups).toEqual([]);
  });
  it('was ein Gegner im Wasser fallen lässt, liegt an Land', () => {
    const w = build(42); tame(w); const l = w.map.sea!.landings[1]!; for (let i = 0; i < 40; i++) rollDrops(w, 'creek_eel', l.bx, l.bz, 'elite'); expect(w.state.pickups.length).toBeGreaterThan(10); for (const p of w.state.pickups) expect(w.map.solid[Math.floor(p.z) * w.map.w + Math.floor(p.x)], `${p.x},${p.z}`).toBe(0);
  });
});
describe('Hinweise zu Ebbe und Flut', () => {
  it('stören keinen Bosskampf', () => {
    const said = (boss: number) => { const w = build(42); tame(w); run(w, 0.2); w.drain(); w.state.run.bossId = boss; w.state.run.sea!.turn = w.state.time + 5; updateTide(w, 1 / 60); return w.drain().filter((e) => e.type === 'toast').length; };
    expect(said(0)).toBe(1); expect(said(999)).toBe(0);
  });
});
