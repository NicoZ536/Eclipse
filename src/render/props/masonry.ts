import { flutter, glint, rise, spread, swing } from '../core/move';
import type { PropKind } from '../../contracts/ids';
import { SURF } from '../geo/Geo';
import { blade, box, ico, lathe, Part, plate, rock, tube, type V3 } from '../geo/Part';
import { noise3 } from '../core/noise';
import { def, drapePh, type Kit } from './kit';
import { Bag, beam, capital, carved, clip, columnBase, creeper, drum, heap, jag, loft, mix, pennant, profileTop, relight, rope, shade, shaft, timber, voussoirs, wall, wrap } from './stonework';

/** Efeu über einer Kante zwischen x0 und x1 */
export const ivy = (k: Kit, x0: number, x1: number, y: number, z: number, n: number, len: number) => creeper(k, x1 - x0, len, n * 11, (p) => p.move((x0 + x1) / 2, y, z - 0.05));
/** Bauwerke mit aufgehellten Seitenflächen registrieren */
export const ruin = (kind: PropKind, n: number, build: (k: Kit, v: number) => void, tall = false, side = 2.6) => def(kind, n, (k, v) => { build(k, v); relight(k, side); }, tall);
export const tuft = (k: Kit, x: number, z: number, s = 0.3, n = 6) => { const p = new Part(); for (let i = 0; i < n; i++) p.add(blade(s * k.rnd(0.8, 1.5), s * 0.34, k.rnd(0.5, 1.3), 2).rotY(i * 2.4).move(x + k.rnd(-0.08, 0.08), -0.03, z + k.rnd(-0.08, 0.08))); k.add(p, k.leaf({ lo: k.t.leafA, y0: 0, y1: s * 1.4, sway: 0.05 })); };

// ---- Säulen
ruin('pillar', 3, (k, v) => {
  const b = new Bag(), S = carved(k), r = 0.44; columnBase(b, r, S); const y = shaft(k, b, r, 0.5, v === 2 ? [1.0, 0.8, 1.1, 0.7] : [1.15, 0.95, 1.2], S, 0.02 + v * 0.015), t = new Bag(); capital(t, r * 0.9, S); t.each((p) => p.rotY(0.04 * v).move(0, y, 0)); b.items.push(...t.items);
  if (v === 1) b.each((p) => p.rough(0.02, 2, 3)); b.into(k); if (v === 2) k.add(clip(box(1.2, 0.5, 1.2, 0.05), jag(0.3, 0.12, 0.25)).move(0, y + 0.72, 0), S); ivy(k, -0.25, 0.3, y + 0.55, r * 1.42, 2 + v, 1.1); for (let i = 0; i < 3; i++) tuft(k, Math.sin(i * 2.1) * 0.8, Math.cos(i * 2.1) * 0.8);
}, true);
ruin('pillar_broken', 4, (k, v) => {
  const b = new Bag(), S = carved(k), r = 0.44; columnBase(b, r, S); const hs = [[1.1, 0.95], [0.75], [1.1, 0.9, 0.8], [1.0]][v]!, top = 0.5 + hs.reduce((a, c) => a + c, 0) - 0.35; shaft(k, b, r, 0.5, hs, S, 0.03); b.cut(jag(top, 0.14, [0.6, -0.3, 0.8, -0.7][v]!, [0.2, 0.5, -0.3, 0.3][v]!, 5, v + 2)); if (v === 3) b.each((p) => p.rotZ(0.13)); b.into(k);
  // herabgefallene Trommeln und Kapitell
  const lie = (x: number, z: number, h: number, ry: number, cut = 0) => { let p = drum(0.42, 0.41, h); if (cut) p = clip(p, jag(cut, 0.1, 0.5)); k.add(p.move(0, -h / 2, 0).rotX(Math.PI / 2 - 0.05).rotY(ry).move(x, 0.36, z), S); };
  if (v !== 1) lie(1.15, 0.55, 0.9, 0.5 + v, v === 2 ? 0.6 : 0); if (v === 0) lie(-0.85, 1.0, 0.7, -0.8, 0.5); if (v === 1) { const c = new Bag(); capital(c, r * 0.9, S); c.each((p) => p.rotX(1.9).rotY(0.9).move(1.05, 0.62, 0.35)).into(k); lie(-0.5, 1.15, 0.8, 1.3); }
  heap(k, 6, 0.55, 0.2, -0.6, 0.75, k.stone()); tuft(k, 0.75, -0.3); tuft(k, -0.75, 0.2);
}, true);

