import { rise, spread } from '../../core/move';
import { RARITIES, RARITY_COLOR } from '../../../contracts/ids';
import { SURF, type Paint } from '../../geo/Geo';
import { box, ico, lathe, Part, plate, rock, tube, type V3 } from '../../geo/Part';
import type { Theme } from '../theme';
import { blends, ExtraDefs } from '../../props';
import { frostRim, icicles, mound, snow, snowy } from '../../props/frost';
import type { Kit, PropDef } from '../../props/kit';
import { applyCarving, arc, carving, coals, floe, gem, glassFacets, horn, rune, sagChain, shard, stroke, VIOLET_GEM } from '../../props/magicKit';

/** Modelle der Interaktionsobjekte: Truhen, Schreine, Altäre, Hebel, Platten, Portal, Tore. */
const add = (name: string, n: number, build: PropDef['build']) => { ExtraDefs[name] = { n, build }; };
const pol = (a: number, r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r];
const iron = (k: Kit, o: Partial<Paint> = {}) => k.metal({ c: '#6d7382', edge: 0.9, ...o }), gold = (k: Kit) => k.metal({ c: '#d8a648', lo: '#4a3214', vivid: true, edge: 0.9 });
export const MOON = '#7cc6ff', CURSE = '#b04bff';
/** geronnenes Opferblut, schwarz wie Tusche: kein Rot, das bleibt gegnerischen Angriffen */
const GORE: Paint = { c: '#1e1a30', lo: '#1e1a30', vivid: true, glow: 0.52, vary: 0.12, edge: 0, noAo: true };

/** Halbtonne entlang x (Truhendeckel): Scharnier bei z = 0, Front bei z = d */
function barrel(w: number, d: number, h: number, seg = 6, grow = 0): Part {
  const p = new Part(), R = d / 2 + grow, H = h + grow; for (const s of [-1, 1]) { for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI; p.vert((s * w) / 2, Math.sin(a) * H, d / 2 - Math.cos(a) * R); } p.vert((s * w) / 2, 0, d / 2); }
  const n = seg + 2; for (let i = 0; i < seg; i++) { p.quad(i, i + 1, n + i + 1, n + i); p.tri(i + 1, i, n - 1); p.tri(n + i, n + i + 1, 2 * n - 1); } return p.autoUV();
}
const CW = 1.24, CD = 0.8, CH = 0.52;
/** Schatz: Münzhügel mit leuchtendem Grund in der Farbe der Seltenheit */
const treasure = (k: Kit, v: number) => {
  const glow = RARITY_COLOR[RARITIES[v]!];
  k.add(lathe([[0.62, 0], [0.4, 0.07], [0, 0.11]], 10).scale(0.82, 1, 0.5).move(0, CH + 0.02, 0), k.glow(glow, 0.72)); for (let i = 0; i < 10; i++) { const a = i * 2.4, d = 0.1 + (i % 4) * 0.1; k.add(lathe([[0.075, 0], [0.075, 0.03]], 6).rotX(k.rnd(-0.7, 0.7)).rotZ(k.rnd(-0.7, 0.7)).move(Math.sin(a) * d * 1.2, CH + 0.08, Math.cos(a) * d * 0.7), gold(k)); } if (v >= 2) shard(k, 0.26, 0.07, gem('#ffffff', glow, glow), { y: CH + 0.05, tilt: 0.5, dir: 1 });
};
const PANELS = ['', '', '#4d5f86', '#5b4080', '#7a4a2a', '#b0a48c'];
add('i_chest', 6, (k, v) => {
  const rich = v >= 2, wood = k.wood(rich ? { c: ['', '', '#4d5f86', '#5b4080', '#7a4a2a', '#b0a48c'][v]!, vivid: true } : {}), trim = v >= 3 ? gold(k) : iron(k), glow = RARITY_COLOR[RARITIES[v]!];
  k.add(box(CW - 0.06, CH, CD - 0.06, 0.03).taper(0, CH, 0.93, 1).move(0, 0.06, 0), wood); for (let i = 0; i < 5; i++) k.block(CW / 5 - 0.03, CH - 0.02, CD, (i - 2) * (CW / 5 - 0.012), 0.07, 0, wood, { bevel: 0.025 });
  for (const s of [-1, 1]) { k.add(box(0.13, CH + 0.05, CD + 0.08, 0.03).move(s * (CW / 2 - 0.05), 0.05, 0), trim); k.block(0.2, 0.12, 0.2, s * (CW / 2 - 0.06), 0, CD / 2 - 0.06, trim).block(0.2, 0.12, 0.2, s * (CW / 2 - 0.06), 0, -CD / 2 + 0.06, trim); k.add(box(0.09, CH + 0.03, CD + 0.05, 0.02).move(s * 0.27, 0.06, 0), trim); }
  for (const [w, d, x, z] of [[CW, 0.07, 0, CD / 2 - 0.03], [CW, 0.07, 0, -CD / 2 + 0.03], [0.07, CD, CW / 2 - 0.03, 0], [0.07, CD, -CW / 2 + 0.03, 0]] as const) k.block(w, 0.09, d, x, CH + 0.03, z, trim, { bevel: 0.02 });
  k.add(plate([[-0.13, 0], [0.13, 0], [0.16, 0.15], [0, 0.26], [-0.16, 0.15]], 0.06, 0.02).move(0, 0.28, CD / 2 + 0.05), trim); k.add(ico(0.05, 0).move(0, 0.42, CD / 2 + 0.09), k.glow(glow, 0.9, { move: { kind: 'shine', a: 0.7, d: 0.55 } }));
  treasure(k, v);
});
add('i_chest_lid', 6, (k, v) => {
  const wood = k.wood(v >= 2 ? { c: ['', '', '#4d5f86', '#5b4080', '#7a4a2a', '#b0a48c'][v]!, vivid: true } : {}), trim = v >= 3 ? gold(k) : iron(k), glow = RARITY_COLOR[RARITIES[v]!], H = 0.34;
  k.add(barrel(CW - 0.04, CD, H, 7), wood); for (const x of [-CW / 2 + 0.05, -0.27, 0.27, CW / 2 - 0.05]) k.add(barrel(Math.abs(x) > 0.4 ? 0.13 : 0.09, CD, H, 7, 0.035).move(x, 0, 0), trim); k.block(CW + 0.02, 0.08, 0.06, 0, -0.01, CD, trim, { bevel: 0.02 });
  k.add(plate([[-0.1, -0.14], [0, -0.2], [0.1, -0.14], [0.12, 0.1], [0, 0.16], [-0.12, 0.1]], 0.07, 0.02).move(0, 0.06, CD + 0.04), trim);
  if (v >= 2) for (const s of [-1, 1]) k.add(horn([s * 0.5, H * 0.7, CD * 0.3], [s * 0.78, H + 0.06, CD * 0.3], [s * 0.72, H + 0.36, CD * 0.42], 0.055), trim); if (v >= 1) { k.add(lathe([[0.15, 0], [0.12, 0.05], [0.07, 0.06]], 8).move(0, H + 0.005, CD / 2), trim); shard(k, 0.12, 0.075, gem('#ffffff', glow, glow, 1.2), { y: H + 0.05, z: CD / 2, sides: 6, sh: 0.35 }); }
});

