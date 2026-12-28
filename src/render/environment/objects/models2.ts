import { rise, spread, type Move } from '../../core/move';
import { SURF, type Paint } from '../../geo/Geo';
import { box, ico, lathe, Part, plate, rock, tube, type V3 } from '../../geo/Part';
import { noise3 } from '../../core/noise';
import { blends, ExtraDefs } from '../../props';
import { heap } from '../../props/desertKit';
import { frostFern, ICE, mound, snow, snowy } from '../../props/frost';
import { relight } from '../../props/stonework';
import type { Kit, PropDef } from '../../props/kit';
import { arc, carving, gem, glassFacets, horn, lanternBody, sagChain, shard } from '../../props/magicKit';

/** Modelle: Rohstoffe (Sockel + abbaubarer Teil), Zerbrechliches, Geheimwände, verhüllte Gestalten. */
const add = (name: string, n: number, build: PropDef['build']) => { ExtraDefs[name] = { n, build }; };
const pol = (a: number, r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r];
const iron = (k: Kit, o: Partial<Paint> = {}) => k.metal({ c: '#6d7382', edge: 0.9, ...o }), gold = (k: Kit) => k.metal({ c: '#d8a648', lo: '#4a3214', vivid: true, edge: 0.9 });
const ringStones = (k: Kit, n: number, r: number, s: number, o: Partial<Paint> = {}) => { for (let i = 0; i < n; i++) k.add(rock(s * k.rnd(0.8, 1.25), s * k.rnd(0.6, 0.95), s * k.rnd(0.8, 1.1), i + n, 1).move(...pol((i / n) * 6.283 + k.rnd(-0.2, 0.2), r * k.rnd(0.9, 1.15), 0.02)), k.rock(o)); };

// ---- Mondholz: silbriger Stubben, daraus bläulich geäderte Schösslinge
add('r_moonwood', 1, (k) => { const b = k.bark({ c: '#9aa6b8', lo: '#2b3345', topAmt: 0.25 }); k.add(lathe([[0.5, -0.05], [0.4, 0.14], [0.36, 0.42]], 10, 0.1).map((x, y, z) => [x, y > 0.3 ? y + noise3(x * 5, 1, z * 5, 3) * 0.28 : y, z]), b); for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.2; k.add(tube([pol(a, 0.28, 0.3), pol(a + 0.1, 0.55, 0.1), pol(a + 0.3, 0.95, -0.08)], [0.14, 0.1, 0.03], 6, 0.2, i), b); } });
add('r_moonwood_x', 1, (k) => { const b = k.bark({ c: '#c4d2e4', lo: '#40506e', topAmt: 0 }), g = '#8fdcff'; for (let i = 0; i < 4; i++) { const a = i * 1.7, d = i ? 0.2 : 0, h = i ? k.rnd(1.0, 1.35) : 1.9, p: V3[] = []; for (let j = 0; j <= 5; j++) { const t = j / 5; p.push([Math.sin(a) * (d + t * t * (i ? 0.62 : 0.12)) + Math.sin(t * 6 + i) * 0.05, 0.3 + t * h, Math.cos(a) * (d + t * t * (i ? 0.62 : 0.12)) + Math.cos(t * 5 + i) * 0.05]); } k.add(tube(p, [0.12, 0.1, 0.085, 0.065, 0.045, 0.01], 6, 0.12, i), b); k.add(tube(p.slice(0, 5).map(([x, y, z], j) => [x + Math.sin(a + j) * 0.075, y, z + Math.cos(a + j) * 0.075] as V3), [0.03, 0.034, 0.03, 0.024, 0.01], 4), k.glow(g, 0.9, { move: rise(0.7, 0.6, 0.55, i * 0.27) }));
  const L = new Part(); for (let q = 0; q < 7; q++) { const at = p[Math.min(5, 2 + (q >> 1))]!, an = q * 2.4 + i; const l = plate([[0, 0], [0.09, 0.12], [0.07, 0.26], [0, 0.36], [-0.07, 0.26], [-0.09, 0.12]], 0.014, 0.004); L.add(l.rotX(0.9 + (q % 3) * 0.3).rotY(an).move(at[0], at[1], at[2])); } k.add(L, { c: '#a8dcff', lo: '#4a86c8', vivid: true, glow: 0.34, vary: 0.4, noAo: true, move: { kind: 'canopy', a: (x, y, z) => 0.03 * Math.min(1, Math.hypot(x, z) * 2), ph: i * 0.2 } }); } k.sparks(3, 0, 1.2, 0, { r: 0.55, h: 1, c: '#bfeaff', slow: true }); });
