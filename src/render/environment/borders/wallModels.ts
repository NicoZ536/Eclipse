import type { Kit } from '../../props/kit';
import { ExtraDefs } from '../../props';
import { SURF, type Paint } from '../../geo/Geo';
import { box, ico, lathe, Part, plate, rock, tube, type V3 } from '../../geo/Part';
import { noise2 } from '../../core/noise';
import { ashlar as cutStone, brass, brassLantern, LIFT, linen, patina, sunEye, teal, tileBlue } from '../../props/desertKit';
import { lift } from '../../props/frost';
import { finish } from '../../props/morningKit';
import { dovecote, fieldKerb, fieldPost, fieldWall, framing, hayloft, plastered } from './morning';
import { cellarBack, cellarPost, cellarSeg } from './cellarModels';
import { hang, boulder, icicles, shade, snowCap, snowHeap, spike } from './shapes';

/** Bogenrahmen vor einer Nische: Gewände und Spitz- oder Rundbogen */
export function archFrame(k: Kit, w: number, y0: number, spring: number, z: number, pointed: boolean, t = 0.11, x = 0) {
  const P: V3[] = [], n = 6, r = pointed ? w * 1.35 : w, c = pointed ? w * 0.35 : 0; for (let i = 0; i <= n; i++) { const a = pointed ? Math.acos(c / r) * (i / n) : (Math.PI / 2) * (i / n); P.push([x + r * Math.cos(a) - c, spring + r * Math.sin(a), z]); }
  const L = P.map(([q, y, d]) => [2 * x - q, y, d] as V3), path = [...P, ...L.reverse().slice(1)]; k.add(tube(path, [t], 4), k.stone({ topAmt: 0.2, c: shade(k.t.stone, 0.15) }));
  for (const s of [1, -1]) k.block(t * 1.7, spring - y0, t * 1.6, x + s * w, y0, z, k.stone({ topAmt: 0.1, c: shade(k.t.stone, 0.1) }), { bevel: 0.03 }); k.block(w * 2.5, 0.12, t * 2.6, x, y0 - 0.1, z + 0.02, k.stone(), { bevel: 0.03 }); return spring + (pointed ? Math.sqrt(r * r - c * c) : r);
}
/** Dachfläche aus gestuften Ziegelbahnen; miss = Anteil fehlender Felder */
export function tiledRoof(k: Kit, w: number, span: number, rise: number, y: number, miss: number, x = 0, z = 0, col = shade(k.t.stone, -0.28)) {
  const rows = 5, len = Math.hypot(span / 2, rise), a = Math.atan2(rise, span / 2), cols = Math.max(2, Math.round(w / 0.95));
  for (const s of [1, -1]) for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const h = noise2(i * 0.9 + s * 7, j * 0.8, k.v + 40); if (h < miss) continue; const d = ((j + 0.5) / rows) * len, W = w / cols; k.add(box(W * k.rnd(0.94, 1.02), 0.075, len / rows + 0.1, 0).rotX(a - 0.13).move(-w / 2 + (i + 0.5) * W, rise - Math.sin(a) * d + k.rnd(-0.02, 0.03), Math.cos(a) * d).rotY(s > 0 ? 0 : Math.PI).move(x, y, z), k.stone({ c: shade(col, (h - 0.5) * 0.3), topAmt: 0.25, surf: SURF.wood, edge: 0.4, y0: y - 0.2, y1: y + rise })); }
  for (let i = 0; i < 3; i++) k.add(tube([[x - w / 2 + (w * (i + 0.5)) / 3, y, z - span / 2], [x - w / 2 + (w * (i + 0.5)) / 3, y + rise - 0.1, z], [x - w / 2 + (w * (i + 0.5)) / 3, y, z + span / 2]], [0.07], 4), k.wood());
  k.add(tube([[x - w / 2 - 0.1, y + rise, z], [x, y + rise + 0.03, z], [x + w / 2 + 0.1, y + rise - 0.02, z]], [0.1], 5), k.stone({ c: shade(col, 0.1), topAmt: 0.2 }));
}
const cut = (h: number, s: number, amp = 1.1) => (x: number) => h - Math.max(0, noise2(x * 1.3 + s, 2.2, 9) - 0.3) * amp * 2;
/** Ruhiges Quaderwerk: große Blöcke mit schmalen Fasen statt offener Fugen; einzelne springen vor oder zurück. hole spart eine Nische aus. */
export function ashlar(k: Kit, w: number, h: number, d: number, y0: number, paint: Paint, o: { row?: number; top?: (x: number) => number; hole?: { w: number; y0: number; y1: number } } = {}) {
  const rows = Math.max(1, Math.round(h / (o.row ?? 0.64))), H = h / rows, P: Part[] = [];
  for (let r = 0; r < rows; r++) { const y = y0 + r * H, n = o.hole && y + H * 0.5 > o.hole.y0 && y + H * 0.5 < o.hole.y1; const cuts = n ? [-w / 2, -o.hole!.w, o.hole!.w, w / 2] : r % 2 ? [-w / 2, k.rnd(-0.12, 0.12) * w, w / 2] : [-w / 2, k.rnd(-0.3, -0.2) * w, k.rnd(0.2, 0.3) * w, w / 2];
    for (let i = 0; i < cuts.length - 1; i++) { if (n && i === 1) continue; const a = cuts[i]!, b = cuts[i + 1]!, x = (a + b) / 2; if (o.top && y + H * 0.6 > o.top(x)) continue; P.push(box(b - a, H, d + (k.r.chance(0.3) ? k.rnd(0.05, 0.1) : k.rnd(-0.02, 0.02)), 0.028).move(x, y, 0)); } }
  const all = P.pop(); if (all) { for (const q of P) all.add(q); k.add(all, paint); }
}
/**
 * Deckplatten: zwei bis drei ungleich lange, verrutschte Stücke statt einer durchgehenden Leiste; miss = Anteil fehlender Stücke.
 * tang legt flache Algenpolster auf die Krone und Lappen über die Kante.
 */
function coping(k: Kit, w: number, y: number, h: number, d: number, paint: Paint, o: { miss?: number; tang?: number } = {}) {
  const n = k.r.chance(0.55) ? 3 : 2, L: number[] = []; let sum = 0; for (let i = 0; i < n; i++) { const q = k.rnd(0.55, 1.45); L.push(q); sum += q; } let x = -w / 2, gone = false;
  for (let i = 0; i < n; i++) { const l = (L[i]! / sum) * w; if (!gone && k.r.chance(o.miss ?? 0.14)) { gone = true; x += l; continue; } const cut = k.r.chance(0.25) ? k.rnd(0.6, 0.8) : 1, dz = d * k.rnd(0.9, 1.06) * cut; k.block(l - k.rnd(0.02, 0.07), h * k.rnd(0.85, 1.25), dz, x + l / 2, y + k.rnd(-0.03, 0.015), k.rnd(-0.06, 0.06) + (cut < 1 ? -d * (1 - cut) * 0.5 : 0), paint, { bevel: h * 0.36, rough: 0.035, segs: l > 0.8 ? 2 : 1, ry: k.rnd(-0.055, 0.055), rz: k.rnd(-0.03, 0.03), rx: k.rnd(-0.03, 0.03) }); x += l; }
  for (let i = 0; i < (o.tang ?? 0); i++) { const q = k.rnd(-0.42, 0.42) * w, s = k.r.chance(0.5) ? 1 : -1; k.add(rock(k.rnd(0.24, 0.5), 0.09, k.rnd(0.2, 0.34), k.r.int(0, 99), 1, 4).move(q, y + h * 0.98, s * d * 0.24), { c: k.t.moss, lo: k.t.leafA, vary: 0.3, edge: 0.15, surf: SURF.leaf, noAo: true }); if (i % 2 === 0) hang(k, q + k.rnd(-0.1, 0.1), y + h, s * d * 0.52, k.rnd(0.35, 0.9), k.t.leafA); }
}
/** Wandbehang: verblichen und dunkel, damit kein Regionsrot aufleuchtet */
const hanging = (k: Kit) => k.cloth({ c: shade(k.t.cloth, 0.1), vivid: false, topAmt: 0 });
/** Mauerkern hinter den Fugen */
const core = (k: Kit, w: number, h: number, d: number, z = 0) => k.add(box(w, h, d, 0).move(0, -0.1, z), k.stone({ c: k.t.stoneLo, topAmt: 0 }));
const ivy = (k: Kit, x: number, y: number, z: number, n: number) => { for (let i = 0; i < n; i++) hang(k, x + (i - n / 2) * 0.2, y - k.rnd(0, 0.2), z + k.rnd(0, 0.05), k.rnd(0.6, 1.5), i % 2 ? k.t.leafB : k.t.leafA); };