/** Zwei Formen aus dem Generator: schlicht (Datei 0) und edel (Datei 3). Täfelung, Beschlag, Schatz und Edelsteine richten sich nach der Seltenheit */
const chestForm = (v: number) => (v < 2 ? 0 : 3), chestDye = (t: Theme, v: number): Partial<Theme> => (v < 2 ? { metal: '#6d7382' } : { cloth: PANELS[v]!, metal: v === 2 ? '#6d7382' : '#d8a648' });
blends.i_chest = { as: chestForm, dye: chestDye, extra(k, v) {
  const rim = v >= 3 ? gold(k) : iron(k); k.add(box(CW - 0.12, 0.05, CD - 0.1, 0).move(0, CH - 0.03, 0), k.wood({ c: '#4e3a2a' }));
  for (const [w, d, x, z] of [[CW, 0.08, 0, CD / 2 - 0.02], [CW, 0.08, 0, -CD / 2 + 0.02], [0.08, CD, CW / 2 - 0.03, 0], [0.08, CD, -CW / 2 + 0.03, 0]] as const) k.block(w, 0.09, d, x, CH + 0.02, z, rim, { bevel: 0.02 });
  treasure(k, v); k.add(ico(0.05, 0).move(0, 0.4, CD / 2 + 0.09), k.glow(RARITY_COLOR[RARITIES[v]!], 0.9, { move: { kind: 'shine', a: 0.7, d: 0.55 } }));
} };
blends.i_chest_lid = { as: chestForm, dye: chestDye, extra(k, v) {
  if (v < 1) return; const glow = RARITY_COLOR[RARITIES[v]!], y = 0.36;
  k.add(lathe([[0.15, 0], [0.12, 0.05], [0.07, 0.06]], 8).move(0, y, CD / 2), v >= 3 ? gold(k) : iron(k)); shard(k, 0.12, 0.075, gem('#ffffff', glow, glow, 1.2), { y: y + 0.045, z: CD / 2, sides: 6, sh: 0.35 });
} };

