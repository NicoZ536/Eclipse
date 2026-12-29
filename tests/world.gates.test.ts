/** Kurze Wege zwischen zwei Kampfräumen haben ein gemeinsames Tor (gen/validate.ts `join`, world/shared.ts): Es schließt und öffnet für beide Seiten richtig, allein und zu zweit. */
import './packs.all';
import './helpers';
import { describe, expect, it } from 'vitest';
import type { Actor, Gate, LevelMap, MapRoom } from '../src/contracts/sim';
import { World } from '../src/sim/World';
import { setRoomGates, startFight } from '../src/sim/world/encounters';
import { generateLevel } from '../src/sim/world/generator';
import { isInside, spotInside } from '../src/sim/world/rescue';
import { bars } from '../src/sim/world/shared';
import { hero } from './ai.bot';
import { questCases, regionCases, type Case } from './overlap.maps';

const maps = new Map<string, LevelMap>(), mapOf = (c: Case) => { let m = maps.get(c.name); if (!m) maps.set(c.name, (m = generateLevel(c.spec))); return m; };
const FREE = [...regionCases([1, 3, 9], ['skychain']), ...regionCases([1, 6, 7, 8, 9, 11], ['mistsea'])], TOLD = questCases(7).filter((c) => /^(sanctum_organ|cit_poison|sanctum_bells|woods_fog)@/.test(c.name));
const shared = (m: LevelMap) => m.gates.map((g, n) => ({ g, n })).filter(({ g }) => g.also !== undefined);
const roomOf = (w: World, id: number): MapRoom => w.map.rooms.find((r) => r.id === id)!;
const put = (w: World, a: Actor, p: { x: number; z: number }) => { const s = w.freeSpot(p.x, p.z, a.radius); a.x = a.px = s.x; a.z = a.pz = s.z; a.stats.maxHp = a.hp = 1e8; };
const run = (w: World, sec: number) => { for (let i = 0; i < sec * 60; i++) w.step(); };

/** Kampf in `here`, der Zweite steht knapp hinter dem Tor auf der Seite von `there` */
function fight(c: Case, n: number, side: 0 | 1, players: 1 | 2) {
  const w = new World(c.spec, mapOf(c)); delete w.mem.climb; const g = w.state.gates[n]!, [here, there] = (side ? [g.also!, g.roomId!] : [g.roomId!, g.also!]).map((id) => roomOf(w, id)) as [MapRoom, MapRoom], heroes = Array.from({ length: players }, (_, k) => hero(w, k ? 'shade' : 'guardian', 10));
  for (const r of w.map.rooms) { (w.mem.spawned ??= {})[r.id] = true; setRoomGates(w, r.id, false); }
  const d = Math.hypot(there.x - g.x, there.z - g.z); put(w, heroes[0]!, here); if (heroes[1]) put(w, heroes[1], { x: g.x + ((there.x - g.x) / d) * 2, z: g.z + ((there.z - g.z) / d) * 2 });
  return { w, g, here, there, heroes };
}

describe('Gemeinsame Tore', () => {
  it('nirgends stehen zwei Raumtore dicht hintereinander, und jedes gemeinsame sperrt beide Räume ab', () => {
    const bad: string[] = []; let joint = 0;
    for (const c of [...FREE, ...TOLD]) {
      const m = mapOf(c), own = m.gates.filter((g) => g.look !== 'hidden' && g.look !== 'tide' && g.roomId !== undefined); joint += shared(m).length;
      own.forEach((g, k) => { for (const o of own.slice(k + 1)) if (Math.hypot(o.x - g.x, o.z - g.z) < 5 && Math.abs(Math.sin(o.rot - g.rot)) < 0.35) bad.push(`${c.name}: ${g.x.toFixed(0)},${g.z.toFixed(0)}`); });
      for (const { g } of shared(m)) for (const id of [g.roomId, g.also]) if (!m.rooms.some((r) => r.id === id)) bad.push(`${c.name}: Raum ${id} fehlt`);
    }
    expect(joint).toBeGreaterThan(8); expect(bad).toEqual([]);
  });
  for (const players of [1, 2] as const) it(`${players === 1 ? 'allein' : 'zu zweit'}: Wer drin ist, bleibt drin, wer draußen ist, kommt herein, nach dem Sieg ist offen`, () => {
    let seen = 0; for (const c of [...FREE, ...TOLD]) for (const { n } of shared(mapOf(c))) for (const side of [0, 1] as const) {
      const { w, g, here, there, heroes } = fight(c, n, side, players), tell = `${c.name} ${here.name} gegen ${there.name}`; if (here.type === 'boss') continue; seen++;
      const f = startFight(w, here.id, { kind: 'arena', lock: true, waves: [[{ id: 'lost' }, { id: 'lost' }]] }); run(w, 0.2);
      expect(g.closed, `${tell}: zu`).toBe(true); for (const h of w.heroes) expect(isInside(w, here.id, h), `${tell}: ${h.defId} ist drin`).toBe(true);
      // Gegen das Tor laufen hilft niemandem hinaus
      for (const h of heroes) put(w, h, spotInside(w, here.id, g, h.radius)); for (let i = 0; i < 90; i++) { for (const h of heroes) { const d = Math.hypot(there.x - h.x, there.z - h.z) || 1; w.inputs.set(h.id, { seq: 0, mx: (there.x - h.x) / d, mz: (there.z - h.z) / d, aimX: there.x, aimZ: there.z, buttons: 0, targetId: 0 }); } w.step(); }
      for (const h of heroes) expect(isInside(w, here.id, h), `${tell}: hält`).toBe(true); expect(g.closed).toBe(true);
      w.inputs.clear(); for (let k = 0; k < 20 && !f.done; k++) { for (const a of w.state.actors) if (a.team === 'foes' && !a.dead) w.damage(heroes[0]!, a, { amount: 1e9, element: 'physical' } as never); run(w, 0.5); }
      expect(f.done, `${tell}: gewonnen`).toBe(true); expect(g.closed, `${tell}: offen`).toBe(false);
    }
    expect(seen).toBeGreaterThan(12);
  }, 240000);
  it('hält es der zweite Raum noch, bleibt es zu', () => {
    const c = TOLD.find((o) => o.name.startsWith('sanctum_organ'))!, { w, g, here, there } = fight(c, shared(mapOf(c))[0]!.n, 0, 1);
    setRoomGates(w, here.id, true); setRoomGates(w, there.id, true); setRoomGates(w, here.id, false); expect(g.closed).toBe(true); setRoomGates(w, there.id, false); expect(g.closed).toBe(false);
  });
  it('ein gemeinsames Tor zum Boss bleibt nach dem Kampf nebenan versiegelt, bis der Weg zum Boss frei ist', () => {
    let seen = 0; for (const c of FREE.filter((o) => o.spec.regionId === 'mistsea')) for (const { g: { closed }, n } of shared(mapOf(c))) {
      if (!closed) continue; seen++; const w = new World(c.spec, mapOf(c)), g = w.state.gates[n]! as Gate, boss = w.map.rooms.find((r) => r.type === 'boss')!, other = g.roomId === boss.id ? g.also! : g.roomId!; expect(bars(g, boss.id)).toBe(true);
      setRoomGates(w, other, true); setRoomGates(w, other, false); expect(g.closed).toBe(true); setRoomGates(w, boss.id, false); expect(g.closed).toBe(false);
    }
    expect(seen).toBeGreaterThan(0);
  });
});
