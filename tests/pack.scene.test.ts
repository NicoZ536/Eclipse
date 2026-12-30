import { beforeAll, describe, expect, it } from 'vitest';
import './helpers';
import type { LevelMap, MapSpec } from '../src/contracts/sim';

import { Pack } from '../src/pack/pack';
import type { Applier, SimHost } from '../src/pack/section';
import { MADE, type SceneData, type SceneEdits, childrenOf, below, emptyEdits, keysFor, keysOf, make, sceneKey, shape, stateOf, stationsOf } from '../src/pack/shape/scene';
import { cellOf } from '../src/pack/shape/terrain';
import scene from '../src/pack/sim/scene';
import terrain from '../src/pack/sim/terrain';
import { boxForm } from '../src/pack/sim/scene/bodies';
import { keys, stageOf } from '../src/pack/sim/scene/place';
import { clearSpawns, fireTrigger, within } from '../src/pack/sim/scene/play';
import { originOf } from '../src/pack/sim/scene/work';
import { navOf } from '../src/sim/ai/nav';
import { allBodies, reshape } from '../src/sim/colliders';
import { isFree } from '../src/sim/movement';
import * as registry from '../src/sim/registry';
import { generateLevel } from '../src/sim/world/generator';
import { World } from '../src/sim/World';
import { setupFor } from './helpers';

const SPEC = { regionId: 'woods', seed: 7, difficulty: 'wanderer', buildings: { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 } } as MapSpec;
const pack = () => new Pack<SimHost>({ registry }, [scene, terrain] as unknown as Applier<object, SimHost>[], (e) => { throw e; });
const data = (e: Partial<SceneEdits>, key = 'woods#7'): SceneData => ({ scenes: { [key]: { ...emptyEdits(), ...e } }, layers: {} });
let base: LevelMap; const fresh = (): LevelMap => structuredClone(base);
/** Welt aus einer Karte, wie der Rahmen sie baut */
const play = (p: Pack<SimHost>, m = fresh()) => { p.map(m, SPEC); const w = new World(SPEC, m); w.addPlayer(setupFor()); p.enter(w); return w; };
const run = (w: World, s: number) => { for (let i = 0; i < s * 60; i++) w.step(1 / 60); };
const print = (m: LevelMap) => JSON.stringify([m.props, m.lights, m.gates, m.rooms, m.spawn]) + m.solid.join('') + m.ground.join('') + m.fill.join('');
beforeAll(() => { base = generateLevel(SPEC); });

describe('Abschnitt scene: Daten', () => {
  it('benennt Szenen nach Gebiet, Auftrag und Startwert', () => { expect(sceneKey(SPEC)).toBe('woods'); expect(sceneKey({ ...SPEC, quest: { id: 'woods.fog' } }, true)).toBe('woods/woods.fog#7'); expect(keysOf({ regionId: 'hub', seed: 3 })).toEqual(['hub']); });
  it('gibt gleichen Dingen am selben Ort eigene Schlüssel', () => { expect(keysFor([{ x: 1, z: 2 }, { x: 1.001, z: 2 }, { x: 3, z: 2 }], () => 'a')).toEqual(['a@1.00,2.00', 'a@1.00,2.00~2', 'a@3.00,2.00']); });
  it('vererbt Zustand über Eltern und Ebenen und übersteht Kreise', () => { const e = { ...emptyEdits(), about: { a: { parent: 'b' }, b: { parent: 'c', layer: 'x' }, c: { off: true, parent: 'a' } } }; expect(stateOf(e, { x: { hidden: true, locked: true } }, 'a')).toEqual({ hidden: true, off: true, locked: true }); expect(below(childrenOf(e), 'c').sort()).toEqual(['a', 'b']); });
  it('ordnet Wegpunkte nach ihrer Reihenfolge', () => { const e = { ...emptyEdits(), made: { w1: make('waypoint', [0, 0, 0], { order: 2 }), w2: make('waypoint', [0, 0, 0], { order: 0 }) }, about: { 'made:w1': { parent: 'made:p' }, 'made:w2': { parent: 'made:p' } } }; expect(stationsOf(e, 'made:p')).toEqual(['w2', 'w1']); });
  it('prüft fremde Daten', () => { const ok = data({ made: { a: make('light', [1, 0, 1]) }, changed: { 'prop:x': { x: 3 } } }); expect(shape.check(structuredClone(ok))).toEqual(ok); expect(shape.count(ok)).toBe(2); expect(() => shape.check({ scenes: { a: { made: { b: { kind: 'bombe' } } } } })).toThrow(/unlesbar/); expect(() => shape.check({ scenes: { a: { changed: { b: { x: NaN } } } } })).toThrow(/unlesbar/); expect(() => shape.check(null)).toThrow(); });
  it('jede Art hat brauchbare Vorgaben', () => { for (const [k, v] of Object.entries(MADE)) for (const p of v.params) { if (p.options) expect(p.options.map((o) => o[0]), `${k}.${p.key}`).toContain(p.of); if (p.type === 'number') expect(Number(p.of) >= p.min! && Number(p.of) <= p.max!, `${k}.${p.key}`).toBe(true); } });
});

