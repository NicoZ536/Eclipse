/** Wahrzeichen aus Aschelanden und Wüste: Kohleturm, Salzberg, Esel, Zolltor, Kuppelgerippe, Tür des Leuchtturms, Schiffsrumpf, verhängter Spiegel. Vorderseite +z. */
import { flutter, swing, type Move } from '../core/move';
import { SURF, type Paint } from '../geo/Geo';
import { box, ico, lathe, Part, plate, rock, tube, type V3 } from '../geo/Part';
import { noise3 } from '../core/noise';
import { ashlar, brass, brassLantern, heap as sandHeap, linen as sheetPaint, tileBlue } from './desertKit';
import { mirrorStand } from './desertThings';
import { mound } from './frost';
import { def, type Kit } from './kit';
import { heavyChain, stroke } from './magicKit';
import { finish, gilt, linen, weave, wrought } from './morningKit';
import { beam, carved, loft, pennant, rope, timber, voussoirs, wall, wrap } from './stonework';

const TAU = Math.PI * 2;
const plank = (k: Kit, o: Partial<Paint> = {}): Paint => timber(k, { c: '#80664e', lo: '#382a22', ...o });
const COAL: Paint = { c: '#4b444c', lo: '#1b171f', vary: 0.34, edge: 0.8, surf: SURF.stone, gloss: 0.3 };

/** Kohleturm: Balkengerüst, darauf der volle Kasten, davor die Schütte bis zum Boden */
def('coal_tower', 1, (k) => {
  const W = plank(k), D = plank(k, { c: '#5f4b3e', lo: '#2a2020' }), I = wrought(k), H = 3.5, a = 1.38, b = 1.1;
  for (const x of [-1, 1]) for (const z of [-1, 1]) { k.add(box(0.66, 0.3, 0.66, 0.05).move(x * a, 0, z * a), k.stone()); k.add(beam([x * a, 0.2, z * a], [x * b, H, z * b], 0.28, 0.28, x + z * 2), W); }
  // Kreuzstreben auf drei Seiten, vorn bleibt der Weg zur Schütte frei
  for (let s = 0; s < 4; s++) { const turn = (p: Part) => p.rotY((s * Math.PI) / 2); if (s) { k.add(turn(beam([-1.32, 0.5, a], [1.18, 3.1, b + 0.08], 0.15, 0.15, s)), D); k.add(turn(beam([1.32, 0.5, a + 0.1], [-1.18, 3.1, b + 0.18], 0.15, 0.15, s + 5)), D); } for (const [y, r] of [[1.75, 1.26], [3.36, 1.16]] as const) k.add(turn(box(r * 2 + 0.3, 0.2, 0.2, 0.03).move(0, y, r)), D); }
  // Kasten: nach oben weiter, stehende Bohlen mit zwei Eisenbändern
  for (let s = 0; s < 4; s++) { const turn = (p: Part) => p.rotY((s * Math.PI) / 2); for (let i = 0; i < 6; i++) { const u = (i + 0.5) / 6 - 0.5; k.add(turn(beam([u * 2.5, H - 0.06, 1.2], [u * 3.1, H + 1.86 + ((i * 7 + s * 3) % 5) * 0.05, 1.5], 0.44, 0.12, i + s * 6)), i % 3 ? W : D); } for (const [y, r] of [[H + 0.34, 1.33], [H + 1.46, 1.52]] as const) k.add(turn(box(r * 2 + 0.12, 0.16, 0.08, 0.02).move(0, y, r + 0.02)), I); k.add(turn(beam([1.24, H - 0.06, 1.24], [1.56, H + 2.0, 1.56], 0.22, 0.22, s)), D); }
  k.add(box(2.6, 0.14, 2.6, 0.02).move(0, H - 0.1, 0), D);
  k.add(lathe([[1.5, H + 1.5], [1.42, H + 1.78], [0.9, H + 2.2], [0.3, H + 2.46], [0.001, H + 2.5]], 14, 0, false).rough(0.12, 2.2, 7), COAL); for (let i = 0; i < 14; i++) { const q = i * 2.4, r = 0.3 + (i / 14) * 1.05; k.add(rock(0.24, 0.2, 0.22, i, 0, 4).move(Math.sin(q) * r, H + 2.44 - r * 0.46, Math.cos(q) * r), COAL); }
  // Schütte mit Wangen, der Schieber steht einen Spalt offen
  const s0: V3 = [0, H + 0.3, 1.36], s1: V3 = [0, 0.62, 3.5]; k.add(beam(s0, s1, 0.98, 0.1, 3), W); for (const s of [-1, 1]) { k.add(beam([s * 0.52, s0[1] + 0.12, s0[2]], [s * 0.52, s1[1] + 0.12, s1[2]], 0.1, 0.36, s), D); k.add(beam([s * 0.44, 0, 2.98], [s * 0.44, 1.18, 2.98], 0.14, 0.14, s + 3), D); }
  k.add(box(1.0, 0.66, 0.1, 0.02).move(0, H + 0.4, 1.46), I); k.add(rope([0.36, H + 1.02, 1.5], [0.72, 0.9, 2.1], 0.12, 0.028), { c: '#cdb98a', lo: '#75643f' });
  for (let i = 0; i < 9; i++) { const t = 0.12 + (i / 9) * 0.86; k.add(rock(0.17, 0.13, 0.16, i + 20, 0, 4).move((((i * 7) % 5) / 5 - 0.4) * 0.66, s0[1] + (s1[1] - s0[1]) * t + 0.16, s0[2] + (s1[2] - s0[2]) * t), COAL); }
  k.add(lathe([[1.0, -0.06], [0.86, 0.16], [0.46, 0.46], [0.001, 0.62]], 12, 0, false).rough(0.09, 2.6, 4).move(0, 0, 3.9), COAL); for (let i = 0; i < 8; i++) k.add(rock(0.2, 0.17, 0.2, i + 40, 0, 4).move(Math.sin(i * 2.4) * 0.86, 0.12, 3.9 + Math.cos(i * 2.4) * 0.72), COAL);
  finish(k, 1.6, 0.06);
}, true);

