import type { GameSession } from '../contracts/app';
import type { Element } from '../contracts/ids';
import type { Actor, SimEvent } from '../contracts/sim';
import { Abilities, Enemies } from '../sim/registry';
import { PRIO, type BusName, type Cue, type Point, type Prio } from './desk';
import type { Ducking } from './ducking';
import { MANIFEST } from './manifest';

/** Kampf: Ereignisse der Simulation -> Klangaufträge. Kennt weder AudioContext noch Dateien, nur Namen. */
export const ELEMENT_SOUND: Record<Element, string> = { physical: 'swing_heavy', fire: 'fire', ice: 'ice', lightning: 'lightning', shadow: 'shadow', arcane: 'arcane', poison: 'poison', spirit: 'spirit' };
export const impactSound = (e: Element) => (e === 'physical' ? 'hit' : `imp_${e}`);
/** Fähigkeiten, die den Klang einer anderen verwenden */
export const ABILITY_ALIAS: Record<string, string> = { hs_mistrun: 'hs_charge', hs_stampede: 'hs_charge', eh_echo_guardian: 'fg_wave' };
const LOUD = PRIO.own, N = PRIO.normal;
/** Effekte mit eigenem Klang: Name, dB, Vorrang, Bus, Ersatz */
export const FX_SOUND: Record<string, [name: string, db: number, prio: Prio, bus: BusName, fallback?: string]> = {
  eclipse_nova: ['eclipse_blast', 0, LOUD, 'boss', 'ult'], eclipse_burst: ['eclipse_blast', -2, LOUD, 'boss', 'ult'], meteor_impact: ['meteor_impact', 0, LOUD, 'boss', 'slam'], heart_collapse: ['heart_collapse', 0, LOUD, 'boss', 'ult'],
  lightning_strike: ['lightning_strike', 0, LOUD, 'boss', 'lightning'], syn_thunderstorm: ['lightning_strike', 0, N, 'own', 'lightning'], flood_burst: ['flood_burst', 0, LOUD, 'boss', 'ice'], water_burst: ['flood_burst', -2, LOUD, 'boss', 'ice'],
  shield_break: ['shield_break', 0, LOUD, 'boss', 'stagger'], wall_crash: ['wall_crash', 0, LOUD, 'boss', 'slam'], thorn_snare: ['wall_crash', -2, LOUD, 'boss', 'slam'],
  forge_slam: ['boss_ash_tyrant_hammer', 0, LOUD, 'boss', 'slam'], forge_strike: ['boss_ash_tyrant_hammer', -1, LOUD, 'boss', 'slam'], judgement_leap: ['slam', 0, N, 'own'], syn_landslide: ['slam', 0, N, 'own'],
  ignition: ['imp_fire', 2, N, 'own', 'fire'], white_heat_nova: ['imp_fire', 7, LOUD, 'boss', 'fire'], syn_steam_burst: ['imp_fire', 3, N, 'own', 'fire'], syn_firestorm: ['imp_fire', 4, N, 'own', 'fire'],
  syn_shatter: ['imp_ice', 3, N, 'own', 'ice'], absolute_zero: ['imp_ice', 7, LOUD, 'own', 'ice'], water_wave: ['imp_ice', 3, N, 'boss', 'ice'], syn_overload: ['imp_lightning', 3, N, 'own', 'lightning'], syn_soulstorm: ['imp_lightning', 3, N, 'own', 'lightning'],
  void_implosion: ['imp_shadow', 6, N, 'own', 'shadow'], snare_burst: ['imp_shadow', 3, N, 'own', 'shadow'], dance_finale: ['imp_shadow', 7, LOUD, 'own', 'shadow'], syn_shadowburn: ['imp_shadow', 3, N, 'own', 'shadow'], syn_collapse: ['imp_shadow', 4, N, 'own', 'shadow'],
  phase_burst: ['imp_arcane', 3, N, 'own', 'arcane'], syn_charged_bulwark: ['imp_arcane', 3, N, 'own', 'arcane'], plague_burst: ['imp_poison', 4, N, 'own', 'poison'], syn_toxic_blast: ['imp_poison', 3, N, 'own', 'poison'],
  spirit_arrival: ['imp_spirit', 2, N, 'own', 'spirit'], soul_exchange: ['imp_spirit', 3, N, 'own', 'spirit'], syn_blood_rite: ['imp_spirit', 3, N, 'own', 'spirit'], syn_soul_harvest: ['imp_spirit', 3, N, 'own', 'spirit'],
};
/** Rufe je Gegnerfamilie; Übungspuppen schweigen */
export const FAMILIES = ['lost', 'beast', 'knight', 'caster', 'demon', 'giant'];

