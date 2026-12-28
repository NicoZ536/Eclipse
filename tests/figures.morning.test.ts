/** Figuren im Land im Morgen: Grenzen, alle Clips, Tuch und Laden, Trefferbild, Phasen der Bosse, Wendel und sein Schaf. */
import './packs.all';
import './modelle.dateien';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import '../src/sim/content';
import type { Actor } from '../src/contracts/sim';
import type { AnimClip } from '../src/contracts/ids';
import { Enemies } from '../src/sim/registry';
import { createFigure, createNpcFigure, figureModel, isGuest } from '../src/render/figures';
import { IDLE_ACTOR, type RiggedFigure } from '../src/render/figures/figure';
import { B } from '../src/render/figures/core/rig';
import { gaitOf } from '../src/render/figures/anim/gaits';
import { stirsFor } from '../src/render/figures/anim/stir';
import { MODELS } from '../src/render/figures/models';
import { BOSSES_MORNING } from '../src/render/figures/models/bosses_morning';
import { ENEMIES_MORNING } from '../src/render/figures/models/enemies_morning';
import { qualityFor } from '../src/render/quality';
import { testModels } from './figures.helper';

const FOES = Object.keys(ENEMIES_MORNING), BOSSES = Object.keys(BOSSES_MORNING), WENDEL = 'npc_guest_shepherd', MOST: Record<string, number> = { /* alle übrigen: 7000, die Vorgabe für Gegner mit Modelldatei */ cloth_weaver: 22000, house_steward: 22000 };
const tris = (id: string) => (figureModel(id, null, 1).geometry.userData.body as number) / 3;
type Fig = RiggedFigure & { S: { p: THREE.Vector3[]; s: Float32Array } };
const actor = (id: string, o: object = {}) => ({ ...IDLE_ACTOR, kind: 'enemy', team: 'foes', defId: id, stats: { maxHp: 100 }, hp: 100, statuses: [], elite: [], shield: 0, anim: { clip: 'idle', t: 0, dur: 0, seq: 1 }, ...o }) as unknown as Actor;
const make = (id: string, o: object = {}) => { const a = actor(id, o); return { a, f: createFigure(a, qualityFor('high')) as Fig }; }, run = (f: Fig, a: Actor, sec: number) => { for (let t = 0; t < sec; t += 1 / 60) { a.anim.t += 1 / 60; if (a.action) a.action.t += 1 / 60; f.update(a, 1 / 60, null); } };
const boss = (id: string, phase: number) => ({ boss: { id, phase, phases: 3, transition: 0 } });
/** Aktion bis zur Zeit t nach ihrem Beginn */
function play(id: string, clip: AnimClip, [windup, active, recover]: [number, number, number], t: number, o: object = {}) { const q = make(id, o); run(q.f, q.a, 0.7); q.a.anim = { clip, t: 0, dur: windup + active + recover, seq: 2 }; q.a.action = { id: 't', phase: 'windup', t: 0, windup, active, recover, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 } as unknown as Actor['action']; run(q.f, q.a, t); return q.f; }
const at = (f: Fig, bone: string) => f.bone(bone, new THREE.Vector3())!, size = (f: Fig, bone: string) => f.S.s[f.model.rig.id(bone)]!;

testModels([...FOES, ...BOSSES, WENDEL]);