// ---- Valtherit: angebrochener Erzblock. Dunkler Schiefer mit violettgrauen Bändern, zur Vorderseite in Stufen abgebaut, eine helle Metallader läuft die Stufen hinab; Spitzhacke im Sockel, Keile im Riss
/** gebrochene Platte: unrunder Umriss, vorn bei z = cut glatt abgeschlagen */
const ledge = (r: number, y0: number, y1: number, cut: number, seed: number, sides = 9) => lathe([[r * 0.97, y0], [r, y0 + 0.03], [r * 0.99, y1 - 0.05], [r * 0.92, y1], [0, y1]], sides, 0, false).map((x, y, z) => { const a = Math.atan2(x, z), q = 0.8 + noise3(Math.sin(a) * 1.7 + 5, seed, Math.cos(a) * 1.7 + 5, 2) * 0.42; return [x * q * 1.12, y, Math.min(z * q, cut - (y > y1 - 0.02 ? 0.04 : 0) + x * Math.sin(seed * 2.1) * 0.34)]; });
const ORE = [[0.76, 0, 0.3, 0.7], [0.67, 0.38, 0.62, 0.36], [0.6, 0.7, 0.96, 0.1], [0.5, 1.04, 1.32, -0.12]] as const, oreTilt = (p: Part) => p.rotZ(-0.1).rotX(0.07);
const oreRock = (k: Kit, i: number) => k.rock({ c: i % 2 ? '#625c70' : '#57516a', lo: '#1c1828', topAmt: 0, edge: 0.9, vary: 0.12 }), oreVein: Paint = { c: '#f0e4c4', lo: '#a89a86', surf: SURF.metal, gloss: 0.9, vary: 0.1, edge: 0.6, noAo: true, vivid: true, glow: 0.42, move: { kind: 'shine', a: 0.8, d: 0.6, ph: (x, y, z) => -y * 0.6 + (x + z) * 0.25 } };
add('r_valtherite', 1, (k) => {
  const [r, a, b, c] = ORE[0]; k.add(ledge(r, a - 0.05, b, c, 3), oreRock(k, 0)); for (let i = 0; i < 5; i++) { const w = [0.55, 1.15, 2.2, 3.9, 5.4][i]!, s = [0.2, 0.15, 0.24, 0.26, 0.17][i]!; k.add(rock(s * 1.2, s, s, i + 3, 1).move(...pol(w, 0.92, s * 0.25)), i % 2 ? k.rock() : oreRock(k, i)); }
  // Spitzhacke: eine Spitze steckt im Absatz, der Stiel ragt nach vorn heraus
  const m = iron(k, { c: '#aab0bc' }), P = (p: Part) => p.rotZ(0.8).scale(1.4).rotX(0.4).rotY(0.62).move(0.3, 0.73, 0.51); k.add(P(tube([[0, 0.36, -0.1], [0, 0.2, 0.02], [0, 0, 0.06], [0, -0.2, 0.02], [0, -0.38, -0.1]], [0.012, 0.05, 0.065, 0.05, 0.012], 5)), m); k.add(P(box(0.13, 0.17, 0.15, 0.02).move(0, -0.085, 0.05)), m); k.add(P(tube([[0, 0, -0.06], [0.01, 0.01, 0.5], [0, -0.02, 1.0]], [0.034, 0.03, 0.04], 6)), k.wood({ c: '#a07c50' }));
});
add('r_valtherite_x', 1, (k) => {
  for (let i = 1; i < 4; i++) { const [r, a, b, c] = ORE[i]!; k.add(oreTilt(ledge(r, a, b, c, 3 + i)), oreRock(k, i)); k.add(oreTilt(ledge(r * 1.0, a - 0.09, a + 0.015, c + 0.05, 3 + i)), { c: '#a79ac8', lo: '#6c5f90', surf: SURF.metal, vivid: true, vary: 0.08, edge: 0.6 }); }
  // Ader: über die Kuppe und jede Stufe hinab, Seitenast nach rechts
  const vein = (p: V3[], w: number) => k.add(oreTilt(tube(p, p.map((_, i) => w * (i === 0 || i === p.length - 1 ? 0.25 : 0.8 + (i % 3) * 0.22)), 4)), oreVein);
  vein([[-0.28, 1.28, -0.46], [-0.1, 1.325, -0.32], [-0.16, 1.32, -0.16], [-0.12, 0.97, -0.12], [0.03, 0.965, 0.07], [0.06, 0.63, 0.12], [-0.1, 0.625, 0.3], [-0.08, 0.32, 0.4]], 0.062); vein([[-0.1, 1.325, -0.32], [0.14, 1.325, -0.36], [0.28, 1.32, -0.22], [0.36, 1.06, -0.14]], 0.045); vein([[-0.62, 0.55, 0.0], [-0.36, 0.63, 0.22], [-0.1, 0.63, 0.28]], 0.035);
  // Keile in der obersten Platte
  for (const [x, z, t] of [[-0.34, -0.3, 0.14], [0.12, -0.24, -0.1]] as const) k.add(oreTilt(box(0.09, 0.24, 0.06, 0.012).taper(0, 0.24, 0.6, 1.25).rotZ(t).move(x, 1.25, z)), iron(k, { c: '#aab0bc' }));
});
// ---- Gezeitenperle: geöffnete Riesenmuschel
const shell = (s: number, top: boolean): Part => { const p = new Part(), n = 14, m = 5; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const t = j / m, a = (i / n - 0.5) * 2.7, rib = 1 + (i % 2 ? 0.07 : -0.03) * t, r = 0.12 + t * 0.78 * rib; p.vert(Math.sin(a) * r * s, (Math.sin(t * 2.5) * 0.3 + (i % 2 ? 0.03 : 0) * t) * s * (top ? 1 : -0.8), (Math.cos(a) * r - 0.1) * s); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; top ? p.quad(a, a + n + 1, a + n + 2, a + 1) : p.quad(a, a + 1, a + n + 2, a + n + 1); } return p.autoUV(); };
add('r_tidepearl', 1, (k) => { const c: Paint = { c: '#e2b4bc', lo: '#8a7a94', vary: 0.12, edge: 0.7, noAo: true, vivid: true, y0: 0, y1: 0.8 }, inn: Paint = { c: '#f8e6ea', lo: '#c8d8e0', vary: 0.06, noAo: true }; k.add(shell(1, false).move(0, 0.32, 0), c); k.add(shell(0.93, false).move(0, 0.36, 0.01), inn); k.add(shell(1, true).rotX(-1.15).move(0, 0.3, -0.12), c); k.add(shell(0.93, true).rotX(-1.15).move(0, 0.3, -0.08), inn); ringStones(k, 6, 0.75, 0.25); for (let i = 0; i < 3; i++) k.branch(pol(2.4 + i * 0.7, 0.75, 0), [0, 1, 0], 0.4, 0.07, 1, { c: '#c2a468', lo: '#4a3c2a', vivid: true, vary: 0.1 }, { gnarl: 0.8, up: 0.4, split: 2, sides: 5 }); });
add('r_tidepearl_x', 1, (k) => { k.add(ico(0.25, 2).move(0, 0.42, 0.28), { ...k.glow('#a8f0dc', 0.54), smooth: true, move: { kind: 'shine', a: 0.2, d: 0.5, ph: (_x, _y, _z, nx, ny) => nx * 0.3 + ny * 0.25 } }); k.add(ico(0.1, 1).move(-0.1, 0.52, 0.45), k.glow('#ffffff', 0.8, { move: { kind: 'shine', a: 0.25, d: 0.5, ph: 0.4 } })); for (const [x, z] of [[-0.34, 0.42], [0.36, 0.36]] as const) k.add(ico(0.09, 1).move(x, 0.3, z), k.glow('#8ff0dc', 0.62)); });
// ---- Glutglas: erstarrte Glaswelle mit glühenden Klingen
add('r_emberglass', 1, (k) => { ringStones(k, 8, 0.62, 0.32, { c: '#4d423f', lo: '#120c0b' }); k.add(lathe([[0.55, 0.08], [0.3, 0.16], [0, 0.18]], 9), k.glow('#ff6a1e', 0.62, { flicker: true, move: spread(0.28, 0.6, 0, 0, 1.4) })); k.sparks(5, 0, 0.35, 0, { r: 0.4, h: 1.2, c: '#ffb548' }); });
add('r_emberglass_x', 1, (k) => { const f = gem('#ffe0a0', '#ff7a1e', '#a8240c', 1.25), d = glassFacets('#84706a', '#1a1210'); for (let i = 0; i < 8; i++) { const a = i * 0.785, h = i % 3 === 0 ? 1.3 : k.rnd(0.55, 0.9); shard(k, h, 0.19, i % 4 === 3 ? d : f, { x: Math.sin(a) * 0.28, y: 0.08, z: Math.cos(a) * 0.28, tilt: 0.25 + (i % 3) * 0.16, dir: a, sides: 5, sh: 0.4, flat: 0.45 }); } });
// ---- Leerenkern: schwarzer Krallenkorb um eine schwebende Kugel
add('r_voidcore', 1, (k) => { ringStones(k, 7, 0.68, 0.3); const f: Paint = { c: '#5c5378', lo: '#120c20', vary: 0.12, edge: 0.8 }; for (let i = 0; i < 5; i++) { const a = i * 1.257; k.add(tube([pol(a, 0.5, -0.05), pol(a, 0.72, 0.45), pol(a + 0.15, 0.68, 0.95), pol(a + 0.3, 0.4, 1.4), pol(a + 0.4, 0.14, 1.62)], [0.17, 0.14, 0.11, 0.07, 0.01], 5, 0.15, i), f); } });
add('r_voidcore_x', 1, (k) => { shard(k, 0.42, 0.34, gem('#f2dcff', '#9a35f5', '#2a0c60', 1.3), { y: 0.74, under: 0.9, sides: 7, sh: 0.3 }); for (let i = 0; i < 6; i++) { const a = i * 1.047; k.moving({ kind: 'turn', at: [0, 0], d: 0.4, a: 0.05, ph: i * 0.29 }, () => shard(k, 0.17, 0.055, glassFacets('#8a76a6', '#1a0f30'), { x: Math.sin(a) * 0.46, y: 0.78 + (i % 2) * 0.18, z: Math.cos(a) * 0.46, under: 0.8, sides: 4 })); } });