const SALT: Paint = { c: '#eef0ee', lo: '#a9b0c0', vary: 0.05, edge: 0.2, surf: SURF.leaf, smooth: true, noAo: true, glow: 0.1, gloss: 0.1 };
/** Salzberg: weiche Halde, an einer Flanke wachsen kantige Kristalle; eine Schaufel steckt darin */
def('salt_hill', 1, (k) => {
  const FACE: Paint = { c: '#dfe9ee', lo: '#93a3b8', vary: 0.14, edge: 0.95, surf: SURF.stone, glow: 0.14, gloss: 0.7 }, top = (x: number, y: number, z: number): V3 => [x + Math.sin(y * 1.1) * 0.12, y * (0.97 + noise3(x * 0.8, 3, z * 0.8, 5) * 0.08), z];
  k.add(lathe([[2.1, -0.12], [1.98, 0.16], [1.56, 0.82], [1.06, 1.62], [0.54, 2.3], [0.2, 2.62], [0.001, 2.7]], 20, 0, false).rough(0.09, 1.1, 3).map(top), SALT); k.add(mound(1.2, 0.9, 0.95, 8).move(-1.35, 0, 0.86), SALT); k.add(mound(0.9, 0.6, 0.8, 5).move(0.5, 0, 1.55), SALT);
  for (const [x, z, s, h, a, t] of [[1.5, 0.5, 0.62, 1.7, 0.3, -0.26], [1.95, -0.16, 0.5, 1.2, 0.9, -0.42], [1.02, 1.12, 0.46, 1.15, 0.1, -0.2], [1.72, 1.02, 0.4, 0.8, 0.6, -0.5], [2.05, 0.6, 0.32, 0.55, 1.2, -0.6], [1.1, -0.1, 0.44, 2.05, 0.5, -0.16], [0.72, 1.6, 0.26, 0.5, 0.9, 0.3]] as const) k.add(box(s, h, s * 0.86, s * 0.12).rotY(a).rotZ(t).move(x, -0.1, z), FACE);
  k.add(tube([[-0.7, 1.3, 1.0], [-0.96, 2.36, 1.56]], [0.045, 0.045], 5), plank(k)); k.add(box(0.36, 0.08, 0.1, 0.02).rotZ(0.24).move(-0.98, 2.36, 1.58), plank(k)); k.add(plate([[-0.2, -0.3], [0.2, -0.3], [0.2, 0.16], [-0.2, 0.16]], 0.04, 0.01).rotX(0.5).move(-0.66, 1.24, 0.92), wrought(k)); finish(k, 1.25, 0.12);
}, true);

