/** Die neunzehn Etappenbosse und die übrigen neuen Gegner: Jeder Angriff zeichnet beim Ausholen und beim Auslösen, Abbruch streicht die Folgen, der Aufwand bleibt begrenzt. */
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import '../src/sim/content';
import type { Actor, SimEvent } from '../src/contracts/sim';
import { newCharacter, newProfile } from '../src/meta/profile';
import { buildSetup } from '../src/meta/setup';
import { createWorldUniforms } from '../src/render/core/world';
import { createFx } from '../src/render/fx';
import { Forms } from '../src/render/fx/forms';
import { SolidBatch } from '../src/render/fx/zonesGl';
import { qualityFor } from '../src/render/quality';
import { tryCast } from '../src/sim/combat/actions';
import { World } from '../src/sim/World';
import { bareLevel } from '../src/sim/world/generator';
import { spec } from './helpers';
import { BOSSES_F, CAST_F, createBossesF } from '../src/render/fx/recipes/bossesF';
import { BOSSES_D, CAST_D } from '../src/render/fx/recipes/bossesD';
import { OWN_SLAM } from '../src/render/fx/recipes/etappenA';
import { FOE_MATTER, foeCast } from '../src/render/fx/recipes/etappenFoes';
import { hasGesture } from '../src/render/fx/recipes/morningFoes';
import { Stage } from '../src/render/fx/recipes/util';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { Abilities, Enemies } from '../src/sim/registry';

const own = (b: string) => Enemies.get(b as never).abilities, all = [...BOSSES_F].flatMap((b) => own(b).map((id) => [b, id] as const));
const actor = (def: string, id = '', o: object = {}) => { const d = id ? Abilities.get(id) : null; return { ...IDLE_ACTOR, id: 1, kind: 'enemy', defId: def, team: 'foes', x: 0, z: 0, y: 0, vx: 0, vz: 0, scale: 1.7, radius: 1, stats: { maxHp: 100 }, hp: 100, statuses: [], boss: { id: def, phase: 2, phases: 2, transition: 0 }, action: d ? { id, phase: 'windup', t: 0, windup: d.windup, active: d.active, recover: d.recover, aim: 0, aimX: 0, aimZ: 5, targetId: 0, hit: 0 } : null, ...o } as unknown as Actor; };
/** Zählt Aufrufe (`calls`) und Teilchen (`bits`); eine Figur gibt es absichtlich nicht */
function rig(actors: Actor[]) {
  let calls = 0, bits = 0; const forms = new Forms(() => 0), any = (): unknown => new Proxy(() => {}, { get: (_t, p) => (p === Symbol.toPrimitive ? () => 0 : p === 'figure' ? () => null : p === 'heightAt' ? () => 0 : any()), apply: (_t, _s, a) => { calls++; bits += (a[0] as { n?: number })?.n ?? 0; return 0; } });
  const kit = new Proxy({}, { get: (_t, p) => (p === 'forms' ? forms : any()) }), st = new Stage(kit as never), fx = createBossesF(st, { add: () => { calls++; } } as never), s = { localId: 9, state: { actors, zones: [], interactables: [], run: { bossId: 1 } } } as never; st.s = s;
  return { fx, st, forms, send: (e: object) => fx.handle(e as SimEvent, s), step: (sec: number, dt = 1 / 30) => { for (let t = 0; t < sec; t += dt) { for (const a of actors) if (a.action) a.action.t += dt; st.update(dt); } }, count: () => calls + forms.count, bits: () => bits, zero: () => { calls = bits = 0; forms.clear(); } };
}
const release = (a: Actor) => { const c = a.action!; c.t = c.windup; c.phase = 'active'; };

