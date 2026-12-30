/** Gestochene Ansichten der Regionen in der Farbwelt der Stilvorgabe. Ursprung = Mitte der Grundlinie, Ausdehnung etwa ±100 × 150. */
import type { RegionId } from '../../../contracts/ids';
import { bareTree, box, INK, move, noise, oval, pine, Plate, ripples, smooth, type Pt } from './engrave';

/** Leuchtendes: bleibt auf Papier und Nacht gleich kräftig */
const EMBER = '#e8691c', SOUL = '#44e6cf', CORONA = '#f0bd5a', AMBER = '#e8a24a', RIFT = '#c04a9a';
/** Aquarellfleck unter der Zeichnung */
const wash = (pl: Plate, color: string, rx: number, ry: number, y = 0, seed = 1) => {
  const blot = (k: number) => smooth(oval(0, y, rx * k, ry * k, 0, 360, 11).map(([a, b], i) => [a * (0.9 + noise(seed + i) * 0.2), y + (b - y) * (0.88 + noise(seed + i * 3) * 0.24)] as Pt), true);
  return pl.shape(blot(1), color, 0).raw('').shape(blot(0.8), color, 0);
};
/** Mauerblock mit Licht von links */
function block(pl: Plate, p: Pt[], tint: string, o: { dense?: number; seed?: number } = {}) {
  pl.shape(p, tint, 1.4); const xs = p.map((q) => q[0]), x0 = Math.min(...xs), w = Math.max(...xs) - x0;
  pl.hatch(p.map(([x, y]) => [Math.max(x, x0 + w * 0.52), y] as Pt), { a: 90, s: o.dense ?? 2.8, w0: 0.8, w1: 1.5, seed: o.seed });
  return pl.hatch(p, { a: 0, s: 7, w0: 0.2, w1: 0.8, loose: 0.7, seed: o.seed });
}
const column = (pl: Plate, x: number, y: number, h: number, w: number, tint: string, broken = false) => {
  const top: Pt[] = broken ? [[x - w / 2, y - h * 0.86], [x - w * 0.1, y - h], [x + w * 0.15, y - h * 0.84], [x + w / 2, y - h * 0.93]] : [[x - w / 2, y - h], [x + w / 2, y - h]];
  pl.shape([...top, [x + w / 2, y], [x - w / 2, y]], tint, 1.1).hatch([[x, y - h * 0.84], [x + w / 2, y - h * 0.84], [x + w / 2, y], [x, y]], { a: 90, s: 1.7, w0: 0.7, w1: 1 });
  if (!broken) pl.shape(box(x - w * 0.8, y - h - 3, w * 1.6, 4), tint, 1); return pl.shape(box(x - w * 0.8, y - 3, w * 1.6, 4), tint, 1);
};
const slab = (x0: number, x1: number, y: number, h: number): Pt[] => [[x0, y - h], [x1, y - h], [x1, y], [x0, y]];

function woods() {
  const pl = new Plate(), T = '#8c8f5e'; wash(pl, '#6f754255', 108, 30, -6, 4);
  // Mond hinter dem alten Baum
  const moon = oval(14, -104, 27); pl.shape(moon, '#ddca94', 1.4).hatch(oval(20, -100, 22).map(([x, y]) => [Math.max(x, 19 + Math.abs(y + 100) * 0.2), y] as Pt), { a: 90, s: 2.2, w0: 0.3, w1: 0.7 });
  for (const [x, h, s] of [[-78, 56, 3], [-56, 70, 5], [-38, 58, 7], [44, 62, 11], [62, 74, 13], [84, 54, 17]] as const) pine(pl, x, -14, h, '#a8a47a', s);
  pl.strokes([[-96, -22, 0, -20, 0.2, 1], [0, -20, 98, -23, 1, 0.2], [-70, -27, 10, -26, 0.2, 0.8], [10, -26, 70, -28, 0.8, 0.2]]);
  // der alte Baum mit hohlem Stamm
  bareTree(pl, 2, -4, 112, -0.05, 8.3); const trunk: Pt[] = smooth([[-12, 3], [-7, -14], [-6, -44], [6, -46], [8, -14], [15, 3]]); pl.shape(trunk, pl.ink, 1); pl.shape(oval(1, -20, 3.4, 7), AMBER, 0);
  for (const [x, h, s] of [[-92, 62, 21], [-64, 50, 23], [-34, 44, 27], [32, 46, 29], [58, 58, 31], [92, 66, 37]] as const) pine(pl, x, 4 + noise(s) * 5, h, T, s);
  ripples(pl, 0, 10, 150, 3, 4, 5);
  for (const [x, y, k] of [[-22, 13, 1.25], [-13, 17, 0.85], [22, 14, 1.15], [31, 18, 0.8], [-50, 16, 0.9], [52, 17, 0.9]] as const) pl.shape(move(box(-1.3, -5, 2.6, 7), x, y, k), '#d2c49c', 0.8).shape(move([...oval(0, -4, 6, 6.5, 180, 360, 10), [0, -2.500]], x, y, k), SOUL, 1.1);
  return pl;
}

function valtheris() {
  const pl = new Plate(), S = '#cbbf9f', D = '#8f8b98', G = '#b8934a', V = '#7c3040'; wash(pl, '#6c647855', 110, 28, -6, 9);
  const spire = (x: number, w: number, h: number, seed: number, cut: number) => block(pl, [[x - w / 2, -6], [x - w / 2, -h * 0.86], [x - w * 0.18, -h + cut], [x, -h * 0.9], [x + w * 0.22, -h], [x + w / 2, -h * 0.82], [x + w / 2, -6]], D, { seed, dense: 2.4 });
  spire(-74, 24, 84, 2, 6); spire(76, 26, 98, 4, 10); spire(48, 17, 118, 6, 4);
  // zerbrochene Kuppel des Königshofs
  const dome: Pt[] = [...oval(-8, -56, 36, 40, 180, 262, 10), [-8, -84], [0, -90], [4, -78], ...oval(-8, -56, 36, 40, 300, 360, 7)]; pl.shape(dome, G, 1.5).hatch(dome.map(([x, y]) => [Math.max(x, -4), y] as Pt), { a: 72, s: 2.6, w0: 0.5, w1: 1.4 });
  for (const x of [-32, -20, 12]) pl.line(smooth([[x, -56], [x * 0.7 - 3, -78], [x * 0.35 - 6, -92]]), 0.8);
  block(pl, slab(-48, 32, -36, 20), S, { seed: 3 }); for (let i = 0; i < 6; i++) pl.shape([...oval(-38 + i * 12, -46, 3, 4, 180, 360, 6), [-35 + i * 12, -39], [-41 + i * 12, -39]], pl.ink, 0);
  // Stadtmauer mit offenem Tor
  const wall: Pt[] = [[-96, 2]]; for (let i = 0; i < 12; i++) { const x = -96 + i * 16, b = noise(i * 5) > 0.72 ? 9 : 0; wall.push([x, -30 + b], [x, -37 + b], [x + 9, -37 + b * 1.4], [x + 9, -30 + b]); } wall.push([96, -30], [96, 2]);
  pl.shape(wall, S, 1.4).hatch(wall, { a: 0, s: 5.5, w0: 0.4, w1: 1, loose: 0.55 }).hatch(slab(26, 96, 2, 32), { a: 62, s: 3, w0: 0.4, w1: 1.1 });
  pl.shape([...oval(-4, -20, 14, 17, 180, 360, 12), [10, 3], [-18, 3]], S, 1.5).shape([...oval(-4, -19, 9.5, 12, 180, 360, 12), [5.500, 3], [-13.500, 3]], pl.ink, 0);
  for (const x of [-37, 21, 50]) pl.shape([[x, -33], [x + 10, -33], [x + 10, -9], [x + 5, -3], [x, -9]], V, 1.1).line([[x + 5, -28], [x + 5, -12]], 1, G);
  // Schwertdenkmal des Wächters
  pl.shape([[-57, -86], [-47, -86], [-47, -16], [-52, -2], [-57, -16]], '#ddd2b4', 1.3).hatch([[-52, -86], [-47, -86], [-47, -16], [-52, -4]], { a: 90, s: 1.6, w0: 0.7, w1: 1 });
  pl.shape([[-68, -90], [-36, -90], [-38, -85], [-66, -85]], pl.ink, 0).shape(box(-54, -104, 4, 15), pl.ink, 0).shape(oval(-52, -106, 4), S, 1.4);
  column(pl, -82, 10, 42, 9, S); column(pl, -30, 14, 24, 8, S, true); column(pl, 34, 13, 34, 9, S, true); column(pl, 66, 12, 46, 9, S); pl.shape(slab(27, 74, -36, 0), S, 0);
  // Thron vor dem offenen Tor
  pl.shape(slab(-22, 14, 20, 5), S, 1.1).shape(slab(-17, 9, 15, 4), S, 1.1).shape([[-11, 11], [-11, -12], [-7.500, -16], [-4, -23], [-0.5, -16], [3, -12], [3, 11]], G, 1.3).shape([[-7, 1], [-7, -10], [-4, -14], [-1, -10], [-1, 1]], V, 0.9).shape(box(-12, 1, 16, 10), G, 1.1).hatch(box(-4, 1, 8, 10), { a: 90, s: 1.8, w0: 0.6, w1: 1 });
  pl.shape(move(oval(0, 0, 5, 3), 48, 15), S, 1); return pl.strokes([[-104, 12, -40, 16, 0.2, 1.2], [18, 19, 90, 15, 1.2, 0.2]]);
}

