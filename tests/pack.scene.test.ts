import { beforeAll, describe, expect, it } from 'vitest';
import './helpers';
import type { LevelMap, MapSpec } from '../src/contracts/sim';

import { Pack } from '../src/pack/pack';
import type { Applier, SimHost } from '../src/pack/section';
import { MADE, type SceneData, type SceneEdits, OWN_SEED, blankOf, blanksOf, childrenOf, below, emptyEdits, keysFor, keysOf, make, sceneKey, shape, stateOf, stationsOf } from '../src/pack/shape/scene';
import { ROOM_TYPES, THINGS } from '../src/pack/shape/things';
import { BTN } from '../src/contracts/sim';
import { flood, reached, walkMask } from '../src/sim/world/gen/walk';
import { cellOf } from '../src/pack/shape/terrain';
import scene from '../src/pack/sim/scene';
import terrain from '../src/pack/sim/terrain';
import { boxForm } from '../src/pack/sim/scene/bodies';
import { keys, stageOf } from '../src/pack/sim/scene/place';
import { clearSpawns, fireTrigger, within } from '../src/pack/sim/scene/play';
import { eventsFor, useOf } from '../src/pack/sim/scene/things';
import { originOf } from '../src/pack/sim/scene/work';
import { dress, under, worthOf } from '../src/pack/sim/scene/worth';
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

describe('Karte aus dem Kartenhelfer', () => {
  it('auch in der Kopie leben Spawnpunkte, Auslöser und eigene Objekte', () => {
    const at = { x: base.spawn.x, z: base.spawn.z }, p = pack(); p.set('scene', data({ made: { s: make('spawn', [at.x + 6, 0, at.z], { enemy: 'lost', count: 2 }), t: make('trigger', [at.x, 0, at.z], { text: 'Hallo' }), k: make('sound', [at.x, 0, at.z], { name: 'em_fire' }), b: make('shape', [at.x + 3, 0, at.z], { form: 'box' }) } }));
    const built = fresh(); p.map(built, SPEC); const m = structuredClone(built), w = new World(SPEC, m); w.addPlayer(setupFor()); p.enter(w); p.enter(null); expect(stageOf(m).things.map((t) => t.id).sort()).toEqual(['b', 'k', 's', 't']); expect(stageOf(m)).toEqual(stageOf(built));
    const seen: string[] = []; for (let i = 0; i < 60; i++) { w.step(1 / 60); for (const e of w.events) if (e.type === 'toast') seen.push(e.text); } expect(w.state.actors.filter((a) => a.mem.packSpawn === 's')).toHaveLength(2); expect(seen).toContain('Hallo');
  });
});

