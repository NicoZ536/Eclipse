/**
 * Was von einem Auftragsziel bleibt, wenn es erledigt ist. Der Text sagt „mitnehmen“, „zerstören“ oder „löschen“, also muss man es danach auch sehen.
 * Jeder Auftrag mit solchen Zielen steht hier; ein neuer ohne Eintrag fällt in `tests/quests.after.test.ts` auf. Käfige (`free`), Lasten (`salvage`) und Entzündetes (`mark.lit`) regeln sich selbst.
 */
import type { PropKind } from '../../contracts/ids';

/** weg (mitgenommen, geschmolzen, Riss zu) · in Trümmern · Kiste offen und leer · umgeworfen am Boden · Feuer aus · Licht, das vorher brannte, erloschen · bleibt stehen */
export type After = 'gone' | 'broken' | 'open' | 'down' | 'out' | 'stays';
const list = (after: After, ids: string): [string, After][] => ids.trim().split(/\s+/).map((id) => [id, after]);
const LEFT = new Map<string, After>([
  ...list('gone', `woods_graves
    valtheris_market valtheris_rifts valtheris_gate valtheris_beacon valtheris_aqueduct valtheris_honey
    sanctum_water sanctum_boat sanctum_blackwater sanctum_salt sanctum_stars
    ash_signal ash_dark ash_caravan ash_corals
    cit_beacon cit_dark cit_mirrors cit_bread cit_forest cit_crest
    frost_pass frost_shovels frost_bells frost_dark
    doors_mill doors_bath doors_night doors_stove doors_toys
    sands_well sands_dark sands_polishing sands_colors
    chain_break chain_night sea_beacon sea_bottles sea_dark
    cellar_crier cellar_oven cellar_dark morning_beacon morning_dark morning_roses`),
  ...list('broken', `woods_thorns woods_roots valtheris_seals valtheris_court
    sanctum_altars sanctum_crystals sanctum_organ sanctum_market
    ash_links ash_arsenal ash_vents ash_urns ash_bricks ash_runes ash_glass
    cit_anchors cit_crystals cit_poison cit_altars
    frost_resin doors_chainforge doors_links sands_chains chain_frauke`),
  ...list('open', `woods_letters valtheris_ore valtheris_toys valtheris_post valtheris_corvin ash_bandages ash_hammer ash_treasure cit_treasure cit_coal sands_trail morning_bell cellar_hatches`),
  ...list('down', `valtheris_banners sands_marshal`),
  ...list('out', `valtheris_ambush ash_fires doors_kiln sea_lures`),
  ...list('stays', `valtheris_names valtheris_knights
    sanctum_bells sanctum_pearls sanctum_resin sanctum_books sanctum_talla ash_wells ash_telescope cit_iron cit_clocks
    doors_belfry doors_boathouse doors_lodge chain_tracks sea_bells sea_charts sea_hearts
    cellar_knocks cellar_hinges cellar_bats morning_trail morning_looms morning_bells`),
]);
/** Zustand des Ziels `n` danach. Beim Halten gilt er nur für das, was man holt, nicht für das Feuer selbst. */
export const afterOf = (quest: string, kind: string, n: number): After | undefined => (kind === 'hold' && n > 1 ? undefined : LEFT.get(quest));
export const AFTER_IDS: ReadonlySet<string> = new Set(LEFT.keys());
/** Was man holt und trägt: Liegt es am Boden, hat es nach dem Mitnehmen auch keinen Körper mehr */ export const VANISHES: ReadonlySet<After> = new Set(['gone', 'down']);

/** Trugbilder und falsche Dinge der Spurensuche, sobald man sie geprüft hat: Kisten stehen offen, Risse verschwinden, anderes bleibt als Fehlgriff stehen */
export const falseAfter = (prop: PropKind): After => (prop === 'crate' ? 'open' : prop === 'rift' ? 'gone' : 'stays');
