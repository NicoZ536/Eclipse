import { ownFx } from './stages';
import type { GameSession, UiSound } from '../contracts/app';
import type { BossId, Rarity, RegionId } from '../contracts/ids';
import type { Gate, InteractableKind, SimEvent } from '../contracts/sim';
import { PRIO, type BusName, type Cue, type Point, type Prio } from './desk';
import { byKin } from './wardens';

/** Aufheben ist leiser als der Fund */ const TAKE = -3;
/** Welt, Beute und Oberfläche: Ereignisse der Simulation -> Klangaufträge. */
export const LOOT_SOUND: Record<Rarity, string> = { common: 'item', uncommon: 'item', rare: 'item_rare', epic: 'item_epic', legendary: 'legendary', mythic: 'item_mythic' };
/** null = still, weil Bild, Effekt oder Dialog schon einen Klang mitbringt */
export const USE_SOUND: Record<InteractableKind, string | null> = {
  harbor: null, beat: null, boat: 'lever', landing: null, signal_fire: 'campfire_rest', flotsam: null, convoy: null,
  chest: 'chest', exit_portal: 'portal', lever: 'lever', lore: 'lore_read', sealed_gate: 'lore_read',
  shrine: null, cursed_shrine: null, blood_altar: null, path_altar: null, lost_soul: null, merchant: null, event: null, resource: null, campfire: null, secret_wall: null, rune_plate: null, npc: null, building: null, breakable: null, firebowl: null, crank: 'lever', stand_mirror: null, wind_stone: null, sun_cloth: null, sun_shutter: null, chime: null, tunnel: null, ice_door: null, quest: null, hunt_board: null, hunt_track: 'lore_read', hunt_camp: null, hunt_find: 'item', hold_ring: null, chain_bolt: 'lever', /* stumm, bis ihre eigenen Aufnahmen da sind (docs/AUDIO.md) */ cat: null, keepsake: 'lore_read',
};
/** Truhen nach Stufe; bis 2 die schlichte */ export const chestSound = (tier: number) => (tier >= 4 ? 'chest_t4' : tier === 3 ? 'chest_t3' : 'chest');
/** So lange nach dem Öffnen fliegt der Inhalt heraus, in s */ export const BURST = 0.25;
/** Abbau je Gebiet */ export const HARVEST: Record<RegionId, string> = { hub: 'harvest_wood', woods: 'harvest_wood', valtheris: 'harvest_stone', sanctum: 'harvest_pearl', ashlands: 'harvest_glass', citadel: 'harvest_stone', frostcrown: 'harvest_glass', lightsands: 'harvest_glass', skychain: 'harvest_stone', mistsea: 'harvest_pearl', morningland: 'harvest_glass', undercity: 'harvest_stone' };
/** Effekte der Welt: Name, dB, Ersatz, Tonhöhe */
export const WORLD_FX: Record<string, [name: string, db: number, fallback?: string, rate?: number]> = {
  wall_crumble: ['wall_crumble', 0], rest: ['campfire_rest', 0], potion: ['potion', 0, 'heal'], trade: ['trade', 0, 'coin_up'], seal_break: ['seal_break', 0],
  chest_open: ['chest_burst', 0], shrine_bless: ['shrine', 0], rune_on: ['rune_on', 0], rune_off: ['rune_off', 0], break_urn: ['break_urn', 0, 'break_object'], break_barrel: ['break_barrel', 0, 'break_object'], break_crate: ['break_object', 0],
  // Ereignisse
  curse_bind: ['curse_bind', 0], blood_rite: ['blood_rite', 0], soul_release: ['soul_release', 0, 'shrine'], wisp_touch: ['soul_release', -6, 'shrine', 1.25], soul_drain: ['blood_rite', -3, undefined, 0.88], chain_break: ['chain_break', 0, 'wall_crumble'], mirror_break: ['mirror_break', 0, 'break_object'], rift_close: ['rift_close', 0],
  scales_tip: ['scales_tip', 0], dice_win: ['dice', 0, undefined, 1.05], dice_lose: ['dice', 0, undefined, 0.92], wish: ['well_drop', 0], obelisk_right: ['rune_on', 2], obelisk_wrong: ['rune_fail', 0], vigil_done: ['campfire_rest', 2], echo_rest: ['campfire_rest', 0], cleanse: ['campfire_rest', -2, undefined, 1.12],
  oath: ['shrine', -3], steam: ['steam_hiss', -2, 'imp_fire'], bowl_lit: ['campfire_rest', 0], ice_break: ['mirror_break', 0, 'break_object'], howl: ['en_beast_attack', 3, undefined, 0.7], bowl_out: ['steam_hiss', 0, 'imp_fire'],
  // Wüste am Leuchtturm
  crank_turn: ['gate_portcullis_open', -4, 'lever', 1.15], mirror_turn: ['lever', -3, undefined, 1.25], stone_crack: ['wall_crumble', -7, 'break_object', 1.3], stone_break: ['wall_crumble', 0], oil_flare: ['imp_fire', 5, undefined, 0.8], path_gather: ['rune_on', 0, 'shrine', 0.8], path_turn: ['soul_release', 2, 'shrine'], home_bell: ['wk_knell', -2, 'shrine', 1.12],
  splash: ['step_water', 9, undefined, 0.75],
};
/** Runenplatten: vier Tonhöhen aus einer Datei (Pentatonik), damit man die Folge auch hört */ export const RUNE_RATE = [1, 1.122, 1.335, 1.498];
/** Namen aus der Oberfläche -> Klang und Ersatz */
export const UI_SOUND: Record<UiSound, [name: string, fallback?: string]> = {
  click: ['ui_tap'], hover: ['hover'], open: ['ui_panel_open'], close: ['ui_panel_close'], equip: ['equip'], error: ['ui_deny'], success: ['ui_confirm'], levelup: ['ui_talent', 'ui_confirm'], forge: ['forge', 'equip'], trade: ['trade', 'coin_up'],
  ui_tab: ['ui_tab', 'ui_tap'], ui_toggle_on: ['ui_toggle_on', 'ui_tap'], ui_toggle_off: ['ui_toggle_off', 'ui_tap'], ui_slide: ['ui_slide'], ui_map_open: ['ui_map_open', 'ui_panel_open'],
  ui_map_close: ['ui_map_close', 'ui_panel_close'], ui_open_smithy: ['ui_open_smithy', 'ui_panel_open'], ui_open_archive: ['ui_open_archive', 'ui_panel_open'], ui_open_sanctuary: ['ui_open_sanctuary', 'ui_panel_open'], ui_open_market: ['ui_open_market', 'ui_panel_open'],
  ui_open_training: ['ui_open_training', 'ui_panel_open'], ui_open_portal: ['ui_open_portal', 'ui_panel_open'], ui_attribute: ['ui_attribute', 'ui_tap'], ui_ability_learn: ['ui_ability_learn', 'ui_confirm'], ui_vow: ['ui_vow', 'ui_confirm'],
  ui_enhance: ['ui_enhance', 'forge'], ui_reforge: ['ui_reforge', 'forge'], ui_craft: ['ui_craft', 'forge'], ui_salvage: ['ui_salvage', 'ui_confirm'], ui_coin_pay: ['ui_coin_pay', 'trade'],
  ui_potion_slot: ['ui_potion_slot', 'equip'], ui_dialog_next: ['ui_dialog_next', 'ui_tap'], ui_join: ['ui_join', 'ui_confirm'], ui_leave: ['ui_leave', 'ui_panel_close'], ui_ready: ['ui_ready', 'ui_confirm'],
  ui_embark: ['ui_embark', 'ui_confirm'],
  ui_bag_open: ['ui_bag_open', 'ui_panel_open'], ui_bag_close: ['ui_bag_close', 'ui_panel_close'], ui_pick: ['ui_pick', 'ui_tap'], ui_wear_blade: ['ui_wear_blade', 'equip'], ui_wear_shaft: ['ui_wear_shaft', 'equip'], ui_wear_plate: ['ui_wear_plate', 'equip'], ui_wear_soft: ['ui_wear_soft', 'equip'],
  ui_wear_trinket: ['ui_wear_trinket', 'equip'], ui_wear_all: ['ui_wear_all', 'equip'], ui_unwear: ['ui_unwear', 'equip'], ui_lock: ['ui_lock', 'ui_tap'], ui_unlock: ['ui_unlock', 'ui_tap'], build_up: ['build_up', 'ui_confirm'],
  ui_forge_full: ['ui_enhance', 'forge'], ui_forge_rare: ['ui_craft', 'forge'], ui_forge_epic: ['ui_craft', 'forge'], ui_forge_legend: ['ui_craft', 'forge'], ui_forge_melt: ['ui_salvage', 'ui_confirm'],
  ui_pot_in: ['ui_pot_in', 'ui_pick'], ui_pot_out: ['ui_pot_out', 'ui_pick'], ui_map_zoom: ['ui_map_zoom', 'ui_tap'], ui_map_slip: ['ui_map_slip', 'ui_tap'], ui_travel: ['ui_travel', 'ui_tap'],
  // Zusammenspiel und Ziele
  ui_invite: ['soc_invite', 'ui_ready'], ui_message: ['soc_message', 'ui_dialog_next'], ui_quick: ['soc_quick', 'ui_tap'], ui_friend: ['soc_friend', 'ui_join'], ui_goal: ['qu_goal', 'ui_confirm'], ui_chapter: ['qu_chapter', 'ui_confirm'],
};
/** Schmiede: Der erste Klang fällt auf den Aufschlag im Bild (ui/panels/forge/stage.ts), der zweite sagt, dass es gelungen ist. `when`, `len` in s; danach die Folge. */
export const FORGE: Partial<Record<UiSound, { when: number; len?: number; then: [name: string, when: number, db: number, rate?: number][] }>> = {
  ui_enhance: { when: 0.2, len: 0.24, then: [['ui_temper', 0.44, 0]] }, ui_forge_full: { when: 0.2, len: 0.24, then: [['ui_temper_full', 0.44, 0]] }, /* die Glut schlägt zusammen, dann steht der neue Wert da */ ui_reforge: { when: 0, then: [['ui_temper', 0.56, -3, 0.88]] },
  ui_craft: { when: 0.16, len: 0.6, then: [['ui_temper', 0.5, -2, 0.94]] }, ui_forge_rare: { when: 0.16, len: 0.6, then: [['ui_temper', 0.5, -1], ['item_rare', 0.56, -2]] }, ui_forge_epic: { when: 0.16, len: 0.6, then: [['ui_temper', 0.5, -1], ['item_epic', 0.56, -2]] }, ui_forge_legend: { when: 0.16, len: 0.6, then: [['ui_temper', 0.5, -1], ['legendary', 0.6, -5]] },
  /* erst versinken die Stücke, dann schlägt die Glut darüber zusammen */ ui_forge_melt: { when: 0.06, then: [['steam_hiss', 0.26, -9, 1.2]] },
  /* erst der Klang des Ergebnisbilds, dann das Kapitel */ ui_chapter: { when: 0.8, then: [] },
};
/** Gepäck: anfassen, anlegen, ablegen, sperren */ export const BAG = ['ui_pick', 'ui_bag_close', 'ui_wear_blade', 'ui_wear_shaft', 'ui_wear_plate', 'ui_wear_soft', 'ui_wear_trinket', 'ui_wear_all', 'ui_unwear', 'ui_lock', 'ui_unlock', 'ui_salvage', 'trade', 'equip'];
/** Mit dem Fenster kommt, was darin gleich klingt */
export const UI_NEXT: Partial<Record<UiSound, string[]>> = {
  ui_open_smithy: ['ui_enhance', 'ui_reforge', 'ui_craft', 'ui_salvage', 'ui_temper', 'ui_temper_full', 'ui_pot_in', 'ui_pot_out', 'steam_hiss', 'build_up'], ui_open_archive: ['ui_ability_learn', 'build_up'], ui_open_sanctuary: ['ui_vow', 'ui_coin_pay', 'build_up'], ui_open_market: ['ui_coin_pay', 'trade', 'build_up'], ui_open_training: ['ui_join', 'build_up'], ui_open_portal: ['ui_embark', 'ui_travel', 'ui_map_slip', 'build_up'],
  ui_map_open: ['ui_map_close', 'ui_map_zoom', 'ui_map_slip'], ui_bag_open: BAG, open: ['ui_salvage', 'ui_attribute', 'ui_ability_learn', 'ui_potion_slot', 'equip', 'ui_talent'],
};
/** Tonhöhe zu einem Wert 0..1: Regler eine Quinte, Reihen ebenso */
export const uiRate = (value: number) => 0.8 + 0.4 * Math.min(1, Math.max(0, value));
/** Klangteppich je Bossarena; er ersetzt den Weltgrund des Gebiets. */
export const ARENA: Record<BossId, string> = { house_steward: 'arena_fg', cloth_weaver: 'arena_do', hollow_stag: 'arena_hs', fallen_guardian: 'arena_fg', drowned_oracle: 'arena_do', ash_tyrant: 'arena_at', eclipse_heart: 'arena_eh', frost_nurse: 'arena_do', snow_warden: 'arena_fg', light_keeper: 'arena_do', chain_marshal: 'arena_fg', councilman: 'arena_fg', town_crier: 'arena_fg', ...byKin((k) => ({ fallen_guardian: 'arena_fg', drowned_oracle: 'arena_do', ash_tyrant: 'arena_at', hollow_stag: 'arena_hs' })[k]) };
/** Geheimwände bröckeln, das meldet ihr eigener Effekt. */
export const gateSound = (g: Pick<Gate, 'look'>, closed: boolean) => (g.look === 'hidden' || g.look === 'tide' /* das Horn hat es angekündigt */ ? null : g.look === 'trunk' || g.look === 'cross' ? (closed ? 'gate_thorns_close' : 'gate_thorns_open') /* Holz und Geäst */ : g.look === 'bridge' || g.look === 'wall' || g.look === 'giant' ? (closed ? 'gate_portcullis_close' : 'wall_crumble') : `gate_${g.look}_${closed ? 'close' : 'open'}`);