describe('Etappenbosse: Effekte', () => {
  it('kein Boss der Etappen fällt auf die allgemeine Darstellung zurück', () => { expect(BOSSES_F.size).toBe(19); expect(all.filter(([, id]) => !CAST_F[id])).toEqual([]); const known = new Set(all.map(([, id]) => id)); expect(Object.keys(CAST_F).filter((id) => !known.has(id))).toEqual([]); for (const id of ['me_shuttle', 'me_lanes', 'al_slam', 'al_rows', 'al_blind']) expect(hasGesture(id), id).toBe(true); });
  it('Ausholen und Auslösen zeichnen beide, auch ohne fertige Figur', () => {
    for (const [boss, id] of all) for (const phase of ['windup', 'active'] as const) { const a = actor(boss, id), r = rig([a]); if (phase === 'active') release(a); expect(r.send({ type: 'cast', actorId: 1, ability: id, phase }), id).toBe(true); r.step(phase === 'windup' ? a.action!.windup : 0.6); expect(r.count(), `${id} ${phase}`).toBeGreaterThanOrEqual(3); expect(r.forms.count).toBeLessThanOrEqual(r.forms.cap); }
  });
  it('kostet je Angriff nicht mehr als die Türwärter', () => {
    const cost = (send: (r: ReturnType<typeof rig>) => void, a: Actor, sec: number) => { const r = rig([a]); send(r); r.step(sec); return r.bits(); };
    const each = (list: (readonly [string, string])[], cast: typeof CAST_F) => list.flatMap(([boss, id]) => (['windup', 'active'] as const).map((p) => { const a = actor(boss, id); if (p === 'active') release(a); const t = p === 'windup' ? a.action!.windup : Math.min(1, a.action!.active + 0.2), r = a.action!; return { id: `${id} ${p}`, rate: cost((q) => { const c = { st: q.st, k: q.st.k, f: { add: () => {} }, a, aim: 0, on: q.st.during(a), t: r.t } as never; if (p === 'windup') cast[id]!.windup(c, r.windup); else cast[id]!.active(c, r.active); }, a, t) / Math.max(0.5, t) }; }));
    const top = Math.max(...each([...BOSSES_D].flatMap((b) => own(b).map((id) => [b, id] as const)), CAST_D).map((q) => q.rate)); expect(each(all, CAST_F).filter((q) => q.rate > top)).toEqual([]);
  });
  it('Abbruch beim Ausholen: keine Folge zeichnet weiter', () => {
    for (const [boss, id] of all) for (const how of ['weg', 'phase'] as const) { const a = actor(boss, id), actors = [a], r = rig(actors); r.send({ type: 'cast', actorId: 1, ability: id, phase: 'windup' }); r.step(a.action!.windup * 0.4, 1 / 60); if (how === 'weg') actors.length = 0; else a.action = { ...a.action!, id: how, t: 0, windup: 0, recover: 3, phase: 'recover' }; r.st.update(1 / 60); r.zero(); r.step(2, 1 / 60); expect(r.count(), `${id} ${how}`).toBe(0); }
  });
  it('Auftritt, Wandlung, Taumeln und Ende sind eigene Szenen; fremde Bosse bleiben unberührt', () => {
    for (const boss of BOSSES_F) for (const e of [{ type: 'bossIntro', actorId: 1 }, { type: 'bossPhase', actorId: 1, phase: 2 }, { type: 'stagger', actorId: 1 }]) { const a = actor(boss), r = rig([a]); if (e.type === 'stagger') a.action = { id: 'stagger', phase: 'recover', t: 0, windup: 0, active: 0, recover: 3 } as Actor['action']; const mine = r.send(e); if (e.type === 'bossPhase' && boss.startsWith('chain_')) { expect(mine).toBe(false); continue; } /* Schmiede: chain.ts */ r.step(2.2); expect(r.count(), `${boss} ${e.type}`).toBeGreaterThan(12); }
    for (const boss of BOSSES_F) { const r = rig([]); r.send({ type: 'death', actorId: 1, defId: boss, boss: true, x: 0, z: 0 }); expect(r.send({ type: 'bossDown' })).toBe(true); r.step(3); expect(r.count(), boss).toBeGreaterThan(20); }
    const r = rig([actor('hollow_stag', 'hs_hoof')]); for (const e of [{ type: 'bossIntro', actorId: 1 }, { type: 'bossDown' }, { type: 'fx', fx: 'wall_crash', x: 0, z: 0, r: 2 }, { type: 'fx', fx: 'slam', x: 0, z: 0, r: 2 }, { type: 'step', actorId: 1 }]) expect(r.send(e)).toBe(false);
  });
  it('der namenlose Schlag trägt den Stoff dessen, der schlägt', () => { for (const id of Object.keys(OWN_SLAM)) { const boss = all.find((q) => q[1] === id)![0], a = actor(boss, id), r = rig([a]); release(a); expect(r.send({ type: 'fx', fx: 'slam', x: 0, z: 2, r: 2.8 }), id).toBe(true); expect(r.count()).toBeGreaterThan(5); } });
  it('Hannos Spiegelbilder zeichnen dasselbe wie er', () => { const n = ['cap_twins', 'twin_image'].map((def) => { const a = actor(def, 'ha_feint', { boss: null }), r = rig([a]); expect(r.send({ type: 'cast', actorId: 1, ability: 'ha_feint', phase: 'windup' })).toBe(true); expect(r.send({ type: 'step', actorId: 1 })).toBe(true); r.step(0.8); return r.count(); }); expect(n[0]).toBe(n[1]); });
});
describe('Übrige Gegner der Etappen', () => {
  it('jeder hat seinen Stoff, jeder Angriff ist beim Ausholen zu sehen', () => {
    for (const def of Object.keys(FOE_MATTER)) for (const id of own(def)) { const d = Abilities.get(id); if (hasGesture(id)) continue; for (const phase of ['windup', 'active'] as const) { if (phase === 'windup' && d.windup < 0.4) continue; const a = actor(def, id, { boss: null, scale: 1 }), r = rig([a]); r.st.time = 1000 * Math.random(); if (phase === 'active') release(a); foeCast(r.st, a, d, phase); r.step(phase === 'windup' ? d.windup : 0.7); expect(r.count(), `${id} ${phase}`).toBeGreaterThan(0); expect(r.bits(), id).toBeLessThan(26); } }
  });
  it('ein ganzes Rudel zeichnet höchstens vier Angriffe zugleich', () => { const list = Array.from({ length: 16 }, () => actor('war_hound', 'hound_snap', { boss: null, scale: 1 })), r = rig(list), d = Abilities.get('hound_snap'); r.st.time = 5e5; let one = 0; for (const [i, a] of list.entries()) { a.id = i + 1; release(a); foeCast(r.st, a, d, 'active'); r.st.update(0); if (!i) one = r.count(); } expect(one).toBeGreaterThan(0); expect(r.count()).toBeLessThanOrEqual(one * 4); });
});