function sanctum() {
  const pl = new Plate(), S = '#c4c2aa', W = '#4f8487', R = '#7da892'; wash(pl, '#2f666b55', 112, 32, -4, 13);
  // ferne Glockentürme, halb versunken
  for (const [x, w, h] of [[-78, 18, 74], [80, 16, 62]] as const) { block(pl, slab(x - w / 2, x + w / 2, -4, h), S, { dense: 2.2 }); pl.shape([...oval(x, -4 - h, w * 0.62, w * 0.8, 180, 360, 10)], R, 1.3).hatch(oval(x, -4 - h, w * 0.62, w * 0.8, 270, 360, 8).concat([[x, -4 - h]]), { a: 60, s: 1.9, w1: 1.1 }); pl.shape([...oval(x, -h + 10, w * 0.24, w * 0.36, 180, 360, 8), [x + w * 0.24, -h + 24], [x - w * 0.24, -h + 24]], pl.ink, 0).line([[x, -h - 19], [x, -h - 28]], 1.3); }
  // Tempel, zur Seite gesunken
  const t = new Plate(pl.ink, pl.paper), dome = oval(0, -78, 33, 33, 180, 360, 20); t.shape(dome, R, 1.6).hatch(dome.map(([x, y]) => [Math.max(x, 5), y] as Pt), { a: 70, s: 2.4, w0: 0.5, w1: 1.5 });
  for (const k of [-0.7, -0.25, 0.25, 0.7]) t.line(smooth([[k * 33, -78], [k * 27, -98], [k * 6, -110]]), 0.8);
  t.shape(oval(0, -115, 5), S, 1.3).shape([[0, -134], [2.600, -122], [0, -119], [-2.600, -122]], CORONA, 1.1);
  t.shape(slab(-40, 40, -72, 7), S, 1.3);
  t.shape([[-56, -58], [0, -82], [56, -58]], S, 1.6).hatch([[0, -78], [46, -59], [0, -59]], { a: 25, s: 2.6, w0: 0.4, w1: 1.1 }).shape(oval(0, -66, 5), CORONA, 1.2);
  t.shape(slab(-56, 56, -50, 8), S, 1.5).hatch(slab(-56, 56, -50, 8), { a: 90, s: 3.4, w0: 0.5, w1: 0.9 }); t.shape(slab(-48, 48, 6, 56), '#1f3a40', 0).hatch(slab(-48, 48, 6, 56), { a: 90, s: 3, w0: 0.7, w1: 0.7 }, '#6fa3a0');
  for (const x of [-46, -28, -10, 10, 28, 46]) column(t, x, 6, 53, 9, S); pl.raw(`<g transform="rotate(-6 0 0) translate(-2 6)">${t.svg}</g>`);
  // Wasserlinie deckt den Sockel, Wellen darüber
  const sea = smooth([[-106, 2], [-78, -6], [-50, 0], [-24, -7], [4, -2], [30, -9], [58, -2], [84, -7], [106, 1], [92, 24], [40, 32], [-30, 33], [-88, 24]], true); pl.shape(sea, W, 0);
  for (let i = 0; i < 9; i++) pl.line(smooth(Array.from({ length: 9 }, (_, k) => [-98 + i * 3 + k * (24.500 - i * 0.7), -2 + i * 3.7 + (k % 2 ? -2.6 : 1.4)] as Pt)), 1.5 - i * 0.1);
  for (const [x, k] of [[-88, 1], [92, -1], [-66, -1]] as const) pl.line(smooth([[x, 16], [x + 2 * k, 4], [x - 2 * k, -10]]), 3.4).line(smooth([[x, 14], [x + 2 * k, 4], [x - 2 * k, -9]]), 1.8, '#c98468').line(smooth([[x + 1.5 * k, 4], [x + 9 * k, -6]]), 3).line(smooth([[x + 1.5 * k, 4], [x + 9 * k, -5.500]]), 1.5, '#c98468');
  return ripples(pl, 0, 33, 160, 2, 4, 3);
}

