/**
 * Was sich berühren darf. Alles andere steht frei: gen/room rückt es beim Kartenbau auseinander, die Ränder (render/environment/borders) weichen aus,
 * tests/world.overlap.test.ts misst es am gezeichneten Modell nach. Eine neue Ausnahme braucht hier ihre Begründung.
 */
const set = (s: string): ReadonlySet<string> => new Set(s.split(' '));
const GROWTH = set('fern bush roots vines mushroom_glow mushrooms reeds wheat flower_bed kelp bt_thicket bs_lily bm_hedge');
const DRIFT = set('snow_drift sand_drift bt_drift');
const GROUND = set('bt_bank bt_drift bd_dune bs_shore be_edge be_iron be_beam be_strand be_cloud be_vale bl_crust bl_seam bc_scree bc_wall bc_crag');
const ROCK = set('rock rock_large obsidian sea_stack bc_wall bc_crag bl_stack be_chunk');
const STONE = set('pillar pillar_broken wall_ruin arch arch_broken house_ruin tower_ruin gatehouse stairs rubble bridge_rail greenhouse_wall sun_gate portcullis toll_gate stage_arch tower_door bh_column bh_heap bh_arch bw_seg bw_post bw_back be_ruin bs_sunken bd_sunken');
const MONUMENT = set('obelisk monolith chain_pillar giant_ribs ice_spire wind_stone statue_giant buried_colossus statue statue_broken gravestone rune_stone');
const CRYSTAL = set('crystal_blue crystal_violet eclipse_shard');
const LITTER = set('bones rubble skull_pile shells');
const TREE = set('tree_dead tree_pine tree_twisted tree_giant charred_tree apple_tree dead_palm bt_pine bt_broad bt_bare bf_pine bf_broad bm_orchard bm_poplar bd_palm');
const DEAD_WOOD = set('stump log driftwood');
const FLAT = set('fur_rug straw_mat plinth hammer_pad jetty');
/** Stücke, die eine durchgehende Reihe bilden: Ihre Enden greifen ineinander */
const ROW = set('bridge_rail fence greenhouse_wall wall_ruin pipes chain_link cloth_line wheat flower_bed');

/** Kronen dürfen sich über Kopfhöhe berühren, Stämme nicht */
export const crowns = (a: string, b: string) => TREE.has(a) && TREE.has(b);
const natural = (k: string) => TREE.has(k) || ROCK.has(k) || STONE.has(k) || GROUND.has(k) || DRIFT.has(k) || LITTER.has(k) || DEAD_WOOD.has(k) || GROWTH.has(k);
const oneWay = (a: string, b: string, edge: boolean) =>
  /* Bewuchs wächst an Stein, Stamm und Zaun, nicht durch Hausrat und Lagergut */ (GROWTH.has(a) && (natural(b) || MONUMENT.has(b) || b === 'fence')) ||
  /* Schnee und Sand wehen an allem an */ DRIFT.has(a) ||
  /* Teppiche, Matten und Podeste liegen unter den Dingen */ FLAT.has(a) ||
  /* Schutt und Gebein liegt lose über- und aneinander und am Fuß von Mauer und Fels */ (LITTER.has(a) && (LITTER.has(b) || STONE.has(b) || ROCK.has(b))) ||
  /* Randgeröll liegt zwischen Wurzeln */ (edge && (a === 'rock' || a === 'rubble') && (TREE.has(b) || DEAD_WOOD.has(b))) ||
  /* Uferstufen, Erdwälle, Dünen und Felsstufen sind Gelände: Was dort steht, ragt daraus hervor */ (edge && GROUND.has(a) && (natural(b) || MONUMENT.has(b) || b === 'fence')) ||
  /* Tore schließen an Mauer, Geländer und Bewuchs an */ (a === 'gate' && (STONE.has(b) || GROWTH.has(b))) ||
  /* Das Tor des Leuchtturms sitzt vor seinem Sockel */ (a === 'tower_door' && b === 'lighthouse') ||
  /* Fensterläden sitzen in ihrer Wand */ (a === 'shutter' && (STONE.has(b) || b === 'farmhouse' || b === 'shutter'));
/** Darf am Rand auch in Mauer und Fels stehen */
export const rooted = (k: string) => natural(k) || MONUMENT.has(k) || k === 'fence';
/** Bewuchs und Kleinkram ist nie selbst das Ziel oder Ereignis, neben dem er steht */
export const loose = (k: string) => GROWTH.has(k) || DRIFT.has(k) || LITTER.has(k);
/** `edge`: eines der beiden gehört zum Kartenrand */
export function mingles(a: string, b: string, edge = false): boolean {
  // Kristalle wachsen in Drusen
  if (CRYSTAL.has(a) && CRYSTAL.has(b)) return true;
  if (a === b && ROW.has(a)) return true;
  // Mauerreste binden in die Randmauer ein, Findlinge in die Felswand
  if (edge && ((STONE.has(a) && STONE.has(b)) || (ROCK.has(a) && ROCK.has(b)))) return true;
  return oneWay(a, b, edge) || oneWay(b, a, edge);
}
