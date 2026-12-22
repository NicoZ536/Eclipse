import { flutter } from '../core/move';
import { box, ico, lathe, Part, plate, tube, type V3 } from '../geo/Part';
import { drapePh, type Kit } from './kit';
import { ivy, ruin, tuft } from './masonry';
import { DISC, STITCH, beam, carved, creeper, disc, emblem, heap, loft, merlons, mix, pennant, profileTop, rope, shade, timber, voussoirs, wall, wrap } from './stonework';

type Top = (x: number) => number;
/** Fensternische: spitzbogiger Rahmen mit tiefem Schatten; xf stellt sie an die Wand */
function lancet(k: Kit, w: number, h: number, xf: (p: Part) => Part) {
  const o = (q: number): [number, number][] => [[-w / 2 - q, -q], [w / 2 + q, -q], [w / 2 + q, h * 0.62], [w * 0.28 + q * 0.6, h * 0.86 + q * 0.4], [0, h + q * 1.2], [-w * 0.28 - q * 0.6, h * 0.86 + q * 0.4], [-w / 2 - q, h * 0.62]];
  k.add(xf(plate(o(0.13), 0.16, 0.045)), carved(k)); k.add(xf(plate(o(0), 0.19, 0.01)), shade(k)); k.add(xf(box(w + 0.42, 0.13, 0.32, 0).move(0, -0.2, 0.04)), carved(k));
}
/** Viereckiger Turm aus vier Wandscheiben mit eigener Abbruchlinie; Innenseiten bleiben sichtbar */
function squareTower(k: Kit, x: number, z: number, w: number, d: number, h: number, t: [Top?, Top?, Top?, Top?], hole?: (x: number, y: number) => boolean) {
  const T = 0.42, o = { bh: 0.71, bw: 1.42, back: t.some((q) => q) ? 'flat' as const : 'none' as const, bevel: 0.07 };
  wall(k, w, h, T, { ...o, top: t[0], hole, xf: (p) => p.move(x, 0, z + d / 2 - T / 2) }); wall(k, d - 0.1, h, T, { ...o, top: t[1], xf: (p) => p.rotY(Math.PI / 2).move(x + w / 2 - T / 2 + 0.02, 0, z) }); wall(k, w, h, T, { ...o, top: t[2], xf: (p) => p.rotY(Math.PI).move(x, 0, z - d / 2 + T / 2) }); wall(k, d - 0.1, h, T, { ...o, top: t[3], xf: (p) => p.rotY(-Math.PI / 2).move(x - w / 2 + T / 2 - 0.02, 0, z) });
  k.add(box(w + 0.3, 0.45, d + 0.3, 0.09, 3).rough(0.03, 1.5, x * 3).move(x, -0.05, z), carved(k));
}
/** Zinnen auf allen vier Seiten einer Plattform */
function battlements(k: Kit, x: number, z: number, w: number, d: number, y: number, skip: (side: number, i: number) => boolean = () => false) {
  const S = carved(k); k.add(box(w + 0.34, 0.26, d + 0.34, 0.07, 3).rough(0.02, 1.5, 3).move(x, y, z), S);
  for (let s = 0; s < 4; s++) { const L = s % 2 ? d : w, D = s % 2 ? w : d; merlons(k, L + 0.25, 0.62, 0.36, 3, S, (p) => p.move(0, y + 0.24, D / 2 - 0.02).rotY((s * Math.PI) / 2).move(x, 0, z), (i) => skip(s, i)); }
  for (let s = 0; s < 4; s++) { const L = s % 2 ? d : w, D = s % 2 ? w : d; for (let i = 0; i < 4; i++) k.add(box(0.2, 0.34, 0.26, 0).move(-L / 2 + (L * (i + 0.5)) / 4, y - 0.33, D / 2 + 0.06).rotY((s * Math.PI) / 2).move(x, 0, z), S); }
}
const flag = (k: Kit, w: number, h: number, x: number, y: number, z: number, torn: number) => { k.add(tube([[x - w * 0.6, y, z], [x + w * 0.6, y, z]], [0.04], 5), timber(k)); k.drape(w, h, x, y, z + 0.03, 0, pennant(k), torn); if (h > 2) k.moving(flutter(y, h, 0, drapePh(x, z + 0.03)), () => k.add(disc(w * 0.17).move(x, y - h * 0.36, z + 0.165), DISC).add(emblem(w * 0.36).move(x, y - h * 0.36, z + 0.17), STITCH)); };

