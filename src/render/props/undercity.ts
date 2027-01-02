/** Unterstadt: Kellertür, Stollenstützen, Pritschen, Kerzen- und Kreidewände, ausgehobene Erde. Alles behelfsmäßig aus dem, was sechzig Leute im Keller fanden. */
import { SURF, type Paint } from '../geo/Geo';
import { box, lathe, Part, plate, rock, tube, type V3 } from '../geo/Part';
import { iron, sack, taper } from './campGear';
import { def, PropDefs, type Kit, type PropDef } from './kit';
import { beam, heap, mix, relight, rope, timber, voussoirs, wall } from './stonework';

const TAU = Math.PI * 2;
/** Requisiten der Keller stehen im Halbdunkel: Seitenflächen etwas heller legen, damit die Schraffur zeichnet */
const cellar = (kind: Parameters<typeof def>[0], n: number, build: (k: Kit, v: number) => void, tall = false) => def(kind, n, (k, v) => { build(k, v); relight(k, 2.3); }, tall);
const brick = (k: Kit, o: Partial<Paint> = {}): Paint => k.stone({ c: '#b08a70', lo: '#5a3e36', vary: 0.24, topAmt: 0.05, ...o }), earth = (k: Kit, o: Partial<Paint> = {}): Paint => k.rock({ c: '#8a6448', lo: '#4a3226', topAmt: 0, vary: 0.22, ...o });
const CHALK: Paint = { c: '#f2ead6', lo: '#cfc4a8', noAo: true, vary: 0.04, edge: 0, glow: 0.35 };
/** Kreidestrich auf einer Wandfläche bei z */
const stroke = (pts: V3[], r = 0.013): Part => tube(pts, [r], 3);
const mound = (rx: number, h: number, rz: number, seed: number) => lathe([[1, -0.04], [0.94, 0.14], [0.74, 0.45], [0.42, 0.78], [0.16, 0.95], [0.001, 1]], 12, 0.05).map((x, y, z) => [x * rx, y * h, z * rz]).rough(0.05, 3, seed);