// ---- Schreine
const dais = (k: Kit, r: number, st: Paint, n = 8) => { k.add(lathe([[r, -0.05], [r, 0.14], [r * 0.94, 0.18]], n).rough(0.02, 3, 2), st); k.add(lathe([[r * 0.76, 0.16], [r * 0.76, 0.3], [r * 0.7, 0.34]], n).rotY(0.2).rough(0.015, 3, 5), st); };
add('i_shrine', 1, (k) => {
  const st = k.stone({ topAmt: k.t.mossAmt * 0.35 }), c = carving(); dais(k, 1.12, st); k.add(lathe([[0.46, 0.32], [0.34, 0.42], [0.27, 0.72], [0.3, 0.96], [0.46, 1.08], [0.52, 1.18], [0.42, 1.2], [0.36, 1.12], [0, 1.1]], 8), st);
  for (const s of [-1, 1]) { k.add(tube([[s * 0.72, 0.28, 0], [s * 0.94, 0.85, 0], [s * 1.0, 1.45, 0], [s * 0.86, 2.05, 0], [s * 0.52, 2.46, 0], [s * 0.2, 2.56, 0]], [0.2, 0.17, 0.15, 0.13, 0.09, 0.02], 6, 0.06, 2), st); k.block(0.4, 0.3, 0.44, s * 0.74, 0.2, 0, st, { rough: 0.02 }); k.add(lathe([[0.17, 0], [0.21, 0.02], [0.21, 0.1], [0.17, 0.12]], 7).move(s * 0.98, 1.3, 0), gold(k)); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283 + 0.39; const q = carving(); rune(q, i, 0, 0, 0.2, 0, 0.045); for (const [p, m] of [[q.cut, { c: '#2a2636', lo: '#0c0a14', vivid: true, vary: 0, edge: 0, noAo: true } as Paint], [q.lit, k.glow(MOON, 0.9, { move: { kind: 'shine', a: 0.6, d: 0.6, ph: i / 8 } })]] as const) k.add(p.rotX(-1.571).rotY(a).move(Math.sin(a) * 1.02, p === q.cut ? 0.2 : 0.212, Math.cos(a) * 1.02), m); }
  k.add(lathe([[0.36, 1.13], [0, 1.15]], 8), k.glow('#4fa4f0', 0.56, { move: spread(0.4, 0.7, 0, 0, 1.6) })); arc(c, 0, 0.62, 0.12, 0, 6.283, 0.3, 0.05, 8); applyCarving(k, c, MOON, (p) => p);
});
/** Mondscheibe mit Sichel: schwebt im Bogen des Schreins */
add('i_shrine_orb', 1, (k) => { const f = gem('#f2fbff', MOON, '#2f63c8', 1.1); shard(k, 0.42, 0.24, f, { under: 0.72, sides: 7, sh: 0.2 }); const p: V3[] = []; for (let i = 0; i <= 14; i++) { const a = 0.6 + (i / 14) * 5.1; p.push([Math.sin(a) * 0.46, 0.05 + Math.cos(a) * 0.46, 0]); } k.add(tube(p, [0.01, 0.03, 0.045, 0.055, 0.06, 0.066, 0.07, 0.07, 0.07, 0.066, 0.06, 0.055, 0.045, 0.03, 0.01], 5), gold(k)); });
add('i_cursed', 1, (k) => {
  const st = k.stone({ c: '#5f5872', lo: '#15101f', topAmt: 0 }), c = carving(); dais(k, 1.12, st, 7);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283 + 0.628, h = i === 2 ? 2.7 : 1.7 + (i % 2) * 0.35; k.add(tube([pol(a, 0.72, 0.2), pol(a, 0.98, 0.7), pol(a + 0.12, 0.92, h * 0.6), pol(a + 0.2, 0.62, h * 0.88), pol(a + 0.2, 0.3, h)], [0.2, 0.17, 0.13, 0.08, 0.01], 6, 0.18, i), st); for (let j = 0; j < 2; j++) k.add(horn(pol(a, 0.95, 0.6 + j * 0.42), pol(a - 0.1, 1.2, 0.72 + j * 0.42), pol(a - 0.15, 1.26, 1.0 + j * 0.42), 0.055, 4), st); }
  k.add(lathe([[0.42, 0.3], [0.3, 0.42], [0.24, 0.62], [0.42, 0.8], [0.5, 0.92], [0.4, 0.93], [0, 0.86]], 7, 0.1), st); k.add(lathe([[0.4, 0.9], [0, 0.92]], 7), k.glow(CURSE, 0.66, { move: spread(0.45, 0.8, 0, 0, 1.6) })); arc(c, 0, 0, 0.86, 0, 6.283, 0, 0.05, 20); for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283, b = ((i + 2) / 5) * 6.283; stroke(c.lit, Math.sin(a) * 0.84, Math.cos(a) * 0.84, Math.sin(b) * 0.84, Math.cos(b) * 0.84, 0.04, 0.012); }
  k.add(c.cut.rotX(-1.571).move(0, 0.345, 0), { c: '#1a1424', lo: '#0c0a14', vivid: true, vary: 0, noAo: true }); k.add(c.lit.rotX(-1.571).move(0, 0.35, 0), k.glow(CURSE, 0.8, { move: { ...rise(0.55, 0.6), ph: (x, _, z) => Math.atan2(x, z) / 6.2832 } })); sagChain(k, pol(0.75, 0.86, 1.3), pol(2.0, 0.86, 1.3), 0.35); sagChain(k, pol(4.5, 0.86, 1.3), pol(5.76, 0.86, 1.3), 0.3);
});
add('i_cursed_orb', 1, (k) => { const f = glassFacets('#7c6a98', '#201338'); for (const s of [-1, 1]) shard(k, 0.62, 0.2, f, { x: s * 0.13, y: 0, tilt: 0.16, dir: s * 1.5, under: 0.6, sides: 6, sh: 0.3 }); shard(k, 0.56, 0.12, VIOLET_GEM.map((p) => ({ ...p, glow: 0.8 })) as typeof VIOLET_GEM, { under: 0.55, sides: 5, sh: 0.3 }); for (let i = 0; i < 4; i++) shard(k, 0.18, 0.06, f, { ...{ x: Math.sin(i * 1.571) * 0.5, z: Math.cos(i * 1.571) * 0.5 }, y: (i % 2) * 0.2 - 0.05, under: 0.7, sides: 4 }); });
add('i_blood', 1, (k) => {
  const st = k.stone({ c: '#7e7a84', lo: '#1c1826', topAmt: 0 }), c = carving(); k.block(2.1, 0.2, 1.5, 0, 0, 0, st, { rough: 0.025, segs: 3 }); for (const s of [-1, 1]) { k.add(box(0.36, 0.62, 0.86, 0.06, 2).taper(0, 0.62, 1.12, 0.9).move(s * 0.56, 0.2, 0), st); k.add(horn([s * 0.92, 0.94, -0.36], [s * 1.35, 1.15, -0.36], [s * 1.2, 1.75, -0.3], 0.13, 6), k.bone()); }
  k.add(box(1.0, 0.5, 0.6, 0.04).move(0, 0.2, 0), k.stone({ c: '#44404e', lo: '#0f0c16', topAmt: 0 })); k.add(box(1.92, 0.24, 1.12, 0.07, 3).rough(0.018, 3, 4).move(0, 0.8, 0), st); k.add(lathe([[0.42, 1.03], [0.46, 1.1], [0.38, 1.11], [0.34, 1.05]], 12, 0, false).scale(1.25, 1, 0.9), st); k.add(lathe([[0.37, 1.07], [0, 1.08]], 12).scale(1.25, 1, 0.9), { ...GORE, move: spread(0.5, 0.75, 0, 0, 2) });
  for (const s of [-1, 1]) { k.add(box(0.07, 0.62, 0.03, 0).move(s * 0.24, 0.46, 0.575), { ...GORE, move: { kind: 'shine', a: 0.6, d: 0.5, ph: (_x, y) => -y * 0.8 + s * 0.2 } }); k.add(ico(0.075, 0).scale(1, 1.4, 0.5).move(s * 0.24, 0.42, 0.585), GORE); } k.add(box(0.05, 0.01, 0.3, 0).move(0.24, 1.05, 0.45), GORE); k.add(box(0.05, 0.01, 0.3, 0).move(-0.24, 1.05, 0.45), GORE);
  // Opferdolch
  k.add(plate([[-0.05, 0], [0.05, 0], [0.07, 0.3], [0, 0.46], [-0.07, 0.3]], 0.03, 0.01).rotX(-1.571).rotY(0.7).move(0.66, 1.07, 0.25), iron(k, { c: '#c9ced8' })); k.add(box(0.24, 0.05, 0.05, 0.01).rotY(0.7).move(0.66, 1.05, 0.25), gold(k)); for (const [x, z, h] of [[-0.8, 0.3, 0.2], [-0.72, 0.05, 0.3], [0.8, -0.2, 0.26], [-0.86, -0.25, 0.14]] as const) k.candle(x, 1.04, z, h); rune(c, 4, 0, 0.36, 0.26, 0.315, 0.05); applyCarving(k, c, '#ffd58a', (p) => p, false);
});