/** Kopf und Hals nicken, die Ohren zucken, der Schweif pendelt: `a` wächst mit dem Abstand vom Gelenk */
const nod = (x0: number, reach: number, a: number, ph: number, d = 0.5): Move => ({ kind: 'hover', a: (x) => a * Math.min(1, Math.max(0, (x - x0) / reach)) ** 1.5, ph, d });
/** Esel, Kopf nach rechts (+x): 0 stehend mit Decke · 1 liegend, die Beine untergeschlagen */
def('donkey', 2, (k, v) => {
  const lie = v === 1, HIDE: Paint = { c: '#9b8b7d', lo: '#594b4c', surf: SURF.leaf, vary: 0.05, edge: 0.15, smooth: true }, PALE: Paint = { ...HIDE, c: '#e0d3bd', lo: '#a08f80' }, MANE: Paint = { ...HIDE, c: '#51434a', lo: '#30262e' }, y = lie ? -0.6 : 0;
  // Rumpf als eine Haut: [x, Mitte, halbe Höhe, halbe Breite]
  const ring = ([x, m, h, w]: readonly number[]): V3[] => Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * TAU; return [x!, m! + y + Math.cos(a) * h!, Math.sin(a) * w! * (Math.cos(a) < 0 ? 1.04 : 0.94)]; });
  const body = [[-0.76, 1.08, 0.03, 0.03], [-0.73, 1.06, 0.2, 0.17], [-0.6, 1.02, 0.3, 0.27], [-0.32, 0.99, 0.33, 0.31], [0.02, 0.96, 0.34, 0.33], [0.32, 0.99, 0.32, 0.29], [0.54, 1.04, 0.27, 0.22], [0.68, 1.08, 0.18, 0.15], [0.72, 1.1, 0.03, 0.03]].map(ring); k.add(loft(body), HIDE); k.add(loft([[-0.5, 0.76, 0.05, 0.2], [0, 0.7, 0.06, 0.26], [0.4, 0.77, 0.05, 0.19]].map(ring), true, true), PALE);
  const M = nod(0.45, 0.7, 0.07, 0.2), Y = lie ? y + 0.02 : 0; k.moving(M, () => {
    k.add(tube([[0.44, 1.08 + Y, 0], [0.68, 1.3 + Y, 0], [0.86, 1.53 + Y, 0]], [0.25, 0.19, 0.155], 10), HIDE); k.add(tube([[0.78, 1.63 + Y, 0], [0.98, 1.57 + Y, 0], [1.18, 1.42 + Y, 0], [1.3, 1.31 + Y, 0]], [0.13, 0.17, 0.125, 0.115], 10), HIDE); k.add(ico(0.135, 1).scale(1.12, 0.95, 1).move(1.31, 1.29 + Y, 0), PALE); for (const s of [-1, 1]) { k.add(ico(0.03, 0).move(1.42, 1.32 + Y, s * 0.055), MANE); k.add(ico(0.05, 1).scale(1, 1, 0.5).move(1.05, 1.58 + Y, s * 0.145), PALE); k.add(ico(0.032, 0).move(1.065, 1.58 + Y, s * 0.168), { c: '#241a22', lo: '#241a22', vary: 0, edge: 0 }); }
    k.add(tube([[0.42, 1.3 + Y, 0], [0.62, 1.47 + Y, 0], [0.8, 1.71 + Y, 0], [0.92, 1.73 + Y, 0]], [0.04, 0.07, 0.07, 0.045], 5), MANE);
  });
  // Ohren: lang, innen hell, jedes zuckt für sich
  for (const s of [-1, 1]) { const ear = plate([[-0.03, 0], [0.05, 0], [0.1, 0.2], [0.075, 0.4], [0.015, 0.52], [-0.05, 0.38], [-0.075, 0.18]], 0.05, 0.02), at = (p: Part) => p.rotY(0.5 * s).rotX(s * 0.34).rotZ(s > 0 ? 0.1 : 0.36).move(0.84, 1.68 + Y, s * 0.085), move: Move = { kind: 'hang', a: (_x, q) => Math.max(0, q - 1.68 - Y) * 0.16, ph: s * 0.23, d: 1.3 }; const inner = ear.clone().scale(0.58, 0.74, 0.5).move(0.005, 0.05, 0.03); k.add(at(ear), { ...HIDE, move }); k.add(at(inner), { ...PALE, c: '#c9ab98', move }); }
  k.add(tube([[-0.72, 1.16 + y, 0], [-0.86, 1.02 + y, 0.01], [-0.88, lie ? 0.2 : 0.72, lie ? 0.12 : 0.02]], [0.05, 0.04, 0.035], 6), { ...HIDE, move: swing(1.16 + y, 0.12, 0.5) }); k.add(lathe([[0.001, -0.26], [0.07, -0.16], [0.06, -0.04], [0.001, 0.04]], 7).move(-0.88, lie ? 0.24 : 0.7, lie ? 0.12 : 0.02), { ...MANE, move: swing(1.16 + y, 0.12, 0.5) });
  const HOOF: Paint = { c: '#4a3f46', lo: '#2a222a', vary: 0.05, edge: 0.4 };
  if (lie) { // vorn untergeschlagen, hinten zur Seite gelegt
    for (const s of [-1, 1]) { k.add(tube([[0.46, 0.3, s * 0.2], [0.8, 0.16, s * 0.24], [0.92, 0.1, s * 0.22]], [0.12, 0.085, 0.07], 7), HIDE); k.add(tube([[0.92, 0.09, s * 0.22], [0.66, 0.06, s * 0.3], [0.5, 0.06, s * 0.31]], [0.068, 0.058, 0.06], 7), HIDE); k.add(ico(0.075, 0).move(0.46, 0.06, s * 0.31), HOOF); k.add(ico(1, 1).scale(0.28, 0.2, 0.13).move(-0.42, 0.24, s * 0.28), HIDE); k.add(tube([[-0.24, 0.12, s * 0.36], [-0.5, 0.07, s * 0.42], [-0.08, 0.06, s * 0.42]].slice(1) as V3[], [0.07, 0.055], 7), HIDE); k.add(ico(0.075, 0).move(-0.02, 0.06, s * 0.42), HOOF); }
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.5 + ((i * 0.618) % 1) * 0.55; k.add(box(0.5, 0.05, 0.07, 0).rotY(a * 1.7).rotZ(((i % 5) - 2) * 0.05).move(Math.sin(a) * r * 1.3, -0.01 + (i % 3) * 0.02, Math.cos(a) * r * 0.8), { c: i % 3 ? '#d9b566' : '#c39d50', lo: '#8f7140', vary: 0.1, edge: 0.2, noAo: true }); }
  } else {
    for (const s of [-1, 1]) for (const [x, lean] of [[0.47, 0.02], [-0.54, -0.07]] as const) { const off = s > 0 ? 0.07 : -0.05, up = x < 0 ? 0.19 : 0.135; k.add(tube([[x, 1.0, s * 0.17], [x + lean + off * 0.4, 0.66, s * 0.185], [x - lean + off, 0.44, s * 0.18], [x + off, 0.12, s * 0.18]], [up, up * 0.68, 0.07, 0.052], 8), HIDE); k.add(lathe([[0.085, 0], [0.075, 0.1], [0.055, 0.14]], 8).move(x + off, 0, s * 0.18), HOOF); }
  }
  // gerollte Decke mit Streifen und Gurt
  k.add(loft([[-0.3, 1.0, 0.36, 0.35], [0.12, 0.98, 0.365, 0.36]].map((q) => ring(q).slice(0, 5).concat(ring(q).slice(8))).map((r) => [...r.slice(5), ...r.slice(0, 5)]), false), linen({ c: '#8a6d8e', lo: '#54426a', glow: 0.05 })); for (const x of [-0.27, 0.09]) k.add(loft([[x - 0.03, 0.99, 0.375, 0.365], [x + 0.03, 0.99, 0.375, 0.365]].map((q) => ring(q).slice(0, 5).concat(ring(q).slice(8))).map((r) => [...r.slice(5), ...r.slice(0, 5)]), false), linen({ c: '#d9b565', lo: '#8a6a34', glow: 0.1 }));
  finish(k, 1.45, 0.08);
}, true);