// ---- Mauerreste
ruin('wall_ruin', 4, (k, v) => {
  const d = 0.55; if (v === 0) wall(k, 4, 2.5, d, { top: profileTop([[-2, 2.5], [-0.8, 2.3], [0.2, 1.3], [1.2, 0.95], [2, 0.5]], 0.2, 3) });
  if (v === 1) { // Fensteröffnung mit Bogen
    const inA = (x: number, y: number) => Math.abs(x) < 0.55 && y > 0.8 && y < 1.7 || Math.hypot(x, y - 1.7) < 0.86 && y > 1.6; wall(k, 4, 3.2, d, { bw: 0.8, hole: inA, top: profileTop([[-2, 1.5], [-1.2, 2.7], [0, 3.2], [1.1, 2.9], [1.5, 1.6], [2, 1.0]], 0.15, 5) }); k.add(voussoirs(k, 0.5, 0.86, d + 0.08, 7, { cy: 1.68, point: 0.12 }), carved(k)); k.block(1.35, 0.14, d + 0.2, 0, 0.72, 0, carved(k)); k.add(box(0.09, 1.5, 0.12, 0.02).move(0, 0.85, 0), carved(k)); }
  if (v === 2) { // Mauerecke
    wall(k, 3, 2.7, d, { top: profileTop([[-1.5, 2.7], [-0.5, 2.0], [0.5, 1.2], [1.5, 0.6]], 0.15, 2), xf: (p) => p.move(0.2, 0, -0.9) }); wall(k, 2.4, 2.7, d, { top: profileTop([[-1.2, 0.7], [0, 1.6], [1.2, 2.7]], 0.15, 9), xf: (p) => p.rotY(Math.PI / 2).move(-1.05, 0, 0.55) }); }
  if (v === 3) wall(k, 3.6, 1.2, d, { top: profileTop([[-1.8, 0.5], [-0.7, 1.2], [0.5, 1.1], [1.8, 0.45]], 0.2, 7) });
  heap(k, 9, 0.85, 0.34, [1.5, 1.3, 0.7, 1.1][v]!, 0.75, k.stone()); heap(k, 4, 0.5, 0.24, -1.2, 0.7, k.stone()); if (v < 3) ivy(k, -1.7, -0.6, [2.3, 1.7, 2.2][v]!, v === 2 ? -0.55 : 0.34, 3, 1.1); tuft(k, -1.8, 0.45); tuft(k, 0.4, 0.5, 0.35); tuft(k, 1.9, -0.4);
}, true, 3);

// ---- Bögen
const SPAN = 1.35, PY = 2.35;
function pier(k: Kit, x: number, h: number, top?: (x: number) => number) { const S = carved(k); k.block(1.15, 0.28, 1.15, x, 0, 0, S, { rough: 0.02 }); k.block(1.0, 0.14, 1.0, x, 0.28, 0, S); wall(k, 0.82, h - 0.42, 0.82, { bh: 0.42, bw: 0.8, top, xf: (p) => p.move(x, 0.42, 0) }); if (!top) { k.block(1.0, 0.13, 1.0, x, h, 0, S); k.block(1.12, 0.15, 1.12, x, h + 0.13, 0, S, { rough: 0.015 }); } }
/** Überwuchs, der sich über den Bogenrücken legt und in Zungen über beide Kanten hängt. Winkel a0…a1 in Radiant, 0 = rechts. */
function archMoss(k: Kit, a0: number, a1: number, R: number, d: number, cy: number, point: number) {
  const p = new Part(), n = Math.max(4, Math.round((a1 - a0) / 0.13)), id = k.r.int(0, 99), at = (a: number, r: number, z: number) => { const s = 1 + point * Math.sin(a) ** 3; p.vert(Math.cos(a) * r, cy + Math.sin(a) * r * s, z); };
  for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + (a1 - a0) * t, q = Math.min(1, Math.sin(t * Math.PI) * 2.2), e = (s: number) => (noise3(i * 0.9, id, s) - 0.32) * q, zb = -d * (0.12 + 0.62 * e(1)), zf = d * (0.12 + 0.62 * e(2)), hb = zb < -d * 0.42 ? 0.45 * e(3) + 0.1 : 0, hf = zf > d * 0.42 ? 0.6 * e(4) + 0.12 : 0;
    at(a, R + 0.02 - hb, Math.max(zb, -d * 0.53)); at(a, R + 0.05, Math.max(zb, -d * 0.5) * 0.92); at(a, R + 0.09 * q, 0); at(a, R + 0.05, Math.min(zf, d * 0.5) * 0.92); at(a, R + 0.02 - hf, Math.min(zf, d * 0.53)); }
  for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) { const o = i * 5 + c; p.quad(o, o + 1, o + 6, o + 5); } k.add(p.autoUV(), k.leaf({ sway: 0, c: k.t.moss, lo: k.t.leafA, vary: 0.3, smooth: true }));
}
/**
 * Freistehender Bogen. Von schräg oben zählt die Krone: Sie folgt der Wölbung in unregelmäßigen Stufen, Decksteine liegen nur noch vereinzelt,
 * und eine Schulter ist ausgebrochen, damit keine gleichmäßige Kastenreihe entsteht.
 */