/** Mauerabschnitt, 2 m breit, Front +Z. v: 0/1 geschlossen, 2/3 Nische/Fenster, 4 Schmuck, 5 angebrochen, 6 eingestürzt */
type Seg = (k: Kit, v: number) => void;
const S: Record<string, Seg> = {
  /** Feldmauer mit Spalierobst */ morningland: fieldWall,
  undercity: cellarSeg,
  /** Trockenmauer, überwuchert */
  woods(k, v) {
    const H = [1.9, 2.1, 1.8, 2, 2.2, 1.5, 0.8][v]!; k.masonry(2.06, H, 0.72, k.stone({ topAmt: 0.4 }), { bh: 0.47, bw: 0.84, jitter: 0.07, top: v > 4 ? cut(H, v) : undefined }); core(k, 1.9, v > 4 ? H * 0.45 : H * 0.92, 0.5);
    if (v < 5) for (let i = 0; i < 3; i++) k.block(0.72, 0.18, 0.92, (i - 1) * 0.68, H, 0, k.stone({ topAmt: 0.5 }), { rough: 0.05, ry: k.rnd(-0.1, 0.1), rz: k.rnd(-0.06, 0.06) }); if (v % 2 === 0 && v < 5) ivy(k, k.rnd(-0.5, 0.5), H + 0.1, 0.44, 4); if (v > 3) k.debris(6, 0.9, k.stone(), 0.14, 0.32, 0, 0.6);
  },
  /** Steinsockel mit Palisade */
  hub(k, v) {
    k.masonry(2.04, 0.8, 0.72, k.stone({ topAmt: 0.5 }), { bh: 0.4, bw: 0.72, jitter: 0.05 }); core(k, 2, 0.75, 0.5); const n = 6; for (let i = 0; i < n; i++) { if (v > 4 && i > 1 && i < (v === 5 ? 4 : 6)) continue; const x = (i - (n - 1) / 2) * 0.335, h = 2.35 + k.rnd(-0.16, 0.16), l = k.rnd(-0.03, 0.03); k.add(tube([[x, 0.4, -0.02], [x + l, h - 0.28, 0], [x + l, h, 0]], [0.165, 0.155, 0.02], 7, 0.12, i + v * 7), k.wood({ topAmt: 0.3 })); }
    if (v < 5) for (const y of [1.15, 1.85]) k.block(2.04, 0.13, 0.12, 0, y, 0.2, k.wood({ c: shade(k.t.wood, -0.2) }), { bevel: 0.02 }); if (v === 2 || v === 3) { k.block(0.1, 1.3, 0.1, 0.3, 0.85, 0.28, k.wood(), { rz: 0.5, bevel: 0.02 }); } if (v === 4) k.drape(0.72, 1.1, 0, 2.05, 0.3, 0, k.cloth({ c: k.t.clothB }), 0); if (v > 4) k.debris(4, 0.7, k.wood(), 0.12, 0.3, 0, 0.5);
  },
  /** Königliche Quadermauer mit Spitzbogennischen, Gesims und Zinnen */
  valtheris(k, v) {
    const H = [2.3, 2.3, 2.3, 2.3, 2.3, 1.9, 1.1][v]!, niche = v === 2 || v === 3; k.block(2.05, 0.42, 0.92, 0, -0.05, 0, k.stone({ c: shade(k.t.stone, 0.08) }), { bevel: 0.07, segs: 2, rough: 0.015 });
    ashlar(k, 2.03, H - 0.36, 0.66, 0.36, k.stone({ c: shade(k.t.stone, 0.1), topAmt: 0.3, y0: -2.5 }), { top: v > 4 ? cut(H + 0.1, v, 1.5) : undefined, hole: niche ? { w: 0.44, y0: 0.4, y1: 1.9 } : undefined }); core(k, 1.9, v > 4 ? H * 0.5 : H, 0.36, niche ? -0.12 : 0);
    if (niche) { archFrame(k, 0.42, 0.5, 1.15, 0.36, true); if (v === 3) { k.add(plate([[-0.34, 0], [0.34, 0], [0.34, 0.7], [0, 1.22], [-0.34, 0.7]], 0.04).move(0, 0.5, 0.17), k.glow(k.t.glow, 0.62, { c: shade(k.t.glow, -0.45) })); k.block(0.05, 1.15, 0.06, 0, 0.5, 0.24, k.stone(), { bevel: 0.01 }); k.block(0.7, 0.05, 0.06, 0, 1.08, 0.24, k.stone(), { bevel: 0.01 }); } else { k.add(lathe([[0.2, 0], [0.15, 0.1], [0.19, 0.5], [0.12, 0.78], [0.13, 0.82]], 7).move(0, 0.5, 0.2), k.stone({ topAmt: 0 })); k.add(ico(0.11, 1).move(0, 1.4, 0.2), k.stone({ topAmt: 0 })); } }
    if (v < 5) { coping(k, 2.08, H, 0.16, 0.86, k.stone({ c: shade(k.t.stone, 0.12) }), { miss: 0.06 }); for (const x of [-0.62, 0.62]) if (!(v === 1 && x > 0)) k.block(0.6, 0.42, 0.62, x, H + 0.15, 0, k.stone(), { bevel: 0.06, rough: 0.03 }); } if (v === 4) { k.drape(0.86, 1.65, 0, H + 0.08, 0.5, 0, hanging(k), 0.25); k.block(1.05, 0.06, 0.06, 0, H + 0.08, 0.5, k.metal({ c: '#b0935a' }), { bevel: 0.015 }); } if (v > 4) k.debris(9, 1, k.stone(), 0.18, 0.46, 0, 0.75);
  },
  /** Tempelwand: Lagen, Halbsäulen, Wellenfries, Algen */
  sanctum(k, v) {
    const H = [2.3, 2.3, 2.3, 2.3, 2.3, 1.7, 0.9][v]!; let y = -0.05; for (let i = 0; y < H - 0.05; i++) { const h = i % 2 ? 0.2 : 0.5, broken = v > 4 && y > H * 0.4, w = broken ? k.rnd(0.9, 1.5) : 2.04; k.block(w, h, i % 2 ? 0.86 : 0.7, broken ? k.rnd(-0.4, 0.4) : 0, y, 0, k.stone({ c: shade(k.t.stone, i % 2 ? 0.14 : -0.06), topAmt: 0.5 }), { bevel: i % 2 ? 0.07 : 0.03, rough: 0.02, segs: 3 }); y += h; }
    if (v < 5) { for (const x of v % 2 ? [-0.68, 0, 0.68] : [-0.5, 0.5]) k.add(lathe([[0.2, 0.1], [0.15, 0.3], [0.14, H - 0.45], [0.17, H - 0.3], [0.25, H - 0.12]], 8, 0.1).move(x, 0, 0.34), k.stone({ c: shade(k.t.stone, 0.12), topAmt: 0.1 })); coping(k, 2.1, H, 0.2, 1, k.stone({ topAmt: 0.7 }), { tang: v % 2 ? 1 : 2 }); const W: V3[] = []; for (let i = 0; i <= 12; i++) W.push([-1 + i / 6, H - 0.02 + (i % 2 ? 0.07 : -0.05), 0.5]); k.add(tube(W, [0.045], 4), k.stone({ c: shade(k.t.stone, 0.25), topAmt: 0 })); }
    if (v === 2 || v === 4) ivy(k, 0, H + 0.12, 0.5, 5); if (v === 3) k.add(lathe([[0, -0.05], [0.2, 0], [0.26, 0.05]], 9).rotX(1.57).move(0, 1.2, 0.52), k.glow(k.t.glow, 0.7)); if (v > 4) k.debris(8, 1, k.stone(), 0.18, 0.42, 0, 0.7);
  },
  /** Zwingburg: schräg gemauerter Basalt, Eisenbänder, Glutschlitze, Dornen */
  ashlands(k, v) {
    const H = [2.4, 2.7, 2.4, 2.5, 2.5, 1.8, 1][v]!, rows = Math.round(H / 0.6); for (let r = 0; r < rows; r++) { const y = r * 0.6, d = 1.15 - r * 0.13, n = r % 2 ? 2 : 3; for (let i = 0; i < n; i++) { if (v > 4 && r > 0 && k.r.chance(0.3 + r * 0.16)) continue; const w = 2.06 / n, x = (i - (n - 1) / 2) * w; if (v === 3 && r === 1 && i === (n >> 1)) { k.block(w * 0.9, 0.6, d * 0.6, x, y, -0.15, k.glow('#ff5a18', 0.85, { c: '#d8430f' })); for (let q = 0; q < 4; q++) k.block(0.07, 0.6, 0.07, x + (q - 1.5) * 0.17, y, d * 0.42, k.metal(), { bevel: 0.015 }); continue; } k.block(w - 0.03, 0.58, d + k.rnd(-0.08, 0.08), x, y - 0.03, 0, k.stone({ c: shade(k.t.stone, k.rnd(-0.16, 0.1)), topAmt: 0.35 }), { bevel: 0.08, rough: 0.035, ry: k.rnd(-0.03, 0.03) }); } }
    core(k, 1.9, v > 4 ? 0.5 : H * 0.9, 0.5); if (v < 5) { k.block(2.08, 0.1, 0.94, 0, H - 0.52, 0, k.metal({ c: '#7d6a60' }), { bevel: 0.02 }); for (let i = 0; i < 4; i++) k.add(spike(0.1, k.rnd(0.5, 0.85), 4, k.rnd(-0.1, 0.1), i + v * 5).move((i - 1.5) * 0.52, H - 0.1, 0.1), k.metal({ c: '#6a5c56' })); } if (v === 4) for (const x of [-0.5, 0.5]) k.chain([x, H - 0.45, 0.5], [x + 0.1, 0.6, 0.62], 0.05); if (v > 4) k.debris(8, 1, k.stone(), 0.2, 0.5, 0, 0.7);
  },
  /** Zitadelle: hohe Rippen, Klingenkrone, violette Fenster */
  citadel(k, v) {
    const H = [2.6, 2.9, 2.7, 2.7, 2.6, 1.9, 1.1][v]!, win = v === 2 || v === 3; k.block(2.06, 0.34, 1, 0, -0.05, 0, k.stone({ c: shade(k.t.stone, 0.1) }), { bevel: 0.09, segs: 2 });
    ashlar(k, 2.03, H - 0.28, 0.6, 0.28, k.stone({ c: shade(k.t.stone, 0.12), topAmt: 0.1, y0: -2.5 }), { row: 0.78, top: v > 4 ? cut(H + 0.15, v, 1.6) : undefined, hole: win ? { w: 0.4, y0: 0.4, y1: 2.1 } : undefined }); core(k, 1.9, v > 4 ? H * 0.45 : H, 0.3, win ? -0.13 : 0);
    if (win) { archFrame(k, 0.36, 0.55, 1.35, 0.34, true, 0.09); k.add(plate([[-0.3, 0], [0.3, 0], [0.3, 0.85], [0, 1.35], [-0.3, 0.85]], 0.04).move(0, 0.55, 0.16), k.glow(k.t.glow, 0.8, { c: v === 2 ? '#7a34c8' : '#a04be0' })); k.block(0.045, 1.35, 0.05, 0, 0.55, 0.23, k.metal(), { bevel: 0.01 }); for (const y of [0.95, 1.35]) k.block(0.62, 0.045, 0.05, 0, y, 0.23, k.metal(), { bevel: 0.01 }); }
    if (v < 5) { for (const x of [-0.8, 0.8]) k.add(box(0.2, H + 0.1, 0.34, 0.05).taper(0, H, 1.25, 0.8).move(x, 0, 0.36), k.stone({ c: shade(k.t.stone, 0.16), topAmt: 0 })); k.block(2.1, 0.14, 0.84, 0, H, 0, k.stone({ c: shade(k.t.stone, 0.18), topAmt: 0 }), { bevel: 0.05 }); for (let i = 0; i < 3; i++) k.add(spike(0.16, i === 1 ? 0.95 : 0.62, 4, 0, i + v * 3).scale(1, 1, 0.5).move((i - 1) * 0.66, H + 0.1, 0), k.stone({ topAmt: 0, edge: 0.8 })); } if (v === 4) k.drape(0.8, 1.9, 0, H, 0.5, 0, hanging(k), 0.4); if (v > 4) k.debris(8, 1, k.stone(), 0.18, 0.44, 0, 0.7);
  },
  /** Schmiede am Himmel: Quadersockel, genietete Eisenplatten, Ketten als Brüstung; 3 = Esse mit Glut hinter dem Rost */
  skychain(k, v) {
    const H = [2.3, 2.3, 2.3, 2.5, 2.3, 1.7, 0.9][v]!, whole = v < 5, st = (d = 0, o: Partial<Paint> = {}) => k.stone({ c: shade(k.t.stone, d), topAmt: 0.3, ...o }), brass = k.metal({ c: '#c79a4e', lo: '#5e4520' });
    k.block(2.06, 0.36, 0.96, 0, -0.05, 0, st(0.08), { bevel: 0.08, segs: 2, rough: 0.02 }); ashlar(k, 2.03, whole ? 0.7 : H - 0.3, 0.7, 0.3, st(0.02), { row: 0.4, top: whole ? undefined : cut(H, v, 1.5) }); core(k, 1.9, whole ? H : H * 0.5, 0.36, v === 3 ? -0.13 : 0);
    if (!whole) { k.debris(7, 0.9, st(), 0.18, 0.44, 0, 0.7); k.chain([-0.8, H * 0.6, 0.42], [0.5, 0.06, 0.72], 0.07); return; }
    for (const x of [-0.52, 0.52]) { if (v === 3) continue; const w = 0.98, h = H - 1.02; k.block(w, h, 0.5, x, 0.98, 0, k.metal({ c: shade(k.t.metal, k.rnd(-0.12, 0.04)) }), { bevel: 0.04, rough: 0.015 }); for (const [dx, dy] of [[-0.4, 0.12], [0.4, 0.12], [-0.4, h - 0.12], [0.4, h - 0.12]] as const) k.add(ico(0.05, 0).move(x + dx, 0.98 + dy, 0.26), brass); }
    if (v === 3) { k.block(0.42, H - 1.02, 0.6, -0.8, 0.98, 0, st(0.05), { bevel: 0.05 }); k.block(0.42, H - 1.02, 0.6, 0.8, 0.98, 0, st(0.05), { bevel: 0.05 }); k.block(1.2, 0.75, 0.3, 0, 1, -0.12, k.glow('#ff9a3c', 0.85, { c: '#c8641c' })); k.block(1.24, H - 1.75, 0.62, 0, 1.73, 0, st(0.1), { bevel: 0.05 }); for (let i = 0; i < 4; i++) k.block(0.07, 0.75, 0.07, (i - 1.5) * 0.28, 1, 0.16, k.metal(), { bevel: 0.015 }); }
    k.block(2.1, 0.14, 0.8, 0, H - 0.05, 0, st(0.14, { topAmt: 0.5 }), { bevel: 0.05 }); if (v % 2 === 0) { const low = H - 0.62; k.chain([-0.95, H - 0.2, 0.36], [0, low, 0.46], 0.075); k.chain([0, low, 0.46], [0.95, H - 0.2, 0.36], 0.075); } if (v === 1) { k.add(tube(Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * 6.283; return [Math.sin(a) * 0.32, 1.52 + Math.cos(a) * 0.32, 0.31] as V3; }), [0.055], 6), brass); }
    if (v === 4) { k.drape(0.8, 1.45, 0, H - 0.05, 0.45, 0, hanging(k), 0.3); k.block(1, 0.07, 0.07, 0, H - 0.06, 0.45, k.metal(), { bevel: 0.015 }); }
  },
  /** Wehr aus Schiffsplanken: ungleich hohe Bohlen, zwei Riegel, Tau; 3 = ein alter Schild mit Bullauge */
  mistsea(k, v) {
    const H = [2.3, 2.5, 2.2, 2.4, 2.3, 1.6, 0.9][v]!, W = k.wood({ c: '#86745c', lo: '#33302f' }), P = k.wood({ c: '#b8a888', lo: '#655a4c' }); for (let i = 0; i < 7; i++) { const x = -0.88 + i * 0.293, h = H + k.rnd(-0.22, 0.22) - (v > 4 ? k.rnd(0, 0.5) : 0); k.add(box(0.275, h, 0.16, 0.03).rotZ(k.rnd(-0.03, 0.03)).move(x, -0.08, k.rnd(-0.03, 0.03)), i % 3 === 1 ? P : W); k.add(box(0.255, H * 0.8, 0.14, 0.03).move(x + 0.14, -0.08, -0.24), W); }
    for (const y of v > 4 ? [0.5] : [0.55, H - 0.55]) k.add(box(2.08, 0.18, 0.12, 0.03).rotZ(0.012).move(0, y, 0.13), P); for (const x of [-0.7, 0.72]) for (const y of [0.5, 0.62]) k.add(tube([[x - 0.12, y, 0.22], [x + 0.12, y + 0.05, 0.22]], [0.035], 5), k.wood({ c: '#cdb98a', lo: '#75643f' }));
    if (v === 3) { k.add(lathe([[0.42, 0], [0.42, 0.1], [0.3, 0.12], [0.001, 0.06]], 14).rotX(1.571).move(0, 1.5, 0.16), k.metal({ c: '#c09a55', lo: '#5a4526' })); } if (v < 5) k.block(2.05, 0.3, 0.7, 0, -0.1, 0, k.stone(), { bevel: 0.08, rough: 0.05 });
  },
  /** Burgmauer: Quader auf Schneefuß, Kragsteine, breite Zinnen mit Schneekrone, Schlitzscharten; 3 = Nische mit gekrönter Ahnenfigur */
  frostcrown(k, v) {
    const H = [2.5, 2.5, 2.5, 2.5, 2.5, 1.9, 1.1][v]!, whole = v < 5, niche = v === 3, st = (d = 0, o: Partial<Paint> = {}) => k.stone({ c: shade(k.t.stone, d), topAmt: 0.9, ...o }), slit = { c: '#2b3350', lo: '#1c2140', vary: 0, edge: 0, noAo: true } as Paint;
    k.block(2.05, 0.4, 0.96, 0, -0.05, 0, st(0.05), { bevel: 0.07, segs: 2, rough: 0.02 });
    ashlar(k, 2.03, H - 0.34, 0.68, 0.34, st(0.02, { topAmt: 0.75, y0: -2.2 }), { row: 0.54, top: whole ? undefined : cut(H + 0.1, v, 1.5), hole: niche ? { w: 0.46, y0: 0.4, y1: 1.85 } : undefined }); core(k, 1.9, whole ? H : H * 0.5, 0.36, niche ? -0.13 : 0);
    if (v === 1 || v === 2) { const x = v === 1 ? -0.3 : 0.35; k.add(box(0.1, 0.95, 0.03, 0).move(x, 1.05, 0.345), slit); k.add(box(0.36, 0.1, 0.03, 0).move(x, 1.45, 0.346), slit); k.block(0.5, 0.1, 0.2, x, 0.93, 0.36, st(0.14), { bevel: 0.03 }); snowCap(k, 0.48, 0.2, x, 1.03, 0.37, { h: 0.09 }); }
    if (niche) { archFrame(k, 0.44, 0.5, 1.2, 0.36, true); k.add(lathe([[0.24, 0], [0.17, 0.14], [0.2, 0.5], [0.15, 0.78], [0.26, 0.84], [0.1, 0.94]], 7).move(0, 0.5, 0.18), st(0.16, { topAmt: 1 })); k.add(ico(0.12, 1).move(0, 1.52, 0.2), st(0.16)); for (let i = 0; i < 5; i++) { const a = i * 1.257; k.add(spike(0.035, 0.15, 3, 0, i).move(Math.sin(a) * 0.1, 1.62, 0.2 + Math.cos(a) * 0.1), k.metal()); } snowCap(k, 0.86, 0.3, 0, 0.5, 0.42, { h: 0.12 }); }
    if (whole) {
      for (const x of [-0.7, 0, 0.7]) k.add(box(0.2, 0.26, 0.2, 0).move(x, H - 0.26, 0.42), st(-0.05)); coping(k, 2.08, H, 0.17, 1.04, st(0.1), { miss: 0 });
      // Zinnen: breit, ungleich hoch, bei 2 ist eine ausgebrochen
      for (const x of [-0.56, 0.56]) { const low = v === 2 && x > 0, h = (low ? 0.24 : 0.62) + k.rnd(-0.03, 0.05), w = k.rnd(0.66, 0.74), rz = k.rnd(-0.025, 0.025); k.block(w, h, 0.62, x, H + 0.15, 0, st(k.rnd(-0.03, 0.08)), { bevel: 0.05, rough: 0.025, rz }); snowCap(k, w + 0.1, 0.76, x, H + 0.13 + h, 0.01, { h: low ? 0.18 : 0.26, over: 0.06, rz }); }
      snowCap(k, 0.6, 0.7, 0, H + 0.15, 0.06, { h: 0.18, over: 0.1 }); icicles(k, -0.95, 0.95, H + 0.02, 0.53, 9, v % 2 ? 0.42 : 0.6);
      if (v === 4) { k.drape(0.84, 1.5, 0, H - 0.02, 0.56, 0, hanging(k), 0.3); k.block(1.04, 0.07, 0.07, 0, H - 0.04, 0.56, k.metal(), { bevel: 0.015 }); snowCap(k, 1, 0.12, 0, H + 0.02, 0.56, { h: 0.07 }); }
    } else { k.debris(6, 0.9, st(), 0.2, 0.46, 0, 0.7); snowHeap(k, v === 5 ? -0.4 : 0.2, 0.55, 0.85, 0.4, v); snowCap(k, 1.1, 0.7, v === 5 ? -0.45 : 0.4, H * (v === 5 ? 0.62 : 0.5), 0, { h: 0.26, over: 0.05 }); }
    if (whole && v % 2 === 0) snowHeap(k, v ? 0.45 : -0.4, 0.56, 0.8, 0.3, v + 3, 0, 0.5);
  },
};
/** Wüste: geböschte Sandsteinmauer der Lichtwärter. Kachelfries unter Stufenzinnen, am Fuß liegt der Sand hoch. 2 Nische mit Lampe, 3 Sonnenauge in Messing, 4 Leinenbahn */
S.lightsands = (k, v) => {
  const H = [2.35, 2.35, 2.45, 2.45, 2.35, 1.75, 0.95][v]!, whole = v < 5, niche = v === 2, st = (d = 0, o: Partial<Paint> = {}) => cutStone(k, { c: shade('#c4a676', d), ...o });
  k.block(2.05, 0.42, 1.06, 0, -0.05, 0, st(-0.08), { bevel: 0.07, segs: 2, rough: 0.02 }); ashlar(k, 2.03, H - 0.34, 0.74, 0.34, st(0.02, { topAmt: 0.4, y0: -2.2 }), { row: 0.52, top: whole ? undefined : cut(H + 0.1, v, 1.5), hole: niche ? { w: 0.46, y0: 0.4, y1: 1.7 } : undefined }); core(k, 1.9, whole ? H : H * 0.5, 0.36, niche ? -0.13 : 0);
  if (whole) {
    for (let i = 0; i < 7; i++) k.add(plate([[-0.125, 0], [0.125, 0], [0.125, 0.25], [-0.125, 0.25]], 0.05, 0.015).move((i - 3) * 0.285, H - 0.42, 0.39), i % 2 ? { ...tileBlue, c: '#e8d9b2', lo: '#bda985', vivid: false } : tileBlue); for (const y of [H - 0.5, H - 0.13]) k.add(box(2.04, 0.07, 0.1, 0.015).move(0, y, 0.38), st(0.12, { topAmt: 0.3 }));
    for (const x of [-1, 1]) if (v !== 2) k.add(tube([[x * 0.86, 0.36, 0.42], [x * 0.86, H - 0.52, 0.42]], [0.055], 5), brass(k)); k.add(tube([[-1.02, H - 0.55, 0.44], [1.02, H - 0.55, 0.44]], [0.045], 5), brass(k)); // Messing: Stäbe und Leiste unter dem Fries
    k.block(2.08, 0.15, 0.94, 0, H - 0.02, 0, st(0.1), { bevel: 0.04, segs: 2, rough: 0.015 }); for (const x of [-0.68, 0, 0.68]) { if ((v === 1 && x > 0) || (v === 4 && x < 0)) { k.block(0.4, 0.2, 0.44, x, H + 0.12, 0, st(), { rough: 0.05, ry: 0.2 }); continue; } k.add(plate([[-0.29, 0], [0.29, 0], [0.29, 0.2], [0.19, 0.2], [0.19, 0.38], [0.09, 0.38], [0.09, 0.56], [-0.09, 0.56], [-0.09, 0.38], [-0.19, 0.38], [-0.19, 0.2], [-0.29, 0.2]], 0.42, 0.025).move(x, H + 0.12, 0), st(0.05, { topAmt: 0.6 })); }
    if (niche) { archFrame(k, 0.42, 0.5, 1.0, 0.39, true); brassLantern(k, 0, 0.52, 0.16, 1.05); }
    if (v === 3) { k.add(sunEye(new Part(), 0, 1.22, 0.55, 0.41, 0.075), brass(k)); } if (v === 0) { k.drape(0.52, 1.2, 0, H - 0.56, 0.48, 0, linen(k), 0.15); k.add(plate([[0, -0.13], [0.1, 0], [0, 0.13], [-0.1, 0]], 0.02, 0.005).move(0, H - 1.02, 0.56), teal(k)); } if (v === 4) { k.drape(0.74, 1.5, 0.1, H - 0.02, 0.52, 0, linen(k), 0.2); k.add(tube([[-0.36, H, 0.52], [0.56, H, 0.52]], [0.035], 5), brass(k)); }
  } else k.debris(6, 0.95, st(), 0.2, 0.46, 0, 0.7);
  snowHeap(k, v % 2 ? -0.35 : 0.4, 0.5, 1.15, [0.62, 0.45, 0.2, 0.36, 0.6, 0.8, 0.62][v]!, v + 3, 0, 0.62); if (!niche) snowHeap(k, v % 2 ? 0.75 : -0.8, 0.45, 0.75, 0.32, v + 9, 0, 0.6);
};
/** niedrige Brüstung für den kameranahen Rand. v: 0 geschlossen, 1 Deckplatte fehlt, 2 halb eingestürzt */
function parapet(k: Kit, v: number) {
  if (k.t.id === 'morningland') return fieldKerb(k, v);
  if (k.t.id === 'hub') { S.hub!(k, 6); for (const [y, r] of [[0.95, 0.1], [0.62, 0.075]] as const) k.add(tube([[-1.05, y, 0.05], [0, y + 0.03, 0.08], [1.05, y - 0.02, 0.05]], [r], 6, 0.1, 3), k.wood()); return; }
  const st = (d: number) => k.stone({ c: shade(k.t.stone, d), topAmt: 0.35 }); const side = v === 2 ? (k.r.chance(0.5) ? 1 : -1) : 0; ashlar(k, 2.04, 0.78, 0.66, -0.05, st(0.06), { row: 0.4, top: side ? (x) => (x * side > 0.1 ? 0.4 : 9) : undefined });
  if (side) { k.block(0.8, 0.17, 0.84, -side * 0.62, 0.72, 0.02, st(0.16), { bevel: 0.06, rough: 0.04, ry: 0.06 }); k.block(0.62, 0.3, 0.5, side * 0.45, 0.32, 0.03, st(0.05), { bevel: 0.07, rough: 0.05, ry: 0.5, rz: side * -0.12 }); k.block(0.7, 0.17, 0.6, side * 0.5, -0.03, 0.72, st(0.14), { bevel: 0.06, rough: 0.04, ry: 0.7, rx: 0.18 }); } else coping(k, 2.06, 0.72, 0.17, 0.88, st(0.16), { miss: v ? 0.9 : 0, tang: k.t.id === 'sanctum' ? 1 : 0 });
  if ((k.t.id === 'ashlands' || k.t.id === 'citadel') && !v) for (const x of [-0.6, 0.6]) k.add(spike(0.12, 0.45, 4, 0, x > 0 ? 2 : 5).move(x, 0.85, 0), k.t.id === 'citadel' ? st(0) : k.metal()); k.debris(3, 0.8, st(0), 0.12, 0.26, 0, 0.6);
  if (k.t.id === 'lightsands') snowHeap(k, side ? side * 0.5 : 0.35, 0.35, side ? 0.85 : 1.1, side ? 0.5 : 0.34, v + 11, 0, 0.65);
  if (k.t.id === 'frostcrown') { snowCap(k, side ? 0.84 : 1.96, 0.84, side ? -side * 0.62 : 0, 0.86, 0.01, { h: 0.2, over: 0.07, ry: side ? 0.06 : 0 }); if (side) snowHeap(k, side * 0.5, 0.35, 0.55, 0.42, v + 11); else icicles(k, -0.9, 0.9, 0.78, 0.45, 6, 0.3); }
}
ExtraDefs.bw_seg = { n: 10, tall: true, build(k, v) { if (v > 6) parapet(k, v - 7); else S[k.t.id]!(k, v); if (k.t.id === 'lightsands') lift(k, LIFT); } };