/** Bohlentür mit Eisenbändern, Unterkante y0, Mitte cx */
function leaf(k: Kit, cx: number, w: number, h: number, z: number, arch: (x: number) => number, planks: number, dir: 1 | -1, /** steht offen: dreht sich in der Angel */ open = (p: Part) => p) {
  const s = w / planks;
  for (let i = 0; i < planks; i++) { const x = cx - w / 2 + s * (i + 0.5), top = Math.min(h, arch(x)); k.add(open(box(s - 0.025, top, 0.13, 0.02).move(x, 0.02, z + k.rnd(-0.012, 0.012))), k.wood({ c: mix('#8a6644', '#5e4430', k.rnd(0, 0.7)), lo: '#33221a' })); }
  for (const y of [0.42, h * 0.62]) { k.add(open(box(w - 0.06, 0.13, 0.05, 0.015).move(cx, y, z + 0.075)), iron(k)); for (let i = 0; i < 4; i++) k.add(open(lathe([[0.042, 0], [0.03, 0.03], [0.001, 0.045]], 6).rotX(Math.PI / 2).move(cx - w * 0.4 + (i * w * 0.8) / 3, y + 0.065, z + 0.1)), k.metal({ edge: 1 })); }
  void dir;
}
/** Die große Kellertür: gemauerter Bogen; gibt die lichte Höhe zurück */
function vault(k: Kit) {
  const R = 1.28, spring = 1.62, inner = (x: number) => (Math.abs(x) < R ? spring + Math.sqrt(Math.max(0, R * R - x * x)) : 0);
  wall(k, 4.1, 3.75, 0.62, { bh: 0.34, bw: 0.66, hole: (x, y) => Math.abs(x) < R + 0.18 && y < inner(Math.min(R, Math.abs(x) * 0.88)) + 0.3, top: (x) => 3.75 - 0.35 * Math.abs(Math.sin(x * 2.1)) - 0.09 * x * x }, brick(k));
  k.add(voussoirs(k, R + 0.02, R + 0.4, 0.78, 11, { cy: spring, key: true }), k.stone({ c: mix(k.t.stone, '#ffffff', 0.16) })); for (const s of [-1, 1]) { for (let j = 0; j < 4; j++) k.add(box(0.44, 0.39, 0.78, 0.04).rough(0.012, 3, j + s).move(s * (R + 0.21), j * 0.405, 0), k.stone({ c: mix(k.t.stone, '#ffffff', 0.16) })); }
  return inner;
}
cellar('cellar_door', 2, (k, v) => {
  if (v === 1) { // Haustür einer Kellerkammer: schmal, Sturz aus Holz, Nummer mit Kreide
    wall(k, 0.5, 2.5, 0.42, { bh: 0.26, bw: 0.42, xf: (p) => p.move(-0.86, 0, 0) }, brick(k)); wall(k, 0.5, 2.5, 0.42, { bh: 0.26, bw: 0.42, xf: (p) => p.move(0.86, 0, 0) }, brick(k)); k.add(beam([-1.16, 2.6, 0.02], [1.16, 2.62, 0.02], 0.26, 0.46, 3), timber(k)); wall(k, 2.0, 0.42, 0.4, { bh: 0.21, bw: 0.42, xf: (p) => p.move(0, 2.72, -0.02) }, brick(k));
    leaf(k, 0, 1.2, 2.42, -0.02, () => 9, 5, 1); k.add(box(1.5, 0.12, 0.62, 0.03).move(0, 0, 0.24), k.stone()); k.add(tube(Array.from({ length: 9 }, (_, i): V3 => [0.4 + Math.sin((i / 8) * TAU) * 0.075, 1.2 + Math.cos((i / 8) * TAU) * 0.075, 0.12]), [0.016], 4), iron(k));
    for (let i = 0; i < 4; i++) k.add(stroke([[-0.3 + i * 0.085, 1.94, 0.062], [-0.31 + i * 0.085, 1.68, 0.062]]), CHALK); k.add(stroke([[-0.36, 1.72, 0.064], [0.02, 1.9, 0.064]]), CHALK); taper(k, -1.0, 0, 0.44, 0.24); taper(k, -0.82, 0, 0.5, 0.15, 0.045); return;
  }
  const inner = vault(k); // dazu zwei Flügel, Querbalken, Kette und Schloss
  leaf(k, -0.64, 1.24, 2.86, 0.04, inner, 4, -1); leaf(k, 0.64, 1.24, 2.86, 0.04, inner, 4, 1);
  k.add(beam([-1.5, 1.25, 0.3], [1.5, 1.3, 0.3], 0.22, 0.17, 5), timber(k, { c: '#9a7650' })); for (const s of [-1, 1]) k.add(box(0.12, 0.42, 0.34, 0.02).move(s * 0.98, 1.08, 0.24), iron(k));
  k.chain([-0.9, 2.1, 0.22], [0.02, 1.7, 0.42], 0.12); k.chain([0.9, 2.1, 0.22], [-0.02, 1.7, 0.42], 0.12); k.chain([-0.85, 0.7, 0.22], [0, 1.62, 0.44], 0.05); k.chain([0.85, 0.7, 0.22], [0, 1.62, 0.44], 0.05);
  k.add(box(0.36, 0.38, 0.16, 0.04).move(0, 1.34, 0.42), k.metal({ c: '#c89a4a', lo: '#5a4020', edge: 1 })); k.add(tube([[-0.11, 1.7, 0.5], [-0.11, 1.84, 0.5], [0, 1.92, 0.5], [0.11, 1.84, 0.5], [0.11, 1.7, 0.5]], [0.032], 6), iron(k)); k.add(lathe([[0.045, 0], [0.001, 0.01]], 8).rotX(Math.PI / 2).move(0, 1.57, 0.505), { c: '#1c1418', noAo: true }); k.add(box(0.036, 0.12, 0.012, 0).move(0, 1.44, 0.502), { c: '#1c1418', noAo: true });
  k.add(box(3.1, 0.15, 0.8, 0.04).move(0, -0.02, 0.36), k.stone());
  // Kratzspuren von innen gibt es hier außen als Kreidestriche: Jemand hat die Tage gezählt, bis niemand mehr klopfte
  for (let g = 0; g < 5; g++) for (let i = 0; i < 5; i++) k.add(i < 4 ? stroke([[-1.92 + g * 0.0 + i * 0.07, 2.3 - g * 0.3, 0.345], [-1.93 + i * 0.07, 2.12 - g * 0.3, 0.345]]) : stroke([[-1.97, 2.14 - g * 0.3, 0.35], [-1.66, 2.28 - g * 0.3, 0.35]]), CHALK);
}, true);

