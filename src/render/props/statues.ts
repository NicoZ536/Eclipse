import type { Paint } from '../geo/Geo';
import { box, ico, lathe, Part, plate, tube, type V3 } from '../geo/Part';
import { noise3 } from '../core/noise';
import type { Kit } from './kit';
import { ruin } from './masonry';
import { Bag, carved, clip, creeper, heap, jag, loft, shade } from './stonework';

const TAU = Math.PI * 2;
/** Zeile eines Gewandes: Höhe, Halbachsen, Versatz nach vorn, Faltentiefe */
type Row = [number, number, number, number, number];
/** Gewand mit gestochenen Falten: je Falte Grat, Flanke, Tal. open = vorn offener Winkel (Umhang). */
function robe(rows: Row[], folds: number, seed: number, open = 0, sweep = 0.25): Part {
  const n = folds * 3 + (open ? 1 : 0), top = rows[rows.length - 1]![0], bot = rows[0]![0];
  return loft(rows.map(([y, rx, rz, cz, dp], j) => { const ring: V3[] = [], t = (y - bot) / (top - bot);
    for (let i = 0; i < n; i++) {
      const f = Math.floor(i / 3), m = i % 3, w = noise3((f % folds) * 1.9, seed, 2, seed), drift = (noise3((f % folds) * 1.3, t * 2, seed, seed) - 0.5) * 0.7 * (1 - t * 0.7), u = (f + [0, 0.38, 0.66][m]! + drift + (w - 0.5) * 0.35) / folds;
      const a = open ? open + (TAU - 2 * open) * (i === 0 ? 0 : i === n - 1 ? 1 : Math.min(1, Math.max(0, u))) : u * TAU + sweep * (1 - t), q = 1 + dp * [1, 0.15, -1][m]! * (0.55 + w * 0.9); ring.push([Math.sin(a) * rx * q, y, Math.cos(a) * rz * q + cz]);
    }
    return ring; }), !open);
}
/** Kapuze aus Spanten von der Stirn zum Nacken, mit eingezogener Innenkante. Ursprung = Kopfmitte. */
function hood(s: number, peak = 0.05): Part {
  const S: [number, number, number, number, number][] = [[0.13, 0.135, 0.17, 0.2, 0], [0.225, 0.19, 0.235, 0.27, peak], [0.15, 0.235, 0.275, 0.3, peak * 0.8], [0, 0.25, 0.29, 0.3, peak * 0.5], [-0.15, 0.215, 0.23, 0.28, 0.02], [-0.25, 0.13, 0.1, 0.24, 0], [-0.27, 0.04, -0.06, 0.2, 0]], n = 9;
  return loft(S.map(([z, w, h, d, pk]) => { const r: V3[] = []; for (let i = 0; i < n; i++) { const a = ((i / (n - 1)) * 2 - 1) * 2.25, c = Math.cos(a); r.push([Math.sin(a) * w * s * (c < 0 ? 1.12 : 1), (c > 0 ? c * h : c * d * 1.35) * s + (i === 4 ? pk * s : 0), (z - (c < 0 ? c * 0.05 : 0) - Math.abs(Math.sin(a)) * 0.03) * s]); } return r; }), false);
}
/** Ärmel: Querschnitte entlang des Arms, untere Hälfte hängt um drop durch */
function sleeve(path: V3[], r: number[], drop: number[]): Part {
  return loft(path.map((c, i) => { const a = path[Math.max(0, i - 1)]!, b = path[Math.min(path.length - 1, i + 1)]!; let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const l = Math.hypot(tx, ty, tz); tx /= l; ty /= l; tz /= l; let sx = -tz, sz = tx; const m = Math.hypot(sx, sz) || 1; sx /= m; sz /= m; const ux = -sz * ty, uy = sz * tx - sx * tz, uz = sx * ty, up = uy < 0 ? -1 : 1, ring: V3[] = [];
    for (let q = 0; q < 8; q++) { const an = (q / 8) * TAU, co = Math.cos(an) * r[i]!, si = Math.sin(an) * r[i]! * up; ring.push([c[0] + sx * co + ux * si, c[1] + uy * si - (Math.sin(an) < -0.1 ? drop[i]! * -Math.sin(an) : 0), c[2] + sz * co + uz * si]); } return ring; }), true, true);
}
/** Breites Schwert, Spitze bei y=0, Klinge bis h, darüber Griff */
function sword(b: Bag, h: number, w: number, x: number, y: number, z: number, k: Paint, metal: Paint) {
  const bl = new Part(), hw = w / 2, t = w * 0.2, P: [number, number][] = [[0.001, 0], [hw * 0.8, h * 0.13], [hw, h * 0.9], [hw, h]]; for (const [q, yy] of P) { bl.vert(-q, yy, 0); bl.vert(-q * 0.35, yy, t); bl.vert(q * 0.35, yy, t); bl.vert(q, yy, 0); bl.vert(q * 0.35, yy, -t); bl.vert(-q * 0.35, yy, -t); } for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const n = (i + 1) % 6; bl.quad(j * 6 + i, j * 6 + n, j * 6 + 6 + n, j * 6 + 6 + i); }
  b.add(bl.move(x, y, z), metal); b.add(plate([[-w * 1.7, 0.1 * w], [-w * 1.55, -0.28 * w], [0, 0], [w * 1.55, -0.28 * w], [w * 1.7, 0.1 * w], [w * 0.4, w * 0.5], [-w * 0.4, w * 0.5]], w * 0.36, 0.02).move(x, y + h, z), k);
  b.add(lathe([[w * 0.2, 0], [w * 0.17, w * 0.7], [w * 0.22, w * 1.5]], 6).move(x, y + h + w * 0.45, z), k); b.add(ico(w * 0.34, 1).move(x, y + h + w * 2.15, z), k);
}
/** Flügel: drei Lagen Schwungfedern an einem geschwungenen Knochen; side = ±1 */
function wing(b: Bag, side: number, s: number, k: Paint) {
  const arm: V3[] = [[0.1, 1.55, -0.24], [0.42, 2.05, -0.42], [0.78, 2.2, -0.46], [1.0, 1.95, -0.42]]; const at = (t: number): V3 => { const q = Math.min(2.999, t * 3), i = Math.floor(q), f = q - i, a = arm[i]!, c = arm[i + 1]!; return [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f, a[2] + (c[2] - a[2]) * f]; };
  const p = new Part(), feather = (l: number, w: number) => { const q = new Part(); q.vert(0, 0, 0.02); q.vert(0, -l * 0.8, 0.045); q.vert(w * 0.12, -l, 0); q.vert(w * 0.5, -l * 0.82, 0); q.vert(w * 0.5, -l * 0.15, 0); q.vert(-w * 0.5, -l * 0.15, 0); q.vert(-w * 0.42, -l * 0.8, 0); return q.tri(0, 1, 4).tri(1, 3, 4).tri(1, 2, 3).tri(0, 5, 1).tri(1, 5, 6).tri(1, 6, 2); };
  for (const [n, l0, l1, w, z, t0] of [[7, 1.05, 1.95, 0.2, 0, 0.12], [6, 0.7, 1.05, 0.2, 0.055, 0.08], [5, 0.38, 0.55, 0.2, 0.11, 0.05]] as const) for (let i = 0; i < n; i++) { const t = t0 + ((1 - t0) * i) / (n - 1), [x, y, zz] = at(t); p.add(feather(l0 + (l1 - l0) * t, w).rotZ(0.32 * t - 0.12).rotX(0.05).move(x, y, zz + z + i * 0.004)); }
  p.add(tube(arm, [0.075, 0.1, 0.09, 0.03], 6)); b.add(p.scale(s * side, s, s), k);
}
interface FigOpts { pose: 'sword' | 'pray' | 'shield'; seed: number; wings?: boolean; head?: boolean; cape?: boolean }
/** Verhüllte Gestalt, 2,3 m hoch, Blick nach +Z */
function figure(k: Kit, o: FigOpts): Bag {
  const b = new Bag(), S = carved(k), D = shade(k), s = o.seed, M: Paint = { ...S, c: k.t.rock };
  b.add(robe([[0, 0.6, 0.5, 0.02, 0.17], [0.12, 0.53, 0.44, 0.02, 0.16], [0.6, 0.41, 0.34, 0.03, 0.13], [1.08, 0.31, 0.23, 0.02, 0.06]], 9, s), S);
  b.add(robe([[1.04, 0.35, 0.27, 0.02, 0.07], [1.14, 0.33, 0.25, 0.02, 0.05], [1.4, 0.41, 0.28, 0.02, 0.05], [1.62, 0.44, 0.25, 0, 0.03], [1.8, 0.2, 0.16, 0, 0]], 8, s + 3), S);
  b.add(lathe([[0.335, 1.08], [0.355, 1.11], [0.345, 1.17], [0.32, 1.18]], 12, 0, false).scale(1, 1, 0.77).move(0, 0, 0.02), M); b.add(plate([[-0.06, 0], [0.06, 0], [0.085, -0.62], [0, -0.7], [-0.085, -0.62]], 0.04).rotX(-0.13).move(0.03, 1.14, 0.29), M);
  if (o.cape !== false) b.add(robe([[0.03, 0.78, 0.66, -0.1, 0.13], [0.5, 0.66, 0.54, -0.08, 0.12], [1.1, 0.56, 0.42, -0.05, 0.08], [1.58, 0.53, 0.33, -0.02, 0.04], [1.78, 0.34, 0.24, -0.01, 0.01]], 9, s + 7, o.pose === 'pray' ? 0.8 : 1.0), S);
  b.add(robe([[1.42, 0.5, 0.38, 0.02, 0.09], [1.62, 0.44, 0.33, 0.02, 0.06], [1.82, 0.24, 0.2, 0.01, 0.03], [1.9, 0.17, 0.16, 0.02, 0]], 8, s + 11), S);
  if (o.head !== false) { const bow = o.pose === 'pray' ? 0.42 : 0.24, h = new Bag(); h.add(hood(1), S); h.add(ico(1, 1).scale(0.115, 0.17, 0.12).move(0, -0.03, 0.06), D); h.add(plate([[-0.025, -0.06], [0.025, -0.06], [0.012, 0.06], [-0.012, 0.06]], 0.06, 0.01).move(0, -0.03, 0.18), M); h.each((p) => p.rotX(bow).move(0, 2.02, 0.05 + bow * 0.12)); b.items.push(...h.items); }
  const arm = (x: number, path: V3[], drop: number[]) => { const q = path.map(([a, y, z]) => [a * x, y, z] as V3); b.add(sleeve(q, [0.15, 0.155, 0.15, 0.165], drop), S); };
  if (o.pose === 'sword') { sword(b, 0.98, 0.21, 0, 0, 0.62, M, S); for (const x of [1, -1]) { arm(x, [[0.4, 1.62, 0], [0.55, 1.28, 0.16], [0.4, 1.2, 0.4], [0.2, 1.31, 0.55]], [0, 0.02, 0.12, 0.2]); b.add(box(0.14, 0.12, 0.17, 0.035).rotY(-0.5 * x).move(0.075 * x, 1.27 + (x > 0 ? 0.09 : 0), 0.6), M); } }
  if (o.pose === 'pray') { for (const x of [1, -1]) { arm(x, [[0.4, 1.6, 0], [0.5, 1.2, 0.14], [0.32, 1.2, 0.36], [0.12, 1.38, 0.45]], [0, 0.06, 0.28, 0.42]); b.add(box(0.05, 0.28, 0.13, 0.02).rotX(0.32).rotZ(0.1 * x).move(0.035 * x, 1.4, 0.42), M); } }
  if (o.pose === 'shield') { arm(1, [[0.42, 1.6, 0], [0.64, 1.34, 0.1], [0.68, 1.3, 0.3], [0.64, 1.42, 0.42]], [0, 0.03, 0.1, 0.16]); arm(-1, [[0.42, 1.6, 0], [0.56, 1.24, 0.14], [0.44, 1.16, 0.36], [0.3, 1.18, 0.44]], [0, 0.03, 0.12, 0.14]);
    b.add(tube([[0.62, 0, 0.5], [0.62, 1.4, 0.48], [0.62, 2.35, 0.46]], [0.036, 0.034, 0.03], 6), M); b.add(plate([[0, 0], [0.13, 0.14], [0.1, 0.34], [0, 0.72], [-0.1, 0.34], [-0.13, 0.14]], 0.06, 0.025).move(0.62, 2.3, 0.46), S); b.add(box(0.13, 0.15, 0.14, 0.03).move(0.62, 1.38, 0.46), M);
    const sh = plate([[0, -0.66], [0.27, -0.36], [0.36, 0.1], [0.33, 0.42], [0, 0.5], [-0.33, 0.42], [-0.36, 0.1], [-0.27, -0.36]], 0.09, 0.05); sh.map((x, y, z) => [x, y, z - x * x * 0.5]); b.add(sh.move(-0.32, 0.78, 0.56), S); b.add(plate([[0, -0.42], [0.08, 0.02], [0.24, 0.08], [0.08, 0.16], [0, 0.4], [-0.08, 0.16], [-0.24, 0.08], [-0.08, 0.02]], 0.07, 0.02).move(-0.32, 0.8, 0.61), M); }
  if (o.wings) { wing(b, 1, 1, { ...S, noAo: true }); wing(b, -1, 1, { ...S, noAo: true }); }
  return b;
}
/** Sockel mit Fuß, Schaft samt vertieftem Feld und Gesims; liefert Oberkante */
function plinth(k: Kit, w: number, h: number, chip = 0.02): number {
  const S = k.stone(); k.add(box(w * 1.28, h * 0.24, w * 1.28, 0.05, 2).rough(chip, 2, 3), S); k.add(box(w * 1.12, h * 0.12, w * 1.12, 0.04).move(0, h * 0.24, 0), S); k.add(box(w, h * 0.46, w, 0.05, 2).rough(chip, 2, 5).move(0, h * 0.34, 0), S);
  for (let i = 0; i < 4; i++) k.add(plate([[-w * 0.34, 0], [w * 0.34, 0], [w * 0.34, h * 0.3], [-w * 0.34, h * 0.3]], 0.05, 0.03).move(0, h * 0.42, w * 0.5 + 0.005).rotY(i * Math.PI / 2), k.stone({ c: k.t.rock })); k.add(box(w * 1.2, h * 0.2, w * 1.2, 0.06, 2).rough(chip, 2, 9).move(0, h * 0.8, 0), S); return h;
}
ruin('statue', 3, (k, v) => {
  const y = plinth(k, 1.12, 0.8), b = figure(k, { pose: (['sword', 'pray', 'shield'] as const)[v]!, seed: v * 5 + 2, wings: v === 1, cape: v !== 1 }); b.each((p) => p.scale(1.12).move(0, y, 0)).into(k);
}, true);
ruin('statue_broken', 3, (k, v) => {
  const y = plinth(k, 1.12, 0.62, 0.045), S = carved(k);
  if (v === 0) { // kopflos, Haupt liegt am Sockel
    const b = figure(k, { pose: 'sword', seed: 4 }); b.cut(jag(1.86, 0.07, 0.35, 0.1)); b.each((p) => p.scale(1.12).rotZ(0.05).move(0, y, 0)).into(k); const h = new Bag(); h.add(hood(1), S); h.add(ico(1, 1).scale(0.12, 0.18, 0.13).move(0, -0.03, 0.06), shade(k)); h.cut(jag(-0.24, 0.05), -1); h.each((p) => p.scale(1.15).rotX(-0.7).rotZ(1.0).rotY(0.7).move(1.1, 0.22, 0.8)).into(k); heap(k, 6, 0.6, 0.24, 1.0, 0.3, S);
  } else if (v === 1) { // in der Hüfte gebrochen
    const lo = figure(k, { pose: 'pray', seed: 9, cape: true }), up = figure(k, { pose: 'pray', seed: 9, cape: true }); lo.cut(jag(0.98, 0.1, 0.45, 0.2)).each((p) => p.scale(1.12).move(0, y, 0)).into(k); up.cut(jag(1.0, 0.08, 0.3, 0), -1).each((p) => p.move(0, -1.1, 0).scale(1.12).rotX(-1.35).rotY(0.75).move(1.0, 0.42, 1.15)).into(k); heap(k, 7, 0.75, 0.26, 0.9, -0.1, S);
  } else { // gestürzt, nur der Saum steht noch
    figure(k, { pose: 'shield', seed: 6 }).cut(jag(0.42, 0.1, -0.3, 0.3)).each((p) => p.scale(1.12).move(0, y, 0)).into(k); figure(k, { pose: 'sword', seed: 6 }).cut(jag(0.5, 0.1), -1).each((p) => p.move(0, -0.5, 0).scale(1.12).rotX(1.5).rotZ(0.15).rotY(-0.5).move(-0.1, 0.5, 1.15)).into(k); heap(k, 6, 0.7, 0.25, 0.9, 0.7, S);
  }
}, true);

