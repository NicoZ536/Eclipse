import { glint, spread, type Move } from '../core/move';
import { SURF, type Paint } from '../geo/Geo';
import { box, ico, lathe, Part, plate, rock, tube, type V3 } from '../geo/Part';
import { def, type Kit } from './kit';
import { chipped, grain, INK, mark, scratch, SEAM, stud } from './wear';
import { applyCarving, arc, BLUE_GEM, carving, cluster, coals, flames, floe, glassFacets, heavyChain, horn, lanternBody, MAGENTA_GEM, PALE_GEM, rune, sagChain, shard, stroke, VIOLET_GEM, type Facets } from './magicKit';

const iron = (k: Kit, o: Partial<Paint> = {}) => k.metal({ c: '#767c8a', edge: 0.9, ...o });
const bronze = (k: Kit) => k.metal({ c: '#b08a4e', lo: '#3c2a16', edge: 0.9 });
const pol = (a: number, r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r];

// ---------------------------------------------------------------- Feuer
def('torch', 3, (k, v) => {
  if (v === 1) { // Pfahl mit pechgetränkten Wickeln
    const lean = 0.12; k.add(tube([[0, -0.1, 0], [lean * 0.4, 0.8, 0.02], [lean, 1.55, 0]], [0.085, 0.07, 0.075], 7, 0.18, 3), k.wood());
    for (let i = 0; i < 4; i++) k.add(lathe([[0.075, 0], [0.13 + i * 0.012, 0.03], [0.13 + i * 0.012, 0.09], [0.08, 0.12]], 8).rotX(0.12 * (i % 2 ? 1 : -1)).move(lean * (0.85 + i * 0.05), 1.18 + i * 0.1, 0), { c: '#a89878', lo: '#2c2018', surf: SURF.cloth, vary: 0.25 });
    k.drape(0.16, 0.42, lean + 0.12, 1.26, 0.03, 1.2, { ...k.cloth({ c: '#9a8a6c', vivid: false }) }, 0.8); k.add(lathe([[0.09, 0], [0.11, 0.02], [0.11, 0.08], [0.09, 0.1]], 8).move(lean * 0.35, 0.62, 0.01), iron(k));
    for (let i = 0; i < 5; i++) k.add(rock(0.17, 0.15, 0.15, i + 3, 1).move(...pol(i * 1.26, 0.22, 0.04)), k.rock()); flames(k, lean, 1.55, 0, 0.72, 0.17, 4); return;
  }
  let y = 1.5; const m = iron(k);
  if (v === 0) { // geschmiedeter Dreifuß mit verdrehtem Schaft
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4; k.add(tube([pol(a, 0.03, 0.62), pol(a, 0.12, 0.4), pol(a, 0.22, 0.14), pol(a, 0.36, 0.03), pol(a, 0.45, 0.09), pol(a, 0.41, 0.16)], [0.035, 0.035, 0.035, 0.032, 0.026, 0.02], 5), m); }
    k.add(box(0.085, 1.0, 0.085, 0.012, 9).twist(7).move(0, 0.5, 0), m); for (const [q, r] of [[0.6, 0.1], [1.06, 0.085], [1.44, 0.1]] as const) k.add(lathe([[0.03, -0.05], [r, -0.015], [r, 0.02], [0.03, 0.055]], 8).move(0, q, 0), bronze(k));
  } else { // Steinsockel mit Eisenkorb
    const S = k.stone(), cracks = new Part(), nails = new Part(); k.add(chipped(chipped(box(0.72, 0.2, 0.72, 0.045, 2), [0.36, 0.2, 0.36], 0.2), [-0.36, 0.2, 0.2], 0.16).rough(0.012, 3, 5), S); k.add(chipped(box(0.52, 0.16, 0.52, 0.04, 2), [0.26, 0.16, -0.26], 0.15).rotY(0.06).move(0, 0.2, 0), S);
    for (const [i, h] of [0.36, 0.27, 0.3].entries()) k.add(box(0.36 - i * 0.03, h, 0.36 - i * 0.03, 0.04).rough(0.012, 5, i + 2).rotY([0.02, -0.07, 0.05][i]!).move(0, 0.35 + [0, 0.36, 0.63][i]!, 0), S); // drei Trommeln statt eines glatten Schafts
    for (const [a, b, w] of [[[0.06, 0.7, 0.186], [0.11, 0.55, 0.186], 0.045], [[0.11, 0.55, 0.186], [0.04, 0.4, 0.186], 0.04], [[0.186, 0.98, -0.02], [0.186, 0.76, 0.07], 0.045]] as [V3, V3, number][]) mark(cracks, a, b, a[2] > 0.15 ? [0, 0, 1] : [1, 0, 0], w);
    k.add(lathe([[0.2, 0], [0.235, 0.02], [0.235, 0.08], [0.2, 0.1]], 8, 0, false).move(0, 1.2, 0), m); for (let i = 0; i < 4; i++) stud(nails, pol(i * 1.571 + 0.39, 0.222, 1.25), pol(i * 1.571 + 0.39, 1, 0), 0.035); k.add(cracks, SEAM); k.add(nails, bronze(k)); k.block(0.44, 0.12, 0.44, 0, 1.28, 0, k.stone(), { rough: 0.015 }); y = 1.42;
  }
  k.add(lathe([[0.05, 0], [0.17, 0.06], [0.23, 0.2], [0.245, 0.22], [0.19, 0.23], [0, 0.18]], 9).move(0, y, 0), m); for (let i = 0; i < 5; i++) { const a = i * 1.257; k.add(horn(pol(a, 0.18, y + 0.06), pol(a, 0.36, y + 0.2), pol(a + 0.12, 0.24, y + 0.52), 0.032), m); }
  coals(k, 0, y + 0.17, 0, 0.19, 5); flames(k, 0, y + 0.2, 0, 0.78, 0.18, 4);
});
def('brazier', 3, (k, v) => {
  const m = iron(k), rim = (R: number, y: number, n: number) => { for (let i = 0; i < n; i++) k.add(horn(pol((i / n) * 6.283, R, y), pol((i / n) * 6.283, R * 1.22, y + 0.06), pol((i / n) * 6.283, R * 1.16, y + 0.24), 0.045, 4), m); };
  if (v === 0) { // Schale auf drei geschwungenen Beinen
    k.add(lathe([[0.1, 0.52], [0.36, 0.6], [0.6, 0.84], [0.66, 0.98], [0.68, 1.04], [0.6, 1.06], [0.54, 0.96], [0, 0.92]], 14, 0.05, false), m); rim(0.66, 0.98, 7);
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.3; k.add(tube([pol(a, 0.56, 0.86), pol(a, 0.72, 0.62), pol(a, 0.5, 0.34), pol(a, 0.52, 0.08), pol(a, 0.68, 0.02), pol(a, 0.76, 0.1)], [0.05, 0.055, 0.05, 0.048, 0.045, 0.02], 6), m); }
    const ring: V3[] = []; for (let i = 0; i <= 12; i++) ring.push(pol((i / 12) * 6.283, 0.49, 0.34)); k.add(tube(ring, [0.03], 4), bronze(k)); k.add(lathe([[0, 0.4], [0.07, 0.46], [0.09, 0.53]], 7), bronze(k)); coals(k, 0, 0.95, 0, 0.52, 11); flames(k, 0, 1, 0, 1.05, 0.42, 6); return;
  }
  if (v === 1) { // Säulenschale der Tempel
    k.add(lathe([[0.52, 0], [0.52, 0.16], [0.42, 0.2], [0.42, 0.32], [0.27, 0.4], [0.22, 0.6], [0.21, 0.86], [0.3, 0.98], [0.34, 1.04]], 8), k.stone()); k.add(lathe([[0.24, 1.0], [0.46, 1.1], [0.6, 1.28], [0.62, 1.36], [0.53, 1.37], [0.46, 1.27], [0, 1.22]], 12, 0.07, false), bronze(k));
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.78; k.add(horn(pol(a, 0.48, 1.14), pol(a, 0.86, 1.18), pol(a, 0.7, 1.62), 0.06), bronze(k)); } coals(k, 0, 1.26, 0, 0.45, 9); flames(k, 0, 1.3, 0, 0.95, 0.36, 5); return;
  }
  // Feuerkorb aus gebogenen Eisenbändern
  for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; k.add(tube([pol(a, 0.24, 0.24), pol(a, 0.44, 0.34), pol(a, 0.5, 0.66), pol(a, 0.46, 0.98), pol(a, 0.58, 1.14)], [0.036, 0.036, 0.034, 0.034, 0.02], 4), m); }
  for (const [r, y] of [[0.26, 0.24], [0.5, 0.62], [0.47, 0.96]] as const) { const ring: V3[] = []; for (let i = 0; i <= 12; i++) ring.push(pol((i / 12) * 6.283, r, y)); k.add(tube(ring, [0.034], 4), m); }
  for (let i = 0; i < 4; i++) k.add(tube([pol(i * 1.571 + 0.4, 0.24, 0.26), pol(i * 1.571 + 0.4, 0.5, -0.02)], [0.05, 0.045], 5), m); coals(k, 0, 0.62, 0, 0.42, 9); for (let i = 0; i < 4; i++) k.add(tube([pol(i * 1.6, 0.36, 0.5), pol(i * 1.6 + 2.6, 0.2, 1.06)], [0.07, 0.055], 6, 0.2, i), k.bark({ c: '#4a3a32', lo: '#120c0a' })); flames(k, 0, 0.72, 0, 1, 0.36, 6);
}, true);
def('lantern', 3, (k, v) => {
  if (v === 1) { // steinernes Wegelicht
    k.add(lathe([[0.42, 0], [0.42, 0.14], [0.3, 0.2]], 6), k.stone()); k.add(lathe([[0.19, 0.18], [0.15, 0.5], [0.15, 0.82], [0.26, 0.96]], 6, 0, false), k.stone()); k.add(lathe([[0.34, 0.94], [0.36, 1.02], [0.3, 1.06]], 6), k.stone()); k.add(lathe([[0.17, 1.06], [0.18, 1.4]], 6), k.glow(k.t.warm, 0.8, { flicker: true }));
    for (let i = 0; i < 6; i++) k.add(box(0.075, 0.36, 0.075, 0.012).rotY((i / 6) * 6.283).move(...pol((i / 6) * 6.283, 0.24, 1.05)), k.stone({ topAmt: 0 })); k.add(lathe([[0.4, 1.4], [0.5, 1.4], [0.47, 1.47], [0.26, 1.62], [0.1, 1.72], [0.12, 1.78], [0, 1.92]], 6).rough(0.02, 3, 1), k.stone()); return;
  }
  // Pfahl mit geschwungenem Ausleger
  const two = v === 2, wood = k.wood(); const post = tube([[0, -0.1, 0], [two ? 0.1 : -0.03, 1.1, 0], [two ? -0.04 : 0.02, 2.25, 0], [-0.01, 2.46, 0], [0.01, 2.62, 0]], [0.12, 0.095, 0.082, 0.086, 0.028], 7, 0.16, v), cracks = new Part(), nails = new Part(); k.add(post, wood); grain(cracks, post, 7, 2, 9, 0.05); for (let i = 0; i < 3; i++) scratch(cracks, post, 14 + i * 2, [0.5, 0.95], [0.45, 0.25], 0.045); for (let i = 0; i < 4; i++) k.add(rock(0.2, 0.16, 0.18, i + 11, 1).move(...pol(i * 1.571, 0.2, 0.03)), k.rock());
  for (const s of two ? [1, -1] : [1]) { const y = s > 0 ? 2.36 : 1.96, m = iron(k); k.add(tube([[0, y - 0.42, 0], [s * 0.22, y - 0.16, 0], [s * 0.36, y + 0.06, 0], [s * 0.56, y + 0.1, 0], [s * 0.7, y, 0], [s * 0.66, y - 0.1, 0]], [0.036, 0.036, 0.034, 0.032, 0.028, 0.02], 5), m); k.add(lathe([[0.09, 0], [0.12, 0.02], [0.12, 0.08], [0.09, 0.1]], 7, 0, false).move(0, y - 0.47, 0), m); k.add(tube([[s * 0.1, y - 0.4, 0], [s * 0.27, y - 0.33, 0], [s * 0.3, y - 0.2, 0], [s * 0.2, y - 0.16, 0]], [0.036, 0.036, 0.034, 0.026], 4), m); for (let i = 0; i < 3; i++) stud(nails, pol(i * 2.094 + 0.45, 0.108, y - 0.42), pol(i * 2.094 + 0.45, 1, 0), 0.034); lanternBody(k, s * 0.6, y + 0.02, 0, s > 0 ? 1.25 : 1); }
  k.add(cracks, INK); k.add(nails, bronze(k));
}, true);