/** Zolltor: zwei runde Türme, dazwischen 6,4 m freie Durchfahrt unter dem Wehrgang; gedacht für Größe 1,25 */
def('toll_gate', 1, (k) => {
  const X = 4.25, R = 1.02, W = plank(k), D = plank(k, { c: '#5f4b3e', lo: '#2a2020' }), I = wrought(k), roof = k.wood({ c: '#7b5a50', lo: '#3a2a30', vary: 0.18 });
  for (const s of [-1, 1]) {
    const at = (p: Part) => p.move(s * X, 0, 0); k.add(at(lathe([[R + 0.24, -0.05], [R + 0.22, 0.4], [R + 0.05, 0.62]], 16, 0, false).rough(0.02, 2)), k.stone()); wall(k, TAU * R, 4.7, 0.34, { bh: 0.52, bw: 0.86, back: 'none', xf: (p) => at(wrap(R - 0.15, 0.012)(p.move(0, 0.4, 0))) });
    k.add(at(lathe([[R, 4.86], [R + 0.26, 5.08], [R + 0.26, 5.3], [R + 0.1, 5.32]], 16)), carved(k)); for (let i = 0; i < 8; i++) k.add(at(box(0.44, 0.44, 0.26, 0.04).rough(0.015, 2, i).move(0, 5.3, R + 0.12).rotY((i / 8) * TAU + 0.2)), k.stone());
    // linker Turm mit Spitzdach, der rechte steht offen
    if (s < 0) { k.add(at(lathe([[R + 0.36, 5.62], [R * 0.94, 5.98], [R * 0.5, 6.9], [0.05, 7.9]], 14, 0.03, false)), roof); k.add(at(lathe([[R + 0.36, 5.56], [R + 0.36, 5.66]], 14, 0, false)), D); for (let i = 0; i < 4; i++) k.add(at(box(0.14, 0.44, 0.14, 0.02).move(0, 5.3, R - 0.2).rotY((i / 4) * TAU)), D); k.add(at(tube([[0, 7.8, 0], [0, 8.7, 0]], [0.045, 0.03], 5)), I); k.drape(0.9, 0.5, s * X + 0.5, 8.62, 0, 0, pennant(k), 0.25); } else { k.add(at(box(1.0, 0.1, 1.0, 0.02).rotY(0.5).move(0, 5.3, 0)), W); k.add(at(tube([[0, 5.3, 0], [0, 6.7, 0]], [0.05, 0.04], 5)), I); k.add(at(lathe([[0.2, 6.6], [0.4, 6.78], [0.42, 6.92], [0.3, 6.92], [0.001, 6.8]], 9, 0, false)), I); k.flame(s * X, 6.84, 0, 0.42); k.flame(s * X + 0.14, 6.84, 0.1, 0.28); }
    for (const [y, a] of [[1.7, 0], [3.4, 0.7 * -s], [3.0, 0]] as const) if (y !== 3) k.add(at(box(0.18, 0.62, 0.1, 0.01).move(0, y, R + 0.03 - y * 0.012).rotY(a)), { c: '#241d2c', lo: '#241d2c', vary: 0, edge: 0 }); k.add(at(plate([[-0.42, 0], [0.42, 0], [0.42, 0.52], [0, 1.0], [-0.42, 0.52]].map(([x, y]): [number, number] => [x!, 1.0 - y!]).reverse(), 0.08, 0.03).move(0, 2.44, R + 0.04)), linen({ c: '#8a4f6c', lo: '#4a2a44', glow: 0.06, vivid: true })); k.add(at(lathe([[0.2, 0], [0.2, 0.05], [0.001, 0.07]], 12, 0, false).rotX(1.571).move(0, 3.02, R + 0.07)), gilt(k));
  }
  // Wehrgang: zwei schwere Balken, Bohlen und Brüstung mit Pfosten; darunter hängt die Schranke hochgezogen
  const w = X - R + 0.1; for (const z of [-0.42, 0.42]) { k.add(beam([-w, 4.42, z], [w, 4.42, z], 0.34, 0.26, z), D); for (const s of [-1, 1]) k.add(beam([s * (w - 0.02), 3.42, z], [s * (w - 1.05), 4.34, z], 0.2, 0.2, s), D); } for (let i = 0; i < 15; i++) k.add(box(w * 2 / 15 - 0.03, 0.1, 1.24, 0.02).rough(0.01, 3, i).move(-w + (i + 0.5) * (w * 2 / 15), 4.6, (i % 3) * 0.02), i % 4 ? W : D);
  for (const z of [-0.56, 0.56]) { for (let i = 0; i < 6; i++) k.add(box(0.13, 0.86, 0.13, 0.02).move(-w + 0.3 + i * ((w * 2 - 0.6) / 5), 4.7, z), D); k.add(box(w * 2, 0.13, 0.17, 0.03, 4).move(0, 5.48, z), W); k.add(box(w * 2, 0.3, 0.07, 0.02, 4).move(0, 4.98, z), W); }
  k.add(plate([[-1.0, 0], [1.0, 0], [1.0, 0.7], [0, 0.98], [-1.0, 0.7]], 0.12, 0.04).move(0, 4.56, 0.7), W); for (const x of [-0.42, 0, 0.42]) k.add(lathe([[0.2, 0], [0.2, 0.05], [0.13, 0.06], [0.001, 0.05]], 14, 0, false).rotX(1.571).move(x, 4.96, 0.76), gilt(k)); // drei Münzen
  k.moving(swing(5, 0.02, 0.1), () => { k.add(tube([[-w + 0.1, 3.62, 0.1], [w - 0.4, 3.98, 0.1]], [0.09, 0.075], 7), W); for (let i = 0; i < 6; i++) { const t = i / 6 + 0.06, p: V3 = [-w + 0.1 + (w * 2 - 0.5) * t, 3.62 + 0.36 * t, 0.1]; k.add(lathe([[0.105, -0.16], [0.105, 0.16]], 7, 0, false).rotZ(-1.52).move(...p), linen({ c: '#e4d8ba', lo: '#a6977a' })); } }); heavyChain(k, [[1.9, 4.44, 0.1], [1.9, 3.9, 0.1]], 0.12, I);
  finish(k, 1.55, 0.05);
}, true);