// ---- Wintersilber: gediegenes Silber, das wie eine Eisblume aus gefrorenem Fels wächst
const SILVER: Paint = { c: '#eef3f8', lo: '#8494ac', surf: SURF.metal, gloss: 0.9, vary: 0.08, edge: 0.9, noAo: true, glow: 0.44, move: { kind: 'shine', a: 0.75, d: 0.55, ph: (x, y, z) => y * 0.5 + (x + z) * 0.25 } };
add('r_wintersilver', 1, (k) => {
  const r = snowy(k.rock({ c: '#6f7c94', lo: '#2c3450', topAmt: 0 }), 0.9); for (let i = 0; i < 7; i++) { const s = 0.3 * k.rnd(0.8, 1.2); k.add(rock(s * 1.1, s * 0.85, s, i + 21, 1).move(...pol(i * 0.898 + k.rnd(-0.15, 0.15), 0.62 * k.rnd(0.9, 1.12), 0.03)), r); } k.add(rock(0.52, 0.34, 0.48, 4, 1).move(0, 0.06, 0), r);
  for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.5; shard(k, k.rnd(0.3, 0.52), 0.12, ICE, { x: Math.sin(a) * 0.46, y: -0.04, z: Math.cos(a) * 0.46, tilt: 0.42, dir: a, sides: 5, sh: 0.5 }); } k.add(mound(0.8, 0.12, 0.74, 6), snow());
  const v = (p: V3[]) => k.add(tube(p, p.map((_, i) => (i ? 0.03 - i * 0.004 : 0.03)), 4), SILVER); v([[0.1, 0.36, 0.1], [0.24, 0.3, 0.32], [0.3, 0.14, 0.5]]); v([[-0.1, 0.36, 0.06], [-0.3, 0.29, 0.22], [-0.46, 0.16, 0.26]]); // Adern im Fels
});
add('r_wintersilver_x', 1, (k) => {
  const F = (h: number, w: number, n: number, x: number, z: number, tilt: number, yaw: number) => k.add(frostFern(h, w, n, 0.1 + h * 0.055).rotX(tilt).rotY(yaw).move(x, 0.24, z), SILVER);
  F(1.5, 0.56, 3, 0, -0.04, 0.04, 0.785); F(1.08, 0.44, 2, 0.17, 0.0, 0.34, 1.9); F(1.0, 0.42, 2, -0.12, 0.12, 0.36, -0.4); F(0.74, 0.34, 2, 0.08, 0.16, 0.66, 0.75);
  for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4; shard(k, 0.34 - (i % 2) * 0.09, 0.085, gem('#effaff', '#8fd4ff', '#3a78b4', 1.05), { x: Math.sin(a) * 0.17, y: 0.26, z: Math.cos(a) * 0.17, tilt: 0.3, dir: a, sides: 5 }); }
  k.sparks(3, 0, 0.9, 0, { r: 0.5, h: 0.9, c: '#dff3ff', slow: true });
});

// ---- Sonnenglas: Wo das Licht den Sand schmolz, wachsen hohle, verzweigte Röhren aus honigfarbenem Glas
const SUNGLASS = gem('#fff0bc', '#f2b64c', '#a8692c', 1.05), sunTube = (k: Kit, p: V3[], r: number, s: number, i: number) => k.add(tube(p, p.map((_, j) => r * (1 - (j / p.length) * 0.45)), 6, 0.34, s), SUNGLASS[i % 3]!);
add('r_sunglass', 1, (k) => { heap(k, 0, 0, 0.98, 0.3, 0.9, 5, { sides: 14, lee: 0.05 }); for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3; k.add(rock(0.2 * k.rnd(0.7, 1.2), 0.13, 0.17, i + 31, 1).move(...pol(a, 0.72 * k.rnd(0.9, 1.1), 0.02)), k.rock({ c: '#b39468', topAmt: 0.6 })); } for (let i = 0; i < 6; i++) { const a = i * 1.05; k.add(tube([pol(a, 0.2, 0.27), pol(a + 0.2, 0.46, 0.2), pol(a + 0.1, 0.72, 0.09)], [0.05, 0.035, 0.012], 4, 0.3, i), { c: '#d99a40', lo: '#8a5a2c', vivid: true, noAo: true, glow: 0.3 }); } });
add('r_sunglass_x', 1, (k) => { sunTube(k, [[0, 0.1, 0], [0.05, 0.55, 0.02], [-0.03, 1.0, 0], [0.04, 1.45, 0.03]], 0.17, 1, 0); sunTube(k, [[0.03, 0.6, 0.02], [0.26, 0.9, 0.06], [0.34, 1.22, 0.02]], 0.11, 2, 1); sunTube(k, [[0, 0.42, 0], [-0.24, 0.66, 0.12], [-0.3, 1.0, 0.16]], 0.12, 3, 1); sunTube(k, [[0.24, 0.1, 0.2], [0.33, 0.42, 0.26], [0.3, 0.74, 0.32]], 0.12, 4, 0); sunTube(k, [[-0.26, 0.1, -0.12], [-0.38, 0.46, -0.16], [-0.34, 0.8, -0.24]], 0.12, 5, 2); sunTube(k, [[0.3, 0.52, 0.27], [0.46, 0.68, 0.36]], 0.07, 6, 2); sunTube(k, [[-0.28, 0.86, 0.14], [-0.42, 1.02, 0.24]], 0.07, 7, 0); for (const [x, y, z, r] of [[0.04, 1.47, 0.03, 0.085], [0.34, 1.24, 0.02, 0.06], [-0.3, 1.02, 0.16, 0.065], [0.3, 0.76, 0.32, 0.07]] as const) k.add(lathe([[r * 0.6, -0.02], [r, 0.03], [r * 0.8, 0.05], [r * 0.5, 0.01]], 7, 0, true).move(x, y, z), k.glow('#ffe9a8', 0.9)); k.sparks(3, 0, 0.9, 0, { r: 0.4, h: 0.9, c: '#ffe2a0', slow: true }); });

