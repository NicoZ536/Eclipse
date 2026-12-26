/** Welche Ketten einer Figur wirklich etwas bewegen. Kommt der Körper aus einer Modelldatei, fehlen oft Umhang oder Robe des Bauplans; deren Ketten kosteten sonst Rechenzeit, und Haar legte sich auf unsichtbaren Stoff. */
import type { BufferGeometry } from 'three';
import type { ChainDef, Rig } from '../core/rig';

const known = new WeakMap<BufferGeometry, ChainDef[]>();

export function wornChains(rig: Rig, geometry: BufferGeometry): ChainDef[] {
  if (!rig.chains.length) return rig.chains;
  const done = known.get(geometry);
  if (done) return done;
  const index = geometry.getAttribute('skinIndex'), weight = geometry.getAttribute('skinWeight');
  if (!index || !weight) return rig.chains;
  const used = new Uint8Array(rig.names.length), bones = index.array, share = weight.array;
  for (let i = 0; i < bones.length; i++) if (share[i]! > 0) used[bones[i]!] = 1;
  // Auch was an einer Kette hängt, etwa eine Laterne am Schweif, braucht sie. Kinder stehen immer hinter ihren Eltern.
  for (let i = rig.names.length - 1; i > 0; i--) if (used[i] && rig.parent[i]! >= 0) used[rig.parent[i]!] = 1;
  const kept = rig.chains.map((c, i) => (used.subarray(c.first, c.first + c.count).some((u) => u > 0) ? i : -1)).filter((i) => i >= 0);
  const worn = kept.length === rig.chains.length ? rig.chains : kept.map((i) => ({ ...rig.chains[i]!, side: kept.indexOf(rig.chains[i]!.side) }));
  known.set(geometry, worn);
  return worn;
}