function ashlands() {
  const pl = new Plate(), R = '#8a8078', D = '#6a6266', Z = '#a5654a'; wash(pl, '#5b4a464d', 112, 30, -4, 17);
  // Rauchfahne aus Ballen
  const puffs = [[2, -108, 11], [-9, -120, 13], [6, -130, 15], [24, -138, 17], [44, -140, 15], [62, -146, 12], [78, -146, 8]] as const;
  for (const [x, y, r] of [...puffs].reverse()) pl.shape(oval(x, y, r, r * 0.86), '#b9ae9a', 1.3).hatch(oval(x + r * 0.2, y + r * 0.2, r * 0.75, r * 0.62), { a: 35, s: 2.2, w0: 0.2, w1: 1, loose: 0.4 });
  for (const [x, y, r] of puffs) pl.shape(oval(x - r * 0.15, y - r * 0.1, r * 0.6, r * 0.5), '#b9ae9a', 0).line(smooth([[x - r * 0.5, y + r * 0.1], [x - r * 0.1, y - r * 0.35], [x + r * 0.35, y]]), 0.9);
  // Berg mit Krater
  const cone: Pt[] = [...smooth([[-104, 4], [-72, -22], [-44, -58], [-20, -98]]), [-9, -92], [4, -97], [16, -91], [23, -96], ...smooth([[24, -96], [46, -60], [70, -26], [104, 4]])]; pl.shape(cone, R, 1.7);
  pl.hatch([[8, -94], [23, -96], [46, -60], [70, -26], [104, 4], [26, 4], [18, -40]], { a: 62, s: 3, w0: 0.6, w1: 1.9 }); pl.hatch([[-20, -96], [-44, -58], [-72, -22], [-104, 4], [-30, 4], [-14, -50]], { a: 118, s: 5, w0: 0.3, w1: 1, loose: 0.45 });
  const lava = (p: Pt[], w: number) => pl.line(smooth(p), w + 2.4).line(smooth(p), w, EMBER).line(smooth(p), w * 0.35, '#ffd58a');
  lava([[-2, -93], [2, -72], [-8, -52], [0, -30], [-6, -6]], 3.6); lava([[-7, -54], [-24, -34], [-28, -14]], 2.4); lava([[1, -34], [18, -20], [24, -2]], 2.4);
  pl.shape(oval(1, -95, 21, 5), pl.ink, 0).shape(oval(1, -94, 15, 2.800), EMBER, 0);
  // Obsidiannadeln und die Esse des Königs ohne Reich
  for (const [x, h, w, k] of [[-86, 44, 13, -5], [-70, 28, 11, 3], [70, 36, 13, 4], [86, 54, 15, 7], [98, 26, 10, 2]] as const) { const p: Pt[] = [[x - w / 2, 10], [x - w * 0.36, 10 - h * 0.6], [x + k, 10 - h], [x + w * 0.42, 10 - h * 0.52], [x + w / 2, 10]]; pl.shape(p, D, 1.2).hatch([[x + k, 10 - h], [x + w * 0.42, 10 - h * 0.52], [x + w / 2, 10], [x, 10]], { a: 90, s: 1.7, w0: 1, w1: 1.4 }); }
  block(pl, [[-54, 12], [-52, -14], [-49, -20], [-49, -44], [-37, -44], [-37, -22], [-30, -16], [-28, 12]], Z, { dense: 2 }); pl.shape([...oval(-41, 2, 7, 9, 180, 360, 10), [-34, 12], [-48, 12]], pl.ink, 0).shape([...oval(-41, 5, 4.500, 6, 180, 360, 8), [-36.500, 12], [-45.500, 12]], EMBER, 0);
  pl.line(smooth([[-20, 14], [-4, 9], [8, 15], [26, 10], [44, 16]]), 3).line(smooth([[-20, 14], [-4, 9], [8, 15], [26, 10], [44, 16]]), 1.4, EMBER); return pl.strokes([[-106, 14, -60, 17, 0.2, 1.2], [44, 19, 104, 14, 1.2, 0.2]]);
}

function citadel() {
  const pl = new Plate(), S = '#cdc3c4', D = '#94889f', up = -38, sy = 8; wash(pl, '#4c3f5e55', 104, 26, 2, 23);
  // die Sonne liegt unter dem Boden und strahlt herauf
  const rays: [number, number, number, number, number, number][] = []; for (let i = 0; i <= 34; i++) { const a = Math.PI * (0.96 + (i / 34) * 1.08), l = i % 3 ? 62 + noise(i) * 14 : 104; rays.push([Math.cos(a) * 22, sy + Math.sin(a) * 18, Math.cos(a) * l, sy + Math.sin(a) * l * 0.86, 4.6, 0.3]); }
  pl.strokes(rays.map(([a, b, c, d, w, v]) => [a, b, c, d, w + 1.8, v + 0.5] as const)).strokes(rays, CORONA).shape(oval(0, sy, 22, 18), CORONA, 1.5).shape(oval(0, sy, 17.500, 14), pl.ink, 0);
  // schwebende Scholle mit dem Palast
  const top = new Plate(), rock: Pt[] = [[-66, -18], [-30, -24], [20, -22], [64, -19], [52, -6], [38, 2], [30, 18], [16, 10], [6, 24], [-8, 13], [-20, 22], [-32, 6], [-50, 0]]; top.shape(rock, D, 1.6).hatch(rock.map(([x, y]) => [x < 0 ? x * 0.25 : x, y] as Pt), { a: 98, s: 2.6, w0: 0.5, w1: 1.7 }).hatch(rock, { a: 76, s: 5, w0: 0.3, w1: 1, loose: 0.4 });
  for (const p of [[[-40, -14], [-34, -4], [-37, 2]], [[22, -15], [28, -4], [25, 6]]] as Pt[][]) top.line(p, 3).line(p, 1.5, RIFT);
  const tower = (x: number, w: number, h: number, roof: number) => { block(top, slab(x - w / 2, x + w / 2, -18, h), S, { dense: 2, seed: x }); const y = -18 - h; top.shape([[x - w * 0.72, y], [x, y - roof], [x + w * 0.72, y]], '#6f6480', 1.3).hatch([[x, y - roof], [x + w * 0.72, y], [x, y]], { a: 80, s: 1.6, w0: 0.6, w1: 1.3 }).line([[x, y - roof], [x, y - roof - 6]], 1.2); for (let i = 0; i < 3; i++) if (h > 22 + i * 14) top.shape([...oval(x, y + 9 + i * 14, 1.7, 2.6, 180, 360, 6), [x + 1.7, y + 14 + i * 14], [x - 1.7, y + 14 + i * 14]], top.ink, 0); };
  tower(-46, 12, 24, 20); tower(46, 12, 28, 22); tower(-27, 14, 42, 28); tower(27, 13, 38, 26); tower(0, 20, 52, 38);
  for (const s of [-1, 1]) top.line(smooth([[s * 10, -44], [s * 16, -52], [s * 21, -44]]), 1.5).line(smooth([[s * 33, -34], [s * 37, -40], [s * 41, -34]]), 1.3);
  top.shape([...oval(0, -28, 5, 8, 180, 360, 10), [5, -18], [-5, -18]], top.ink, 0).shape(oval(0, -53, 3.600), CORONA, 1); pl.put(top, 0, up);
  // Schollen an Ketten
  for (const [a, b] of [[[-80, -52], [-60, -56]], [[80, -48], [58, -55]], [[-78, -8], [-46, -38]], [[76, -6], [46, -38]]] as Pt[][]) pl.line([a!, b!], 2.4, pl.ink, 'stroke-dasharray="4 2.6"');
  for (const [x, y, k] of [[-88, -52, 1.05], [-84, -2, 0.85], [88, -48, 0.95], [82, 0, 0.8], [97, -84, 0.5], [-99, -90, 0.5]] as const) { const p = move([[-12, -6], [-2, -10], [11, -6], [6, 3], [1, 13], [-6, 4]], x, y, k); pl.shape(p, D, 1.2).shape(move([[-12, -6], [-2, -10], [11, -6], [0, -3]], x, y, k), S, 0.9).hatch(p.map(([a, b]) => [Math.max(a, x), b] as Pt), { a: 95, s: 2, w0: 0.7, w1: 1.3 }); }
  return pl;
}