// ---------------------------------------------------------------- Kristalle
const crystal = (k: Kit, v: number, f: Facets, core: string, side = f) => {
  const o = [{ h: 1.75, r: 0.3, n: 7, spread: 0.52 }, { h: 1.2, r: 0.34, n: 8, spread: 0.62 }, { h: 2.15, r: 0.26, n: 5, spread: 0.44 }][v]!; cluster(k, f, core, o, side); if (v === 2) cluster(k, side, core, { h: 0.95, r: 0.19, n: 3, spread: 0.3, x: 0.72, z: 0.34 });
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.5; k.add(rock(k.rnd(0.24, 0.38), k.rnd(0.14, 0.24), k.rnd(0.22, 0.34), i + v * 7 + 2, 1).move(...pol(a, o.spread * k.rnd(1.05, 1.35), 0.02)), k.rock()); }
};
// Der Abgrund kennt nur Koronagold und Magenta: Blau wird dort zu blassem Gestein, von den violetten leuchtet allein der Hauptkristall
def('crystal_blue', 3, (k, v) => (k.t.id === 'citadel' ? crystal(k, v, PALE_GEM, '#5a4f6c') : crystal(k, v, BLUE_GEM, '#9fe4ff')), true);
def('crystal_violet', 3, (k, v) => (k.t.id === 'citadel' ? crystal(k, v, MAGENTA_GEM, '#b040b4', PALE_GEM) : crystal(k, v, VIOLET_GEM, '#d59bff')), true);
def('obsidian', 3, (k, v) => {
  const f = glassFacets('#7a7684', '#15141c'), n = [6, 8, 5][v]!, h = [1.7, 1.25, 2.3][v]!; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + k.rnd(-0.3, 0.3), c = i === 0; shard(k, c ? h : h * k.rnd(0.35, 0.72), c ? 0.4 : k.rnd(0.2, 0.32), f, { x: c ? 0 : Math.sin(a) * 0.5, y: -0.08, z: c ? 0 : Math.cos(a) * 0.5, tilt: c ? 0.1 : k.rnd(0.25, 0.75), dir: a, sides: 5, sh: k.rnd(0.35, 0.55), flat: 0.6 }); }
  if (k.t.id === 'ashlands') for (let i = 0; i < 3; i++) k.add(ico(0.13, 0).scale(1, 0.5, 1).move(...pol(i * 2.1 + 0.3, 0.3, 0.03)), k.glow('#ff6a1e', 1, { flicker: true })); for (let i = 0; i < 4; i++) k.add(rock(0.3, 0.17, 0.26, i + v * 5, 1).move(...pol(i * 1.6 + 0.6, 0.78, 0)), k.rock());
}, true);