ruin('gatehouse', 2, (k, v) => {
  const S = carved(k), X = 3.35, W = 2.7, D = 3.1, H = 6.4, cy = 2.3, r = 1.6; const full: Top | undefined = undefined;
  squareTower(k, -X, 0, W, D, H, [full, full, full, full]); battlements(k, -X, 0, W, D, H - 0.05, (s, i) => v === 1 && (s * 3 + i) % 4 === 1);
  // rechter Turm: zur Außenseite eingestürzt
  const lo = v ? 2.2 : 3.2; squareTower(k, X, 0, W, D, H, [profileTop([[-1.35, 5.6], [-0.4, 4.9], [0.5, lo + 0.6], [1.35, lo - 0.6]], 0.2, 3), profileTop([[-1.5, lo - 0.6], [0, lo - 0.9], [1.5, lo + 0.9]], 0.3, 5), profileTop([[-1.35, lo + 0.6], [0, 5.2], [1.35, 6.4]], 0.2, 8), profileTop([[-1.5, 6.4], [1.5, 5.6]], 0.2, 2)]);
  for (let i = 0; i < 4; i++) k.add(beam([X - 1.1 + i * 0.62, 3.0, -1.35], [X - 1.1 + i * 0.62, i === 3 ? 2.1 : 3.0, i === 3 ? 0.6 : 1.35], 0.16, 0.18, i), timber(k)); for (let i = 0; i < 4; i++) k.add(box(1.5 - i * 0.18, 0.06, 0.38, 0.015).rotY(k.rnd(-0.06, 0.06)).move(X - 0.5, 3.1, -1.05 + i * 0.42), timber(k));
  // Torbau
  const arch = (x: number, y: number) => Math.hypot(x, Math.max(0, y - cy)) < r + 0.42; for (const s of [1, -1]) { wall(k, 4.1, 4.9, 0.45, { bh: 0.7, bw: 1.2, back: 'flat', hole: arch, xf: (p) => (s < 0 ? p.rotY(Math.PI) : p).move(0, 0, s * 0.95) }); k.add(voussoirs(k, r, r + 0.55, 0.66, 9, { cy, bevel: s > 0 ? 0.05 : 0 }).move(0, 0, s * 0.95), S); for (const q of [1, -1]) { k.block(0.5, cy - 0.14, 0.62, q * (r + 0.24), 0, s * 0.95, S, { segs: 3, rough: 0.02 }); k.block(0.66, 0.16, 0.76, q * (r + 0.24), cy - 0.15, s * 0.95, S); } }
  { const a: V3[][] = [1.0, -1.0].map((z) => { const q: V3[] = [[r + 0.05, 0, z]]; for (let i = 0; i <= 8; i++) { const t = (i / 8) * Math.PI; q.push([Math.cos(t) * (r + 0.05), cy + Math.sin(t) * (r + 0.05), z]); } q.push([-r - 0.05, 0, z]); return q; }); k.add(loft(a, false).flip(), k.stone({ topAmt: 0 })); }
  k.add(box(4.2, 0.24, 2.5, 0.06, 4).rough(0.02, 1.4, 6).move(0, 4.88, 0), S); for (const s of [1, -1]) merlons(k, 4.0, 0.6, 0.36, 4, S, (p) => p.move(0, 5.1, 1.05).rotY(s > 0 ? 0 : Math.PI), (i) => (s > 0 ? i === 3 : i === (v ? 1 : 0)));
  // halb hochgezogenes Fallgatter
  const M = k.metal(), gy = v ? 1.5 : 2.55, bar = (x: number) => cy + Math.sqrt(Math.max(0, r * r - x * x)); for (let i = -3; i <= 3; i++) { const x = i * 0.42; k.add(tube([[x, gy, 0.35], [x, gy + 0.22, 0.35], [x, bar(x), 0.35]], [0.012, 0.05, 0.05], 5), M); } for (let j = 0; j < 3; j++) { const y = gy + 0.4 + j * 0.5, w = y > cy ? Math.sqrt(Math.max(0, r * r - (y - cy) ** 2)) : r; if (w > 0.3) k.add(box(w * 2, 0.08, 0.07, 0.015).move(0, y, 0.35), M); }
  k.add(plate([[0, -0.62], [0.34, -0.3], [0.42, 0.34], [0, 0.46], [-0.42, 0.34], [-0.34, -0.3]], 0.22, 0.06).move(0, 4.5, 1.24), S); k.add(plate([[0, -0.36], [0.09, 0], [0.24, 0.08], [0.09, 0.14], [0, 0.32], [-0.09, 0.14], [-0.24, 0.08], [-0.09, 0]], 0.1, 0.03).move(0, 4.48, 1.36), k.metal({ c: '#c8a860' }));
  for (const y of [2.0, 4.4]) lancet(k, 0.3, 1.05, (p) => p.move(-X - 0.75, y, D / 2 + 0.02)); lancet(k, 0.34, 1.1, (p) => p.move(X - 0.65, 3.4, D / 2 + 0.02)); lancet(k, 0.3, 1.1, (p) => p.rotY(-Math.PI / 2).move(-X - W / 2 - 0.02, 3.6, 0)); lancet(k, 0.3, 1.1, (p) => p.rotY(Math.PI).move(-X, 3.6, -D / 2 - 0.02));
  flag(k, 0.85, 2.4, -X + 0.35, 4.9, D / 2 + 0.14, 0.45); if (!v) flag(k, 0.8, 1.5, X - 0.6, 3.1, D / 2 + 0.14, 0.9);
  heap(k, 14, 1.5, 0.5, X + 1.5, 1.0, k.stone()); heap(k, 4, 0.8, 0.34, X - 0.2, 2.1, k.stone()); ivy(k, -X - 1.3, -X - 0.3, 3.6, D / 2 + 0.1, 6, 2.2); ivy(k, X - 1.2, X + 0.3, 2.7, D / 2 + 0.1, 5, 1.6); for (const x of [-4.4, -2.2, 2.1, 4.9]) tuft(k, x, D / 2 + 0.4, 0.34);
}, true, 3);