cellar('prop_beam', 3, (k, v) => {
  const W = timber(k), post = (x: number, lean: number, h: number, i: number) => { k.add(beam([x, -0.1, 0], [x + lean, h, 0], 0.24, 0.24, i), W); k.add(box(0.5, 0.12, 0.42, 0.03).move(x, 0, 0), timber(k, { c: '#7a5a3e' })); }, tie = (x: number, y: number) => k.add(tube(Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * TAU; return [x + Math.sin(a) * 0.19, y + 0.03 * Math.sin(a * 2), Math.cos(a) * 0.19]; }), [0.028], 4), { c: '#c2a878', lo: '#6a5438' });
  if (v === 2) { // gebrochen: ein Pfosten steht, der Querbalken hängt herab
    post(-0.85, 0.03, 2.6, 1); k.add(beam([-1.2, 2.72, 0], [0.55, 1.5, 0.05], 0.26, 0.24, 2), W); for (let i = 0; i < 4; i++) k.add(beam([0.5 + i * 0.03, 1.5 + (i - 1.5) * 0.05, 0.05 + (i % 2) * 0.05], [0.78 + i * 0.06, 1.34 + (i - 1.5) * 0.09, 0.05], 0.05, 0.05, i), W); k.add(beam([0.95, 0.1, 0.1], [0.72, 0.95, 0], 0.23, 0.23, 7), W); heap(k, 7, 0.75, 0.3, 0.75, 0.05, earth(k)); tie(-0.83, 2.2); return;
  }
  post(-0.95, 0.06, 2.72, 1); post(0.95, -0.06, 2.72, 2); k.add(beam([-1.35, 2.82, 0], [1.35, 2.86, 0], 0.3, 0.28, 3), W); for (const s of [-1, 1]) k.add(beam([s * 0.88, 1.95, 0.02], [s * 0.38, 2.68, 0.02], 0.15, 0.15, 4 + s), W); tie(-0.91, 2.46); tie(0.91, 2.46);
  for (let i = 0; i < 5; i++) k.add(beam([-1.1 + i * 0.55, 3.02, -0.5], [-1.08 + i * 0.55, 3.04, 0.5], 0.26, 0.07, i), timber(k, { c: i % 2 ? '#7a5a3e' : '#8a6a48' })); // Bretter gegen die Decke
  if (v === 1) { k.chain([-0.4, 2.7, 0.05], [-0.4, 2.2, 0.05], 0); k.add(lathe([[0.1, 0], [0.11, 0.02], [0.09, 0.05], [0.075, 0.22], [0.1, 0.26], [0.02, 0.33]], 8).move(-0.4, 1.86, 0.05), iron(k)); k.flame(-0.4, 1.92, 0.05, 0.12); k.add(beam([0.98, 0.1, 0.3], [1.0, 1.35, 0.2], 0.05, 0.05, 2), W); k.add(plate([[-0.11, 0], [0.11, 0], [0.13, 0.26], [0, 0.34], [-0.13, 0.26]], 0.03, 0.01).rotZ(Math.PI).move(0.98, 0.32, 0.31), iron(k)); } // Schaufel, Grubenlicht
  else { sack(k, 0.75, 0, 0.42, 0.75, 0.05); }
}, true);