// ---------------------------------------------------------------- Runen
/** keilförmiger Stein: beide Schauseiten neigen sich nach hinten, damit die Zeichen von oben lesbar sind */
const wedge = (h: number, tilt: number, lean = 0) => (p: Part) => p.map((x, y, z) => [x + lean * y * y, y, z * (1 - (tilt * y) / h)]);
def('rune_stone', 3, (k, v) => {
  const poly: [number, number][][] = [[[-0.56, -0.2], [0.58, -0.2], [0.62, 0.5], [0.5, 1.3], [0.38, 1.74], [0.02, 1.9], [-0.3, 1.72], [-0.52, 1.1], [-0.6, 0.45]], [[-0.7, -0.2], [0.66, -0.2], [0.72, 0.42], [0.56, 0.95], [0.18, 1.22], [-0.24, 1.3], [-0.62, 0.98], [-0.74, 0.4]], [[-0.44, -0.2], [0.46, -0.2], [0.5, 0.8], [0.42, 1.7], [0.3, 2.3], [-0.05, 2.12], [-0.34, 2.28], [-0.46, 1.4]]], H = [1.9, 1.3, 2.3][v]!, D = 0.62, T = wedge(H, 0.52, v === 2 ? 0.03 : 0), tone = k.stone({ topAmt: k.t.mossAmt * 0.4 });
  k.add(T(plate(poly[v]!, D, 0.09)), tone); const c = carving(), z = D / 2 + 0.012, G = k.v * 3;
  if (v === 0) { arc(c, 0, 1.3, 0.25, 0, 6.283, z, 0.06, 14); rune(c, 4, 0, 1.18, 0.24, z, 0.055); for (let i = 0; i < 2; i++) rune(c, i + 1, -0.2 + i * 0.4, 0.5, 0.42, z, 0.06); } else if (v === 1) { for (let i = 0; i < 3; i++) rune(c, i + G, -0.4 + i * 0.4, 0.48, 0.46, z, 0.065); stroke(c.cut, -0.5, 0.3, 0.5, 0.3, 0.1, z); stroke(c.lit, -0.5, 0.3, 0.5, 0.3, 0.05, z + 0.012); } else for (let i = 0; i < 4; i++) rune(c, i + G, 0, 0.32 + i * 0.44, 0.34, z, 0.06);
  applyCarving(k, c, k.t.glow, T); for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.2; k.add(rock(k.rnd(0.18, 0.32), k.rnd(0.14, 0.24), k.rnd(0.18, 0.28), i + v * 9, 1).move(...pol(a, k.rnd(0.66, 0.85), 0.03)), k.rock()); }
  if (v === 1) k.add(box(0.7, 0.24, 0.5, 0.07).rough(0.04, 3, 4).rotX(0.35).rotY(0.7).move(0.75, -0.02, 0.6), tone);
}, true);
def('monolith', 3, (k, v) => {
  const dark = k.stone({ c: k.t.id === 'woods' || k.t.id === 'hub' ? '#6d7488' : k.t.stone, lo: '#171527', topAmt: k.t.mossAmt * 0.2, edge: 0.7 }), G = k.t.glow, H = [3.9, 3.1, 4.4][v]!, D = 0.95, z = D / 2 + 0.012, T = wedge(H, 0.5), c = carving();
  for (let i = 0; i < 2; i++) k.block(2.1 - i * 0.5, 0.2, 1.7 - i * 0.45, 0, i * 0.19, 0, k.stone(), { rough: 0.03, segs: 2, bevel: 0.06, ry: i * 0.05 });
  if (v === 1) { k.add(T(plate([[-0.66, 0.3], [0.68, 0.3], [0.62, 1.5], [0.6, 2.3], [0.3, 2.12], [0.05, 2.62], [-0.28, 2.42], [-0.6, 3.05], [-0.62, 1.4]], D, 0.1)), dark); k.add(plate([[-0.36, 0], [0.32, -0.1], [0.42, 0.5], [0.05, 1.05], [-0.3, 0.7]], 0.6, 0.09).rotX(-1.25).rotY(0.6).move(1.05, 0.3, 0.75), dark); }
  else k.add(T(plate([[-0.68, 0.3], [0.7, 0.3], [0.62, 1.7], [0.7, 1.82], [0.6, H * 0.82], [0.22, H], [-0.12, H * 0.93], [-0.5, H * 0.96], [-0.6, 1.95], [-0.7, 1.8]], D, 0.1)), dark);
  const top = v === 1 ? 1.75 : H * 0.7; arc(c, 0, top, 0.33, 0, 6.283, z, 0.07, 16); arc(c, 0.1, top, 0.2, 0.5, 4.2, z, 0.075, 8); for (const s of [-1, 1]) stroke(c.lit, s * 0.3, 0.6, s * 0.3, top - 0.55, 0.05, z + 0.012), stroke(c.cut, s * 0.3, 0.6, s * 0.3, top - 0.55, 0.11, z); for (let i = 0; i < (v === 1 ? 1 : 3); i++) rune(c, i * 2 + v, 0, 0.62 + i * 0.5, 0.36, z, 0.06);
  applyCarving(k, c, G, T); if (v === 2) for (let i = 0; i < 3; i++) k.add(floe(0.24 - i * 0.05, i + 4).rotY(i * 2).move(...pol(i * 2.2 + 0.7, 0.95 - i * 0.1, 2.4 + i * 0.62)), { ...dark, move: { kind: 'hover', a: 0.09, ph: i * 0.37, d: 0.8 } }); k.debris(5, 1.3, k.stone(), 0.14, 0.3);
}, true);
def('chain_pillar', 3, (k, v) => {
  const H = [3.3, 2.2, 2.8][v]!, st = k.stone({ top: k.t.stoneLo, topAmt: 0.6 }), m = iron(k); k.block(1.3, 0.24, 1.3, 0, 0, 0, st, { rough: 0.03, segs: 2 }).block(1.02, 0.2, 1.02, 0, 0.24, 0, st, { rough: 0.02 }); const p = lathe([[0.42, 0.42], [0.38, 0.6], [0.35, H * 0.5], [0.34, H * 0.8], [0.35, H]], 10, 0.09, true); if (v === 1) p.breakTop(H - 0.25, 0.42, 2.2, 3); k.add(p, st);
  if (v === 0) { // gesprengtes Kapitell: schräg abgeschlagene Ecke, darüber eine Eisenkrone aus einwärts gebogenen Dornen
    k.add(lathe([[0.35, H], [0.4, H + 0.06], [0.58, H + 0.26], [0.6, H + 0.4], [0.5, H + 0.44], [0, H + 0.4]], 8, 0, false).rotY(0.39).rough(0.03, 3, 4).map((x, y, z) => [x, Math.min(y, H + 0.42 - Math.max(0, x * 0.9 + z * 0.5 - 0.06) * 1.1), z]), st);
    k.add(lathe([[0.6, 0], [0.66, 0.02], [0.66, 0.14], [0.6, 0.16]], 10, 0, false).rotZ(-0.1).move(0, H + 0.08, 0), m); for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.2, q = i === 2 ? 0.55 : 1; k.add(horn(pol(a, 0.63, H + 0.12), pol(a, 0.92, H + 0.12 + 0.42 * q), pol(a + 0.25, 0.5, H + 0.12 + 0.86 * q), 0.085, 5), m); }
  } else if (v === 2) { // Stumpf mit schmiedeeisernem Kettenring auf vier Armen
    k.add(lathe([[0.35, H - 0.02], [0.33, H + 0.5]], 10, 0.09).breakTop(H + 0.22, 0.3, 2.4, 8), st); const ring: V3[] = []; for (let i = 0; i <= 14; i++) ring.push([Math.sin(i * 0.4488) * 0.86, H - 0.05 + Math.sin(i * 0.4488 + 1) * 0.12, Math.cos(i * 0.4488) * 0.86]); k.add(tube(ring, [0.075], 6), m);
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.4, y = H - 0.05 + Math.sin(a + 1) * 0.12; k.add(tube([pol(a, 0.3, H - 0.42), pol(a, 0.6, H - 0.36), pol(a, 0.86, y)], [0.06, 0.055, 0.045], 5), m); if (i !== 1) sagChain(k, pol(a, 0.9, y), pol(a, 0.94, y - 0.6 - i * 0.16), 0, 0.14, true); }
  }
  const bands = v === 1 ? [0.95] : v ? [1.0] : [1.0, H - 0.55]; for (const y of bands) { k.add(lathe([[0.4, 0], [0.44, 0.02], [0.44, 0.18], [0.4, 0.2]], 10, 0, false).move(0, y, 0), m); for (let i = 0; i < 4; i++) k.add(box(0.13, 0.15, 0.09, 0.02).rotY(i * 1.571).move(...pol(i * 1.571, 0.45, y + 0.03)), bronze(k)); }
  const wind: V3[] = [], turns = v === 1 ? 0.9 : 1.15; for (let i = 0; i <= 26; i++) { const t = i / 26; wind.push(pol(t * turns * 6.283 + v, 0.47, (v === 1 ? 0.55 : 0.75) + t * (H * (v === 1 ? 0.45 : 0.6)))); } heavyChain(k, wind, 0.18);
  // Zugketten zu Bodenankern
  for (let i = 0; i < 2; i++) { const a = i * 2.3 + 0.9 + v, g = pol(a, 1.5, 0.12); sagChain(k, pol(a, 0.46, bands[bands.length - 1]! + 0.1), g, 0.28, 0.18); k.add(box(0.34, 0.2, 0.34, 0.06).rough(0.02, 4, i).rotY(a).move(g[0], -0.03, g[2]), st); k.add(horn([g[0], 0.1, g[2]], [g[0] + 0.1, 0.28, g[2]], [g[0], 0.4, g[2]], 0.05), m); } if (v === 1) k.debris(6, 1.1, st, 0.16, 0.34);
}, true);