/** Frostkrone: verschneite Burg auf dem Grat, nur ein Fenster ist noch hell. Schmaler als die übrigen, damit sie zwischen die Berge passt */
function frostcrown() {
  const pl = new Plate(), S = '#b7bcc0', R = '#8a93a2', N = '#e4e2d8', T = '#5c6a86'; wash(pl, '#5a6c8a55', 84, 26, -4, 41);
  // ferne Gipfel
  for (const [x, w, h] of [[-52, 40, 78], [54, 38, 92]] as const) { pl.shape([[x - w, -6], [x - w * 0.4, -h * 0.55], [x, -h], [x + w * 0.45, -h * 0.5], [x + w, -6]], '#a7aebb', 1.2).hatch([[x, -h], [x + w * 0.45, -h * 0.5], [x + w, -6], [x + w * 0.1, -6]], { a: 60, s: 3, w0: 0.4, w1: 1.1 }); pl.shape([[x - w * 0.27, -h * 0.7], [x, -h], [x + w * 0.25, -h * 0.72], [x + w * 0.12, -h * 0.66], [x + w * 0.03, -h * 0.76], [x - w * 0.08, -h * 0.62], [x - w * 0.16, -h * 0.72]], N, 1); }
  // Burg: Türme zuerst, davor Ringmauer und Tor
  const tower = (x: number, w: number, y: number, h: number, roof: number, seed: number) => {
    block(pl, slab(x - w / 2, x + w / 2, y, h), S, { dense: 2, seed }); const t = y - h; pl.shape([[x - w * 0.74, t], [x, t - roof], [x + w * 0.74, t]], T, 1.3).hatch([[x, t - roof], [x + w * 0.74, t], [x, t]], { a: 78, s: 1.7, w0: 0.6, w1: 1.2 });
    pl.shape([[x - w * 0.74, t], [x - w * 0.1, t - roof * 0.9], [x, t - roof - 1.5], [x + w * 0.2, t - roof * 0.74], [x + w * 0.02, t - roof * 0.62], [x - w * 0.14, t - roof * 0.36], [x - w * 0.24, t - roof * 0.3], [x - w * 0.36, t]], N, 0.9).line([[x, t - roof], [x, t - roof - 7]], 1.1);
  };
  tower(-26, 13, -58, 34, 21, 3); tower(30, 14, -60, 30, 22, 5); tower(3, 21, -58, 50, 32, 7);
  pl.shape([[3, -147], [12, -144], [3, -141]], T, 0.8);
  for (const [x, y] of [[-26, -80], [30, -78], [-2, -76], [8, -76]] as const) pl.shape([...oval(x, y, 1.8, 2.8, 180, 360, 6), [x + 1.8, y + 5], [x - 1.8, y + 5]], pl.ink, 0);
  const lit: Pt[] = [...oval(3, -96, 3.6, 5, 180, 360, 8), [6.6, -88], [-0.6, -88]]; pl.strokes(Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (0.9 + i * 0.15), l = i % 2 ? 13 : 17; return [3 + Math.cos(a) * 8, -93 + Math.sin(a) * 8, 3 + Math.cos(a) * l, -93 + Math.sin(a) * l, 1.5, 0.3] as const; }), AMBER).shape(lit, AMBER, 1.3).line([[3, -100], [3, -88]], 0.8);
  const wall: Pt[] = [[-44, -46]]; for (let i = 0; i < 9; i++) { const x = -44 + i * 10, y = -66 + Math.abs(i - 4) * 0.8; wall.push([x, y], [x, y - 5], [x + 5.5, y - 5], [x + 5.5, y]); } wall.push([46, -62], [46, -46]); pl.shape(wall, S, 1.4).hatch(wall, { a: 0, s: 4.5, w0: 0.3, w1: 0.9, loose: 0.6 }).hatch(slab(16, 46, -46, 18), { a: 64, s: 2.6, w0: 0.4, w1: 1.1 });
  for (let i = 0; i < 9; i++) { const x = -44 + i * 10, y = -71 + Math.abs(i - 4) * 0.8; pl.shape([[x - 0.6, y + 0.6], [x + 0.6, y - 2.2], [x + 4.8, y - 2], [x + 6.2, y + 0.6]], N, 0.8); }
  pl.shape([...oval(-10, -56, 6, 7, 180, 360, 9), [-4, -44], [-16, -44]], pl.ink, 0); for (const x of [-13, -10, -7]) pl.line([[x, -61], [x, -45]], 0.7, S);
  // Grat: schroffer Fels, oben und auf den Absätzen Schnee
  const rock: Pt[] = [[-84, 6], [-72, -12], [-64, -16], [-56, -34], [-50, -48], [-20, -46], [14, -48], [50, -49], [56, -36], [66, -24], [70, -10], [84, 6]]; pl.shape(rock, R, 1.6).hatch([[6, -47], [50, -49], [56, -36], [66, -24], [70, -10], [84, 6], [20, 6], [12, -20]], { a: 66, s: 2.8, w0: 0.6, w1: 1.7 }).hatch(rock, { a: 104, s: 6, w0: 0.3, w1: 1, loose: 0.5 });
  pl.shape([[-58, -33], [-51, -51], [-18, -49], [16, -51], [51, -52], [56, -37], [47, -42], [38, -36], [30, -43], [20, -38], [12, -32], [4, -42], [-6, -40], [-16, -30], [-26, -41], [-36, -34], [-44, -40]], N, 1.2); pl.shape([[-75, -11], [-64, -19], [-52, -12], [-60, -10], [-66, -4]], N, 0.9).shape([[52, -14], [66, -26], [71, -11], [62, -14], [57, -8]], N, 0.9);
  // Auffahrt mit Fackelstangen und dem Schlitten, der nie ankam
  const road = smooth([[-10, -45], [-2, -36], [14, -29], [12, -20], [-12, -15], [-34, -9], [-36, -1], [-22, 4], [-10, 9]]); pl.line(road, 7).line(road, 4.8, N); for (const [x, y] of [[20, -32], [-20, -19], [-46, -4]] as const) pl.line([[x, y], [x, y - 8]], 1.2).line([[x - 1.5, y - 8], [x + 1.5, y - 8]], 1.4);
  for (const [x, h, k] of [[-74, 34, 3], [-60, 26, 5], [58, 28, 9], [74, 36, 11], [44, 20, 13]] as const) { const y = 9 + noise(k) * 4; pine(pl, x, y, h, '#7d8b90', k); for (const [t, w] of [[1, 0.09], [0.74, 0.17], [0.46, 0.25]] as const) pl.shape([[x - h * w, y - h * t + h * 0.2], [x, y - h * t - 1], [x + h * w * 0.7, y - h * t + h * 0.18], [x + h * w * 0.1, y - h * t + h * 0.13]], N, 0.7); }
  pl.shape(smooth([[2, 9], [4, 3], [10, 5], [20, 5], [24, -1], [27, 1], [24, 9]]), T, 1.1).line(smooth([[-2, 10], [0, 13], [24, 13], [31, 11], [32, 6]]), 1.4).line([[6, 9], [6, 13]], 1).line([[20, 9], [20, 13]], 1);
  return pl.strokes([[-92, 10, -34, 14, 0.2, 1.2], [36, 15, 92, 10, 1.2, 0.2], [-60, 17, -8, 18, 0.2, 0.9]]);
}

