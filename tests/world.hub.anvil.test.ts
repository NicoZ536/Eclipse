/** Brannocs Amboss: steht auf jeder Ausbaustufe vor ihm, hält niemanden unnötig auf, und sein Hammer trifft das glühende Stück statt der Luft. */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { BUILDING_IDS } from '../src/contracts/ids';
import type { Interactable, LevelMap } from '../src/contracts/sim';
import { createNpcFigure } from '../src/render/figures';
import { PEOPLE } from '../src/render/figures/anim/people';
import { TRADES } from '../src/render/figures/anim/trades';
import { THEMES } from '../src/render/environment/theme';
import { idleActor } from '../src/render/environment/objects/npc';
import { propGeometry } from '../src/render/props';
import { qualityFor } from '../src/render/quality';
import { OF_WHO } from '../src/audio/gestures';
import { allBodies, bodiesOf, bodyDist } from '../src/sim/colliders';
import { resolveCircle } from '../src/sim/movement';
import { ANVIL } from '../src/sim/world/gen/hub_sites';
import { nearestInteractable } from '../src/sim/world/interactables';
import { flood, reached, walkMask } from '../src/sim/world/gen/validate';
import { generateLevel } from '../src/sim/world/generator';
import { spec } from './helpers';

const LEVELS = [0, 1, 2, 3], hub = (l: number, o: object = {}): LevelMap => generateLevel({ ...spec('hub', 7), buildings: Object.fromEntries(BUILDING_IDS.map((b) => [b, l])) as never, ...o });
const MAPS: [string, LevelMap][] = [...LEVELS.map((l): [string, LevelMap] => [`Stufe ${l}`, hub(l)]), ['nur die Schmiede ausgebaut', hub(0, { buildings: { smithy: 3 } })], ['Tageslicht am Anfang', hub(0, { dawn: true, life: 5 })], ['Tageslicht, voll ausgebaut', hub(3, { dawn: true, life: 5 })]];
const smith = (m: LevelMap) => m.interactables.find((i) => i.data.npc === 'brannoc')!, anvils = (m: LevelMap) => m.props.filter((p) => p.kind === 'anvil' && !p.hidden);

