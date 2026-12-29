/** Die acht Türwärter und ihre Orte: jede Fähigkeit zeichnet beim Ausholen und beim Auslösen, Abbruch streicht die Folgen, jede Fläche trägt ihren Körper, harmlose Flächen tragen kein Rot. */
import './packs.all';
import { THAW } from '../src/sim/world/doors';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import '../src/sim/content';
import { DOOR_IDS, type DoorId } from '../src/contracts/ids';
import type { Actor, SimEvent } from '../src/contracts/sim';
import { DOORS } from '../src/data/doors';
import { SPOTS } from '../src/data/doors/layout';
import { newCharacter, newProfile } from '../src/meta/profile';
import { buildSetup } from '../src/meta/setup';
import { createFx } from '../src/render/fx';
import { DISC_R } from '../src/render/fx/doorModels';
import { Forms } from '../src/render/fx/forms';
import { hasShotLook } from '../src/render/fx/projectiles';
import { BOSSES_D, CAST_D, createBossesD } from '../src/render/fx/recipes/bossesD';
import { DOOR_FX, ropes, span } from '../src/render/fx/recipes/doors';
import { hasRecipe, shapeOf } from '../src/render/fx/recipes/named';
import { Stage } from '../src/render/fx/recipes/util';
import { isSafe } from '../src/render/fx/telegraphs';
import { DoorZones, type DoorVis } from '../src/render/fx/zonesDoors';
import { SolidBatch } from '../src/render/fx/zonesGl';
import { hasZoneLook, namedLook } from '../src/render/fx/zonesLooks';
import { createWorldUniforms } from '../src/render/core/world';
import { IDLE_ACTOR } from '../src/render/figures/figure';
import { qualityFor } from '../src/render/quality';
import { Abilities, Enemies } from '../src/sim/registry';
import { World } from '../src/sim/World';
import { PLINTH } from '../src/sim/world/doors/bath';
import { DISC } from '../src/sim/world/doors/mill';
import { bareLevel } from '../src/sim/world/generator';
import { annexOf, withDoor } from '../src/sim/world/gen/annex';
import { use } from '../src/sim/world/interactables';
import { drive } from './ai.bot';
import { spec } from './helpers';