ruin('tower_ruin', 2, (k, v) => {
  const S = carved(k); if (v === 0) {
    const R = 2.3, C = Math.PI * R, top = profileTop([[-C, 7.6], [-4.4, 7.6], [-2.6, 6.2], [-1.3, 4.4], [0.6, 3.9], [2.0, 2.0], [3.4, 1.5], [4.6, 3.6], [5.8, 7.6], [C, 7.6]], 0.15, 3), W = wrap(R, 0.035);
    const door = (x: number, y: number) => Math.abs(x) < 0.72 && y < 2.5; wall(k, C * 2, 7.6, 0.48, { bh: 0.585, bw: 1.03, back: 'flat', bevel: 0.075, top, hole: door, xf: W });
    k.add(voussoirs(k, 0.62, 1.05, 0.7, 7, { cy: 1.75 }).move(0, 0, R + 0.02), S); for (const s of [1, -1]) k.block(0.42, 1.75, 0.66, s * 0.83, 0, R - 0.02, S, { segs: 3, rough: 0.02 }); k.block(1.5, 0.16, 0.8, 0, 0, R + 0.25, S, { rough: 0.02 });
    // Fußring, Kragsteine und Zinnen auf dem stehenden Teil
    for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; if (i === 0 || i === 4) continue; k.add(box(0.96, 0.34, 0.5, 0.07).rough(0.03, 2, i).move(0, 0, R + 0.16).rotY(a), S); }
    const n = 14, r1 = R - 0.27; for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * 6.283 - Math.PI, x = a * R; if (top(x) < 7) continue; k.add(box(1.0, 0.24, 0.75, 0.06).rough(0.02, 2, i).move(0, 7.6, r1 + 0.12).rotY(a), S); k.add(box(0.24, 0.36, 0.34, 0).move(0, 7.26, r1 + 0.36).rotY(a), S); if (i % 2) { k.add(box(0.78, 0.68, 0.36, 0.06).rough(0.03, 2, i).move(0, 7.84, r1 + 0.3).rotY(a), S); k.add(box(0.88, 0.12, 0.44, 0).move(0, 8.5, r1 + 0.3).rotY(a), S); } }
    // Wendeltreppe an der Innenwand, Balkendecke
    for (let i = 0; i < 13; i++) { const a = Math.PI * 0.62 + i * 0.27; k.add(box(0.62, 0.17, 1.0, 0).move(0, 0.35 + i * 0.36, R - 0.72).rotY(a), S); }
    for (let i = 0; i < 4; i++) { const x = -1.35 + i * 0.75, z = Math.sqrt(R * R - x * x) - 0.3; k.add(beam([x, 4.75, -z], [x, i === 3 ? 3.4 : 4.75, i === 3 ? 0.5 : 0.2 + (i % 2) * 0.7], 0.17, 0.2, i), timber(k)); } for (let i = 0; i < 4; i++) k.add(box(1.7 - i * 0.24, 0.06, 0.36, 0.015).rotY(k.rnd(-0.07, 0.07)).move(-0.6 - i * 0.05, 4.87, -1.5 + i * 0.4), timber(k));
    for (const [a, y] of [[-0.75, 2.6], [-2.2, 4.6], [2.75, 5.0], [-1.45, 5.4]] as const) lancet(k, 0.32, 1.1, (p) => p.move(0, y, R + 0.2 - y * 0.035).rotY(a));
    heap(k, 18, 1.5, 0.52, 2.7, 1.7, k.stone()); heap(k, 6, 0.9, 0.36, 0.6, -0.2, k.stone()); creeper(k, 2.6, 3.4, 90, (p) => wrap(R + 0.24, 0.035)(p.move(-2.3, 4.9, 0)));
    for (let i = 0; i < 5; i++) tuft(k, Math.sin(i * 1.25 - 0.6) * (R + 0.6), Math.cos(i * 1.25 - 0.6) * (R + 0.6), 0.36);
  } else {
    const w = 3.6, h = 6.2; squareTower(k, 0, 0, w, w, h, [undefined, profileTop([[-1.8, 6.2], [-0.3, 5.2], [0.8, 3.4], [1.8, 2.8]], 0.2, 4), profileTop([[-1.8, 2.8], [-0.5, 3.6], [0.6, 5.6], [1.8, 6.2]], 0.2, 6), undefined], (x, y) => Math.abs(x + 0.5) < 0.6 && y < 2.2);
    k.add(voussoirs(k, 0.55, 0.95, 0.62, 7, { cy: 1.6 }).move(-0.5, 0, w / 2 - 0.1), S); for (const s of [1, -1]) k.block(0.38, 1.6, 0.6, -0.5 + s * 0.74, 0, w / 2 - 0.12, S, { segs: 3, rough: 0.02 });
    k.block(w + 0.24, 0.2, 0.62, 0, 3.05, w / 2 - 0.12, S, { segs: 4, rough: 0.02 }); k.block(0.62, 0.2, w + 0.2, -w / 2 + 0.12, 3.05, 0, S, { segs: 4, rough: 0.02 });
    // auskragender Wehrgang und halb zerstörter Dachstuhl
    const Wd = timber(k), y = h - 0.02, q = w / 2 + 0.35; for (const [a, b] of [[[-q, y, q], [q, y, q]], [[-q, y, -q], [-q, y, q]], [[-q, y, -q], [0.2, y, -q]], [[q, y, q], [q, y, 0.3]]] as [V3, V3][]) k.add(beam(a, b, 0.2, 0.22, a[0] * 3), Wd); for (let i = 0; i < 5; i++) { k.add(beam([-q + 0.2 + i * 0.8, y - 0.65, w / 2], [-q + 0.2 + i * 0.8, y, q], 0.11, 0.12, i), Wd); k.add(beam([-w / 2, y - 0.65, -q + 0.4 + i * 0.75], [-q, y, -q + 0.4 + i * 0.75], 0.11, 0.12, i + 7), Wd); }
    const A: V3 = [-0.1, y + 2.6, -0.1], shingle = () => k.wood({ c: mix(k.t.wood, k.t.stone, k.rnd(0.15, 0.55)), top: k.t.moss, topAmt: k.t.mossAmt * 0.5 }); for (const c of [[-q, y, q], [q, y, q], [-q, y, -q], [-q, y, 0], [0, y, q]] as V3[]) k.add(beam(c, A, 0.14, 0.15, c[0] * 2 + c[2]), Wd);
    for (let side = 0; side < 2; side++) for (let r = 0; r < 7; r++) { const t = r / 7, L = q * 2 * (1 - t), n = Math.max(1, Math.round(L / 0.62)); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; if (side === 0 && u > 0.72 - k.rnd(0, 0.18) + t * 0.1) continue; if (side && u < 0.2 + k.rnd(0, 0.15)) continue; k.add(box(L / n - 0.02, 0.05, 0.62, 0).rotX(0.84).rotZ(k.rnd(-0.03, 0.03)).move((u - 0.5) * L, y + 0.05 + t * 2.55, q * (1 - t) - 0.06).rotY(side ? -Math.PI / 2 : 0), shingle()); } }
    lancet(k, 0.36, 1.15, (p) => p.move(0.7, 4.0, w / 2 + 0.02)); lancet(k, 0.34, 1.1, (p) => p.rotY(-Math.PI / 2).move(-w / 2 - 0.02, 4.0, 0.3)); lancet(k, 0.3, 0.9, (p) => p.rotY(-Math.PI / 2).move(-w / 2 - 0.02, 1.5, -0.5)); heap(k, 16, 1.4, 0.5, 2.2, -0.9, k.stone()); k.add(beam([1.4, 0.3, 2.4], [2.9, 0.9, -0.2], 0.17, 0.18, 5), Wd); ivy(k, 0.4, 1.6, 3.0, w / 2 + 0.2, 5, 1.8); for (const x of [-1.8, 0.5, 1.7]) tuft(k, x, w / 2 + 0.4, 0.34);
  }
}, true, 3);