ruin('arch', 2, (k, v) => {
  const S = carved(k), cy = PY + 0.28, X = SPAN + 0.41, pt = v ? 0.22 : 0, lop = v ? 1 : -1, top = profileTop(v ? [[-2.2, 0.5], [-1.5, 1.35], [-0.6, 2.25], [0.3, 2.35], [1.1, 1.75], [1.7, 1.2], [2.2, 0.3]] : [[-2.2, 0.35], [-1.6, 1.3], [-0.9, 1.95], [0.1, 2.2], [0.9, 1.95], [1.5, 1.5], [2.2, 0.9]], 0.12, 4 + v);
  for (const s of [1, -1]) { k.block(1.15, 0.28, 1.15, X * s, 0, 0, S, { rough: 0.02 }); k.block(1.0, 0.14, 1.0, X * s, 0.28, 0, S); wall(k, 0.82, PY - 0.42, 0.82, { bh: 0.42, bw: 0.8, xf: (p) => p.move(X * s, 0.42, 0) }); k.block(1.0, 0.13, 1.0, X * s, PY, 0, S);
    if (s === lop) k.add(clip(box(1.12, 0.3, 1.1, 0.05, 2), jag(0.13, 0.07, -s * 0.18, 0.1, 5, 3)).move(X * s, PY + 0.13, 0), S); else k.block(1.1, 0.15, 1.08, X * s, PY + 0.13, 0, S, { rough: 0.03, ry: 0.05 }); }
  k.add(voussoirs(k, SPAN, SPAN + 0.62, 0.86, 9, { cy, point: pt, vary: 0.085 }), S); k.add(voussoirs(k, SPAN + 0.62, SPAN + 0.78, 0.98, 9, { cy, point: pt, key: false, bevel: 0, vary: 0.1, miss: v ? [1, 6] : [2, 7, 8] }), k.stone());
  wall(k, 4.3, 2.3, 0.72, { bh: 0.45, bw: 0.8, out: 0.09, back: 'flat', hole: (x, y) => Math.hypot(x, y / (v ? 1.16 : 1)) < SPAN + 0.72, top, xf: (p) => p.move(0, cy, 0) });
  for (const [x, w, d, r] of (v ? [[-0.15, 0.95, 0.96, 0.05]] : [[-0.45, 0.62, 0.98, -0.07], [0.32, 0.92, 0.9, 0.05]]) as [number, number, number, number][]) k.block(w, k.rnd(0.14, 0.22), d, x, cy + top(x) - 0.12, k.rnd(-0.05, 0.05), S, { rough: 0.035, ry: r, rz: -x * 0.09, bevel: 0.06 });
  k.block(0.5, 0.26, 0.42, lop * 1.72, PY + 0.4, 0.12, S, { rough: 0.04, ry: 0.6, rz: 0.12 }); archMoss(k, v ? 1.25 : 0.55, v ? 2.35 : 1.35, SPAN + 0.8, 0.98, cy, pt); archMoss(k, v ? 0.35 : 2.0, v ? 0.85 : 2.75, SPAN + 0.8, 0.98, cy, pt);
  ivy(k, 0.4, 1.7, cy + 1.6, 0.45, 5, 1.5); ivy(k, -1.7, -0.9, cy + 1.2, 0.45, 3, 1); heap(k, 6, 0.6, 0.28, lop * 2.4, 0.6, k.stone()); for (const s of [1, -1]) { tuft(k, s * 2.4, 0.4); tuft(k, s * 1.2, 0.6); }
}, true);
ruin('arch_broken', 2, (k, v) => {
  const S = carved(k), cy = PY + 0.28, X = SPAN + 0.41, P = v ? 0.22 : 0; pier(k, -X, PY); pier(k, X, 1.6, profileTop([[-0.4, 1.3], [0.4, 0.7]], 0.1, 3));
  k.add(voussoirs(k, SPAN, SPAN + 0.62, 0.86, 9, { cy, from: v ? 4 : 5, point: P, key: false }), S); k.add(voussoirs(k, SPAN + 0.62, SPAN + 0.78, 0.98, 9, { cy, from: 6, point: P, key: false, bevel: 0 }), k.stone());
  wall(k, 2.2, 1.9, 0.72, { bh: 0.4, bw: 0.72, hole: (x, y) => Math.hypot(x - 1.1, y) < SPAN + 0.72, top: profileTop([[-1.1, 1.6], [0, 1.7], [0.7, 1.2]], 0.2, 4), xf: (p) => p.move(-1.1, cy, 0) });
  // gestürzte Keilsteine liegen um den Stumpf, die Durchfahrt bleibt frei
  for (let i = 0; i < 4; i++) { const a = i * 1.3 + v, [x, z] = [[1.85, 1.1], [2.6, 0.65], [2.35, -0.95], [1.8, -1.15]][i]!; k.add(voussoirs(k, SPAN, SPAN + 0.62, 0.84, 9, { from: 4, to: 5, key: false }).move(0, -SPAN - 0.3, 0).rotX(k.rnd(-1.3, 1.3)).rotZ(k.rnd(-0.6, 0.6)).rotY(a).move(x!, 0.24, z!), S); }
  heap(k, 8, 0.7, 0.28, 1.9, 0.7, k.stone()); ivy(k, -2.0, -1.1, cy + 1.3, 0.42, 4, 1.4); for (const s of [1, -1]) { tuft(k, s * 2.4, 0.4); tuft(k, s * 1.0, -0.6); }
}, true);