describe('Land im Morgen', () => {
  it('zu jedem Gegner und Boss des Gebiets gehört eine eigene Figur', () => { expect([...FOES].sort()).toEqual(['bell_footman', 'candle_snuffer', 'night_moth', 'scarecrow', 'shutter_guard', 'veil_walker']); expect([...BOSSES].sort()).toEqual(['cloth_weaver', 'house_steward']); for (const id of [...FOES, ...BOSSES]) { expect(Enemies.find(id as never), id).toBeTruthy(); expect(figureModel(id, null, 1).key).toBe(id); } });
  it('hält die Grenzen für Dreiecke, Ketten und Knochen ein', () => { for (const id of [...FOES, ...BOSSES]) { const m = figureModel(id, null, 1); expect(tris(id), id).toBeLessThanOrEqual(MOST[id] ?? 7000); expect(m.rig.names.length, id).toBeLessThan(128); if (!BOSSES.includes(id)) expect(m.rig.chains.length, id).toBeLessThanOrEqual(8); } });
  it('jede Figur geht, steht und regt sich auf eigene Art', () => { for (const id of [...FOES, ...BOSSES]) { const m = figureModel(id, null, 1); if (id !== 'night_moth') { expect(Object.keys(gaitOf(id)).length, id).toBeGreaterThan(3); expect(stirsFor(m).alert.length, id).toBeGreaterThanOrEqual(2); } expect(Object.keys(m.clips ?? {}).length, id).toBeGreaterThanOrEqual(3); } });
  it('Bosse bringen jeden Angriffsclip selbst mit, und die Ausholstellungen unterscheiden sich', () => {
    const clips: AnimClip[] = ['attack1', 'sweep', 'thrust', 'slam', 'throw', 'cast', 'castUp', 'castGround', 'channel', 'summon', 'roar', 'dash', 'stagger', 'spawn', 'death']; for (const id of BOSSES) for (const c of clips) expect(figureModel(id, null, 1).clips![c], `${id}/${c}`).toBeTruthy();
    const tell: AnimClip[] = ['sweep', 'thrust', 'slam', 'throw', 'castGround', 'summon']; for (const id of BOSSES) { const seen = tell.map((c) => { const f = play(id, c, [0.9, 0.2, 0.7], 0.72, boss(id, 1)); return [...['handR', 'handL', 'head'], ...(id === 'cloth_weaver' ? ['x_obL', 'x_obR', 'x_ubR'] : ['x_flamme0'])].map((b) => at(f, b)); }); for (let i = 0; i < seen.length; i++) for (let j = 0; j < i; j++) expect(Math.max(...seen[i]!.map((p, k) => p.distanceTo(seen[j]![k]!))), `${id}: ${tell[i]} gegen ${tell[j]}`).toBeGreaterThan(0.3); }
  });
  it('trifft im Bild der Auslösung nach vorn', () => {
    for (const [id, clip, w, z] of [['veil_walker', 'attack1', 0.6, 0.7], ['shutter_guard', 'attack1', 0.6, 1.1], ['candle_snuffer', 'thrust', 0.8, 1.9], ['scarecrow', 'slam', 0.9, 0.9], ['night_moth', 'attack1', 0.5, 0.5], ['house_steward', 'thrust', 0.8, 1.8], ['house_steward', 'slam', 1, 1.2], ['cloth_weaver', 'thrust', 0.8, 0.9]] as const) { const p = play(id, clip, [w, 0.15, 0.6], w, BOSSES.includes(id) ? boss(id, 1) : {}).socket('weaponTip', new THREE.Vector3()); expect(p.z, `${id}/${clip}`).toBeGreaterThan(z); if (clip === 'slam') expect(p.y, `${id}/${clip} ist unten`).toBeLessThan(0.75); }
    const f = play('shutter_guard', 'slam', [0.9, 0.15, 0.6], 0.9); expect(at(f, 'wpnL').z).toBeGreaterThan(0.6);
  });
});