// ---------------------------------------------------------------- Finsternis
/** gezackter Riss als Sternspindel: außen Tuschesplitter, darin Violett, Kern fast weiß */
function tear(k: Kit, H: number, R: number, y0: number, paint: Paint, seed: number, spikes: number) {
  paint = { ...paint, move: twitch(y0, H, R * 0.22, seed * 0.3) };
  const prof: [number, number][] = [], N = 8; for (let i = 0; i <= N; i++) { const t = i / N, w = Math.sin(t * Math.PI) ** 0.8; prof.push([i % N === 0 ? 0 : R * w * (i % 2 ? 1.12 : 0.78), y0 + t * H]); }
  k.add(lathe(prof, spikes * 2, 0.52, false).map((x, y, z) => { const t = (y - y0) / H; return [x + Math.sin(t * 9 + seed) * R * 0.28 * Math.sin(t * 3.14), y, z * 0.8 + Math.cos(t * 7 + seed) * R * 0.2 * Math.sin(t * 3.14)]; }), paint);
}
/** oben und unten verankert, die Kanten dazwischen zucken */
const twitch = (y0: number, H: number, a: number, ph: number): Move => ({ kind: 'flame', a: (_, y) => a * Math.sin(Math.PI * Math.min(1, Math.max(0, (y - y0) / H))), ph, d: 0.8 });
const groundCracks = (k: Kit, n: number, r: number, c: string, w = 0.1) => { const p = new Part(); for (let i = 0; i < n; i++) { let a = (i / n) * 6.283 + k.rnd(-0.25, 0.25), x = 0, z = 0; const L = r * k.rnd(0.65, 1.1); for (let j = 0; j < 4; j++) { const s = L / 4, nx = x + Math.sin(a) * s, nz = z + Math.cos(a) * s, w0 = w * (1 - j / 4), w1 = w * (1 - (j + 1) / 4) + 0.004, sx = Math.cos(a), sz = -Math.sin(a); p.quad(p.vert(x - sx * w0, 0.07, z - sz * w0), p.vert(nx - sx * w1, 0.07, nz - sz * w1), p.vert(nx + sx * w1, 0.07, nz + sz * w1), p.vert(x + sx * w0, 0.07, z + sz * w0)); x = nx; z = nz; a += k.rnd(-0.6, 0.6); } } k.add(p, k.glow(c, 0.7, { move: spread(0.5, 0.7) })); };
def('rift', 3, (k, v) => {
  const H = [2.7, 2.1, 3.2][v]!, y0 = 0.25, f = glassFacets('#7a688f', '#1c1030'); tear(k, H * 0.9, 0.3, y0 + H * 0.05, k.glow('#f3dcff'), v, 3); // Kern
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + v * 0.7, t = k.rnd(-0.12, 0.12); const p = lathe([[0, y0], [0.12, y0 + H * 0.22], [0.17, y0 + H * 0.5], [0.1, y0 + H * 0.78], [0, y0 + H * k.rnd(0.9, 1.05)]], 4, 0, false).map((x, y, z) => { const q = (y - y0) / H; return [x + 0.3 * Math.sin(q * 3.14) + Math.sin(q * 9 + i * 2) * 0.09, y, z + t]; }); k.add(p.rotY(a), k.glow(i % 2 ? '#9a35f5' : '#5a1fc4', 0.56, { move: twitch(y0, H, 0.06, i * 0.29) })); }
  // herausgesprengte Schollen, nach oben kleiner
  for (let i = 0; i < 9; i++) { const a = i * 2.4 + v, y = 0.45 + i * (H / 10), d = 0.72 + Math.sin(i * 1.7) * 0.2 + (i < 3 ? 0.22 : 0), s = k.rnd(0.13, 0.26) * (1.25 - i * 0.07); k.moving({ kind: 'hover', a: 0.05 + i * 0.007, ph: i * 0.382, d: 0.9 }, () => { if (i % 3 === 1) shard(k, s * 3.2, s * 0.62, f, { ...{ x: Math.sin(a) * d, y, z: Math.cos(a) * d }, tilt: k.rnd(-0.5, 0.5), dir: a, under: 0.35, sides: 5 }); else k.add(floe(s, i + v * 3).rotZ(k.rnd(-0.4, 0.4)).rotY(a).move(Math.sin(a) * d, y, Math.cos(a) * d), k.rock({ topAmt: 0.2 })); }); }
  groundCracks(k, 7, 1.7, '#a83cff', 0.075); for (let i = 0; i < 7; i++) { const a = i * 0.898 + 0.3; k.add(box(0.5, 0.2, 0.36, 0.06).rough(0.05, 3, i).rotX(-k.rnd(0.35, 0.7)).rotY(a).move(...pol(a, k.rnd(0.72, 0.9), 0)), k.rock()); }
  k.sparks(5, 0, 0.3, 0, { r: 0.55, h: H * 0.8, c: '#b98cff', slow: true });
}, true);
def('eclipse_shard', 3, (k, v) => {
  const f = glassFacets('#8a76a6', '#1a0f30'), g = VIOLET_GEM, h = [2.1, 1.6, 2.5][v]!, y = 0.62; // schwebender Hauptsplitter, von violetten Adern gespalten
  k.moving({ kind: 'hover', a: 0.08, d: 0.7 }, () => { for (const s of [-1, 1]) shard(k, h * (s > 0 ? 1 : 0.82), 0.36, f, { x: s * 0.2, y: y + (s > 0 ? 0 : 0.18), z: s * 0.05, tilt: 0.1, dir: s * 1.5, under: 0.26, sides: 6, sh: 0.52, flat: 0.8 }); shard(k, h * 0.92, 0.16, [k.glow('#f0d2ff'), k.glow('#c987ff'), k.glow('#a83cff')], { y: y - 0.02, under: 0.2, sides: 5, sh: 0.5 }); });
  for (let i = 0; i < 7; i++) { const a = i * 0.898 + v, d = k.rnd(0.72, 0.98), s = k.rnd(0.28, 0.6); k.moving({ kind: 'hover', a: 0.06 + (i % 3) * 0.02, ph: i * 0.382, d: 0.9 }, () => shard(k, s, s * 0.26, i % 3 ? f : g.map((q) => ({ ...q, move: undefined })) as Facets, { x: Math.sin(a) * d, y: 0.7 + (i % 4) * 0.4, z: Math.cos(a) * d, tilt: k.rnd(0.2, 0.9), dir: a, under: 0.4, sides: 5 })); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.2; k.add(box(0.54, 0.34, 0.4, 0.08).rough(0.05, 3, i + v).rotX(-k.rnd(0.25, 0.6)).rotY(a).move(...pol(a, 0.92, -0.05)), k.rock()); } groundCracks(k, 6, 1.5, '#b04bff', 0.1); k.add(lathe([[0.55, 0.05], [0, 0.06]], 9), k.glow('#7a2ad8', 0.6)); k.sparks(3, 0, 0.3, 0, { r: 0.5, h: 1.6, c: '#c79bff', slow: true });
}, true);