const abilities = [...BOSSES_D].flatMap((b) => Enemies.get(b as never).abilities.map((id) => [b, id] as const));
const actor = (boss: string, id = '', phase = 2) => { const d = id ? Abilities.get(id) : null; return { ...IDLE_ACTOR, id: 1, kind: 'enemy', defId: boss, team: 'foes', scale: 1.8, radius: 1, stats: { maxHp: 100 }, hp: 100, statuses: [], boss: { id: boss, phase, phases: 2, transition: 0 }, action: d ? { id, phase: 'windup', t: 0, windup: d.windup, active: d.active, recover: d.recover, aim: 0, aimX: 0, aimZ: 5, targetId: 0, hit: 0 } : null } as unknown as Actor; };
/** Werkzeugkasten, der nur mitzählt; eine Figur gibt es absichtlich nicht */
function rig(actors: Actor[]) {
  let n = 0; const links: number[][] = [], forms = new Forms(() => 0), any = (): unknown => new Proxy(() => {}, { get: (_t, p) => (p === Symbol.toPrimitive ? () => 0 : p === 'figure' || p === 'heightAt' ? () => (p === 'figure' ? null : 0) : p === 'uFocus' ? { value: { x: 0, z: 0 } } : any()), apply: () => { n++; return 0; } });
  const kit = new Proxy({}, { get: (_t, p) => (p === 'forms' ? forms : p === 'link' ? (...a: number[]) => { n++; links.push(a); } : any()) }), st = new Stage(kit as never), shapes = { add: () => { n++; } }, fx = createBossesD(st, shapes as never), s = { localId: 9, state: { actors, zones: [], interactables: [], run: { bossId: 1 } }, map: { props: [{ kind: 'frozen_traveler', x: 3, z: 3 }] } } as never; ropes.length = 0;
  return { fx, st, forms, links, send: (e: object) => fx.handle(e as SimEvent, s), step: (sec: number, dt = 1 / 30) => { for (let t = 0; t < sec; t += dt) { for (const a of actors) if (a.action) a.action.t += dt; st.s = s; st.update(dt); fx.update(dt, s); } }, count: () => n + forms.count, zero: () => { n = 0; links.length = 0; forms.clear(); } };
}
describe('Türwärter: Effekte', () => {
  it('jede Fähigkeit hat Ausholen und Auslösen, beides zeichnet auch ohne fertige Figur', () => {
    expect([...BOSSES_D].sort()).toEqual(DOOR_IDS.map((d) => DOORS[d].warden).sort()); expect(abilities.length).toBe(47); expect(abilities.filter(([, id]) => !CAST_D[id])).toEqual([]);
    for (const [boss, id] of abilities) for (const phase of ['windup', 'active'] as const) { const a = actor(boss, id), r = rig([a]), act = a.action!; if (phase === 'active') { act.t = act.windup; act.phase = 'active'; } expect(r.send({ type: 'cast', actorId: 1, ability: id, phase }), id).toBe(true); r.step(phase === 'windup' ? act.windup : 0.6); expect(r.count(), `${id} ${phase}`).toBeGreaterThanOrEqual(3); expect(r.forms.count).toBeLessThanOrEqual(r.forms.cap); }
  });
  it('Abbruch beim Ausholen: keine Folge der abgebrochenen Aktion zeichnet weiter', () => {
    for (const [boss, id] of abilities) for (const how of ['weg', 'neu', 'phase'] as const) { const a = actor(boss, id), actors = [a], r = rig(actors), w = a.action!.windup; r.send({ type: 'cast', actorId: 1, ability: id, phase: 'windup' }); r.step(w * 0.4, 1 / 60);
      if (how === 'weg') actors.length = 0; else if (how === 'neu') a.action!.t = 0; else a.action = { ...a.action!, id: how, t: 0, windup: 0, recover: 3, phase: 'recover' }; r.st.update(1 / 60); r.zero(); for (let i = 0; i < 120; i++) { if (a.action) a.action.t += 1 / 60; r.st.update(1 / 60); } expect(r.count(), `${id} ${how}`).toBe(0); }
  });
  it('Auftritt, Wandlung, Taumeln und Ende sind eigene Szenen, fremde Bosse bleiben unberührt', () => {
    for (const boss of BOSSES_D) for (const e of [{ type: 'bossIntro', actorId: 1 }, { type: 'bossPhase', actorId: 1, phase: 2 }, { type: 'stagger', actorId: 1 }]) { const a = actor(boss), r = rig([a]); if (e.type === 'stagger') a.action = { id: 'stagger', phase: 'recover', t: 0, windup: 0, active: 0, recover: 3 } as Actor['action']; r.send(e); r.step(2.2); expect(r.count(), `${boss} ${e.type}`).toBeGreaterThan(12); }
    /* Zwischenbosse fallen im Spiel ohne `bossDown` */ for (const boss of BOSSES_D) { const r = rig([]); r.send({ type: 'death', actorId: 1, defId: boss, boss: true, x: 0, z: 0 }); r.step(3); expect(r.count(), boss).toBeGreaterThan(12); }
    for (const boss of BOSSES_D) { const r = rig([]); r.send({ type: 'death', actorId: 1, defId: boss, boss: true, x: 0, z: 0 }); expect(r.send({ type: 'bossDown' })).toBe(true); r.step(3); expect(r.count(), boss).toBeGreaterThan(12); }
    const r = rig([actor('hollow_stag')]); for (const e of [{ type: 'bossIntro', actorId: 1 }, { type: 'bossDown' }, { type: 'fx', fx: 'wall_crash', x: 0, z: 0, r: 2 }, { type: 'step', actorId: 1 }]) expect(r.send(e)).toBe(false);
  });
  it('unsichtbar im Dunkeln verrät sich Sigmar durch keinen Schritt', () => { const a = actor('archive_warden'), r = rig([a]); a.statuses = [{ id: 'invisible' }] as never; expect(r.send({ type: 'step', actorId: 1 })).toBe(true); expect(r.send({ type: 'status', actorId: 1, status: 'invulnerable', on: true })).toBe(true); r.step(1); expect(r.count()).toBe(0); });
  it('jedes Ereignis der Orte hat ein Rezept und zeichnet', () => {
    for (const fx of ['millstone_throw', 'millstone_back', 'trap_toss', 'snuff_throw', 'dark_glide', 'mill_brake', 'millstone_crack', 'debt_chain', 'mill_slam', 'clapper_slam', 'trap_snap', 'snare_line', 'light_burn', 'bell_strike', 'clapper_throw', 'pump_open', 'warden_slip', 'ladle_smash', 'bucket_throw', 'hole_open', 'ice_plunge', 'warden_sinks', 'ice_climb', 'harpoon_reel', 'net_throw', 'hammer_fall', 'hammer_hit', 'chain_smash', 'baton', 'bellows_blow', 'kettle_slam', 'coal_throw', 'soot_burst', 'thaw', 'impact_harpoon']) {
      expect(DOOR_FX[fx], fx).toBeTruthy(); expect(hasRecipe(fx)).toBe(true); const r = rig([actor('mill_warden')]); expect(r.send({ type: 'fx', fx, x: 0, z: 0, x2: 4, z2: 5, r: 5, dir: 0.7, element: 'physical' })).toBe(true); r.step(1.2); expect(r.count(), fx).toBeGreaterThanOrEqual(1); expect(r.forms.count).toBeLessThanOrEqual(r.forms.cap); }
    for (const id of ['ice_break', 'ice_slam']) expect(hasRecipe(id)).toBe(true);
  });
  it('Kette und Schlinge reichen über die ganze Trefferstrecke und kommen zurück', () => {
    for (const [boss, id, fx] of [['mill_warden', 'gu_chain', 'debt_chain'], ['lodge_warden', 'ul_snare', 'snare_line']] as const) { const h = Abilities.get(id).hits![0]!, L = h.shape.k === 'rect' ? h.shape.l : 0; expect(shapeOf({ s: null } as never, { type: 'fx', fx, x: 0, z: 0, r: L, element: 'physical', dir: 0 }).k).toBe('rect');
      const r = rig([actor(boss)]); r.send({ type: 'fx', fx, x: 0, z: 0, r: L, dir: 0, element: 'physical' }); let far = 0; for (let i = 0; i < 40; i++) { r.links.length = 0; r.step(1 / 60, 1 / 60); for (const l of r.links) far = Math.max(far, l[5]!); expect(r.links.length).toBeLessThanOrEqual(16); } expect(far, fx).toBeGreaterThan(L - 0.5); expect(far).toBeLessThan(L + 0.6); expect(ropes.length).toBe(0); }
    expect(span(0, 0.5)).toBe(0); expect(span(0.1, 0.5)).toBe(1); expect(span(0.5, 0.5)).toBe(0);
  });
});