/** Kniender Riese mit aufgestütztem Schwert, etwa 6,5 m */
function giant(k: Kit, ruined: boolean) {
  const S = carved(k, { topAmt: k.t.mossAmt * 0.55 }), M: Paint = { ...S, c: k.t.rock }, D = shade(k), b = new Bag();
  k.add(box(5.0, 0.34, 5.0, 0.1, 5).rough(0.05, 1.2, 2), k.stone()); k.add(box(4.4, 0.3, 4.4, 0.08, 4).rough(0.04, 1.3, 4).move(0, 0.32, 0), k.stone());
  // Umhang, Waffenrock, Rumpf
  b.add(robe([[0, 1.75, 1.75, -0.55, 0.1], [0.5, 1.5, 1.45, -0.45, 0.11], [1.6, 1.28, 1.05, -0.25, 0.1], [2.8, 1.14, 0.74, -0.1, 0.07], [3.35, 0.98, 0.56, -0.02, 0.03], [3.6, 0.55, 0.42, 0.06, 0.01]], 12, 21, 1.15), S);
  b.add(robe([[0.5, 0.86, 0.95, 0.05, 0.13], [1.0, 0.8, 0.85, 0.05, 0.11], [1.75, 0.66, 0.56, 0, 0.05]], 9, 13), S);
  b.add(loft(([[1.7, 0.64, 0.5, 0], [2.05, 0.58, 0.46, 0.03], [2.75, 0.84, 0.6, 0.1], [3.2, 0.86, 0.55, 0.1], [3.5, 0.5, 0.42, 0.1], [3.68, 0.3, 0.3, 0.12]] as [number, number, number, number][]).map(([y, rx, rz, cz]) => { const r: V3[] = []; for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; r.push([Math.sin(a) * rx, y, Math.cos(a) * rz * (i === 0 ? 1.12 : 1) + cz]); } return r; })), S);
  for (let i = 0; i < 3; i++) b.add(lathe([[0.74 - i * 0.05, 1.42 + i * 0.2], [0.76 - i * 0.05, 1.47 + i * 0.2], [0.62 - i * 0.03, 1.7 + i * 0.2]], 14, 0, false).scale(1, 1, 0.8), M);
  b.add(plate([[-0.34, 0.32], [0, 0.18], [0.34, 0.32], [0.24, -0.12], [0, -0.42], [-0.24, -0.12]], 0.16, 0.06).rotX(-0.12).move(0, 2.86, 0.72), M);
  const limb = (path: V3[], r: number[]) => b.add(tube(path, r, 9, 0.06, 3), S), knee = (x: number, y: number, z: number, s: number) => b.add(lathe([[s, 0], [s * 1.05, s * 0.2], [s * 0.75, s * 0.62], [0.001, s * 0.85]], 9).rotX(1.35).move(x, y, z), M);
  limb([[-0.42, 1.65, 0.05], [-0.62, 1.95, 0.75], [-0.72, 2.02, 1.3]], [0.44, 0.43, 0.36]); limb([[-0.72, 2.0, 1.28], [-0.74, 1.1, 1.36], [-0.74, 0.22, 1.3]], [0.36, 0.33, 0.25]); knee(-0.73, 1.98, 1.4, 0.4); b.add(box(0.5, 0.34, 0.95, 0.12).taper(0, 0.34, 1, 0.8).move(-0.74, 0, 1.5), M);
  limb([[0.45, 1.6, 0.05], [0.62, 1.0, 0.55], [0.7, 0.38, 0.98]], [0.46, 0.42, 0.36]); limb([[0.7, 0.34, 0.95], [0.72, 0.3, 0.1], [0.72, 0.3, -0.9]], [0.36, 0.32, 0.22]); knee(0.72, 0.42, 1.12, 0.38);
  // Schwert, Arme, Schulterplatten
  sword(b, 2.35, 0.46, 0.05, 0, 1.62, M, S);
  for (const x of [1, -1]) { if (ruined && x > 0) { b.add(clip(tube([[1.0, 3.15, 0.05], [1.2, 2.4, 0.2]], [0.34, 0.3], 9), jag(2.75, 0.12, 0.3), -1), S); } else { b.add(tube([[1.0 * x, 3.15, 0.05], [1.22 * x, 2.5, 0.4], [1.16 * x, 2.32, 0.62]], [0.35, 0.32, 0.29], 9), S); b.add(tube([[1.18 * x, 2.32, 0.55], [0.72 * x, 2.5, 1.18], [0.24 * x, 2.88, 1.56]], [0.31, 0.29, 0.2], 9), S); b.add(lathe([[0.36, 0], [0.4, 0.06], [0.33, 0.36], [0.26, 0.4]], 9, 0, false).rotX(1.0).rotY(-0.72 * x).move(0.9 * x, 2.36, 0.88), M); b.add(box(0.34, 0.3, 0.4, 0.09).rotY(-0.4 * x).move(0.12 * x + 0.05, 2.72 + (x > 0 ? 0.26 : 0), 1.6), M); }
    for (let i = 0; i < 3; i++) b.add(lathe([[0.56 - i * 0.05, 0], [0.58 - i * 0.05, 0.06], [0.46 - i * 0.04, 0.3], [0.2, 0.46], [0.001, 0.5]], 11, 0, false).scale(1, 0.95, 1.08).rotZ(-0.62 * x + i * 0.16 * x).move((1.12 - i * 0.12) * x, 2.86 + i * 0.17, 0.04), i === 1 ? M : S); }
  // Haupt mit Kapuze und Dornenkrone
  const h = new Bag(); h.add(robe([[-0.72, 0.62, 0.5, -0.02, 0.09], [-0.5, 0.52, 0.42, 0, 0.06], [-0.3, 0.4, 0.34, 0, 0.02]], 8, 5), S); h.add(hood(1.95, 0.07), S); h.add(ico(1, 1).scale(0.23, 0.34, 0.24).move(0, -0.06, 0.12), D); h.add(plate([[-0.05, -0.12], [0.05, -0.12], [0.025, 0.13], [-0.025, 0.13]], 0.12, 0.02).move(0, -0.06, 0.36), M);
  for (let i = 0; i < 9; i++) { const a = ((i / 8) * 2 - 1) * 2.1, l = 0.8 - Math.abs(i - 4) * 0.07; if (ruined && (i === 2 || i === 7)) continue; h.add(plate([[-0.13, 0], [0.13, 0], [0.09, l * 0.4], [0, l], [-0.09, l * 0.4]], 0.1, 0.03).rotX(0.3).move(0, 0.22, 0.56).rotY(a), M); } h.add(lathe([[0.55, 0.08], [0.62, 0.13], [0.61, 0.27], [0.53, 0.31]], 14, 0, false), M);
  if (!ruined) { h.each((p) => p.rotX(0.38).move(0, 4.02, 0.32)); b.items.push(...h.items); } else { h.cut(jag(-0.42, 0.08), -1); h.each((p) => p.rotX(-0.35).rotZ(0.95).rotY(0.9).move(1.9, 0.0, 1.95)); b.items.push(...h.items); }
  b.each((p) => p.scale(1.24).move(0, 0.6, -0.3)).into(k); if (ruined) heap(k, 9, 1.1, 0.36, 2.0, 0.3, k.stone());
  creeper(k, 1.1, 1.6, 34, (p) => p.rotY(0.5).move(1.15, 4.3, 0.75)); creeper(k, 2.2, 0.6, 26, (p) => p.move(-0.9, 0.36, 2.5));
}
ruin('statue_giant', 2, (k, v) => giant(k, v === 1), true);
