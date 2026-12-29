/** Halvar und Edda: jede Fähigkeit zeichnet beim Ausholen und beim Auslösen, Abbruch streicht die Folgen, der Sturm hört auf, wenn er soll. */
import './packs.all';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import '../src/sim/content';
import { Abilities, Enemies } from '../src/sim/registry';
import type { Actor, SimEvent } from '../src/contracts/sim';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { ICED } from '../src/render/figures/status';
import { Forms } from '../src/render/fx/forms';
import { BOSSES_C, CAST_C, createBossesC } from '../src/render/fx/recipes/bossesC';
import { Stage } from '../src/render/fx/recipes/util';
import { isSafe } from '../src/render/fx/telegraphs';
import { zoneLook } from '../src/render/fx/zonesLooks';
import { SolidBatch } from '../src/render/fx/zonesGl';
import { createFx } from '../src/render/fx';
import { createWorldUniforms } from '../src/render/core/world';
import { qualityFor } from '../src/render/quality';
import { addCold } from '../src/sim/world/cold';
import { arenaWorld, drive, hero } from './ai.bot';

const abilities = [...BOSSES_C].flatMap((b) => Enemies.get(b as never).abilities.map((id) => [b, id] as const));
const actor = (boss: string, id = '', phase = 3) => { const d = id ? Abilities.get(id) : null; return { ...IDLE_ACTOR, id: 1, kind: 'enemy', defId: boss, team: 'foes', scale: 2, stats: { maxHp: 100 }, hp: 100, statuses: [], boss: { id: boss, phase, phases: 3, transition: 0 }, action: d ? { id, phase: 'windup', t: 0, windup: d.windup, active: d.active, recover: d.recover, aim: 0, aimX: 0, aimZ: 5, targetId: 0, hit: 0 } : null } as unknown as Actor; };
/** Werkzeugkasten, der nur mitzählt; eine Figur gibt es absichtlich nicht */
function rig(actors: Actor[]) {
  let n = 0; const forms = new Forms(() => 0), any = (): unknown => new Proxy(() => {}, { get: (_t, p) => (p === Symbol.toPrimitive ? () => 0 : p === 'figure' || p === 'heightAt' ? () => (p === 'figure' ? null : 0) : p === 'uFocus' ? { value: { x: 0, z: 0 } } : any()), apply: () => { n++; return 0; } });
  const kit = new Proxy({}, { get: (_t, p) => (p === 'forms' ? forms : any()) }), st = new Stage(kit as never), shapes = { add: () => { n++; } }, fx = createBossesC(st, shapes as never), s = { localId: 9, state: { actors, zones: [], interactables: [{ kind: 'firebowl', state: 1, x: 3, z: 3 }], run: { bossId: 1 } } } as never;
  return { fx, st, forms, send: (e: object) => fx.handle(e as SimEvent, s), step: (sec: number, dt = 1 / 30) => { for (let t = 0; t < sec; t += dt) { for (const a of actors) if (a.action) a.action.t += dt; st.s = s; st.update(dt); fx.update(dt, s); } }, count: () => n + forms.count, zero: () => { n = 0; forms.clear(); } };
}
describe('Bosse der Frostkrone: Effekte', () => {
  it('jede Fähigkeit hat Ausholen und Auslösen, beides zeichnet auch ohne fertige Figur', () => {
    expect(abilities.length).toBe(15); expect(abilities.filter(([, id]) => !CAST_C[id])).toEqual([]);
    for (const [boss, id] of abilities) for (const phase of ['windup', 'active'] as const) { const a = actor(boss, id, 1), r = rig([a]), act = a.action!; if (phase === 'active') { act.t = act.windup; act.phase = 'active'; } expect(r.send({ type: 'cast', actorId: 1, ability: id, phase }), id).toBe(true); r.step(phase === 'windup' ? Math.min(3, act.windup) : 0.6); expect(r.count(), `${id} ${phase}`).toBeGreaterThanOrEqual(3); expect(r.forms.count).toBeLessThanOrEqual(r.forms.cap); }
  });
  it('Abbruch beim Ausholen: keine Folge der abgebrochenen Aktion zeichnet weiter', () => {
    for (const [boss, id] of abilities) for (const how of ['weg', 'neu', 'phase'] as const) { const a = actor(boss, id, 1), actors = [a], r = rig(actors), idle = rig([actor(boss, '', 1)]), w = a.action!.windup; r.send({ type: 'cast', actorId: 1, ability: id, phase: 'windup' }); r.step(w * 0.4, 1 / 60);
      if (how === 'weg') actors.length = 0; else if (how === 'neu') a.action!.t = 0; else a.action = { ...a.action!, id: how, t: 0, windup: 0, recover: 3, phase: 'recover' }; r.st.update(1 / 60); r.zero(); for (let i = 0; i < 120; i++) { if (a.action) a.action.t += 1 / 60; r.st.update(1 / 60); } expect(r.count(), `${id} ${how}`).toBe(0); void idle; }
  });
  it('Auftritt, Phasen, Taumeln und Tod sind eigene Szenen, fremde Bosse bleiben unberührt', () => {
    for (const boss of BOSSES_C) for (const e of [{ type: 'bossIntro', actorId: 1 }, { type: 'bossPhase', actorId: 1, phase: 2 }, { type: 'bossPhase', actorId: 1, phase: 3 }, { type: 'stagger', actorId: 1 }]) { const a = actor(boss), r = rig([a]); if (e.type === 'stagger') a.action = { id: 'stagger', phase: 'recover', t: 0, windup: 0, active: 0, recover: 3 } as Actor['action']; r.send(e); r.step(2.2); expect(r.count(), `${boss} ${e.type}`).toBeGreaterThan(12); }
    /* Zwischenbosse fallen im Spiel ohne `bossDown` */ for (const boss of ['snow_warden']) { const r = rig([]); r.send({ type: 'death', actorId: 1, defId: boss, boss: true, x: 0, z: 0 }); r.step(3); expect(r.count(), boss).toBeGreaterThan(12); }
    for (const boss of BOSSES_C) { const r = rig([]); r.send({ type: 'death', actorId: 1, defId: boss, boss: true, x: 0, z: 0 }); expect(r.send({ type: 'bossDown' })).toBe(true); r.step(3); expect(r.count(), boss).toBeGreaterThan(12); }
    const r = rig([actor('hollow_stag')]); for (const e of [{ type: 'bossIntro', actorId: 1 }, { type: 'bossDown' }, { type: 'fx', fx: 'frost_nova', x: 0, z: 0, r: 5 }, { type: 'fx', fx: 'wall_crash', x: 0, z: 0, r: 2 }]) expect(r.send(e)).toBe(false);
  });
  it('der Schneesturm hält neun Sekunden und endet mit Lied, Phase und Tod sofort', () => {
    const blow = (after?: object) => { const a = actor('frost_nurse', '', 2), r = rig([a]); r.send({ type: 'fx', fx: 'blizzard', x: 0, z: 0, r: 17, dir: 1 }); r.step(2); expect(r.fx.storm.until - r.st.time).toBeCloseTo(7, 0); expect(r.forms.count).toBeGreaterThan(8); expect(r.forms.count).toBeLessThanOrEqual(r.forms.cap / 2); if (after) { r.send(after); return r.fx.storm.until > r.st.time; } r.step(7.3); return r.fx.storm.until > r.st.time; };
    expect(blow()).toBe(false); expect(blow({ type: 'bossPhase', actorId: 1, phase: 3 })).toBe(false); expect(blow({ type: 'death', actorId: 1, defId: 'frost_nurse', boss: true, x: 0, z: 0 })).toBe(false); expect(blow({ type: 'cast', actorId: 1, ability: 'ed_lullaby', phase: 'windup' })).toBe(false);
  });
});
describe('Flächen und Panzer der Frostkrone', () => {
  const look = (l: string, team = 'foes') => zoneLook({ look: l, element: 'ice', team, tags: [] } as never);
  it('jede Fläche hat einen eigenen Körper; Hügel, Haufen und Laterne tragen keinen Gefahrensaum', () => {
    const all = ['icicle', 'ice_spikes', 'frost_thread', 'ice_crack', 'roof_slide', 'snow_load', 'snow_heap', 'snow_mound', 'sledge_run', 'lantern_ring', 'linn_lantern'], bodies = all.map((l) => look(l).frost); expect(bodies.every(Boolean)).toBe(true); expect(new Set(bodies).size).toBe(all.length);
    expect(all.filter((l) => look(l).calm)).toEqual(['snow_heap', 'snow_mound', 'linn_lantern']); expect(isSafe({ look: 'snow_mound', team: 'foes', tags: ['mark', 'mound'] } as never)).toBe(false);
  });
  it('alle Gegner des Gebiets tragen Eis statt Schutzblase', () => { for (const id of ICED) expect(Enemies.find(id as never), id).toBeTruthy(); expect(ICED.size).toBe(7); });
});

