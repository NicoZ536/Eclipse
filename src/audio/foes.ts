import type { Actor, SimEvent } from '../contracts/sim';
import { BEING, strikeOf } from './danger';
import { PRIO, type Desk, type Scene } from './desk';
import { MATERIAL, familyOf, impactSound } from './hits';

/** Fremde Einschläge zusammen höchstens zweimal je Sekunde */ const FOREIGN = [{ key: 'foreign_imp', every: 0.5 }], REEL = [{ key: 'stagger', every: 0.5 }], /** Schläge kleiner Gegner zusammen */ STRIKE = [{ key: 'strike', every: 0.12 }];
/** Nach dem eigenen Todesschlag folgt der Ruf etwas später */ const AFTER = 0.06;
/** Effekte ohne Fähigkeit oder Zone dahinter: Name, dB, Mindestabstand */
export const FOE_FX: Record<string, [name: string, db: number, every: number]> = {
  explosion: ['ex_small', 0, 0.1], ignition: ['imp_fire', 5, 0.1], plague_burst: ['imp_poison', 6, 0.1], lightning_strike: ['lightning_strike', 0, 0.1], syn_thunderstorm: ['lightning_strike', -2, 0.15], flood_burst: ['flood_burst', 0, 0.3], water_wave: ['flood_burst', -2, 0.2], meteor_impact: ['meteor_impact', -2, 0.1],
  slam: ['slam', -3, 0.1], totem_slam: ['slam', -4, 0.1], shield_break: ['el_shield_pop', 0, 0.2], shock: ['slam', -4, 0.15], curse_leap: ['imp_dark', 2, 0.2], poison_leap: ['imp_poison', 2, 0.2], frost_spread: ['imp_ice', 2, 0.2],
  // Segen, Legendäres und Sätze: kleine Entladungen am Ziel
  bursting_husk: ['imp_dark', 6, 0.1], prism_tear: ['imp_arcane', 5, 0.1], echo_blade: ['by_sharp', 3, 0.1], grave_choir: ['imp_soul', 4, 0.2], set_ash_voices: ['imp_fire', 6, 0.1], portal_pull: ['portal', -6, 0.5],
};
/** Gegner: Schlag beim Wirken, Tod, Taumeln, Auftauchen und die Eigenheiten der Elite. Bosse übernimmt bossClock.ts. */
export class Foes {
  private shields = new Map<number, number>();
  reset() { this.shields.clear(); }
  handle(e: SimEvent, me: Actor | undefined, find: (id: number) => Actor | undefined, desk: Desk) {
    switch (e.type) {
      case 'cast': { const a = e.phase === 'active' ? find(e.actorId) : undefined, n = a?.kind === 'enemy' && !a.boss ? strikeOf(a.defId) : null; if (n) desk.play({ name: n, bus: 'foe', prio: PRIO.normal, at: { x: a!.x, z: a!.z }, limits: STRIKE }); break; }
      case 'death': { if (e.boss || e.kind !== 'enemy') break; const f = familyOf(e); desk.play({ name: f ? `en_${f}_death` : 'death', bus: 'foe', prio: PRIO.normal, at: { x: e.x, z: e.z }, when: AFTER, fallback: 'death' }); break; }
      case 'stagger': { const a = find(e.actorId); if (!a || a.boss || a.team !== 'foes') break; const at = { x: a.x, z: a.z }, m = MATERIAL[a.defId]; desk.play({ name: 'bd_heavy', bus: 'foe', prio: PRIO.normal, at, rate: 0.82, limits: REEL }); if (m) desk.play({ name: m, bus: 'foe', prio: PRIO.back, at, db: 6, rate: 0.86, limits: [{ key: 'stagger+', every: 0.5 }] }); break; }
      case 'spawn': if (e.look !== 'none') { const a = find(e.actorId); if (a && !a.boss) desk.play({ name: 'spawn', bus: 'foe', prio: PRIO.normal, at: { x: a.x, z: a.z }, limits: [{ key: 'spawn', every: 0.12 }] }); } break;
      case 'status': { if (!e.on || e.status !== 'enrage') break; const a = find(e.actorId); if (a?.team === 'foes' && a.defId in BEING) desk.play({ name: 'el_frenzy', bus: 'foe', prio: PRIO.own, at: { x: a.x, z: a.z }, limits: [{ key: 'frenzy', every: 1 }] }); break; }
      case 'fx': {
        const at = { x: e.x, z: e.z }, f = FOE_FX[e.fx]; if (f) { desk.play({ name: f[0], bus: 'foe', prio: PRIO.normal, at, db: f[1], limits: [{ key: `zone:${f[0]}`, every: f[2] }] }); break; }
        const n = e.fx.startsWith('impact_') ? impactSound(e.element) : null; if (n && (!me || Math.hypot(e.x - me.x, e.z - me.z) > 1)) desk.play({ name: n, bus: 'ally', prio: PRIO.back, at, db: -3, limits: FOREIGN }); break;
      }
    }
  }
  /** Schild einer Elite zerspringt */
  update(s: Scene, desk: Desk) {
    for (const a of s.g.state.actors) {
      if (a.team !== 'foes' || !a.elite?.length || a.boss) continue; const was = this.shields.get(a.id) ?? 0; if (was > 0 && a.shield <= 0 && !a.dead) desk.play({ name: 'el_shield_pop', bus: 'foe', prio: PRIO.own, at: { x: a.x, z: a.z }, limits: [{ key: 'pop:foe', every: 0.3 }] }); this.shields.set(a.id, a.shield);
    }
    if (this.shields.size > 60) this.shields.clear();
  }
}
