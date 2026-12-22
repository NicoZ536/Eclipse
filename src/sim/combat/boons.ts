/** Segenauswahl für einen Lauf. Das Vergeben übernimmt `grantBoon` (effects.ts). */
import type { BoonDef } from '../../contracts/defs';
import type { World } from '../World';
import { Boons } from '../registry';
export { grantBoon } from './effects';

/** Angebotener Segen: Definition plus Rang, den er nach der Wahl hätte (`desc(rank)`). */
export type BoonOffer = BoonDef & { rank: number };
const WEIGHT = { common: 10, rare: 5, epic: 2 } as const;

/** Zieht bis zu `n` verschiedene Segen: eigene Klasse bevorzugt, vorhandene lassen sich bis zum Höchstrang ausbauen. */
export function rollBoons(w: World, playerId: number, n = 3): BoonOffer[] {
  const a = w.actor(playerId); if (!a) return [];
  const have = new Map((w.state.run.boons[playerId] ?? []).map((b) => [b.id, b.rank]));
  const pool = Boons.all().filter((b) => (!b.classId || b.classId === a.setup?.classId) && (have.get(b.id) ?? 0) < b.maxRank)
    .map((b) => ({ v: b, w: WEIGHT[b.rarity] * (b.classId ? 1.8 : 1) * (have.has(b.id) ? 1.3 : 1) }));
  const out: BoonOffer[] = [];
  while (out.length < n && pool.length) {
    const b = w.rng.weighted(pool); pool.splice(pool.findIndex((e) => e.v === b), 1); out.push({ ...b, rank: (have.get(b.id) ?? 0) + 1 });
  }
  return out;
}
