import type { DoorId } from '../../../contracts/ids';
import { SURF, type Paint } from '../../geo/Geo';
import { box, lathe, Part, plate, tube, type V3 } from '../../geo/Part';
import { ExtraDefs } from '../../props';
import { antlers } from '../../props/doorKit';
import { ICE, icicles, lift, mound, snow, soften } from '../../props/frost';
import type { Kit } from '../../props/kit';
import { heavyChain } from '../../props/magicKit';
import { beam, mix, timber } from '../../props/stonework';

/**
 * Wände der Innenräume, 2 m breit, Vorderseite +z. Varianten: 0, 1 hohe Wand, 2 mit Fenster, 3 mit Besonderem, 4 halbhoch, 5 Sockel vorn im Bild, 6 Schwelle am Ausgang.
 * Hinter jeder liegt eine flache Masse aus Tusche bis zum Bildrand: Man sieht nie, was außerhalb wäre.
 */
export const HIGH = 4.3; const HEIGHT = [HIGH, HIGH, HIGH, HIGH, 2.3, 0.75, 0.12];
const INK: Paint = { c: '#15101e', lo: '#15101e', glow: 0.52, vary: 0, edge: 0, noAo: true, /* keine Kontur: sonst zögen die Stufen Linien ins Schwarz */ surf: SURF.air };
function mass(k: Kit, H: number) {
  const p = new Part(), a = 1.3, b = 7, z0 = -0.42, z1 = -12.6, /* deutlich unter der Krone: Im Raster der vereinfachten Stufen (bis 11 cm) fielen ihre Ecken sonst zusammen, und die Masse übernähme deren helle Farbe */ h = H - 0.32, V: V3[] = [[-a, h, z0], [a, h, z0], [b, h, z1], [-b, h, z1], [-a, -1, z0], [a, -1, z0], [b, -1, z1], [-b, -1, z1]]; for (const v of V) p.vert(...v);
  p.quad(0, 1, 2, 3); p.quad(1, 5, 6, 2); p.quad(4, 0, 3, 7); p.quad(5, 1, 0, 4); k.add(p.autoUV(), INK);
}
/** Mauerwerk als gefaste Vorderseite: je Stein fünf Flächen, versetzt; `miss` lässt Steine weg */
export function courses(k: Kit, w: number, y0: number, y1: number, bw: number, bh: number, paint: Paint, o: { z?: number; out?: number; e?: number; hole?: (x: number, y: number) => boolean; even?: boolean } = {}) {
  const p = new Part(), n = Math.max(1, Math.round((y1 - y0) / bh)), H = (y1 - y0) / n, m = Math.max(1, Math.round(w / bw)), W = w / m, e = o.e ?? 0.045;
  for (let r = 0; r < n; r++) for (let i = o.even || r % 2 === 0 ? 0 : -1; i < m; i++) {
    const x0 = Math.max(-w / 2, -w / 2 + (i + (o.even || r % 2 === 0 ? 0 : 0.5)) * W), x1 = Math.min(w / 2, -w / 2 + (i + 1 + (o.even || r % 2 === 0 ? 0 : 0.5)) * W); if (x1 - x0 < 0.1 || o.hole?.((x0 + x1) / 2, y0 + (r + 0.5) * H)) continue;
    const a = y0 + r * H, c = a + H, zf = (o.z ?? 0.12) + k.rnd(-0.2, 1) * (o.out ?? 0.05), g = 0.012, v = [[x0 + g, a + g, zf - e], [x1 - g, a + g, zf - e], [x1 - g, c - g, zf - e], [x0 + g, c - g, zf - e], [x0 + g + e, a + g + e, zf], [x1 - g - e, a + g + e, zf], [x1 - g - e, c - g - e, zf], [x0 + g + e, c - g - e, zf]].map((q) => p.vert(q[0]!, q[1]!, q[2]!));
    p.quad(v[4]!, v[5]!, v[6]!, v[7]!); for (let s = 0; s < 4; s++) p.quad(v[s]!, v[(s + 1) % 4]!, v[4 + ((s + 1) % 4)]!, v[4 + s]!);
  }
  if (p.f.length) k.add(p.autoUV(), paint);
}
/** Fläche hinter den Fugen */
const back = (k: Kit, H: number, c: string) => k.add(box(2.04, H, 0.1, 0).move(0, 0, -0.02), { c, lo: '#241d2c', vary: 0.04, edge: 0, surf: SURF.stone });
/** Schnittkante der Wand: hell, damit man den Raum als aufgeschnittenes Haus liest */
const cope = (k: Kit, H: number, paint: Paint, d = 0.62) => k.add(box(2.06, 0.16, d, 0.03).move(0, H - 0.12, -0.12), paint);
/** Fenster mit Sprossen, Eisblumen und Schnee auf dem Sims */
function pane(k: Kit, y: number, w: number, h: number, frame: Paint, arch = 0) {
  const g: Paint = { c: '#c4dcf0', lo: '#c4dcf0', glow: 0.62, vary: 0.05, edge: 0, noAo: true }; k.add(plate(arch ? [[-w / 2, 0], [w / 2, 0], [w / 2, h - arch], [w * 0.34, h - arch * 0.4], [0, h], [-w * 0.34, h - arch * 0.4], [-w / 2, h - arch]] : [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], 0.05, 0).move(0, y, 0.14), g);
  for (const s of [-1, 1]) k.add(box(0.15, h - arch * 0.8, 0.24, 0.02).move(s * (w / 2 + 0.05), y, 0.16), frame); k.add(box(0.1, h, 0.12, 0).move(0, y, 0.17), frame); k.add(box(w, 0.1, 0.12, 0).move(0, y + h * 0.5, 0.17), frame); k.add(box(w + 0.42, 0.16, 0.42, 0.03).move(0, y - 0.14, 0.2), frame); if (!arch) k.add(box(w + 0.36, 0.18, 0.28, 0.03).move(0, y + h, 0.16), frame);
  k.add(mound(w * 0.5, 0.17, 0.2, 3, { sides: 9 }).move(0, y + 0.01, 0.28), snow()); icicles(k, [-w / 2, y - 0.12, 0.38], [w / 2, y - 0.12, 0.38], 5, 0.42, 0.055);
}
/** Eis, das aus einer Ritze die Wand herunterkam */
function frozenRun(k: Kit, x: number, y: number, w: number, seed: number) { for (let i = 0; i < 4; i++) { const X = x + (i - 1.5) * w * 0.3, L = y * (0.5 + ((i * 0.37 + seed * 0.21) % 0.5)); k.add(tube([[X, y, 0.16], [X + 0.03, y - L * 0.5, 0.2], [X, y - L, 0.17]], [0.1, 0.085, 0.01], 5, 0.3, i + seed), ICE[i % 3]!); } }

