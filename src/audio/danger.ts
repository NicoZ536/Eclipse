import { ownHits } from './stages';
import type { Actor, Shape, Zone } from '../contracts/sim';
import type { AbilityDef } from '../contracts/defs';
import { shapeHits } from '../sim/combat/shapes';
import { Abilities, Enemies } from '../sim/registry';
import { PRIO, type Desk, type Scene } from './desk';
import { MORNING_BEING, MORNING_CUES, MORNING_SIGNS } from './morning';
import { HUNT_CALM, HUNT_CUES, HUNT_SIGNS } from './hunts';
import { LIGHT_CALM, LIGHT_CUES, LIGHT_SIGNS } from './light';
import { CHAIN_CUES, CHAIN_SIGNS } from './chain';
import { SEA_BEING, SEA_CALM, SEA_CUES, SEA_SIGNS } from './sea';
import { UNDER_CALM, UNDER_CUES, UNDER_SIGNS } from './undercity';
import { distanceGain } from './space';

/**
 * Gefahrensprache (docs/SOUNDDESIGN.md, 2.2 und 3): Was droht, wer droht, wann es trifft.
 * Gelesen wird der Zustand, nicht das Ereignis: So hört der verbundene Client dasselbe, und Abbruch wie Verlangsamung fallen von selbst auf.
 */
export type Sign = 'dg_red' | 'dg_blade' | 'dg_ground' | 'dg_shot' | 'dg_magic' | 'dg_charge' | 'dg_fuse' | 'dg_pull' | 'dg_beam' | 'dg_call';
const table = (rows: Partial<Record<Sign, string>>): Record<string, Sign | null> => Object.fromEntries((Object.keys(rows) as Sign[]).flatMap((s) => rows[s]!.split(' ').map((id) => [id, s])));
/** Fähigkeit -> Zeichen; null = eigene Dramaturgie oder harmlos */
export const GEFAHR: Record<string, Sign | null> = {
  ...table({
    dg_red: 'gu_slam to_slam bw_smash bo_stomp sg_crack kw_kettle kw_stoke ck_judgement gl_slam sn_erupt hv_slam ed_staff co_slam at_hammer at_hammer_chain at_leap fg_overhead fg_rings eh_echo_tyrant wc_plant cs_hammer cs_hammer2',
    dg_blade: 'gu_swing gu_whirl ul_jab ul_sweep sm_staff sm_sweep to_swing to_shove bw_ladle bo_jab bo_swing sg_lash sg_whirl kw_poke kw_rake rw_wedge rw_crush ih_bite ih_pounce sn_claw wa_butt wt_grab gl_sweep hv_sweep hv_push ed_swing lost_claw lost_lunge ra_kick ck_cleave ck_bash co_sweep dr_slam dr_grab sh_slash sh_backstab sl_scratch sl_leap tb_bite ef_slash se_bite hs_gore hs_toss hs_kick fg_cleave fg_backswing at_sweep do_lash eh_lash rh_thrust rh_hook wc_thrust wc_bash hp_staff cs_back cm_lash cm_whirl',
    dg_ground: 'gu_throw ul_traps ul_pounce sm_wax sm_snuff sm_blackout to_weights bw_bucket bw_glaze bo_net sg_beat sg_links kw_embers wa_icicles we_threads hv_load hv_avalanche ed_icicles ed_sledge ed_storm co_quake tp_wave mw_mist as_pool ea_rifts dr_spew hs_hoof hs_roots fg_wave fg_pools do_geysers do_tide do_crosstide at_fissures at_ashrain at_hunt at_flood eh_thorns eh_rifts eh_fold eh_nova eh_echo_guardian eh_echo_oracle rh_snares rh_ravens wc_salvo wc_hunt hp_basins hp_surge hp_tide cs_lay cm_shackle cm_cage cm_clock cm_rain',
    dg_shot: 'bo_harpoon wa_bolt wa_volley gl_roll ed_embers ra_shot ra_volley tb_spikes co_boulder at_sparks',
    dg_magic: 'we_needle mw_bolt mw_hex tp_bolt ea_orb as_embers do_tears do_echo fg_crescent eh_spiral hp_lances',
    dg_charge: 'to_charge bw_slide bo_rush sg_drive kw_haul hv_plow tb_charge ef_dash hs_bound hs_charge hs_mistrun hs_stampede fg_shadowrush eh_echo_stag rh_rush',
    dg_fuse: 'ef_detonate', dg_pull: 'gu_chain ul_snare wt_sap wt_flare se_drain se_burst do_undertow cs_hook', dg_beam: 'ea_beam do_gaze eh_beams', dg_call: 'to_toll bw_pump ih_howl we_shell we_snuff ed_gather ed_hounds mw_call as_rally tp_mend tp_veil hs_call at_call wc_call hp_guard cs_mend',
  }),
  ...table(HUNT_SIGNS), ...table(LIGHT_SIGNS), ...table(CHAIN_SIGNS), ...table(SEA_SIGNS), ...table(MORNING_SIGNS), ...table(UNDER_SIGNS), ...Object.fromEntries([...HUNT_CALM, ...LIGHT_CALM, ...SEA_CALM, ...UNDER_CALM].map((id) => [id, null])),
  ul_back: null, sm_glide: null, ea_blink: null, sh_shadowstep: null, hs_vanish: null, fg_fade: null, fg_judgement: null, do_fade: null, do_mirrors: null, do_drown: null, at_forge: null, ed_lullaby: null, sn_dive: null, eh_dusk: null, eh_sealed: null, rh_flock: null,
};
/** Zeichen einer Fähigkeit; Unbekanntes warnt nach Blockbarkeit */
export const signOf = (d: Pick<AbilityDef, 'id' | 'unblockable'>): Sign | null => (d.id in GEFAHR ? GEFAHR[d.id]! : d.unblockable ? 'dg_red' : 'dg_blade');
/** Rituale und Bodenflächen ohne eigenen Treffer schlagen nicht beim Wirken zu, also gibt es dort kein „jetzt“. */
export const goOf = (d: AbilityDef): 'dg_red_go' | 'dg_blade_go' | null => {
  const s = signOf(d); if (!s || s === 'dg_call' || (s === 'dg_ground' && !d.hits?.length) || d.id === 'hs_bound') return null; return s === 'dg_red' || d.unblockable ? 'dg_red_go' : 'dg_blade_go';
};
/** Legt nur Flächen: Das Zeichen kommt mit der Fläche, dort wo sie erscheint. */ export const placed = (d: AbilityDef) => signOf(d) === 'dg_ground' && !d.hits?.length;
/** Trifft erst am Ende der Wirkphase (Landung) */ const LATE = new Set(['at_leap']);