describe('Abschnitt scene: Karte', () => {
  it('lässt unberührte Karten genau, wie sie sind', () => { const p = pack(), m = fresh(); p.set('scene', data({}, 'woods#8')); p.set('terrain', { scenes: {} }); p.map(m, SPEC); expect(print(m)).toBe(print(base)); });
  it('verschiebt, entfernt und verbirgt Dinge der Karte samt ihrem Licht', () => {
    const p = pack(), k = keys('prop', originOf(base)), lamp = base.props.findIndex((q) => base.lights.some((l) => l.x === q.x && l.z === q.z) && /torch|lantern|brazier|campfire|mushroom_glow|crystal/.test(q.kind)), solid = base.props.findIndex((q, i) => i !== lamp && q.collide > 0.3 && !q.hidden), ref = `prop:${k[lamp]}`; expect(lamp).toBeGreaterThanOrEqual(0); const q = base.props[lamp]!;
    p.set('scene', data({ changed: { [ref]: { x: q.x + 2 } }, about: { [`prop:${k[solid]}`]: { off: true } } })); const m = fresh(); p.map(m, SPEC); expect(m.props.length).toBe(base.props.length - 1); expect(m.props.some((r) => r.kind === q.kind && r.x === q.x + 2 && r.z === q.z)).toBe(true); expect(m.lights.some((l) => l.x === q.x + 2 && l.z === q.z)).toBe(true); expect(m.lights.some((l) => l.x === q.x && l.z === q.z)).toBe(false);
    p.set('scene', data({ about: { [ref]: { hidden: true } } })); const n = fresh(); p.map(n, SPEC); expect(n.props.find((r) => r.x === q.x && r.z === q.z)?.hidden).toBe(true); expect(n.lights.length).toBe(base.lights.length - 1);
  });
  it('ergibt auf jedem Gerät dasselbe, auch bei anderer Reihenfolge der Einträge', () => {
    const a = make('prop', [30, 0, 100], { kind: 'statue', variant: 1, collide: 0.8 }), b = make('shape', [20, 0, 104]), c = make('light', [22, 0, 104]), one = data({ made: { a, b, c } }), two = data({ made: { c, b, a } }), m = fresh(), n = fresh(); const p = pack(); p.set('scene', one); p.map(m, SPEC); const q = pack(); q.set('scene', two); q.map(n, SPEC); expect(print(m)).toBe(print(n)); expect(m.props.length).toBe(base.props.length + 2);
  });
  it('ändert live dasselbe wie beim Neustart und nimmt es ganz zurück', () => {
    const p = pack(); p.set('scene', data({}, 'x')); const w = play(p), edit = data({ made: { a: make('prop', [24, 0, 104], { kind: 'rock_large', collide: 1 }) } }); p.set('scene', edit); p.set('terrain', { scenes: { 'woods#7': { '20,100': cellOf(11, 0), '21,100': cellOf(0, 5) } } }); const m = fresh(); p.map(m, SPEC); expect(print(w.map)).toBe(print(m)); expect(w.map.solid[100 * w.map.w + 21]).toBe(1); p.set('scene', data({}, 'x')); p.set('terrain', { scenes: {} }); expect(print(w.map)).toBe(print(base));
  });
  it('verankert Objekte an Orten, die jede Karte hat', () => { const p = pack(), m = fresh(), at = { x: 50, z: 60 }; p.set('scene', data({ made: { a: make('trigger', [at.x + 3, 0, at.z - 1], {}, { anchor: 'start', from: [at.x, at.z] }) } }, 'woods')); p.map(m, SPEC); expect(stageOf(m).things[0]!.at).toEqual([m.spawn.x + 3, 0, m.spawn.z - 1]); });
  it('schreibt den Rand der Karte nie frei', () => { const p = pack(), m = fresh(); p.set('terrain', { scenes: { 'woods#7': { '0,0': 0, '1,50': 0 } } }); p.map(m, SPEC); expect(m.solid[0]).toBe(1); expect(m.solid[50 * m.w + 1]).toBe(1); });
});

describe('Abschnitt scene: Kollision und Wege', () => {
  it('ein Rechteck hat keine Lücken und ragt nicht hinaus', () => { for (const [w, d] of [[4, 2], [1, 6], [3, 3], [0.2, 2]] as const) { const f = boxForm(w, d), inside = (x: number, z: number) => f.some(([ax, az, r, bx = ax, bz = az]) => { const dx = bx! - ax!, dz = bz! - az!, l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - ax!) * dx + (z - az!) * dz) / l)) : 0; return Math.hypot(x - ax! - dx * t, z - az! - dz * t) <= r! + 1e-9; }); for (let i = 0; i < 40; i++) { const e = i / 39 - 0.5; expect(inside(e * (w - 0.3), d / 2 - 0.01) || Math.min(w, d) < 0.5).toBe(true); expect(inside(e * w, d / 2 + 0.02)).toBe(false); expect(inside(w / 2 + 0.02, e * d)).toBe(false); } } });
  it('Körper und Wegfindung folgen der geänderten Karte', () => {
    const p = pack(); p.set('scene', data({}, 'x')); const w = play(p), { x, z } = w.map.spawn; run(w, 0.1); expect(isFree(w, x + 1, z + 1, 0.4)).toBe(true); const before = navOf(w); p.set('scene', data({ made: { a: make('collider', [x + 1, 0, z + 1], { form: 'box' }) } })); expect(isFree(w, x + 1, z + 1, 0.4)).toBe(false); run(w, 0.6); expect(navOf(w)).not.toBe(before); expect(navOf(w).clearance(x + 1, z + 1)).toBeLessThan(0);
  });
});