// ---------------------------------------------------------------- Aschelande
def('lava_vent', 3, (k, v) => {
  const ash = k.rock({ c: '#5c4c48', lo: '#120b0a', top: '#8a7a72', topAmt: 0.35 }), cone = (x: number, z: number, R: number, H: number, s: number) => { const r0 = R * 0.36, p = lathe([[R, -0.1], [R * 0.8, H * 0.28], [R * 0.56, H * 0.66], [R * 0.45, H], [r0, H * 0.97], [r0 * 0.8, H * 0.7]], 11, 0.16, false).rough(R * 0.09, 2.2 / R, s); k.add(p.move(x, 0, z), ash); k.add(lathe([[r0 * 1.15, H * 0.76], [0, H * 0.84]], 9).move(x, 0, z), k.glow('#ffa030', 0.8, { flicker: true, move: spread(0.4, 1, x, z, 1.2) })); for (let i = 0; i < 4; i++) { const a = i * 1.7 + s, q: V3[] = [[0.42, 1.02], [0.52, 0.8], [0.68, 0.5], [0.88, 0.2], [1.1, 0.03]].map(([d, y]) => [x + Math.sin(a + d! * 0.3) * R * d!, H * y! + 0.05, z + Math.cos(a + d! * 0.3) * R * d!]); k.add(tube(q, [0.075, 0.05, 0.055, 0.07, 0.02].map((w) => w * R * 1.15), 5, 0.3, i), k.glow(i % 2 ? '#f04a10' : '#ff7a24', 0.62, { flicker: true, move: { kind: 'shine', a: 0.7, d: 0.8, ph: (px, _y, pz) => Math.hypot(px - x, pz - z) * 1.1 + i * 0.31 } })); } };
  if (v === 2) { groundCracks(k, 5, 1.9, '#ff6a1e', 0.2); for (let i = 0; i < 9; i++) { const a = i * 0.7; k.add(rock(0.34, 0.34, 0.28, i, 1).rotX(-0.3).rotY(a).move(...pol(a, 0.72, 0)), ash); } k.add(lathe([[0.6, 0.1], [0, 0.16]], 9), k.glow('#ff9a2a', 0.75, { flicker: true, move: spread(0.4, 1, 0, 0, 1.2) })); k.sparks(4, 0, 0.2, 0, { r: 0.3, h: 1.1, c: '#ffb548' }); k.smoke(0, 0.35, 0, 1.9, 0.065, '#cfc5c6', '#665c6b'); return; }
  cone(0, 0, 1.05, v ? 0.72 : 1.0, v + 1); if (v === 1) { cone(1.1, 0.5, 0.55, 0.85, 7); cone(-0.75, 0.9, 0.45, 0.5, 9); } groundCracks(k, 5, 1.8, '#ff5a18', 0.09); for (let i = 0; i < 5; i++) k.add(rock(0.28, 0.24, 0.26, i + 3, 1).move(...pol(i * 1.26, 1.15, 0)), ash);
  const H = v ? 0.72 : 1; k.sparks(5, 0, H * 0.85, 0, { r: 0.24, h: 1.2, c: '#ffb548' }); k.smoke(0, H, 0, 2.1, 0.07, '#cfc5c6', '#665c6b');
});
/** Riesengerippe: 0 langer Brustkorb, 1 Schädel am Fußpunkt mit kurzem Halsansatz, 2 halb versunkener, zerbrochener Rest. Der Schädel liegt am Ursprung. */
def('giant_ribs', 3, (k, v) => {
  const bone = k.bone({ top: k.t.moss, topAmt: k.t.mossAmt * 0.25, lo: '#7d6f54', vary: 0.1 }), n = [5, 3, 4][v]!, gap = [1.4, 1.0, 1.3][v]!, z0 = [-2.8, -3.7, -1.95][v]!, size = [1, 0.8, 0.72][v]!;
  for (let i = 0; i < n; i++) { const z = z0 + i * gap, big = (Math.sin(((i + 1) / (n + 1)) * Math.PI) * 0.55 + 0.6) * size; for (const s of [-1, 1]) { const cut = (i * 3 + (s > 0 ? 1 : 0) + v) % (v === 2 ? 2 : 5) === 1 ? 0.55 - (v === 2 ? (i % 3) * 0.1 : 0) : 1, path: V3[] = [], rad: number[] = []; for (let j = 0; j <= 9; j++) { const t = (j / 9) * cut, a = t * 2.35; path.push([s * (0.55 + Math.sin(a) * 1.5) * big + s * 0.2 + (v === 2 ? s * 0.25 : 0), -0.25 + (1 - Math.cos(a)) * 2.1 * big, z + t * t * 0.7 + Math.sin(i * 5 + t * 2) * 0.08]); rad.push((0.25 - t * 0.18) * (0.7 + big * 0.35) * (j === 9 && cut === 1 ? 0.2 : 1)); } k.add(tube(path, rad, 6, 0.1, i * 2 + s), bone); if (cut < 1 && i % 2 === 0) { const e = path[9]!; k.add(tube([[e[0] + s * 0.5, 0.12, e[2] + 0.4], [e[0] + s * 1.0, 0.2, e[2] + 0.7], [e[0] + s * 1.3, 0.05, e[2] + 1.2]], [0.13, 0.12, 0.03], 6), bone); } } }
  for (let i = 0; i < n + 1; i++) { const z = z0 - 0.4 + i * gap * 0.92; if (v === 2 && i === 2) continue; k.add(rock(0.36, 0.34, 0.4, i, 1).move(0, 0.08, z), bone); k.add(horn([0, 0.2, z + 0.06], [0, 0.6, z], [0, 0.95, z - 0.36], 0.17), bone); for (const s of [-1, 1]) k.add(horn([s * 0.2, 0.16, z], [s * 0.6, 0.28, z], [s * 0.72, 0.02, z + 0.12], 0.13), bone); }
  if (v === 1) skull(k, 0, 0.22, 0.35, 0.95, bone);
}, true);
/** Schädel einer Riesenbestie, Blick nach +Z */
export function skull(k: Kit, x: number, y: number, z: number, s: number, bone: Paint) {
  const G = (px: number, py: number, pz: number, a: number, b: number, c: number, r: number) => Math.exp(-((px - a) ** 2 + (py - b) ** 2 + (pz - c) ** 2) / (r * r));
  const p = ico(1, 3).map((px, py, pz) => { const f = Math.max(0, pz); let X = px * (0.95 - f * 0.34), Y = py * (0.74 - f * 0.2) - f * 0.14, Z = pz * (pz > 0 ? 1.55 : 0.95); for (const q of [-1, 1]) { const e = G(px, py, pz, q * 0.66, 0.3, 0.68, 0.34); X -= q * e * 0.34; Z -= e * 0.42; const b = G(px, py, pz, q * 0.55, 0.72, 0.42, 0.26); Y += b * 0.26; X += q * b * 0.12; const c = G(px, py, pz, q * 0.75, -0.25, 0.55, 0.3); X += q * c * 0.16; const nn = G(px, py, pz, q * 0.16, 0.25, 0.98, 0.13); Z -= nn * 0.4; Y -= nn * 0.1; } if (Y < -0.42) Y = -0.42 + (Y + 0.42) * 0.2; return [X, Y, Z]; });
  k.add(p.scale(s).rotX(0.08).move(x, y + 0.2 * s, z), bone); for (const q of [-1, 1]) { k.add(ico(0.3 * s, 1).scale(0.85, 0.75, 0.75).move(x + q * 0.44 * s, y + 0.4 * s, z + 0.7 * s), { c: '#1c1a1c', lo: '#0c0b0c', vivid: true, vary: 0 }); k.add(tube([[x + q * 0.6 * s, y + 0.56 * s, z - 0.1 * s], [x + q * 1.1 * s, y + 0.72 * s, z - 0.42 * s], [x + q * 1.52 * s, y + 0.62 * s, z - 0.3 * s], [x + q * 1.68 * s, y + 0.44 * s, z + 0.16 * s], [x + q * 1.5 * s, y + 0.5 * s, z + 0.56 * s]], [0.27 * s, 0.24 * s, 0.18 * s, 0.11 * s, 0.02], 8, 0.12, q + 2), { ...bone, c: '#8d7c62' }); for (let i = 0; i < 3; i++) k.add(horn([x + q * (0.44 - i * 0.055) * s, y - 0.12 * s, z + (0.75 + i * 0.2) * s], [x + q * (0.46 - i * 0.055) * s, y - 0.3 * s, z + (0.76 + i * 0.2) * s], [x + q * (0.42 - i * 0.05) * s, y - 0.44 * s, z + (0.72 + i * 0.2) * s], 0.075 * s, 4), bone); }
}
def('forge_ruin', 2, (k, v) => {
  const st = k.stone({ c: '#7c6d69', lo: '#1c1211' }), m = iron(k), S = v ? -1 : 1, hearth: [number, number] = [0, -0.5];
  // Esse: gemauerter Trog mit Feuerloch, dahinter der geborstene Kamin
  k.masonry(2.6, 1.0, 0.5, st, { z: hearth[1] + 0.75, bh: 0.5, bw: 0.8, hole: (x, y) => Math.abs(x) < 0.5 && y < 0.62 }); for (const s of [-1, 1]) k.masonry(1.3, 1.0, 0.5, st, { x: s * 1.12, z: hearth[1] - 0.05, ry: 1.571, bh: 0.5, bw: 0.8 });
  k.block(2.0, 0.6, 1.2, 0, 0, hearth[1] - 0.05, k.rock({ c: '#3a2c28', lo: '#0b0605' })); coals(k, 0, 0.7, hearth[1], 0.72, 13); k.add(box(0.9, 0.5, 0.3, 0.05).move(0, 0.04, hearth[1] + 0.68), k.glow('#ff7a24', 1, { flicker: true })); flames(k, 0.1, 0.78, hearth[1] + 0.05, 0.8, 0.42, 5);
  k.masonry(2.7, 3.1, 0.6, st, { z: hearth[1] - 0.95, bh: 0.45, bw: 0.85, top: (x) => 2.1 + (v ? x : -x) * 0.75 + Math.sin(x * 5) * 0.22 }); for (const s of [-1, 1]) k.block(0.4, 1.5, 0.75, s * 1.05, 0.95, hearth[1] - 0.45, st, { rough: 0.03, segs: 3, rx: -0.12 }); k.block(2.5, 0.3, 0.42, 0, 1.62, hearth[1] - 0.25, st, { rough: 0.03, segs: 4, rz: S * 0.05 });
  // Amboss auf Eichenklotz
  const ax = S * 1.7, az = 1.15; k.add(lathe([[0.42, -0.05], [0.36, 0.1], [0.35, 0.52]], 10, 0.05).move(ax, 0, az), k.wood()); k.add(lathe([[0.38, 0], [0.4, 0.02], [0.4, 0.08], [0.38, 0.1]], 10, 0, false).move(ax, 0.34, az), m); k.add(plate([[-0.24, 0], [0.24, 0], [0.14, 0.12], [0.16, 0.24], [0.4, 0.28], [0.4, 0.44], [-0.26, 0.44], [-0.62, 0.4], [-0.26, 0.26], [-0.14, 0.12]], 0.3, 0.035).move(ax, 0.52, az), iron(k, { c: '#9aa2b2' })); k.add(box(0.34, 0.15, 0.17, 0.03).rotY(0.5).move(ax + 0.12, 0.96, az), m); k.add(tube([[ax + 0.12, 1.03, az], [ax + 0.42, 1.06, az + 0.55]], [0.035, 0.04], 5), k.wood());
  // Löschtrog, Barren, Werkzeugkette
  const tx = -S * 1.75; k.add(box(0.72, 0.52, 1.3, 0.07, 3).rough(0.02, 3, 5).move(tx, 0, 0.75), st); k.add(box(0.5, 0.05, 1.08, 0).move(tx, 0.5, 0.75), { c: '#4f7488', lo: '#1c3340', gloss: 0.9, move: glint(0.4) }); for (let i = 0; i < 4; i++) k.add(box(0.36, 0.13, 0.16, 0.03).rotY(0.2 + i * 0.5).move(tx + 0.1, 0.02 + (i > 1 ? 0.14 : 0), 1.75 + (i % 2) * 0.24), i === 3 ? k.glow('#ff8a34') : m);
  sagChain(k, [S * 1.2, 1.95, hearth[1] - 0.2], [S * 1.9, 0.1, 0.2], 0.12, 0.12); k.debris(9, 2.3, st, 0.18, 0.42, 0, 0.6); k.smoke(0.05, 1.0, hearth[1] + 0.2, 2.8, 0.08);
}, true);