describe('Echter Kampf mit allen Effektmodulen', () => {
  /** Simulation und Effekte laufen zusammen; jede Lage muss eine Zahl sein, kein Körper geht verloren */
  const play = (ids: string[], sec: number, phase = 1) => {
    const w = arenaWorld({ region: 'frostcrown', seed: 5, r: 17 }), h = hero(w, 'guardian', 19), looks = new Set<string>(), fxs = new Set<string>(), tex = { texture: new THREE.Texture() }, noop = () => {}; h.stats.maxHp = h.hp = 1e7; let first: Actor | null = null;
    for (const [i, id] of ids.entries()) { const b = w.spawnEnemy(id as never, 36 + i * 1.5, 31, { level: 19, roomId: 0 }); b.mem.alert = true; b.stats.maxHp *= 40; b.hp = b.stats.maxHp * (phase > 2 ? 0.3 : phase > 1 ? 0.45 : 1); first ??= b; } if (BOSSES_C.has(ids[0]!)) w.state.run.bossId = first!.id;
    const fx = createFx({ scene: new THREE.Scene(), u: createWorldUniforms(), q: qualityFor('medium'), tex: { sprites: tex, detail: tex }, heightAt: () => 0, figure: () => undefined, shake: noop, kick: noop, flash: noop, shock: noop, hitstop: noop, lights: { hold: noop, flash: noop, skip: 0 } } as never), s = { state: w.state, map: w.map, localId: h.id, alpha: 1 } as never, cam = new THREE.PerspectiveCamera(), P = SolidBatch.prototype, { put, end } = P; let bad = 0, lost = 0;
    P.put = function (...a) { for (let i = 0; i < 8; i++) if (typeof a[i] === 'number' && !Number.isFinite(a[i] as number)) bad++; put.apply(this, a); }; P.end = function () { lost += this.dropped; end.call(this); };
    try { for (let t = 0; t < sec; t += 1 / 60) { drive(w, h, { orders: true }); if (phase > 1 && t > 6 && t < 8) addCold(w, h, 1); w.step(); for (const e of w.drain()) { if (e.type === 'fx') fxs.add(e.fx); fx.handle(e, s); } for (const z of w.state.zones) looks.add(z.look); for (const q of w.state.projectiles) looks.add(q.look); if (w.state.tick % 2) fx.update(1 / 30, s, cam); } } finally { P.put = put; P.end = end; fx.dispose(); } expect(bad).toBe(0); expect(lost).toBe(0); return { looks, fxs };
  };
  it('Halvar in beiden Phasen', () => { const r = play(['snow_warden'], 40, 2); for (const l of ['snow_heap', 'ice_crack']) expect([...r.looks]).toContain(l); });
  it('Edda in Phase 1 und 3', () => { const a = play(['frost_nurse'], 20), b = play(['frost_nurse'], 60, 3); expect([...a.looks]).toContain('icicle'); for (const f of ['blizzard', 'ice_slam']) expect([...b.fxs]).toContain(f); });
  it('alle sieben Gegner zugleich', () => { const r = play([...ICED], 25); expect(r.looks.size).toBeGreaterThan(3); expect([...r.fxs]).toContain('ice_shell'); });
});
