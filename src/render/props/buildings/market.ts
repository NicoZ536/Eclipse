import { SURF, type Paint } from '../../geo/Geo';
import { box, ico, lathe, Part, plate, tube, type V3 } from '../../geo/Part';
import type { Kit } from '../kit';
import { yard } from './walls';
import { barrel, beam, crate, DYE, emblem, group, heap, ivy, lantern, palette, pole, post, sack, slab, tinted, weeds, threshold, type Pal } from './parts';
import { awning, sheet, type Surf } from './surface';

/** Speichenrad, Achse entlang z */
function wheel(k: Kit, x: number, y: number, z: number, r: number, pal: Pal, v: number, o: { flat?: boolean; ry?: number } = {}) {
  const ring: V3[] = Array.from({ length: 13 }, (_, i) => [Math.cos(i * 0.5236) * r, Math.sin(i * 0.5236) * r, 0]), p = new Part(); for (let i = 0; i < 4; i++) p.add(box(0.075, r * 1.95, 0.07, 0).move(0, -r * 0.975, 0).rotZ(i * 0.7854)); const put = (q: Part, c: Paint) => k.add((o.flat ? q.rotX(-1.35) : q).rotY(o.ry ?? 0).move(x, y, z), c);
  put(p, pal.wood); put(tube(ring, [0.085], 4), pal.woodD); if (v > 1) put(tube(ring.map(([a, b]) => [a * 1.11, b * 1.11, 0] as V3), [0.045], 4), v > 2 ? pal.gold : pal.iron); put(lathe([[0.13, -0.12], [0.16, 0], [0.09, 0.16], [0, 0.17]], 7).rotX(Math.PI / 2), v > 2 ? pal.gold : pal.iron);
}
/** Planwagen, Längsachse x, Front (Verkaufsklappe) +z */
function wagon(k: Kit, pal: Pal, v: number, A: Paint, B: Paint) {
  const L = 2.7, D = 1.5, y = 0.82, r = 0.58; slab(k, L, 0.14, D, 0, y, 0, pal.woodD); for (const s of [-1, 1]) { beam(k, [-L / 2 - 0.1, y - 0.06, s * 0.5], [L / 2 + (s > 0 ? 0.1 : 0.1), y - 0.06, s * 0.5], 0.14, 0.18, pal.wood); }
  // Bordwände aus Brettern mit Rungen
  for (let q = 0; q < 2; q++) { const h = y + 0.16 + q * 0.27; if (v || q === 0) slab(k, L, 0.25, 0.08, 0, h, D / 2, pal.plank, { rz: v ? 0 : 0.04 }); slab(k, L, 0.25, 0.08, 0, h, -D / 2, pal.plank); for (const s of [-1, 1]) slab(k, 0.08, 0.25, D, (s * L) / 2, h, 0, pal.plank); } for (const x of [-1, 0, 1]) for (const s of [-1, 1]) beam(k, [x * L * 0.47, y - 0.1, s * (D / 2 + 0.06)], [x * L * 0.47, y + 0.78, s * (D / 2 + 0.12)], 0.1, 0.08, pal.woodD);
  if (v > 1) for (const s of [-1, 1]) slab(k, L + 0.16, 0.09, 0.14, 0, y + 0.72, s * (D / 2 + 0.05), v > 2 ? pal.gold : pal.wood);
  wheel(k, -0.95, r, D / 2 + 0.26, r, pal, v); wheel(k, -0.95, r, -D / 2 - 0.26, r, pal, v); if (v) { wheel(k, 0.95, r, D / 2 + 0.26, r, pal, v); wheel(k, 0.95, r, -D / 2 - 0.26, r, pal, v); } for (const x of [-0.95, 0.95]) beam(k, [x, r, -D / 2 - 0.2], [x, r, D / 2 + 0.2], 0.12, 0.12, pal.woodD);
  // Plane über Spriegeln, über den Bord hinaus gewölbt
  const base = y + 0.62, Hh = [1.35, 1.4, 1.55, 1.75][v]!, W = D / 2 + 0.16, over = 0.22, arc: Surf = (u, t, o) => { const a = (t - 0.5) * Math.PI, bul = 1 + 0.05 * Math.cos(u * 2.3) + (v > 2 ? 0.05 : 0), q = Math.abs(Math.sin(a)) ** 0.85 * Math.sign(Math.sin(a)); return [u, base + Math.cos(a) ** 0.8 * (Hh + (v > 2 ? 0.16 * Math.cos(u * 1.2) : 0)) * bul + o, -q * (W * bul + o)]; };
  const x0 = -L / 2 - over, x1 = L / 2 + over, n = v > 1 ? 7 : 5, w = (x1 - x0) / n; for (let i = 0; i < n; i++) if (v || i === 0) sheet(k, arc, i % 2 ? B : A, [x0 + i * w, x0 + (i + 1) * w], v ? [0, 1] : [0.42, 1], 1, 9);
  for (let i = 0; i < (v ? 2 : 5); i++) { const x = v ? (i ? x1 : x0) : x0 + 0.1 + i * 0.72, path: V3[] = []; for (let j = 0; j <= 9; j++) path.push(arc(x, 0.002 + j * 0.1107, v ? 0.02 : -0.02)); k.add(tube(path, [0.06], 4), pal.wood); }
  // Verkaufsöffnung in der Plane: hochgestellte Klappe mit Ware darunter
  if (v) { awning(k, [-0.85, base + Hh * 0.78, W * 0.78], [0.85, base + Hh * 0.78, W * 0.78], [-0.95, base + Hh * 0.62, W + 0.85], [0.95, base + Hh * 0.62, W + 0.85], v > 1 ? 6 : 4, B, A, { sag: 0.06, hang: 0.24 }); for (const s of [-1, 1]) pole(k, [s * 0.88, base + 0.12, W + 0.02], [s * 0.93, base + Hh * 0.62, W + 0.8], 0.035, pal.wood); slab(k, 1.7, 0.08, 0.5, 0, base + 0.08, W + 0.14, pal.plank); slab(k, 1.6, Hh * 0.55, 0.04, 0, base + 0.12, W * 0.93, { c: '#6a5a4c', lo: '#3a3028' });
    heap(k, -0.5, base + 0.16, W + 0.16, 0.2, '#8f7a4e', pal); heap(k, 0.0, base + 0.16, W + 0.16, 0.2, '#b08c4c', pal); if (v > 1) heap(k, 0.5, base + 0.16, W + 0.16, 0.2, '#717a54', pal); }
  if (v > 2) { for (const x of [x0, 0, x1]) k.add(lathe([[0.05, 0], [0.13, 0.12], [0.04, 0.24], [0, 0.5]], 6).move(x, arc(x, 0.5, 0)[1], 0), pal.gold); }
  for (const s of [-1, 1]) beam(k, [L / 2, y - 0.02, s * 0.32], [L / 2 + 0.95, v ? 0.12 : 0.5, s * 0.2], 0.1, 0.1, pal.wood);
}
/** Marktstand: Theke, Stoffdach, Ware */
function stall(k: Kit, pal: Pal, v: number, A: Paint, B: Paint, w: number, goods: string[]) {
  const d = 0.95; for (const s of [-1, 1]) { post(k, (s * w) / 2, -d, 0, 2.7, 0.13, pal.wood, 0); post(k, (s * w) / 2, d * 0.75, 0, v ? 2.15 : 1.2, 0.13, pal.wood, v ? 0 : s * 0.12); } beam(k, [-w / 2 - 0.1, 2.68, -d], [w / 2 + 0.1, v ? 2.68 : 2.1, -d], 0.12, 0.12, pal.wood); if (v) beam(k, [-w / 2 - 0.1, 2.14, d * 0.75], [w / 2 + 0.1, 2.14, d * 0.75], 0.12, 0.12, pal.wood);
  if (v) awning(k, [-w / 2 - 0.2, 2.82, -d - 0.12], [w / 2 + 0.2, 2.82, -d - 0.12], [-w / 2 - 0.24, 2.18, d + 0.12], [w / 2 + 0.24, 2.18, d + 0.12], v > 1 ? 8 : 5, A, B, { sag: 0.1, hang: 0.36, torn: v === 1 ? 0.2 : 0 }); else awning(k, [-w / 2, 2.6, -d], [w / 2, 2.05, -d], [-w / 2 - 0.1, 1.0, d], [w / 2, 0.5, d + 0.2], 5, A, B, { sag: 0.35, hang: 0.3, torn: 0.75 });
  const y = 0.86; slab(k, w, 0.1, 0.8, 0, y, d * 0.55, pal.plank, { rx: 0.12, rz: v ? 0 : 0.2 }); if (!v) return; for (let i = 0; i < 5; i++) slab(k, w / 5 - 0.03, y - 0.06, 0.06, (i - 2) * (w / 5), 0.04, d * 0.55 + 0.36, i % 2 ? pal.plank : pal.wood);
  goods.forEach((c, i) => { const x = (i - (goods.length - 1) / 2) * (w / goods.length); if (c === 'jar') for (const q of [-0.13, 0.13]) k.add(lathe([[0.07, 0], [0.13, 0.14], [0.12, 0.26], [0.06, 0.34], [0.08, 0.4]], 7).move(x + q, y + 0.08, d * 0.5 + q * 0.6), tinted(q < 0 ? '#54647a' : '#84694e', '#2a2a34', SURF.plain)); else if (c === 'roll') for (let q = 0; q < 3; q++) k.add(tube([[x - 0.2, y + 0.18 + (q === 2 ? 0.15 : 0), d * 0.5 + (q === 2 ? 0 : (q - 0.5) * 0.2)], [x + 0.2, y + 0.18 + (q === 2 ? 0.15 : 0), d * 0.5 + (q === 2 ? 0 : (q - 0.5) * 0.2)]], [0.095, 0.095], 7), tinted([DYE.plum, DYE.slate, '#a08a5c'][q]!, '#2a2430', SURF.cloth)); else heap(k, x, y + 0.06, d * 0.52, 0.21, c, pal); });
  for (let i = 0; i < 4; i++) k.add(lathe([[0.02, 0], [0.09, 0.08], [0.1, 0.2], [0.02, 0.34]], 5).move((i - 1.5) * w * 0.24, 1.75, d * 0.75), tinted(i % 2 ? '#8a6a4a' : '#b0935a', '#4a3a2a', SURF.plain));
}
/** Rundzelt aus zwei nah verwandten Tuchbahnen, Wimpel */
function tent(k: Kit, pal: Pal, A: Paint, B: Paint) {
  const R = 1.5, H = 2.1, n = 12, ps = [new Part(), new Part()], wall = [new Part(), new Part()]; const P = (a: number, r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r];
  for (let i = 0; i < n; i++) { const a0 = (i / n) * 6.2832, a1 = ((i + 1) / n) * 6.2832, m = (a0 + a1) / 2, p = ps[i % 2]!, rows: [number, number][] = [[R + 0.24, H - 0.12], [R * 0.66, H + 0.62], [R * 0.34, H + 1.35], [0.1, H + 2.25]]; const b = p.v.length / 3; for (const [r, y] of rows) { p.vert(...P(a0, r, y)); p.vert(...P(m, r * 1.02, y - 0.03)); p.vert(...P(a1, r, y)); } for (let j = 0; j < 3; j++) { const q = b + j * 3; p.quad(q, q + 1, q + 4, q + 3); p.quad(q + 1, q + 2, q + 5, q + 4); }
    const e = p.v.length / 3; p.vert(...P(a0, R + 0.25, H - 0.12)); p.vert(...P(a1, R + 0.25, H - 0.12)); p.vert(...P(a1, R + 0.29, H - 0.36)); p.vert(...P(m, R + 0.32, H - 0.55)); p.vert(...P(a0, R + 0.29, H - 0.36)); p.tri(e, e + 4, e + 3).tri(e, e + 3, e + 2).tri(e, e + 2, e + 1);
    if (Math.cos(m) < 0.45) { const w = wall[i % 2]!, c = w.v.length / 3; w.vert(...P(a0, R + 0.12, 0)); w.vert(...P(m, R - 0.02, 0)); w.vert(...P(a1, R + 0.12, 0)); w.vert(...P(a0, R, H - 0.1)); w.vert(...P(m, R - 0.05, H - 0.1)); w.vert(...P(a1, R, H - 0.1)); w.quad(c, c + 1, c + 4, c + 3).quad(c + 1, c + 2, c + 5, c + 4); } }
  k.add(ps[0]!, A); k.add(ps[1]!, B); k.add(wall[0]!, B); k.add(wall[1]!, A); for (const a of [1.12, -1.12, 0.2, -0.2]) if (Math.abs(a) > 1) pole(k, P(a, R - 0.02, 0), P(a, R - 0.02, H), 0.07, pal.gold);
  pole(k, [0, H + 2.1, 0], [0, H + 3.1, 0], 0.05, pal.woodD); k.add(ico(0.13, 0).move(0, H + 2.35, 0), pal.gold); k.add(plate([[0, 0], [0.85, 0.2], [0, 0.42]], 0.03, 0.005).move(0.04, H + 2.66, 0), B);
  slab(k, 1.9, 0.1, 0.62, 0, 0.86, R * 0.62, pal.plank); slab(k, 1.8, 0.82, 0.1, 0, 0.04, R * 0.62 + 0.22, pal.wood); k.add(emblem('coin').scale(0.62, 0.62, 0.6).move(0, 0.46, R * 0.62 + 0.3), pal.gold);
  for (const [x, c] of [[-0.62, '#8fa8d8'], [-0.2, '#d8a050'], [0.22, '#c8bc98'], [0.62, '#8fa8d8']] as const) { k.add(lathe([[0.05, 0], [0.15, 0.1], [0.14, 0.2], [0.05, 0.28], [0.06, 0.38]], 7).move(x, 0.96, R * 0.62), { c, lo: c, vivid: true, glow: 0.25, gloss: 0.6 }); }
}
/** Teppich mit Bordüre und Rauten */
function rug(k: Kit, x: number, z: number, ry: number, w: number, d: number, c: string, pal: Pal, rich: boolean) {
  group(k, { x, y: 0.12, z, ry }, (q) => { const S: Surf = (u, t, o) => [u, 0.02 + Math.sin(u * 3 + t * 2) * 0.012 + o, -t]; sheet(q, S, tinted(c, '#262338', SURF.cloth), [-w / 2, w / 2], [-d / 2, d / 2], 6, 3); const g = rich ? pal.gold : { ...pal.canvas, c: '#d8c090' }, y = 0.03; for (const s of [-1, 1]) { slab(q, w * 0.92, 0.025, 0.07, 0, y, s * d * 0.4, g); slab(q, 0.07, 0.025, d * 0.8, s * w * 0.45, y, 0, g); for (let i = 0; i < 7; i++) slab(q, 0.12, 0.02, 0.05, s * (w / 2 + 0.05), 0.01, (i / 6 - 0.5) * d * 0.9, pal.rope); } for (const s of [-1, 0, 1]) q.add(plate([[-0.22, 0], [0, -0.3], [0.22, 0], [0, 0.3]], 0.03, 0.005).rotX(-Math.PI / 2).move(s * w * 0.27, y + 0.015, 0), s ? { ...tinted('#8d846e', '#4a4438', SURF.cloth) } : g); });
}