cellar('bunk', 3, (k, v) => {
  const W = timber(k), blanket = [k.cloth({ c: '#8c5a48', lo: '#4e3028', vivid: false }), k.cloth({ c: '#5e7280', lo: '#33424c', vivid: false }), k.cloth({ c: '#a08a54', lo: '#5c4c2e', vivid: false })], linen = k.cloth({ c: '#dccfae', lo: '#8c7c60', vivid: false, noAo: true });
  /** Decke auf einem Lager, ein Zipfel hängt vorn herab */
  const cover = (y: number, p: Paint, head: number, made: boolean) => { const q = new Part(), nx = 7, nz = 5; for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const u = i / nx, w = j / nz, x = -0.62 + u * 1.46, z = -0.42 + w * 0.92, drop = w > 0.85 ? -0.3 * (0.5 + 0.5 * Math.sin(u * 7 + y)) : 0; q.vert(x * head, y + (made ? 0.1 : 0.12 + 0.12 * Math.sin(u * 5) * Math.sin(w * 3.1)) + 0.02 * Math.sin(u * 13 + w * 5) + drop, z); } for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = i * (nz + 1) + j; head > 0 ? q.quad(a, a + 1, a + nz + 2, a + nz + 1) : q.quad(a + nz + 1, a + nz + 2, a + 1, a); } k.add(q.autoUV(), { ...p, smooth: true }); k.add(box(0.36, 0.13, 0.6, 0.06).rough(0.02, 4, y * 9).move(-0.72 * head, y + 0.02, 0), linen); };
  const deck = (y: number) => { for (let i = 0; i < 4; i++) k.add(box(1.96, 0.06, 0.21, 0.015).move(k.rnd(-0.02, 0.02), y - 0.07, -0.34 + i * 0.226), k.wood({ c: mix('#94704c', '#6c4e36', k.rnd(0, 0.8)) })); for (const z of [-0.46, 0.46]) k.add(beam([-1.02, y - 0.1, z], [1.02, y - 0.1, z], 0.09, 0.12, y + z), W); };
  const tiers = v === 1 ? [0.42] : [0.42, 1.42], h = v === 1 ? 0.75 : 2.15; for (const x of [-1, 1]) for (const z of [-0.46, 0.46]) k.add(beam([x, 0, z], [x + k.rnd(-0.02, 0.02), h + (z < 0 ? 0.15 : 0), z], 0.11, 0.11, x + z), W);
  tiers.forEach((y, i) => { deck(y); cover(y, blanket[(v + i) % 3]!, i % 2 ? -1 : 1, v !== 1 || i > 0); });
  if (v !== 1) { for (let i = 0; i < 4; i++) k.add(box(0.05, 0.05, 0.46, 0.01).move(1.06, 0.6 + i * 0.36, 0), W); } // Leiter
  if (v === 2) { k.add(rope([-1, 2.05, 0.5], [1, 2.05, 0.5], 0.05, 0.016), { c: '#c2a878' }); k.drape(0.85, 0.72, -0.5, 2.02, 0.52, 0, blanket[0]!, 0.35); k.drape(0.5, 0.55, 0.45, 2.02, 0.52, 0, linen, 0.2); } // Wäsche als Vorhang
  if (v === 1) { taper(k, 0.78, 0.68, -0.3, 0.16, 0.04); k.add(lathe([[0.13, 0], [0.16, 0.1], [0.145, 0.1], [0.11, 0.02]], 9).move(0.7, 0, 0.75), k.metal({ c: '#a8a498', lo: '#55524c' })); } // Napf vor dem Lager
}, true);