ruin('house_ruin', 2, (k, v) => {
  const S = carved(k), Wd = timber(k), w = 5.6, d = 4.4, h = 2.4, T = 0.42, rise = 2.1, o = { bh: 0.52, bw: 1.08 }, hx = w / 2 - T / 2, hz = d / 2 - T / 2, eave = d / 2 + 0.35, slope = Math.atan2(rise, eave);
  const door = (x: number, y: number) => Math.abs(x + 0.9) < 0.62 && y < 2.05, win = (x: number, y: number) => Math.abs(x - 1.1) < 0.55 && y > 0.85 && y < 1.85;
  wall(k, w, h, T, { ...o, hole: (x, y) => door(x, y) || win(x, y), top: profileTop(v ? [[-2.8, 1.4], [-1.6, 2.4], [0.2, 2.4], [1.8, 1.2], [2.8, 0.6]] : [[-2.8, 2.4], [1.4, 2.4], [2.0, 1.7], [2.8, 1.1]], 0.08, 4), xf: (p) => p.move(0, 0, hz) });
  wall(k, w, h, T, { ...o, back: 'flat', top: profileTop(v ? [[-2.8, 0.9], [-0.5, 1.6], [1, 2.4], [2.8, 2.4]] : [[-2.8, 1.6], [-1.6, 2.4], [2.8, 2.4]], 0.08, 6), xf: (p) => p.rotY(Math.PI).move(0, 0, -hz) });
  const gable = (cut: Top): Top => (x) => Math.min(h + rise * (1 - Math.abs(x) / (d / 2 + 0.1)) + 0.1, cut(x)); for (const s of [1, -1]) wall(k, d, h + rise, T, { ...o, top: gable(profileTop(s < 0 ? [[-2, 9], [2, 9]] : v ? [[-2.2, 2.6], [0, 1.8], [2.2, 1.0]] : [[-2.2, 1.2], [-0.4, 2.6], [0.6, 3.7], [2.2, 3.9]], 0.2, 3)), hole: s < 0 ? (x, y) => Math.abs(x) < 0.35 && y > 2.6 && y < 3.4 : undefined, xf: (p) => p.rotY((s * Math.PI) / 2).move(s * hx, 0, 0) });
  k.block(1.75, 0.24, T + 0.12, -0.9, 2.02, hz, Wd, { rough: 0.02, segs: 3 }); for (const s of [1, -1]) k.block(0.16, 2.02, T + 0.06, -0.9 + s * 0.6, 0, hz, Wd, { segs: 2 }); k.block(1.5, 0.16, T + 0.2, 1.1, 0.74, hz, S); k.block(1.5, 0.2, T + 0.1, 1.1, 1.88, hz, Wd, { segs: 2 }); k.add(box(0.08, 1.0, 0.1, 0.01).move(1.1, 0.88, hz), Wd); k.block(1.5, 0.12, 0.7, -0.9, 0, hz + 0.45, S, { rough: 0.02 });
  k.add(box(0.95, 1.9, 0.08, 0.02).rotY(1.05).rotZ(-0.05).move(-1.15, 0.02, hz + 0.45), k.wood({ c: mix(k.t.wood, k.t.cloth, 0.12) }));
  // Dachstuhl: First, Pfetten, Sparren; hinten noch Schindeln
  const ry = h + rise, x1 = v ? 0.6 : 2.4; k.add(beam([-hx, ry, 0], [x1, ry - (v ? 0.5 : 0.1), 0.05], 0.2, 0.22, 1), Wd); if (!v) k.add(beam([1.9, 0, 0.05], [1.9, ry - 0.15, 0.05], 0.2, 0.2, 2), Wd); k.add(beam([-hx, h, -hz], [hx, h, -hz], 0.18, 0.2, 3), Wd); if (!v) k.add(beam([-hx, h, hz], [1.5, h, hz], 0.18, 0.2, 4), Wd);
  for (let i = 0; i < 6; i++) { const x = -2.35 + i * 0.86; if (x < x1) k.add(beam([x, h - 0.28, -eave], [x, ry + 0.06, 0], 0.12, 0.14, i), Wd); if (x < x1 - 0.2 && i !== 3) k.add(beam([x, h - 0.28, eave], [x, ry + 0.06, 0], 0.12, 0.14, i + 9), Wd); else k.add(beam([x + 0.3, 0.1, 0.9], [x - 0.2, 2.2, -1.2], 0.12, 0.13, i + 20), Wd); if (i % 2 && x < x1) k.add(beam([x, h + 0.85, -1.3], [x, h + 0.85, 1.3], 0.11, 0.13, i + 30), Wd); }
  for (const s of [-1, 1]) for (let r = 0; r < 7; r++) for (let i = 0; i < 9; i++) { const x = -2.65 + i * 0.6 + (r % 2) * 0.12, t = r / 7; if (x > x1 - 0.1 - (s > 0 ? 2.6 + t * 0.4 : 0.6 * (1 - t)) + k.rnd(-0.5, 0.3) || k.r.chance(s > 0 ? 0.16 : 0.07)) continue; k.add(box(0.57, 0.055, 0.6, 0).rotX(s * slope).rotZ(k.rnd(-0.04, 0.04)).move(x, h - 0.12 + t * rise + 0.03, s * (eave * (1 - t) - 0.2)), k.wood({ c: mix(k.t.wood, k.t.stone, k.rnd(0.15, 0.6)), top: k.t.moss, topAmt: k.t.mossAmt * 0.55 })); }
  // Schornstein am heilen Giebel
  wall(k, 0.95, 5.6, 0.7, { bh: 0.56, bw: 0.75, xf: (p) => p.rotY(-Math.PI / 2).move(-w / 2 - 0.28, 0, -0.75) }); k.block(0.95, 0.18, 1.2, -w / 2 - 0.28, 5.6, -0.75, S, { rough: 0.02 }); for (const s of [1, -1]) k.block(0.26, 0.3, 0.3, -w / 2 - 0.28, 5.78, -0.75 + s * 0.35, S);
  heap(k, 13, 1.2, 0.4, 2.7, 1.3, k.stone()); heap(k, 6, 0.8, 0.3, 0.6, -0.4, k.stone()); ivy(k, -2.6, -1.8, 2.3, d / 2 + 0.06, 4, 1.6); tuft(k, 0.4, d / 2 + 0.35, 0.34); tuft(k, -2.3, d / 2 + 0.4, 0.34); tuft(k, 2.2, d / 2 + 0.5, 0.3);
}, true, 3);

