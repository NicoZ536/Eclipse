/**
 * Altar der vier Wege in der Zuflucht: runder Sockel, in der Mitte die Opferschale auf schwarzer Sonne, dahinter im Halbkreis vier Stelen.
 * Jede trägt das Zeichen eines Wegs über einer kleinen Feuerschale. Vorn ist er offen, dort steht man davor. Vorderseite +z.
 * Zeichen, die leuchten, und das Feuer darin zeichnet environment/objects/pathKinds.ts nach denselben Maßen.
 */
import { CLASS_IDS, type ClassId } from '../../contracts/ids';
import { lathe, Part, plate } from '../geo/Part';
import { dais, palette, slab, weeds } from './buildings/parts';
import { def, type Kit } from './kit';
import { DISC, disc, emblem } from './stonework';

/** Platz und Höhe der vier Stelen, von links: Wächter, Schattenläufer, Arkanist, Seelenrufer */
export const STELES: Record<ClassId, { x: number; z: number; h: number; ry: number }> = {
  guardian: { x: -1.34, z: 0.02, h: 0.86, ry: 0.3 }, shade: { x: -0.56, z: -0.88, h: 1.28, ry: 0.1 }, arcanist: { x: 0.56, z: -0.88, h: 1.28, ry: -0.1 }, soulcaller: { x: 1.34, z: 0.02, h: 0.86, ry: -0.3 },
};
/** Mitte des Zeichens über der Schale; Größe des Zeichens */ export const SIGN_UP = 0.56, SIGN_SIZE = 0.98; /** Neigung nach hinten: So steht es der Kamera fast gerade gegenüber */ export const SIGN_LEAN = -0.62;
type Poly = [number, number][];
const TAU = Math.PI * 2, round = (r: number, n: number, x = 0, y = 0): Poly => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * TAU) * r, y + Math.sin((i / n) * TAU) * r]);
const turned = (q: Poly, a: number): Poly => q.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]);
/** Umrisse der Zeichen, Größe ~1, aus gewölbten Vielecken: Schild, gekreuzte Klingen, Stern, drei Seelenlichter über einer Schale */
const SIGNS: Record<ClassId, Poly[]> = {
  guardian: [[[0, -0.52], [0.3, -0.26], [0.42, 0.06], [0.42, 0.4], [0, 0.52], [-0.42, 0.4], [-0.42, 0.06], [-0.3, -0.26]]],
  shade: [-1, 1].flatMap((s) => [turned([[-0.085, -0.2], [0.085, -0.2], [0.1, 0.3], [0, 0.66], [-0.1, 0.3]], s * 0.7), turned([[-0.2, -0.31], [0.2, -0.31], [0.2, -0.2], [-0.2, -0.2]], s * 0.7), turned([[-0.06, -0.54], [0.06, -0.54], [0.06, -0.31], [-0.06, -0.31]], s * 0.7)]),
  arcanist: Array.from({ length: 8 }, (_, i) => turned(i % 2 ? [[-0.13, 0.1], [0.13, 0.1], [0, 0.42]] : [[-0.17, 0.08], [0.17, 0.08], [0, 0.6]], (i / 8) * TAU)).concat([round(0.2, 6)]),
  soulcaller: [...([[0, 0.12, 0.56], [-0.32, 0, 0.42], [0.32, 0, 0.42]] as const).map(([x, y, h]): Poly => [[x, y - 0.14], [x + 0.13, y - 0.02], [x + 0.11, y + h * 0.3], [x, y + h * 0.82], [x - 0.11, y + h * 0.3], [x - 0.13, y - 0.02]]), [[-0.24, -0.46], [0.24, -0.46], [0.46, -0.22], [-0.46, -0.22]]],
};
/** Wie `plate`, aber ohne Rückseite: für Flächen, die in Stein sitzen */
function relief(poly: Poly, depth: number, bevel: number): Part {
  const p = new Part(), n = poly.length, cx = poly.reduce((s, q) => s + q[0], 0) / n, cy = poly.reduce((s, q) => s + q[1], 0) / n;
  const ring = (z: number, inset: number) => { const s = p.v.length / 3; for (const [x, y] of poly) { const dx = x - cx, dy = y - cy, l = Math.hypot(dx, dy) || 1; p.vert(x - (dx / l) * inset, y - (dy / l) * inset, z); } return s; };
  const top = ring(depth / 2, bevel), rim = ring(depth / 2 - bevel, 0), foot = ring(-depth / 2, 0), mid = p.vert(cx, cy, depth / 2);
  for (let i = 0; i < n; i++) { const m = (i + 1) % n; p.quad(rim + i, rim + m, top + m, top + i); p.quad(foot + i, foot + m, rim + m, rim + i); p.tri(top + i, top + m, mid); } return p.autoUV();
}
/** Erhabenes auf dem Zeichen: der Balken im Schild; die übrigen tragen sich selbst */
const RAISED: Partial<Record<ClassId, Poly[]>> = { guardian: [[[-0.055, -0.38], [0.055, -0.38], [0.055, 0.42], [-0.055, 0.42]], [[-0.32, 0.08], [0.32, 0.08], [0.32, 0.19], [-0.32, 0.19]]] };
export const raisedPart = (id: ClassId): Part | null => { const l = RAISED[id]; if (!l) return null; const p = new Part(); for (const q of l) p.add(relief(q.map(([x, y]): [number, number] => [x * SIGN_SIZE, y * SIGN_SIZE]), 0.06, 0.012).move(0, 0, 0.07)); return p; };
/** Zeichen in der x/y-Ebene, Mitte im Ursprung; `grow` lässt das leuchtende über dem steinernen stehen */
export function signPart(id: ClassId, depth: number, grow = 0): Part { const p = new Part(), s = SIGN_SIZE + grow; for (const q of SIGNS[id]) p.add(plate(q.map(([x, y]): [number, number] => [x * s, y * s]), depth, 0.018)); return p; }