/** Die Kette hinauf: Glieder, so groß wie Häuser, steigen aus den Wolken; auf einem steht ein Amboss unter offenem Dach */
function skychain() {
  const pl = new Plate(), I = '#9a9bb0', H = '#d9d6cc', D = '#5d5c74', N = '#e4e2d8'; wash(pl, '#54527a55', 80, 26, -4, 47);
  // Nachthimmel hinter den oberen Gliedern
  for (const [x, y, r] of [[-46, -132, 2.4], [-24, -160, 1.7], [66, -112, 2], [-58, -96, 1.6], [16, -168, 1.5], [78, -146, 2.2]] as const) pl.line([[x - r, y], [x + r, y]], 0.9).line([[x, y - r * 1.4], [x, y + r * 1.4]], 0.9);
  // ein Glied: hochkant als dünner Steg oder offen als Ring, gedreht um `a`
  const turn = (pts: Pt[], x: number, y: number, a: number) => pts.map(([u, v]) => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)] as Pt), ring = (x: number, y: number, rx: number, ry: number, a: number, w: number) => {
    const o = turn(oval(0, 0, rx, ry), x, y, a), loop = [...o, o[0]!]; pl.line(loop, w + 3).line(loop, w, I).line(turn(oval(-w * 0.12, -w * 0.2, rx, ry, 170, 300, 12), x, y, a), w * 0.24, H).line(turn(oval(w * 0.1, w * 0.18, rx, ry, 0, 110, 12), x, y, a), w * 0.3, D);
  };
  const bar = (x: number, y: number, l: number, a: number, w: number) => { const q = turn([[-l, 0], [l, 0]], x, y, a); pl.line(q, w + 3).line(q, w, I).line(turn([[-l, -w * 0.26], [l, -w * 0.26]], x, y, a), w * 0.22, H).line(turn([[-l, w * 0.28], [l, w * 0.28]], x, y, a), w * 0.26, D); };
  ring(47, -148, 13, 8, -1.05, 5); bar(38, -128, 11, -1.1, 5.5); ring(27, -106, 17, 10.5, -1, 6.5); bar(12, -84, 14, -0.85, 7.5); ring(-14, -62, 25, 15, -0.55, 9); bar(-44, -36, 18, -0.75, 10.5); ring(-58, -10, 25, 15, -0.95, 11);
  // Scholle mit Amboss, an der Kette aufgehängt
  pl.line([[16, -84], [12, -40]], 2.4, pl.ink, 'stroke-dasharray="4 2.6"').line([[24, -96], [62, -40]], 2.4, pl.ink, 'stroke-dasharray="4 2.6"');
  const rock: Pt[] = [[-6, -34], [14, -39], [48, -40], [76, -34], [66, -22], [54, -14], [44, 2], [34, -8], [22, -2], [12, -18]]; pl.shape(rock, D, 1.6).hatch(rock.map(([x, y]) => [Math.max(30, x), y] as Pt), { a: 98, s: 2.6, w0: 0.5, w1: 1.6 }); pl.shape([[-6, -34], [14, -39], [48, -40], [76, -34], [44, -29], [16, -29]], '#b7b6c2', 1.2);
  for (const x of [14, 62]) pl.shape(slab(x - 2, x + 2, -34, 26), '#8a7a66', 1); pl.shape([[6, -58], [38, -76], [70, -58], [60, -56], [38, -68], [16, -56]], '#6b6480', 1.3);
  pl.strokes(Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1.02 + i * 0.12), l = i % 2 ? 12 : 16; return [38 + Math.cos(a) * 8, -47 + Math.sin(a) * 5, 38 + Math.cos(a) * l, -47 + Math.sin(a) * l, 1.4, 0.3] as const; }), AMBER); pl.shape([[25, -47], [31, -49], [50, -49], [50, -45], [43, -42], [44, -35], [32, -35], [34, -42], [28, -44]], pl.ink, 0).line([[31, -48.500], [50, -48.500]], 1.6, AMBER);
  // Wolken, aus denen die Kette kommt
  const puff = (x: number, y: number, k: number) => pl.shape(smooth(move([[-34, 6], [-32, -4], [-22, -7], [-16, -15], [-2, -16], [6, -9], [18, -12], [26, -4], [36, -2], [36, 6]], x, y, k)), N, 1.2).line(smooth(move([[-20, 1], [-12, -5], [-2, -3]], x, y, k)), 0.8).line(smooth(move([[10, 0], [18, -4], [26, 1]], x, y, k)), 0.8);
  puff(-62, 4, 0.92); puff(56, 7, 0.7); puff(-6, 11, 1.02);
  return pl.strokes([[-92, 19, -40, 21, 0.2, 1.1], [30, 21, 88, 18, 1.1, 0.2]]);
}

/** Nebelmeer: Pfahldorf, Glockenfels, Wrack und in der Mitte das gestrandete Flaggschiff im Nebel. Steht im Wasser, nicht an Land. */
function mistsea() {
  const pl = new Plate(), W = '#b39a72', R = '#8d929a', D = '#6f7884', C = '#d8cba6', M = '#c9cfcb'; wash(pl, '#3a5a6699', 114, 30, -8, 53);
  const isle = (x: number, y: number, rx: number, ry: number, tint: string, seed: number) => { const p = smooth(oval(x, y, rx, ry, 0, 360, 9).map(([a, b], i) => [a + (noise(seed + i) - 0.5) * 6, b + (noise(seed * 2 + i) - 0.5) * 3] as Pt), true); pl.shape(p, tint, 1.3).hatch(p.map(([a, b]) => [a, Math.max(b, y)] as Pt), { a: 86, s: 2.6, w0: 0.4, w1: 1.2, seed }); };
  // Flaggschiff „Morgenstern“: auf Grund gelaufen, Segel zerrissen
  isle(6, -62, 46, 9, R, 3); const mast = (x: number, h: number, lean: number) => { pl.line([[x, -76], [x + lean, -76 - h]], 2.6).line([[x + lean * 0.5 - 13, -76 - h * 0.55 + 2], [x + lean * 0.5 + 13, -76 - h * 0.55 - 2]], 1.6).line([[x + lean * 0.8 - 9, -76 - h * 0.82 + 1], [x + lean * 0.8 + 9, -76 - h * 0.82 - 1]], 1.4); };
  mast(-14, 62, -7); mast(8, 74, -8); mast(28, 54, -6);
  for (const [x, y, w, h] of [[-19, -108, 22, 22], [2, -114, 25, 27], [24, -103, 20, 18]] as const) { const sail = smooth([[x - w / 2, y], [x + w / 2, y - 2], [x + w * 0.42, y + h * 0.6], [x + w * 0.16, y + h], [x, y + h * 0.72], [x - w * 0.2, y + h * 0.95], [x - w * 0.52, y + h * 0.55]], true); pl.shape(sail, C, 1.1).hatch(sail.map(([a, b]) => [Math.max(a, x + 2), b] as Pt), { a: 82, s: 2.4, w0: 0.3, w1: 0.9 }); }
  const hull: Pt[] = smooth([[-36, -80], [-24, -76], [26, -76], [40, -90], [46, -89], [40, -64], [30, -56], [-24, -56], [-33, -64]], true); pl.shape(hull, W, 1.6).hatch(hull, { a: 4, s: 4.2, w0: 0.5, w1: 1 }).hatch(hull.map(([a, b]) => [Math.max(a, 8), b] as Pt), { a: 88, s: 2.3, w0: 0.6, w1: 1.4 }); for (const x of [-20, -8, 4, 16]) pl.shape(box(x, -71, 5, 4.500), pl.ink, 0);
  pl.line([[2, -150], [2, -158]], 1.2).shape([[2, -158], [15, -155], [2, -151]], '#5c6a86', 0.9);
  // Nebelbänke vor Runas Insel
  for (const [x, y, w] of [[-34, -52, 74], [34, -50, 80], [-4, -58, 56]] as const) pl.shape(smooth([[x - w / 2, y], [x - w * 0.3, y - 6], [x - w * 0.08, y - 3], [x + w * 0.12, y - 8], [x + w * 0.34, y - 3], [x + w / 2, y], [x + w * 0.2, y + 4], [x - w * 0.22, y + 4]], true), M, 0.8);
  // Heringsholm: Häuser auf Pfählen, eins hat Licht
  isle(-66, -12, 38, 10, '#9aa078', 11); for (const [x, y, k, lit] of [[-90, -20, 0.8, 0], [-48, -22, 0.85, 0], [-69, -13, 1.05, 1]] as const) {
    for (const dx of [-10, -3, 4, 11]) pl.line([[x + dx * k, y], [x + dx * k, y + 13 * k]], 1.6); pl.shape(box(x - 12 * k, y - 15 * k, 25 * k, 15 * k), W, 1.3).hatch(box(x + 2 * k, y - 15 * k, 11 * k, 15 * k), { a: 90, s: 2.2, w0: 0.6, w1: 1.1 }); const roof: Pt[] = [[x - 16 * k, y - 14 * k], [x - 8 * k, y - 28 * k], [x + 10 * k, y - 28 * k], [x + 17 * k, y - 14 * k]]; pl.shape(roof, '#77705f', 1.3).hatch(roof, { a: 74, s: 2.4, w0: 0.5, w1: 1.2 }); pl.shape(box(x - 6 * k, y - 11 * k, 5 * k, 5 * k), lit ? AMBER : pl.ink, 0.8); }
  // Glockenriff: Felsnadeln und der Turm
  const crag: Pt[] = [[40, -8], [48, -30], [55, -36], [60, -56], [74, -58], [82, -34], [90, -40], [97, -10], [86, 0], [54, 2]]; pl.shape(crag, R, 1.6).hatch([[70, -57], [74, -58], [82, -34], [90, -40], [97, -10], [86, 0], [66, 0]], { a: 70, s: 2.5, w0: 0.6, w1: 1.6 }).hatch(crag, { a: 104, s: 6, w0: 0.3, w1: 0.9, loose: 0.6 });
  block(pl, [[60, -56], [61, -88], [75, -88], [76, -57]], '#b9b6a6', { dense: 2, seed: 5 }); pl.shape(box(61, -103, 14, 15), pl.ink, 1).shape(smooth([[65, -91], [66, -98], [68, -100], [70, -98], [71, -91]], true), CORONA, 0.9).shape([[57, -102], [68, -118], [79, -102]], D, 1.3).line([[61, -88], [61, -103]], 1.8).line([[75, -88], [75, -103]], 1.8);
  // Wrackstrand: Spanten im Sand
  isle(20, 8, 36, 8, C, 23); pl.line(smooth([[-8, 5], [14, 8], [46, 3]]), 3.2).line(smooth([[-8, 5], [14, 8], [46, 3]]), 1.6, W); for (let i = 0; i < 7; i++) { const x = -4 + i * 7.6, h = 15 + Math.sin((i / 6) * Math.PI) * 9; pl.line(smooth([[x, 6], [x - 5, 6 - h * 0.6], [x - 1, 6 - h]]), 3).line(smooth([[x, 6], [x - 5, 6 - h * 0.6], [x - 1, 6 - h]]), 1.4, W); }
  // Signalfeuer und das kleine Boot davor
  for (const [x, y, k] of [[-34, -16, 1], [48, -12, 0.8]] as const) { pl.line([[x - 6 * k, y + 5], [x + 5 * k, y - 1]], 2).line([[x + 6 * k, y + 5], [x - 5 * k, y - 1]], 2).shape(move(smooth([[-5, 1], [-6, -7], [-2, -12], [-1, -19], [3, -11], [6, -6], [4, 1]], true), x, y, k), EMBER, 1).shape(move(smooth([[-2, 1], [-2, -5], [1, -9], [3, -3], [2, 1]], true), x, y, k), '#ffd58a', 0); }
  pl.shape(smooth([[-52, 17], [-43, 25], [-22, 25], [-12, 16], [-31, 19]], true), W, 1.4).line([[-40, 17], [-52, 28]], 1.4).line([[-24, 17], [-14, 28]], 1.4); for (const x of [-37, -28]) pl.shape(oval(x, 13, 2.6), pl.ink, 0).shape([[x - 3.5, 21], [x - 2.5, 15], [x + 2.5, 15], [x + 3.5, 21]], pl.ink, 0);
  return ripples(pl, 0, 24, 170, 3, 4, 7);
}