// ---- Treppe: breite, ausgetretene Stufen zwischen Wangen
ruin('stairs', 2, (k, v) => {
  const S = carved(k), n = 6, W = 2.6, T = 0.4, H = 0.22; for (let i = 0; i < n; i++) { const z = 1.2 - i * T, y = i * H; let x = -W / 2; while (x < W / 2 - 0.05) { let l = k.rnd(0.75, 1.15); if (W / 2 - x - l < 0.4) l = W / 2 - x; if (!(v && i > 3 && x > 0.1)) k.block(l - 0.015, y + H, T + 0.1, x + l / 2, 0, z - T / 2 + 0.05, S, { bevel: 0.045, rough: 0.018, ry: k.rnd(-0.015, 0.015) }); x += l; } }
  for (const s of [1, -1]) { if (v && s > 0) { wall(k, 1.3, 0.9, 0.4, { bh: 0.3, bw: 0.6, top: profileTop([[-0.6, 0.35], [0.6, 0.9]], 0.1, 2), xf: (p) => p.rotY(Math.PI / 2).move(1.52, 0, 0.6) }, k.stone()); continue; }
    k.add(plate([[1.3, 0], [1.3, 0.45], [-1.2, 1.72], [-1.2, 0]], 0.4, 0.05).rotY(-Math.PI / 2).rotY(0).move(s * 1.52, 0, 0), S); k.add(box(0.52, 0.14, 2.86, 0.04).rotX(Math.atan2(1.27, 2.5)).move(s * 1.52, 1.05, 0.05), k.stone()); k.block(0.56, 0.8, 0.56, s * 1.52, 0, 1.42, S, { rough: 0.015 }); k.block(0.7, 0.12, 0.7, s * 1.52, 0.8, 1.42, S); k.add(ico(0.23, 1).move(s * 1.52, 1.13, 1.42), S); }
  heap(k, v ? 9 : 4, v ? 0.8 : 0.4, v ? 0.34 : 0.2, v ? 0.85 : -1.0, v ? -0.7 : 1.6, k.stone()); tuft(k, 1.9, 1.0); tuft(k, -1.9, 0.6); tuft(k, 0.4, 1.35, 0.22);
});