describe('Zusammenspiel mit dem Abschnitt physics', () => {
  it('Regeln je Requisitenart überstehen eine geänderte Karte', () => { const p = pack(); p.set('scene', data({}, 'x')); const w = play(p), kind = w.map.props.find((q) => q.collide > 0 && !q.hidden)!.kind, of = () => allBodies(w.map).filter((b) => b.prop.kind === kind).length; expect(of()).toBeGreaterThan(0); reshape(w.map, { [kind]: { off: true } }); const n = of(); expect(n).toBe(0); p.set('scene', data({ made: { a: make('shape', [24, 0.5, 104]) } })); expect(of()).toBe(0); });
});

describe('Auslöser und Spawnpunkte', () => {
  const stand = (made: SceneEdits['made'], about: SceneEdits['about'] = {}) => { const p = pack(); p.set('scene', data({ made, about })); return play(p); }, foes = (w: World) => w.state.actors.filter((a) => a.mem.packSpawn && !a.dead);
  it('kennt Kreis, Ellipse und gedrehtes Rechteck', () => { const t = (form: string, size: [number, number, number], y = 0) => ({ at: [0, 0, 0] as [number, number, number], rot: [0, y, 0] as [number, number, number], size, p: { form } }); expect(within(t('circle', [4, 1, 4]), 1.9, 0)).toBe(true); expect(within(t('circle', [4, 1, 4]), 1.9, 1.9)).toBe(false); expect(within(t('circle', [8, 1, 2]), 3.5, 0)).toBe(true); expect(within(t('box', [8, 1, 2]), 3.5, 0.9)).toBe(true); expect(within(t('box', [8, 1, 2], 90), 3.5, 0.9)).toBe(false); expect(within(t('box', [8, 1, 2], 90), 0.9, 3.5)).toBe(true); });
  it('lässt Wellen nacheinander erscheinen und hört dann auf', () => {
    const { x, z } = base.spawn, w = stand({ s: make('spawn', [x + 6, 0, z], { enemy: 'lost', count: 3, waves: 2, pause: 1 }) }); run(w, 0.1); expect(foes(w).length).toBe(3); for (const a of foes(w)) w.removeActor(a.id); run(w, 0.5); expect(foes(w).length).toBe(0); run(w, 0.7); expect(foes(w).length).toBe(3); for (const a of foes(w)) w.removeActor(a.id); run(w, 3); expect(foes(w).length).toBe(0);
  });
  it('löst beim Betreten einmal aus: Meldung, Schaden, Versetzen, Spawn', () => {
    const { x, z } = base.spawn, w = stand({ t: make('trigger', [x, 0, z], { text: 'Halt!', hurt: 25, to: 'made:z', spawn: 'made:s', sound: 'x' }), z: make('empty', [x + 4, 0, z + 2]), s: make('spawn', [x + 9, 0, z], { enemy: 'lost', count: 1, when: 'trigger' }) }), a = w.players[0]!, hp = a.hp; w.drain(); run(w, 0.05); const e = w.drain(); expect(e.some((q) => q.type === 'toast' && q.text === 'Halt!')).toBe(true); expect(e.some((q) => q.type === 'cue' && q.id === 't')).toBe(true); expect(a.hp).toBeLessThan(hp); expect(Math.hypot(a.x - x - 4, a.z - z - 2)).toBeLessThan(1.5); expect(foes(w).length).toBe(1); a.x = x; a.z = z; run(w, 1.2); expect(w.drain().some((q) => q.type === 'cue')).toBe(false); fireTrigger(w, 't'); expect(w.drain().some((q) => q.type === 'cue')).toBe(true); clearSpawns(w); expect(foes(w).length).toBe(0);
  });
  it('öffnet und schließt Tore', () => { const i = base.gates.findIndex((g) => g.closed && g.look !== 'hidden'), k = keys('gate', originOf(base))[i], { x, z } = base.spawn, w = stand({ t: make('trigger', [x, 0, z], { gate: `gate:${k}`, gateDo: 'open' }) }); expect(w.state.gates[i]!.closed).toBe(true); run(w, 0.05); expect(w.state.gates[i]!.closed).toBe(false); });
  it('deaktivierte Objekte tun nichts', () => { const { x, z } = base.spawn, w = stand({ s: make('spawn', [x + 6, 0, z], { enemy: 'lost' }) }, { 'made:s': { off: true } }); run(w, 0.2); expect(foes(w).length).toBe(0); });
});