/** Apfelbaum: runde Krone mit Licht von links und reifen Äpfeln */
export function appleTree(pl: Plate, x: number, y: number, h: number, tint: string, seed = 1): Plate {
  const r = h * 0.36, cy = y - h * 0.62, crown = smooth(oval(x, cy, r, r * 0.88, 0, 360, 9).map(([a, b], i) => [x + (a - x) * (0.88 + noise(seed + i) * 0.24), cy + (b - cy) * (0.88 + noise(seed + i * 3) * 0.22)] as Pt), true);
  pl.line([[x, y], [x - h * 0.02, y - h * 0.34]], h * 0.085).shape(crown, tint, 1.1).hatch(crown.map(([a, b]) => [Math.max(a, x - r * 0.1), b] as Pt), { a: 58, s: Math.max(1.8, h * 0.06), w0: 0.4, w1: 1.1, seed });
  for (const [a, b] of [[-0.5, -0.2], [0.1, 0.35], [-0.2, 0.45], [0.35, -0.3]] as const) pl.shape(oval(x + a * r, cy + b * r, h * 0.045), CORONA, 0.6); return pl;
}
/** Land im Morgen: Die Sonne geht hinter dem Sommerhaus auf, die Läden stehen offen, auf der Bleiche hängen noch Leintücher */
function morningland() {
  const pl = new Plate(), WALL = '#dccfa8', ROOF = '#94664f', SAGE = '#a5ac74', FIELD = '#cdb468', LINEN = '#efe6cd', GLASS = '#b9cbc4', BLUE = '#7f94a0'; wash(pl, '#8f8a4a55', 106, 28, -2, 47);
  // Sonne über dem Hügelkamm
  const rays: [number, number, number, number, number, number][] = []; for (let i = 0; i <= 22; i++) { const a = Math.PI * (1.03 + (i / 22) * 0.94), l = i % 2 ? 54 : 72 - noise(i) * 8; rays.push([34 + Math.cos(a) * 34, -68 + Math.sin(a) * 34, 34 + Math.cos(a) * l, -68 + Math.sin(a) * l, 3, 0.3]); }
  pl.strokes(rays.map(([a, b, c, d, w, e]) => [a, b, c, d, w + 1.5, e + 0.4] as const)).strokes(rays, CORONA).shape(oval(34, -68, 28), CORONA, 1.5).shape(oval(34, -68, 21), '#ffd58a', 0);
  const far = smooth([[-100, -34], [-82, -56], [-56, -66], [-28, -58], [0, -66], [30, -72], [58, -64], [80, -54], [100, -34]]); pl.shape([...far, [100, -4], [-100, -4]], '#b7b48a', 1.4).hatch([...far.filter(([x]) => x > 20), [100, -20], [20, -20]], { a: 50, s: 4, w0: 0.3, w1: 1, loose: 0.4 });
  // Felder am Hang, zum Haus hin gefurcht
  const slope: Pt[] = [...smooth([[-104, -8], [-88, -32], [-62, -42], [-40, -36]]), [-40, -4], [-104, 4]]; pl.shape(slope, FIELD, 1.3); for (let i = 0; i < 7; i++) pl.line(smooth([[-98 + i * 9, -1], [-88 + i * 7, -20], [-76 + i * 5, -37]]), 0.9);
  const right: Pt[] = [[62, -4], ...smooth([[62, -30], [78, -38], [94, -28], [104, -6]]), [104, 4]]; pl.shape(right, SAGE, 1.3).hatch(right, { a: 20, s: 3.6, w0: 0.3, w1: 0.9, loose: 0.4 });
  for (const [x, y, h, s] of [[-84, -24, 20, 3], [84, -24, 24, 5], [97, -12, 22, 7]] as const) appleTree(pl, x, y, h, SAGE, s);
  // Sommerhaus: langer Bau mit Walmdach, Mittelgiebel und weit offenen Läden
  block(pl, slab(-54, 30, 2, 42), WALL, { dense: 3, seed: 3 }); for (const x of [-34, 16]) pl.shape(box(x, -78, 6, 16), WALL, 1.1).shape(box(x - 1.5, -80, 9, 3), pl.ink, 0);
  const roof: Pt[] = [[-62, -38], [-44, -67], [20, -67], [38, -38]]; pl.shape(roof, ROOF, 1.6).hatch([[-12, -67], [20, -67], [38, -38], [-12, -38]], { a: 74, s: 2.4, w0: 0.5, w1: 1.4 }).hatch(roof, { a: 0, s: 5, w0: 0.3, w1: 0.8, loose: 0.5 });
  pl.shape([[-26, 2], [-26, -44], [-12, -62], [2, -44], [2, 2]], WALL, 1.5).hatch([[-12, -60], [2, -44], [2, 2], [-10, 2]], { a: 90, s: 2.8, w0: 0.4, w1: 1.1 }).line([[-29, -42], [-12, -64], [5, -42]], 2.6).shape(oval(-12, -46, 3.4), '#ffd58a', 1);
  for (const [x, y] of [[-44, -29], [-34, -29], [12, -29], [22, -29], [-44, -11], [-34, -11], [12, -11], [22, -11], [-19, -30], [-5, -30]] as const) { pl.shape(box(x - 2.2, y, 4.4, 9), '#ffd58a', 0.9); for (const s of [-1, 1]) pl.shape([[x + s * 2.4, y - 0.4], [x + s * 4.7, y - 1.6], [x + s * 4.7, y + 10.4], [x + s * 2.4, y + 9.4]], BLUE, 0.7); }
  pl.shape([...oval(-12, -10, 5, 6, 180, 360, 9), [-7, 2], [-17, 2]], pl.ink, 0).shape(slab(-21, -3, 5, 3), WALL, 1);
  // Wintergarten aus Glas
  const glass: Pt[] = [[30, 2], [30, -26], ...smooth([[30, -26], [36, -38], [47, -42], [58, -38], [64, -26]]), [64, 2]]; pl.shape(glass, GLASS, 1.6); for (const x of [38.5, 47, 55.5]) pl.line([[x, 2], [x, -26], [47 + (x - 47) * 0.5, -41]], 1); pl.line([[30, -26], [64, -26]], 1.4).line([[30, -12], [64, -12]], 0.8).shape([[33, -2], [33, -24], [37, -24], [37, -8]], '#ffd58a', 0).shape([[49, -28], [54, -28], [51, -38], [48.500, -39]], '#ffd58a', 0);
  // Garten: Hecke, Weg und Bach
  pl.shape(smooth([[-104, 6], [-70, 0], [-20, 4], [40, 2], [104, 5], [94, 20], [50, 26], [-10, 29], [-70, 25]], true), SAGE, 0).line(smooth([[-12, 5], [-10, 12], [-2, 18], [4, 27]]), 7).line(smooth([[-12, 5], [-10, 12], [-2, 18], [4, 27]]), 4.8, WALL);
  for (const x of [-54, -44, -34, 12, 22, 32]) pl.shape(smooth([[x - 6, 8], [x - 5, 2], [x, 0], [x + 5, 2], [x + 6, 8]]), SAGE, 1).hatch([[x, 2], [x + 5, 2], [x + 6, 8], [x, 8]], { a: 60, s: 1.8, w0: 0.3, w1: 0.9 });
  const brook = smooth([[104, 9], [82, 10], [70, 16], [52, 18], [38, 26]]); pl.line(brook, 6.4).line(brook, 4.2, '#7fa3a3');
  // Bleiche: Leine mit Tüchern, eines liegt schon im Gras
  for (const x of [-92, -58, -24]) pl.line([[x, 24], [x, -2]], 2); for (const x0 of [-92, -58]) pl.line(smooth([[x0, -1], [x0 + 17, 3], [x0 + 34, -1]]), 1);
  for (const [x, w, h] of [[-87, 12, 17], [-73, 11, 15], [-53, 13, 18]] as const) { const c: Pt[] = [[x, 1], [x + w, 1.6], ...smooth([[x + w + 1, h * 0.6], [x + w - 1, h]]), [x + w * 0.6, h - 1.5], [x + w * 0.3, h + 0.5], [x - 0.5, h - 1]]; pl.shape(c, LINEN, 1.1).hatch(c, { a: 90, s: 3, w0: 0.2, w1: 0.8, loose: 0.4, seed: x }); }
  pl.shape(smooth([[-38, 24], [-33, 18], [-25, 20], [-18, 18], [-12, 24], [-22, 27], [-32, 27]], true), LINEN, 1.1).line(smooth([[-32, 23], [-26, 22], [-19, 24]]), 0.7);
  for (const [x, y, h, s] of [[72, 8, 30, 11], [92, 16, 34, 13]] as const) appleTree(pl, x, y, h, SAGE, s);
  return pl.strokes([[-104, 27, -50, 31, 0.2, 1.2], [44, 30, 98, 25, 1.2, 0.2], [-14, 32, 36, 32, 0.2, 0.9]]);
}