ruin('fence', 3, (k, v) => {
  if (v === 1) { // Friedhofsgitter zwischen Steinpfosten
    const S = carved(k), M = k.metal(); for (const s of [1, -1]) { k.block(0.42, 1.25, 0.42, s * 1.5, 0, 0, S, { rough: 0.015 }); k.block(0.56, 0.12, 0.56, s * 1.5, 1.25, 0, S); k.add(lathe([[0.22, 0], [0.2, 0.05], [0.001, 0.3]], 4).rotY(0.785).move(s * 1.5, 1.37, 0), S); } k.block(2.6, 0.18, 0.26, 0, 0, 0, S, { segs: 3, rough: 0.02 }); for (const y of [0.35, 1.02]) k.add(box(2.6, 0.06, 0.06, 0.01).move(0, y, 0), M);
    for (let i = 0; i < 9; i++) { const x = -1.12 + i * 0.28, b = i === 5 ? 0.25 : i === 6 ? 0.5 : 0; k.add(tube([[x, 0.15, 0], [x + b * 0.2, 0.8, b * 0.4], [x + b * 0.5, 1.2 - b * 0.4, b]], [0.024, 0.024, 0.022], 5), M); k.add(plate([[0, 0], [0.065, 0.07], [0, 0.24], [-0.065, 0.07]], 0.05, 0.015).move(x + b * 0.5, 1.19 - b * 0.4, b), M); } tuft(k, -0.7, 0.25); tuft(k, 1.0, -0.25);
  } else { // verwitterter Holzzaun
    const W = timber(k, { top: k.t.moss, topAmt: k.t.mossAmt * 0.5 }), P = [-1.5, 0, 1.5]; P.forEach((x, i) => { const t = v === 2 && i === 1 ? 0.35 : k.rnd(-0.06, 0.06); k.add(beam([x, -0.1, 0], [x + t, 1.25 + k.rnd(-0.12, 0.1), t * 0.8], 0.17, 0.17, i + v), W); k.add(lathe([[0.13, 0], [0.001, 0.12]], 4).rotY(0.785).move(x + t, 1.2, t * 0.8), W); });
    if (v === 0) { for (const y of [0.42, 0.78, 1.08]) for (const s of [0, 1]) k.add(beam([-1.6 + s * 1.5, y + k.rnd(-0.05, 0.05), 0.1], [0.1 + s * 1.5, y + k.rnd(-0.07, 0.07), 0.1], 0.13, 0.06, y * 9 + s), W); } else { k.add(beam([-1.6, 0.85, 0.1], [0.15, 0.78, 0.12], 0.13, 0.06, 1), W); k.add(beam([-1.6, 0.45, 0.1], [0.3, 0.05, 0.5], 0.13, 0.06, 2), W); k.add(beam([1.6, 0.8, 0.1], [0.5, 0.02, 0.45], 0.13, 0.06, 3), W); }
    if (v === 0) for (let i = 0; i < 3; i++) k.add(rope([-1.5 + i * 0.03, 0.7 + i * 0.07, 0.13], [-1.44 + i * 0.03, 0.74 + i * 0.07, 0.13], 0), W); tuft(k, -1.3, 0.25); tuft(k, 0.3, 0.2); tuft(k, 1.4, -0.2);
  }
});