// ---- Glockenmessing: zerschlagene alte Glocke, halb in der Erde
const BRASS: Paint = { c: '#e0b050', lo: '#6a4a20', surf: SURF.metal, vivid: true, gloss: 0.85, vary: 0.12, edge: 1, move: { kind: 'shine', a: 0.6, d: 0.55, ph: (x, y, z) => y * 0.5 + (x + z) * 0.25 } };
add('r_bellbrass', 1, (k) => {
  const soil = k.rock({ c: '#7e5c44', lo: '#3c2820', topAmt: 0 }); for (let i = 0; i < 8; i++) { const s = 0.27 * k.rnd(0.8, 1.2); k.add(rock(s * 1.2, s * 0.8, s, i + 41, 1).move(...pol(i * 0.785 + k.rnd(-0.15, 0.15), 0.62 * k.rnd(0.9, 1.12), 0.02)), i % 3 ? soil : k.rock({ topAmt: 0 })); } k.add(rock(0.6, 0.26, 0.54, 4, 1).move(0, 0.02, 0), soil);
  k.add(tube([[0.42, 0.1, 0.3], [0.5, 0.34, 0.34], [0.46, 0.5, 0.2]], [0.035, 0.03, 0.028], 5), k.metal({ c: '#6e6660' })); // Klöppelhaken
});
add('r_bellbrass_x', 1, (k) => {
  const wall = (x: number, y: number, z: number): V3 => { const c = Math.cos(0.62), s = Math.sin(0.62); return [x * c - y * s - 0.04, x * s + y * c + 0.44, z]; }; // die Glocke liegt schräg, ein Stück ist herausgebrochen
  for (const [r0, o] of [[1, 0], [0.9, 1]] as const) { const p = new Part(), prof: [number, number][] = [[0.46, -0.36], [0.44, -0.24], [0.34, -0.02], [0.29, 0.22], [0.2, 0.4], [0.04, 0.46]], n = 12; for (const [r, y] of prof) for (let i = 0; i <= n; i++) { const a = 0.55 + (i / n) * 5.2, j = y < -0.2 ? 0.05 * Math.abs(Math.sin(i * 2.7)) : 0; p.vert(...wall(Math.sin(a) * r * r0, y + j, Math.cos(a) * r * r0)); } for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; o ? p.quad(a, a + n + 1, a + n + 2, a + 1) : p.quad(a, a + 1, a + n + 2, a + n + 1); } k.add(p.autoUV(), o ? { ...BRASS, c: '#8a6430', lo: '#3c2814' } : BRASS); }
  for (let i = 0; i < 4; i++) k.add(plate([[-0.12, -0.1], [0.13, -0.07], [0.09, 0.14], [-0.06, 0.12]], 0.045, 0.012).rotX(-1.1 + i * 0.3).rotY(i * 1.7).move(...pol(i * 1.5 + 0.3, 0.42, 0.2)), BRASS);
  k.sparks(2, 0, 0.8, 0, { r: 0.45, h: 0.7, c: '#ffe0a0', slow: true });
});

