/** Lange Röcke der Bewohner: wenige tiefe Falten, Schlitz mit zweiter Stoffbahn darunter, unregelmäßiger Saum. */
import type { V3 } from '../core/rig';
import type { Paint, Sculpt, Skin } from '../core/sculpt';
import { chainSkin, type SkirtShape } from '../parts/gear';
import { PI, lerp } from './npcs_parts';

export interface RobeOpt extends SkirtShape {
  /** Bedeckter Azimut ab vorn Richtung +X (Lücke = Schlitz), Standard rundum */ part?: [number, number];
  /** Zahl der Falten auf dem ganzen Umfang */ folds?: number; /** Faltentiefe am Saum als Anteil des Radius */ depth?: number;
  /** Abstand nach außen je Fortschritt 0..1 über die Bahn: hebt eine Kante über die andere */ lap?: (t: number) => number;
  /** Saum je Azimut anheben (Meter) */ rise?: (a: number) => number; bulge?: number; hem?: Paint; hemW?: number; edge?: Paint; edgeW?: number; wear?: number; nu?: number; nv?: number;
}
/** Rock auf den Ketten aus `skirtChains` (gleiche Formangaben): runde Stege, schmale dunkle Täler. */
export function robeSkirt(s: Sculpt, names: string[], p: Paint, o: RobeOpt) {
  const y0 = o.y0 ?? s.rig.body.hipH, y1 = o.y1 ?? 0.03, r0 = o.r0 ?? [0.14, 0.12], r1 = o.r1 ?? [0.28, 0.28], [a0, a1] = o.part ?? [0, 2 * PI], n = o.folds ?? 5, de = o.depth ?? 0.24, chain = chainSkin(s.rig, names, true);
  const az = (u: number) => lerp(a0, a1, u), ease = (v: number) => Math.min(1, v * 1.5) ** 0.85;
  const ridge = (u: number, v: number) => Math.abs(Math.sin((az(u) / 2) * n + 0.4 * Math.sin(az(u) + 0.7) + 0.25 * v)) ** 0.8; // 0 = Tal, 1 = Steg; ungleiche Breiten
  const at = (u: number, v: number): V3 => { const a = az(u), k = 1 + de * ease(v) * (ridge(u, v) - 0.72) + (o.bulge ?? 0.03) * Math.sin(v * PI), g = o.lap?.(u) ?? 0; return [Math.sin(a) * (lerp(r0[0]!, r1[0]!, v) * k + g), lerp(y0, y1 + (o.rise?.(a) ?? 0), v), Math.cos(a) * (lerp(r0[1]!, r1[1]!, v) * k + g)]; };
  const skin: Skin = typeof chain === 'function' ? (x, y, z, u, v) => chain(x, y, z, (((az(u) / (2 * PI)) % 1) + 1) % 1, v) : chain; s.cloth(at, p, { skin, nu: o.nu ?? 30, nv: o.nv ?? 6, from: [0, (y0 + y1) / 2, 0], thick: 0.012, crease: 80, wear: o.wear ?? 0, ...(o.hem ? { hem: o.hem, hemW: o.hemW ?? 0.055 } : {}), ...(o.edge ? { edge: o.edge, edgeW: o.edgeW ?? 0.03 } : {}), shade: (u, v) => 1.08 - 0.95 * ease(v) * (1 - ridge(u, v)) }); return { fn: at, skin };
}