// ---- Mechanik
add('i_lever', 1, (k) => {
  const st = k.stone(), m = iron(k); k.block(1.15, 0.22, 0.95, 0, 0, 0, st, { rough: 0.02, segs: 2 }); for (const s of [-1, 1]) { k.add(plate([[-0.34, 0], [0.34, 0], [0.24, 0.5], [0.08, 0.66], [-0.08, 0.66], [-0.24, 0.5]], 0.13, 0.03).rotY(1.571).move(s * 0.24, 0.2, 0), m); k.add(lathe([[0.1, 0], [0.12, 0.03], [0.05, 0.08]], 8).rotZ(-s * 1.571).move(s * 0.31, 0.66, 0), gold(k)); }
  const teeth = new Part(); for (let i = 0; i < 12; i++) teeth.add(box(0.1, 0.12, 0.14, 0.015).move(0, 0.34, 0).rotX((i / 12) * 6.283)); k.add(teeth.move(0, 0.56, 0), m); k.add(lathe([[0.35, -0.045], [0.36, 0], [0.35, 0.045]], 12).rotZ(1.571).move(0, 0.56, 0), m); k.add(horn([0.42, 0.14, -0.3], [0.62, 0.5, -0.3], [0.5, 0.75, -0.2], 0.05), m); const p = lathe([[0.1, 0], [0, 0.14]], 6).move(0, 0.2, 0.42); k.add(p, k.glow('#ffb648', 0.8, { move: { kind: 'shine', a: 0.6, d: 0.6 } }));
});
add('i_lever_arm', 1, (k) => { const m = iron(k); k.add(box(0.1, 1.15, 0.1, 0.02, 3).taper(0, 1.15, 1.15, 0.75), m); k.add(lathe([[0.05, 0.98], [0.075, 1.02], [0.08, 1.2], [0.06, 1.26]], 8), k.wood()); k.add(ico(0.12, 1).move(0, 1.34, 0), gold(k)); });
add('i_plate_rim', 1, (k) => { const st = k.stone(), n = 10; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; k.add(box(0.62, 0.2, 0.3, 0.05).rough(0.02, 4, i).rotY(a).move(...pol(a, 1.02, -0.04)), st); } });
add('i_plate', 8, (k, v) => { const st = k.stone({ topAmt: 0, c: k.t.stone }); k.add(lathe([[0.86, 0], [0.86, 0.1], [0.81, 0.14]], 16).rough(0.008, 3, v), st); const c = carving(); arc(c, 0, 0, 0.68, 0, 6.283, 0, 0.06, 20); rune(c, v, 0, -0.42, 0.84, 0, 0.1); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; stroke(c.lit, Math.sin(a) * 0.52, Math.cos(a) * 0.52, Math.sin(a) * 0.6, Math.cos(a) * 0.6, 0.07, 0.012); } k.add(c.cut.rotX(-1.571).move(0, 0.15, 0), { c: '#3a3648', lo: '#1c1926', vivid: true, vary: 0, edge: 0, noAo: true }); k.add(c.lit.rotX(-1.571).move(0, 0.152, 0), k.glow(k.t.glow, 1, { move: { kind: 'shine', a: 0.45, d: 0.6, ph: (x, _, z) => Math.atan2(x, z) / 6.2832 } })); });
/** versiegelte Pforte ohne Sturz: zwei ungleiche Hornpfosten, dazwischen zwei Flügel mit geteiltem Siegel; Breite 3,4 m */
add('i_seal_frame', 1, (k) => {
  const st = k.stone(); for (const s of [-1, 1]) { const H = s < 0 ? 2.75 : 2.2, x = s * 2.05; k.block(0.9, 0.32, 1.15, x, 0, 0, st, { rough: 0.02, segs: 2 }); k.masonry(0.7, H, 0.8, st, { x, y: 0.32, bh: 0.55, bw: 0.7 }); k.block(0.95, 0.26, 1.05, x, H + 0.3, 0, st, { rough: 0.03, rz: s > 0 ? -0.12 : 0 }); if (s < 0) k.add(horn([x, 3.25, 0], [x - 0.45, 3.7, 0], [x + 0.1, 4.1, 0], 0.19, 6), st); else k.add(rock(0.34, 0.26, 0.3, 4, 1).move(x + 0.05, H + 0.6, 0), st); k.block(0.36, 0.3, 0.7, x - s * 0.5, H - 0.1, 0, st, { rough: 0.03, rz: s * 0.1 }); }
  for (let i = 0; i < 5; i++) k.add(rock(k.rnd(0.14, 0.28), 0.16, 0.22, i + 3, 1).move(1.5 + (i % 3) * 0.36, 0.03, i % 2 ? 0.72 : -0.74), st);
});
const wing = (k: Kit, s: number) => {
  const st = k.stone({ topAmt: 0.1 }), m = iron(k), X = (x: number) => s * x, top = (x: number) => 2.98 - x * 0.42; // Oberkante fällt zum Pfosten ab
  // Rahmenhölzer aus Stein, vertiefte Felder, tiefe Mittelfuge
  k.add(box(1.5, 2.45, 0.2, 0.02).move(X(0.86), 0.06, 0), k.stone({ c: '#5c5668', lo: '#16121f', topAmt: 0 })); for (const x of [0.17, 1.52]) k.add(box(0.28, top(x) - 0.02, 0.42, 0.05, 2).rough(0.012, 3, 2).move(X(x), 0.03, 0), st); for (const y of [0.05, 2.12]) k.add(box(1.3, 0.34, 0.38, 0.05, 3).rough(0.012, 3, 3).rotZ(y > 1 ? -s * 0.22 : 0).move(X(0.84), y + (y > 1 ? 0.16 : 0), 0), st);
  for (const y of [0.62, 1.86]) { k.add(plate([[0, -0.07], [0.95, -0.05], [1.1, -0.16], [1.02, 0.02], [1.1, 0.2], [0.95, 0.09], [0, 0.1]], 0.46, 0.02).scale(-s, 1, 1).move(X(1.66), y, 0), m); for (const x of [0.75, 1.2, 1.55]) k.add(ico(0.075, 0).scale(1, 1, 0.6).move(X(x), y + 0.01, 0.24), gold(k)); }
  k.add(lathe([[0.17, 0], [0.2, 0.05], [0.12, 0.09]], 10).rotX(1.571).move(X(0.3), 0.72, 0.2), m); const ring: V3[] = []; for (let i = 0; i <= 10; i++) ring.push([X(0.3) + Math.sin(i * 0.628) * 0.15, 0.6 + Math.cos(i * 0.628) * 0.15, 0.31]); k.add(tube(ring, [0.03], 5), gold(k));
  // Siegelhälfte als erhabene Scheibe
  const disc: [number, number][] = [[X(0.03), -0.88]]; for (let i = 1; i < 10; i++) disc.push([X(0.03 + Math.sin((i / 10) * 3.1416) * 0.85), -Math.cos((i / 10) * 3.1416) * 0.88]); disc.push([X(0.03), 0.88]); if (s < 0) disc.reverse(); k.add(plate(disc, 0.5, 0.05).move(0, 1.4, 0), st);
  const c = carving(); arc(c, 0, 1.4, 0.72, 0.09 * s, 3.05 * s, 0.262, 0.08, 14); arc(c, 0, 1.4, 0.3, 0.2 * s, 2.94 * s, 0.262, 0.06, 8); for (let i = 0; i < 6; i++) { const a = s * (0.3 + i * 0.508); stroke(c.lit, Math.sin(a) * 0.4, 1.4 + Math.cos(a) * 0.4, Math.sin(a) * (i % 2 ? 0.6 : 0.52), 1.4 + Math.cos(a) * (i % 2 ? 0.6 : 0.52), 0.055, 0.275); }
  for (const face of [0, 1]) { const L = c.lit.clone(), D = c.cut.clone(); if (face) { L.scale(1, 1, -1); D.scale(1, 1, -1); } k.add(D, { c: '#2a2636', lo: '#0c0a14', vivid: true, vary: 0, noAo: true }); k.add(L, k.glow(k.t.glow, 0.95, { move: rise(0.5, 0.6, 0.35) })); }
};
add('i_seal_wing', 2, (k, v) => wing(k, v ? 1 : -1));