export function buildMarket(k: Kit, v: number) {
  const pal = palette(k, v), cream = tinted(['#9a917e', '#a89c84', DYE.linen, '#c6ba9e'][v]!, '#7a705a', SURF.cloth), umber = tinted(['#7a7064', '#857662', DYE.umber, '#85735a'][v]!, '#4a4034', SURF.cloth), slate = tinted(['#66686e', '#646a74', DYE.slate, '#4b546a'][v]!, '#2c3142', SURF.cloth), slateB = { ...slate, c: '#5e677a' };
  yard(k, pal, v, 2.95, 2.4, [0.6, 0.35, 0.1, 0][v]!); threshold(k, 0.35, 3.45, -0.08, 'scales', pal, v);
  group(k, { x: -1.35, z: -1.0, ry: 0.16, rz: v ? 0 : -0.2, y: v ? 0 : -0.12, s: v > 2 ? 1.06 : 1 }, (q) => wagon(q, pal, v, cream, umber));
  if (v < 3) group(k, { x: 1.75, z: v ? -0.55 : -0.3, ry: -0.22 }, (q) => stall(q, pal, v, v > 1 ? slate : { ...cream }, v > 1 ? slateB : v ? slate : { ...cream, c: '#8d8474' }, v > 1 ? 2.2 : 1.8, v > 1 ? ['#a58a52', 'jar', '#7a805a', 'roll'] : ['#98805a', 'jar', '#7a805a']));
  else group(k, { x: 1.55, z: -0.85, ry: -0.12 }, (q) => tent(q, pal, slateB, slate));
  if (v) rug(k, 0.2, 1.35, 0.1, v > 1 ? 2.6 : 1.9, v > 1 ? 1.35 : 1.05, v > 1 ? DYE.plum : '#6e6474', pal, v > 2);
  // Waren am Boden
  if (v) { crate(k, -2.45, 1.05, 0.62, 0.2, pal); heap(k, -2.45, 0.64, 1.05, 0.26, '#a5854e', pal); sack(k, -1.75, 1.5, 0.27); sack(k, -2.2, 1.75, 0.22, '#a89470'); barrel(k, 2.6, 1.05, pal, { fill: { c: '#5c5064', lo: '#2e2838', vivid: true }, open: true }); }
  if (v > 1) { crate(k, 2.45, 1.8, 0.55, -0.3, pal); barrel(k, -2.75, 0.35, pal, { r: 0.28, h: 0.7 }); k.add(lathe([[0.14, 0], [0.28, 0.24], [0.24, 0.5], [0.1, 0.62], [0.15, 0.74]], 9).move(1.85, 0.1, 1.95), tinted(v > 2 ? DYE.slate : '#8a6e54', '#3a2a24', SURF.plain)); }
  const rope = (a: V3, b: V3, n: number, lit: boolean) => { const path: V3[] = []; for (let i = 0; i <= 8; i++) { const t = i / 8; path.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 0.4, a[2] + (b[2] - a[2]) * t]); } k.add(tube(path, [0.02], 3), pal.rope); for (let i = 0; i < n; i++) { const p = path[Math.round(((i + 1) / (n + 1)) * 8)]!; lantern(k, p[0], p[1], p[2], pal, lit, 1.05); } };
  if (v === 1) { post(k, -0.1, 0.95, 0, 2.5, 0.12, pal.wood); beam(k, [-0.1, 2.42, 0.95], [-0.1, 2.42, 1.5], 0.08, 0.08, pal.wood); lantern(k, -0.1, 2.38, 1.42, pal); weeds(k, 6, 2.5, 3.1, 0.4); }
  if (v === 2) { post(k, -2.75, 2.05, 0, 3.0, 0.13, pal.wood); post(k, 0.35, 2.2, 0, 3.0, 0.13, pal.wood); rope([-2.75, 2.95, 2.05], [0.35, 2.95, 2.2], 3, true); }
  if (v > 2) { for (const [x, z] of [[-2.8, 2.05], [0.1, 2.25], [2.85, 1.6]] as const) { pole(k, [x, 0, z], [x, 3.25, z], 0.075, pal.woodD); k.add(lathe([[0.17, 0], [0.13, 0.22], [0.08, 0.26]], 6).move(x, 0, z), pal.gold); k.add(ico(0.12, 0).move(x, 3.32, z), pal.gold); } rope([-2.8, 3.2, 2.05], [0.1, 3.2, 2.25], 3, true); rope([0.1, 3.2, 2.25], [2.85, 3.2, 1.6], 3, true); slab(k, 0.72, 0.44, 0.5, -0.75, 0.12, 1.05, pal.woodD, { ry: 0.3 }); k.add(tube([[-1.08, 0.56, 1.15], [-0.42, 0.56, 0.95]], [0.25, 0.25], 8).map((a, b, c) => [a, b < 0.56 ? 0.56 : b, c]), pal.wood); const c = new Part(); for (let i = 0; i < 14; i++) c.add(lathe([[0.07, 0], [0.07, 0.03]], 6).move(-0.55 + k.rnd(-0.4, 0.5), 0.14 + k.rnd(0, 0.04), 1.5 + k.rnd(-0.2, 0.25))); k.add(c, pal.gold); }
  if (!v) { wheel(k, 0.35, 0.12, 1.3, 0.56, pal, 0, { flat: true, ry: 0.4 }); barrel(k, 2.5, 1.5, pal); crate(k, -2.3, 1.45, 0.6, 0.5, pal); for (let i = 0; i < 7; i++) slab(k, k.rnd(0.6, 1.1), 0.06, 0.18, k.rnd(-2.2, 2.4), 0.03 + i * 0.006, k.rnd(0.7, 2.2), pal.plank, { ry: k.rnd(0, 3) }); ivy(k, -0.9, 1.65, -0.1, 1.1); ivy(k, -2.2, 1.5, 0.1, 1.1); k.clump(-2.6, 0.5, -0.4, 0.6, 0.5, 16, 0.32, k.leaf({ c: '#7d9060', lo: '#37452c' })); k.clump(1.2, 0.35, -1.4, 0.55, 0.4, 14, 0.32, k.leaf({ c: '#7d9060', lo: '#37452c' })); weeds(k, 16, 1.4, 3.1); }
}
