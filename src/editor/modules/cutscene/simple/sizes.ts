/**
 * Körpermaße aller Figuren in Metern: Scheitel, Augenhöhe, wie weit der Kopf vorn liegt, halbe Breite. `q` = Vierbeiner, `t` = hat eigene Gesten zum Reden.
 * Gemessen an der stehenden Figur im Filmsystem (node e2e/editor-film-f3.mjs masse). Eine neue Figur ohne Eintrag gilt als Mensch von 1,9 m.
 */
export interface Body { h: number; eye: number; lean: number; r: number; quad: boolean; talks: boolean }
type Row = [h: number, eye: number, lean: number, r: number, more?: string];
const ROWS: Record<string, Row> = {
  guardian: [2.14, 1.87, 0.06, 0.55], shade: [2.05, 1.72, 0.29, 0.61], arcanist: [2.09, 1.95, -0.06, 0.68], soulcaller: [2.15, 1.8, 0.45, 0.67], c_guardian: [1.91, 1.68, 0.12, 0.41],
  c_arcanist: [1.95, 1.7, -0.01, 0.5], c_hunter: [1.95, 1.67, 0.04, 0.44], c_healer: [1.95, 1.53, 0.01, 0.55], lost: [1.55, 1.38, 0.49, 0.4], training_dummy: [1.95, 1.63, 0.01, 0.62],
  npc_brannoc: [1.8, 1.49, 0.02, 0.35, 't'], npc_ysolde: [1.78, 1.51, 0.11, 0.39, 't'], npc_maera: [2, 1.58, 0.01, 0.43, 't'], npc_corvin: [2, 1.7, 0.01, 0.49, 't'],
  npc_talla: [1.94, 1.55, -0.01, 0.39, 't'], npc_veyra: [1.7, 1.51, -0.01, 0.25, 't'], npc_merchant: [1.95, 1.46, 0.17, 0.47, 't'], npc_lost_soul: [1.5, 1.42, -0.09, 0.41, 't'],
  npc_woodcutter: [1.84, 1.51, 0.09, 0.34], npc_woodcutter1: [1.84, 1.49, 0.06, 0.33], npc_woodcutter2: [1.84, 1.56, 0.1, 0.33], npc_joren: [1.84, 1.04, 0.13, 0.33],
  npc_greta: [1.84, 1.46, 0.07, 0.42], npc_berta: [1.84, 1.39, 0.12, 0.4], npc_jost: [1.84, 1.5, 0.02, 0.29], npc_lore: [1.84, 1.5, 0.06, 0.28], npc_nameless: [1.84, 1.55, 0.08, 0.31],
  npc_woodcutter_scout: [1.84, 1.51, 0.09, 0.34], npc_woodcutter_scout1: [1.84, 1.49, 0.06, 0.33], npc_woodcutter_scout2: [1.84, 1.56, 0.1, 0.33], npc_woodcutter_trader: [1.84, 1.51, 0.09, 0.34],
  npc_woodcutter_trader1: [1.84, 1.49, 0.06, 0.33], npc_woodcutter_trader2: [1.84, 1.56, 0.1, 0.33], npc_woodcutter_mason: [1.84, 1.51, 0.09, 0.34], npc_woodcutter_mason1: [1.84, 1.49, 0.06, 0.33],
  npc_woodcutter_mason2: [1.84, 1.56, 0.1, 0.33], npc_woodcutter_fisher: [1.84, 1.51, 0.09, 0.34], npc_woodcutter_fisher1: [1.84, 1.49, 0.06, 0.33], npc_woodcutter_fisher2: [1.84, 1.56, 0.1, 0.33],
  npc_woodcutter_pilgrim: [1.84, 1.51, 0.09, 0.34], npc_woodcutter_pilgrim1: [1.84, 1.49, 0.06, 0.33], npc_woodcutter_pilgrim2: [1.84, 1.56, 0.1, 0.33],
  npc_woodcutter_painter: [1.84, 1.51, 0.09, 0.34], npc_woodcutter_painter1: [1.84, 1.49, 0.06, 0.33], npc_woodcutter_painter2: [1.84, 1.56, 0.1, 0.33],
  npc_woodcutter_courier: [1.84, 1.51, 0.09, 0.34], npc_woodcutter_courier1: [1.84, 1.49, 0.06, 0.33], npc_woodcutter_courier2: [1.84, 1.56, 0.1, 0.33], npc_woodcutter_smith: [1.84, 1.51, 0.09, 0.34],
  npc_woodcutter_smith1: [1.84, 1.49, 0.06, 0.33], npc_woodcutter_smith2: [1.84, 1.56, 0.1, 0.33], npc_woodcutter_minstrel: [1.84, 1.51, 0.09, 0.34], npc_woodcutter_minstrel1: [1.84, 1.49, 0.06, 0.33],
  npc_woodcutter_minstrel2: [1.84, 1.56, 0.1, 0.33], npc_woodcutter_cellar: [1.84, 1.51, 0.09, 0.34], npc_woodcutter_cellar1: [1.84, 1.49, 0.06, 0.33], npc_woodcutter_cellar2: [1.84, 1.56, 0.1, 0.33],
  npc_kid: [1.21, 1.02, 0.04, 0.19], npc_kid1: [1.21, 1.02, 0.04, 0.19], npc_kid_cellar: [1.21, 1.02, 0.04, 0.19], npc_woodcutter_sit: [1.84, 1.34, 0.04, 0.35],
  npc_woodcutter1_sit: [1.84, 1.3, -0.01, 0.33], npc_woodcutter_painter_sit: [1.84, 1.34, 0.04, 0.35], npc_woodcutter_fisher_sit: [1.84, 1.34, 0.04, 0.35],
  npc_woodcutter_minstrel_sit: [1.84, 1.34, 0.04, 0.35], npc_woodcutter_minstrel2_sit: [1.84, 1.34, 0, 0.34], npc_mule: [1.9, 1.52, 0.94, 0.24, 'q'], spirit_guard: [2.15, 1.65, 0.06, 0.44],
  lost_soul: [1.25, 1.11, 0.04, 0.24], shadow_clone: [1.75, 1.43, 0.13, 0.4], beat_core: [1.25, 1.19, 0.04, 0.57], ward_fire: [0.9, 0.85, 0.04, 0.4], ward_site: [0.9, 0.85, 0.04, 0.4],
  shadow_hunter: [1.6, 1.52, 0.51, 0.52], cursed_knight: [2, 1.77, 0.27, 0.44], mist_witch: [1.95, 1.72, 0.17, 0.5], soul_eater: [1.95, 1.75, 0.05, 0.64], colossus: [2.1, 1.99, 0.06, 1],
  shadeling: [0.95, 0.52, 0.31, 0.52], thorn_beast: [1.35, 0.86, 0.87, 0.37, 'q'], ruin_archer: [1.77, 1.59, 0.26, 0.5], drowned: [1.61, 1.47, 0.44, 0.56], tide_priest: [1.85, 1.66, 0.46, 0.85],
  ember_fiend: [1.43, 0.96, 0.38, 0.45], ash_shaman: [1.71, 1.35, 0.36, 0.66], eclipse_acolyte: [1.87, 1.74, -0.15, 0.51], hollow_stag: [2.8, 1.97, 0.95, 1.09, 'q'],
  drowned_oracle: [2.38, 2.26, -0.27, 1.04], fallen_guardian: [2.42, 2.29, -0.03, 0.96], ash_tyrant: [2.39, 2.14, -0.18, 1.1], eclipse_heart: [2.47, 2.35, -0.07, 1.1],
  mirror_image: [2.38, 2.26, -0.27, 0.99], raven_hunter: [2.04, 1.56, 0.45, 0.55], wall_captain: [2.14, 1.56, 0.11, 0.55], high_priest: [2.35, 2.02, 0.1, 0.86], chain_smith: [2.08, 1.87, 0.32, 1.02],
  chain_master: [2.4, 1.98, -0.1, 0.76], npc_cat_kuschel: [0.94, 0.57, 0.18, 0.23, 'q'], npc_cat_gizmo: [0.81, 0.46, 0.16, 0.25, 'q'], rime_walker: [1.63, 1.34, 0.41, 0.44],
  ice_hound: [1.13, 0.87, 0.67, 0.23, 'q'], snow_lurker: [1.18, 0.52, 0.95, 0.91], crown_archer: [2, 1.79, 0.08, 0.48], frost_weaver: [2.2, 1.87, 0.03, 0.39], warmth_thief: [1.75, 1.61, 0.13, 0.59],
  snow_warden: [2.34, 2.04, 0.06, 0.61], glacier: [2.3, 1.74, 0.12, 1.06], frost_nurse: [2.43, 2.15, -0.02, 0.84], mill_warden: [2.16, 1.92, -0.02, 1.1], lodge_warden: [2.28, 2.0, 0.24, 0.59],
  archive_warden: [2.4, 2.0, 0.06, 0.53], belfry_warden: [2.44, 2.09, 0.02, 0.71], bath_warden: [2.31, 1.78, 0.26, 0.62], boat_warden: [2.42, 2.03, 0.19, 0.65], forge_warden: [2.47, 1.95, -0.01, 0.84],
  kiln_warden: [2.21, 1.89, 0.44, 0.67], npc_guest_mill: [1.72, 1.38, 0, 0.55], npc_guest_lodge: [1.92, 1.68, 0.02, 0.3], npc_guest_archive: [1.72, 1.35, 0.06, 0.45],
  npc_guest_belfry: [1.86, 1.47, 0.06, 0.53], npc_guest_bath: [1.7, 1.44, -0.04, 0.43], npc_guest_boathouse: [1.86, 1.6, 0.07, 0.55], npc_guest_chainforge: [1.85, 1.65, -0.03, 0.45],
  npc_guest_kiln: [1.62, 1.2, 0.08, 0.72], npc_guest_shepherd: [1.8, 1.51, 0.03, 0.89, 't'], npc_tarik: [1.84, 1.5, 0.03, 0.58], npc_swantje: [1.82, 1.51, -0.02, 0.37],
  npc_onno: [1.66, 1.35, -0.04, 0.38], sol_pike: [1.95, 1.64, 0.06, 0.33], sol_shield: [1.95, 1.49, 0.08, 0.65], sol_crossbow: [1.95, 1.72, 0.08, 0.34], sol_drum: [1.9, 1.63, 0.08, 0.36],
  sol_medic: [1.95, 1.73, 0.09, 0.38], sol_hook: [1.95, 1.63, 0.1, 0.57], sol_sapper: [1.95, 1.69, 0.2, 0.38], cap_banner: [2.54, 2.1, 0.09, 1.1], cap_drummer: [2.42, 1.72, -0.09, 0.56],
  cap_ferryman: [2.37, 1.81, 0.19, 0.67], cap_houndmaster: [2.43, 1.94, 0.24, 1.1], cap_shield: [2.46, 1.99, 0.21, 0.76], cap_surgeon: [2.54, 2.02, 0.39, 0.47], war_hound: [1.38, 1.14, 0.64, 0.2, 'q'],
  war_banner: [5.58, 2.89, 0.07, 1.1], tonic_flask: [1.2, 1.14, 0.04, 0.39], cap_powder: [1.84, 1.26, 0.12, 0.47], cap_chainer: [2.63, 2.11, 0.34, 1.04], cap_watcher: [2.19, 1.97, 0.11, 0.57],
  cap_twins: [2.29, 1.96, -0.02, 0.64], cap_quarter: [2.07, 1.65, 0.06, 0.71], dune_walker: [1.95, 1.56, 0.23, 0.38], sand_jackal: [1.25, 1.15, 0.56, 0.14, 'q'],
  glass_beetle: [1.05, 0.5, 0.54, 0.62, 'q'], mirror_bearer: [1.95, 1.72, 0.15, 0.54], lamp_moth: [1.35, 1.28, 0.29, 0.52], oil_carrier: [1.8, 1.37, 0.31, 0.84], tomb_guard: [2.35, 1.96, 0.22, 1],
  chain_marshal: [2.44, 2.04, -0.01, 1.1], light_keeper: [2.54, 2.06, -0.14, 0.69], link_crawler: [1.35, 1.27, 0.03, 0.21], link_mender: [1.8, 1.54, 0.11, 0.42],
  chain_daughter: [1.85, 1.61, 0.14, 0.3], chain_father: [1.9, 1.39, 0.19, 0.36], npc_frauke: [1.85, 1.63, 0.11, 0.34], npc_arnulf: [1.9, 1.43, 0.15, 0.36], wreck_sailor: [1.7, 1.39, 0.23, 0.47],
  shell_crab: [1.15, 0.6, 0.51, 1.1], storm_gull: [2.13, 1.94, 0.41, 1.1], anchor_hauler: [2.05, 1.52, 0.22, 0.76], fog_singer: [1.95, 1.56, 0.07, 0.53], lure_fisher: [1.6, 1.24, 0.46, 0.41],
  creek_eel: [1.25, 1.0, 0.23, 0.17], net_master: [2.33, 1.81, 0.13, 0.64], fog_ringer: [2.42, 1.88, 0.33, 0.64], wreck_bosun: [2.39, 1.93, 0.13, 0.66], fleet_captain: [2.4, 1.97, -0.07, 0.57],
  cellar_dweller: [1.8, 1.37, 0.28, 0.34], wall_listener: [1.8, 1.47, 0.1, 0.32], tunnel_digger: [1.8, 1.22, 0.24, 0.32], bell_bearer: [1.8, 1.62, 0.06, 0.74], beam_carrier: [1.75, 1.29, 0.33, 0.49],
  cave_bat: [1.75, 1.4, 0.12, 0.67], councilman: [1.95, 1.85, 0.14, 0.44], town_crier: [1.95, 1.72, -0.04, 0.55], npc_osric: [1.95, 1.85, 0.17, 0.43], veil_walker: [1.72, 1.41, 0.22, 0.32],
  shutter_guard: [1.96, 1.67, 0.2, 0.47], night_moth: [1.15, 1.09, 0.23, 0.39], candle_snuffer: [2.2, 1.68, 0.16, 1.1], bell_footman: [1.55, 0.98, 0.02, 0.41], scarecrow: [1.95, 1.48, 0.08, 0.73],
  cloth_weaver: [2.33, 1.64, 0.04, 1.05], house_steward: [2.44, 2.16, 0.06, 1.1], npc_albrecht: [2.44, 2.15, 0.18, 0.71],
};
/** `hero` und `mate` sind im Spiel verschieden; ihre Maße liegen dicht beieinander */
const PARTY: Record<string, string> = { hero: 'guardian', mate: 'c_arcanist' };
export const measured = (ref: string): boolean => Object.hasOwn(ROWS, PARTY[ref] ?? ref);
export function bodyOf(ref: string): Body {
  const [h, eye, lean, r, more = ''] = measured(ref) ? ROWS[PARTY[ref] ?? ref]! : ([1.9, 1.65, 0.05, 0.45] as Row);
  return { h, eye, lean, r, quad: more.includes('q'), talks: more.includes('t') };
}