/** schwebendes Siegel vor einem Fallgitter: zwei Ringhälften, die auseinanderdriften */
add('i_seal_half', 2, (k, v) => { const s = v ? 1 : -1, st = k.stone({ topAmt: 0 }), c = carving(); for (let i = 0; i < 5; i++) { const a = s * (0.32 + i * 0.628); k.add(plate([[-0.3, -0.17], [0.3, -0.17], [0.38, 0.17], [-0.38, 0.17]], i % 2 ? 0.34 : 0.26, 0.04).move(0, 0.95, 0).rotZ(-a), i === 2 ? gold(k) : st); } arc(c, 0, 0, 0.62, 0.06 * s, 3.08 * s, 0, 0.09, 12); arc(c, 0, 0, 0.42, 0.1 * s, 3.04 * s, 0, 0.05, 10); rune(c, v ? 2 : 6, s * 0.2, -0.2, 0.4, 0, 0.065); applyCarving(k, c, k.t.glow, (p) => p, false); for (let i = 0; i < 3; i++) k.add(floe(0.09, i + v * 5).move(s * (1.2 + i * 0.08), -0.7 + i * 0.55, 0), st); });

// ---- Fundstücke
add('i_lore', 3, (k, v) => {
  if (v === 0) { const p = new Part(); for (let j = 0; j <= 4; j++) for (let i = 0; i <= 3; i++) p.vert((i / 3 - 0.5) * 0.62, j * 0.21 - 0.42, Math.sin(j * 0.9) * 0.07 + (i - 1.5) ** 2 * 0.02); for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { const a = j * 4 + i; p.quad(a, a + 1, a + 5, a + 4); } k.add(p, { c: '#f0dfb4', lo: '#a98a55', surf: SURF.cloth, vary: 0.05 }); const l = new Part(); for (let i = 0; i < 5; i++) stroke(l, -0.2, 0.28 - i * 0.12, i === 4 ? 0 : 0.2 - (i % 2) * 0.06, 0.28 - i * 0.12, 0.035, 0.1); k.add(l, k.glow('#ffb648', 0.6)); for (const s of [-1, 1]) k.add(tube([[-0.36, s * 0.43, 0.03], [0.36, s * 0.43, 0.03]], [0.045], 6), gold(k)); }
  else if (v === 1) { k.add(plate([[-0.34, 0.32], [-0.3, -0.36], [0.02, -0.46], [0.33, -0.3], [0.36, 0.24], [0.16, 0.42], [-0.12, 0.36]], 0.14, 0.035), k.stone({ topAmt: 0 })); const c = carving(); for (let i = 0; i < 2; i++) { rune(c, i * 3 + 1, -0.15, 0.02 - i * 0.33, 0.25, 0.08, 0.045); rune(c, i * 2 + 4, 0.14, 0.02 - i * 0.33, 0.25, 0.08, 0.045); } applyCarving(k, c, '#ffb648', (p) => p); }
  else { for (const s of [-1, 1]) { k.add(box(0.44, 0.05, 0.62, 0.015).move(s * 0.225, 0, 0).rotZ(s * 0.22), { ...k.cloth({ c: '#3c4668' }) }); k.add(box(0.39, 0.09, 0.55, 0.02).move(s * 0.205, 0.04, 0).rotZ(s * 0.22), { c: '#f0dfb4', lo: '#a98a55' }); const l = new Part(); for (let i = 0; i < 4; i++) stroke(l, s * 0.2 - 0.12, i * 0.11 - 0.17, s * 0.2 + 0.12, i * 0.11 - 0.17, 0.035, 0); k.add(l.rotX(-1.571).move(0, 0.14, 0).rotZ(s * 0.22), k.glow('#ffb648', 0.6)); } }
});
add('i_lore_base', 1, (k) => { const st = k.stone(); k.add(lathe([[0.42, -0.05], [0.42, 0.1], [0.3, 0.16], [0.2, 0.24], [0.17, 0.5], [0.24, 0.6], [0.3, 0.66], [0.24, 0.7]], 7).rough(0.012, 4, 3), st); for (let i = 0; i < 7; i++) k.add(box(0.05, 0.03, 0.12, 0).rotY((i / 7) * 6.283).move(...pol((i / 7) * 6.283, 0.2, 0.69)), k.glow('#ffb648', 0.7, { move: { kind: 'shine', a: 0.6, d: 0.6, ph: i / 7 } })); });
add('i_fire', 1, (k) => { k.sparks(6, 0, 0.6, 0, { r: 0.26, h: 1.7 }); k.smoke(0.02, 1.1, 0, 2.3); for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; k.add(rock(0.24, 0.2, 0.2, i + 2, 1).rotY(a).move(...pol(a, 0.78, 0.05)), k.rock()); } coals(k, 0, 0.02, 0, 0.5, 8); const w = k.bark({ c: '#5a4638', lo: '#120c09', topAmt: 0 }); for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3; k.add(tube([pol(a, 0.56, 0.05), pol(a, 0.3, 0.3), pol(a + 0.25, 0.05, 0.56)], [0.085, 0.08, 0.055], 6, 0.2, i), w); } for (const [a, r] of [[0.9, 1.55], [3.6, 1.6]] as const) k.add(tube([[Math.sin(a) * r - Math.cos(a) * 0.65, 0.17, Math.cos(a) * r + Math.sin(a) * 0.65], [Math.sin(a) * r + Math.cos(a) * 0.65, 0.18, Math.cos(a) * r - Math.sin(a) * 0.65]], [0.2, 0.18], 8, 0.1, 4), k.bark()); });

