/**
 * Angriffe der Gegner. Faire Vorwarnung: leicht ≥ 0,45 s, schwer ≥ 0,8 s. `unblockable` erscheint rot.
 * `range` zählt vom Mittelpunkt des Angreifers bis zum Rand des Ziels.
 */
import type { AbilityDef, HitSpec } from '../../contracts/defs';
import { Abilities, reg } from '../../sim/registry';
import { angleTo, dist, hypot } from '../../core/math';
import { stagger } from '../../sim/combat/damage';
import { promised } from '../../sim/combat/actions';
import { lineClear, resolveCircle } from '../../sim/movement';
import { seen } from '../../sim/ai/senses';
import type { World } from '../../sim/World';
import type { Actor } from '../../contracts/sim';
import { addShield, area, beam, blink, callMinions, fan, ringWave, shot } from '../../sim/ai/kit';
import { navOf } from '../../sim/ai/nav';
import { pace } from '../pace';

type Opt = Partial<AbilityDef>;
export const foe = (id: string, name: string, range: number, windup: number, cooldown: number, o: Opt = {}): AbilityDef => ({
  id, name, desc: '', icon: id, slot: 'enemy', element: 'physical', cooldown, windup, active: 0.15, recover: 0.5, anim: 'attack1', move: 0.1, turn: 3.5, range, aim: 'target', tags: [], ...o,
});
const cone = (r: number, arc: number, damage: number, o: Partial<HitSpec> = {}): HitSpec => ({ at: 0, shape: { k: 'cone', r, arc }, damage, knockback: 0.4, ...o });
const circle = (r: number, damage: number, offset = 0, o: Partial<HitSpec> = {}): HitSpec => ({ at: 0, shape: { k: 'circle', r, offset }, damage, knockback: 1.2, ...o });
/** Zauber ohne eigene Warnfläche: Die Gestik kündigt an, das Geschoss bzw. die Zone ist selbst sichtbar. */
const spell = { telegraph: null, anim: 'cast' as const, move: 0, recover: 0.6 };

/**
 * Vorwärtssturm: Wer in der Bahn steht, wird einmal getroffen; eine Wand beendet ihn mit Taumeln, mit `soft` ohne.
 * Reichweite nach vorn: `lunge` + 0,6 × Körperradius + `width`. So lang muss die Warnfläche sein (tests/ai.flaechen.test.ts).
 */
export function chargeTick(hit: { dmg: number; width: number; knockback: number; heavy?: boolean; stunOnWall?: number; soft?: boolean }): NonNullable<AbilityDef['onTick']> {
  return ({ w, a, def, aim }, t, dt) => {
    const m = a.mem, now = w.state.time;
    if (!(t > (m.chargeT ?? Infinity)) || now > m.chargeNow + 0.1) { m.chargeSeen = []; m.chargeHit = []; m.chargeX = a.x; m.chargeZ = a.z; m.chargeStill = 0; m.chargeRun = 0; }
    m.chargeT = t; m.chargeNow = now; const moved = hypot(a.x - m.chargeX, a.z - m.chargeZ); m.chargeRun += moved;
    // Die Warnfläche ist ein Versprechen: Nach der angekündigten Strecke ist Schluss, auch wenn Kälte die Aktion dehnt.
    if (m.chargeRun >= def.lunge! && a.action) { a.vx = a.vz = 0; a.action.phase = 'recover'; a.action.t = a.action.windup + a.action.active; return; }
    for (const b of w.enemiesOf(a, a.x + Math.sin(aim) * a.radius * 0.6, a.z + Math.cos(aim) * a.radius * 0.6, hit.width)) {
      // Wird er unterwegs abgedrängt oder rollt er aus, trifft er trotzdem nur, wer in der angekündigten Bahn steht.
      if (m.chargeSeen.includes(b.id) || !promised(a, def, aim, b)) continue; m.chargeSeen.push(b.id);
      const dealt = w.damage(a, b, { amount: hit.dmg, element: def.element, heavy: hit.heavy ?? true, knockback: hit.knockback, unblockable: def.unblockable, tags: def.tags }); if (dealt > 0) m.chargeHit.push(b.id);
    }
    if (t > dt * 2.5 && moved < (def.lunge! / def.active) * dt * 0.3) m.chargeStill++; else m.chargeStill = 0;
    m.chargeX = a.x; m.chargeZ = a.z;
    if (m.chargeStill < 3 || !a.action) return;
    if (hit.soft || !wallAhead(w, a, aim)) { a.action.phase = 'recover'; a.action.t = a.action.windup + a.action.active; return; } // an einem Körper hängen geblieben: Sturm endet ohne Taumeln
    w.emit({ type: 'fx', fx: 'wall_crash', x: a.x + Math.sin(aim) * a.radius, z: a.z + Math.cos(aim) * a.radius, r: a.radius + 0.8, element: 'physical', dir: aim }); w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.5 });
    m.crashed = now; stagger(w, a); if (hit.stunOnWall) w.status(a, 'vulnerable', hit.stunOnWall);
  };
}
/** Sturm endet auf der Stelle: kein Ausrollen über die Warnfläche hinaus. Als onEnd jeder Sturmfähigkeit. */
export const halt: NonNullable<AbilityDef['onEnd']> = ({ a }) => { a.vx = a.vz = 0; };
/** Fels, Hindernis oder geschlossenes Tor direkt vor dem Akteur? */
function wallAhead(w: World, a: Actor, aim: number): boolean {
  for (const o of [0, 0.5, -0.5]) if (resolveCircle(w.map, w.state.gates, a.x + Math.sin(aim + o) * 0.25, a.z + Math.cos(aim + o) * 0.25, a.radius).hit) return true; return false;
}