cellar('candle_wall', 2, (k, v) => {
  const H = v ? 2.2 : 2.6, W = v ? 1.7 : 2.0; wall(k, W, H, 0.5, { bh: 0.24, bw: 0.42, top: (x) => H - 0.28 * Math.abs(Math.sin(x * 2.7 + v)) - (v ? 0.35 * Math.max(0, x) : 0), hole: (x, y) => !v && Math.abs(x) < 0.5 && y > 0.95 && y < 1.75 }, brick(k));
  if (!v) { k.add(box(1.05, 0.95, 0.06, 0).move(0, 0.92, -0.2), brick(k, { c: '#6e5244', lo: '#2e201e' })); k.add(box(1.24, 0.1, 0.44, 0.02).move(0, 0.86, 0.12), k.stone()); }
  // Bretter und Simse, auf jedem für jeden Vermissten eine Kerze
  const row = (y: number, x0: number, x1: number, z: number, n: number, seed: number) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, h = 0.1 + 0.17 * Math.abs(Math.sin(i * 2.3 + seed)); taper(k, x0 + (x1 - x0) * t + k.rnd(-0.02, 0.02), y, z + k.rnd(-0.05, 0.05), h, 0.034 + 0.012 * Math.abs(Math.cos(i + seed))); } };
  const shelf = (y: number, w: number, x = 0) => { k.add(box(w, 0.06, 0.26, 0.015).move(x, y - 0.06, 0.34), timber(k)); for (const s of [-1, 1]) k.add(beam([x + s * w * 0.4, y - 0.05, 0.4], [x + s * w * 0.4, y - 0.26, 0.24], 0.05, 0.05, s), timber(k)); };
  if (v) { shelf(1.55, 1.2, -0.15); shelf(1.05, 1.5); shelf(0.55, 1.3, 0.1); row(1.55, -0.7, 0.4, 0.36, 4, 1); row(1.05, -0.7, 0.7, 0.36, 5, 2); row(0.55, -0.5, 0.7, 0.36, 4, 3); }
  else { row(0.96, -0.46, 0.46, 0.12, 5, 1); shelf(2.0, 1.4); row(2.0, -0.62, 0.62, 0.36, 4, 2); shelf(0.45, 1.6); row(0.45, -0.7, 0.7, 0.36, 5, 3); }
  for (let i = 0; i < 3; i++) taper(k, -0.62 + i * 0.6, 0, 0.5 + 0.1 * Math.sin(i * 3), 0.1 + 0.05 * (i % 3), 0.045);
  // herabgelaufenes Wachs
  const wax: Paint = { c: '#efe0b4', lo: '#b59c68', vary: 0.06, edge: 0.2, noAo: true }; for (let i = 0; i < 6; i++) { const y = v ? [1.5, 1.0, 0.5][i % 3]! : [1.95, 0.9, 0.4][i % 3]!, x = -0.6 + ((i * 0.37) % 1.2), l = 0.1 + 0.14 * Math.abs(Math.sin(i * 1.9)); k.add(tube([[x, y + 0.02, 0.475 - (i % 3 === 1 && !v ? 0.13 : 0)], [x, y - l * 0.6, 0.485 - (i % 3 === 1 && !v ? 0.13 : 0)], [x, y - l, 0.482 - (i % 3 === 1 && !v ? 0.13 : 0)]], [0.022, 0.016, 0.024], 5), wax); }
}, true);