// ---- Feuerschale der Frostkrone: Eisenschale mit Zackenkrone auf geschwungenem Dreibein. Holz, Reif und Funken sind eigene Teile
/** Handglocke: bauchig, mit gedrechseltem Griff */
add('i_handbell', 1, (k) => {
  k.add(lathe([[0.2, 0], [0.205, 0.03], [0.15, 0.09], [0.125, 0.2], [0.09, 0.27], [0, 0.3]], 12), gold(k)); k.add(lathe([[0.035, 0.28], [0.05, 0.31], [0.03, 0.35], [0.045, 0.44], [0.05, 0.5], [0, 0.54]], 8), { c: '#7a5434', lo: '#432c1c' });
});
/** Frosch, eine Handbreit hoch, sitzt zum Sprung bereit (Unterstadt, Moos unter den Sohlen) */
add('i_frog', 1, (k) => {
  const skin = { c: '#7fae4a', lo: '#3f6a34' }, belly = { c: '#d8d69a', lo: '#97945a' }; k.add(rock(0.17, 0.12, 0.22, 3, 1).move(0, 0.13, 0), skin); k.add(rock(0.13, 0.08, 0.12, 5, 1).move(0, 0.1, 0.1), belly); k.add(rock(0.12, 0.09, 0.11, 4, 1).move(0, 0.22, 0.15), skin);
  for (const g of [-1, 1]) { k.add(rock(0.045, 0.05, 0.045, 7, 1).move(g * 0.075, 0.31, 0.17), { c: '#f4e08a', lo: '#8a6a2a' }); k.add(tube([[g * 0.13, 0.12, -0.08], [g * 0.26, 0.17, 0.02], [g * 0.2, 0.03, 0.06], [g * 0.27, 0.02, 0.17]], [0.05, 0.045, 0.03, 0.025], 5), skin); k.add(tube([[g * 0.1, 0.12, 0.16], [g * 0.16, 0.02, 0.24]], [0.03, 0.022], 5), skin); }
});
/** Zugseil, ein Meter entlang +z; wird auf Länge gestreckt */
add('i_rope', 1, (k) => { k.add(tube([[0, 0, 0], [0.012, -0.03, 0.3], [-0.01, -0.03, 0.7], [0, 0, 1]], [0.028], 5), { c: '#b8a478', lo: '#6a5838' }); });
add('i_firebowl', 1, (k) => {
  const m = iron(k, { c: '#6b7488', lo: '#262b3a' }), t = snowy(m, 0.8);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.35; k.add(tube([pol(a, 0.66, 0.02), pol(a, 0.6, 0.1), pol(a, 0.36, 0.34), pol(a, 0.22, 0.52), pol(a, 0.34, 0.74), pol(a, 0.54, 0.94), pol(a, 0.68, 1.12), pol(a, 0.62, 1.22)], [0.06, 0.05, 0.045, 0.05, 0.045, 0.045, 0.036, 0.012], 6), t); k.add(lathe([[0.1, 0], [0.12, 0.03], [0.07, 0.07]], 7).move(...pol(a, 0.66, -0.01)), t); k.add(mound(0.22, 0.13, 0.2, i + 2, { sides: 9 }).move(...pol(a, 0.72, 0)), snow()); }
  k.add(lathe([[0.2, 0.47], [0.255, 0.49], [0.255, 0.55], [0.2, 0.57]], 12, 0, false), m); k.add(lathe([[0.001, 0.58], [0.16, 0.6], [0.36, 0.7], [0.5, 0.86], [0.56, 0.98], [0.59, 1.0], [0.59, 1.04], [0.54, 1.05], [0.48, 0.96], [0.3, 0.86], [0.001, 0.84]], 16, 0, false), m);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 + 0.09; k.add(plate([[-0.075, 0], [0.075, 0], [0.045, 0.07], [0, i % 2 ? 0.13 : 0.2], [-0.045, 0.07]], 0.028, 0.008).rotX(0.22).move(0, 1.02, 0.575).rotY(a), t); }
  for (const s of [-1, 1]) { const r: V3[] = []; for (let i = 0; i <= 8; i++) r.push([Math.sin(i * 0.785) * 0.09, Math.cos(i * 0.785) * 0.1, 0]); k.add(tube(r, [0.018], 4).rotY(1.571).move(0, 0.82, s * 0.535).rotY(0.9), m); }
  k.add(mound(0.5, 0.07, 0.44, 5), snow());
});
add('i_firebowl_wood', 1, (k) => {
  k.add(lathe([[0.46, 0.86], [0.3, 0.93], [0.001, 0.96]], 11), k.glow('#f58a1c', 0.6, { flicker: true, move: spread(0.35, 0.9, 0, 0, 1.4) })); for (let i = 0; i < 7; i++) k.add(ico(0.085, 0).rough(0.025, 5, i).scale(1.2, 0.75, 1).rotY(i).move(...pol(i * 2.4, 0.4 * Math.sqrt((i + 0.6) / 7), 0.94)), { c: '#5a4a46', lo: '#1c1716', vary: 0.3, edge: 0.4 }); // Glut in Bernstein, nie rot
  const b = k.bark({ c: '#7d6858', lo: '#2c221e', topAmt: 0 }), e: Paint = { c: '#d2b88e', lo: '#94795a', surf: SURF.wood, vary: 0.12 };
  for (let i = 0; i < 7; i++) { const lay = i >> 1, s = i % 2 ? 1 : -1, ry = lay * 1.571 + 0.3 + s * 0.06, y = 0.985 + lay * 0.115, o = i === 6 ? 0 : s * (0.17 - lay * 0.025), L = 0.7 - lay * 0.07, f = (p: Part) => p.rotY(ry).move(0, y, 0); k.add(f(tube([[o, 0, -L / 2], [o + 0.01, 0.01, 0], [o, 0, L / 2]], [0.07, 0.075, 0.066], 7, 0.12, i)), b); for (const z of [-1, 1]) k.add(f(lathe([[0.058, 0], [0.001, 0.006]], 7, 0, false).rotX(z * 1.571).move(o, 0, z * (L / 2 + 0.003))), e); }
});
/** Raureif und Schnee auf Holz und Rand; Ursprung in Höhe des Randes, schmilzt beim Anzünden zusammen */
add('i_firebowl_rime', 1, (k) => {
  k.add(mound(0.27, 0.13, 0.24, 3, { sides: 11 }).move(0.02, 0.27, 0), snow()); for (const [x, z, y] of [[0.17, 0.2, 0.1], [-0.2, 0.14, 0.08], [0.14, -0.22, 0.1], [-0.12, -0.2, 0.12]] as const) k.add(mound(0.13, 0.08, 0.11, x * 9, { sides: 8 }).move(x, y, z), snow());
  k.add(frostRim(0.55, 0.07, 0.6, 2.9, 3), snow()); k.add(frostRim(0.55, 0.06, 3.9, 5.6, 5), snow()); for (let i = 0; i < 6; i++) { const a = 0.4 + i * 1.02; icicles(k, pol(a, 0.58, 0.02), pol(a + 0.4, 0.58, 0.02), 3, 0.15, 0.02); }
});
add('i_firebowl_air', 1, (k) => { k.sparks(7, 0, 1.25, 0, { r: 0.24, h: 1.7 }); k.smoke(0.02, 1.95, 0, 2.2); });