/** Kuppelgerippe der Sternwarte: vier Bögen, oben ein Reif; gedacht für Größe 1,5 (14 m weit). Man läuft darunter hindurch. */
def('dome_ribs', 1, (k) => {
  const M = k.metal({ c: '#a98a58', lo: '#4a4a44', edge: 0.9, vary: 0.2, vivid: true }), I = wrought(k), S = carved(k), R = 4.55, H = 4.9, P = (a: number, t: number, r = 0): V3 => { const q = Math.cos(t) * (R + r) , y = 0.5 + Math.sin(t) * (H + r); return [Math.sin(a) * q, y, Math.cos(a) * q]; };
  const feet = [0.25, 0.75, 1.25, 1.75].map((q) => q * Math.PI), T1 = 1.42;
  feet.forEach((a, i) => {
    const [x, , z] = P(a, 0); k.add(box(1.0, 0.56, 1.0, 0.07).rough(0.02, 2, i).rotY(a).move(x, 0, z), S); k.add(box(0.72, 0.24, 0.72, 0.04).rotY(a).move(x, 0.54, z), k.stone());
    // Doppelrippe mit Stegen; die vierte ist abgeknickt
    const end = i === 3 ? 0.98 : T1, n = 12, line = (r: number) => Array.from({ length: n + 1 }, (_, j) => P(a, 0.05 + ((end - 0.05) * j) / n, r)); k.add(tube(line(0.16), [0.12], 5), M); k.add(tube(line(-0.2), [0.085], 5), M); for (let j = 1; j < n; j++) { const t = 0.05 + ((end - 0.05) * j) / n; k.add(tube([P(a, t, 0.16), P(a, t + (j % 2 ? 0.07 : -0.07), -0.2)], [0.05], 4), I); }
    for (const t of [0.3, 0.72, 1.1]) if (t < end) k.add(ico(0.17, 0).move(...P(a, t, 0.18)), I);
  });
  { const a = feet[3]!, p = P(a, 0.98, 0), q: V3 = [p[0] * 0.72, p[1] - 0.1, p[2] * 0.72], e: V3 = [p[0] * 0.5, p[1] - 1.1, p[2] * 0.5]; k.add(tube([p, q, e], [0.13, 0.11, 0.05], 5), { ...M, move: swing(p[1], 0.03, 0.4) }); }
  // Querreifen: unten zwischen drei Bögen, oben der offene Ring, in dem einst das Fernrohr stand
  const ringAt = (t: number, a0: number, a1: number, r: number) => { const n = Math.max(4, Math.round((a1 - a0) * 5)); k.add(tube(Array.from({ length: n + 1 }, (_, i) => P(a0 + ((a1 - a0) * i) / n, t)), [r], 5), M); }; ringAt(0.72, feet[0]!, feet[2]!, 0.085); ringAt(1.1, feet[0]!, feet[2]! + 0.5, 0.075); ringAt(T1, 0, TAU, 0.13); ringAt(T1 - 0.07, 0, TAU, 0.07);
  // Glasreste in den Feldern hinten, blass
  const G: Paint = { c: '#c3cfcb', lo: '#8c9ea2', gloss: 0.9, glow: 0.16, vary: 0.1, edge: 0.6 }; for (const [a, t0, t1, w] of [[feet[1]! + 0.42, 0.76, 1.06, 0.34], [feet[1]! + 1.06, 0.76, 1.0, 0.3], [feet[0]! + 0.5, 0.78, 1.06, 0.36], [feet[1]! + 0.8, 1.14, 1.36, 0.3]] as const) { const p = new Part(), q = [P(a - w, t0), P(a + w, t0), P(a + w * 0.4, t1), P(a - w * 0.8, t1 - 0.05)].map((c) => p.vert(...c)); p.quad(q[0]!, q[1]!, q[2]!, q[3]!); k.add(p.add(p.clone().flip()).autoUV(), G); }
  // Stern im Scheitel an einer Kette
  heavyChain(k, [[0, H + 0.42, 0], [0, H - 0.4, 0]], 0.1, I, swing(H + 0.42, 0.04, 0.2)); for (const a of [0, Math.PI / 2]) k.add(tube([[Math.sin(a) * 0.72, H + 0.4, Math.cos(a) * 0.72], [-Math.sin(a) * 0.72, H + 0.4, -Math.cos(a) * 0.72]], [0.05], 4), I); const st = new Part(); for (const s of [0, Math.PI / 2]) st.add(plate(Array.from({ length: 16 }, (_, i): [number, number] => { const q = (i / 16) * TAU, r = i % 4 === 0 ? 0.52 : i % 2 ? 0.17 : 0.32; return [Math.sin(-q) * r, Math.cos(q) * r]; }), 0.07, 0.02).rotY(s)); k.add(st.move(0, H - 0.86, 0), { ...gilt(k), glow: 0.25, move: swing(H + 0.42, 0.04, 0.2) });
  finish(k, 1.6, 0.08);
}, true);