/** Unterstadt: Schnitt durch die Erde. Oben die Trümmer von Valtheris, darunter Gewölbe mit Kerzen und die verschlossene Kellertür */
function undercity() {
  const pl = new Plate(), S = '#b08f72', E = '#7c5c44', V = '#c9a887', T = '#6b4c38'; wash(pl, '#4a302455', 84, 26, -4, 53);
  // Erdblock mit abgetreppter Kante
  const earth: Pt[] = [[-84, 8], [-86, -44], [-78, -74], [-60, -84], [-30, -80], [0, -85], [34, -80], [62, -84], [80, -72], [87, -42], [84, 8]]; pl.shape(earth, E, 1.7).hatch(earth, { a: 100, s: 4.6, w0: 0.4, w1: 1.3, loose: 0.5 }).hatch([[40, -82], [80, -72], [87, -42], [84, 8], [48, 8]], { a: 62, s: 2.8, w0: 0.6, w1: 1.6 });
  // Stadtreste darüber
  for (const [x, w, h, k] of [[-58, 16, 30, 3], [-34, 12, 18, 5], [40, 18, 36, 7], [64, 12, 20, 9]] as const) { block(pl, slab(x - w / 2, x + w / 2, -80, h), S, { dense: 2, seed: k }); pl.shape([[x - w / 2, -80 - h], [x - w / 4, -86 - h], [x, -78 - h], [x + w / 4, -84 - h], [x + w / 2, -80 - h]], S, 1.1); }
  // Drei Gewölbe
  const vault = (x: number, y: number, w: number, h: number) => { const v: Pt[] = [...oval(x, y - h + w / 2, w / 2, w / 2, 180, 360, 12), [x + w / 2, y], [x - w / 2, y]]; pl.shape(v.map(([a, b]) => [x + (a - x) * 1.16, y + (b - y) * 1.1 + 1] as Pt), V, 1.4).shape(v, pl.ink, 0); };
  vault(-52, -8, 34, 44); vault(52, -8, 34, 44); vault(0, 4, 48, 66);
  // Treppe von oben, links hinunter
  for (let i = 0; i < 6; i++) pl.line([[-22 - i * 5, -72 + i * 6.4], [-27 - i * 5, -72 + i * 6.4], [-27 - i * 5, -65.6 + i * 6.4]], 1.5, V);
  // Die Kellertür: Bohlen, Bänder, ein Schlüsselloch, durch das Licht fällt
  const door: Pt[] = [...oval(0, -36, 16, 16, 180, 360, 12), [16, 4], [-16, 4]]; pl.shape(door, T, 1.5).hatch(door, { a: 90, s: 5.2, w0: 0.8, w1: 1.2 }); for (const y of [-34, -10]) pl.line([[-15, y], [15, y]], 2.6, '#b48c46'); const hole: Pt[] = [...oval(8, -20, 2.4), [9.6, -13], [6.4, -13]];
  pl.strokes(Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return [8 + Math.cos(a) * 5, -18 + Math.sin(a) * 5, 8 + Math.cos(a) * 10, -18 + Math.sin(a) * 10, 1.3, 0.3] as const; }), AMBER).shape(hole, AMBER, 0.9);
  // Kerzen in den Seitengewölben, davor je eine stille Gestalt
  for (const [x, y] of [[-60, -12], [-50, -14], [44, -12], [55, -15], [61, -11]] as const) pl.line([[x, y], [x, y - 7]], 2.2, V).shape(smooth([[x - 1.6, y - 8], [x, y - 14], [x + 1.6, y - 8]], true), AMBER, 0.6);
  for (const [x, k] of [[-43, 1], [49, -1]] as const) pl.shape(smooth([[x - 4, -8], [x - 3.4, -20], [x + k, -27], [x + 3.4, -20], [x + 4, -8]]), '#8d7a68', 1);
  return pl.strokes([[-92, 12, -30, 15, 0.2, 1.2], [34, 15, 92, 12, 1.2, 0.2], [-26, 18, 26, 18, 0.2, 0.9]]);
}