// ---- Obelisk mit eingemeißelten, schwach glimmenden Zeichen
ruin('obelisk', 3, (k, v) => {
  const S = carved(k), H = 4.6, b = new Bag(), w = 0.92; k.block(1.9, 0.3, 1.9, 0, 0, 0, S, { rough: 0.03, segs: 2 }); k.block(1.5, 0.28, 1.5, 0, 0.3, 0, S, { rough: 0.02 }); k.block(1.2, 0.2, 1.2, 0, 0.58, 0, S);
  const R = (y: number, q: number, c: number): V3[] => { const o: V3[] = []; for (const [sx, sz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]] as const) { const e = q - c; o.push(...((sx * sz > 0 ? [[sx * e, y, sz * q], [sx * q, y, sz * e]] : [[sx * q, y, sz * e], [sx * e, y, sz * q]]) as V3[])); } return o; };
  b.add(loft([R(0, w / 2, 0.07), R(H * 0.45, w / 2 * 0.85, 0.06), R(H * 0.86, w / 2 * 0.7, 0.05)]), S); b.add(loft([R(H * 0.86, w / 2 * 0.78, 0.05), R(H * 0.875, w / 2 * 0.78, 0.05), R(H, 0.03, 0.01)], true, true), k.stone({ c: mix(k.t.metal, '#e8c878', 0.35), topAmt: 0 }));
  const G = k.glow(k.t.glow, 0.85, { move: rise(0.55, 0.7, 0.4) }), run = (y: number, f: number) => { const z = w / 2 * (1 - 0.3 * y / (H * 0.86)) + 0.004, s = 0.13, p = new Part(), bar = (x0: number, y0: number, x1: number, y1: number) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), nx = -dy / l * 0.021, ny = dx / l * 0.021, q = new Part(); q.vert(x0 + nx, y0 + ny, 0); q.vert(x0 - nx, y0 - ny, 0); q.vert(x1 - nx, y1 - ny, 0); q.vert(x1 + nx, y1 + ny, 0); p.add(q.quad(0, 1, 2, 3).autoUV()); }; const g = [[[-1, -1, 0, 1], [0, 1, 1, -1], [-0.5, 0, 0.5, 0]], [[0, -1, 0, 1], [0, 1, 0.8, 0.4], [0, 0.1, -0.8, -0.4]], [[-0.8, 0, 0, 1], [0, 1, 0.8, 0], [0.8, 0, 0, -1], [0, -1, -0.8, 0]], [[-0.7, -1, -0.7, 1], [0.7, -1, 0.7, 1], [-0.7, 0.6, 0.7, -0.6]]][(f * 3 + Math.round(y * 5)) % 4]!; for (const [a, c, d, e] of g) bar(a! * s, c! * s, d! * s, e! * s); b.add(p.move(0, y, z).rotY(f * Math.PI / 2), G); };
  for (let f = 0; f < 4; f++) for (let i = 0; i < 6; i++) if ((i * 7 + f * 3 + v) % 5) run(0.55 + i * 0.52, f);
  if (v === 1) { const up = new Bag(); up.items = b.items.map(([p, q]) => [p.clone(), q]); b.cut(jag(2.3, 0.16, 0.7, 0.2)).each((p) => p.move(0, 0.78, 0)).into(k); up.cut(jag(2.45, 0.14, 0.5), -1).each((p) => p.move(0, -2.4, 0).rotX(1.62).rotY(0.75).move(0.75, 0.36, 0.95)).into(k); heap(k, 7, 0.6, 0.26, 0.9, 0.5, k.stone()); } else b.each((p) => { if (v === 2) p.rotZ(0.09).rotX(-0.05); p.move(0, 0.76, 0); }).into(k);
  for (let i = 0; i < 4; i++) tuft(k, Math.sin(i * 1.6) * 1.1, Math.cos(i * 1.6) * 1.1, 0.32);
}, true);

// ---- Schutt
ruin('rubble', 4, (k, v) => {
  const S = k.stone(); heap(k, 11 + v * 2, 0.85 + v * 0.12, 0.42, 0, 0, S); if (v === 1) k.add(clip(drum(0.42, 0.41, 0.9), jag(0.6, 0.1, 0.5)).move(0, -0.4, 0).rotX(1.5).rotY(0.7).move(0.15, 0.5, 0.25), carved(k)); if (v === 2) { k.add(beam([-1.1, 0.12, 0.5], [0.7, 0.75, -0.3], 0.17, 0.2, 2), timber(k)); k.add(beam([0.9, 0.08, 0.75], [-0.4, 0.55, -0.6], 0.14, 0.14, 4), timber(k)); } if (v === 3) k.add(voussoirs(k, 1, 1.5, 0.6, 9, { from: 3, to: 6, key: false }).move(0, -1.05, 0).rotX(-0.9).rotY(0.4).move(0, 0.55, 0.45), carved(k)); tuft(k, 1.0, 0.3); tuft(k, -0.8, 0.7, 0.24);
});

