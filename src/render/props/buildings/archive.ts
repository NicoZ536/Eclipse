import { SURF, type Paint } from '../../geo/Geo';
import { box, lathe, Part, plate, tube, type V3 } from '../../geo/Part';
import type { Kit } from '../kit';
import { yard } from './walls';
import { banner, beam, books, bookStack, crystal, DYE, gable, group, ivy, lantern, palette, pole, post, slab, tinted, TOMES, weeds, threshold, type Pal } from './parts';
import { clad, drum, shingles, spun, type Surf } from './surface';

/** Freistehendes, beidseitig gefülltes Regal unter eigenem Dächlein */
function shelf(k: Kit, x: number, z: number, ry: number, w: number, rows: number, pal: Pal, tile: Paint, v: number, tip = 0) {
  group(k, { x, z, ry, rz: tip }, (q) => {
    const h = rows * 0.52 + 0.2; for (const e of [-1, 1]) { slab(q, 0.12, h, 0.46, (e * w) / 2, 0, 0, pal.woodD); if (v > 2) q.add(lathe([[0.1, 0], [0.12, 0.08], [0.03, 0.2], [0, 0.36]], 5).move((e * (w + 0.36)) / 2, h + 0.24, 0), pal.gold); }
    for (let i = 0; i <= rows; i++) slab(q, w, 0.08, 0.44, 0, 0.12 + i * 0.52, 0, i ? pal.wood : pal.woodD); for (let i = 0; i < rows; i++) books(q, -w / 2 + 0.09, w / 2 - 0.09, 0.2 + i * 0.52, 0, 0.4, TOMES, [0.6, 0.3, 0.08, 0.02][v]!, 0.34);
    if (v) gable(q, { x: 0, y: h + 0.34, z: 0, w: w + 0.36, front: [0.44, 0.34], back: [0.44, 0.34], rows: 2, len: 0.42, lift: 0.07, sag: 0.03, round: v > 2, jag: 0.1 }, tile, pal.woodD, { rafters: false, ridge: v > 2 ? pal.gold : undefined });
  });
}
/** Lesepult mit aufgeschlagenem Folianten */
function lectern(k: Kit, x: number, z: number, ry: number, pal: Pal, v: number) {
  group(k, { x, z, ry }, (q) => { if (v > 1) q.add(lathe([[0.42, 0], [0.4, 0.14], [0.2, 0.22], [0.14, 0.5], [0.2, 0.86], [0.26, 0.95]], 8, 0.05).move(0, 0, 0), v > 2 ? pal.trim : pal.wood); else { post(q, -0.1, 0, 0, 0.95, 0.16, pal.wood, 0.05); slab(q, 0.5, 0.1, 0.4, 0, 0, 0, pal.woodD); }
    slab(q, 1.0, 0.09, 0.66, 0, 1.0, 0, pal.woodD, { rx: 0.42 }); for (const s of [-1, 1]) q.add(plate([[0, -0.28], [0.44, -0.24], [0.44, 0.26], [0, 0.28]], 0.09, 0.02).rotY(s < 0 ? Math.PI : 0).rotX(-Math.PI / 2).rotZ(s * 0.12).rotX(0.42).move(0, 1.16, 0), { c: '#f0e6c8', lo: '#b0a484', vary: 0.04 }); });
}
/** schwebende Blätter auf einer Schraubenlinie */
function pages(k: Kit, x: number, z: number, y0: number, y1: number, n: number, r: number) {
  for (let i = 0; i < n; i++) { const t = i / Math.max(1, n - 1), a = i * 1.15, p = new Part(); p.add(box(0.32, 0.025, 0.42, 0).map((X, Y, Z) => [X, Y + Z * Z * 0.9, Z]).rotX(k.rnd(-0.6, 0.6)).rotZ(k.rnd(-0.7, 0.7)).rotY(a).move(x + Math.sin(a) * r * (0.5 + t * 0.6), y0 + (y1 - y0) * t, z + Math.cos(a) * r * (0.5 + t * 0.6))); k.add(p, { c: '#fff4d2', lo: '#cfc4a0', vary: 0.05, noAo: true, glow: 0.18, y0, y1, move: { kind: 'turn', at: [x, z], d: 0.3, a: 0.11, ph: i * 0.29 } }); }
}
/** Ring aus flachen Reifen (Armillarsphäre) */
function hoop(k: Kit, x: number, y: number, z: number, r: number, w: number, rx: number, rz: number, paint: Paint, d = 0) { const path: V3[] = []; for (let i = 0; i <= 14; i++) { const a = (i / 14) * 6.2832; path.push([Math.cos(a) * r, 0, Math.sin(a) * r]); } k.add(tube(path, [w], 4).rotX(rx).rotZ(rz).move(x, y, z), d ? { ...paint, move: { kind: 'turn', at: [x, z], d } } : paint); }