describe('Alle Angriffe in der echten Welt mit allen Effektmodulen', () => {
  it('jede Lage ist eine Zahl, kein Körper geht verloren', () => {
    const w = new World(spec('woods', 3), bareLevel(spec('woods', 3))), room = w.map.rooms[0]!, c = newCharacter('Bot', 'guardian'); c.level = 20; const h = w.addPlayer(buildSetup(newProfile(), c)); h.stats.maxHp = 1e7; w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true]));
    const tex = { texture: new THREE.Texture() }, noop = () => {}, fx = createFx({ scene: new THREE.Scene(), u: createWorldUniforms(), q: qualityFor('medium'), tex: { sprites: tex, detail: tex }, heightAt: () => 0, figure: () => undefined, shake: noop, kick: noop, flash: noop, shock: noop, hitstop: noop, lights: { hold: noop, flash: noop, skip: 0 } } as never), s = { state: w.state, map: w.map, localId: h.id, alpha: 1 } as never, cam = new THREE.PerspectiveCamera(), P = SolidBatch.prototype, { put, end } = P; let bad = 0, lost = 0; const seen = new Set<string>();
    P.put = function (...a) { for (let i = 0; i < 8; i++) if (typeof a[i] === 'number' && !Number.isFinite(a[i] as number)) bad++; put.apply(this, a); }; P.end = function () { lost += this.dropped; end.call(this); };
    try { for (const boss of BOSSES_F) { const b = w.spawnEnemy(boss as never, room.x, room.z, { level: 10, roomId: -1 }); b.stats.maxHp = b.hp = 1e7; for (const id of own(boss)) { b.action = null; b.cooldowns = {}; b.energy = 999; h.x = h.px = b.x + 3; h.z = h.pz = b.z; h.hp = 1e7; tryCast(w, b, id, h.x, h.z, h.id); for (let i = 0; i < 80; i++) { h.hp = 1e7; w.step(); for (const e of w.drain()) { if (e.type === 'cast' && e.actorId === b.id) seen.add(e.ability); fx.handle(e, s); } if (i % 2) fx.update(1 / 30, s, cam); } } w.state.actors = w.state.actors.filter((q) => q.kind === 'player'); w.state.zones = []; w.state.projectiles = []; } } finally { P.put = put; P.end = end; fx.dispose(); }
    expect(bad).toBe(0); expect(lost).toBe(0); expect(all.filter(([, id]) => seen.has(id)).length).toBeGreaterThan(all.length * 0.9);
  });
});