// ---- Grabsteine
ruin('gravestone', 5, (k, v) => {
  const S = carved(k, { topAmt: k.t.mossAmt * 0.7 }), b = new Bag(), D = k.stone({ c: k.t.rock, topAmt: 0 }), arc = (r: number, cy: number, a0: number, a1: number, n: number, sy = 1): [number, number][] => { const o: [number, number][] = []; for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; o.push([Math.cos(a) * r, cy + Math.sin(a) * r * sy]); } return o; };
  if (v === 0) { b.add(plate([[-0.38, 0], [0.38, 0], ...arc(0.38, 0.85, 0, Math.PI, 8)], 0.2, 0.05).rough(0.012, 3), S); b.add(plate([[-0.27, 0.22], [0.27, 0.22], ...arc(0.27, 0.84, 0, Math.PI, 6)], 0.05, 0.03).move(0, 0, 0.095), S); b.add(plate([[0, -0.1], [0.06, 0.2], [0.2, 0.24], [0.06, 0.32], [0, 0.48], [-0.06, 0.32], [-0.2, 0.24], [-0.06, 0.2]], 0.04, 0.005).move(0, 0.55, 0.115), shade(k)); }
  if (v === 1) { b.add(plate([[-0.12, 0], [0.12, 0], [0.09, 0.72], [0.4, 0.69], [0.42, 0.95], [0.09, 0.92], [0.11, 1.32], [-0.11, 1.32], [-0.09, 0.92], [-0.42, 0.95], [-0.4, 0.69], [-0.09, 0.72]], 0.18, 0.035).rough(0.01, 3), S); const r: V3[] = []; for (let i = 0; i <= 14; i++) { const a = (i / 14) * 6.2832; r.push([Math.cos(a) * 0.3, 0.82 + Math.sin(a) * 0.3, 0]); } b.add(tube(r, [0.052], 5), D); b.add(box(0.62, 0.2, 0.42, 0.05), S); }
  if (v === 2) { b.add(plate([[-0.36, 0], [0.36, 0], [0.36, 0.8], [0.18, 1.12], [0, 1.28], [-0.18, 1.12], [-0.36, 0.8]], 0.2, 0.05), S); b.add(plate([[-0.22, 0.25], [0.22, 0.25], [0.22, 0.75], [0, 1.02], [-0.22, 0.75]], 0.05, 0.03).move(0, 0, 0.1), D); b.items = b.items.map(([p, q]) => [clip(p, jag(0.86, 0.06, 0.6, 0, 4, 3)), q]); k.add(clip(plate([[-0.36, 0], [0.36, 0], [0.36, 0.8], [0.18, 1.12], [0, 1.28], [-0.18, 1.12], [-0.36, 0.8]], 0.2, 0.05), jag(0.9, 0.06, 0.6, 0, 4, 3), -1).move(0, -1.0, 0).rotX(1.45).rotY(0.4).move(0.4, 0.12, 0.62), S); }
  if (v === 3) { b.add(plate([[-0.42, 0], [0.42, 0], [0.42, 0.78], [0.5, 0.84], [0.5, 0.95], [0, 1.24], [-0.5, 0.95], [-0.5, 0.84], [-0.42, 0.78]], 0.24, 0.05), S); for (const x of [-0.3, 0.3]) b.add(lathe([[0.06, 0.14], [0.045, 0.2], [0.045, 0.68], [0.065, 0.75]], 6, 0, false).move(x, 0, 0.14), S); b.add(plate([[-0.2, 0.2], [0.2, 0.2], ...arc(0.2, 0.55, 0, Math.PI, 6)], 0.05, 0.03).move(0, 0, 0.11), shade(k)); b.add(ico(1, 1).scale(0.1, 0.14, 0.07).move(0, 0.5, 0.15), S); b.add(box(1.1, 0.16, 0.5, 0.04), S); }
  if (v === 4) { const h = 1.0; b.add(rock(0.36, 0.75, 0.16, 7, 2, 6).move(0, 0.4, 0), k.rock()); b.add(plate([[0, 0], [0.05, 0.18], [0.16, 0.22], [0.05, 0.27], [0, h * 0.45], [-0.05, 0.27], [-0.16, 0.22], [-0.05, 0.18]], 0.05, 0.01).move(0, 0.42, 0.13), S); }
  b.each((p) => p.rotX([-0.08, 0.05, -0.05, 0, 0.12][v]!).rotZ([0.07, -0.1, 0.05, 0.03, -0.05][v]!)).into(k); k.add(rock(0.62, 0.16, 0.95, v + 21, 1, 3).move(0, 0.02, 0.85), { c: k.t.ground[3]![1], lo: k.t.ground[3]![0], top: k.t.moss, topAmt: k.t.mossAmt, surf: SURF.stone, vary: 0.2 }); tuft(k, -0.45, 0.2, 0.26, 7); tuft(k, 0.45, 0.35, 0.3, 7); tuft(k, 0.3, 1.5, 0.2, 5);
});

