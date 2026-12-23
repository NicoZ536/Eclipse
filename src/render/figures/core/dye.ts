/** Farbsätze (`data/tints.ts`) am Figurenmaterial: Es wechseln nur Uniforms. Netz, Texturen, Programm und Zeichenaufrufe bleiben für alle Sätze dieselben. */
import * as THREE from 'three';
import { tintOf, type Dye } from '../../../data/tints';
import type { FigureUniforms } from './material';
import { tintColor } from './sculpt';

/** Farbfamilie: Vorbild, Öffnung des Farbkegels (Kosinus) und geringste Buntheit. Die Buntheit trennt Gewand von Silberhaar und Gold von Elfenbein und Haut. */
type Family = readonly [c: string, cone: number, least: number];
const GARB: Record<string, Family> = { arcanist: ['#6473ae', 0.94, 0.52], shade: ['#8a78b8', 0.8, 0.22], soulcaller: ['#6a86a0', 0.7, 0.08] }, LINING: Record<string, Family> = { arcanist: ['#b8a4da', 0.965, 0.16] }, GOLD: Family = ['#c49a52', 0.93, 0.6];
const c = new THREE.Color(), lum = (q: THREE.Color) => q.r * 0.3 + q.g * 0.6 + q.b * 0.1;
function set(d: THREE.Vector4, to: THREE.Vector4, from: Family | undefined, dye: Dye | undefined) {
  if (!from || !dye) { d.w = 0; return; } c.set(from[0]); const x = c.r - c.g, y = (c.r + c.g) / 2 - c.b, l = Math.hypot(x, y) || 1; d.set(x / l, y / l, from[1], dye.k); c.set(dye.c).multiplyScalar(1 / Math.max(0.02, lum(c))); to.set(c.r, c.g, c.b, from[2]);
}
/** Satz `tint` anlegen; 0 stellt das gewohnte Aussehen mit der Umhangfarbe `cloak` wieder her */
export function wearTint(u: FigureUniforms, defId: string, tint: number, cloak: string) {
  const t = tintOf(defId, tint), d = u.uDye.value, to = u.uDyeTo.value; if (t) u.uTint.value.set(t.cloak); else u.uTint.value.copy(tintColor(cloak)); /* Sätze tragen ihren Ton unverändert, sonst würden die dunklen aufgehellt und rückten zusammen */ set(d[0]!, to[0]!, GARB[defId], t?.garb); set(d[1]!, to[1]!, LINING[defId], t?.lining ?? t?.garb); set(d[2]!, to[2]!, GOLD, t?.trim);
}