/** Pfeiler an Ecken und zwischen den Feldern */
ExtraDefs.bw_post = { n: 3, tall: true, build(k, v) { post(k, v); if (k.t.id === 'lightsands') lift(k, LIFT); } };
function post(k: Kit, v: number) {
  const t = k.t.id, st = (d = 0, o = {}) => k.stone({ c: shade(k.t.stone, d), ...o });
  if (t === 'morningland') return fieldPost(k, v);
  if (t === 'undercity') return cellarPost(k, v);
  if (t === 'hub') { k.add(tube([[0, -0.1, 0], [0.02, 1.5, 0], [0, 2.9, 0]], [0.27, 0.24, 0.22], 9, 0.12, v), k.wood()); k.add(lathe([[0.3, 0], [0.3, 0.12], [0.04, 0.42]], 7).move(0, 2.85, 0), k.wood({ c: shade(k.t.wood, -0.15) })); for (const y of [0.9, 2.3]) k.add(lathe([[0.26, 0], [0.3, 0.05], [0.26, 0.12]], 9).move(0, y, 0), k.metal()); if (v === 1) { k.add(tube([[0, 2.45, 0.2], [0, 2.6, 0.5], [0, 2.5, 0.68]], [0.045, 0.04, 0.035], 5), k.metal()); k.add(lathe([[0.05, 0], [0.13, 0.05], [0.12, 0.3], [0.03, 0.42]], 6).move(0, 2.06, 0.68), k.glow(k.t.warm, 0.95)); } return; }
  if (t === 'sanctum') { k.block(0.95, 0.4, 0.95, 0, -0.05, 0, st(0.05), { bevel: 0.08 }); const h = v === 2 ? 1.6 : 2.7; k.add(lathe([[0.36, 0.35], [0.4, 0.45], [0.3, 0.6], [0.27, h - 0.4], [0.3, h - 0.3]], 12, 0.12).rough(0.02, 3, v), st(0.12, { topAmt: 0.3 })); if (v < 2) { k.add(lathe([[0.3, h - 0.32], [0.42, h - 0.1], [0.5, h], [0.5, h + 0.14], [0.2, h + 0.2]], 10, 0.14), st(0.15)); k.add(lathe([[0.02, 0], [0.26, 0.1], [0.3, 0.3], [0.12, 0.55], [0.01, 0.68]], 7, 0.2).move(0, h + 0.15, 0), st(0)); } return; }
  if (t === 'ashlands') { const h = 3.1; for (let i = 0; i < 4; i++) k.block(1.25 - i * 0.16, 0.76, 1.25 - i * 0.16, 0, i * 0.74 - 0.05, 0, st(i % 2 ? -0.1 : 0.06, { topAmt: 0.35 }), { bevel: 0.1, rough: 0.04, ry: k.rnd(-0.05, 0.05) }); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.78; k.add(spike(0.13, 0.9, 4, 0.25, i).rotY(-a).move(Math.sin(a + 1.571) * 0.3, h - 0.15, Math.cos(a + 1.571) * 0.3), k.metal({ c: '#6a5c56' })); } if (v === 1) { k.add(lathe([[0.1, 0], [0.34, 0.12], [0.4, 0.3], [0.3, 0.3]], 8).move(0, h - 0.15, 0), k.metal()); k.flame(0, h + 0.1, 0, 0.42, '#ff6a20'); k.flame(0.14, h + 0.08, 0.05, 0.28, '#ff9a3a'); } return; }
  if (t === 'citadel') { k.block(0.95, 0.5, 0.95, 0, -0.05, 0, st(0.06), { bevel: 0.1 }); const h = v === 2 ? 2.2 : 3; k.add(box(0.66, h, 0.66, 0.12, 2).taper(0, h, 1, 0.78), st(0.02, { topAmt: 0 })); if (v < 2) { k.block(0.8, 0.16, 0.8, 0, h, 0, st(0.2, { topAmt: 0 }), { bevel: 0.06 }); k.add(spike(0.36, 1.6, 4, 0, v).move(0, h + 0.1, 0), st(-0.05, { topAmt: 0, edge: 0.9 })); for (const s of [1, -1]) k.add(spike(0.12, 0.7, 4, 0.18 * s, v + 4).move(s * 0.33, h + 0.1, 0.2), st(0, { topAmt: 0 })); if (v === 1) k.add(ico(0.16, 0).scale(0.8, 1.7, 0.8).move(0, 1.9, 0.36), k.glow(k.t.glow, 0.95)); } return; }
  if (t === 'woods') { k.masonry(0.95, 2.3, 0.95, st(0, { topAmt: 0.5 }), { bh: 0.46, bw: 0.62, jitter: 0.06, top: v === 2 ? () => 1.5 : undefined }); core(k, 0.8, v === 2 ? 1.2 : 2.2, 0.8); if (v < 2) { k.block(1.15, 0.2, 1.15, 0, 2.28, 0, st(0.1, { topAmt: 0.5 }), { bevel: 0.07, rough: 0.05 }); boulder(k, 0, 2.6, 0, 0.36, v + 5, st(0)); } else k.debris(6, 0.9, st(), 0.16, 0.36); return; }
  if (t === 'lightsands') { // Pylon: 0 mit Messingspitze, 1 mit Lichtschale, 2 gebrochen
    const S = (d = 0) => cutStone(k, { c: shade('#c4a676', d) }), h = v === 2 ? 1.7 : 2.95; k.block(1.25, 0.46, 1.25, 0, -0.05, 0, S(-0.06), { bevel: 0.08, rough: 0.02 }); const body = box(1.02, h - 0.4, 1.02, 0.06, 4).taper(0, h - 0.4, 1, 0.8); k.add((v === 2 ? body.breakTop(h - 0.75, 0.3, 1.8, 3) : body).move(0, 0.4, 0), S(0.03)); snowHeap(k, -0.35, 0.5, 1.05, 0.55, v + 21, 0, 0.75);
    if (v === 2) { k.debris(5, 1, S(), 0.18, 0.42); return; } k.add(box(0.93, 0.26, 0.93, 0.01).move(0, h - 0.62, 0), tileBlue); for (const a of [0, 1.571, 3.142, 4.712]) k.add(plate([[0, -0.1], [0.1, 0], [0, 0.1], [-0.1, 0]], 0.02, 0.006).move(0, h - 0.49, 0.475).rotY(a), brass(k)); k.add(lathe([[0.6, h - 0.06], [0.68, h + 0.08], [0.72, h + 0.16], [0.62, h + 0.2]], 4).rotY(0.785), S(0.14));
    if (v) { k.add(lathe([[0.1, 0], [0.4, 0.1], [0.5, 0.28], [0.44, 0.3], [0.2, 0.16]], 10).move(0, h + 0.18, 0), brass(k)); k.flame(0, h + 0.34, 0, 0.36); k.flame(0.13, h + 0.32, 0.05, 0.24); } else k.add(lathe([[0.5, h + 0.18], [0.001, h + 0.95]], 4).rotY(0.785), brass(k)); return; }
  if (t === 'frostcrown') { // Mauerturm: 0 Zinnenkranz, 1 Steinhelm mit Schneehaube, 2 gebrochen
    const S = (d = 0, o = {}) => st(d, { topAmt: 0.9, ...o }), h = v === 2 ? 1.75 : 3; k.block(1.2, 0.5, 1.2, 0, -0.05, 0, S(0.06), { bevel: 0.1, rough: 0.02 }); for (let i = 0, y = 0.42; y < h - 0.1; i++, y += 0.65) k.block(i % 2 ? 0.96 : 0.9, 0.66, i % 2 ? 0.96 : 0.9, 0, y, 0, S(i % 2 ? 0.05 : -0.03, { topAmt: 0.5 }), { bevel: 0.05, rough: 0.02, ry: k.rnd(-0.02, 0.02) }); snowHeap(k, -0.3, 0.45, 0.8, 0.32, v + 21);
    if (v === 2) { snowCap(k, 0.95, 0.95, 0, h, 0, { h: 0.34, over: 0.04 }); k.debris(5, 1, S(), 0.18, 0.4); return; }
    k.block(1.2, 0.2, 1.2, 0, h, 0, S(0.12), { bevel: 0.06 }); icicles(k, -0.5, 0.5, h + 0.04, 0.6, 5, 0.6);
    if (v) { snowCap(k, 1.18, 1.18, 0, h + 0.18, 0, { h: 0.14, over: 0.05 }); k.add(spike(0.5, 1.35, 4, 0, 3).move(0, h + 0.36, 0), S(0.02, { topAmt: 1 })); k.add(lathe([[0.36, 0], [0.3, 0.24], [0.13, 0.55], [0, 0.66]], 7).rough(0.03, 3, 5).move(-0.02, h + 0.9, 0.01), { ...S(), c: k.t.moss, lo: '#7f91b8', smooth: true, edge: 0.1, noAo: true }); }
    else { for (const [x, z] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]] as const) { const q = k.rnd(0.42, 0.54); k.block(0.34, q, 0.34, x, h + 0.18, z, S(0.05), { bevel: 0.04 }); snowCap(k, 0.42, 0.42, x, h + 0.16 + q, z, { h: 0.16, over: 0.04 }); } snowCap(k, 0.8, 0.8, 0, h + 0.18, 0, { h: 0.24 }); } return; }
  k.block(1.05, 0.5, 1.05, 0, -0.05, 0, st(0.08), { bevel: 0.09 }); const h = v === 2 ? 1.7 : 2.7; k.add(box(0.8, h, 0.8, 0.07, 3).rough(0.02, 2, v), st(0, { topAmt: 0.2 })); if (v < 2) { k.block(1.02, 0.18, 1.02, 0, h, 0, st(0.15), { bevel: 0.06 }); k.block(0.7, 0.3, 0.7, 0, h + 0.18, 0, st(0), { bevel: 0.05 }); k.add(spike(0.42, 1.05, 4, 0, 3).move(0, h + 0.42, 0), st(0.05, { topAmt: 0.1 })); } else k.debris(7, 1, st(), 0.18, 0.4);
}