/** Zuflucht: Hof mit Feuer, kleiner als die Regionen */
function hub() {
  const pl = new Plate(), S = '#cbb88c'; wash(pl, '#a0703a55', 60, 20, -2, 31);
  pl.shape([[-46, 4], [-46, -26], [-38, -34], [-30, -24], [-30, 4]], S, 1.4).hatch([[-38, -32], [-30, -24], [-30, 4], [-38, 4]], { a: 90, s: 2.2 });
  pl.shape([[14, 4], [14, -24], [32, -44], [50, -24], [50, 4]], S, 1.4).hatch([[32, -42], [50, -24], [50, 4], [34, 4]], { a: 90, s: 2.4, w1: 1.4 }).line([[10, -20], [32, -45], [54, -20]], 2.6).shape([...oval(26, -10, 4, 5, 180, 360, 8), [30, 4], [22, 4]], pl.ink, 0);
  const flame = smooth([[-9, 2], [-12, -10], [-5, -18], [-5, -30], [3, -20], [5, -26], [10, -12], [7, 2]], true); pl.shape(flame, EMBER, 1.3).shape(move(flame, 0, 1, 0.55), '#ffd58a', 0).line([[-14, 5], [10, 0]], 3).line([[-10, 0], [13, 5]], 3);
  pl.line(smooth([[-1, -34], [-7, -46], [2, -56], [-4, -68], [6, -80]]), 1.1).line(smooth([[4, -36], [0, -47], [8, -57], [3, -68]]), 0.8); return pl.strokes([[-60, 8, 0, 11, 0.2, 1.2], [0, 11, 60, 8, 1.2, 0.2]]);
}

/** Wüste am Leuchtturm: der Turm auf der Düne, sein Strahl nach rechts, davor ein halb verwehter Bogen */
function lightsands() {
  const pl = new Plate(), S = '#cdb88e', D = '#d8c08c', M = '#b98d3e'; wash(pl, '#3b4a6a55', 96, 28, -6, 53);
  // Der Strahl liegt hinter allem
  pl.shape([[0, -112], [104, -138], [104, -96]], CORONA, 0).strokes([[8, -112, 104, -132, 1.4, 0.3], [8, -111, 104, -117, 0.9, 0.2], [8, -110, 104, -102, 1.2, 0.3]]);
  // ferne Düne, Turm mit Laternenhaus, nahe Düne
  const far = smooth([[-104, 2], [-70, -16], [-38, -8], [0, -22], [40, -10], [76, -18], [104, 2]]); pl.shape([...far, [104, 8], [-104, 8]], '#b8a27a', 1.2);
  block(pl, [[-13, -14], [-8, -96], [8, -96], [13, -14]], S, { dense: 2.2, seed: 7 }); for (const y of [-34, -56, -78]) pl.shape(box(-1.6, y - 5, 3.2, 7), pl.ink, 0);
  pl.shape(slab(-12, 12, -96, 4), M, 1.2).shape(slab(-7, 7, -100, 17), CORONA, 1.3).line([[0, -100], [0, -117]], 1).shape([[-10, -117], [0, -130], [10, -117]], M, 1.3).line([[0, -130], [0, -138]], 1.4);
  const near = smooth([[-108, 12], [-74, -6], [-40, 6], [-6, -8], [34, 8], [70, -4], [108, 12]]); pl.shape([...near, [90, 24], [0, 30], [-90, 24]], D, 1.5).hatch([...near.filter(([x]) => x > -6), [108, 14], [20, 22]], { a: 14, s: 3.2, w0: 0.3, w1: 1.1 });
  // Windsteine werfen ihren Schatten vom Turm weg
  for (const [x, y, h] of [[-62, 8, 30], [48, 10, 24], [78, 14, 34]] as const) { block(pl, [[x - 6, y], [x - 5, y - h * 0.8], [x + 1, y - h], [x + 6, y - h * 0.7], [x + 7, y]], S, { dense: 1.8, seed: x }); pl.strokes([[x, y + 1, x + Math.sign(x) * 26, y + 5, 3, 0.4]]); }
  return ripples(pl, 0, 24, 120, 2, 4, 9);
}

const DRAW: Record<RegionId, () => Plate> = { hub, woods, valtheris, sanctum, ashlands, citadel, frostcrown, lightsands, skychain, mistsea, morningland, undercity };
const cache = new Map<RegionId, Plate>();
/** Zeichnung einer Region; einmal berechnet, dann wiederverwendet. */
export function vignette(id: RegionId): Plate { let p = cache.get(id); if (!p) cache.set(id, (p = (PICTURES.get(id) ?? DRAW[id] ?? woods)())); return p; }
/** Bilder eigener Gebiete aus dem Inhaltspaket */ const PICTURES = new Map<string, () => Plate>();
/** `like`: Zeichnung dieses Gebiets; `src`: eigenes Bild als Daten-Adresse, in einem gestochenen Rahmen. null = wieder fort */
export function setPicture(id: string, o: { like: RegionId; src?: string } | null): void {
  cache.delete(id as RegionId); if (!o) { PICTURES.delete(id); return; } const { like, src } = o; PICTURES.set(id, () => { if (!src) return DRAW[like](); const pl = new Plate(); return pl.shape(box(-100, -130, 200, 134), pl.paper, 3).raw(`<image href="${src.replace(/["<>&]/g, '')}" x="-95" y="-125" width="190" height="124" preserveAspectRatio="xMidYMid slice"/>`).line([[-95, -125], [95, -125], [95, -1], [-95, -1], [-95, -125]], 1.4); });
}
const GLOWING = new Set([EMBER, SOUL, CORONA, AMBER, RIFT, '#ffd58a']);
/** Umkehrung für dunkle Tafeln: Tusche wird zur hellen Stichlinie, Farbflächen sinken in die Nacht, Leuchtendes bleibt. */
export const nightInk = (svg: string) => svg.replace(/#([0-9a-f]{6})([0-9a-f]{2})?/g, (all, c: string, a = '') => {
  if (all === INK) return '#d3c094'; if (GLOWING.has(all)) return all;
  const night = [29, 25, 40]; return '#' + [0, 2, 4].map((i, k) => Math.round(parseInt(c.slice(i, i + 2), 16) * 0.36 + night[k]! * 0.5).toString(16).padStart(2, '0')).join('') + a;
});
/** Eigenständiges Bild für Kopfzeilen und Listen; `night` für dunkle Tafeln */
export const vignetteSvg = (id: RegionId, night = false) => `<svg class="vig" viewBox="-116 -178 232 222" aria-hidden="true">${night ? nightInk(vignette(id).svg) : vignette(id).svg}</svg>`;