// ---- Heimkehrportal: Stufen mit Hörnern, darüber der schwebende Ring aus Bogensteinen
add('i_portal', 1, (k) => {
  const st = k.stone({ topAmt: k.t.mossAmt * 0.3 }); k.add(lathe([[2.0, -0.05], [2.0, 0.12], [1.9, 0.16]], 12).scale(1, 1, 0.72).rough(0.02, 2, 1), st); k.add(lathe([[1.6, 0.14], [1.6, 0.28], [1.5, 0.32]], 12).scale(1, 1, 0.62).rough(0.02, 2, 3), st);
  for (const s of [-1, 1]) { k.block(0.62, 0.5, 0.72, s * 1.42, 0.24, 0, st, { rough: 0.03, segs: 2 }); k.add(tube([[s * 1.42, 0.6, 0], [s * 1.86, 1.15, 0], [s * 2.02, 1.95, 0], [s * 1.86, 2.7, 0], [s * 1.5, 3.25, 0]], [0.26, 0.23, 0.18, 0.11, 0.01], 7, 0.08, 3), st); k.add(lathe([[0.22, 0], [0.27, 0.03], [0.27, 0.15], [0.22, 0.18]], 8).rotZ(-s * 0.32).move(s * 1.86, 1.12, 0), gold(k)); k.add(horn([s * 1.95, 1.9, 0], [s * 2.35, 2.0, 0], [s * 2.4, 2.45, 0], 0.09), st); }
  for (let i = 0; i < 7; i++) { const a = -1.05 + i * 0.35, c = carving(); rune(c, i, 0, -0.12, 0.24, 0, 0.05); k.add(c.lit.rotX(-1.571).rotY(a).move(Math.sin(a) * 1.76, 0.185, Math.cos(a) * 1.26), k.glow(MOON, 0.9, { move: { kind: 'shine', a: 0.6, d: 0.7, ph: i / 7 } })); }
});
add('i_portal_ring', 1, (k) => { const st = k.stone({ topAmt: 0 }), n = 11, R = 1.34; for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * 6.283, g = i % 3 === 1; const p = plate([[-0.32, -0.15], [0.32, -0.15], [0.4, 0.17], [-0.4, 0.17]], g ? 0.44 : 0.36, 0.045).rough(0.015, 4, i); k.add(p.move(0, R + (i % 2) * 0.05, 0).rotZ(-a), g ? gold(k) : st); const c = carving(); if (!g) { rune(c, i, 0, R - 0.1, 0.2, 0.195, 0.045); for (const b of [0, 1]) { const L = c.lit.clone().rotZ(-a); if (b) L.scale(1, 1, -1); k.add(L, k.glow(i % 2 ? CURSE : MOON, 0.9, { move: { kind: 'shine', a: 0.6, d: 0.7, ph: i / n } })); } } } for (let i = 0; i < 6; i++) { const a = i * 1.047 + 0.3; k.add(floe(0.09 + (i % 3) * 0.025, i).rotX(i).move(Math.sin(a) * 1.82, Math.cos(a) * 1.82, (i % 2) * 0.2 - 0.1), k.rock({ topAmt: 0 })); } });