// ---- Zerbrechliches: ganz / zerschlagen
const URN: [number, number][] = [[0.17, 0], [0.2, 0.05], [0.33, 0.28], [0.36, 0.46], [0.28, 0.64], [0.15, 0.74], [0.15, 0.82], [0.22, 0.88], [0.19, 0.89], [0.12, 0.82]];
add('i_break', 3, (k, v) => {
  if (v === 0) { const c: Paint = { c: '#b9795a', lo: '#4a2a22', vary: 0.1, edge: 0.6, surf: SURF.stone }; k.add(lathe(URN, 11, 0, false), c); k.add(lathe([[0.365, 0.4], [0.375, 0.44], [0.365, 0.48]], 11, 0, false), { c: '#e8d3a0', lo: '#a07a48' }); for (let i = 0; i < 6; i++) k.add(plate([[-0.06, 0], [0.06, 0], [0, 0.12]], 0.02, 0.004).rotX(-0.25).rotY(i * 1.047).move(...pol(i * 1.047, 0.33, 0.24)), { c: '#e8d3a0', lo: '#a07a48' }); for (const s of [-1, 1]) k.add(tube([[s * 0.14, 0.8, 0], [s * 0.32, 0.82, 0], [s * 0.38, 0.68, 0], [s * 0.3, 0.56, 0]], [0.03], 5), c); }
  else if (v === 1) { const w = k.wood(), S = 0.78; k.add(box(S - 0.08, S - 0.08, S - 0.08, 0).move(0, 0.04, 0), k.wood({ c: '#4e3a2a' })); for (let f = 0; f < 5; f++) { const p = new Part(); for (let i = 0; i < 4; i++) p.add(box(S / 4 - 0.025, S - 0.14, 0.05, 0).move((i - 1.5) * (S / 4), 0.07 - S / 2, S / 2 - 0.05)); for (const y of [0, S - 0.14]) p.add(box(S, 0.14, 0.07, 0.015).move(0, y - S / 2, S / 2 - 0.02)); p.add(box(0.12, S * 1.05, 0.05, 0.012).move(0, -S * 0.525, 0).rotZ(0.78).move(0, 0, S / 2 - 0.02)); if (f < 4) p.rotY(f * 1.571); else p.rotX(-1.571); k.add(p.move(0, S / 2, 0), w); } for (const x of [-1, 1]) for (const z of [-1, 1]) k.block(0.12, 0.14, 0.12, (x * S) / 2.05, S - 0.13, (z * S) / 2.05, iron(k), { bevel: 0.02 }); }
  else { k.add(lathe([[0.3, 0], [0.38, 0.22], [0.41, 0.46], [0.38, 0.7], [0.31, 0.92], [0.27, 0.92], [0.27, 0.86], [0, 0.86]], 12, 0.05, false), k.wood()); for (const [y, r] of [[0.1, 0.36], [0.3, 0.405], [0.58, 0.41], [0.78, 0.37]] as const) k.add(lathe([[r - 0.02, 0], [r + 0.018, 0.01], [r + 0.018, 0.08], [r - 0.02, 0.09]], 12, 0, false).move(0, y, 0), iron(k)); k.add(lathe([[0.05, 0], [0.04, 0.05], [0, 0.05]], 6).move(0.12, 0.86, 0.05), iron(k)); }
});
add('i_break_x', 3, (k, v) => {
  if (v === 0) { const c: Paint = { c: '#b9795a', lo: '#4a2a22', vary: 0.14, edge: 0.6, surf: SURF.stone }; k.add(lathe(URN.slice(0, 4), 11, 0, false).breakTop(0.24, 0.16, 5, 2), c); for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.2; k.add(plate([[-0.13, -0.06], [0.1, -0.1], [0.15, 0.05], [-0.03, 0.13]], 0.035, 0.01).rotX(-1.3 + (i % 3) * 0.25).rotY(a * 2).move(...pol(a, 0.34 + (i % 4) * 0.13, 0.05)), i % 3 ? c : { c: '#e8d3a0', lo: '#a07a48' }); } }
  else { const w = k.wood(); for (let i = 0; i < 11; i++) { const a = i * 0.61, l = k.rnd(0.35, 0.72); k.add(box(l, 0.05, 0.15, 0.012).rotZ(k.rnd(-0.12, 0.3)).rotY(k.rnd(0, 6)).move(...pol(a, k.rnd(0.12, 0.62), 0.02 + (i % 3) * 0.04)), w); } if (v === 2) for (let i = 0; i < 2; i++) { const r: V3[] = []; for (let q = 0; q <= 9; q++) r.push([Math.sin(q * 0.6) * 0.38, 0.05 + i * 0.07 + Math.sin(q) * 0.03, Math.cos(q * 0.6) * 0.38]); k.add(tube(r, [0.03], 4).move(i * 0.35 - 0.1, 0, i * 0.2), iron(k)); } else for (let i = 0; i < 4; i++) k.block(0.13, 0.13, 0.13, Math.sin(i * 1.9) * 0.5, 0, Math.cos(i * 1.9) * 0.5, iron(k), { ry: i, bevel: 0.02 }); }
});

// ---- Geheimwand (3 m breit): Fels oder Mauerwerk der Region, haarfeine leuchtende Fugen als Hinweis
add('i_secret', 5, (k, v) => {
  const stone = ['valtheris', 'sanctum', 'citadel', 'hub'].includes(k.t.id), n = v + 1, W = 3 * n;
  if (stone) { // eingestürztes Mauerstück: gestaffelte Abbruchkante, verrutschte Decksteine, Schutt am Fuß, ein feiner Riss als Hinweis
    const st = k.stone(), dark = k.stone({ c: '#4a4456', lo: '#120e1a', topAmt: 0 }), cols = 4 * n + 1, w = W / cols, H: number[] = []; for (let i = 0; i < cols; i++) H.push([2.55, 2.05, 1.05, 1.55, 2.55, 1.55][(i + n) % 6]! + k.rnd(-0.1, 0.1)); const at = (x: number) => H[Math.max(0, Math.min(cols - 1, Math.floor((x + W / 2) / w)))]!;
    k.masonry(W + 0.1, 2.5, 0.78, st, { bh: 0.5, bw: 0.62, jitter: 0.1, top: at }); k.masonry(W * 0.94, 1.0, 0.5, dark, { z: -0.1, bh: 0.5, bw: 1.1 });
    H.forEach((h, i) => { if (i % 3 === 0) k.block(w * 0.82, 0.2, k.rnd(0.6, 0.85), -W / 2 + (i + 0.5) * w + k.rnd(-0.12, 0.12), Math.floor(h / 0.5) * 0.5 - 0.02, k.rnd(-0.05, 0.16), st, { rough: 0.05, ry: k.rnd(-0.35, 0.35), rz: k.rnd(-0.22, 0.22), rx: k.rnd(-0.1, 0.16) }); });
    for (let i = 0; i < 5 * n; i++) { const x = k.rnd(-W / 2, W / 2), f = i % 4 ? 1 : -1, s = k.rnd(0.18, 0.42); k.block(s * 1.4, s, s * 1.1, x, -0.06, f * k.rnd(0.55, 0.95), st, { rough: s * 0.12, ry: k.rnd(0, 3), rz: k.rnd(-0.4, 0.4), rx: k.rnd(-0.3, 0.3), bevel: s * 0.16 }); }
    for (const s of [-1, 1]) { k.block(0.8, 0.9, 1.05, s * (W / 2 + 0.05), -0.1, 0, st, { rough: 0.05, segs: 2, ry: s * 0.2 }); k.block(0.55, 0.45, 0.7, s * (W / 2 + 0.1), 0.78, 0.06, st, { rough: 0.05, ry: -s * 0.35, rz: s * 0.12 }); }
    const c = new Part(); for (const f of [-1, 1]) c.add(tube([[0.25, 0.15, f * 0.43], [0.05, 0.5, f * 0.43], [0.22, 0.85, f * 0.43], [0.0, 1.2, f * 0.43]], [0.012, 0.024, 0.02, 0.004], 4)); k.add(c, k.glow(k.t.glow, 0.56)); return;
  }
  const L = new Part(); for (let j = 0; j < n; j++) { const o = (j - (n - 1) / 2) * 3, f = j % 2 ? -1 : 1, q0 = j * 37;
    for (const [x, z, w, h, d, q] of [[-1.05, 0, 0.95, 1.65, 0.7, 3], [0.1, -0.12, 1.05, 2.05, 0.75, 8], [1.15, 0.02, 0.85, 1.45, 0.68, 14], [-0.45, 0.32, 0.6, 1.0, 0.5, 21], [0.72, 0.36, 0.55, 0.85, 0.48, 27]] as const) k.add(rock(w, h * k.rnd(0.85, 1.1), d, q + q0, 2, 10).rotY(q + q0).scale(1, 1, 0.8).move(o + x * f, h * 0.3, z), k.rock());
    for (let i = 0; i < 5; i++) k.add(rock(k.rnd(0.25, 0.5), k.rnd(0.2, 0.36), 0.32, i + 31 + q0, 1).rotY(i).move(o + (i - 2) * 0.66, 0.05, 0.62 + (i % 2) * 0.16), k.rock());
    for (let i = 0; i < 2; i++) { const x = o + i * 1.1 - 0.5; L.add(tube([[x + 0.2, 0.2, 0.86], [x + 0.1, 0.6, 0.8], [x + 0.24, 1.0, 0.66], [x + 0.18, 1.4, 0.5]], [0.012, 0.02, 0.018, 0.006], 4)); } if (k.t.id === 'woods') for (let i = 0; i < 3; i++) k.vine(o + (i - 1) * 0.9, 1.6, 0.52, 1.1); }
  k.add(L, k.glow(k.t.glow, 0.56, { move: rise(0.5, 0.5, 0.5) }));
});

