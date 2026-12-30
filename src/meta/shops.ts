/** Läden aus dem Inhaltspaket in der Zuflucht (src/data/shops): bezahlt wird mit den eigenen Vorräten, gemerkt wird nur, wie oft begrenzte Ware gekauft ist. */
import type { MetaAction, ProfileSave } from '../contracts/meta';
import { met } from '../data/chapters/own';
import { generateItem } from '../data/items';
import { SHOPS, smithy, soldFlag, type ShopDef, type WareDef } from '../data/shops';
import { activeCharacter, done, fail, grant, metaRng, pay } from './common';
import { questFlags } from './chapters';
import { INVENTORY_CAP } from './inventory';
import { elementsOf, wantsOf } from './setup';

export interface ShopRow { n: number; ware: WareDef; /** noch zu haben; null = beliebig oft */ left: number | null }
/** Was dieser Laden dem Wanderer gerade zeigt. Unterwegs gibt es Heilung und Segen, hier nicht: Sie gälten nur für einen Lauf. */
export function shopRows(p: ProfileSave, s: ShopDef): ShopRow[] {
  const known = new Set([...Object.keys(p.story.flags), ...Object.keys(p.story.bosses).map((b) => `boss_${b}`), ...questFlags(p)]), level = activeCharacter(p)?.level ?? 1;
  return s.wares.flatMap((ware, n) => (ware.kind === 'heal' || ware.kind === 'boon' || ware.kind === 'potion' || !met(ware.wants, (f) => known.has(f), level) ? [] : [{ n, ware, left: ware.stock ? Math.max(0, ware.stock - (p.story.flags[soldFlag(s.id, n)] ?? 0)) : null }]));
}
export const buyWare = (shop: string, n: number): MetaAction => (p, c) => {
  const s = SHOPS.get(shop), row = s && shopRows(p, s).find((r) => r.n === n); if (!s || !row) return fail('Diese Ware gibt es nicht mehr'); const { ware } = row; if (row.left === 0) return fail('Das ist ausverkauft');
  if (ware.kind === 'item' && c.inventory.length + ware.n > INVENTORY_CAP) return fail('Dein Gepäck ist voll'); const no = pay(p, ware.price); if (no) return no;
  if (ware.kind === 'resource') grant(p, { [ware.what ?? 'gold']: ware.n }); else for (let k = 0; k < ware.n; k++) c.inventory.push(ware.base && smithy.make ? smithy.make({ baseId: ware.base, level: c.level, classId: c.classId, ...(ware.rarity ? { rarity: ware.rarity } : {}) }) : generateItem(metaRng(), { itemLevel: c.level, classId: c.classId, min: ware.rarity ?? 'uncommon', max: ware.rarity ?? 'epic', prefer: c.equipment.weapon?.weapon, elements: elementsOf(c), at: ['market'], fit: wantsOf(c).traits }));
  if (ware.stock) p.story.flags[soldFlag(shop, n)] = (p.story.flags[soldFlag(shop, n)] ?? 0) + 1; return done(`Gekauft: ${ware.name}`);
};