/** So meldet die Regie einen Hinterhalt (sim/world/director.ts), kurz bevor der erste auftaucht. */ export const AMBUSH = 'Hinterhalt!';
export function worldCues(e: SimEvent, g: GameSession, play: (c: Cue) => void) {
  const me = g.localId, actor = (id: number) => g.state.actors.find((a) => a.id === id), N = PRIO.normal;
  const cue = (name: string, bus: BusName, prio: Prio, at?: Point, o: Partial<Cue> = {}) => play({ name, bus, prio, at: at && { x: at.x, z: at.z }, ...o });
  const near = (p: Point, kind: InteractableKind) => g.state.interactables?.find((i) => i.kind === kind && Math.hypot(i.x - p.x, i.z - p.z) < 0.5);
  switch (e.type) {
    case 'fx': {
      /* aus dem Brunnen getrunken: Wasser, kein Feuer */ if (e.fx === 'rest' && e.element === 'ice') { cue('well_drop', 'world', PRIO.own, e, { fallback: 'step_water', db: 2 }); cue('potion', 'world', PRIO.own, e, { when: 0.35 }); break; }
      if (e.fx === 'harvest') { cue(HARVEST[g.state.spec?.regionId] ?? 'harvest_wood', 'world', PRIO.own, e, { fallback: 'item' }); break; } const s = WORLD_FX[e.fx] ?? (e.fx.startsWith('break_') ? WORLD_FX.break_crate : undefined); if (!s || e.x2 !== undefined) break; /* Strahlen gehören Wesen, nicht der Welt */ const o: Partial<Cue> = { db: s[1], fallback: s[2], rate: s[3] };
      if (e.fx === 'chest_open') { o.when = BURST; o.db = (e.r - 1.8) * 2; } if (e.fx === 'rune_on') o.rate = RUNE_RATE[(near(e, 'rune_plate')?.data.rune ?? 0) % RUNE_RATE.length]; cue(s[0], 'world', e.fx.startsWith('break_') ? N : PRIO.own, e, o); break;
    }
    // Falsche Rune: Der Hebel fällt zurück und bebt.
    case 'shake': { const l = near(e, 'lever'); if (l && l.state === 0 && l.data.runes) cue('rune_fail', 'world', PRIO.own, e); break; }
    case 'dialog': if (e.playerId === me && e.dialog.kind !== 'lore') cue(e.dialog.kind === 'boon' ? 'ui_boon_offer' : 'ui_panel_open', 'ui', N, undefined, { fallback: 'ui_panel_open' }); break;
    case 'pickup': if (e.playerId === me) cue(e.kind === 'item' ? LOOT_SOUND[e.item?.rarity ?? 'common'] ?? 'item' : e.kind === 'resource' ? 'coin_up' : 'heal', 'ui', e.kind === 'item' ? PRIO.own : N, undefined, { fallback: e.kind === 'item' ? 'item' : undefined, db: TAKE }); break;
    case 'boon': if (e.playerId === me) cue('shrine', 'ui', PRIO.own); break;
    case 'interact': { const n = USE_SOUND[e.kind]; if (!n) break; const i = g.state.interactables?.find((x) => x.id === e.interactableId), tier = i?.data?.tier ?? 1; cue(e.kind === 'chest' ? chestSound(tier) : n, 'world', e.kind === 'chest' ? PRIO.own : N, i ?? actor(e.actorId), { fallback: e.kind === 'chest' ? 'chest' : e.kind === 'lore' ? 'item' : undefined }); break; }
    case 'gate': { const t = g.state.gates?.find((x) => x.id === e.gateId), n = t && gateSound(t, e.closed); if (n) cue(n, 'world', PRIO.own, t); break; }
    case 'toast': if (e.playerId === me && e.text === AMBUSH) cue('ambush_hit', 'world', PRIO.key); break;
    case 'ping': cue('ping_mark', 'ui', PRIO.own, e, { level: 'ear' }); break;
    case 'denied': if (e.playerId === me && !/^(cooldown|stamina|energy)$/.test(e.reason)) /* dort meldet sich der Held selbst (self.ts) */ cue('ui_deny', 'ui', N); break;
  }
}
// Etappen: eigene Klänge statt der Leihgaben (stages.ts)
ownFx(WORLD_FX);