type Style = (k: Kit, v: number, H: number) => void;
const S: Record<DoorId, Style> = {
  /** Fachwerk: Lehmputz zwischen Eichenbalken, unten Bohlen */
  mill(k, v, H) {
    const W = timber(k, { c: '#7d5f42', lo: '#3a2a20' }), high = v < 4; back(k, H, '#bfa885'); cope(k, H, timber(k, { c: '#a98a62' })); if (v > 4) { for (let i = 0; i < 4; i++) k.add(box(0.47, H - 0.1, 0.1, 0.02).move(-0.75 + i * 0.5, 0, 0.1), W); return; }
    for (let i = 0; i < 5; i++) k.add(box(0.385, 1.05, 0.08, 0.02).move(-0.8 + i * 0.4, 0, 0.07), W); k.add(beam([-1.02, 1.12, 0.12], [1.02, 1.12, 0.12], 0.2, 0.2, v), W); k.add(beam([-1, 0, 0.14], [-1, H, 0.14], 0.24, 0.26, v + 1), W);
    if (!high) return; k.add(beam([-1.02, H - 0.35, 0.12], [1.02, H - 0.35, 0.12], 0.24, 0.24, v), W);
    if (v === 0) k.add(beam([-0.9, 1.2, 0.1], [0.92, H - 0.45, 0.1], 0.19, 0.16, 3), W); if (v === 1) { k.add(beam([-1, 2.6, 0.1], [1, 2.6, 0.1], 0.17, 0.16, 5), W); k.add(beam([0, 2.6, 0.1], [0, H - 0.4, 0.1], 0.17, 0.16, 6), W); } if (v === 2) pane(k, 1.75, 1.05, 1.35, W);
    if (v === 3) { k.add(beam([0.9, 1.2, 0.1], [-0.92, H - 0.45, 0.1], 0.19, 0.16, 3), W); k.add(box(1.5, 0.09, 0.42, 0.02).move(0, 2.35, 0.3), W); for (const x of [-0.5, 0, 0.5]) k.add(lathe([[0.13, 0], [0.18, 0.12], [0.17, 0.28], [0.1, 0.36], [0.12, 0.42]], 7).move(x, 2.44, 0.3), k.cloth({ c: '#d9cba6', lo: '#8f8060', vivid: false })); }
  },
  /** Blockhaus: liegende Stämme mit hellen Stirnen, Moos in den Fugen */
  lodge(k, v, H) {
    const L: Paint = { c: '#8a6a49', lo: '#3f2e22', surf: SURF.wood, vary: 0.24, edge: 0.4 }, n = Math.max(1, Math.round((H - 0.05) / 0.42)), d = (H - 0.05) / n; back(k, H, '#574433');
    if (v !== 6) for (let i = 0; i < n; i++) { const y = d * (i + 0.5); if (v === 2 && y > 1.5 && y < 3.05) { for (const s of [-1, 1]) k.add(tube([[s * 0.62, y, 0.1], [s * 1.02, y, 0.1]], [d * 0.53], 8, 0.06, i), L); continue; } k.add(tube([[-1.02, y, 0.1], [0, y + k.rnd(-0.02, 0.02), 0.12], [1.02, y, 0.1]], [d * 0.53, d * 0.5, d * 0.53], 8, 0.08, i + v * 7), L); } cope(k, H, { ...L, c: '#b7935f' }, 0.5);
    if (v === 2) pane(k, 1.7, 0.98, 1.2, timber(k)); if (v === 1 || v === 4) k.add(beam([-0.98, 0, 0.3], [-0.98, H, 0.3], 0.3, 0.26, 4), { ...L, c: '#775839' });
    if (v === 3) { k.add(plate([[-0.32, 0], [0.32, 0], [0.4, 0.45], [0, 0.8], [-0.4, 0.45]], 0.09, 0.02).move(0, 2.25, 0.36), k.wood({ c: '#5b4030' })); antlers(k, 0, 2.7, 0.46, 1.15); }
  },
  /** Bibliothek: Pfeiler mit Gesims, dazwischen eingelassene Regale bis unter die Decke */
  archive(k, v, H) {
    const st = k.stone({ topAmt: 0 }), W = k.wood({ c: '#6a5242', lo: '#2c2026' }), low = v > 4; back(k, H, low ? '#8d8694' : '#4b3d47'); cope(k, H, k.stone({ c: '#c0b8c0', topAmt: 0 })); if (low) { courses(k, 2.02, 0, H - 0.1, 1, 0.33, st); return; }
    k.add(box(0.42, H - 0.12, 0.42, 0.04).move(-1, 0, 0.12), st); k.add(box(0.58, 0.34, 0.56, 0.05).move(-1, 0, 0.14), st); if (v < 4) { k.add(box(0.58, 0.24, 0.56, 0.05).move(-1, H - 0.4, 0.14), st); k.add(box(2.04, 0.18, 0.4, 0.03).move(0, H - 0.3, 0.1), k.metal({ c: '#a08a54' })); }
    if (v === 2) { courses(k, 1.6, 0, H - 0.3, 0.8, 0.45, st, { hole: (x, y) => Math.abs(x) < 0.55 && y > 1.2 && y < 3.7 }); pane(k, 1.35, 0.9, 2.2, st, 0.5); return; }
    k.add(box(1.5, 0.3, 0.44, 0.03).move(0, 0, 0.14), W); const top = v === 4 ? H - 0.2 : 3.75, rows = v === 4 ? 3 : 6, s = (top - 0.3) / rows; for (let i = 0; i <= rows; i++) k.add(box(1.56, 0.07, 0.4, 0).move(0, 0.3 + i * s - 0.035, 0.16), W);
    const ps = TOMES.map(() => new Part()); for (let i = 0; i < rows; i++) { if (v === 3 && i === 2) continue; let x = -0.74; while (x < 0.68) { const w = k.rnd(0.12, 0.24), h = s * k.rnd(0.6, 0.86); if (!k.r.chance(0.1)) ps[k.r.int(0, TOMES.length - 1)]!.add(box(w - 0.02, h, 0.28, 0).move(x + w / 2, 0.34 + i * s, 0.17)); x += w; } } ps.forEach((p, i) => { if (p.f.length) k.add(p, { c: TOMES[i]!, lo: '#2c2230', vivid: true, vary: 0.2, edge: 0.4 }); });
    if (v === 3) { const p = new Part(); for (let i = 0; i < 6; i++) p.add(lathe([[0.085, 0], [0.085, 0.4]], 6).rotX(1.571).move(-0.55 + (i % 3) * 0.5 + (i > 2 ? 0.12 : 0), 0.34 + 2 * s + 0.09 + (i > 2 ? 0.16 : 0), 0.05)); k.add(p, k.bone({ c: '#e6d9b8', lo: '#9c8d68' })); icicles(k, [-0.7, 0.3 + s * 4, 0.36], [0.7, 0.3 + s * 4, 0.36], 6, 0.5, 0.05); }
  },
  /** Turm: große Quader, tiefe Schießscharten, umlaufendes Band */
  belfry(k, v, H) {
    const st = k.stone({ topAmt: 0 }), st2 = k.stone({ c: '#87818f', topAmt: 0 }); back(k, H, '#5f5866'); cope(k, H, k.stone({ c: '#beb6be', topAmt: 0 })); if (v > 4) { courses(k, 2.02, 0, H - 0.1, 0.7, 0.32, st); return; }
    courses(k, 2.02, 0, 0.62, 1, 0.62, st2, { z: 0.24 }); const slit = (x: number, y: number) => v === 2 && Math.abs(x) < 0.36 && y > 1.3 && y < 3.4; courses(k, 2.02, 0.62, H - 0.1, 0.68, 0.5, st, { out: 0.09, hole: slit }); if (v < 4) k.add(box(2.05, 0.2, 0.36, 0.05).move(0, 3.5, 0.14), st2);
    if (v === 2) pane(k, 1.5, 0.5, 1.7, st2, 0.3); if (v === 1) k.add(box(0.5, H - 0.6, 0.4, 0.06).move(-1, 0.3, 0.16), st2); if (v === 3) { k.add(box(0.24, 0.3, 0.5, 0.03).move(-0.3, 2.35, 0.3), timber(k)); heavyChain(k, [[-0.3, 2.3, 0.5], [-0.3, 1.2, 0.5]], 0.12); frozenRun(k, 0.5, 2.9, 1, 2); }
  },
  /** Badehaus: Kacheln bis Schulterhöhe, Bordüre, darüber heller Putz mit Halbsäulen */
  bath(k, v, H) {
    const T: Paint = { c: '#7fb0ae', lo: '#3f6670', surf: SURF.stone, vary: 0.24, edge: 0.7, gloss: 0.5 }, T2: Paint = { ...T, c: '#d9d3bd', lo: '#8b8a7a' }, st = k.stone({ c: '#c6c4b6', topAmt: 0 }), b = k.metal({ c: '#b0935a' }); back(k, H, '#b9bcae'); cope(k, H, st); if (v > 4) { courses(k, 2.02, 0, H - 0.1, 0.34, 0.32, T, { even: true, out: 0.01 }); return; }
    courses(k, 2.02, 0, 0.32, 0.67, 0.32, T2, { even: true, out: 0.01, z: 0.18 }); courses(k, 2.02, 0.32, 1.62, 0.34, 0.325, T, { even: true, out: 0.02, e: 0.03, hole: (x, y) => v === 1 && Math.abs(x + y * 0.4) < 0.3 && y < 1.2 }); courses(k, 2.02, 1.62, 1.9, 0.5, 0.28, T2, { even: true, out: 0.01, z: 0.17 }); for (let i = 0; i < 4; i++) k.add(plate([[-0.09, 0], [0, -0.09], [0.09, 0], [0, 0.09]], 0.03, 0).move(-0.75 + i * 0.5, 1.76, 0.2), b);
    if (v === 4) return; k.add(lathe([[0.24, 0], [0.24, 0.2], [0.17, 0.3], [0.15, H - 0.8], [0.25, H - 0.55], [0.25, H - 0.3]], 8).move(-1, 0, 0.12), st); k.add(box(2.04, 0.22, 0.36, 0.05).move(0, H - 0.34, 0.12), st); if (v === 2) pane(k, 2.2, 0.95, 1.5, st, 0.45); if (v === 3) { k.add(tube([[-1, 3.1, 0.3], [1, 3.1, 0.3]], [0.09], 7), b); icicles(k, [-0.9, 3.03, 0.3], [0.9, 3.03, 0.3], 7, 0.8, 0.06); } if (v === 0) frozenRun(k, 0.2, 3.3, 1.2, 4);
  },
  /** Bootshaus: senkrechte, verwitterte Bretter, Riegel; durch die Ritzen fällt Winterlicht */
  boathouse(k, v, H) {
    const W = timber(k, { c: '#8e8a78', lo: '#45464a', vary: 0.34 }), D = timber(k, { c: '#6e6250', lo: '#32303a' }); k.add(box(2.04, H, 0.06, 0).move(0, 0, -0.06), { c: '#a9c6da', lo: '#a9c6da', glow: 0.54, vary: 0, edge: 0, noAo: true }); cope(k, H, D, 0.5); if (v === 6) return;
    const n = 6; for (let i = 0; i < n; i++) { const x = -0.84 + i * 0.336, w = 0.31 - (i * 7 + v * 3) % 3 * 0.02, cut = v === 1 && i === 3 ? 0.9 : 0; if (v === 2 && Math.abs(x) < 0.5) { k.add(box(w, 1.5, 0.08, 0).move(x, 0, 0.05), W); k.add(box(w, H - 3.1, 0.08, 0).move(x, 3, 0.05), W); continue; } k.add(box(w, H - cut, 0.08, 0.015).rotZ(((i * 5 + v) % 3 - 1) * 0.008).move(x, cut, 0.05), W); }
    for (const y of v > 4 ? [0.4] : v === 4 ? [0.5, 1.8] : [0.5, 2.1, 3.7]) if (v !== 2 || y !== 2.1) k.add(beam([-1.02, y, 0.15], [1.02, y, 0.15], 0.16, 0.18, y), D); if (v < 5) k.add(beam([-1, 0, 0.18], [-1, H, 0.18], 0.24, 0.24, 5), D); if (v === 2) pane(k, 1.62, 1, 1.25, D);
    if (v === 3) { for (const s of [-1, 1]) k.add(beam([s * 0.55 - 0.2, 0.9, 0.34], [s * 0.4 + 0.2, 3.6, 0.3], 0.09, 0.09, s + 3), W); for (const s of [-1, 1]) k.add(plate([[-0.12, 0], [0.12, 0], [0.15, 0.6], [0, 0.75], [-0.15, 0.6]], 0.07, 0.01).move(s * 0.55 - 0.2, 0.55, 0.36), W); }
  },
  /** Schmiedehalle: schwere Basaltquader, Eisenbänder mit Nieten, vergitterte Fenster hoch oben */
  chainforge(k, v, H) {
    const st = k.stone({ topAmt: 0 }), dk = k.stone({ c: '#6f6460', topAmt: 0 }), m = k.metal({ c: '#6c6a70' }); back(k, H, '#4c4140'); cope(k, H, dk); if (v > 4) { courses(k, 2.02, 0, H - 0.1, 1, 0.33, dk); return; }
    courses(k, 2.02, 0, 0.8, 1, 0.8, dk, { z: 0.24, e: 0.08 }); courses(k, 2.02, 0.8, H - 0.1, 0.95, 0.56, st, { out: 0.09, e: 0.06, hole: (x, y) => v === 2 && Math.abs(x) < 0.6 && y > 2.3 && y < 3.6 }); if (v < 4) { k.add(box(2.05, 0.24, 0.12, 0.02).move(0, 1.95, 0.24), m); const r = new Part(); for (let i = 0; i < 4; i++) r.add(box(0.12, 0.12, 0.08, 0.03).move(-0.75 + i * 0.5, 2.01, 0.32)); k.add(r, m); }
    if (v === 1 || v === 4) { k.add(box(0.6, H - 0.12, 0.5, 0.06).move(-1, 0, 0.14), dk); } if (v === 2) { pane(k, 2.35, 1.1, 1.1, m); for (const x of [-0.28, 0.28]) k.add(box(0.1, 1.1, 0.1, 0).move(x, 2.35, 0.26), m); }
    if (v === 3) { for (const x of [-0.45, 0.4]) { k.add(box(0.2, 0.2, 0.6, 0.03).move(x, 3.3, 0.36), m); heavyChain(k, [[x, 3.25, 0.58], [x + 0.03, x < 0 ? 0.9 : 1.6, 0.58]], 0.19, k.metal({ c: '#8a8078' })); } }
  },
  /** Köhlerhütte: Stützen aus halben Stämmen, dazwischen rußiger Lehm und Bruchstein */
  kiln(k, v, H) {
    const W: Paint = { c: '#5b4a42', lo: '#211b1c', surf: SURF.wood, vary: 0.3, edge: 0.5 }, C: Paint = { c: '#94765c', lo: '#4a3830', surf: SURF.stone, vary: 0.22, edge: 0.4 }; back(k, H, '#54443c'); cope(k, H, W, 0.55); if (v > 4) { courses(k, 2.02, 0, H - 0.1, 0.6, 0.32, C, { out: 0.12 }); return; }
    courses(k, 2.02, 0, v === 3 ? 0.4 : 1.4, 0.6, 0.38, k.rock({ topAmt: 0 }), { z: 0.18, out: 0.14, e: 0.07 }); if (v !== 3) courses(k, 2.02, 1.4, H - 0.1, 0.95, 0.42, C, { out: 0.06 }); k.add(tube([[-1, 0, 0.16], [-0.97, H * 0.5, 0.2], [-1, H, 0.16]], [0.24, 0.21, 0.2], 7, 0.16, v), W); if (v === 1) k.add(tube([[-1, 1.6, 0.24], [1, 3.4, 0.2]], [0.14, 0.12], 6, 0.15, 3), W);
    if (v === 3) { const p = new Part(), e = new Part(); for (let r = 0; r < 7; r++) for (let i = 0; i < 4; i++) { const x = -0.62 + i * 0.44 + (r % 2) * 0.1, y = 0.6 + r * 0.42; p.add(tube([[x, y, -0.1], [x, y, 0.4]], [0.21, 0.2], 7, 0.12, r * 5 + i)); e.add(lathe([[0.16, 0], [0.001, 0.01]], 7, 0, false).rotX(1.571).move(x, y, 0.41)); } k.add(p, W); k.add(e, { c: '#c4a47a', lo: '#8a6c4c', surf: SURF.wood, vary: 0.2 }); } if (v === 2) frozenRun(k, 0.2, 3, 1.2, 3);
  },
};
const TOMES = ['#6a5248', '#4d5668', '#857656', '#544c64', '#8d846e'];
for (const [id, build] of Object.entries(S)) ExtraDefs[`hall_${id}`] = { n: 7, build(k, v) { build(k, v, HEIGHT[v]!); lift(k, 2.6); soften(k, 0.12); mass(k, HEIGHT[Math.min(v, 5)]!); } };
