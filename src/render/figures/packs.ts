/**
 * Figurenpakete: Modelle und Bewegungen der Gegner machen fast die Hälfte des Programms aus. Was der Titel nicht braucht, kommt danach; die Figuren einer Etappe erst, wenn jemand in ihre Nähe kommt.
 * Am Feuer kommen sie voraus (stage.ts, `forecast`), spätestens beim Betreten wartet das Ladebild auf sie (`arriving`). Scheitert ein Abruf, folgt bald der nächste.
 */
import { HERO_MODELS, MODELS, type Builder } from './models';
import { importedFile } from '../imported';
import { frameOf, importedName } from '../imported/table';
import { waitFor, type Steps } from './core/tables';
import { Late } from '../../core/late';

export const PACKS = {
  /* Grundspiel: kommt, sobald der Titel steht */
  foes: { ids: 'shadow_hunter cursed_knight mist_witch soul_eater colossus shadeling thorn_beast ruin_archer drowned tide_priest ember_fiend ash_shaman eclipse_acolyte npc_mule npc_lost_soul beat_core ward_fire ward_site spirit_guard lost_soul shadow_clone', load: () => import('./models/pack_foes') },
  lords: { ids: 'hollow_stag drowned_oracle fallen_guardian ash_tyrant eclipse_heart mirror_image raven_hunter wall_captain high_priest chain_smith chain_master', load: () => import('./models/pack_lords') },
  /* Zuflucht */
  cats: { ids: 'npc_cat_kuschel npc_cat_gizmo', load: () => import('./models/pack_cats') },
  /* Etappen */
  frost: { ids: 'rime_walker ice_hound snow_lurker crown_archer frost_weaver warmth_thief snow_warden glacier frost_nurse', load: () => import('./models/pack_frost') },
  doors: { ids: 'mill_warden lodge_warden archive_warden belfry_warden bath_warden boat_warden forge_warden kiln_warden', load: () => import('./models/pack_doors') },
  guests: { ids: 'npc_guest_mill npc_guest_lodge npc_guest_archive npc_guest_belfry npc_guest_bath npc_guest_boathouse npc_guest_chainforge npc_guest_kiln npc_guest_shepherd npc_tarik npc_swantje npc_onno', load: () => import('./models/pack_guests') },
  hunts: { ids: 'sol_pike sol_shield sol_crossbow sol_drum sol_medic sol_hook sol_sapper cap_banner cap_drummer cap_ferryman cap_houndmaster cap_shield cap_surgeon war_hound war_banner tonic_flask', load: () => import('./models/pack_hunts') },
  posse: { ids: 'cap_powder cap_chainer cap_watcher cap_twins twin_image cap_quarter', load: () => import('./models/pack_posse') },
  light: { ids: 'dune_walker sand_jackal glass_beetle mirror_bearer lamp_moth oil_carrier tomb_guard chain_marshal light_keeper', load: () => import('./models/pack_light') },
  chain: { ids: 'link_crawler link_mender chain_daughter chain_father npc_frauke npc_arnulf', load: () => import('./models/pack_chain') },
  sea: { ids: 'wreck_sailor shell_crab storm_gull anchor_hauler fog_singer lure_fisher creek_eel boat_hull net_master fog_ringer wreck_bosun fleet_captain', load: () => import('./models/pack_sea') },
  under: { ids: 'cellar_dweller wall_listener tunnel_digger bell_bearer beam_carrier cave_bat councilman town_crier npc_osric', load: () => import('./models/pack_under') },
  morning: { ids: 'veil_walker shutter_guard night_moth candle_snuffer bell_footman scarecrow cloth_weaver house_steward npc_albrecht', load: () => import('./models/pack_morning') },
} satisfies Record<string, { ids: string; load: () => Promise<{ FIGURES: Record<string, Builder> }> }>;
export type FigurePack = keyof typeof PACKS;
/** Alle Figuren dieser Pakete */ export const packIds = (...packs: FigurePack[]): string[] => packs.flatMap((p) => PACKS[p].ids.split(' '));
const HOME = new Map<string, FigurePack>((Object.keys(PACKS) as FigurePack[]).flatMap((p) => PACKS[p].ids.split(' ').map((id) => [id, p] as const)));

const late = Object.fromEntries((Object.keys(PACKS) as FigurePack[]).map((p) => [p, new Late(p, async () => { const { FIGURES } = await PACKS[p].load(); Object.assign(MODELS, FIGURES); return true; })])) as Record<FigurePack, Late<boolean>>;
/** Paket, das diese Figur bringt; `null`, wenn sie von Anfang an dabei ist */ export const packOf = (id: string): FigurePack | null => HOME.get(frameOf(id)) ?? null;
/** Es gibt diese Figur, geladen oder nicht */ export const hasFigure = (id: string): boolean => { const f = frameOf(id); return f in MODELS || f in HERO_MODELS || HOME.has(f); };
/** Holt ein Paket, falls es fehlt und kein Abruf läuft. */ export const fetchPack = (p: FigurePack): boolean => !!late[p].fetch();
/** Ist ihr Bauplan schon geladen? Fragt nur, holt nichts. */ export const packIn = (id: string): boolean => { const p = packOf(id); return !p || !!late[p].now; };
/** Steht der Bauplan dieser Figur bereit? Sonst wird ihr Paket geholt. */ export function figureReady(id: string): boolean { if (frameOf(id) in MODELS) return true; const p = packOf(id); return !p || fetchPack(p); }
/** So lange (ms) darf der Bau einer Figur noch auf ihr Paket warten. Die Frist gilt je Paket: Zehn Figuren eines Pakets, das nicht kommt, warten zusammen nur einmal. */
const PACK_MS = 20_000, until = new Map<FigurePack, number>();
export function patienceFor(id: string): number { const p = packOf(id); if (!p || late[p].failed) return 0; const now = performance.now(); let t = until.get(p); if (t === undefined) until.set(p, (t = now + PACK_MS)); return Math.max(0, t - now); }
/** Mehrmals gescheitert: Wer nicht länger unsichtbar bleiben darf, bekommt einen Stellvertreter. */ export const packFailed = (id: string): boolean => { const p = packOf(id); return !!p && late[p].failed; };
/** Holt Bauplan und Modelldatei dieser Figuren, ohne zu warten */
export function fetchFigures(ids: Iterable<string>) { for (const id of ids) { const name = importedName('figures', id); if (name) importedFile(name); figureReady(id); } }
/** Holt alles, was diese Figuren brauchen, und wartet höchstens `ms`. */
export function* packsFor(ids: Iterable<string>, ms: number): Steps { const all = [...ids]; for (const id of all) { const name = importedName('figures', id); if (name) importedFile(name); /* Modelldatei schon einmal holen */ } const need = [...new Set(all.flatMap((id) => packOf(id) ?? []))]; yield* waitFor(() => { let all = true; for (const p of need) if (!fetchPack(p)) all = false; return all; }, ms); }
/** Alle Pakete, für Werkzeuge und Tests */ export const loadAllPacks = async () => { await Promise.all(Object.values(late).map((l) => l.whole())); };
