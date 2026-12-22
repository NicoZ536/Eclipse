import type { Rng } from '../../core/rng';
import type { Rarity } from '../../contracts/ids';
import type { AffixStat } from '../../contracts/meta';
import { affixDef } from '../affixes';
import type { Gender, ItemBase } from './bases';

const ENDING: Record<Gender, string> = { m: 'er', f: 'e', n: 'es', p: 'e' };
/** Beugt ein Beiwort im Nominativ ohne Artikel: "flink" + n -> "Flinkes" */
export function inflect(adj: string, g: Gender): string { const stem = adj.endsWith('e') ? adj.slice(0, -1) : adj; return stem[0]!.toUpperCase() + stem.slice(1) + ENDING[g]; }

const WORN = ['abgenutzt', 'schlicht', 'schartig', 'verwittert', 'geflickt', 'alt'];
const EPIC_HEAD = ['Aschen', 'Mond', 'Nacht', 'Grab', 'Sturm', 'Dornen', 'Nebel', 'Eis', 'Blut', 'Raben', 'Schatten', 'Glut', 'Seelen', 'Wolfs', 'Stern', 'Klage'];
const EPIC_TAIL = ['schwur', 'wacht', 'zorn', 'lied', 'bann', 'hunger', 'ruf', 'trost', 'erbe', 'schrei', 'gelübde', 'fall', 'traum', 'mal', 'pakt', 'wende'];

/** Name aus Art und stärksten Affixen; Epische tragen Eigennamen. Legendäre benennt der Aufrufer. */
export function itemName(rng: Rng, base: ItemBase, rarity: Rarity, affixes: AffixStat[]): string {
  if (rarity === 'common' || !affixes.length) return `${inflect(rng.pick(WORN), base.gender)} ${base.name}`;
  if (rarity === 'epic') return rng.pick(EPIC_HEAD) + rng.pick(EPIC_TAIL);
  const first = affixDef(affixes[0]!);
  if (rarity === 'uncommon') return rng.chance(0.5) ? `${inflect(first.adj, base.gender)} ${base.name}` : `${base.name} ${first.suffix}`;
  return `${inflect(first.adj, base.gender)} ${base.name} ${affixDef(affixes[1] ?? affixes[0]!).suffix}`;
}