cellar('chalk_wall', 3, (k, v) => {
  const Z = 0.265, W = 2.3, H = [2.3, 2.5, 2.1][v]!; k.add(box(W, H, 0.44, 0.03).rough(0.03, 2, v + 3).move(0, -0.02, 0), k.stone({ c: '#6e6058', lo: '#352a2a', topAmt: 0, vary: 0.12 })); // geputzte dunkle Fläche
  for (const s of [-1, 1]) wall(k, 0.36, H + 0.16, 0.56, { bh: 0.26, bw: 0.36, xf: (p) => p.move(s * (W / 2 + 0.1), 0, 0) }, brick(k)); wall(k, W + 0.5, 0.26, 0.58, { bh: 0.26, bw: 0.46, top: () => 9, xf: (p) => p.move(0, H - 0.04, 0) }, brick(k));
  const put = (pts: [number, number][], r = 0.015) => k.add(stroke(pts.map(([x, y]): V3 => [x, y, Z]), r), CHALK);
  if (v === 0) { // Tage: Fünferbündel, die unteren Reihen werden zittriger
    for (let r = 0; r < 6; r++) for (let g = 0; g < 5 - (r === 5 ? 3 : 0); g++) { const x = -0.92 + g * 0.4, y = 2.02 - r * 0.31, sh = r * 0.008; for (let i = 0; i < 4; i++) put([[x + i * 0.065 + k.rnd(-sh, sh), y], [x + i * 0.065 + k.rnd(-sh, sh), y - 0.2]], 0.012); put([[x - 0.04, y - 0.17], [x + 0.25, y - 0.04]], 0.012); }
  } else if (v === 1) { // Namen: Zeilen in zwei Spalten, einige durchgestrichen
    for (let c = 0; c < 2; c++) for (let r = 0; r < 9; r++) { const x = -0.95 + c * 1.0, y = 2.2 - r * 0.21, l = 0.5 + 0.28 * Math.abs(Math.sin(r * 2.7 + c * 5)), n = Math.round(l / 0.055), pts: [number, number][] = []; for (let i = 0; i <= n; i++) pts.push([x + (i * l) / n, y + (i % 2 ? 0.05 : -0.012) * (0.6 + 0.5 * Math.sin(i * 1.9 + r))]); put([[x, y + 0.085], [x + 0.02, y - 0.02]], 0.013); put(pts, 0.009); if ((r * 3 + c * 4) % 5 === 0) put([[x - 0.04, y + 0.01], [x + l + 0.04, y + 0.03]], 0.008); }
  } else { // Kinderzeichnung: Sonne, Haus und drei Leute an der Hand
    const ring = (x: number, y: number, r: number, n = 10) => put(Array.from({ length: n + 1 }, (_, i): [number, number] => [x + Math.sin((i / n) * TAU) * r, y + Math.cos((i / n) * TAU) * r])); ring(0.72, 1.62, 0.17); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; put([[0.72 + Math.sin(a) * 0.22, 1.62 + Math.cos(a) * 0.22], [0.72 + Math.sin(a) * 0.33, 1.62 + Math.cos(a) * 0.33]]); }
    put([[-0.95, 0.75], [-0.95, 1.3], [-0.62, 1.68], [-0.28, 1.3], [-0.28, 0.75], [-0.95, 0.75]]); put([[-0.95, 1.3], [-0.28, 1.3]]); put([[-0.7, 0.75], [-0.7, 1.06], [-0.52, 1.06], [-0.52, 0.75]]); for (const [x, h] of [[-0.02, 0.62], [0.28, 0.44], [0.6, 0.66]] as const) { const b = 0.45; ring(x, b + h, 0.07, 7); put([[x, b + h - 0.07], [x, b + h * 0.4]]); put([[x - 0.09, b], [x, b + h * 0.4], [x + 0.09, b]]); put([[x - 0.15, b + h * 0.62], [x, b + h * 0.7], [x + 0.15, b + h * 0.62]]); } put([[-1.0, 0.42], [0.95, 0.4]], 0.012);
  }
  k.add(box(1.0, 0.06, 0.2, 0.015).move(-0.3, 0.2, 0.32), timber(k)); for (let i = 0; i < 4; i++) k.add(tube([[-0.6 + i * 0.16, 0.285, 0.32], [-0.53 + i * 0.16, 0.285, 0.34 + (i % 2) * 0.03]], [0.02], 5), CHALK); taper(k, 0.12, 0.26, 0.33, 0.15, 0.035);
}, true);