const has = (n: string) => !!MANIFEST.sfx[n]?.length;
const familyOf = (a: { defId: string } | undefined) => { const f = a && Enemies.find(a.defId)?.family; return f && FAMILIES.includes(f) ? f : null; };
const ours = (a: Actor | undefined) => !!a && a.kind !== 'enemy';

/** Klang einer Fähigkeit: eigene Datei, sonst Waffe, sonst allgemein nach Art und Element. */
export function castSound(d: { id: string; slot: string; anim: string; element: Element }): { name: string; fallback: string } {
  const general = d.slot === 'ultimate' ? 'ult' : d.anim === 'bow' ? 'bow' : d.slot === 'light' ? (d.element === 'physical' ? 'swing_light' : ELEMENT_SOUND[d.element]) : d.slot === 'heavy' ? 'swing_heavy' : d.anim === 'roar' ? 'roar' : d.anim === 'slam' ? 'slam' : ELEMENT_SOUND[d.element];
  const own = `ab_${ABILITY_ALIAS[d.id] ?? d.id}`; if (has(own)) return { name: own, fallback: general };
  const w = d.slot === 'light' ? /^(.+)_l\d+$/.exec(d.id)?.[1] : null; return { name: w && has(`wp_${w}`) ? `wp_${w}` : general, fallback: general };
}

/** Bosstod: alles verstummt, dann der Todesschrei (Uhr aus docs/SOUNDDESIGN.md, 4) */ export const BOSS_DEATH = 0.35;
/** Fremde Zauber liegen unter den eigenen */ const ALLY = -5;
/** Einschläge fremder Helden zusammen höchstens dreimal je Sekunde */ const FOREIGN = [{ key: 'foreign_imp', every: 1 / 3 }];

