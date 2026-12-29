import { ownFx } from './stages';
import type { Actor, SimEvent } from '../contracts/sim';
import { BEING, strikeOf } from './danger';
import { PRIO, type Desk, type Scene } from './desk';
import { HUNT_FX, kettleBeat } from './hunts';
import { LIGHT_FX } from './light';
import { CHAIN_FX } from './chain';
import { MORNING_FX } from './morning';
import { UNDER_FX } from './undercity';
import { WINTER_FX } from './winter';
import { SEA_FX } from './sea';
import { MATERIAL, familyOf, impactSound } from './hits';

/** Fremde Einschläge zusammen höchstens zweimal je Sekunde */ const FOREIGN = [{ key: 'foreign_imp', every: 0.5 }], REEL = [{ key: 'stagger', every: 0.5 }], /** Schläge kleiner Gegner zusammen; was mir gilt oder nah ist, zählt für sich */ STRIKE = [{ key: 'strike', every: 0.2 }], AT_ME = [{ key: 'strike:me', every: 0.08 }], DEATH = [{ key: 'death:foe', every: 0.05 }], DEATH_ELITE = [{ key: 'death:elite', every: 0.2 }], /** Kommen zwei zugleich, reicht ein Ruf */ MARKS = [{ key: 'elite_mark', every: 0.5 }], /** Eine Welle ist ein Auftauchen */ WAVE = [{ key: 'spawn', every: 0.35 }];
/** Nah genug, um mich zu betreffen: hat Vorrang vor Beiwerk, m */ export const NEAR = 6; /** … Einschläge reichen weiter */ const BLAST = 10;
/** Nach dem eigenen Todesschlag folgt der Ruf etwas später */ const AFTER = 0.06;
/** Effekte ohne Fähigkeit oder Zone dahinter: Name, dB, Mindestabstand, Rate */
export const FOE_FX: Record<string, [name: string, db: number, every: number, rate?: number]> = {
  explosion: ['ex_small', 0, 0.1], ignition: ['imp_fire', 5, 0.1], plague_burst: ['imp_poison', 6, 0.1], lightning_strike: ['lightning_strike', 0, 0.06], syn_thunderstorm: ['lightning_strike', -2, 0.15], flood_burst: ['flood_burst', 0, 0.3], water_wave: ['flood_burst', -2, 0.2], meteor_impact: ['meteor_impact', -2, 0.1],
  slam: ['slam', -3, 0.1], totem_slam: ['slam', -4, 0.1], shield_break: ['el_shield_pop', 0, 0.2], shock: ['slam', -4, 0.15], curse_leap: ['imp_dark', 2, 0.2], poison_leap: ['imp_poison', 2, 0.2], frost_spread: ['imp_ice', 2, 0.2],
  // Rufer, Strahl der Akolythen, Felswurf
  summon_circle: ['foe_summon', 0, 0.4], eclipse_beam: ['foe_beam', 0, 0.2], boulder: ['foe_heave', 0, 0.2], /* gegen die Wand gerannt */ wall_crash: ['wall_crash', -5, 0.3],
  // Segen, Legendäres und Sätze: kleine Entladungen am Ziel
  bursting_husk: ['ex_small', -5, 0.12, 1.2], prism_tear: ['imp_arcane', 5, 0.1], echo_blade: ['by_sharp', 3, 0.1], grave_choir: ['imp_soul', 4, 0.2], set_ash_voices: ['imp_fire', 6, 0.1], portal_pull: ['portal', -6, 0.5], companion_step: ['imp_soul', -10, 0.3],
  ...WINTER_FX, ...HUNT_FX, ...LIGHT_FX, ...CHAIN_FX, ...SEA_FX, ...MORNING_FX, ...UNDER_FX,
};
/** Versetzt sich: Klang am neuen Ort */ const ARRIVE = new Set(['shadowstep', 'fold_step', 'mist_step', 'raven_step']), BLINK = [{ key: 'foe_blink', every: 0.12 }]; /** Ein Schleier schützt mehrere zugleich */ const SHUT = [{ key: 'shield:foe', every: 0.25 }]; /** Trommelschlag */ const BEAT = [{ key: 'kettle', every: 0.3 }]; /** Heilung unter Gegnern */ const MEND = [{ key: 'foe_heal', every: 0.4 }];
/** Eine Elite gibt sich zu erkennen, m */ const MARK = 16; /** Ihr Fall liegt knapp über dem Todeslaut, s */ const HEAVY = 0.04;
/** Gegner: Schlag beim Wirken, Tod, Taumeln, Auftauchen und die Eigenheiten der Elite. Bosse übernimmt bossClock.ts. */
export class Foes {
  private shields = new Map<number, number>(); private met = new Set<number>();
  reset() { this.shields.clear(); this.met.clear(); }
  handle(e: SimEvent, me: Actor | undefined, find: (id: number) => Actor | undefined, desk: Desk) {
    const near = (p: { x: number; z: number }, r: number) => !!me && Math.hypot(p.x - me.x, p.z - me.z) < r;
    switch (e.type) {
      case 'cast': { const a = e.phase === 'active' ? find(e.actorId) : undefined, n = a?.kind === 'enemy' && !a.boss ? strikeOf(a.defId) : null; if (!n) break; const mine = a!.action?.targetId === me?.id || near(a!, NEAR); desk.play({ name: n, bus: 'foe', prio: mine ? PRIO.own : PRIO.normal, at: { x: a!.x, z: a!.z }, limits: mine ? AT_ME : STRIKE }); break; }
      case 'death': { if (e.boss || e.kind !== 'enemy') break; const f = familyOf(e); desk.play({ name: f ? `en_${f}_death` : 'death', bus: 'foe', prio: PRIO.key, at: { x: e.x, z: e.z }, when: AFTER, fallback: 'death', limits: DEATH }); if (e.elite) desk.play({ name: 'elite_death', bus: 'foe', prio: PRIO.key, at: { x: e.x, z: e.z }, when: AFTER + HEAVY, limits: DEATH_ELITE }); break; }
      case 'stagger': { const a = find(e.actorId); if (!a || a.boss || a.team !== 'foes') break; const at = { x: a.x, z: a.z }, m = MATERIAL[a.defId]; desk.play({ name: 'bd_heavy', bus: 'foe', prio: near(a, NEAR) ? PRIO.own : PRIO.normal, at, rate: 0.82, limits: REEL }); if (m) desk.play({ name: m, bus: 'foe', prio: PRIO.back, at, db: 6, rate: 0.86, limits: [{ key: 'stagger+', every: 0.5 }] }); break; }
      case 'spawn': if (e.look !== 'none') { const a = find(e.actorId); if (a && !a.boss) desk.play({ name: 'spawn', bus: 'foe', prio: PRIO.own, at: { x: a.x, z: a.z }, limits: WAVE }); } break;
      case 'status': { if (!e.on || !(e.status === 'enrage' || e.status === 'empower' || e.status === 'haste')) break; const a = find(e.actorId); if (a?.team === 'foes' && a.defId in BEING) desk.play({ name: 'el_frenzy', bus: 'foe', prio: PRIO.own, at: { x: a.x, z: a.z }, db: e.status === 'enrage' ? 0 : -4, limits: [{ key: 'frenzy', every: 1 }] }); break; }
      case 'fx': {
        /* wer den Takt trifft, wirft den Trommler aus dem Tritt: Der Schlag geht nie unter */ if (e.fx === 'kettle_beat') { const [name, db, rate] = kettleBeat(e.r ?? 1); desk.play({ name, bus: 'boss', prio: PRIO.key, at: { x: e.x, z: e.z }, far: true, db, rate, limits: BEAT }); break; }
        const at = { x: e.x, z: e.z }, f = FOE_FX[e.fx]; if (f) { desk.play({ name: f[0], bus: 'foe', prio: near(at, BLAST) ? PRIO.own : PRIO.normal, at, db: f[1], rate: f[3], limits: [{ key: `zone:${f[0]}`, every: f[2] }] }); break; }
        if (ARRIVE.has(e.fx) && e.x2 !== undefined && e.z2 !== undefined) { const to = { x: e.x2, z: e.z2 }; desk.play({ name: 'foe_blink', bus: 'foe', prio: near(to, NEAR) ? PRIO.own : PRIO.normal, at: to, limits: BLINK }); break; }
        /* Ein Gejagter verschwindet auf der Flucht: ein Sprung ohne Ziel, tiefer und weit zu hören */ if (e.fx === 'mist_step') { desk.play({ name: 'foe_blink', bus: 'foe', prio: PRIO.key, at, db: 3, rate: 0.8, far: true, limits: [] }); break; }
        /* Festgelaufenes wird versetzt: der einzige andere Sprung ohne Ziel */ if (e.fx === 'blink' && e.x2 === undefined) { desk.play({ name: 'foe_blink', bus: 'foe', prio: PRIO.back, at: { x: e.x, z: e.z }, db: -10, limits: BLINK }); break; }
        if (e.fx === 'mend_beam' || e.fx === 'regen' || /* Blutdurst einer Elite */ e.fx === 'blood_drain') { desk.play({ name: 'foe_heal', bus: 'foe', prio: PRIO.normal, at: { x: e.x2 ?? e.x, z: e.z2 ?? e.z }, db: e.fx === 'regen' ? -8 : e.fx === 'blood_drain' ? -4 : 0, limits: MEND }); break; }
        const n = e.fx.startsWith('impact_') ? impactSound(e.element) : null; if (n && (!me || Math.hypot(e.x - me.x, e.z - me.z) > 1)) desk.play({ name: n, bus: 'ally', prio: PRIO.back, at, db: -3, limits: FOREIGN }); break;
      }
    }
  }
  /** Eine Elite kommt in Sicht. Schild eines Gegners zerspringt; beim Aschenfürsten erzählt das der Sturz */
  update(s: Scene, desk: Desk) {
    for (const a of s.g.state.actors) {
      if (a.team !== 'foes') continue; if (a.elite?.length && !a.dead && !this.met.has(a.id) && s.me && Math.hypot(a.x - s.me.x, a.z - s.me.z) < MARK) { this.met.add(a.id); desk.play({ name: 'elite_mark', bus: 'foe', prio: PRIO.key, at: { x: a.x, z: a.z }, limits: MARKS }); } const seen = this.shields.get(a.id), was = seen ?? 0; if (seen === undefined || (was <= 0 && a.shield <= 0)) { if (seen === undefined) this.shields.set(a.id, a.shield); continue; }
      // Aus dem Nichts schließt sich ein Schild; den Panzer des Aschenfürsten meldet bossClock.ts
      if (was <= 0 && !a.dead && a.defId !== 'ash_tyrant') desk.play({ name: 'foe_shield_on', bus: a.boss ? 'boss' : 'foe', prio: s.me && Math.hypot(a.x - s.me.x, a.z - s.me.z) < BLAST ? PRIO.own : PRIO.normal, at: { x: a.x, z: a.z }, limits: SHUT });
      if (was > 0 && a.shield <= 0 && !a.dead && a.defId !== 'ash_tyrant') desk.play({ name: 'el_shield_pop', bus: a.boss ? 'boss' : 'foe', prio: PRIO.key, at: { x: a.x, z: a.z }, limits: [{ key: 'pop:foe', every: 0.3 }] }); this.shields.set(a.id, a.shield);
    }
    if (this.shields.size > 60) for (const id of this.shields.keys()) if (!s.g.state.actors.some((a) => a.id === id)) this.shields.delete(id); if (this.met.size > 60) for (const id of this.met) if (!s.g.state.actors.some((a) => a.id === id)) this.met.delete(id);
  }
}
// Etappen: eigene Klänge statt der Leihgaben (stages.ts)
ownFx(FOE_FX);