describe('Flächen der acht Orte', () => {
  const LOOKS = ['mill_floor', 'mill_turn', 'millstone_drop', 'millstone', 'millstone_path', 'plank_burst', 'trap', 'trap_shut', 'pounce_landing', 'lamp_light', 'snuff', 'hot_wax', 'dark_ring', 'straw_mat', 'bell_toll', 'bell_ring', 'bell_weight', 'ice_flood', 'bath_refuge', 'bath_ice', 'plinth_ice', 'bucket_wave', 'ice_hole', 'warden_sunk', 'ice_crack', 'fish_net', 'drop_hammer', 'chain_roll', 'smoke_fill', 'smoke_trail', 'coal_spill'];
  it('jede Fläche hat ihren Eintrag; was nicht wehtut, trägt keinen Gefahrensaum', () => {
    for (const l of LOOKS) expect(hasZoneLook(l), l).toBe(true); expect(hasShotLook('harpoon')).toBe(true); const doors = LOOKS.map((l) => namedLook(l)!.door).filter(Boolean); expect(new Set(doors).size).toBe(doors.length);
    for (const l of ['mill_floor', 'mill_turn', 'trap_shut', 'lamp_light', 'straw_mat', 'bath_ice', 'warden_sunk', 'plinth_ice']) expect(namedLook(l)!.calm, l).toBe(true); for (const l of ['trap', 'ice_hole', 'smoke_fill', 'smoke_trail', 'coal_spill', 'fish_net', 'drop_hammer', 'chain_roll', 'hot_wax']) expect(namedLook(l)!.calm, l).toBeFalsy();
    for (const l of ['ice_flood', 'bell_toll', 'bath_ice']) expect(namedLook(l)!.wide, l).toBe(true); expect(isSafe({ look: 'bath_refuge', team: 'heroes', tags: ['bubble'] } as never)).toBe(true); expect(isSafe({ look: 'straw_mat', team: 'heroes', tags: ['mark'] } as never)).toBe(false); // nur, solange sich die Glocke ankündigt
  });
  it('gezeichnete Maße stimmen mit den Regeln überein', () => { expect(DISC_R).toBe(DISC); expect(PLINTH).toBe(2); const [p] = SPOTS.bath.plinths!; expect(Math.abs(p!.x)).toBeCloseTo(5.23, 1); expect(SPOTS.archive.lamps!.map((q) => Math.hypot(q.x, q.z)).every((d) => Math.abs(d - 7.6) < 0.02)).toBe(true); expect(SPOTS.archive.lamps![0]!.z).toBeCloseTo(-7.6); });
  const stage = () => { const put: number[][] = [], floor: unknown[][] = [], noop = () => {}, kit = new Proxy({ ctx: { scene: new THREE.Scene(), shake: noop, shock: noop, lights: { flash: noop, hold: noop } } } as Record<string, unknown>, { get: (t, p: string) => t[p] ?? noop }), d = new DoorZones(kit as never, noop, (...a) => { put.push(a as number[]); }, (...a) => { floor.push(a); }); return { d, put, floor }; };
  const vis = (look: string, shape: object, o: object = {}) => ({ id: 3, x: 0, y: 0, z: 0, rot: 0, shape, seed: 1, age: 0.2, burst: false, out: -1, aux: null, look: namedLook(look), ...o }) as unknown as DoorVis;
  it('Rauch wächst weich, auch wenn die Regel ihn in Schritten meldet', () => { const { d } = stage(), v = vis('smoke_fill', { k: 'circle', r: 3 }); let last = 3, most = 0; for (let i = 0; i < 180; i++) { d.frame(1 / 60, null, () => 0, { x: 0, z: 0 }); const s = d.smooth(v, { k: 'circle', r: 3 + Math.floor(i / 30) * 0.25 }) as { r: number }; most = Math.max(most, Math.abs(s.r - last)); last = s.r; } expect(most).toBeLessThan(0.05); expect(last).toBeGreaterThan(4); });
  it('der Stein rollt so weit, wie er läuft; der Mühlboden folgt seinem Winkel', () => { const { d, put } = stage(), v = vis('millstone', { k: 'circle', r: 1.2 }, { rot: 0.5 }); for (let i = 0; i <= 12; i++) { v.x = i * 0.1; d.draw(v, 'stone', 1, 0, 0); } expect(put.at(-1)![5]).toBeCloseTo(1); const f = vis('mill_floor', { k: 'circle', r: 10.4 }, { rot: 2.2 }); d.draw(f, 'floor', 1, 0, 0.5); expect(put.at(-1)![4]).toBeCloseTo(2.2); expect(d.floor).toBe(true); });
  it('das Archiv ist dunkel, solange eine Lampe fehlt, und wird nach dem Sieg hell', () => {
    const { d, floor } = stage(), lamps = SPOTS.archive.lamps!.map((p, i) => ({ kind: 'firebowl', x: p.x, z: p.z, state: i === 2 ? 1 : 0, data: { lamp: true } })), s = { state: { interactables: lamps } } as never, go = (n: number) => { for (let i = 0; i < n; i++) { floor.length = 0; d.frame(1 / 30, s, () => 0, { x: 0, z: 0 }); } };
    go(90); const [, , , , , style, , a, code] = floor[0]! as [0, 0, 0, 0, 0, string, string, number, number]; expect(style).toBe('gloom'); expect(a).toBeGreaterThan(0.9); expect(code).toBe(7 * 64); for (const l of lamps) l.state = 1; go(200); expect(floor.length).toBe(0); d.reset(); d.frame(0.1, { state: { interactables: [] } } as never, () => 0, { x: 0, z: 0 }); expect(floor.length).toBe(0);
  });
});