cellar('dug_earth', 3, (k, v) => {
  const E = earth(k); k.add(mound(0.95, 0.62 - v * 0.08, 0.78, v * 7 + 1), E); k.add(mound(0.55, 0.36, 0.5, v * 5 + 9).move(v === 1 ? -0.62 : 0.62, 0, 0.28), E);
  for (let i = 0; i < 9; i++) { const a = i * 2.4 + v, d = 0.45 + 0.09 * i, s = 0.1 + 0.07 * Math.abs(Math.sin(i * 3.1)); k.add(rock(s * 1.3, s, s, i + v * 20, 1).move(Math.sin(a) * d, Math.max(0.03, 0.46 - d * 0.42), Math.cos(a) * d * 0.8), k.rock({ topAmt: 0 })); }
  if (v === 0) { // Schaufel steckt noch
    k.add(beam([0.12, 0.42, 0.1], [0.42, 1.42, -0.12], 0.05, 0.05, 3), timber(k)); k.add(beam([0.32, 1.46, -0.2], [0.54, 1.42, -0.06], 0.045, 0.045, 5), timber(k)); k.add(plate([[-0.13, 0], [0.13, 0], [0.12, 0.26], [0, 0.36], [-0.12, 0.26]], 0.035, 0.012).rotZ(Math.PI - 0.28).rotX(-0.2).move(0.17, 0.62, 0.07), iron(k));
  } else if (v === 1) { // Eimer voll Erde und ein Löffel: Womit sie zuletzt gruben
    k.add(lathe([[0.17, 0], [0.23, 0.32], [0.24, 0.34], [0.21, 0.33]], 11, 0.03).move(0.72, 0, 0.42), timber(k)); for (const y of [0.08, 0.25]) k.add(lathe([[0.19 + y * 0.18, y - 0.02], [0.2 + y * 0.18, y], [0.19 + y * 0.18, y + 0.025]], 11, 0, false).move(0.72, 0, 0.42), iron(k)); k.add(mound(0.2, 0.12, 0.2, 3).move(0.72, 0.31, 0.42), E); k.add(tube([[0.5, 0.42, 0.42], [0.62, 0.66, 0.42], [0.82, 0.66, 0.42], [0.95, 0.4, 0.42]], [0.016], 4), iron(k));
    k.add(tube([[-0.1, 0.03, 0.86], [0.12, 0.05, 0.92]], [0.014], 4), k.metal({ c: '#c0bcb0' })); k.add(lathe([[0.05, 0], [0.04, 0.02], [0.001, 0.025]], 8).map((x, y, z) => [x * 1.4, y, z]).move(0.17, 0.035, 0.935), k.metal({ c: '#c0bcb0' }));
  } else { for (let i = 0; i < 5; i++) k.add(tube([[-0.5 + i * 0.25, 0.3, -0.2], [-0.42 + i * 0.22, 0.52 + (i % 2) * 0.1, 0.05], [-0.55 + i * 0.3, 0.2, 0.4 + (i % 2) * 0.15]], [0.035, 0.025, 0.012], 5, 0.1, i), k.bark({ topAmt: 0 })); } // durchgehackte Wurzeln
});
/** Dieselbe Tür aufgestemmt: Flügel stehen nach vorn, dahinter geht eine Treppe ins Dunkle, Balken und Schloss liegen daneben. Hier statt in ExtraDefs, damit es mit der Tür zusammen nachgeladen wird */
(PropDefs as Record<string, PropDef>).i_cellar_open = { n: 1, tall: true, build(k) {
  const inner = vault(k), dark: Paint = { c: '#1d1622', lo: '#0d0a12', vary: 0.05, edge: 0, noAo: true };
  for (const s of [-1, 1] as const) leaf(k, s * 0.64, 1.24, 2.86, 0.04, inner, 4, s, (p) => p.move(-s * 1.26, 0, -0.04).rotY(s * 1.95).move(s * 1.3, 0, 0.3));
  for (let i = 0; i < 9; i++) { const x = -1.12 + i * 0.28; k.add(box(0.285, inner(x), 0.04, 0).move(x, 0, -0.24), dark); } for (let i = 0; i < 3; i++) k.add(box(2.4, 0.14 - i * 0.04, 0.17, 0.02).move(0, 0, 0.16 - i * 0.16), k.stone({ c: mix('#6a5a66', '#1d1622', i * 0.4) }));
  k.add(beam([-1.0, 0.1, 1.5], [1.35, 0.1, 1.15], 0.2, 0.17, 5), timber(k, { c: '#9a7650' })); k.chain([0.3, 0.04, 1.75], [1.1, 0.04, 1.55], 0.02); k.add(box(0.36, 0.16, 0.38, 0.04).move(0.1, 0, 1.85), k.metal({ c: '#c89a4a', lo: '#5a4020', edge: 1 }));
  k.add(box(3.1, 0.15, 0.8, 0.04).move(0, -0.02, 0.36), k.stone()); relight(k, 2.3);
} };