// ---- Steinsarkophag
ruin('coffin', 3, (k, v) => {
  const S = carved(k), D = k.stone({ c: k.t.rock }), hex = (w: number, l: number): [number, number][] => [[-w * 0.62, -l / 2], [w * 0.62, -l / 2], [w, l * 0.2], [w * 0.68, l / 2], [-w * 0.68, l / 2], [-w, l * 0.2]], ring = (w: number, l: number, y: number): V3[] => hex(w, l).map(([x, z]) => [x, y, -z] as V3).reverse();
  k.add(loft([ring(0.52, 2.2, 0), ring(0.54, 2.24, 0.12), ring(0.46, 2.1, 0.17), ring(0.48, 2.12, 0.56), ring(0.54, 2.22, 0.62), ring(0.54, 2.22, 0.68), ring(0.44, 2.0, 0.68), ring(0.42, 1.95, 0.25)], true, true), S); for (const s of [1, -1]) for (let i = 0; i < 3; i++) k.add(plate([[-0.2, 0], [0.2, 0], [0.2, 0.16], [0, 0.27], [-0.2, 0.16]], 0.05, 0.02).rotY(s * 1.57).move(s * (0.41 + (1 - Math.abs(i - 1.2) * 0.8) * 0.045), 0.22, -0.55 + i * 0.52), D);
  const lid = new Bag(); lid.add(loft([ring(0.55, 2.26, 0), ring(0.57, 2.3, 0.08), ring(0.5, 2.18, 0.15), ring(0.3, 1.8, 0.26)], true, true), S);
  if (v === 1) { const f = new Bag(); f.add(loft([[0.95, 0.12], [0.6, 0.16], [0, 0.2], [-0.35, 0.24], [-0.52, 0.12]].map(([z, w]) => { const r: V3[] = []; for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; r.push([Math.cos(a) * w!, 0.27 + Math.max(0, Math.sin(a)) * w! * (0.8 + (i % 2) * 0.3), z!]); } return r; })), S); f.add(ico(1, 1).scale(0.12, 0.13, 0.15).move(0, 0.36, -0.7), S); f.add(box(0.34, 0.1, 0.13, 0.03).move(0, 0.42, -0.15), D); lid.items.push(...f.items); } else lid.add(plate([[-0.07, -0.78], [0.07, -0.78], [0.07, 0.2], [0.3, 0.2], [0.3, 0.36], [0.07, 0.36], [0.07, 0.66], [-0.07, 0.66], [-0.07, 0.36], [-0.3, 0.36], [-0.3, 0.2], [-0.07, 0.2]], 0.12, 0.03).rotX(-Math.PI / 2).move(0, 0.28, 0.05), S);
  if (v === 2) { const a = new Bag(); a.items = lid.items.map(([p, q]) => [p.clone().rotX(Math.PI / 2), q]); lid.each((p) => p.rotX(Math.PI / 2)); lid.cut(jag(0.1, 0.07, 0.4)).each((p) => p.rotX(-Math.PI / 2).rotZ(-0.95).rotY(0.1).move(-0.85, 0.42, 0.1)).into(k); a.cut(jag(0.14, 0.07, 0.4), -1).each((p) => p.rotX(-Math.PI / 2).rotY(-0.12).move(0.05, 0.69, 0)).into(k); } else lid.each((p) => (v ? p.move(0, 0.68, 0) : p.rotY(0.2).move(0.2, 0.68, 0.06))).into(k);
  heap(k, 4, 0.4, 0.17, 0.95, 0.6, k.stone()); tuft(k, -0.7, 0.9, 0.26); tuft(k, 0.65, -0.9, 0.26);
});

// ---- Altar mit Tuch, Schale und Kerzen
ruin('altar', 2, (k, v) => {
  const S = carved(k), D = k.stone({ c: k.t.rock }); k.block(2.7, 0.2, 1.7, 0, 0, 0, S, { rough: 0.02, segs: 3 }); k.block(2.3, 0.16, 1.3, 0, 0.2, 0, S, { rough: 0.015, segs: 2 }); k.block(1.7, 0.58, 0.78, 0, 0.36, 0, S, { segs: 2 }); for (const x of [-0.82, 0.82]) for (const z of [-0.33, 0.33]) k.add(lathe([[0.15, 0.36], [0.16, 0.42], [0.11, 0.47], [0.1, 0.8], [0.15, 0.88], [0.16, 0.94]], 8, 0, false).move(x, 0, z), S);
  for (let i = -1; i <= 1; i++) k.add(plate([[-0.18, 0], [0.18, 0], [0.18, 0.24], [0, 0.38], [-0.18, 0.24]], 0.05, 0.02).move(i * 0.5, 0.45, 0.4), D); k.block(2.12, 0.18, 1.12, 0, 0.94, 0, S, { rough: 0.012, segs: 2, bevel: 0.055 });
  const y = 1.12; if (v === 0) { k.add(box(0.62, 0.03, 1.16, 0.01).move(-0.1, y, 0), pennant(k)); k.drape(0.62, 0.72, -0.1, y + 0.02, 0.6, 0, pennant(k), 0.25); k.add(plate([[0, -0.16], [0.05, -0.04], [0.16, 0], [0.05, 0.04], [0, 0.16], [-0.05, 0.04], [-0.16, 0], [-0.05, -0.04]], 0.04, 0.01).move(-0.1, 0.8, 0.69), k.metal({ c: '#d8b45a', vivid: true, move: flutter(y + 0.02, 0.72, 0, drapePh(-0.1, 0.6)) })); } else { k.add(box(2.0, 0.012, 0.9, 0.005).move(0, y, 0), k.stone({ c: k.t.rock })); k.add(plate([[-0.7, 0.02], [-0.1, 0.1], [0.5, 0.05], [0.62, -0.1], [0.1, -0.18], [-0.5, -0.12]], 0.02, 0.005).rotX(-1.57).move(0.1, y + 0.018, 0.1), k.cloth({ c: '#3a425c' })); k.add(plate([[-0.03, 0], [0.03, 0], [0.045, 0.42], [0, 0.55], [-0.045, 0.42]], 0.02, 0.006).rotX(-1.5).rotY(1.1).move(-0.1, y + 0.04, 0.2), k.metal()); }
  k.add(lathe([[0.1, 0], [0.05, 0.05], [0.06, 0.12], [0.24, 0.2], [0.27, 0.27], [0.23, 0.26], [0.001, 0.17]], 10, 0, false).move(0.2, y, -0.05), k.metal({ c: mix(k.t.metal, '#d8a850', 0.5) })); k.add(ico(1, 1).scale(0.17, 0.05, 0.17).move(0.2, y + 0.21, -0.05), k.glow(k.t.glow, 0.85, { move: spread(0.5, 0.7, 0.2, -0.05, 2) })); for (const [x, z, h] of [[-0.82, 0.2, 0.3], [-0.72, -0.12, 0.2], [-0.9, -0.2, 0.13], [0.78, 0.25, 0.16], [0.86, -0.08, 0.26]] as const) k.candle(x, y, z, h);
});