describe('Tuch, Laden und Falter', () => {
  it('das Leintuch hängt, solange der Schild hält, und fällt danach; darunter bleibt der Mensch stehen', () => {
    const { a, f } = make('veil_walker', { shield: 30 }); run(f, a, 0.5); for (const b of ['x_tuchk', 'x_tuch', 'x_bahno0', 'x_bahnu3']) expect(size(f, b), b).toBeGreaterThan(0.95); expect(figureModel('veil_walker', null, 1).cover).toBe(true);
    a.shield = 0; run(f, a, 0.25); expect(size(f, 'x_tuch')).toBeGreaterThan(0.3); expect(at(f, 'x_tuch').distanceTo(at(f, 'chest'))).toBeGreaterThan(0.3); run(f, a, 0.8); for (const b of ['x_tuchk', 'x_tuch', 'x_bahno0', 'x_bahnu3']) expect(size(f, b), b).toBeLessThan(0.01); expect(size(f, 'head')).toBe(1); a.shield = 20; run(f, a, 0.5); expect(size(f, 'x_tuch')).toBeGreaterThan(0.95);
  });
  it('ohne Schild von Anfang an trägt er kein Tuch', () => { const { a, f } = make('veil_walker'); run(f, a, 0.1); expect(size(f, 'x_tuch')).toBeLessThan(0.01); });
  it('im Tageslicht sinkt der Fensterladen, im Dunkeln steht er wieder vor ihm', () => {
    const { a, f } = make('shutter_guard'); run(f, a, 1); const up = at(f, 'wpnL'); a.statuses = [{ id: 'sunstruck', t: 4, dur: 4, stacks: 1, srcId: 0, value: 0 }] as unknown as Actor['statuses']; run(f, a, 1.5); const low = at(f, 'wpnL'); expect(low.z).toBeLessThan(up.z - 0.15); expect(low.x).toBeGreaterThan(up.x + 0.15); a.statuses = []; run(f, a, 1.5); expect(at(f, 'wpnL').distanceTo(up)).toBeLessThan(0.12);
  });
  it('der Falter fliegt auf Hüfthöhe und schlägt mit den Flügeln, tot liegt er am Boden', () => {
    const { a, f } = make('night_moth'); let lo = 9, hi = -9, y = 9; for (let i = 0; i < 90; i++) { run(f, a, 1 / 61); const d = at(f, 'x_spitzL').y - at(f, 'x_vornL').y; lo = Math.min(lo, d); hi = Math.max(hi, d); y = Math.min(y, at(f, 'hips').y); } expect(hi - lo).toBeGreaterThan(0.15); expect(y).toBeGreaterThan(0.6);
    a.dead = true; a.hp = 0; a.anim = { clip: 'death', t: 0, dur: 1.2, seq: 5 }; run(f, a, 1.2); expect(at(f, 'chest').y).toBeLessThan(0.45);
  });
  it('die Klingeln läuten beim Läuten, das Brett bleibt in den Händen', () => { const swing = (f: Fig, a: Actor) => { let m = 0; for (let i = 0; i < 40; i++) { run(f, a, 1 / 61); const q = (f as unknown as { S: { q: THREE.Quaternion[] } }).S.q, r = f.model.rig; m = Math.max(m, q[r.id('x_glocke2')]!.angleTo(q[r.id('x_brett')]!)); } return m; }, still = make('bell_footman'); run(still.f, still.a, 1); const quiet = swing(still.f, still.a), q = make('bell_footman'); q.a.anim = { clip: 'channel', t: 0, dur: 2.4, seq: 2 }; q.a.action = { id: 't', phase: 'windup', t: 0, windup: 0.4, active: 1.6, recover: 0.4, aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 } as unknown as Actor['action']; run(q.f, q.a, 0.8); expect(swing(q.f, q.a)).toBeGreaterThan(quiet + 0.2); const b = at(q.f, 'x_brett'), l = at(q.f, 'wpnL'), r = at(q.f, 'wpnR'); expect(b.distanceTo(l.add(r).multiplyScalar(0.5))).toBeLessThan(0.12); });
  it('die Vogelscheuche hängt still am Kreuz, bis sie jemanden sieht', () => {
    const { a, f } = make('scarecrow'), s = { state: { actors: [a], time: 0, tick: 0, mood: { danger: 0 } }, localId: 9 } as never, wait = (sec: number) => { for (let t = 0; t < sec; t += 1 / 60) f.update(a, 1 / 60, s); }, span = () => at(f, 'handL').x - at(f, 'handR').x; wait(1.5); const cross = span(), b = f.model.rig.body; expect(cross).toBeGreaterThan(0.8 * 2 * (b.armU + b.armL + b.shW)); /* die Arme liegen auf dem Querbalken: gemessen an ihrer eigenen Länge; beim alten Bauplan waren das die 1,5 m */ a.intent = { ...a.intent, targetId: 4, aimX: 0, aimZ: 5 } as never; wait(1.5); expect(span()).toBeLessThan(cross - 0.25);
  });
});