// ---- Verhüllte Gestalt: Faltenwurf, Schulterkragen, Kapuze; v 0 = Ansässiger, 1 = Händler, 2 = verlorene Seele
function robed(k: Kit, main: Paint, trim: Paint, hood: Paint) {
  const folds = (r: number, amp: number, n: number) => (x: number, y: number, z: number): V3 => { const a = Math.atan2(x, z), t = 1 - Math.min(1, y / 1.1), f = 1 + Math.sin(a * n + y * 1.5) * amp * t; return [x * f * r, y, z * f * r * 0.86]; }, R = 18;
  const hem = lathe([[0.5, 0.02], [0.44, 0.3], [0.33, 0.75], [0.26, 1.08], [0.31, 1.3], [0.29, 1.42], [0.14, 1.52]], R, 0, false).map(folds(1, 0.17, 7)); k.add(hem, main);
  k.add(lathe([[0.45, 1.06], [0.42, 1.2], [0.33, 1.4], [0.17, 1.53]], R, 0, false).map(folds(1, 0.1, 5)).map((x, y, z) => [x * 1.12, y - Math.abs(Math.sin(Math.atan2(x, z) * 3)) * (y < 1.1 ? 0.08 : 0), z]), trim);
  // Kapuze mit überhängender Spitze und dunkler Öffnung
  k.add(ico(0.235, 2).map((x, y, z) => { const b = Math.max(0, -z) + Math.max(0, y) * 0.5; const open = z > 0.13 ? 0.5 : 1; return [x * 0.92, y * 1.16 + b * 0.18, z > 0.13 ? 0.13 + (z - 0.13) * open : z * (1 + Math.max(0, y) * 0.6)]; }).move(0, 1.66, 0.02), hood); k.add(ico(0.165, 1).scale(0.86, 1.05, 0.5).move(0, 1.63, 0.15), { c: '#191622', lo: '#0c0a12', vivid: true, vary: 0 });
  for (const s of [-1, 1]) { k.add(tube([[s * 0.3, 1.36, 0], [s * 0.42, 1.08, 0.08], [s * 0.3, 0.98, 0.3], [s * 0.1, 1.0, 0.36]], [0.11, 0.12, 0.13, 0.1], 7, 0.1, s + 2), main); k.add(ico(0.022, 0).move(s * 0.058, 1.66, 0.242), k.glow('#ffd890', 1)); }
}
/** Verlorene Seele: gebeugte, schwebende Gestalt in zerrissenem Totenkleid, Knochenmaske, eine Hand ausgestreckt, die andere an der Fessel; Türkis nur an Saum, Brust und Augen */
function soul(k: Kit) {
  const tatter = (yaw: number, i: number): Move => ({ kind: 'cloth', a: (_, y) => 0.13 * Math.min(1, Math.max(0, 0.52 - y) * 1.6), d: yaw, ph: i * 0.23 });
  const G = '#44e6cf', gown = k.cloth({ c: '#39475a', lo: '#0b1019' }), inner = k.cloth({ c: '#232b3a', lo: '#090c14' }), bone = k.bone({ c: '#e4d8ba', lo: '#8a7c60' }), R = 16;
  const lean = (p: Part) => p.map((x, y, z) => { const t = Math.max(0, y - 0.5); return [x, y - t * t * 0.1, z + t * t * 0.26]; });
  const fold = (amp: number, f: number) => (x: number, y: number, z: number): V3 => { const a = Math.atan2(x, z), q = 1 + Math.sin(a * f + y * 2.2) * amp * (1.25 - Math.min(1, y)); return [x * q, y, z * q * 0.8]; };
  k.add(lean(lathe([[0.4, 0.42], [0.36, 0.62], [0.27, 0.95], [0.25, 1.15], [0.33, 1.34], [0.2, 1.5]], R, 0, false).map(fold(0.16, 6))), gown);
  // Fetzen des Saums: ungleich lang, Spitzen glimmen aus
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283, L = 0.5 + ((i * 5) % 9) * 0.05, w = 0.15 + (i % 3) * 0.03, q = (p: Part) => p.rotX(-0.16 - (i % 2) * 0.12).rotY(a).move(Math.sin(a) * 0.36, 0.52, Math.cos(a) * 0.29); k.add(q(plate([[-w, 0], [w, 0.02], [w * 0.7, -L * 0.55], [w * 0.15, -L], [-w * 0.5, -L * 0.6]], 0.02, 0.004)), { ...(i % 2 ? gown : inner), move: tatter(a, i) }); k.add(q(plate([[w * 0.62, -L * 0.62], [w * 0.15, -L * 1.12], [-w * 0.4, -L * 0.66], [w * 0.1, -L * 0.8]], 0.03, 0.004)), k.glow(G, 0.6, { move: tatter(a, i) })); }
  // Schulterkragen und Kapuze, nach vorn gesunken
  k.add(lean(lathe([[0.45, 1.06], [0.44, 1.2], [0.33, 1.42], [0.15, 1.52]], R, 0, false).map(fold(0.12, 5)).map((x, y, z) => [x * 1.1, y - (y < 1.1 ? Math.abs(Math.sin(Math.atan2(x, z) * 2.5)) * 0.16 : 0), z])), inner);
  k.add(ico(0.26, 2).map((x, y, z) => [x * 0.95, y * 1.12 + Math.max(0, -z) * 0.25, z > 0.1 ? 0.1 + (z - 0.1) * 0.35 : z * 1.35]).rotX(0.5).move(0, 1.55, 0.27), gown); k.add(horn([0, 1.72, 0.08], [0.02, 1.78, -0.2], [0.06, 1.5, -0.42], 0.15, 6), gown);
  const face = (p: Part) => p.rotX(0.12).move(0, 1.5, 0.4); k.add(face(ico(0.19, 2).map((x, y, z) => [x * (y < 0 ? 0.78 + y * 1.1 : 0.88), y * 1.2, z > 0 ? z * 0.5 : z * 0.2])), bone);
  for (const s of [-1, 1]) { k.add(face(ico(0.058, 1).scale(1, 1.25, 0.6).move(s * 0.07, 0.03, 0.083)), { c: '#10131c', lo: '#10131c', vivid: true, vary: 0 }); k.add(face(ico(0.024, 0).move(s * 0.07, 0.02, 0.125)), k.glow('#c8fff4', 1)); } k.add(face(plate([[-0.012, 0.18], [0.012, 0.17], [0.03, 0.06], [0.0, 0.09]], 0.02, 0.003).move(0.03, 0, 0.09)), inner);
  // Arme: rechts bittend gestreckt, links am Herzen
  k.add(tube([[0.3, 1.24, 0.12], [0.46, 1.0, 0.36], [0.42, 1.02, 0.66]], [0.12, 0.13, 0.17], 7, 0.12, 2), gown); k.add(tube([[0.42, 1.02, 0.6], [0.4, 1.06, 0.82]], [0.045, 0.04], 5), bone); for (let i = 0; i < 4; i++) k.add(horn([0.4 + (i - 1.5) * 0.035, 1.06, 0.8], [0.4 + (i - 1.5) * 0.08, 1.12, 0.95], [0.4 + (i - 1.5) * 0.11, 1.05, 1.06], 0.024, 4), bone);
  k.add(tube([[-0.3, 1.24, 0.12], [-0.42, 0.96, 0.24], [-0.2, 0.98, 0.44]], [0.12, 0.13, 0.12], 7, 0.12, 5), gown); k.add(ico(0.065, 1).move(-0.1, 1.02, 0.5), bone); k.add(ico(0.1, 1).scale(0.8, 1.2, 0.6).move(0.03, 1.08, 0.44), k.glow(G, 0.8));
  // gesprengte Fessel
  k.add(lathe([[0.07, 0], [0.085, 0.02], [0.085, 0.07], [0.07, 0.09]], 8, 0, false).rotX(1.45).move(0.415, 1.04, 0.62), iron(k)); sagChain(k, [0.44, 0.95, 0.66], [0.62, 0.3, 0.5], 0.05, 0.08, true);
}
add('i_figure', 3, (k, v) => {
  if (v === 2) { soul(k); return; }
  const c = k.cloth(v ? { c: '#7c5a34', vivid: false } : { c: k.t.cloth }); robed(k, c, k.cloth({ c: v ? '#6f6e54' : '#8d8798', vivid: !!v }), k.cloth({ c: v ? '#6f6e54' : k.t.cloth, vivid: true })); k.add(lathe([[0.3, 0], [0.315, 0.03], [0.3, 0.07]], 14, 0, false).scale(1, 1, 0.86).move(0, 1.0, 0), gold(k));
  if (v === 0) { k.add(tube([[0.42, 0, 0.36], [0.4, 1.0, 0.36], [0.38, 1.95, 0.34]], [0.04, 0.035, 0.035], 6), k.wood()); k.add(tube([[0.38, 1.92, 0.34], [0.52, 2.08, 0.34], [0.5, 2.3, 0.34], [0.34, 2.36, 0.34], [0.24, 2.24, 0.34]], [0.04, 0.04, 0.035, 0.03, 0.012], 6), k.wood()); lanternBody(k, 0.32, 2.3, 0.34, 0.55); }
  else { // Kiepe des Händlers
    k.add(box(0.7, 0.85, 0.4, 0.08, 3).taper(0, 0.85, 1.05, 0.92).rough(0.02, 3, 4).move(0, 0.75, -0.5), k.wood({ c: '#8a6a44' })); for (const y of [0.85, 1.4]) k.add(box(0.76, 0.07, 0.46, 0.02).move(0, y, -0.5), c); k.add(tube([[-0.48, 1.74, -0.5], [0.48, 1.74, -0.5]], [0.15, 0.15], 9), k.cloth({ c: '#4a6a78', vivid: false })); for (const x of [-0.25, 0.25]) k.add(tube([[x, 1.55, -0.32], [x, 1.93, -0.5], [x, 1.55, -0.68]], [0.025], 4), gold(k)); lanternBody(k, 0.55, 1.62, -0.45, 0.6); k.add(lathe([[0.1, 0], [0.13, 0.1], [0.05, 0.2], [0.06, 0.24]], 8).move(-0.46, 0.95, -0.42), { c: '#5a8f7a', lo: '#1c3a34', vivid: true }); }
});
/** Auslage des Händlers: Tisch unter gestreiftem Sonnensegel */
add('i_stall', 1, (k) => {
  const w = k.wood(); for (const x of [-1.05, 1.05]) for (const [z, h] of [[-0.35, 2.35], [0.62, 1.95]] as const) k.add(tube([[x, 0, z], [x, h, z]], [0.055, 0.045], 6, 0.1, x + 3), w);
  for (let i = 0; i < 8; i++) { const p = new Part(), n = 5, x0 = -1.28 + i * 0.32; for (let j = 0; j <= n; j++) for (const s of [0, 1]) { const t = j / n; p.vert(x0 + s * 0.32, 2.38 - t * 0.44 - Math.sin(t * 3.14) * 0.09 - (j === n ? 0.2 + (s ? 0 : 0) : 0) + Math.sin((x0 + s * 0.32) * 2.4) * 0.03, -0.45 + Math.min(1, t * 1.25) * 1.25); } for (let j = 0; j < n; j++) p.quad(j * 2, j * 2 + 2, j * 2 + 3, j * 2 + 1); k.g.motion = { kind: 'canopy', a: (_x, _y, z) => 0.04 * Math.sin(Math.PI * Math.min(1, Math.max(0, (z + 0.45) / 1.25))) }; k.add(p, i % 2 ? { c: '#b9ac90', lo: '#8f7a50', surf: SURF.cloth, vary: 0.05 } : k.cloth({ c: '#6f6e54' })); k.g.motion = undefined; }
  k.add(box(2.1, 0.1, 0.7, 0.03, 4).move(0, 0.82, 0.36), w); k.add(box(1.95, 0.8, 0.5, 0.03, 3).move(0, 0, 0.36), k.wood({ c: '#5c4632' })); k.drape(1.5, 0.5, 0, 0.95, 0.73, 0, k.cloth({ c: '#525c70' })); k.add(box(1.5, 0.03, 0.74, 0.01).move(0, 0.92, 0.36), k.cloth({ c: '#525c70' }));
  for (let i = 0; i < 5; i++) { const x = -0.6 + i * 0.3, c = ['#c8bc98', '#8fa8d8', '#d8a050', '#c8bc98', '#d8a050'][i]!; k.add(lathe([[0.075, 0], [0.1, 0.07], [0.085, 0.15], [0.035, 0.2], [0.035, 0.26], [0.05, 0.28]], 8).move(x, 0.95, 0.28 + (i % 2) * 0.2), { c, lo: c, vivid: true, glow: 0.3, gloss: 0.8, vary: 0.05 }); } k.add(box(0.36, 0.2, 0.26, 0.03).rotY(0.3).move(0.82, 0.92, 0.36), gold(k)); lanternBody(k, -0.98, 1.95, 0.72, 0.85); sagChain(k, [-1.05, 2.0, 0.62], [-0.98, 1.92, 0.72], 0, 0.06); k.add(rock(0.32, 0.36, 0.3, 4, 1).move(1.35, 0.1, 0.5), { c: '#b89a68', lo: '#5a4426', surf: SURF.cloth }); const c = carving(); arc(c, 0, 0, 0.1, 0, 6.283, 0, 0.04, 8); k.add(c.lit.move(0, 0.66, 0.79), gold(k));
});
// ---- Käfig eines Auftrags: ohne Knochen, damit jemand darin stehen kann
/** Tempelglocke am Querbalken im Bogen, mit grüner Patina und hellem Schlagring */
add('i_bell', 1, (k) => {
  const bronze = k.metal({ c: '#8f9a78', lo: '#2c3a34', edge: 1 }), bright = k.metal({ c: '#d8b060', lo: '#5a4420', vivid: true, edge: 1 }), y = 0.72;
  k.add(box(1.9, 0.13, 0.15, 0.02).move(0, y + 1.32, 0), k.wood()); for (const s of [-1, 1]) k.add(box(0.05, 0.24, 0.2, 0.01).move(s * 0.24, y + 1.26, 0), bronze);
  k.add(lathe([[0.48, 0.0], [0.6, 0.03], [0.61, 0.1], [0.48, 0.27], [0.39, 0.56], [0.35, 0.8], [0.23, 0.98], [0.001, 1.05]], 14).move(0, y, 0), bronze);
  k.add(lathe([[0.6, 0.07], [0.645, 0.12], [0.59, 0.19]], 14, 0, false).move(0, y, 0), bright); k.add(lathe([[0.36, 0.72], [0.4, 0.76], [0.355, 0.81]], 14, 0, false).move(0, y, 0), bright);
  k.add(tube([[0, y + 1.1, 0], [0, y + 0.5, 0.02], [0.02, y - 0.06, 0.05]], [0.03, 0.022], 5), bronze); k.add(ico(0.09, 1).move(0.02, y - 0.1, 0.05), bright);
});
/**
 * Käfig für Gefangene: 0 zu, 1 aufgebrochen. Gebaut für den Blick von schräg oben: Der Reifen sitzt tief, darüber wölben sich nur sechs Stäbe zu einer
 * hohen Haube. Zwischen den beiden vorderen (+z) sieht man, wer darin steht.
 */