reg(Abilities,
  // ---------------------------------------------------------------- Verlorener
  foe('lost_claw', 'Klauenhieb', 1.9, 0.5, 1.2, { hits: [cone(2.2, 1.5, 1)] }),
  foe('lost_lunge', 'Verzweifelter Sprung', 4.4, 0.65, 6, { anim: 'leap', lunge: 3, active: 0.22, recover: 0.8, telegraph: { k: 'rect', l: 4.3, w: 1.5 }, hits: [{ at: 0.18, shape: { k: 'rect', l: 1.8, w: 1.5 }, damage: 1.25, knockback: 0.4 }] }),
  // ---------------------------------------------------------------- Schattenjäger
  foe('sh_slash', 'Schattenschnitt', 2, 0.45, 1.4, { element: 'shadow', active: 0.35, recover: 0.4, lunge: 0.8, telegraph: { k: 'cone', r: 3, arc: 1.7 }, hits: [cone(2.3, 1.7, 0.7), cone(2.3, 1.7, 0.7, { at: 0.26 })] }),
  foe('sh_backstab', 'Rückenstich', 2, 0.5, 5, { element: 'shadow', anim: 'thrust', lunge: 0.8, telegraph: { k: 'rect', l: 2.6, w: 1.1 }, hits: [{ at: 0, shape: { k: 'rect', l: 2.6, w: 1.1 }, damage: 1.7, status: [{ id: 'bleed', dur: 4 }] }] }),
  foe('sh_shadowstep', 'Schattenschritt', 9, 0.55, 9, { ...spell, element: 'shadow', active: 0.1, recover: 0.25, anim: 'dash', tags: ['blink'],
    onActive: ({ w, a, target }) => { if (!target) return; for (const o of [0, 0.7, -0.7, 1.5, -1.5]) { const an = target.facing + Math.PI + o; if (blink(w, a, target.x + Math.sin(an) * 1.9, target.z + Math.cos(an) * 1.9, target, 'shadowstep')) { a.facing = a.pf = angleTo(a.x, a.z, target.x, target.z); return; } } } }),
  // ---------------------------------------------------------------- Verfluchter Ritter
  foe('ck_cleave', 'Weiter Schwung', 2.8, 0.7, 2, { anim: 'sweep', turn: 2.6, recover: 0.7, hits: [cone(3.2, 2.6, 1.15, { knockback: 0.8, poise: 20 })] }),
  foe('ck_bash', 'Schildschlag', 2.1, 0.55, 5, { anim: 'thrust', lunge: 0.9, hits: [cone(2.4, 1.3, 0.7, { knockback: 2.2, poise: 30, status: [{ id: 'slow', dur: 1.2 }] })] }),
  foe('ck_judgement', 'Urteil', 4.2, 1.05, 7, { anim: 'slam', unblockable: true, armored: true, turn: 1.6, recover: 1, tags: ['heavy'], hits: [{ at: 0, shape: { k: 'rect', l: 4.8, w: 1.7 }, damage: 1.9, heavy: true, knockback: 1.6, fx: 'slam' }] }),
  // ---------------------------------------------------------------- Nebelhexe
  foe('mw_bolt', 'Nebelpfeil', 11, 0.8, 2, { ...spell, element: 'shadow', onActive: ({ w, a, aim, target }) => { shot(w, a, { look: 'shadow_bolt', element: 'shadow', dir: aim, speed: 8.5, dmg: 1, homing: 0.7, targetId: target?.id }); } }),
  foe('mw_hex', 'Hexenkreis', 10, 0.5, 9, { ...spell, element: 'shadow', anim: 'castGround', aim: 'point', onActive: ({ w, a, aimX, aimZ }) => { area(w, a, { x: aimX, z: aimZ, shape: { k: 'circle', r: 2.3 }, look: 'hex', element: 'shadow', arm: 0.95, dmg: 0.9, status: [{ id: 'curse', dur: 5 }, { id: 'slow', dur: 2 }] }); } }),
  foe('mw_call', 'Schattlinge rufen', 14, 1.3, 15, { ...spell, element: 'shadow', anim: 'summon', recover: 0.9, tags: ['summon'], onActive: ({ w, a }) => { callMinions(w, a, 'shadeling', 3, 4); } }),
  foe('mw_mist', 'Nebelschritt', 5, 0.45, 8, { ...spell, element: 'shadow', active: 0.1, recover: 0.3, tags: ['blink'], onActive: ({ w, a, target }) => { escapeBlink(w, a, target, 6, 'mist_step'); } }),
  // ---------------------------------------------------------------- Seelenfresser
  foe('se_bite', 'Seelenbiss', 1.9, 0.5, 1.5, { element: 'spirit', lunge: 0.6, tags: ['leech'], hits: [cone(2.2, 1.4, 0.95)] }),
  foe('se_drain', 'Seelensog', 6.5, 0.9, 8, { ...spell, element: 'spirit', anim: 'channel', active: 2.2, turn: 2, recover: 0.6, tags: ['drain'],
    onTick: ({ w, a, target }, t, dt) => {
      if (!target || !seen(w, a, target) || dist(a.x, a.z, target.x, target.z) > 8.5 || !lineClear(w, a.x, a.z, target.x, target.z)) { if (a.action) { a.action.phase = 'recover'; a.action.t = a.action.windup + a.action.active; } return; }
      a.facing = angleTo(a.x, a.z, target.x, target.z); if (Math.floor(t / 0.4) === Math.floor((t - dt) / 0.4) && t > dt) return;
      beam(w, 'soul_drain', target, a, 'spirit'); const got = w.damage(a, target, { amount: 0.32, element: 'spirit', dot: true, secondary: true }); target.energy = Math.max(0, target.energy - 7); w.heal(a, a, got * 1.5 + a.stats.maxHp * 0.015);
    } }),
  foe('se_burst', 'Hungerstoß', 2.6, 0.85, 6, { element: 'spirit', anim: 'roar', aim: 'self', recover: 0.7, tags: ['heavy'], hits: [circle(3.1, 1.35, 0, { heavy: true, knockback: 2 })] }),
  // ---------------------------------------------------------------- Koloss
  foe('co_sweep', 'Fegender Arm', 4, 0.95, 3, { anim: 'sweep', armored: true, turn: 1.6, recover: 0.9, tags: ['heavy'], hits: [cone(4.6, 2.7, 1, { heavy: true, knockback: 2.4 })] }),
  foe('co_slam', 'Zermalmen', 4.4, 1.15, 5, { anim: 'slam', armored: true, unblockable: true, turn: 1.2, recover: 1.2, tags: ['heavy', 'aoe'], hits: [circle(2.9, 1.5, 2.6, { heavy: true, knockback: 1.8, fx: 'slam' })] }),
  foe('co_quake', 'Beben', 7, 1.4, 12, { anim: 'slam', armored: true, aim: 'self', turn: 0, recover: 1.3, tags: ['heavy', 'aoe'], hits: [circle(2.6, 1.2, 0, { heavy: true, knockback: 2, fx: 'slam' })],
    onActive: ({ w, a }) => { ringWave(w, a, { look: 'quake', element: 'physical', arm: 0.8, radii: [3.4, 6], width: 1.5, delay: 0.55, dmg: 0.8, heavy: true, knockback: 1.5 }); w.emit({ type: 'shake', x: a.x, z: a.z, power: 0.8 }); } }),
  foe('co_boulder', 'Felswurf', 14, 1.1, 9, { ...spell, anim: 'throw', aim: 'point', armored: true, recover: 1, tags: ['heavy'], onActive: ({ w, a, aimX, aimZ }) => { w.emit({ type: 'fx', fx: 'boulder', x: a.x, z: a.z, r: 1, element: 'physical', x2: aimX, z2: aimZ }); area(w, a, { x: aimX, z: aimZ, shape: { k: 'circle', r: 2.6 }, look: 'boulder', element: 'physical', arm: 0.95, dmg: 1.1, heavy: true, knockback: 1.6 }); } }),
  // ---------------------------------------------------------------- Schattling
  foe('sl_scratch', 'Kratzen', 1.4, 0.45, 1, { element: 'shadow', recover: 0.35, hits: [cone(1.7, 1.5, 0.9, { knockback: 0.1, poise: 6 })] }),
  foe('sl_leap', 'Anspringen', 3.6, 0.5, 5, { element: 'shadow', anim: 'leap', lunge: 2.6, active: 0.2, telegraph: { k: 'rect', l: 3.5, w: 1.1 }, hits: [{ at: 0.16, shape: { k: 'rect', l: 1.4, w: 1.1 }, damage: 1.1, knockback: 0.2, poise: 8 }] }),
  // ---------------------------------------------------------------- Dornenbestie
  foe('tb_bite', 'Dornenbiss', 2, 0.45, 1.4, { lunge: 0.7, hits: [cone(2.4, 1.3, 1, { status: [{ id: 'bleed', dur: 3, chance: 0.35 }] })] }),
  foe('tb_charge', 'Dornensturm', 9.5, 0.9, 7, { anim: 'dash', armored: true, turn: 2, active: 0.6, recover: 0.8, lunge: 9.5, telegraph: { k: 'rect', l: 10.8, w: 1.8 }, tags: ['charge', 'heavy'], onTick: chargeTick({ dmg: 1.6, width: 0.85, knockback: 2.4, stunOnWall: 2 }), onEnd: halt }),
  foe('tb_spikes', 'Dornensalve', 7, 0.7, 8, { anim: 'shout', recover: 0.6, telegraph: { k: 'cone', r: 7.4, arc: 1.25 }, onActive: ({ w, a, aim }) => { fan(w, a, 5, 1.1, { look: 'thorn', element: 'poison', dir: aim, speed: 11, dmg: 0.45, life: 0.58, radius: 0.25, status: [{ id: 'poison', dur: 4 }] }); } }),
  // ---------------------------------------------------------------- Ruinenschütze
  foe('ra_shot', 'Gezielter Schuss', 13, 0.85, 2, { anim: 'bow', move: 0, turn: 2.6, recover: 0.6, telegraph: { k: 'rect', l: 13.7, w: 0.56 }, onActive: ({ w, a, aim }) => { shot(w, a, { look: 'arrow', element: 'physical', dir: aim, speed: 17, dmg: 1.1, radius: 0.28, life: 0.75, knockback: 0.4 }); } }),
  foe('ra_volley', 'Pfeilregen', 13, 0.6, 10, { ...spell, anim: 'bow', aim: 'point', onActive: ({ w, a, aimX, aimZ }) => { w.emit({ type: 'fx', fx: 'arrow_flight', x: a.x, z: a.z, r: 0.5, element: 'physical', x2: aimX, z2: aimZ }); area(w, a, { x: aimX, z: aimZ, shape: { k: 'circle', r: 2.5 }, look: 'arrow_rain', element: 'physical', arm: 0.95, life: 1.3, every: 0.45, dmg: 0.5 }); } }),
  foe('ra_kick', 'Tritt', 1.8, 0.45, 4, { anim: 'thrust', recover: 0.35, hits: [cone(2.1, 1.3, 0.5, { knockback: 2.4 })] }),
  // ---------------------------------------------------------------- Ertrunkener
  foe('dr_grab', 'Nasser Griff', 3.2, 0.7, 8, { element: 'ice', anim: 'thrust', lunge: 1.8, active: 0.2, telegraph: { k: 'rect', l: 3.2, w: 1.2 }, hits: [{ at: 0.12, shape: { k: 'rect', l: 2.1, w: 1.2 }, damage: 0.8, status: [{ id: 'root', dur: 1 }, { id: 'wet', dur: 6 }] }] }),
  foe('dr_slam', 'Schwerer Arm', 2, 0.6, 1.8, { hits: [cone(2.3, 1.7, 1.05, { knockback: 0.7, status: [{ id: 'wet', dur: 4 }] })] }),
  foe('dr_spew', 'Schwallwasser', 4.2, 0.85, 9, { element: 'ice', anim: 'shout', move: 0, recover: 0.7, hits: [cone(4.8, 1.1, 0.8, { knockback: 1, status: [{ id: 'wet', dur: 6 }, { id: 'chill', dur: 3 }] })] }),
  // ---------------------------------------------------------------- Gezeitenpriester
  foe('tp_bolt', 'Salzlanze', 11, 0.8, 2.4, { ...spell, element: 'ice', onActive: ({ w, a, aim }) => { shot(w, a, { look: 'water_bolt', element: 'ice', dir: aim, speed: 10, dmg: 0.95, status: [{ id: 'wet', dur: 5 }] }); } }),
  foe('tp_mend', 'Gezeitensegen', 12, 1.1, 7, { ...spell, element: 'spirit', anim: 'castUp', tags: ['heal'], onActive: ({ w, a, target }) => { if (!w.isAlive(target) || target.team !== a.team) return; beam(w, 'mend_beam', a, target, 'spirit'); w.heal(a, target, target.stats.maxHp * (target.elite.length ? 0.1 : 0.22)); w.status(target, 'regen', 4, { src: a, value: target.stats.maxHp * 0.01 }); } }),
  foe('tp_veil', 'Wasserschleier', 12, 0.9, 14, { ...spell, element: 'ice', anim: 'castUp', aim: 'self', tags: ['protect'], onActive: ({ w, a }) => { for (const b of w.query(a.x, a.z, 7.5, (x) => x.team === a.team)) addShield(w, b, b.stats.maxHp * (b.elite.length ? 0.08 : 0.16)); } }),
  foe('tp_wave', 'Brandungsstoß', 4, 0.85, 8, { element: 'ice', anim: 'castGround', move: 0, telegraph: { k: 'rect', l: 6, w: 3 }, tags: ['heavy'], hits: [{ at: 0, shape: { k: 'rect', l: 6, w: 3 }, damage: 0.9, heavy: true, knockback: 3.2, status: [{ id: 'wet', dur: 6 }], fx: 'water_wave' }] }),
  // ---------------------------------------------------------------- Glutteufel
  foe('ef_slash', 'Glutklaue', 1.6, 0.45, 1.1, { element: 'fire', recover: 0.35, hits: [cone(1.9, 1.6, 0.75, { status: [{ id: 'burn', dur: 3 }] })] }),
  foe('ef_dash', 'Glutsprung', 5.5, 0.55, 5, { element: 'fire', anim: 'dash', lunge: 4.6, active: 0.28, telegraph: { k: 'rect', l: 5.6, w: 1.4 }, onTick: chargeTick({ dmg: 0.9, width: 0.7, knockback: 0.6, heavy: false }), onEnd: halt }),
  foe('ef_detonate', 'Selbstzündung', 2.6, 1, 3, { element: 'fire', anim: 'roar', aim: 'self', unblockable: true, armored: true, move: 0.55, recover: 0.1, tags: ['heavy', 'aoe'], hits: [circle(3, 1.9, 0, { heavy: true, knockback: 2, status: [{ id: 'burn', dur: 4, stacks: 2 }], fx: 'explosion' })], onEnd: ({ w, a }) => { a.mem.detonated = true; w.damage(null, a, { amount: a.hp + a.shield + 1, flat: true, element: 'poison', dot: true }); } }),
  // ---------------------------------------------------------------- Aschenschamane
  foe('as_embers', 'Glutfächer', 9, 0.8, 2.6, { ...spell, element: 'fire', onActive: ({ w, a, aim }) => { fan(w, a, 3, 0.55, { look: 'fire_bolt', element: 'fire', dir: aim, speed: 9.5, dmg: 0.65, life: 1.2, status: [{ id: 'burn', dur: 3 }] }); } }),
  foe('as_pool', 'Glutkreis', 11, 0.55, 8, { ...spell, element: 'fire', anim: 'castGround', aim: 'point', onActive: ({ w, a, aimX, aimZ }) => { area(w, a, { x: aimX, z: aimZ, shape: { k: 'circle', r: 2.4 }, look: 'fire_pool', element: 'fire', arm: 1, life: 4.5, every: 0.6, dmg: 0.45 }); } }),
  foe('as_rally', 'Aschetanz', 12, 1.1, 16, { ...spell, element: 'fire', anim: 'shout', aim: 'self', tags: ['buff'], onActive: ({ w, a }) => { w.emit({ type: 'fx', fx: 'rally', x: a.x, z: a.z, r: 7.5, element: 'fire' }); for (const b of w.query(a.x, a.z, 7.5, (x) => x.team === a.team && x !== a)) { w.status(b, 'empower', 6, { src: a }); w.status(b, 'haste', 6, { src: a }); } } }),
  // ---------------------------------------------------------------- Eclipse-Akolyth
  foe('ea_orb', 'Finsterniskugel', 11, 0.8, 2.4, { ...spell, element: 'arcane', onActive: ({ w, a, aim, target }) => { shot(w, a, { look: 'eclipse_orb', element: 'arcane', dir: aim, speed: 6, dmg: 1, radius: 0.5, life: 3.2, homing: 1.3, targetId: target?.id, explode: { r: 1.6, dmg: 0.6 } }); } }),
  foe('ea_beam', 'Eclipse-Strahl', 11, 1.05, 7, { element: 'arcane', anim: 'channel', unblockable: true, move: 0, turn: 1.3, lock: () => pace().beamLock, recover: 0.8, tags: ['heavy'], hits: [{ at: 0, shape: { k: 'rect', l: 12, w: 1.3 }, damage: 1.6, heavy: true, knockback: 1, fx: 'eclipse_beam' }] }),
  foe('ea_blink', 'Faltschritt', 6, 0.45, 6, { ...spell, element: 'arcane', active: 0.1, recover: 0.25, tags: ['blink'], onActive: ({ w, a, target }) => { escapeBlink(w, a, target, 7, 'fold_step'); } }),
  foe('ea_rifts', 'Rissreihe', 12, 0.7, 10, { ...spell, element: 'shadow', anim: 'castGround', onActive: ({ w, a, aim }) => { for (let i = 0; i < 4; i++) { const d = 2.8 + i * 2.6; area(w, a, { x: a.x + Math.sin(aim) * d, z: a.z + Math.cos(aim) * d, shape: { k: 'circle', r: 1.5 }, look: 'rift', element: 'shadow', arm: 0.7 + i * 0.18, dmg: 1, status: [{ id: 'weaken', dur: 4 }] }); } } }),
);

/** Fluchtsprung: von mehreren Punkten den mit dem größten Abstand zum Ziel, der begehbar ist. */
function escapeBlink(w: World, a: Actor, t: Actor | null, r: number, fx: string) {
  const base = t ? angleTo(t.x, t.z, a.x, a.z) : a.facing + Math.PI, n = navOf(w); let best: { x: number; z: number } | null = null, bd = -1;
  for (const o of [0, 0.6, -0.6, 1.2, -1.2, 2, -2, 2.8]) for (const k of [r, r * 0.6]) { const x = a.x + Math.sin(base + o) * k, z = a.z + Math.cos(base + o) * k; if (!n.walkable(a.x, a.z, x, z, a.radius)) continue; const d = t ? dist(x, z, t.x, t.z) : k; if (d > bd) { bd = d; best = { x, z }; } }
  if (best) blink(w, a, best.x, best.z, a, fx);
}