// ---- Brunnen
ruin('well', 2, (k, v) => {
  const S = k.stone(), R = 0.86, C = Math.PI * R; wall(k, C * 2, 0.76, 0.34, { bh: 0.253, bw: 0.52, back: 'none', bevel: 0.045, top: v ? (x) => (x > 0.6 && x < 2.2 ? 0.55 : 1) : undefined, xf: wrap(R) });
  for (let i = 0; i < 10; i++) { const a = ((i + 0.3) / 10) * 6.283; if (v && i > 1 && i < 4) continue; k.add(box(0.62, 0.13, 0.46, 0.04).rough(0.012, 3, i).rotX(k.rnd(-0.05, 0.05)).move(0, 0.765, R).rotY(a), carved(k)); } k.add(lathe([[0.72, 0.1], [0.72, 0.8]], 14, 0, false).flip(), shade(k)); k.add(lathe([[0.72, 0.42], [0.001, 0.43]], 14, 0, false), { c: '#24304c', lo: '#0e1424', vary: 0.3, edge: 0, gloss: 0.9, move: glint(0.45) });
  const W = timber(k); for (const s of [1, -1]) k.add(beam([s * 0.92, 0.3, 0], [s * (v && s > 0 ? 0.98 : 0.9), v && s > 0 ? 1.5 : 2.35, 0], 0.15, 0.17, s + 3), W);
  const hangs = swing(1.55, 0.045, 0.1, 0.9);
  if (!v) { k.add(tube([[-1.05, 1.62, 0], [1.05, 1.62, 0]], [0.075], 7), W); k.add(tube([[-0.22, 1.62, 0], [0.22, 1.62, 0]], [0.13], 8), k.wood({ c: '#a08a60' })); k.add(rope([0.05, 1.55, 0.1], [0.05, 0.95, 0.12], 0), k.wood({ c: '#a08a60', move: hangs })); k.add(tube([[1.0, 1.62, 0], [1.16, 1.62, 0], [1.16, 1.36, 0], [1.3, 1.36, 0]], [0.03], 5), k.metal()); k.add(beam([-1.2, 2.72, 0], [1.2, 2.72, 0], 0.13, 0.13, 9), W);
    for (const s of [1, -1]) { for (const x of [-0.95, 0, 0.95]) k.add(beam([x, 2.72, 0], [x, 2.2, s * 0.85], 0.09, 0.09, 3), W); for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { if (r === 0 && k.r.chance(0.18)) continue; const t = (r + 0.5) / 3; k.add(box(0.41, 0.045, 0.4, 0).rotX(s * (0.55 - 0.08)).rotY(k.rnd(-0.05, 0.05)).move(-1.03 + i * 0.41, 2.76 - (1 - t) * 0.5 + 0.02, s * (1 - t) * 0.9), k.wood({ c: mix(k.t.wood, k.t.stone, k.rnd(0.1, 0.5)), top: k.t.moss, topAmt: k.t.mossAmt * 0.6 })); } } }
  const bk = new Bag(); bk.add(lathe([[0.14, 0], [0.19, 0.3], [0.165, 0.3], [0.13, 0.05]], 9, 0, false), W); for (const y of [0.05, 0.22]) bk.add(lathe([[0.155 + y * 0.12, y], [0.165 + y * 0.13, y + 0.045]], 9, 0, false), k.metal()); bk.add(tube([[-0.18, 0.28, 0], [-0.13, 0.45, 0], [0, 0.52, 0], [0.13, 0.45, 0], [0.18, 0.28, 0]], [0.014], 4), k.metal()); if (v) bk.each((p) => p.rotX(1.5).rotY(0.6).move(0.9, 0.18, 1.0)); else bk.each((p) => p.move(0.05, 0.62, 0.12)); if (v) bk.into(k); else k.moving(hangs, () => bk.into(k)); if (v) heap(k, 6, 0.5, 0.22, 0.7, 1.15, S); for (let i = 0; i < 4; i++) tuft(k, Math.sin(i * 1.7) * 1.15, Math.cos(i * 1.7) * 1.15, 0.28);
}, true);