describe('Abschnitt scene: Daten', () => {
  it('benennt Szenen nach Gebiet, Auftrag und Startwert', () => { expect(sceneKey(SPEC)).toBe('woods'); expect(sceneKey({ ...SPEC, quest: { id: 'woods.fog' } }, true)).toBe('woods/woods.fog#7'); expect(keysOf({ regionId: 'hub', seed: 3 })).toEqual(['hub']); });
  it('gibt gleichen Dingen am selben Ort eigene Schlüssel', () => { expect(keysFor([{ x: 1, z: 2 }, { x: 1.001, z: 2 }, { x: 3, z: 2 }], () => 'a')).toEqual(['a@1.00,2.00', 'a@1.00,2.00~2', 'a@3.00,2.00']); });
  it('vererbt Zustand über Eltern und Ebenen und übersteht Kreise', () => { const e = { ...emptyEdits(), about: { a: { parent: 'b' }, b: { parent: 'c', layer: 'x' }, c: { off: true, parent: 'a' } } }; expect(stateOf(e, { x: { hidden: true, locked: true } }, 'a')).toEqual({ hidden: true, off: true, locked: true }); expect(below(childrenOf(e), 'c').sort()).toEqual(['a', 'b']); });
  it('ordnet Wegpunkte nach ihrer Reihenfolge', () => { const e = { ...emptyEdits(), made: { w1: make('waypoint', [0, 0, 0], { order: 2 }), w2: make('waypoint', [0, 0, 0], { order: 0 }) }, about: { 'made:w1': { parent: 'made:p' }, 'made:w2': { parent: 'made:p' } } }; expect(stationsOf(e, 'made:p')).toEqual(['w2', 'w1']); });
  it('prüft fremde Daten', () => { const ok = data({ made: { a: make('light', [1, 0, 1]) }, changed: { 'prop:x': { x: 3 } } }); expect(shape.check(structuredClone(ok))).toEqual(ok); expect(shape.count(ok)).toBe(2); expect(() => shape.check({ scenes: { a: { made: { b: { kind: 'bombe' } } } } })).toThrow(/unlesbar/); expect(() => shape.check({ scenes: { a: { changed: { b: { x: NaN } } } } })).toThrow(/unlesbar/); expect(() => shape.check(null)).toThrow(); });
  it('jede Art hat brauchbare Vorgaben', () => { for (const [k, v] of Object.entries(MADE)) for (const p of v.params) { if (p.options) expect(p.options.map((o) => o[0]), `${k}.${p.key}`).toContain(p.of); if (p.type === 'number' && p.of === null) { expect(p.min! < p.max! && !!p.hint, `${k}.${p.key}: ohne Vorgabe braucht es Grenzen und eine Erklärung`).toBe(true); continue; } if (p.type === 'number') expect(Number(p.of) >= p.min! && Number(p.of) <= p.max!, `${k}.${p.key}`).toBe(true); } });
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

describe('Benutzbares und Tore', () => {
  const near = (w: World, x: number, z: number) => { const a = w.players[0]!; a.x = a.px = x; a.z = a.pz = z; a.mem.interactHeld = a.mem.interactLock = false; }, use = (w: World, s = 1.6) => { const id = w.players[0]!.id, input = w.inputs.get(id); w.inputs.set(id, { ...(input ?? { seq: 0, mx: 0, mz: 0, ax: 0, az: 0 }), buttons: BTN.interact } as never); run(w, s); w.inputs.set(id, { ...w.inputs.get(id)!, buttons: 0 }); run(w, 0.05); };
  const at = () => ({ x: base.spawn.x + 2, z: base.spawn.z }), thing = (p: Record<string, string | number | null>, dx = 0, dz = 0) => { const q = at(); return make('thing', [q.x + dx, 0, q.z + dz], p); }, stand = (made: SceneEdits['made'], more: Partial<SceneEdits> = {}) => { const p = pack(); p.set('scene', data({ made, ...more })); return { p, w: play(p) }; };
  it('eine eigene Truhe steht in der Karte, lässt sich öffnen und gibt Beute', () => { const { w } = stand({ a: thing({ what: 'chest', tier: '3' }) }), i = useOf(w, 'made:a')!; expect(i.kind).toBe('chest'); expect(i.data.tier).toBe(3); expect([i.x, i.z]).toEqual([at().x, at().z]); near(w, i.x - 0.6, i.z); use(w); expect(i.state).toBe(2); expect(w.state.pickups.length).toBeGreaterThan(0); });
  it('jede Art baut etwas Benutzbares, auch jedes Ereignis des Gebiets', () => {
    for (const [what] of THINGS) { if (what === 'event') continue; const { w } = stand({ a: thing({ what }) }); expect(useOf(w, 'made:a'), what).toBeTruthy(); run(w, 0.1); }
    for (const e of eventsFor('woods')) { const { w } = stand({ a: thing({ what: 'event', event: e.id }) }); expect(useOf(w, 'made:a'), e.id).toBeTruthy(); run(w, 0.1); }
  });
  it('live gesetzt, geändert und gelöscht ist dasselbe wie nach dem Neustart', () => {
    const p = pack(); p.set('scene', data({}, 'x')); const w = play(p), n = w.state.interactables.length, rows = (x: World) => x.state.interactables.map((i) => JSON.stringify([i.kind, i.x, i.z, i.rot, i.state, i.prompt, i.radius, i.hold, i.roomId, i.kind === 'secret_wall' || i.kind === 'sealed_gate' ? 0 : i.data])).sort();
    const e = data({ made: { a: thing({ what: 'chest' }), b: thing({ what: 'shrine' }, 0, 3), c: thing({ what: 'event', event: 'bone_dice' }, -3, 4) } }); p.set('scene', e); const q = pack(); q.set('scene', e); expect(rows(w)).toEqual(rows(play(q))); const id = useOf(w, 'made:a')!.id;
    const moved = structuredClone(e); moved.scenes['woods#7']!.made.a!.at[0] += 1; useOf(w, 'made:a')!.state = 2; p.set('scene', moved); expect(useOf(w, 'made:a')).toMatchObject({ id, state: 2, x: at().x + 1 }); const other = structuredClone(moved); other.scenes['woods#7']!.made.a!.p.tier = '4'; p.set('scene', other); expect(useOf(w, 'made:a')).toMatchObject({ state: 0 }); expect(useOf(w, 'made:a')!.data.tier).toBe(4); p.set('scene', data({}, 'x')); expect(w.state.interactables.length).toBe(n);
  });
  it('Dinge der Karte lassen sich verschieben, umstellen und entfernen', () => {
    const k = keys('use', originOf(base)), i = base.interactables.findIndex((q) => q.kind === 'chest' && !q.data.sealed), j = base.interactables.findIndex((q) => q.kind === 'shrine' || q.kind === 'resource'), p = pack(); p.set('scene', data({}, 'x')); const w = play(p); const n = w.state.interactables.length; p.set('scene', data({ changed: { [`use:${k[i]}`]: { x: 30, 'data.tier': 4 } }, about: { [`use:${k[j]}`]: { off: true } } }));
    expect(useOf(w, `use:${k[i]}`)).toMatchObject({ x: 30, kind: 'chest' }); expect(useOf(w, `use:${k[i]}`)!.data.tier).toBe(4); expect(useOf(w, `use:${k[j]}`)).toBeUndefined(); expect(w.state.interactables.length).toBe(n - 1); p.set('scene', data({}, 'x')); expect(w.state.interactables.length).toBe(n); expect(useOf(w, `use:${k[i]}`)!.x).toBe(base.interactables[i]!.x);
  });
  it('Rätsel, Geheimwände und Tore der Karte finden sich nach jeder Änderung noch', () => { const p = pack(); p.set('scene', data({}, 'x')); const w = play(p), want = w.state.interactables.filter((q) => q.data.gate !== undefined).map((q) => q.data.gate); p.set('scene', data({ made: { g: make('gate', [at().x, 0, at().z], {}), a: thing({ what: 'chest' }, 1) } })); expect(w.state.gates.length).toBe(base.gates.length + 1); const has = w.state.interactables.filter((q) => q.data.gate !== undefined).map((q) => q.data.gate); expect(has).toEqual(want); for (const g of has) expect(w.state.gates.some((q) => q.id === g)).toBe(true); });
  it('ein Schalter öffnet Tor und Truhe und startet einen Auslöser', () => {
    const { w } = stand({ s: thing({ what: 'lever', then: 'made:t' }), c: thing({ what: 'chest', opens: 'lever', byLever: 'made:s' }, 0, 5), g: make('gate', [at().x + 6, 0, at().z], { opens: 'lever', byLever: 'made:s' }), t: make('trigger', [0, 0, 0], { text: 'Klack' }) }), gate = () => w.state.gates[base.gates.length]!, c = useOf(w, 'made:c')!, s = useOf(w, 'made:s')!; run(w, 0.1); expect(gate().closed).toBe(true); expect(c.prompt).toBe(''); near(w, c.x, c.z); use(w); expect(c.state).toBe(0); near(w, s.x, s.z); w.drain(); use(w, 0.6); expect(s.state).toBe(1); expect(gate().closed).toBe(false); expect(c.data.sealed).toBeUndefined(); expect(w.drain().filter((q) => q.type === 'toast' && q.text === 'Klack').length).toBe(1); near(w, c.x, c.z); use(w); expect(c.state).toBe(2);
  });
  it('ein Schlüssel verschwindet beim Aufheben und öffnet sein Tor; ein Schalter geht hin und her', () => {
    const { w } = stand({ k: thing({ what: 'key' }), g: make('gate', [at().x + 6, 0, at().z], { opens: 'key', byKey: 'made:k' }), s: thing({ what: 'lever', flip: 'both' }, 0, 6), h: make('gate', [at().x + 8, 0, at().z], { opens: 'lever', byLever: 'made:s' }) }), n = base.gates.length, k = useOf(w, 'made:k')!; near(w, k.x, k.z); use(w, 0.6); expect(useOf(w, 'made:k')).toBeUndefined(); expect(w.state.gates[n]!.closed).toBe(false); expect(w.state.gates[n + 1]!.closed).toBe(true); const s = useOf(w, 'made:s')!; near(w, s.x, s.z); use(w, 0.6); expect(w.state.gates[n + 1]!.closed).toBe(false); near(w, s.x, s.z); use(w, 0.6); expect(w.state.gates[n + 1]!.closed).toBe(true);
  });
  it('Tore warten auf geräumte Räume und besiegte Spawnpunkte, Geheimwände auf eine Hand', () => {
    const { w } = stand({ r: make('gate', [at().x + 6, 0, at().z], { opens: 'room', byRoom: 'r3' }), p: make('gate', [at().x + 8, 0, at().z], { opens: 'spawn', bySpawn: 'made:s' }), q: make('gate', [at().x, 0, at().z + 3], { opens: 'search', look: 'hidden' }), s: make('spawn', [at().x + 14, 0, at().z], { enemy: 'lost', count: 1 }) }), g = (r: string) => w.state.gates[stageOf(w.map).gates.get(r)!]!; run(w, 0.2); expect([g('made:r').closed, g('made:p').closed, g('made:q').closed]).toEqual([true, true, true]); w.state.run.cleared.push(w.map.rooms[3]!.id); for (const a of w.state.actors.filter((q) => q.kind === 'enemy' && q.mem.packSpawn)) w.damage(null, a, { amount: 1e9, flat: true, element: 'arcane', secondary: true }); run(w, 0.2); expect([g('made:r').closed, g('made:p').closed]).toEqual([false, false]); const i = useOf(w, 'made:q#1')!; near(w, i.x, i.z); use(w); expect(g('made:q').closed).toBe(false);
  });
});

describe('Räume', () => {
  const live = () => { const p = pack(); p.set('scene', data({}, 'x')); return { p, w: play(p) }; };
  /** Freie Stelle im Fels, weit genug von allen Räumen */
  const site = (r = 9) => { let best = { x: 0, z: 0, d: -1 }; for (let x = r + 8; x < base.w - r - 8; x += 3) for (let z = r + 8; z < base.h - r - 8; z += 3) { let open = 0; for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) open += base.solid[(z + j) * base.w + x + i] ? 0 : 1; const d = 1000 - open; if (d > best.d) best = { x, z, d }; } return best; };
  const reach = (m: LevelMap, x: number, z: number) => reached(flood(walkMask(m, 0.5), m.w, m.spawn.x, m.spawn.z), m.w, x, z, /* Kern eines Raums + 3 m, wie im Kartenbau */ 5.3);
  it('eine neue Kammer ist offen, erreichbar, eingerichtet und überall gleich', () => {
    const at = site(), e = data({ made: { r: make('room', [at.x, 0, at.z], { no: 1 }) } }), p = pack(); p.set('scene', e); const m = fresh(), n = fresh(); p.map(m, SPEC); p.map(n, SPEC); expect(print(m)).toBe(print(n)); expect(m.rooms.length).toBe(base.rooms.length + 1); const r = m.rooms.at(-1)!; expect(r).toMatchObject({ x: at.x, z: at.z, type: 'combat' }); expect(r.links.length).toBe(1); expect(m.rooms.find((q) => q.id === r.links[0])!.links).toContain(r.id);
    expect(m.solid[at.z * m.w + at.x]).toBe(0); expect(reach(m, at.x, at.z)).toBe(true); expect(m.props.filter((q) => Math.hypot(q.x - at.x, q.z - at.z) < 11).length).toBeGreaterThan(5); const { p: q, w } = live(); q.set('scene', e); expect(print(w.map)).toBe(print(m)); q.set('scene', data({}, 'x')); expect(print(w.map)).toBe(print(base));
  });
  describe('Werte eines Spawnpunkts', () => {
    const at = () => base.spawn, foes = (w: World) => w.state.actors.filter((a) => a.kind === 'enemy' && a.mem.packSpawn === 's' && !a.dead), point = (p: Record<string, unknown> = {}, x = 6) => data({ made: { s: make('spawn', [at().x + x, 0, at().z], { enemy: 'lost', count: 2, ...p } as never) } }), stats = (w: World) => foes(w).map((a) => [a.hp, a.stats.maxHp, a.stats.power, a.stats.moveSpeed, a.stats.armor]);
    it('gelten sofort ohne einen Schritt, für jede Welle und nach dem Neustart', () => {
      const p = pack(), w = play(p); p.set('scene', point({ waves: 2, pause: 0 })); expect(foes(w)).toHaveLength(2); const plain = stats(w); p.set('scene', point({ waves: 2, pause: 0, hp: 33, power: 7, speed: 2.5, armor: 4 })); expect(stats(w)).toEqual([[33, 33, 7, 2.5, 4], [33, 33, 7, 2.5, 4]]);
      foes(w)[0]!.hp = 11; p.set('scene', point({ waves: 2, pause: 0, hp: 66 })); expect(foes(w).map((a) => a.hp)).toEqual([22, 66]); expect(foes(w)[0]!.stats.power).toBe(plain[0]![2]); p.set('scene', point({ waves: 2, pause: 0 })); expect(foes(w)[1]!.stats.maxHp).toBe(plain[1]![1]);
      p.set('scene', point({ waves: 2, pause: 0, hp: 33 })); for (const a of foes(w)) w.removeActor(a.id); run(w, 0.2); expect(foes(w).map((a) => a.stats.maxHp)).toEqual([33, 33]); const again = play(p); run(again, 0.1); expect(foes(again).map((a) => a.stats.maxHp)).toEqual([33, 33]);
    });
    it('Verschieben nimmt die Gegner mit, eine andere Art tauscht sie, Entfernen räumt sie weg', () => { const p = pack(), w = play(p); p.set('scene', point()); const x = foes(w).map((a) => [a.id, a.x]); p.set('scene', point({}, 8)); foes(w).forEach((a, i) => { expect(a.id).toBe(x[i]![0]); expect(a.x).toBeCloseTo(x[i]![1]! + 2, 6); }); p.set('scene', point({ enemy: 'mist_witch', count: 1 }, 8)); expect(foes(w).map((a) => a.defId)).toEqual(['mist_witch']); p.set('scene', data({})); expect(foes(w)).toEqual([]); });
    it('ohne Angaben verläuft alles Schritt für Schritt gleich und lässt keine Spur', () => { const go = (e: SceneData) => { const p = pack(); p.set('scene', e); const w = play(p); run(w, 6); return w; }, bare = point(); for (const k of ['hp', 'power', 'speed', 'armor']) delete (Object.values(bare.scenes)[0]!.made.s!.p as Record<string, unknown>)[k]; const a = go(point()), b = go(bare); expect(foes(a).length).toBe(2); expect(foes(a).every((q) => !('packWorn' in q.mem))).toBe(true); expect(JSON.stringify(a.state.actors)).toBe(JSON.stringify(b.state.actors)); });
    it('fremde Dateien: Zahlen rücken in die Grenzen, anderes zählt nicht', () => { const m = shape.check(point({ hp: 1e300, power: -5, speed: 'schnell', armor: true })).scenes['woods#7']!.made.s!; expect(m.p).toMatchObject({ hp: 10_000_000, power: 0 }); expect(worthOf(m.p)).toEqual({ hp: 10_000_000, power: 0 }); expect(worthOf({ hp: NaN, power: Infinity, speed: 900 })).toEqual({ speed: 40 }); });
    it('ändert sich die Art, bleiben eigene Werte und die darunter folgen', () => { const p = pack(), w = play(p); p.set('scene', point({ hp: 33 })); const a = foes(w)[0]!, was = (a.mem.packWorn as { was: { hp: number } }).was.hp; under(a, () => { a.stats.maxHp *= 2; a.hp *= 2; a.stats.power *= 3; }); expect([a.hp, a.stats.maxHp]).toEqual([33, 33]); dress(a, {}); expect(a.stats.maxHp).toBe(was * 2); });
  });
  it('Spawnpunkte geben mehrere Elite-Eigenschaften, unbekannte fallen weg', () => { const at = base.spawn, p = pack(); p.set('scene', data({ made: { s: make('spawn', [at.x + 3, 0, at.z], { enemy: 'lost', count: 1, elite: 'swift,unsinn,armored' }) } })); const w = play(p); w.step(1 / 60); const known = ['swift', 'armored'].filter((e) => registry.EliteMods.find(e as never)); expect(w.state.actors.find((a) => a.kind === 'enemy')!.elite).toEqual(known); expect(known.length).toBeGreaterThan(0); });
  it('jede Raumart lässt sich bauen und betreten', () => { const at = site(); for (const [type] of ROOM_TYPES) { const p = pack(); p.set('scene', data({ made: { r: make('room', [at.x, 0, at.z], { type }) } })); const w = play(p), r = w.map.rooms.at(-1)!; expect(r.type).toBe(type); expect(reach(w.map, at.x, at.z), type).toBe(true); if (type === 'elite' || type === 'boss') expect(w.state.gates.some((g) => g.roomId === r.id), type).toBe(true); if (type === 'treasure') expect(w.state.interactables.some((i) => i.kind === 'chest' && i.roomId === r.id)).toBe(true); run(w, 0.1); } });
  it('die Karte wächst nach Osten und Süden mit', () => { const r = base.rooms.reduce((a, b) => (b.x > a.x ? b : a)), p = pack(), m = fresh(); p.set('scene', data({ made: { r: make('room', [base.w + 8, 0, r.z]) } })); p.map(m, SPEC); expect(m.w).toBeGreaterThan(base.w + 16); expect(m.solid.length).toBe(m.w * m.h); expect(reach(m, base.w + 8, r.z)).toBe(true); expect(m.solid[Math.floor(r.z) * m.w + Math.floor(r.x)]).toBe(0); });
  it('Räume der Karte werden größer und kleiner, die Wege bleiben', () => {
    const k = keys('room', originOf(base)), i = base.rooms.findIndex((r) => r.type === 'combat'), r = base.rooms[i]!, open = (m: LevelMap, R: number) => { let n = 0; for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) if (Math.hypot(x, z) < R && !m.solid[Math.floor(r.z + z) * m.w + Math.floor(r.x + x)]) n++; return n; }, R = Math.ceil(r.r + 5), p = pack(), small = fresh(), big = fresh();
    p.set('scene', data({ changed: { [`room:${k[i]}`]: { r: r.r - 4 } } })); p.map(small, SPEC); p.set('scene', data({ changed: { [`room:${k[i]}`]: { r: r.r + 4 } } })); p.map(big, SPEC); expect(open(small, R)).toBeLessThan(open(base, R)); expect(open(big, R)).toBeGreaterThan(open(base, R)); for (const q of base.rooms) if (reach(base, q.x, q.z)) expect(reach(small, q.x, q.z), q.name).toBe(true);
  });
  it('eigene Begegnung: Arena schließt die Tore, zählt Wellen und belohnt', () => {
    const at = site(), p = pack(); p.set('scene', data({ made: { r: make('room', [at.x, 0, at.z], { foes: 'arena', enemy: 'lost', count: 2, waves: 2, reward: '3' }) } })); const w = play(p), r = w.map.rooms.at(-1)!, gate = w.state.gates.filter((g) => g.roomId === r.id); expect(gate.length).toBeGreaterThan(0); expect(gate.every((g) => !g.closed)).toBe(true); for (const a of w.heroes) { a.x = a.px = at.x; a.z = a.pz = at.z; } run(w, 0.5); expect(gate.every((g) => g.closed)).toBe(true);
    const foes = () => w.state.actors.filter((a) => a.kind === 'enemy' && !a.dead); for (let i = 0; i < 2; i++) { expect(foes().length).toBe(2); for (const a of foes()) w.damage(null, a, { amount: 1e9, flat: true, element: 'arcane', secondary: true }); run(w, 0.4); } expect(w.state.run.cleared).toContain(r.id); expect(gate.every((g) => !g.closed)).toBe(true); expect(w.state.interactables.some((i) => i.kind === 'chest' && i.data.tier === 3 && i.roomId === r.id)).toBe(true);
  });
  it('der gewählte Baustein bringt sein Wahrzeichen mit', () => { const at = site(), p = pack(), m = fresh(); p.set('scene', data({ made: { r: make('room', [at.x, 0, at.z], { module: 'Der Steinkreis' }) } })); p.map(m, SPEC); expect(m.props.some((q) => q.kind === 'monolith' && Math.hypot(q.x - at.x, q.z - at.z) < 4)).toBe(true); expect(reach(m, at.x, at.z)).toBe(true); });
  it('keine Gegner heißt keine Gegner', () => { const k = keys('room', originOf(base)), i = base.rooms.findIndex((r) => r.type === 'combat'), r = base.rooms[i]!, p = pack(); p.set('scene', data({ changed: { [`room:${k[i]}`]: { foes: 'none' } } })); const w = play(p); for (const a of w.heroes) { a.x = a.px = r.x; a.z = a.pz = r.z; } run(w, 1); expect(w.state.actors.filter((a) => a.kind === 'enemy' && Math.hypot(a.x - r.x, a.z - r.z) < r.r).length).toBe(0); });
  it('ein eigener Pfad führt den Durchgang', () => { const at = site(), p = pack(), m = fresh(), q = { x: at.x, z: at.z + 14 }; p.set('scene', data({ made: { r: make('room', [at.x, 0, at.z], { way: 'made:p' }), p: make('path', [0, 0, 0]), a: make('waypoint', [q.x, 0, q.z]) }, about: { 'made:a': { parent: 'made:p' } } })); p.map(m, SPEC); expect(m.solid[Math.floor(q.z) * m.w + q.x]).toBe(0); });
});

