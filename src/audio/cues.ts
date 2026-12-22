import type { GameSession } from '../contracts/app';
import type { Element, Rarity } from '../contracts/ids';
import type { Actor, InteractableKind, SimEvent } from '../contracts/sim';
import { Abilities, Enemies } from '../sim/registry';
import { MANIFEST } from './manifest';
import { PRIO, type Cue, type Prio } from './player';

/** Übersetzt Ereignisse der Simulation in Klangaufträge. Kennt weder AudioContext noch Dateien, nur Namen. */
export const ELEMENT_SOUND: Record<Element, string> = { physical: 'swing_heavy', fire: 'fire', ice: 'ice', lightning: 'lightning', shadow: 'shadow', arcane: 'arcane', poison: 'poison', spirit: 'spirit' };
export const impactSound = (e: Element) => (e === 'physical' ? 'hit' : `imp_${e}`);
/** Fähigkeiten, die den Klang einer anderen verwenden */
export const ABILITY_ALIAS: Record<string, string> = { hs_mistrun: 'hs_charge', hs_stampede: 'hs_charge', eh_echo_guardian: 'fg_wave' };
const LOUD = PRIO.own, N = PRIO.normal;
/** Effekte mit eigenem Klang: Name, Lautstärke, Vorrang, Ersatz */
export const FX_SOUND: Record<string, [name: string, vol: number, prio: Prio, fallback?: string]> = {
  eclipse_nova: ['eclipse_blast', 1, LOUD, 'ult'], eclipse_burst: ['eclipse_blast', 0.8, LOUD, 'ult'], meteor_impact: ['meteor_impact', 1, LOUD, 'slam'], heart_collapse: ['heart_collapse', 1, LOUD, 'ult'],
  lightning_strike: ['lightning_strike', 1, LOUD, 'lightning'], syn_thunderstorm: ['lightning_strike', 1, LOUD, 'lightning'], flood_burst: ['flood_burst', 1, LOUD, 'ice'], water_burst: ['flood_burst', 0.8, LOUD, 'ice'],
  shield_break: ['shield_break', 1, LOUD, 'stagger'], wall_crash: ['wall_crash', 1, LOUD, 'slam'], thorn_snare: ['wall_crash', 0.8, LOUD, 'slam'], wall_crumble: ['wall_crumble', 1, N, 'gate'],
  forge_slam: ['boss_ash_tyrant_hammer', 1, LOUD, 'slam'], forge_strike: ['boss_ash_tyrant_hammer', 0.9, LOUD, 'slam'], judgement_leap: ['slam', 1, N], syn_landslide: ['slam', 1, N],
  ignition: ['imp_fire', 1, N, 'fire'], white_heat_nova: ['imp_fire', 1.4, LOUD, 'fire'], syn_steam_burst: ['imp_fire', 1, N, 'fire'], syn_firestorm: ['imp_fire', 1.2, N, 'fire'],
  syn_shatter: ['imp_ice', 1, N, 'ice'], absolute_zero: ['imp_ice', 1.5, LOUD, 'ice'], water_wave: ['imp_ice', 1, N, 'ice'], syn_overload: ['imp_lightning', 1, N, 'lightning'], syn_soulstorm: ['imp_lightning', 1, N, 'lightning'],
  void_implosion: ['imp_shadow', 1.4, N, 'shadow'], snare_burst: ['imp_shadow', 1, N, 'shadow'], dance_finale: ['imp_shadow', 1.5, LOUD, 'shadow'], syn_shadowburn: ['imp_shadow', 1, N, 'shadow'], syn_collapse: ['imp_shadow', 1.2, N, 'shadow'],
  phase_burst: ['imp_arcane', 1, N, 'arcane'], syn_charged_bulwark: ['imp_arcane', 1, N, 'arcane'], plague_burst: ['imp_poison', 1.2, N, 'poison'], syn_toxic_blast: ['imp_poison', 1, N, 'poison'],
  spirit_arrival: ['imp_spirit', 1, N, 'spirit'], soul_exchange: ['imp_spirit', 1, N, 'spirit'], syn_blood_rite: ['imp_spirit', 1, N, 'spirit'], syn_soul_harvest: ['imp_spirit', 1, N, 'spirit'],
  rest: ['fire', 0.8, N], potion: ['potion', 1, N, 'heal'], trade: ['trade', 1, N, 'gold'], seal_break: ['seal_break', 1, LOUD, 'gate'], seal_complete: ['seal_break', 0.6, N, 'shrine'],
};
export const LOOT_SOUND: Record<Rarity, string> = { common: 'item', uncommon: 'item', rare: 'item_rare', epic: 'item_epic', legendary: 'legendary', mythic: 'item_mythic' };
/** null = still, weil Bild oder Dialog schon einen Klang mitbringt; nicht genannte Arten klingen wie ein Fundstück */
export const USE_SOUND: Partial<Record<InteractableKind, string | null>> = { chest: 'chest', exit_portal: 'portal', shrine: 'shrine', cursed_shrine: 'shrine', blood_altar: 'shrine', lost_soul: 'shrine', lore: 'shrine', npc: null, building: null, breakable: null };
/** Rufe je Gegnerfamilie; Übungspuppen schweigen */
export const FAMILIES = ['lost', 'beast', 'knight', 'caster', 'demon', 'giant'];