/** Tür des Leuchtturms: Kachelbogen mit zwei Flügeln, einer steht offen; davor fünf breite Stufen mit Wangen. Rückseite an der Turmwand */
def('tower_door', 1, (k) => {
  const S = ashlar(k), L = ashlar(k, { c: '#dcc8a2' }), B = brass(k), W = k.wood({ c: '#8f6a48', lo: '#46302a' }), w = 1.18, h = 1.0, z = -0.5;
  for (let i = 0; i < 5; i++) k.add(box(5 - i * 0.44, 0.2, 0.42 + (4 - i) * 0.4, 0.04, 4).rough(0.012, 2, i).move(0, i * 0.2, z + 0.55 + (4 - i) * 0.2), i % 2 ? S : L);
  for (const s of [-1, 1]) { k.add(box(0.44, 1.18, 0.6, 0.06).move(s * 2.16, 0, 0.34), S); k.add(box(0.56, 0.16, 0.72, 0.04).move(s * 2.16, 1.18, 0.34), L); k.add(box(0.42, 0.6, 0.6, 0.05).move(s * 2.34, 0, 1.2), S); k.add(box(0.52, 0.14, 0.7, 0.04).move(s * 2.34, 0.6, 1.2), L); brassLantern(k, s * 2.16, 1.34, 0.34, 0.5); }
  // Laibung: Pfeiler, Keilsteinbogen, darum ein Band aus Kacheln
  for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) k.add(box(0.62 + (i % 2) * 0.1, 0.44, 0.92, 0.05).rough(0.015, 2, i + s).move(s * (w + 0.33), h + i * 0.44, z), i % 2 ? L : S); for (let i = 0; i < 6; i++) k.add(box(0.24, 0.26, 0.1, 0.02).move(s * (w + 0.22), h + 0.04 + i * 0.29, z + 0.47), i % 2 ? tileBlue : { ...tileBlue, c: '#e4d9bc', lo: '#b5a688', vivid: false }); }
  k.add(voussoirs(k, w, w + 0.68, 0.94, 11, { cy: h + 1.74 }).move(0, 0, z), S); for (let i = 0; i < 13; i++) { const a = ((i + 0.5) / 13) * Math.PI; k.add(box(0.26, 0.24, 0.1, 0.02).rotZ(a - 1.571).move(Math.cos(a) * (w + 0.2), h + 1.74 + Math.sin(a) * (w + 0.2) - 0.1, z + 0.47), i % 2 ? tileBlue : { ...tileBlue, c: '#e4d9bc', lo: '#b5a688', vivid: false }); }
  // dunkler Gang und die Flügel
  const arch = (r: number): [number, number][] => [[-r, 0], [r, 0], ...Array.from({ length: 9 }, (_, i): [number, number] => { const a = (i / 8) * Math.PI; return [Math.cos(a) * r, 1.74 + Math.sin(a) * r]; })]; k.add(plate(arch(w + 0.04), 0.1, 0).move(0, h, z - 0.36), { c: '#3a2c3c', lo: '#241a2a', vary: 0, edge: 0 }); brassLantern(k, 0, h + 1.62, z + 0.1, 0.62); heavyChain(k, [[0, h + 2.9, z + 0.1], [0, h + 2.42, z + 0.1]], 0.07, B); // Ampel im Bogen
  const leaf = (s: 1 | -1): Part[] => { const wood = new Part(), iron = new Part(); for (let i = 0; i < 4; i++) { const x0 = 0.03 + i * 0.285, top = 1.74 + Math.sqrt(Math.max(0, w * w - (x0 + 0.14) ** 2)); wood.add(box(0.265, top - 0.03, 0.12, 0.02).move(s * (x0 + 0.14), 0.02, 0)); } for (const y of [0.42, 1.5]) iron.add(box(1.02, 0.12, 0.05, 0.01).move(s * 0.6, y, 0.08)); iron.add(lathe([[0.1, -0.02], [0.13, 0], [0.1, 0.02]], 10, 0, false).rotX(1.571).move(s * 0.16, 1.08, 0.1)); return [wood, iron]; };
  { const [a, b] = leaf(-1); k.add(a!.move(0, h, z - 0.02), W); k.add(b!.move(0, h, z - 0.02), B); } { const [a, b] = leaf(1), open = (p: Part) => p.move(-w, 0, 0).rotY(-1.12).move(w - 0.02, h, z + 0.04); k.add(open(a!), W); k.add(open(b!), B); }
  // Sonne über dem Scheitel
  const eye = new Part(); for (let i = 0; i < 12; i++) eye.add(plate([[-0.06, 0.26], [0.06, 0.26], [0, i % 2 ? 0.4 : 0.52]], 0.06, 0.01).rotZ((i / 12) * TAU)); k.add(eye.move(0, h + 3.62, z + 0.44), B); k.add(lathe([[0.27, 0], [0.24, 0.08], [0.001, 0.12]], 16, 0, false).rotX(1.571).move(0, h + 3.62, z + 0.42), B); k.add(box(1.5, 0.18, 0.86, 0.04).move(0, h + 3.06, z), L);
  sandHeap(k, -1.9, 1.75, 1.0, 0.26, 0.5, 3); sandHeap(k, 1.6, 2.05, 0.8, 0.18, 0.4, 6); finish(k, 1.75, 0.09);
}, true);