describe('Brannocs Amboss in der Zuflucht', () => {
  it.each(MAPS)('%s: genau einer, in Reichweite vor ihm, auf jeder Stufe am selben Fleck mit demselben Körper', (_n, m) => {
    const l = anvils(m); expect(l).toHaveLength(1); const a = l[0]!, b = smith(m), first = anvils(MAPS[0]![1])[0]!, dx = a.x - b.x, dz = a.z - b.z;
    expect(dx * Math.sin(b.rot) + dz * Math.cos(b.rot), 'vor ihm').toBeCloseTo(ANVIL.ahead, 5); expect(dx * Math.cos(b.rot) - dz * Math.sin(b.rot), 'zur Linken').toBeCloseTo(ANVIL.left, 5); expect(Math.hypot(dx, dz)).toBeLessThan(1.3);
    expect([a.x, a.z, a.rot, a.collide]).toEqual([first.x, first.z, first.rot, first.collide]); expect(bodiesOf(a).length).toBeGreaterThan(0); expect(bodiesOf(a).map((q) => [q.x, q.z, q.r])).toEqual(bodiesOf(first).map((q) => [q.x, q.z, q.r]));
  });
  it.each(MAPS)('%s: nichts steht darin, rundherum kann man gehen, Schmied und Eingang bleiben erreichbar', (_n, m) => {
    const a = anvils(m)[0]!, own = bodiesOf(a); for (const o of allBodies(m)) if (o.prop !== a) for (const q of own) expect(bodyDist(o, q.x, q.z) - q.r, `${o.prop.kind} am Amboss`).toBeGreaterThan(0.9); // dazwischen passt ein Held
    for (const p of m.props) if (p !== a && !p.hidden && !p.kind.startsWith('b_')) expect(Math.hypot(p.x - a.x, p.z - a.z), p.kind).toBeGreaterThan(0.8);
    const seen = flood(walkMask(m, 0.45), m.w, m.spawn.x, m.spawn.z), door = m.interactables.find((i) => i.data.building === 'smithy')!; for (const i of [smith(m), door]) expect(reached(seen, m.w, i.x, i.z, 0.6), i.prompt).toBe(true);
    for (let k = 0; k < 12; k++) { const w = (k / 12) * Math.PI * 2; expect(reached(seen, m.w, a.x + Math.sin(w) * 1.25, a.z + Math.cos(w) * 1.25, 0.4), `rundherum ${k}`).toBe(true); }
  });

  it.each(MAPS)('%s: Wer geradewegs auf Brannoc zugeht, steht vor ihm und spricht ihn an, nicht die Schmiede', (_n, m) => {
    const b = smith(m), free = (x: number, z: number) => !resolveCircle(m, [], x, z, 0.48).hit; // aus allen Richtungen des Feuers und des Wegs, bis zum ersten Hindernis
    for (let deg = -50; deg <= 50; deg += 10) {
      const way = Math.atan2(m.spawn.x - b.x, m.spawn.z - b.z) + (deg * Math.PI) / 180, on = (d: number) => [b.x + Math.sin(way) * d, b.z + Math.cos(way) * d] as const; let d = 3; if (!free(...on(d))) continue;
      while (d > 0.9 && free(...on(d - 0.05))) d -= 0.05; const at = on(d); expect(d, `${deg}°: bis vor ihn`).toBeLessThan(1.6); expect(nearestInteractable(m.interactables as Interactable[], ...at)?.data.npc, `${deg}°`).toBe('brannoc');
    }
  });

  /** dunkles Ende des Werkstücks, im Raum des Schmieds (props/homestead.ts) */ const BAR = new THREE.Vector3(ANVIL.left, 0.67, ANVIL.ahead - 0.5);
  /** Tiefpunkte der Hammerbahn über dem Amboss, im Raum des Schmieds: [Sekunde, x, y, z, Neigung der Bahn] */
  function strikes(mode: 'trade' | number) {
    const rnd = Math.random; Math.random = () => 0.5; try {
      const f = createNpcFigure('brannoc', qualityFor('high')) as any, a = idleActor('brannoc'), s = { map: { regionId: 'hub' }, state: { time: 0, actors: [], interactables: [], zones: [], run: {}, mood: { danger: 0 } } } as any, W = f.model.rig.names.indexOf('wpnR'), HOLD = f.model.rig.names.indexOf('wpnL'), out: number[][] = [], last: number[][] = [], dur = 3.9;
      f.gestAt = 1e9; if (mode !== 'trade') f.start(PEOPLE.npc_brannoc!.calm![mode], 'calm');
      for (let i = 0; i < 1500; i++) {
        if (f.role) { f.role.working = mode === 'trade'; f.role.shift = 99; } s.state.time += 1 / 60; a.anim.t += 1 / 60; f.update(a, 1 / 60, s); const t = mode === 'trade' ? (f.role?.slots[0]?.t ?? 0) - dur : f.gesture ? f.gestT : dur; if (t < 0) continue; if (t >= dur) break;
        const p = (y: number) => f.boneWorld(W, new THREE.Vector3(), 0, y, 0.6) as THREE.Vector3, face = p(-0.186), n = p(0).sub(face).normalize(); last.push([t, face.x, face.y, face.z, n.y]); if (last.length > 3) last.shift();
        if (last.length === 3 && last[1]![2]! < last[0]![2]! && last[1]![2]! <= last[2]![2]! && last[1]![2]! < 0.8) out.push(last[1]!);
        // Die Linke hält das dunkle Ende des Stücks und lässt es über die ganze Schlagfolge nicht los
        if (t > 0.75 && t < (mode === 2 ? 2.5 : 3.4)) expect((f.boneWorld(HOLD, new THREE.Vector3()) as THREE.Vector3).distanceTo(BAR), `${mode}: Linke am Stück bei ${t.toFixed(2)} s`).toBeLessThan(0.06);
        // Zwischen den Schlägen fährt der Hammer nie durch Bahn oder Klotz
        const d = Math.hypot(face.x - ANVIL.left, face.z - ANVIL.ahead); if (d < 0.42) expect(face.y, `${mode} bei ${t.toFixed(2)} s`).toBeGreaterThan(0.64);
      } f.dispose(); return out;
    } finally { Math.random = rnd; }
  }
  /** Höhe des Modells an einer Stelle, gemessen von oben */
  const top = (v: number, x: number, z: number) => { const mesh = new THREE.Mesh(propGeometry('anvil', v, THEMES.hub), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); return new THREE.Raycaster(new THREE.Vector3(x, 3, z), new THREE.Vector3(0, -1, 0)).intersectObject(mesh)[0]?.point.y ?? 0; };
  it.each([['bei der Arbeit', 'trade', 0], ['erste Ruhegeste', 0, 0], ['beim Klopfen', 2, 2]] as ['trade' | string, 'trade' | number, number][])('%s trifft jeder Schlag das Stück flach und zum Klang', (_n, mode, calm) => {
    const hits = strikes(mode as 'trade'), sound = (OF_WHO.npc_brannoc as any).calm[calm] as [string, number][]; expect(hits).toHaveLength(sound.length);
    hits.forEach(([t, x, y, z, up], i) => {
      expect(Math.abs(t! - sound[i]![1]), 'Klang zum Aufschlag').toBeLessThan(0.05); expect(up, 'Bahn liegt flach auf').toBeGreaterThan(0.95);
      const X = x! - ANVIL.left, Z = z! - ANVIL.ahead, c = Math.cos(ANVIL.turn), sn = Math.sin(ANVIL.turn); expect(Math.hypot(X, Z), 'mitten auf die Bahn').toBeLessThan(0.1);
      for (const v of LEVELS) { const h = Math.max(...[-0.06, 0, 0.06].map((q) => top(v, (X + q) * c - Z * sn, Z * c + (X + q) * sn))); expect(Math.abs(y! - h), `Stufe ${v}`).toBeLessThan(0.045); }
    });
  });
  it('gehört zum Tagwerk, das nur in der Zuflucht läuft', () => { expect(TRADES.npc_brannoc!.tell).toBe(0); expect(TRADES.npc_brannoc!.k.o!.dur).toBe(3.9); });
});