export function buildArchive(k: Kit, v: number) {
  const pal = palette(k, v), blue = ['#6c707a', '#636a78', '#596274', DYE.slate][v]!, tile = tinted(blue, '#2e3444', SURF.wood), R = [1.6, 1.6, 1.62, 1.68][v]!, cx = -0.95, cz = -0.8, H = [2.9, 2.9, 3.25, 3.5][v]!, base = drum(R, cx, 0, cz), door = 0.62;
  yard(k, pal, v, 2.9, 2.3); threshold(k, 0.3, 3.4, 0.12, 'book', pal, v);
  // ---- Turm: Sockelring, Mantel mit Portal und Fenstern, Gesims
  const ang = (u: number) => { let a = u / R; while (a > Math.PI) a -= 6.2832; return a; }, C = 6.2832 * R, win = [1.25, 2.35, -1.25, -2.35], open = (u: number, y: number) => { const a = ang(u); return (Math.abs(a - 0.35) * R < door && y < 1.95) || win.some((w) => Math.abs(a - w) * R < 0.26 && y > 1.5 && y < 2.45); };
  clad(k, drum(R + 0.16, cx, 0, cz), pal.stoneB, { u: [0, C * (1 + 0.16 / R)], v: [0, 0.5], rows: 1, len: 0.8, seg: 1, depth: 0.08, wrap: true, thick: 0.2, hole: (u) => { let a = u / (R + 0.16); if (a > Math.PI) a -= 6.2832; return Math.abs(a - 0.35) * R < door; } });
  clad(k, base, pal.stone, { u: [0, C], v: [0, H], rows: Math.round(H / 0.52), len: 0.92, wrap: true, thick: 0.3, depth: 0.07, hole: open, top: v ? undefined : (u) => 1.75 + Math.sin(u / R + 2.6) * 1.15 + Math.sin(u * 3) * 0.22 });
  // Portalrahmen und Fensterlicht
  const da = 0.35, dir = (a: number, r: number, y: number): V3 => [cx + Math.sin(a) * r, y, cz + Math.cos(a) * r]; const glass = k.glow(v > 2 ? '#ffc870' : '#e09a4a', 0.85);
  for (const s of [-1, 1]) { const p = dir(da + (s * (door + 0.12)) / R, R + 0.05, 0); slab(k, 0.3, 1.95, 0.44, p[0], 0, p[2], pal.trim, { ry: da, rz: v ? 0 : 0.03 * s }); }
  for (let i = 0; i < 5; i++) { if (!v && i > 2) continue; const t = (i - 2) * 0.42, w = Math.sin(t) * 0.82; group(k, { ...((p) => ({ x: p[0], z: p[2] }))(dir(da + w / R, R + 0.08, 0)), y: 1.92 + (Math.cos(t) - 1) * 0.5 + 0.18, ry: da + w / R, rz: -t }, (q) => slab(q, 0.42, 0.36, 0.42, 0, 0, 0, pal.trim, { bevel: 0.04 })); }
  { const p = dir(da, R - 0.3, 0); slab(k, 1.2, 1.95, 0.06, p[0], 0, p[2], v > 1 ? k.glow('#8a4a20', 0.8) : { c: '#4a4650', lo: '#23222a' }, { ry: da }); if (v) group(k, { x: p[0], z: p[2], ry: da }, (q) => { for (let i = 0; i < 3; i++) { slab(q, 1.2, 0.09, 0.34, 0, 0.08 + i * 0.6, 0.16, pal.wood); books(q, -0.56, 0.56, 0.17 + i * 0.6, 0.16, 0.42, TOMES, 0.12, 0.24); } }); }
  if (v) for (const w of win) { const p = dir(w, R - 0.2, 0); slab(k, 0.5, 0.92, 0.06, p[0], 1.5, p[2], v > 1 ? glass : { c: '#5a5a66', lo: '#33323c' }, { ry: w }); const q = dir(w, R + 0.1, 0); slab(k, 0.72, 0.14, 0.24, q[0], 1.38, q[2], pal.trim, { ry: w }); slab(k, 0.72, 0.2, 0.22, q[0], 2.44, q[2], pal.trim, { ry: w }); slab(k, 0.07, 0.95, 0.1, dir(w, R, 0)[0], 1.5, dir(w, R, 0)[2], pal.woodD, { ry: w }); }
  if (v > 1) { k.add(lathe([[R + 0.02, H - 0.1], [R + 0.26, H + 0.06], [R + 0.28, H + 0.22], [R + 0.05, H + 0.26]], 18, 0, false).move(cx, 0, cz), pal.trim); for (let i = 0; i < 12; i++) { const a = i * 0.5236 + 0.26, p = dir(a, R + 0.14, 0); slab(k, 0.18, 0.28, 0.24, p[0], H - 0.32, p[2], pal.trim, { ry: a }); } }
  // ---- Dach
  const T = H + (v > 1 ? 0.24 : -0.02);
  if (v === 1) { const f: Surf = spun(R + 0.32, (s) => [(R + 0.32) * (1 - s / 2.35), s * 0.72], cx + 0.05, T, cz); shingles(k, f, tile, { u: [0, 6.2832 * (R + 0.32)], v: [0, 2.3], rows: 5, len: 0.6, taper: (s) => Math.max(0.3, 1 - s / 2.5), jag: 0.25, miss: 0.03 }); pole(k, [cx + 0.05, T + 1.4, cz], [cx + 0.14, T + 2.2, cz], 0.07, pal.wood); banner(k, cx + 0.42, T + 2.1, cz, 0, 0.6, 0.5, DYE.slate, null, pal, { torn: true }); }
  if (v > 1) {
    const DH = v > 2 ? 1.65 : 1.45, DR = R + 0.06, L = 2.55, f = spun(DR, (s) => { const a = Math.min(1.5708, (s / L) * 1.5708); return [DR * Math.cos(a), DH * Math.sin(a)]; }, cx, T, cz), slit = -0.42, U = 6.2832 * DR;
    shingles(k, f, tile, { u: [0, U], v: [0, L * 0.94], rows: 6, len: 0.56, taper: (s) => Math.max(0.25, Math.cos((s / L) * 1.5)), round: true, jag: 0.08, lift: 0.1, hole: v > 2 ? (u, s) => { const a = u / DR - slit; return Math.abs(a) < 0.34 && s > L * 0.3; } : undefined });
    for (let i = 0; i < 8; i++) { const a = i * 0.7854 + (v > 2 ? slit - 0.3927 : 0), path: V3[] = []; for (let j = 0; j <= 5; j++) path.push(f(a * DR, (L * 0.97 * j) / 5, 0.12)); k.add(tube(path, [0.075, 0.07, 0.065, 0.06, 0.05, 0.04], 4), pal.iron); }
    if (v === 2) { k.add(lathe([[0.34, 0], [0.3, 0.3], [0.42, 0.34], [0.05, 0.75], [0, 1.15]], 8).move(cx, T + DH - 0.05, cz), pal.iron); }
    else {
      const sx = Math.sin(slit), sc = Math.cos(slit), P = (d: number, y: number): V3 => [cx + sx * d, T + y, cz + sc * d]; k.add(tube([P(0.1, 0.55), P(0.85, 1.05)], [0.3, 0.3], 9), pal.iron); k.add(tube([P(0.7, 0.95), P(1.75, 1.65)], [0.24, 0.26], 9), pal.iron); k.add(tube([P(1.68, 1.6), P(1.9, 1.75)], [0.34, 0.34], 9), pal.gold); k.add(tube([P(1.89, 1.745), P(1.93, 1.77)], [0.27, 0.27], 9), { c: '#9fb0d0', lo: '#9fb0d0', vivid: true, glow: 0.3, gloss: 1 }); k.add(tube([P(0.4, 0.6), P(0.9, 1.0)], [0.55, 0.5], 9), { c: '#4a4a5a', lo: '#23232c' });
      const ay = T + DH + 0.62; pole(k, [cx, T + DH - 0.1, cz], [cx, ay - 0.42, cz], 0.07, pal.gold); hoop(k, cx, ay, cz, 0.5, 0.045, 0.3, 0, pal.gold, 0.35); hoop(k, cx, ay, cz, 0.5, 0.045, 1.4, 0.5, pal.gold, -0.25); hoop(k, cx, ay, cz, 0.4, 0.035, 0.9, -0.8, pal.gold, 0.55); crystal(k, cx, ay - 0.26, cz, 0.52, 0.17, '#7f9ce8', 0, 0, 1);
    }
  }
  // ---- Regale, Pult, Foliantenstapel
  const s1: [number, number, number] = [1.95, -1.35, -0.5], s2: [number, number, number] = [2.35, 0.7, -1.45]; shelf(k, s1[0], s1[1], s1[2], 1.7, v > 1 ? 4 : 3, pal, tile, v, v ? 0 : 0.28); if (v) shelf(k, s2[0], s2[1], s2[2], v > 1 ? 1.6 : 1.2, v > 1 ? 3 : 2, pal, tile, v);
  lectern(k, 0.95, 1.05, 0.45, pal, v); bookStack(k, 0.2, 0, 1.7, v > 1 ? 5 : 3, TOMES, 1.1); if (v) { bookStack(k, 1.75, 0, 1.75, 4, TOMES.slice(1), 1.15); bookStack(k, -2.45, 0, 1.2, 3 + v, TOMES.slice(1), 1.1); }
  if (!v) { for (let i = 0; i < 9; i++) bookStack(k, k.rnd(-0.4, 2.6), 0, k.rnd(0.1, 2.2), 1, [TOMES[i % 3]!], 1); k.debris(12, 1.1, pal.stone, 0.2, 0.46, -0.4, 1.3); beam(k, [-2.4, 1.6, -1.5], [0.5, 0.1, 0.9], 0.2, 0.2, pal.wood); beam(k, [-1.9, 1.9, 0.1], [-0.2, 2.7, -1.9], 0.16, 0.18, pal.wood); ivy(k, -1.7, 2.3, 0.75, 1.8); ivy(k, -2.4, 2.5, -0.1, 1.9); ivy(k, 0.55, 1.6, -0.1, 1.1); k.clump(-2.5, 0.4, 0.5, 0.55, 0.45, 14, 0.32, k.leaf({ c: '#7d9060', lo: '#37452c' })); k.clump(-1.5, 2.6, -2.1, 0.6, 0.35, 14, 0.32, k.leaf({ c: '#7d9060', lo: '#37452c' })); weeds(k, 14, 1.6, 3); }
  if (v === 1) { lantern(k, 0.55, 2.1, 1.0, pal); beam(k, [-0.05, 2.15, 0.65], [0.62, 2.15, 1.05], 0.09, 0.09, pal.wood); weeds(k, 5, 2.4, 3, 0.4); }
  if (v > 1) {
    const lx = 0.95, lz = 0.95, ly = v > 2 ? 2.35 : 2.0; k.moving({ kind: 'hover', a: 0.07, d: 0.8 }, () => crystal(k, lx, ly - 0.42, lz, 0.84, 0.25, '#7f9ce8', 0, 0, 1)); pages(k, lx, lz, 1.55, v > 2 ? 3.9 : 2.8, v > 2 ? 13 : 6, v > 2 ? 0.95 : 0.7);
    if (v > 2) { hoop(k, lx, ly, lz, 0.52, 0.04, 0.35, 0.2, pal.gold, 0.45); hoop(k, lx, ly, lz, 0.62, 0.035, -0.5, 0.5, pal.gold, -0.3); for (const [bx, by] of [[1.02, 0], [-0.72, 0.1]] as const) { const p = dir(da + bx, R + 0.16, 0); banner(k, p[0], H - 0.25, p[2], da + bx, 0.72, 1.75 - by, DYE.night, 'book', pal); } lantern(k, dir(da, R + 0.5, 0)[0], 2.75, dir(da, R + 0.5, 0)[2], pal, true, 1.1); pole(k, dir(da, R, 2.8), dir(da, R + 0.55, 2.76), 0.04, pal.gold); }
    else { const p = dir(da + 1.02, R + 0.16, 0); banner(k, p[0], H - 0.3, p[2], da + 1.02, 0.6, 1.3, DYE.slate, 'book', pal); lantern(k, dir(da + 0.72, R + 0.3, 0)[0], 2.3, dir(da + 0.72, R + 0.3, 0)[2], pal); }
  }
}