describe('Eigene Karte', () => {
  const key = `woods#${OWN_SEED + 1}`, spec = { ...SPEC, seed: OWN_SEED + 1 }, blank = blankOf({ title: 'Prüfstand', w: 60, h: 50, ground: 2, fill: 2 });
  it('ersetzt die gewürfelte Karte ganz und nimmt Räume und Dinge auf', () => {
    const p = pack(); p.set('scene', data({ blank, made: { c: make('thing', [30, 0, 20]), r: make('room', [80, 0, 25]) } }, key)); const m = fresh(); p.map(m, spec); expect(m.w).toBeGreaterThan(90); expect(m.rooms.length).toBe(2); expect(m.gates.length).toBe(0); expect(m.interactables.some((i) => i.kind === 'chest')).toBe(true); expect(reach(m)).toBe(true); const w = new World(spec, m); w.addPlayer(setupFor()); p.enter(w); run(w, 2); expect(w.state.run.phase).toBe('active');
  });
  const reach = (m: LevelMap) => reached(flood(walkMask(m, 0.5), m.w, m.spawn.x, m.spawn.z), m.w, 80, 25, 5.3);
  it('Größe ändern wirkt live, fremde Angaben werden begrenzt', () => { const p = pack(), m = fresh(); p.set('scene', data({ blank }, key)); p.map(m, spec); const w = new World(spec, m); w.addPlayer(setupFor()); p.enter(w); expect([w.map.w, w.map.h]).toEqual([60, 50]); p.set('scene', data({ blank: { ...blank, w: 90, ground: 11 } }, key)); expect([w.map.w, w.map.h]).toEqual([90, 50]); expect(w.map.ground[25 * 90 + 40]).toBe(11); expect(blankOf({ w: 9999, h: 1, fill: 99 })).toMatchObject({ w: 240, h: 24, fill: 7 }); expect(() => shape.check({ scenes: { a: { blank: 3 } } })).toThrow(/unlesbar/); expect(blanksOf(data({ blank }, key))).toEqual([{ key, region: 'woods', seed: OWN_SEED + 1, blank }]); });
});
