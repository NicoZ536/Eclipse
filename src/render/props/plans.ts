/**
 * Baupläne in Teilen. Was fast jede Karte braucht (Natur, Ruinen, Lager, Frost), bringt `./index` fest mit. Alles Übrige kommt mit der Karte, auf der es steht:
 * Gefragt wird nach den Arten der fertigen Karte, nicht nach ihrem Gebiet, denn die Gebiete leihen sich vieles voneinander. So kann auch ein geliehenes Stück nicht fehlen.
 * Eine neue Art gehört in die Liste ihres Teils; `tests/render.plans.test.ts` vergleicht Liste und Teil und zählt jede Karte nach.
 */
import { Late } from '../../core/late';
import { waitFor, type Steps } from '../figures/core/tables';
import { PropDefs } from './kit';

const PLANS = {
  desert: { kinds: 'wind_stone dune_tent blind_mirror buried_colossus sand_drift dead_palm brass_lamp drafting_table lighthouse', load: () => import('./parts/plan_desert') },
  sea: { kinds: 'ship_rib mast ship_stern figurehead anchor stilt_hut fish_rack smoke_hut buoy kelp shells giant_clam driftwood sea_stack bell_tower jetty sail_tent', load: () => import('./parts/plan_sea') },
  ash: { kinds: 'rail_track ore_cart crane chimney glass_kiln glass_orbs coal_heap toll_bar roof_buried sun_link trip_hammer giant_skull fire_bowl telescope cask', load: () => import('./parts/plan_ash') },
  morning: { kinds: 'cloth_line wheat haystack apple_tree flower_bed farmhouse sun_gate garden_bench loom long_table greenhouse_wall sundial swing beehive', load: () => import('./parts/plan_morning') },
  doors: { kinds: 'millstone gearwork cogwheel flour_sacks pelt_rack hearth fur_rug archive_shelf lectern book_pile bell_frame bell_rope straw_mat plinth bath_stove pipes bath_tub boat_wreck net_rack mooring chain_link drop_hammer hammer_pad cold_forge charcoal_kiln bellows', load: () => import('./parts/plan_doors') },
  under: { kinds: 'cellar_door prop_beam bunk candle_wall chalk_wall dug_earth', load: () => import('./parts/plan_under') },
  city: { kinds: 'printing_press wine_press kettledrums judge_seat stage_arch portcullis palanquin gallows', load: () => import('./parts/plan_city') },
  waste: { kinds: 'coal_tower salt_hill donkey toll_gate dome_ribs tower_door ship_hull veiled_mirror', load: () => import('./parts/plan_waste') },
  home: { kinds: 'bread_oven memorial_stone grand_lectern scarecrow_post coach toy_dog hammock great_nail cargo_basket trapdoor', load: () => import('./parts/plan_home') },
} satisfies Record<string, { kinds: string; load: () => Promise<unknown> }>;
export type PlanPart = keyof typeof PLANS;
export const PLAN_PARTS = Object.keys(PLANS) as PlanPart[];
export const kindsOf = (part: PlanPart): string[] => PLANS[part].kinds.split(' ');

const HOME = new Map(PLAN_PARTS.flatMap((p) => kindsOf(p).map((kind) => [kind, p] as const)));
/** Teil, der diese Art bringt; `null`: von Anfang an dabei oder unbekannt */
export const planOf = (kind: string): PlanPart | null => HOME.get(kind) ?? null;
/** Was nicht unter den Dingen der Karte steht: Heu und Weizen am Rand und Linns Lampe am Schluss (Land im Morgen), der andere Brunnen (Wüste), die Ecken der Geretteten (Zuflucht) */
const ALWAYS: Record<string, PlanPart[]> = { morningland: ['morning', 'desert'], lightsands: ['desert'], hub: ['doors'] };
interface Placed { kind: string; data?: { look?: unknown } }
/** Teile, die diese Dinge brauchen. Ziele und Dinge der Abläufe sehen oft aus wie eine Requisite, die nennt `look`. */
export function plansOf(things: Iterable<Placed>): PlanPart[] {
  const need = new Set<PlanPart>();
  for (const { kind, data } of things) for (const name of [kind, data?.look]) { const p = HOME.get(name as string); if (p) need.add(p); }
  return [...need];
}
/** Alle Teile, die diese Karte beim Betreten braucht */
export const plansFor = (map: { regionId: string; props: readonly Placed[]; interactables: readonly Placed[] }): PlanPart[] => [...new Set([...(ALWAYS[map.regionId] ?? []), ...plansOf(map.props), ...plansOf(map.interactables)])];

const late = Object.fromEntries(PLAN_PARTS.map((p) => [p, new Late<unknown>(`Baupläne ${p}`, PLANS[p].load)])) as Record<PlanPart, Late<unknown>>;
/** Angemeldet? Beim Entwickeln und in Tests sind alle Teile von Anfang an dabei (tools/bau.ts, makerAtHand). */
const first = Object.fromEntries(PLAN_PARTS.map((p) => [p, kindsOf(p)[0]!])), has = (part: PlanPart): boolean => first[part]! in PropDefs;
/** Ist alles da? Holt sonst, was fehlt. Ohne Angabe alles: Das geschieht nebenher, sobald eine Karte steht. */
export function fetchPlans(parts: readonly PlanPart[] = PLAN_PARTS): boolean {
  let all = true;
  for (const p of parts) if (!has(p)) { late[p].fetch(); all = false; }
  return all;
}
/** So lange wartet das Ladebild, ms; wie bei der Spielwelt selbst (render/world.ts) */
const PATIENCE = 90_000;
/** Vor dem Aufbau einer Karte */
export function* planSteps(parts: readonly PlanPart[]): Steps {
  yield* waitFor(() => fetchPlans(parts), PATIENCE);
  if (!parts.every(has)) throw new Error('Die Verbindung ist zu schlecht, die Spielwelt ließ sich nicht laden.');
}
/** Dasselbe für den Helfer: `false`, wenn ein Teil nach mehreren Versuchen nicht kommt */
export async function wholePlans(parts: readonly PlanPart[]): Promise<boolean> {
  while (!fetchPlans(parts)) {
    const missing = parts.filter((p) => !has(p));
    if (missing.some((p) => late[p].failed || late[p].now /* geladen, aber ohne Anmeldung */)) return false;
    await Promise.race([Promise.all(missing.map((p) => late[p].next())), new Promise((ok) => setTimeout(ok, 250))]);
  }
  return true;
}
/** Alles, für Entwicklerseiten */
export const loadAllPlans = async (): Promise<void> => { await Promise.all(PLAN_PARTS.map((p) => late[p].whole())); };