function stele(k: Kit, id: ClassId, pal: ReturnType<typeof palette>) {
  const { x, z, h, ry } = STELES[id], put = (p: Part) => p.rotY(ry).move(x, 0, z);
  slab(k, 0.5, 0.16, 0.44, x, 0.14, z, pal.stoneB, { ry, bevel: 0.04 }); slab(k, 0.36, h - 0.42, 0.3, x, 0.3, z, pal.stone, { ry, bevel: 0.045, rough: 0.012 }); slab(k, 0.48, 0.12, 0.42, x, h - 0.12, z, pal.trim, { ry, bevel: 0.035 });
  k.add(put(relief([[-0.1, 0.4], [0.1, 0.4], [0.1, h - 0.34], [0, h - 0.22], [-0.1, h - 0.34]], 0.03, 0.01).move(0, 0, 0.155)), pal.stoneB); // eingelassenes Feld
  k.add(lathe([[0.09, 0], [0.12, 0.05], [0.24, 0.13], [0.27, 0.2], [0.23, 0.2], [0.001, 0.13]], 8, 0, false).move(x, h, z), pal.gold); // Feuerschale
  for (const s of [-1, 1]) k.add(put(relief([[-0.03, 0], [0.03, 0], [0.03, 0.34], [-0.03, 0.34]], 0.05, 0).move(s * 0.2, h + 0.04, -0.1)), pal.iron); // Halter, ihre Rückseite deckt das Zeichen
  k.add(put(signPart(id, 0.1).rotX(SIGN_LEAN).move(0, h + SIGN_UP, -0.1)), k.bone({ c: '#d8c9a4', lo: '#7d6c50', edge: 0.8, topAmt: 0 }));
  const bar = raisedPart(id); if (bar) k.add(put(bar.rotX(SIGN_LEAN).move(0, h + SIGN_UP, -0.1)), pal.gold);
}
def('path_altar', 1, (k) => {
  const pal = palette(k, 2); dais(k, 1.78, 0.09, 0, pal.stoneB, 18, { inner: 0.9, tilt: 0.01 }); dais(k, 1.02, 0.12, 0.06, pal.trim, 12, { z: 0.05, inner: 0.3, tilt: 0.008 });
  for (const id of CLASS_IDS) if (id in STELES) stele(k, id, pal);
  // Opfertisch: Trommel, Platte mit schwarzer Sonne, Schale für das Gold
  k.add(lathe([[0.44, 0], [0.46, 0.08], [0.34, 0.14], [0.3, 0.44], [0.38, 0.54], [0.38, 0.58]], 12, 0.05).move(0, 0.16, 0.08), pal.stone); k.add(lathe([[0.4, 0], [0.56, 0.05], [0.58, 0.13], [0.54, 0.16], [0.001, 0.16]], 16, 0, false).move(0, 0.72, 0.08), pal.trim);
  const top = (p: Part, y: number) => p.rotX(-Math.PI / 2).move(0, y, 0.08); k.add(top(disc(0.4), 0.884), DISC); k.add(top(emblem(0.46), 0.892), { ...pal.gold, glow: 0.2 });
  k.add(lathe([[0.07, 0], [0.09, 0.03], [0.17, 0.08], [0.2, 0.14], [0.17, 0.14], [0.001, 0.08]], 8, 0, false).move(0, 0.89, 0.08), pal.gold);
  weeds(k, 7, 1.68, 1.9, 0.22);
}, true);