/** Wesen hinter dem Angriff: leise unter dem Zeichen */
export const BEING: Record<string, string> = {
  ...SEA_BEING,
  ...MORNING_BEING,
  sol_pike: 'knight', sol_shield: 'knight', sol_crossbow: 'knight', sol_drum: 'knight', sol_medic: 'knight', sol_hook: 'knight', sol_sapper: 'giant', war_hound: 'beast',
  dune_walker: 'lost', sand_jackal: 'beast', glass_beetle: 'beast', mirror_bearer: 'lost', lamp_moth: 'beast', oil_carrier: 'lost', tomb_guard: 'giant', link_crawler: 'beast', link_mender: 'knight',
  cellar_dweller: 'lost', wall_listener: 'lost', tunnel_digger: 'lost', bell_bearer: 'lost', cave_bat: 'beast', beam_carrier: 'giant',
  rime_walker: 'lost', crown_archer: 'knight', frost_weaver: 'caster', warmth_thief: 'lost', glacier: 'giant', ice_hound: 'beast', snow_lurker: 'beast', lost: 'lost', ruin_archer: 'lost', drowned: 'drowned', cursed_knight: 'knight', mist_witch: 'caster', tide_priest: 'caster', ash_shaman: 'caster', eclipse_acolyte: 'caster', colossus: 'giant', thorn_beast: 'beast', ember_fiend: 'ember', shadow_hunter: 'shade', soul_eater: 'shade', shadeling: 'shade',
};
/** Boss: Ansage beim Ausholen, Schlag beim Wirken. Leer = das übernimmt eine Zone, ein fx oder bossClock.ts. */
export const BOSS_CUES: Record<string, [say: string, hit: string]> = {
  ...HUNT_CUES, ...LIGHT_CUES, ...CHAIN_CUES, ...SEA_CUES, ...MORNING_CUES, ...UNDER_CUES,
  bw_ladle: ['do_breath', 'swing_big'], bw_smash: ['do_breath', 'slam'], bw_bucket: ['do_breath', 'flood_burst'], bw_glaze: ['do_breath', 'swing_big'], bw_slide: ['do_breath', 'ab_hs_charge'], bw_pump: ['do_breath', 'flood_burst'],
  bo_jab: ['fg_draw', 'swing_big'], bo_swing: ['fg_draw', 'swing_big'], bo_harpoon: ['fg_draw', ''], bo_stomp: ['fg_draw', 'slam'], bo_rush: ['fg_draw', 'ab_hs_charge'], bo_net: ['fg_draw', 'swing_big'],
  sg_lash: ['at_lift', 'swing_big'], sg_whirl: ['at_lift', 'swing_big'], sg_crack: ['at_lift', 'slam'], sg_drive: ['at_lift', 'ab_hs_charge'], sg_beat: ['at_lift', ''], sg_links: ['at_lift', 'at_blow'],
  kw_poke: ['at_lift', 'swing_big'], kw_rake: ['at_lift', 'swing_big'], kw_kettle: ['at_lift', 'at_blow'], kw_embers: ['at_lift', 'at_spark'], kw_haul: ['at_lift', 'ab_hs_charge'], kw_stoke: ['at_lift', 'at_blow'],
  gu_swing: ['fg_draw', 'swing_big'], gu_chain: ['fg_draw', 'swing_big'], gu_slam: ['fg_draw', 'slam'], gu_whirl: ['fg_draw', 'swing_big'], gu_throw: ['fg_draw', 'swing_big'],
  ul_jab: ['hs_gore_w', 'swing_big'], ul_sweep: ['hs_gore_w', 'swing_big'], ul_snare: ['hs_gore_w', 'swing_big'], ul_traps: ['hs_gore_w', 'swing_big'], ul_pounce: ['hs_hoof_w', 'hs_leap'], ul_back: ['', 'hs_leap'],
  sm_staff: ['do_breath', 'swing_big'], sm_sweep: ['do_breath', 'swing_big'], sm_snuff: ['do_breath', ''], sm_wax: ['do_breath', 'swing_big'], sm_glide: ['do_fade_out', ''], sm_blackout: ['do_breath', 'slam'],
  to_swing: ['fg_draw', 'swing_big'], to_shove: ['fg_draw', 'swing_big'], to_slam: ['fg_draw', 'slam'], to_charge: ['fg_draw', 'ab_hs_charge'], to_weights: ['fg_draw', ''], to_toll: ['fg_draw', 'swing_big'],
  hv_sweep: ['fg_draw', 'swing_big'], hv_push: ['fg_draw', 'swing_big'], hv_plow: ['fg_draw', 'ab_hs_charge'], hv_slam: ['fg_draw', 'slam'], hv_load: ['fg_draw', 'swing_big'], hv_avalanche: ['fg_draw', 'slam'],
  ed_swing: ['do_breath', 'swing_big'], ed_staff: ['do_breath', 'slam'], ed_icicles: ['do_breath', ''], ed_embers: ['do_breath', 'at_spark'], ed_gather: ['do_breath', 'do_mirror_on'], ed_storm: ['do_breath', 'flood_burst'], ed_sledge: ['do_breath', ''], ed_hounds: ['do_breath', 'hs_call2'], ed_lullaby: ['do_drown_up', ''],
  hs_gore: ['hs_gore_w', 'hs_antler'], hs_toss: ['hs_gore_w', 'hs_antler'], hs_kick: ['hs_hoof_w', 'hs_antler'], hs_hoof: ['hs_hoof_w', 'slam'], hs_bound: ['hs_hoof_w', 'hs_leap'], hs_charge: ['hs_gore_w', 'ab_hs_charge'], hs_mistrun: ['hs_gore_w', 'ab_hs_charge'], hs_stampede: ['hs_gore_w', 'ab_hs_charge'], hs_roots: ['hs_hoof_w', 'hs_root_plant'], hs_call: ['', 'hs_call2'], hs_vanish: ['hs_vanish_w', 'hs_vanish2'],
  fg_cleave: ['fg_draw', 'fg_cut'], fg_backswing: ['fg_draw', 'fg_cut'], fg_overhead: ['fg_draw', 'fg_ring'], fg_wave: ['fg_draw', 'ab_fg_wave'], fg_shadowrush: ['fg_draw', 'fg_rush'], fg_pools: ['fg_draw', ''], fg_rings: ['fg_draw', 'fg_ring'], fg_crescent: ['fg_draw', 'fg_cut'], fg_fade: ['fg_fade_out', ''], fg_judgement: ['fg_ring', ''],
  do_tears: ['do_breath', ''], do_lash: ['do_breath', 'do_whip'], do_geysers: ['do_breath', ''], do_tide: ['do_breath', ''], do_crosstide: ['do_breath', ''], do_undertow: ['do_breath', 'flood_burst'], do_gaze: ['do_breath', ''], do_fade: ['do_fade_out', ''], do_mirrors: ['do_breath', 'do_mirror_on'], do_drown: ['do_drown_up', ''],
  at_hammer: ['at_lift', 'at_blow'], at_hammer_chain: ['at_lift', 'at_blow'], at_sweep: ['at_lift', 'swing_big'], at_sparks: ['at_lift', 'at_spark'], at_leap: ['at_lift', 'at_leap_up'], at_fissures: ['at_lift', 'at_blow'], at_ashrain: ['at_lift', 'at_rain_start'], at_call: ['at_lift', 'boss_ash_tyrant_roar'], at_hunt: ['at_lift', 'at_blow'], at_flood: ['at_lift', 'at_flood_go'], at_forge: ['at_forge_start', ''],
  eh_lash: ['eh_draw', 'eh_lash2'], eh_thorns: ['eh_draw', 'eh_lash2'], eh_nova: ['eh_draw', 'eh_nova2'], eh_spiral: ['eh_draw', 'eh_nova2'], eh_rifts: ['eh_draw', 'eh_rift'], eh_fold: ['eh_draw', 'eh_fold2'], eh_beams: ['eh_draw', 'ab_eh_beams'], eh_dusk: ['eh_dusk_w', 'ab_eh_dusk'], eh_sealed: ['eh_seal_start', ''],
  eh_echo_stag: ['eh_echo', 'ab_hs_charge'], eh_echo_guardian: ['eh_echo', 'ab_fg_wave'], eh_echo_oracle: ['eh_echo', ''], eh_echo_tyrant: ['eh_echo', ''],
};
/** Wie ein Bossklang gespielt wird, wenn nicht wie im Verzeichnis. `more`: weitere Schichten auf demselben Schlag */
export interface How { /** Ansage schwillt an und endet mit dem Ausholen */ swell?: boolean; db?: number; rate?: number; take?: number; when?: number; end?: number; reverse?: boolean }
export const BOSS_HOW: Record<string, { say?: How; hit?: How; more?: (How & { name: string })[] }> = {
  // Verschwinden, Schritt und Finsternis laufen auf den Augenblick des Wirkens zu
  hs_vanish: { say: { swell: true } }, fg_fade: { say: { swell: true } }, do_fade: { say: { swell: true } }, eh_dusk: { say: { swell: true } }, fg_judgement: { say: { rate: 0.7 } },
  at_sweep: { hit: { rate: 0.8, db: 7 } }, /* der Schlag auf den Boden, darunter bricht der Fels */ at_fissures: { hit: { rate: 0.9, db: -3 }, more: [{ name: 'at_crack', db: -4 }] }, at_hunt: { hit: { rate: 0.9, db: -3 }, more: [{ name: 'at_crack', db: -4 }] },
  at_call: { hit: { db: -7, rate: 0.95 } },
  eh_rifts: { hit: { rate: 0.65, db: 4 } }, /* je Erinnerung ihr eigener Ton, damit man sie auseinanderhält */ eh_echo_stag: { say: { take: 0 } }, eh_echo_guardian: { say: { take: 1 } }, eh_echo_oracle: { say: { take: 2 } }, eh_echo_tyrant: { say: { take: 3 } },
};
/** Schlag kleiner Gegner, fällt auf das Wirken */
export const strikeOf = (defId: string): string | null => { const b = BEING[defId], f = Enemies.find(defId)?.family; return b === 'drowned' ? 'fa_drowned' : b === 'ember' ? 'fa_ember' : b && f ? `en_${f}_attack` : null; };