/** Schiffsrumpf auf dem Trockenen, leicht zur Kamera gekippt, die Flanke aufgerissen; gedacht für Größe 1,5 (14 m). Bug nach +x */
def('ship_hull', 1, (k) => {
  const W = plank(k, { c: '#8f7458', lo: '#43342c' }), D = plank(k, { c: '#64503f', lo: '#2d2322' }), L = 4.55, tilt = (p: Part) => p.rotX(0.2).move(0, -0.42, 0);
  /** Punkt der Außenhaut: t = Heck −1 … Bug 1, j = Kiel 0 … Bord 1, s = Seite (+1 vorn) */
  const skin = (t: number, j: number, s: number, o = 1): V3 => { const w = 1.62 * (t > 0 ? 1 - t ** 2.4 : 1 - 0.34 * t * t) * o, sheer = 2.5 + t * t * 0.75 + (t > 0.6 ? (t - 0.6) * 0.9 : 0), keel = Math.max(0, t - 0.55) ** 2 * 2.6; return [t * L + (t > 0.7 ? j * (t - 0.7) * 1.5 : 0), keel + (sheer - keel) * (1 - Math.cos(j * 1.5)) ** 0.82, s * Math.max(0.03, w) * Math.sin(Math.min(1.5, 0.14 + j * 1.5)) ** 0.8]; };
  const gone = (t: number, j: number) => { const c = (t + 0.12) / 0.4, d = (j - 0.62) / 0.5; return c * c + d * d < 1 + (noise3(t * 9, j * 7, 2, 4) - 0.5) * 0.9; };
  // Planken außen, dieselben innen dunkel: Durch das Loch blickt man in den Rumpf, nicht durch ihn hindurch
  const N = 26, J = 8; for (const s of [1, -1]) for (let j = 0; j < J; j++) { const p = new Part(), q = new Part(); for (let i = 0; i < N; i++) { const t0 = -1 + (i / N) * 2, t1 = t0 + 2 / N; if (s > 0 && gone((t0 + t1) / 2, (j + 0.5) / J)) continue; const o = 1.0 + (j % 2) * 0.02, a = [skin(t0, j / J, s, o * 1.02), skin(t1, j / J, s, o * 1.02), skin(t1, (j + 1) / J, s, o), skin(t0, (j + 1) / J, s, o)], b = a.map(([x, y, z]): V3 => [x, y, z * 0.93]); const v = a.map((c) => p.vert(...c)), u = b.map((c) => q.vert(...c)); if (s > 0) { p.quad(v[0]!, v[1]!, v[2]!, v[3]!); q.quad(u[0]!, u[3]!, u[2]!, u[1]!); } else { p.quad(v[0]!, v[3]!, v[2]!, v[1]!); q.quad(u[0]!, u[1]!, u[2]!, u[3]!); } } if (p.f.length) { k.add(tilt(p.autoUV()), j % 3 === 1 ? { ...W, c: '#7d644c' } : W); k.add(tilt(q.autoUV()), { ...D, c: '#54434a', lo: '#2b2230' }); } }
  // Bordwand, Kiel, Steven
  for (const s of [1, -1]) k.add(tilt(tube(Array.from({ length: 13 }, (_, i) => { const p = skin(-1 + i / 6, 1, s, 1.02); return [p[0], p[1] + 0.04, p[2]] as V3; }), [0.13], 5)), D); k.add(tilt(tube(Array.from({ length: 12 }, (_, i) => { const p = skin(-1 + (i / 11) * 2, 0, 1); return [p[0], p[1] - 0.02, 0] as V3; }), [0.17], 6)), D); k.add(tilt(tube([skin(1, 0, 1), skin(1, 0.5, 1), skin(1, 1, 1), [L * 1.17, 4.5, 0]].map(([x, y]): V3 => [x!, y!, 0]), [0.17, 0.17, 0.16, 0.13], 6)), D);
  // Spanten: im Loch stehen sie frei
  for (let i = 0; i < 9; i++) { const t = -0.82 + i * 0.19; k.add(tilt(tube([1, 0.8, 0.55, 0.3, 0.08].map((j) => { const p = skin(t, j, 1, 0.94); return p; }), [0.1, 0.12, 0.13, 0.13, 0.12], 5)), D); k.add(tilt(tube([1, 0.7, 0.35, 0.08].map((j) => skin(t, j, -1, 0.9)), [0.09, 0.11, 0.12, 0.12], 4)), D); }
  // Heckspiegel mit zwei Fenstern, Deckreste, Maststumpf
  const T = [0, 0.25, 0.5, 0.75, 1].map((j) => skin(-1, j, 1)), poly = [...T.map(([, y, z]): [number, number] => [z, y]), ...[...T].reverse().map(([, y, z]): [number, number] => [-z, y])]; k.add(tilt(plate(poly, 0.16, 0.03).rotY(-1.571).move(-L - 0.02, 0, 0)), W); for (const z of [-0.55, 0.55]) { k.add(tilt(box(0.1, 0.62, 0.56, 0.02).move(-L - 0.12, 1.5, z)), { c: '#2b2330', lo: '#2b2330', vary: 0, edge: 0 }); k.add(tilt(box(0.12, 0.1, 0.7, 0.02).move(-L - 0.14, 2.12, z)), gilt(k)); k.add(tilt(box(0.12, 0.1, 0.7, 0.02).move(-L - 0.14, 1.42, z)), gilt(k)); }
  for (const [t0, t1] of [[-0.96, -0.42], [0.36, 0.86]] as const) for (let i = 0; i < 7; i++) { const z = (i - 3) / 3.5, end = t1 - ((i * 5) % 4) * 0.045, a = skin(t0, 0.86, 1), b = skin(end, 0.86, 1), w = Math.min(a[2], b[2]) * 0.95; k.add(tilt(beam([a[0], a[1], z * w], [b[0], b[1], z * w], w * 0.27, 0.09, i)), i % 2 ? W : D); }
  k.add(tilt(tube([[0.35, 0.3, -0.1], [0.55, 3.9, -0.2]], [0.27, 0.22], 9, 0.06, 3)), W); k.add(tilt(lathe([[0.2, 0], [0.13, 0.3], [0.05, 0.42], [0.001, 0.62]], 6, 0.3).rotZ(-0.06).move(0.56, 3.86, -0.2)), D); k.add(tilt(lathe([[0.28, 0], [0.31, 0.06], [0.28, 0.14]], 10, 0, false).move(0.46, 2.4, -0.16)), wrought(k));
  // gelöste Planken vor dem Loch, Stützen, Sand
  for (const [x, z, a, l] of [[-1.5, 2.4, 0.3, 2.0], [0.2, 2.62, -0.24, 1.7], [-0.4, 2.2, 1.0, 1.3]] as const) k.add(box(l, 0.09, 0.3, 0.02).rough(0.015, 2, l * 9).rotZ(0.03).rotY(a).move(x, 0.03, z), W); for (const x of [-3.0, 2.3]) k.add(beam([x, 0, 2.3], [x + 0.1, 1.5, 1.28], 0.17, 0.17, x), D); if (k.t.id === 'lightsands') { sandHeap(k, -3.1, 1.3, 1.6, 0.6, 0.8, 4); sandHeap(k, 3.0, 1.1, 1.6, 0.7, 0.8, 9); sandHeap(k, 0.6, -1.5, 3.0, 0.8, 0.9, 7); } else k.debris(8, 2.4, W, 0.12, 0.3, 0, 1.8);
  finish(k, 1.6, 0.06);
}, true);