add('i_cage', 2, (k, v) => {
  const M = iron(k), r = 0.76, h = 0.95, top = 1.92, hoop = (y: number) => k.add(lathe([[r - 0.02, y], [r + 0.035, y], [r + 0.035, y + 0.07], [r - 0.02, y + 0.07]], 18, 0, false), M);
  k.add(lathe([[r + 0.1, 0], [r + 0.1, 0.09], [r, 0.13], [0, 0.13]], 14), k.wood()); hoop(0.12); hoop(h);
  for (let i = 0; i < 6; i++) { if (v && (i === 0 || i === 5)) continue; const a = ((i + 0.5) / 6) * 6.283, s = Math.sin(a), c = Math.cos(a), bend = v && i === 1 ? 1.16 : 1; k.add(tube([[s * r, 0.1, c * r], [s * r * bend, h * 0.55, c * r], [s * r, h, c * r], [s * r * 0.92, h + 0.42, c * r * 0.92], [s * r * 0.56, top - 0.14, c * r * 0.56], [s * 0.05, top, c * 0.05]], [0.024], 5), M); }
  k.add(lathe([[0.12, top - 0.04], [0.1, top + 0.05], [0.001, top + 0.12]], 8, 0, false), M); const ring: V3[] = []; for (let i = 0; i <= 8; i++) { const a = (i / 8) * 6.283; ring.push([Math.sin(a) * 0.1, top + 0.2 + Math.cos(a) * 0.1, 0]); } k.add(tube(ring, [0.024], 4), M);
  if (!v) k.add(box(0.17, 0.2, 0.09, 0.02).move(0, h - 0.13, r + 0.06), k.metal({ c: '#c9a45a', vivid: true })); // das Schloss
  else { for (let i = 0; i < 3; i++) k.add(tube([[-0.3 + i * 0.28, 0.05, r + 0.25], [-0.42 + i * 0.3, 0.05, r + 1.05]], [0.024], 4), M); for (const z of [0.4, 0.85]) k.add(box(0.8, 0.05, 0.05, 0.01).move(-0.06, 0.06, r + z), M); k.chain([0.6, 0.7, 0.5], [1, 0.05, 0.95], 0.05, M); }
  relight(k, 2.2);
});

// ---- Was der Bauplan zu den Modellen aus dem Generator beisteuert
blends.r_emberglass = { extra(k) { k.sparks(5, 0, 0.35, 0, { r: 0.4, h: 1.2, c: '#ffb548' }); } };
/** Wurzeln zur rechten Seite: Dort stand im Generator das Nachbarstück */
export const sideRoots = (k: Kit) => { const b = k.bark({ topAmt: 0.25 }); for (const [i, a] of [0.75, 1.5, 2.2].entries()) k.add(tube([pol(a, 0.3, 0.3), pol(a + 0.08, 0.56, 0.1), pol(a + 0.2, 0.92, -0.07)], [0.15, 0.1, 0.03], 6, 0.2, i), b); };
blends.r_moonwood = { dye: () => ({ bark: '#9aa6b8', barkLo: '#2b3345' }), extra: sideRoots };