/** So nah betrifft mich, was anderen gilt */ const CLOSE = 6;
const LEVEL = { mine: 0, near: -8, far: -8, zone: -5, minor: -5 } as const; /** dB für jede Ansage, die zu einer laufenden dazukommt: Das Gewirr soll nicht lauter werden als das Einzelne. */ const CROWD = -3;
/** Höchstens so viele Ansagen zugleich, davon gleiche */ const MANY = 3, ALIKE = 2;
/** Ansage lohnt nur mit so viel Rest */ const WORTH = 0.18;
/** Länge des „jetzt“ und Vorlauf der Planung */ export const GO_LEN = { dg_red_go: 0.28, dg_blade_go: 0.2 } as const; const LEAD = 0.05;
/** Erst ab dieser Abweichung wird nachgestimmt */ const DRIFT = 0.018;
/** Je Leger höchstens eine Flächenwarnung in so vielen s */ const ZONE_GAP = 0.6;

const slowed = (a: Actor) => { let k = 1; for (const s of a.statuses) { if (s.id === 'chill') k *= 0.85; else if (s.id === 'haste') k *= 1.12; } return k; };
/** Entfernung bis `x/z` in dB, wieder aufgeholt: Was mir gilt, klingt überall gleich laut. */
const nearer = (d: number) => Math.min(8, -20 * Math.log10(Math.max(0.05, distanceGain(d)))) + (d > 10 ? 2 : 0);
/** Verteilt sich suchend auf alle Helden: gilt jedem */ const SPRAY = new Set(['do_tears']);
/** Der Ausgang des Angriffs trifft diesen Punkt */
export function threatens(d: AbilityDef, a: Actor, me: Actor): boolean {
  const act = a.action!; if ((act.targetId === me.id && signOf(d) !== 'dg_call') || SPRAY.has(d.id)) return true; const r = me.radius + 0.4, one = (s: Shape) => shapeHits(s, a.x, a.z, a.facing, me.x, me.z, r);
  if (d.telegraph) return one(d.telegraph); if (d.hits) for (const h of d.hits) if (one(h.shape)) return true; return false;
}
/** Steht dieser Held, wo der Sprung landet? */
const lands = (s: Scene, owner: number, me: Actor) => s.g.state.zones.some((z) => z.look === 'leap_landing' && z.ownerId === owner && shapeHits(z.shape, z.x, z.z, z.rot, me.x, me.z, me.radius));
interface Alarm { owner: number; id: string; ability: string; t: number; sign: Sign; /** gilt mir */ mine: boolean; /** Zeichen, das einem anderen weichen musste */ lost: string; /** Rest bis zum Wirken in s */ left: number; db: number; /** erklingt */ on: boolean; /** Uhrzeit, auf der das „jetzt“ endet; 0 = noch nicht bestellt */ due: number; seen: number; lead: string; go: ReturnType<typeof goOf>; x: number; z: number; gap: number; being: string; boss: boolean }