/** Großer Standspiegel unter einem Tuch: Rahmen und eine Ecke Glas schauen hervor */
def('veiled_mirror', 1, (k) => {
  const r = 0.92, cy = 1.62, C = sheetPaint(k), at = (p: Part) => p.rotX(Math.PI / 2); mirrorStand(k, r, cy, true); const B = brass(k);
  k.add(at(lathe([[r * 0.94, 0.02], [r * 1.02, -0.03], [r * 1.1, 0.03], [r * 1.02, 0.1], [r * 0.95, 0.07]], 24, 0, false)).move(0, cy, 0), B); k.add(at(lathe([[r * 0.96, 0.05], [r * 0.5, 0.0], [0.001, -0.02]], 22, 0, false)).move(0, cy, 0), { c: '#d6e4dc', lo: '#9fbab4', vivid: true, glow: 0.36, noAo: true, vary: 0.04, edge: 0.2, gloss: 0.9, surf: SURF.metal, smooth: true }); k.add(at(lathe([[0.001, -0.14], [r * 0.7, -0.1], [r, -0.02]], 18, 0, false)).move(0, cy, 0), B);
  const l = new Part(); stroke(l, 0.36, cy - 0.62, 0.74, cy - 0.14, 0.05, 0.08); stroke(l, 0.24, cy - 0.74, 0.5, cy - 0.44, 0.03, 0.08); k.add(l, { c: '#ffffff', glow: 0.6, noAo: true, vary: 0 });
  // Tuch: über den Rand gelegt, vorn schräg hochgerutscht, hinten bis zum Boden
  const edge = (x: number) => cy + Math.sqrt(Math.max(0, (r * 1.14) ** 2 - x * x)) + 0.03, fold = (x: number, q: number, s: number) => Math.sin(x * 9 + s) * 0.07 * (0.3 + q) + Math.sin(x * 17 + s * 2) * 0.03 * q, low = (u: number) => 0.34 + Math.max(0, u - 0.3) * 1.75;
  const X = (u: number, q: number) => (u - 0.5) * 2 * r * 1.12 * (1 + q * 0.06); k.add(weave(16, 10, (u, q) => { const x = X(u, 0), top = edge(x), y = top - q * (top - low(u)); return [X(u, q), y, 0.13 + (q < 0.1 ? q * 0.4 : 0.05) + fold(x, q, 1)]; }), { ...C, move: flutter(cy + r, 2.2, 0, 0.3, 0.05) }); k.add(weave(16, 8, (u, q) => { const x = X(u, 0), top = edge(x), y = top - q * (top - 0.06); return [X(u, q), y, -0.13 - (q < 0.1 ? q * 0.6 : 0.06) - q * 0.12 - fold(x, q, 4)]; }), { ...C, move: flutter(cy + r, 2.4, Math.PI, 0.6, 0.04) }); k.add(weave(16, 1, (u, q) => { const x = X(u, 0); return [x, edge(x) + 0.01, 0.135 - q * 0.27]; }), C);
  k.add(weave(16, 1, (u, q) => { const x = X(u, 1); return [x, low(u) + 0.05 + q * 0.11, 0.2 + fold(X(u, 0), 1, 1)]; }), { ...C, c: '#3b8580', lo: '#1d5a5c', move: flutter(cy + r, 2.2, 0, 0.3, 0.05) }); // Saum
  k.add(tube([[0.98, 1.9, 0.2], [1.12, 1.5, 0.24], [1.06, 1.0, 0.22]], [0.03], 4), { c: '#d8c69c', lo: '#8f7b58', move: swing(1.9, 0.08, 0.2) }); finish(k, 1.6, 0.08);
}, true);