const has = (n: string) => !!MANIFEST.sfx[n]?.length;
const familyOf = (a: { defId: string } | undefined) => { const f = a && Enemies.find(a.defId)?.family; return f && FAMILIES.includes(f) ? f : null; };

/** Klang einer Fähigkeit: eigene Datei, sonst Waffe, sonst allgemein nach Art und Element. */
export function castSound(d: { id: string; slot: string; anim: string; element: Element }): { name: string; fallback: string } {
  const general = d.slot === 'ultimate' ? 'ult' : d.anim === 'bow' ? 'bow' : d.slot === 'light' ? (d.element === 'physical' ? 'swing_light' : ELEMENT_SOUND[d.element]) : d.slot === 'heavy' ? 'swing_heavy' : d.anim === 'roar' ? 'roar' : d.anim === 'slam' ? 'slam' : ELEMENT_SOUND[d.element];
  const own = `ab_${ABILITY_ALIAS[d.id] ?? d.id}`; if (has(own)) return { name: own, fallback: general };
  const w = d.slot === 'light' ? /^(.+)_l\d+$/.exec(d.id)?.[1] : null; return { name: w && has(`wp_${w}`) ? `wp_${w}` : general, fallback: general };
}

export function cuesFor(e: SimEvent, g: GameSession, play: (c: Cue) => void) {
  const me = g.localId, actor = (id: number): Actor | undefined => g.state.actors.find((a) => a.id === id);
  const cue = (name: string, vol: number, prio: Prio, at?: { x: number; z: number }, o: Partial<Cue> = {}) => play({ name, vol, prio, at: at && { x: at.x, z: at.z }, ...o });
  switch (e.type) {
    case 'hit': {
      if (e.dot) break; if (e.dstId === me) { cue(e.blocked ? 'block' : 'hurt', 1, PRIO.key); break; }
      const own = e.srcId === me, k = own ? 1 : 0.6, prio = own ? PRIO.own : N, t = actor(e.dstId), f = t?.kind === 'enemy' && !t.boss ? familyOf(t) : null;
      if (e.crit) cue('crit', k, prio, e); cue(e.heavy ? 'hit_heavy' : e.blocked || f === 'knight' ? 'hit_metal' : 'hit', k, prio, e);
      if (e.element !== 'physical') cue(impactSound(e.element), k * 0.7, own ? N : PRIO.back, e, { fallback: ELEMENT_SOUND[e.element] });
      if (f && Math.random() < 0.35) cue(`en_${f}_hurt`, 1, PRIO.back, e); break;
    }
    case 'cast': {
      const a = actor(e.actorId), d = Abilities.find(e.ability); if (!a || !d) break; const own = a.id === me;
      if (e.phase === 'windup') {
        if (a.kind !== 'enemy') break; if (d.unblockable) cue('warn', 1, PRIO.key, a);
        const f = a.boss ? null : familyOf(a); if (f) cue(`en_${f}_attack`, 1, N, a); break;
      }
      const s = castSound(d); cue(s.name, own ? 1 : 0.6, own || a.boss ? PRIO.own : d.slot === 'light' ? PRIO.back : N, a, { rate: a.boss && !s.name.startsWith('ab_') ? 0.75 : 1, fallback: s.fallback }); break;
    }
    case 'heal': if (e.amount >= 5) cue('heal', e.dstId === me ? 1 : 0.6, N, actor(e.dstId)); break;
    case 'parry': cue('parry', 1, e.srcId === me || e.dstId === me ? PRIO.key : N, e); break;
    case 'dodge': cue('dodge', e.actorId === me ? 1 : 0.5, e.actorId === me ? PRIO.own : PRIO.back, actor(e.actorId)); break;
    case 'stagger': { const a = actor(e.actorId); cue('stagger', 1, PRIO.own, a, { rate: a?.boss ? 0.75 : 1 }); break; }
    case 'death': {
      if (e.boss) { cue(`boss_${e.defId}_death`, 1, PRIO.key, undefined, { fallback: 'roar' }); break; }
      const f = e.kind === 'enemy' ? familyOf(e) : null; cue(f ? `en_${f}_death` : 'death', 1, N, e, { fallback: 'death' }); break;
    }
    case 'downed': cue('downed', e.actorId === me ? 1 : 0.8, PRIO.key); break; case 'revived': cue('revive', 1, PRIO.own); break;
    case 'spawn': if (e.look !== 'none') cue('spawn', 1, N, actor(e.actorId)); break;
    case 'fx': {
      const s = FX_SOUND[e.fx]; if (s) { cue(s[0], s[1], s[2], e, { fallback: s[3] }); break; } if (e.fx.startsWith('break_')) { cue('break_object', 1, N, e, { fallback: 'hit' }); break; }
      if (/slam|shock/.test(e.fx)) cue('slam', 0.8, N, e); else if (/explo|^impact_/.test(e.fx)) cue(impactSound(e.element), /explo/.test(e.fx) ? 1.2 : 0.5, e.fx.startsWith('impact_') ? PRIO.back : N, e, { fallback: ELEMENT_SOUND[e.element] }); break;
    }
    case 'synergy': cue('synergy', 1, PRIO.own, e); break;
    case 'bossIntro': cue(`boss_${e.bossId}_roar`, 1, PRIO.key, undefined, { fallback: 'roar' }); break; case 'bossPhase': cue(`boss_${e.bossId}_phase`, 1, PRIO.key, undefined, { fallback: 'roar' }); break;
    case 'dialog': if (e.playerId === me) cue('open', 1, N); break;
    case 'pickup': if (e.playerId === me) cue(e.kind === 'item' ? LOOT_SOUND[e.item?.rarity ?? 'common'] ?? 'item' : e.kind === 'resource' ? 'gold' : 'heal', 1, N, undefined, { fallback: 'item' }); break;
    case 'boon': if (e.playerId === me) cue('shrine', 1, N); break;
    case 'interact': { const n = USE_SOUND[e.kind]; if (n !== null) cue(n ?? 'item', 1, N, actor(e.actorId)); break; }
    case 'gate': cue('gate', 1, N); break; case 'ping': cue('success', 1, N); break;
    case 'denied': if (e.playerId === me && e.reason !== 'cooldown') cue('error', 0.8, N); break;
    case 'runEnd': cue(e.victory ? 'levelup' : 'downed', 1, PRIO.key); break;
  }
}