export class Danger {
  private alarms = new Map<number, Alarm>(); private zones = new Map<number, number>(); private laid = new Map<number, number>(); private frame = 0; private wait: Alarm[] = [];
  reset() { this.alarms.clear(); this.zones.clear(); this.laid.clear(); }
  rest(desk: Desk) { for (const l of this.alarms.values()) this.drop(l, desk); this.alarms.clear(); desk.duck.hold('danger', false); }
  update(s: Scene, desk: Desk) {
    const me = s.me, frame = ++this.frame; let threat = false;
    for (const a of s.g.state.actors) {
      const act = a.action; if (a.team !== 'foes' || !act || a.dead) continue; const late = LATE.has(act.id); if (act.phase !== 'windup' && !(late && act.phase === 'active')) continue;
      const d = Abilities.find(act.id); if (!d) continue; const minor = a.kind === 'summon'; if (minor && !GEFAHR[act.id]) continue; /* Spiegelbilder melden sich leiser und ohne „jetzt“ */ let l = this.alarms.get(a.id);
      if (l && (l.ability !== act.id || act.t < l.t - 0.2)) { this.drop(l, desk); l = undefined; }
      const sign = signOf(d), say = l ? '' : a.boss ? BOSS_CUES[act.id]?.[0] ?? '' : BEING[a.defId] ? `fw_${BEING[a.defId]}` : '';
      if (!l) { if (!sign && !say) continue; this.alarms.set(a.id, (l = { owner: a.id, id: `dg:${a.id}`, ability: act.id, t: act.t, sign: sign ?? 'dg_call', mine: false, lost: '', left: 0, db: 0, on: false, due: 0, seen: frame, lead: !sign || placed(d) ? '' : sign, go: minor ? null : goOf(d), x: 0, z: 0, gap: 0, being: say, boss: !!a.boss })); }
      l.t = act.t; l.seen = frame; l.left = Math.max(0, (act.windup + (late ? act.active : 0) - act.t) / slowed(a)); l.x = a.x; l.z = a.z;
      l.gap = me ? Math.hypot(a.x - me.x, a.z - me.z) : 0; l.mine = !!me && !me.dead && (threatens(d, a, me) || (late && act.phase === 'active' && lands(s, a.id, me)));
      // Galt er beim Ausholen einem anderen und nun mir: Laufendes auf vollen Pegel, Verdrängtes meldet sich neu
      const full = LEVEL.mine + (minor ? LEVEL.minor : 0); if (l.mine && l.on && l.db < full) { const db = full + nearer(l.gap); if (l.lost && l.left > WORTH) { l.lead = l.lost; l.lost = l.being = ''; l.on = false; } desk.lift?.(l.id, db - l.db); l.db = db; }
      if (l.mine) { if (l.lead) threat = true; if (l.go) this.call(l, s, desk); }
      if (!l.on && l.left > WORTH) { const loud = l.mine || l.gap < CLOSE || l.boss || l.sign === 'dg_red'; if (loud) { l.db = l.mine ? LEVEL.mine + nearer(l.gap) : l.gap < CLOSE ? LEVEL.near : LEVEL.far; if (minor) l.db += LEVEL.minor; this.wait.push(l); } }
    }
    for (const l of this.alarms.values()) if (l.seen !== frame) { const id = l.owner; this.alarms.delete(id); const a = s.g.state.actors.find((x) => x.id === id), done = a && !a.dead && a.action?.id === l.ability; if (!done && l.left > 0.04) this.drop(l, desk); }
    if (this.wait.length) { this.wait.sort((a, b) => +b.mine - +a.mine || a.left - b.left); for (const l of this.wait) this.say(l, desk); this.wait.length = 0; }
    this.ground(s, desk); desk.duck.hold('danger', threat);
  }
  /** Zeichen und Wesen beim Ausholen; ist alles belegt, weicht nur, was mir nicht gilt. */
  private say(l: Alarm, desk: Desk) {
    if (l.lead) {
      let many = 0, alike = 0, weak: Alarm | null = null; for (const o of this.alarms.values()) { if (!o.on || !o.lead) continue; many++; if (o.sign === l.sign) alike++; if (!o.mine && (!weak || o.left > weak.left)) weak = o; }
      if (many >= MANY || alike >= ALIKE) { if (!l.mine || !weak || (many < MANY && weak.sign !== l.sign)) return; desk.stop(weak.id, 0.05); weak.lost = weak.lead; weak.lead = ''; }
      desk.play({ name: l.lead, bus: 'danger', prio: PRIO.key, at: { x: l.x, z: l.z }, db: l.db + (many ? CROWD : 0), id: l.id, len: l.left, limits: [] });
    }
    l.on = true; if (!l.being) return; const how = l.boss ? BOSS_HOW[l.ability]?.say : undefined; desk.play({ name: l.being, bus: l.boss ? 'boss' : 'foe', prio: l.boss ? PRIO.own : PRIO.normal, at: { x: l.x, z: l.z }, id: l.id, limits: l.boss ? [] : FEW, ...how, ...(how?.swell ? { end: l.left } : undefined), db: (how?.swell ? Math.max(0, Math.min(l.db, 4)) : Math.min(l.db, 4)) + (how?.db ?? 0) });
  }
  /** „Jetzt“: endet genau auf dem Wirken. Spät bestellt, damit Abbruch und Unterkühlung nichts Falsches hinterlassen; danach wird nachgestimmt. */
  private call(l: Alarm, s: Scene, desk: Desk) {
    const go = l.go!, id = `${l.id}:go`;
    if (!l.due) { if (l.left > GO_LEN[go] + LEAD || l.left < 0.03) return; l.due = s.now + l.left; desk.play({ name: go, bus: 'danger', prio: PRIO.key, at: { x: l.x, z: l.z }, db: nearer(l.gap), id, end: l.left, limits: go === 'dg_red_go' ? RED : BLADE }); if (go === 'dg_red_go') desk.duck.trigger('dangerGo', undefined, Math.max(0, l.left - GO_LEN[go])); }
    else if (Math.abs(s.now + l.left - l.due) > DRIFT && l.left > 0.03) { l.due = s.now + l.left; desk.retime(id, l.left); }
  }
  private drop(l: Alarm, desk: Desk) { desk.stop(l.id, 0.05); desk.stop(`${l.id}:go`, 0.05); }
  /** Gegnerische Flächen mit Vorwarnzeit: Die nächste je Leger meldet sich, wo sie liegt. */
  private ground(s: Scene, desk: Desk) {
    const me = s.me; if (!me) return; let best: Zone | null = null, gap = CLOSE;
    for (const z of s.g.state.zones) {
      if (z.team !== 'foes' || z.arm < 0.35 || this.zones.has(z.id)) continue; this.zones.set(z.id, s.now); if (z.t > 0.3) continue; if (s.now - (this.laid.get(z.ownerId) ?? -9) < ZONE_GAP) continue;
      const inside = shapeHits(z.shape, z.x, z.z, z.rot, me.x, me.z, me.radius), d = inside ? -1 : edge(z, me); if (d < gap) { gap = d; best = z; }
    }
    if (this.zones.size > 300) for (const [id, t] of this.zones) if (s.now - t > 20) this.zones.delete(id);
    if (!best) return; this.laid.set(best.ownerId, s.now); const inside = gap < 0, fuse = FUSES.has(best.look), left = best.arm - best.t, at = inside && best.tags.includes('global') ? undefined : { x: best.x, z: best.z };
    desk.play({ name: fuse ? 'dg_fuse' : 'dg_ground', bus: 'danger', prio: PRIO.key, at, db: inside ? (at ? nearer(Math.hypot(best.x - me.x, best.z - me.z)) : 0) : LEVEL.zone, id: `dz:${best.id}`, len: left + 0.1, limits: GROUND });
  }
}
/** Zünder: ticken, statt zu reißen */ export const FUSES = new Set(['volatile', 'crystal_mine']);
/** Abstand zum Rand einer Fläche, grob */
const edge = (z: Zone, a: Actor) => { const d = Math.hypot(z.x - a.x, z.z - a.z), s = z.shape; return s.k === 'circle' || s.k === 'ring' || s.k === 'cone' ? Math.max(0, d - s.r) : Math.max(0, Math.min(d, Math.hypot(z.x + Math.sin(z.rot) * s.l * 0.5 - a.x, z.z + Math.cos(z.rot) * s.l * 0.5 - a.z) - s.l * 0.5)); };
const FEW = [{ key: 'being', every: 0.2 }], RED = [{ key: 'red_go', every: 0.1 }], BLADE = [{ key: 'blade_go', every: 0.1 }], GROUND = [{ key: 'dg_ground', every: 0.18 }];
// Etappen: eigene Klänge statt der Leihgaben (stages.ts)
ownHits(BOSS_CUES);