/** Dunkle Bauten hinter der Mauer */
ExtraDefs.bw_back = { n: 4, tall: true, build(k, v) { back(k, v); if (k.t.id === 'lightsands') lift(k, LIFT); } };
function back(k: Kit, v: number) {
  const t = k.t.id, st = (d = 0, o = {}) => k.stone({ c: shade(k.t.stone, d - 0.12), topAmt: 0.3, ...o });
  if (t === 'undercity') return cellarBack(k, v);
  if (t === 'citadel') { for (let i = 0; i < 3; i++) { const x = (i - 1) * 1.5, h = [3.2, 5.4, 2.6][(i + v) % 3]!, z = k.rnd(-0.6, 0.6); k.add(box(1.25, h, 1.25, 0.16, 2).taper(0, h, 1.1, 0.78).move(x, -0.3, z), st(0)); k.block(1.25, 0.18, 1.25, x, h - 0.3, z, st(0.2, { topAmt: 0 }), { bevel: 0.06 }); k.add(spike(0.6, 2, 4, 0, i + v).move(x, h - 0.2, z), st(-0.05)); k.add(plate([[-0.14, 0], [0.14, 0], [0.14, 0.7], [0, 1], [-0.14, 0.7]], 0.05).move(x, h * 0.45, z + 0.56), k.glow(k.t.glow, 0.7, { c: '#8a3cd8' })); } return; }
  if (t === 'sanctum') { if (v % 2) { const h = 2.6; for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; k.add(lathe([[0.26, -0.4], [0.2, 0.1], [0.18, h]], 7).move(Math.sin(a) * 1.5, 0, Math.cos(a) * 1.5), st(0.1)); } k.add(lathe([[1.85, h], [1.9, h + 0.25], [1.5, h + 0.3], [1.35, h + 0.8], [0.9, h + 1.35], [0.3, h + 1.62], [0.2, h + 1.66]], 14, 0.05, false).breakTop(h + (v === 3 ? 0.75 : 1.5), v === 3 ? 0.8 : 0.35, 1.1, v).rough(0.05, 2, v), st(0.02, { topAmt: 0.45 })); for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283, q = (r: number, y: number): V3 => [Math.sin(a) * r, h + y, Math.cos(a) * r], n = v === 3 ? 3 : 5; k.add(tube([q(1.6, 0.28), q(1.42, 0.82), q(1.18, 1.14), q(0.95, 1.38), q(0.4, 1.66)].slice(0, n), [0.1, 0.1, 0.085, 0.07, 0.06], 4), st(0.22, { topAmt: 0.1 })); } } else { for (const x of [-1.3, 0, 1.3]) k.add(lathe([[0.36, -0.4], [0.28, 0.2], [0.25, k.rnd(2, 3.6)]], 9, 0.1).move(x, 0, 0.6), st(0.1)); k.block(3.6, 1.7, 1.2, 0, -0.3, -0.6, st(0), { bevel: 0.08, segs: 4, rough: 0.05 }); k.block(2.1, 0.34, 0.8, -0.62, 2.5, 0.6, st(0.1), { bevel: 0.06, rz: 0.08 }); } k.debris(6, 1.8, st(), 0.25, 0.55); return; }
  if (t === 'ashlands' && v < 2) { k.masonry(3.2, 2.2, 2.2, st(0), { bh: 0.7, bw: 1.15, top: cut(2.4, v + 3) }); core(k, 3, 1.5, 2); for (let i = 0; i < 2 - v; i++) { const x = i ? 0.95 : -0.8, h = 4.6 - i * 1.3 - v * 0.7; k.add(lathe([[0.62, 1], [0.46, h * 0.6], [0.4, h], [0.52, h + 0.1], [0.5, h + 0.3], [0.34, h + 0.28]], 9).rough(0.04, 2, i + v).move(x, 0, 0), st(-0.05)); if (!i && !v) k.add(lathe([[0.34, 0], [0.02, 0.06]], 8).move(x, h + 0.2, 0), k.glow('#c23a0c', 0.55)); } return; }
  if (t === 'lightsands') { // Kuppelgrab, Windturm, Pylontor, eingestürzte Kuppel – alle tief im Sand
    const S = (d = 0) => cutStone(k, { c: shade('#c4a676', d - 0.02) }), dark: Paint = { c: '#3c3144', lo: '#3c3144', vary: 0, edge: 0, noAo: true };
    if (v === 0 || v === 3) { const w = 3, h = 1.9; k.block(w, h + 0.5, w, 0, -0.5, 0, S(), { bevel: 0.07, segs: 3, rough: 0.03 }); k.block(w + 0.2, 0.2, w + 0.2, 0, h - 0.02, 0, S(0.12), { bevel: 0.05, segs: 2 }); k.add(plate([[-0.42, 0], [0.42, 0], [0.42, 0.9], [0, 1.4], [-0.42, 0.9]], 0.06, 0).move(0, 0.1, w / 2 + 0.01), dark); archFrame(k, 0.46, 0.1, 0.95, w / 2 + 0.05, true, 0.12); k.add(lathe([[1.3, h + 0.15], [1.26, h + 0.55]], 8, 0, false), tileBlue); const dome = lathe([[1.24, h + 0.52], [1.36, h + 0.8], [1.24, h + 1.3], [0.8, h + 1.85], [0.3, h + 2.15], [0.001, h + 2.25]], 14, 0.02); k.add(v === 3 ? dome.breakTop(h + 1.15, 0.5, 1.2, 4) : dome, v ? S(0.06) : patina(k, { c: '#8fa595', lo: '#5a7a74', vary: 0.14, vivid: false })); if (!v) { k.add(lathe([[0.12, h + 2.2], [0.16, h + 2.4], [0.04, h + 2.6], [0.001, h + 2.95]], 7), brass(k)); } else k.debris(5, 1.9, S(), 0.25, 0.5); }
    else if (v === 1) { const h = 4.7; k.add(box(1.9, h, 1.9, 0.08, 4).taper(0, h, 1, 0.78).move(0, -0.4, 0), S()); for (const a of [0, 1.571]) for (const x of [-0.42, 0, 0.42]) k.add(box(0.2, 1.05, 0.06, 0).move(x, h - 1.9, 0.79).rotY(a), dark); k.block(1.75, 0.18, 1.75, 0, h - 0.5, 0, S(0.14), { bevel: 0.05 }); k.block(1.55, 0.26, 1.55, 0, h - 2.35, 0, tileBlue, { bevel: 0.02 }); for (const [x, z] of [[-0.6, 0.6], [0.6, 0.6], [0.6, -0.6], [-0.6, -0.6]] as const) k.add(lathe([[0.24, 0], [0.001, 0.62]], 4).rotY(0.785).move(x, h - 0.34, z), S(0.08)); for (let i = 0; i < 3; i++) k.add(tube([[-1.1, h - 2.7 - i * 0.7, 0.4 - i * 0.4], [1.1, h - 2.7 - i * 0.7, 0.4 - i * 0.4]], [0.05], 4), k.wood()); k.drape(0.7, 1.4, 0.95, h - 0.7, 0.2, 1.571, teal(k), 0.3); }
    else { for (const s of [-1, 1]) { k.add(box(1.7, 3.1, 1.3, 0.08, 3).taper(0, 3.1, 1, 0.82).move(0, -0.4, 0).rotZ(s * -0.03).move(s * 1.55, 0, 0), S()); k.add(lathe([[0.95, 0], [1.06, 0.16], [1.12, 0.3], [0.9, 0.34]], 4).rotY(0.785).scale(1, 1, 0.8).move(s * 1.52, 2.68, 0), S(0.12)); k.add(box(1.5, 0.24, 1.14, 0.01).move(s * 1.54, 2.3, 0), tileBlue); } k.block(1.7, 0.5, 0.9, 0, 1.85, 0, S(0.05), { bevel: 0.06, rough: 0.03, rz: 0.05 }); k.add(sunEye(new Part(), 0, 2.02, 0.26, 0.49, 0.05), brass(k)); }
    snowHeap(k, -0.9, 1.35, 1.9, 0.85, v + 31, 0, 0.6); snowHeap(k, 1.4, 0.7, 1.5, 1.05, v + 35); return; }
  if (t === 'frostcrown') { // Bergfried mit Kegeldach, Wehrturm mit Zinnen, verschneite Halle, gebrochener Turm
    const S = (d = 0, o: Partial<Paint> = {}) => st(d + 0.06, { topAmt: 0.9, ...o }), dark = { c: '#2b3350', lo: '#1c2140', vary: 0, edge: 0, noAo: true } as Paint;
    if (v === 0) { const h = 4.6; k.add(lathe([[1.35, -0.5], [1.2, 0.4], [1.12, h - 0.7], [1.34, h - 0.4], [1.34, h]], 12).rough(0.03, 2, 3), S()); k.add(lathe([[1.62, h - 0.12], [1.5, h + 0.12], [0.86, h + 1.25], [0.34, h + 2.3], [0, h + 3]], 12).rough(0.06, 1.6, 4), { ...S(), c: k.t.moss, lo: '#7f91b8', smooth: true, edge: 0.1, y0: h - 0.4, y1: h + 1.2 }); for (const a of [-0.1, 0.9]) k.add(box(0.2, 0.75, 0.06, 0).move(0, h * 0.55, 1.15).rotY(a), dark); icicles(k, -1, 1, h - 0.06, 1.2, 9, 0.7, 0.7); }
    else if (v === 1 || v === 3) { const h = v === 1 ? 4.2 : 2.7; for (let i = 0, y = -0.4; y < h - 0.2; i++, y += 0.92) k.block(i % 2 ? 2.5 : 2.4, 0.93, i % 2 ? 2.5 : 2.4, 0, y, 0, S(i % 2 ? 0.05 : -0.04, { topAmt: 0.5 }), { bevel: 0.07, segs: 3, rough: 0.03 }); k.add(box(0.2, 0.8, 0.06, 0).move(0.3, h * 0.5, 1.25), dark);
      if (v === 1) { k.block(2.8, 0.26, 2.8, 0, h, 0, S(0.1), { bevel: 0.07, segs: 2 }); for (const [x, z] of [[-1.1, 1.1], [0, 1.1], [1.1, 1.1], [1.1, 0], [-1.1, 0], [-1.1, -1.1], [1.1, -1.1]] as const) { k.block(0.6, 0.66, 0.6, x, h + 0.24, z, S(0.04), { bevel: 0.05 }); snowCap(k, 0.7, 0.7, x, h + 0.88, z, { h: 0.22 }); } snowCap(k, 1.8, 1.8, 0, h + 0.24, 0, { h: 0.3 }); icicles(k, -1.2, 1.2, h + 0.06, 1.42, 10, 0.7); }
      else { k.block(1.1, 1.2, 1.1, -0.65, h - 0.15, -0.6, S(), { bevel: 0.08, rough: 0.05 }); snowCap(k, 1.1, 1.1, -0.65, h + 1.02, -0.6, { h: 0.26 }); snowCap(k, 2.3, 2.3, 0.05, h - 0.02, 0.05, { h: 0.36, over: 0.05 }); k.debris(5, 1.8, S(), 0.25, 0.5); } }
    else { const w = 4, d = 2.8, h = 2.1, rise = 1.9, a = Math.atan2(rise, d / 2 + 0.25), len = Math.hypot(d / 2 + 0.25, rise); k.block(w, h + 0.4, d, 0, -0.4, 0, S(), { bevel: 0.06, segs: 3, rough: 0.03 }); for (const s of [1, -1]) { k.add(plate([[-d / 2, 0], [d / 2, 0], [0, rise * 0.96]], 0.22, 0.03).rotY(1.571).move(s * (w / 2 - 0.12), h, 0), S()); k.add(box(w + 0.3, 0.12, len, 0).move(0, 0, len / 2).rotX(a).move(0, h + rise - 0.12, 0).rotY(s > 0 ? 0 : Math.PI), k.wood({ c: '#5a5562' })); }
      for (const s of [1, -1]) for (const x of [-1.05, 1.05]) { const g = k.g.pos.length; snowCap(k, 2.12, len * 0.98, 0, 0, 0, { h: 0.26, over: 0.12 }); const sn = Math.sin(a), cs = Math.cos(a), P = k.g.pos, N = k.g.nor; for (let i = g; i < P.length; i += 3) { const X = P[i]!, y = P[i + 1]! + 0.06, z = P[i + 2]! + len / 2; P[i] = (X + x) * s; P[i + 1] = y * cs - z * sn + h + rise - 0.08; P[i + 2] = (y * sn + z * cs) * s; const nx = N[i]!, ny = N[i + 1]!, nz = N[i + 2]!; N[i] = nx * s; N[i + 1] = ny * cs - nz * sn; N[i + 2] = (ny * sn + nz * cs) * s; } }
      snowCap(k, w + 0.2, 0.5, 0, h + rise - 0.02, 0, { h: 0.16 }); icicles(k, -1.9, 1.9, h - 0.05, d / 2 + 0.3, 12, 0.6); }
    return; }
  if (t === 'morningland' && v === 3) return dovecote(k);
  // Giebelhaus mit eingesunkenem Ziegeldach
  const w = 3.4 + (v % 2) * 0.8, d = 2.8, home = t === 'morningland', h = t === 'hub' ? 1.8 : 2.1, rise = t === 'valtheris' || home ? 1.9 : 1.4, wall = t === 'hub' ? k.wood({ c: shade(k.t.wood, -0.1) }) : home ? plastered(k) : st(0); k.block(w, h + 0.4, d, 0, -0.4, 0, wall, { bevel: 0.06, segs: 3, rough: 0.03 });
  for (const s of [1, -1]) k.add(plate([[-d / 2, 0], [d / 2, 0], [0, rise * 0.95]], 0.2, 0.03).rotY(1.571).move(s * (w / 2 - 0.12), h, 0), wall); tiledRoof(k, w + 0.3, d + 0.6, rise, h - 0.05, home ? 0 : v === 3 ? 0.42 : 0.28, 0, 0, home ? '#9a8078' : undefined); if (home) { framing(k, w, h, d); if (v === 2) hayloft(k, h + 0.35, d / 2 + 0.05); finish(k, 1.4); }
  if (v < 2) k.block(0.6, 1.9, 0.6, w * 0.28, h + 0.1, -0.5, st(0.08), { bevel: 0.05, rough: 0.03 }); if (v > 1 && !home) k.debris(6, 2, st(), 0.2, 0.5);
}