describe('Mechthild und Albrecht', () => {
  it('Mechthild verliert in der zweiten Phase das Kopftuch, goldene Fäden schießen durch das Tuch, die Webarme stehen höher', () => {
    const one = make('cloth_weaver', boss('cloth_weaver', 1)), two = make('cloth_weaver', boss('cloth_weaver', 2)); run(one.f, one.a, 2); run(two.f, two.a, 2); for (const [b, w] of [['x_kopftuch', [1, 0]], ['x_haar0', [0, 1]], ['x_oagL', [0, 1]], ['x_ubgR', [0, 1]]] as const) { expect(size(one.f, b) > 0.5, `${b} Phase 1`).toBe(!!w[0]); expect(size(two.f, b) > 0.5, `${b} Phase 2`).toBe(!!w[1]); } 
    // Beide atmen versetzt: über mehrere Züge gemittelt vergleichen, nicht in einem zufälligen Augenblick
    const mean = (q: typeof one) => { let sum = 0; for (let i = 0; i < 40; i++) { run(q.f, q.a, 0.15); sum += at(q.f, 'x_obL').y; } return sum / 40; }; expect(mean(two)).toBeGreaterThan(mean(one) + 0.05);
  });
  it('das Schiffchen fliegt beim Wurf aus der Hand und kehrt zurück', () => { const T: [number, number, number] = [0.8, 0.3, 0.9]; expect(size(play('cloth_weaver', 'throw', T, 0.7, boss('cloth_weaver', 1)), 'x_schiff')).toBeGreaterThan(0.9); expect(size(play('cloth_weaver', 'throw', T, 1.05, boss('cloth_weaver', 1)), 'x_schiff')).toBeLessThan(0.01); expect(size(play('cloth_weaver', 'throw', T, 1.9, boss('cloth_weaver', 1)), 'x_schiff')).toBeGreaterThan(0.9); });
  it('Albrecht wandelt sich sichtbar in drei Phasen', () => {
    const three = [1, 2, 3].map((p) => { const q = make('house_steward', boss('house_steward', p)); run(q.f, q.a, 2.5); return q; }), [p1, p2, p3] = three.map((q) => q.f) as [Fig, Fig, Fig], seen = (b: string) => [p1, p2, p3].map((f) => size(f, b) > 0.5);
    expect(seen('x_serviette')).toEqual([true, false, false]); expect(seen('x_fliege')).toEqual([true, false, false]); expect(seen('x_haar3')).toEqual([false, true, true]); expect(seen('x_raff')).toEqual([false, true, false]); expect(seen('x_herz')).toEqual([false, false, true]); expect(seen('x_flamme1')).toEqual([true, true, false]); expect(seen('x_flamme0')).toEqual([true, true, true]);
    const eye = (f: Fig) => at(f, 'handL').distanceTo(at(f, 'x_glanz')); expect(eye(p3)).toBeLessThan(0.38);
    // Alle atmen versetzt: über mehrere Züge gemittelt vergleichen, nicht in einem zufälligen Augenblick
    const mean = (q: (typeof three)[number]) => { let sum = 0; for (let i = 0; i < 40; i++) { run(q.f, q.a, 0.15); sum += at(q.f, 'handL').y; } return sum / 40; }; expect(mean(three[2]!)).toBeGreaterThan(mean(three[0]!) + 0.3);
  });
  it('seine Flammen stehen aufrecht, auch wenn der Leuchter waagerecht schlägt', () => { const f = play('house_steward', 'sweep', [0.9, 0.2, 0.7], 0.92, boss('house_steward', 1)), i = f.model.rig.id('x_flamme2'), up = new THREE.Vector3(0, 1, 0).applyQuaternion((f as unknown as { S: { q: THREE.Quaternion[] } }).S.q[i]!); expect(up.y).toBeGreaterThan(0.85); });
  it('beide setzen sich am Ende hin', () => { for (const id of BOSSES) { const { a, f } = make(id, boss(id, id === 'house_steward' ? 3 : 2)); run(f, a, 1); const h = at(f, 'head').y; a.dead = true; a.hp = 0; a.anim = { clip: 'death', t: 0, dur: 1.5, seq: 7 }; run(f, a, 3.6); expect(at(f, 'head').y, id).toBeLessThan(h * 0.78); expect(at(f, 'hips').y, id).toBeGreaterThan(0.02); expect(at(f, 'head').y).toBeGreaterThan(at(f, 'hips').y + 0.3); } });
});

describe('Wendel', () => {
  it('kommt wie die Geretteten nach und nach dazu und hat drei eigene Gesten', () => { expect(WENDEL in MODELS).toBe(true); expect(isGuest('guest_shepherd')).toBe(true); expect(figureModel(WENDEL, null, 1).rest!.length).toBe(3); const most = Math.max(...['npc_brannoc', 'npc_ysolde', 'npc_maera', 'npc_corvin', 'npc_talla', 'npc_veyra'].map(tris)); expect(tris(WENDEL)).toBeLessThan((most * 4) / 3); expect(figureModel(WENDEL, null, 1).rig.names.length).toBeLessThan(128); });
  it('sein Schaf steht auf eigenen Beinen neben ihm, grast und hebt den Kopf', () => {
    const f = createNpcFigure('guest_shepherd', qualityFor('high')); f.tick(1 / 60); const g = ((f as unknown as { f?: Fig }).f ?? f) as Fig, r = g.model.rig, p = (n: string) => g.S.p[r.id(n)]!; let lo = 9, hi = -9; const feet = [0, 1, 2, 3].map((i) => p('s_bein' + i).clone());
    for (let i = 0; i < 2400; i++) { f.tick(1 / 60); lo = Math.min(lo, p('s_kopf').y); hi = Math.max(hi, p('s_kopf').y); feet.forEach((q, k) => expect(q.distanceTo(p('s_bein' + k))).toBeLessThan(0.001)); } expect(hi - lo).toBeGreaterThan(0.15); expect(p('s_leib').distanceTo(g.S.p[B.hips]!)).toBeGreaterThan(0.5); f.dispose();
  });
});