ruin('bridge_rail', 2, (k, v) => {
  const S = carved(k), n = 6, L = 3; k.block(L, 0.2, 0.52, 0, 0, 0, S, { segs: 4, rough: 0.02 }); for (const s of [1, -1]) { k.block(0.5, 1.02, 0.5, s * (L / 2 - 0.2), 0.12, 0, S, { rough: 0.015 }); k.block(0.62, 0.14, 0.62, s * (L / 2 - 0.2), 1.14, 0, S); if (!(v && s > 0)) k.add(ico(0.2, 1).move(s * (L / 2 - 0.2), 1.45, 0), S); k.add(plate([[-0.13, 0], [0.13, 0], [0.13, 0.4], [0, 0.55], [-0.13, 0.4]], 0.05, 0.02).move(s * (L / 2 - 0.2), 0.4, 0.26), k.stone({ c: k.t.rock })); }
  for (let i = 0; i < n; i++) { if (v && (i === 3 || i === 4)) continue; const p = lathe([[0.12, 0], [0.12, 0.08], [0.07, 0.12], [0.13, 0.32], [0.065, 0.56], [0.12, 0.64], [0.12, 0.7]], 8, 0, false).move(-0.9 + i * 0.36, 0.2, 0); k.add(p, S); }
  if (!v) k.block(L - 0.75, 0.17, 0.42, 0, 0.88, 0, S, { segs: 4, rough: 0.015 }); else { k.block(1.1, 0.17, 0.42, -0.58, 0.88, 0, S, { segs: 2, rough: 0.03, rz: -0.02 }); k.block(0.95, 0.17, 0.4, 0.55, 0.05, 0.62, S, { segs: 2, rough: 0.03, ry: 0.5, rz: 0.1 }); k.add(lathe([[0.12, 0], [0.12, 0.08], [0.07, 0.12], [0.13, 0.32], [0.065, 0.56], [0.12, 0.64], [0.12, 0.7]], 8).rotX(1.5).rotY(-0.7).move(-0.2, 0.1, 0.5), S); heap(k, 5, 0.4, 0.16, 0.5, 0.35, k.stone()); }
});