export function combatCues(e: SimEvent, g: GameSession, play: (c: Cue) => void) {
  const me = g.localId, actor = (id: number): Actor | undefined => g.state.actors.find((a) => a.id === id);
  const cue = (name: string, bus: BusName, prio: Prio, at?: Point, o: Partial<Cue> = {}) => play({ name, bus, prio, at: at && { x: at.x, z: at.z }, ...o });
  switch (e.type) {
    case 'hit': {
      if (e.dot) break; if (e.dstId === me) { cue(e.blocked ? 'block' : 'hurt', 'own', PRIO.key, undefined, e.heavy ? { db: 3 } : {}); break; }
      const t = actor(e.dstId), f = t?.kind === 'enemy' && !t.boss ? familyOf(t) : null, element = { fallback: ELEMENT_SOUND[e.element] };
      if (e.srcId === me) {
        if (e.crit) cue('crit', 'own', LOUD, e); cue(e.heavy ? 'hit_heavy' : e.blocked || f === 'knight' ? 'hit_metal' : 'hit', 'own', LOUD, e, e.heavy ? { send: 0.8 } : {});
        if (e.element !== 'physical') cue(impactSound(e.element), 'own', N, e, element);
      } else if (t && ours(t)) cue('hit', 'foe', PRIO.back, e, { db: -8 }); // ein Gegner trifft den Partner
      else { cue(e.heavy ? 'pt_heavy' : 'pt_light', 'ally', N, e, { fallback: 'hit' }); if (e.element !== 'physical') cue(impactSound(e.element), 'ally', PRIO.back, e, { ...element, limits: FOREIGN }); }
      if (f) cue(`en_${f}_hurt`, 'foe', PRIO.back, e, { limits: [{ key: 'hurt', every: 0.25 }, { key: `hurt:${e.dstId}`, calm: 0.8 }] }); break;
    }
    case 'cast': {
      const a = actor(e.actorId), d = Abilities.find(e.ability); if (!a || !d) break;
      if (e.phase === 'windup') {
        if (a.kind !== 'enemy') break; if (d.unblockable) cue('warn', 'danger', PRIO.key, a);
        const f = a.boss ? null : familyOf(a); if (f) cue(`en_${f}_attack`, 'foe', N, a); break;
      }
      const s = castSound(d), own = a.id === me, bus: BusName = own ? 'own' : a.boss ? 'boss' : a.kind === 'enemy' ? 'foe' : 'ally', big = d.slot !== 'light';
      cue(s.name, bus, own || a.boss ? LOUD : big ? N : PRIO.back, a, { rate: a.boss && !s.name.startsWith('ab_') ? 0.75 : 1, fallback: s.fallback, db: bus === 'ally' ? ALLY : 0, ...(own && big ? { send: 0.8 } : {}) }); break;
    }
    case 'heal': if (e.amount >= 5) cue('heal', e.dstId === me ? 'own' : 'ally', N, actor(e.dstId), { db: e.dstId === me ? 0 : -4, limits: [{ key: `heal:${e.dstId}`, every: 1 }] }); break;
    case 'parry': { const mine = e.srcId === me || e.dstId === me; cue('parry', mine ? 'own' : 'ally', mine ? PRIO.key : N, e, { send: 0.3, db: mine ? 0 : -9 }); break; }
    case 'dodge': { const mine = e.actorId === me; cue('dodge', mine ? 'own' : 'ally', mine ? LOUD : PRIO.back, actor(e.actorId), { db: mine ? 0 : -6 }); break; }
    case 'stagger': { const a = actor(e.actorId); cue('stagger', a?.boss ? 'boss' : 'foe', LOUD, a, a?.boss ? { rate: 0.75, db: 3 } : { limits: [{ key: 'stagger', every: 0.25 }] }); break; }
    case 'death': {
      if (e.boss) { cue(`boss_${e.defId}_death`, 'boss', PRIO.key, undefined, { fallback: 'roar', when: BOSS_DEATH }); break; }
      const f = e.kind === 'enemy' ? familyOf(e) : null; cue(f ? `en_${f}_death` : 'death', 'foe', N, e, { fallback: 'death' }); break;
    }
    case 'downed': if (e.actorId === me) cue('down_self', 'own', PRIO.key, undefined, { fallback: 'downed' }); else cue('down_ally', 'danger', PRIO.key, undefined, { fallback: 'downed' }); break;
    case 'revived': cue('revive', 'own', LOUD); break;
    case 'spawn': if (e.look !== 'none') cue('spawn', 'foe', N, actor(e.actorId)); break;
    case 'fx': {
      const s = FX_SOUND[e.fx]; if (s) { cue(s[0], s[3], s[2], e, { db: s[1], fallback: s[4], send: s[2] === LOUD ? 1 : 0.6 }); break; } if (e.fx.startsWith('break_')) break; // Welt
      if (/slam|shock/.test(e.fx)) cue('slam', 'foe', N, e, { db: -2 }); else if (/explo/.test(e.fx)) cue(impactSound(e.element), 'foe', N, e, { db: 3, fallback: ELEMENT_SOUND[e.element] });
      else if (e.fx.startsWith('impact_')) cue(impactSound(e.element), 'ally', PRIO.back, e, { db: -3, fallback: ELEMENT_SOUND[e.element], limits: FOREIGN }); break;
    }
    case 'synergy': { const mine = e.byId === me || e.withId === me; cue('synergy', mine ? 'own' : 'ally', LOUD, e, { send: 0.8, db: mine ? 0 : -4 }); break; }
    case 'bossIntro': cue(`boss_${e.bossId}_roar`, 'boss', PRIO.key, undefined, { fallback: 'roar' }); break;
    case 'bossPhase': cue(`boss_${e.bossId}_phase`, 'boss', PRIO.key, undefined, { fallback: 'roar' }); break;
  }
}

/** Wie nah ein Angriff sein muss, damit er mir gilt */ const MINE = 7;
/** Was der Kampf an der Mischung verschiebt (docs/SOUNDDESIGN.md, 5.4) */
export function combatDucks(e: SimEvent, g: GameSession, duck: Ducking) {
  const me = g.localId, actor = (id: number) => g.state.actors.find((a) => a.id === id);
  switch (e.type) {
    case 'hit': if (e.dot) break; if (e.dstId === me) { if (e.heavy && !e.blocked) duck.trigger('heavyHurt'); } else if (e.srcId === me && e.heavy) duck.trigger('heavyHit'); break;
    case 'parry': if (e.srcId === me || e.dstId === me) duck.trigger('parry'); break;
    case 'cast': {
      const a = actor(e.actorId), d = Abilities.find(e.ability), h = actor(me); if (!a || !d) break;
      if (e.phase === 'active') { if (a.id === me && d.slot === 'ultimate') duck.trigger('ultimate', 0.5); }
      else if (a.kind === 'enemy' && d.unblockable && h && Math.hypot(a.x - h.x, a.z - h.z) < MINE + (a.boss ? 6 : 0)) duck.trigger('danger', Math.min(2, d.windup)); break;
    }
    case 'bossIntro': case 'bossPhase': duck.trigger('bossCall'); break;
  }
}