describe('Echter Kampf hinter der Tür mit allen Effektmodulen', () => {
  /** Simulation und Effekte laufen zusammen; jede Lage muss eine Zahl sein, kein Körper geht verloren */
  const play = (id: DoorId, sec: number, n = 2) => {
    let seed = 1, map = withDoor(bareLevel(spec(DOORS[id].region, seed)), id); while (!annexOf(map)) map = withDoor(bareLevel(spec(DOORS[id].region, (seed += 100))), id); const w = new World(spec(DOORS[id].region, seed), map); w.mem.spawned = Object.fromEntries(map.rooms.map((r) => [r.id, true]));
    const team = (['guardian', 'arcanist'] as const).slice(0, n).map((cls) => { const c = newCharacter('Bot', cls); c.level = 20; const u = buildSetup(newProfile(), c); u.story = ['boss_frost_nurse']; const h = w.addPlayer(u); h.stats.maxHp = h.hp = 1e7; return h; }), door = w.state.interactables.find((i) => i.kind === 'ice_door' && !i.data.exit)!; for (const h of w.heroes) { h.x = h.px = door.x + Math.sin(door.rot) * 1.6; h.z = h.pz = door.z + Math.cos(door.rot) * 1.6; }
    use(w, door, team[0]!); const q = w.drain().find((e) => e.type === 'dialog'); if (q?.type === 'dialog') w.command(team[0]!.id, { cmd: 'dialog', dialogId: q.dialog.id, option: 'enter' }); for (let k = 0; k < THAW * 60 + 5 && !w.mem.door; k++) w.step(); const b = w.state.actors.find((a) => a.boss)!; b.stats.maxHp *= 30; b.hp = b.stats.maxHp;
    const looks = new Set<string>(), fxs = new Set<string>(), tex = { texture: new THREE.Texture() }, noop = () => {}, fx = createFx({ scene: new THREE.Scene(), u: createWorldUniforms(), q: qualityFor('medium'), tex: { sprites: tex, detail: tex }, heightAt: () => 0, figure: () => undefined, shake: noop, kick: noop, flash: noop, shock: noop, hitstop: noop, lights: { hold: noop, flash: noop, skip: 0 } } as never), s = { state: w.state, map: w.map, localId: team[0]!.id, alpha: 1 } as never, cam = new THREE.PerspectiveCamera(), P = SolidBatch.prototype, { put, end } = P; let bad = 0, lost = 0;
    P.put = function (...a) { for (let i = 0; i < 8; i++) if (typeof a[i] === 'number' && !Number.isFinite(a[i] as number)) bad++; put.apply(this, a); }; P.end = function () { lost += this.dropped; end.call(this); };
    try { for (let t = 0; t < sec; t += 1 / 60) { if (Math.abs(t - sec * 0.45) < 1 / 120) b.hp = b.stats.maxHp * 0.45; team.forEach((h, i) => drive(w, h, { orders: true, seed: i })); w.step(); for (const e of w.drain()) { if (e.type === 'fx') fxs.add(e.fx); fx.handle(e, s); } for (const z of w.state.zones) looks.add(z.look); for (const p of w.state.projectiles) looks.add(p.look); if (w.state.tick % 2) fx.update(1 / 30, s, cam); } } finally { P.put = put; P.end = end; fx.dispose(); } expect(bad, id).toBe(0); expect(lost, id).toBe(0); return { looks: [...looks], fxs: [...fxs] };
  };
  const SEEN: Record<DoorId, string[]> = { mill: ['mill_floor', 'mill_turn', 'millstone'], lodge: ['trap'], archive: ['lamp_light', 'hot_wax'], belfry: ['straw_mat', 'bell_toll', 'bell_weight'], bath: ['ice_flood', 'bath_refuge', 'bath_ice'], boathouse: ['ice_hole'], chainforge: ['drop_hammer'], kiln: ['smoke_fill', 'coal_spill'] };
  for (const id of DOOR_IDS) it(`${DOORS[id].name}: beide Phasen`, () => { const r = play(id, 60); for (const l of SEEN[id]) expect(r.looks, l).toContain(l); expect(r.looks.filter((l) => !hasZoneLook(l) && !hasShotLook(l))).toEqual([]); expect(r.fxs.filter((l) => !hasRecipe(l))).toEqual([]); }, 60000);
});
