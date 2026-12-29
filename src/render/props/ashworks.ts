import { SURF, type Paint } from '../geo/Geo';
import { box, ico, lathe, Part, plate, rock, tube, type V3 } from '../geo/Part';
import { swing } from '../core/move';
import { skull } from './magic';
import { def, type Kit } from './kit';
import { coals, flames, heavyChain } from './magicKit';
import { beam, loft } from './stonework';

/** Aschelande, zweiter Satz: Erzbahn, Glashütte, Kohle, Zoll und Sonnenkette. Vorderseite +z. Gebiete ohne diese Orte nutzen sie nicht. */
const TAU = Math.PI * 2, pol = (a: number, r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r];
const iron = (k: Kit, o: Partial<Paint> = {}) => k.metal({ c: '#77747c', lo: '#2b2a32', edge: 0.9, ...o });
const rust = (k: Kit) => k.metal({ c: '#8c5a3e', lo: '#3a241c', edge: 0.8, vary: 0.2 });
const brick = (k: Kit, o: Partial<Paint> = {}) => k.stone({ c: '#8e6250', lo: '#38221e', topAmt: 0.2, top: '#a49a90', vary: 0.24, ...o });
const plank = (k: Kit, o: Partial<Paint> = {}) => k.wood({ c: '#80644c', lo: '#33261f', ...o });
const coal: Paint = { c: '#4b444c', lo: '#1b171f', vary: 0.34, edge: 0.8, surf: SURF.stone, gloss: 0.3 };
const HOT = '#ff8a2a';
/** Haufen aus einer rauen Kuppe und losen Brocken */
function pile(k: Kit, r: number, h: number, z: number, p: Paint, n: number, s: number, y = 0) {
  k.add(lathe([[r, -0.06], [r * 0.82, h * 0.42], [r * 0.5, h * 0.82], [r * 0.18, h]], 14, 0.04).rough(r * 0.07, 1.6 / r, n).move(0, y, z), p);
  for (let i = 0; i < n; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.5) / n); k.add(rock(s * k.rnd(0.7, 1.2), s * 0.75, s, i + n, 1).move(Math.sin(a) * q * r * 0.94, y + h * (1 - q * q) * 0.92, z + Math.cos(a) * q * r * 0.94), p); }
}
// ------------------------------------------------------------ Erzbahn
/** Vier Meter Gleis entlang z, flach: 0 heil · 1 Schwellen fehlen, eine Schiene ist verbogen */
def('rail_track', 2, (k, v) => {
  const W = plank(k, { c: '#6a5648' }), M = rust(k);
  for (let i = 0; i < 5; i++) if (!v || i % 3 !== 1) k.add(box(1.9, 0.09, 0.32, 0.02).rotY(v ? k.rnd(-0.16, 0.16) : k.rnd(-0.03, 0.03)).move(k.rnd(-0.05, 0.05), -0.03, -1.6 + i * 0.8), W);
  for (const s of [-1, 1]) k.add(v && s > 0 ? tube([[0.62, 0.1, -2], [0.62, 0.1, -0.6], [0.78, 0.2, 0.5], [1.12, 0.42, 1.3]], [0.07], 5) : box(0.11, 0.12, 4.02, 0.02).move(s * 0.62, 0.04, 0), M);
});
/** Erzlore: 0 voll Erz · 1 umgekippt · 2 voll Kohle, noch warm */
def('ore_cart', 3, (k, v) => {
  const M = iron(k), R = rust(k), T = (p: Part) => (v === 1 ? p.move(0, -0.75, 0).rotZ(1.42).move(-0.15, 0.82, 0) : p);
  const ring = (y: number, w: number, d: number): V3[] => [[-w, y, d], [w, y, d], [w, y, -d], [-w, y, -d]];
  k.add(T(loft([ring(0.42, 0.42, 0.7), ring(1.25, 0.72, 1.02)], true, true)), R); k.add(T(loft([ring(1.24, 0.78, 1.08), ring(1.36, 0.78, 1.08), ring(1.36, 0.66, 0.96), ring(1.05, 0.6, 0.9)])), M);
  for (const z of [-0.5, 0.5]) { k.add(T(box(1.3, 0.12, 0.14, 0.02).move(0, 0.24, z)), M); for (const s of [-1, 1]) k.add(T(lathe([[0.1, -0.06], [0.3, -0.05], [0.3, 0.05], [0.1, 0.06]], 12, 0, true).rotZ(1.571).move(s * 0.66, 0.3, z)), M); }
  for (const s of [-1, 1]) for (const z of [-0.6, 0, 0.6]) k.add(T(box(0.08, 0.8, 0.12, 0.01).rotZ(-s * 0.34).move(s * 0.62, 0.46, z)), M); k.add(T(box(0.5, 0.1, 2.3, 0.02).move(0, 0.34, 0)), M);
  if (v === 1) { for (let i = 0; i < 11; i++) k.add(rock(k.rnd(0.18, 0.34), 0.24, 0.26, i, 1).move(0.9 + (i % 4) * 0.22, 0.02 + (i > 7 ? 0.2 : 0), -0.8 + (i % 6) * 0.3), i % 4 ? k.rock({ c: '#7d6a62' }) : k.metal({ c: '#c08a50', lo: '#5a3a22' })); return; }
  for (let i = 0; i < 13; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.5) / 13); k.add(rock(k.rnd(0.2, 0.32), 0.24, 0.26, i + v, 1).move(Math.sin(a) * q * 0.55, 1.18 + (1 - q) * 0.32, Math.cos(a) * q * 0.85), v === 2 ? coal : i % 4 ? k.rock({ c: '#7d6a62' }) : k.metal({ c: '#c08a50', lo: '#5a3a22' })); }
  if (v === 2) for (let i = 0; i < 3; i++) k.add(ico(0.12, 0).move(-0.3 + i * 0.3, 1.36, 0.3 - i * 0.25), k.glow(HOT, 0.8, { flicker: true }));
});
/** Lastkran: 0 mit Haken · 1 mit Erzkübel */
def('crane', 2, (k, v) => {
  const W = plank(k, { c: '#7a5e48' }), M = iron(k), top: V3 = [0, 4.7, 2.7]; k.block(1.5, 0.3, 1.5, 0, 0, 0, k.stone(), { rough: 0.03 });
  k.add(beam([0, 0.2, 0], [0, 4.6, 0], 0.4, 0.4, 2), W); k.add(beam([0, 4.35, -1.2], top, 0.3, 0.3, 5), W); k.add(beam([0, 2.1, 0.1], [0, 4.4, 1.7], 0.22, 0.22, 7), W); for (const s of [-1, 1]) k.add(beam([s * 0.7, 0.25, 0], [0, 1.9, 0], 0.2, 0.2, s), W);
  for (const y of [0.9, 2.4, 4.1]) k.add(box(0.5, 0.16, 0.5, 0.02).move(0, y, 0), M); k.add(box(0.9, 0.7, 0.8, 0.06).move(0, 3.9, -1.2), k.rock()); k.add(lathe([[0.12, -0.32], [0.3, -0.28], [0.3, 0.28], [0.12, 0.32]], 10).rotZ(1.571).move(0, 1.35, 0.42), W);
  const y = v ? 1.75 : 2.65; heavyChain(k, [[0, 4.6, 2.6], [0, y, 2.6]], 0.13, M, swing(4.6, 0.03, 0.3));
  k.moving(swing(4.6, 0.03, 0.3), () => { if (v) { k.add(lathe([[0.4, y - 0.95], [0.62, y - 0.25], [0.52, y - 0.25]], 10, 0, false).move(0, 0, 2.6), rust(k)); k.add(lathe([[0.55, y - 0.36], [0.001, y - 0.2]], 9, 0, false).move(0, 0, 2.6), k.rock()); } else k.add(tube([[0, y, 2.6], [0, y - 0.3, 2.6], [0.22, y - 0.5, 2.6], [0.1, y - 0.72, 2.6], [-0.2, y - 0.6, 2.6]], [0.07, 0.07, 0.07, 0.06, 0.02], 6), M); });
}, true);

// ------------------------------------------------------------ Schlote, Glas und Kohle
/** Fabrikschlot: 0 hoch und rauchend · 1 abgebrochen, die Trümmer liegen davor · 2 umgestürzt, der Länge nach entlang z */
def('chimney', 3, (k, v) => {
  const B = brick(k), M = iron(k);
  if (v === 2) { for (const [z, r, t] of [[-3.1, 0.98, 0.05], [-0.4, 0.88, -0.07], [2.3, 0.78, 0.1]] as const) { const p = new Part(); for (let i = 0; i < 4; i++) p.add(lathe([[r, i * 0.62], [r + 0.03, i * 0.62 + 0.05], [r, i * 0.62 + 0.6]], 12, 0.035, false)); p.add(lathe([[r * 0.7, 0.05], [0.01, 0.05]], 12, 0, false)); k.add(p.rotX(1.571).rotY(t).move(t * 3, r * 0.55, z - 1.2), B); k.add(lathe([[r + 0.02, 0], [r + 0.08, 0.05], [r + 0.02, 0.18]], 12, 0, false).rotX(1.571).rotY(t).move(t * 3, r * 0.55, z), M); } k.debris(16, 2, B, 0.16, 0.42); return; }
  k.block(2.5, 0.5, 2.5, 0, 0, 0, k.stone(), { rough: 0.04, segs: 3 }); const H = v ? 3 : 7.4; const lift = (p: Part) => p.move(0, 0.45, 0);
  { const n = Math.round(H / 0.62), q = new Part(); for (let i = 0; i < n; i++) { const t = i / 12, r = 1.05 - t * 0.42, y = i * 0.62; q.add(lathe([[r, y], [r + 0.03, y + 0.05], [r + 0.01, y + 0.57], [r - 0.04, y + 0.62]], 14, 0.035, false).rotY(i * 0.22)); } if (v) q.breakTop(2.5, 0.6, 1.3, 4); k.add(lift(q), B); }
  for (const y of v ? [1.1] : [1.1, 3.6, 6]) { const r = 1.07 - (y / 7.4) * 0.42; k.add(lathe([[r, y], [r + 0.07, y + 0.04], [r + 0.07, y + 0.2], [r, y + 0.24]], 14, 0, false).move(0, 0.45, 0), M); }
  k.add(plate([[-0.4, 0], [0.4, 0], [0.4, 0.55], [0.2, 0.85], [-0.2, 0.85], [-0.4, 0.55]], 0.14, 0).move(0, 0.5, 1.02), k.glow('#ff7a24', 0.9, { flicker: true }));
  if (v) { k.debris(14, 2.1, B, 0.2, 0.5, 0.3, 0.7); return; }
  k.add(lathe([[0.62, 7.75], [0.8, 7.85], [0.8, 8.1], [0.5, 8.12], [0.46, 7.8]], 14, 0, false), B); k.smoke(0, 8, 0, 3.6, 0.16, '#cfc5c6', '#665c6b'); k.sparks(4, 0, 7.9, 0, { r: 0.3, h: 1.6, c: '#ffb548' });
}, true);
/** Kuppelofen der Glasbläser: 0 in Glut · 1 kalt, die Kuppel ist gesprungen */
def('glass_kiln', 2, (k, v) => {
  const B = brick(k, { c: '#9a705a' }), S = k.stone(), M = iron(k), dome = new Part(); k.add(lathe([[2.15, -0.05], [2.15, 0.45], [2, 0.55]], 18, 0, false), S);
  for (let i = 0; i < 6; i++) { const a0 = (i / 6) * 1.32, a1 = ((i + 1) / 6) * 1.32 - 0.025; dome.add(lathe([[Math.cos(a0) * 1.9, 0.5 + Math.sin(a0) * 2.5], [Math.cos(a0) * 1.93, 0.56 + Math.sin(a0) * 2.5], [Math.cos(a1) * 1.9, 0.5 + Math.sin(a1) * 2.5]], 18, 0.03, false).rotY(i * 0.17)); }
  k.add(dome, B); k.add(lathe([[0.5, 2.85], [0.62, 2.95], [0.56, 3.9], [0.7, 4], [0.7, 4.2], [0.42, 4.2]], 12, 0, false), B); k.add(lathe([[1.95, 1.3], [2, 1.35], [1.98, 1.5]], 18, 0, false), M);
  // drei Arbeitsöffnungen: man sieht hinein, ohne herumzugehen
  for (const a of [-0.85, 0, 0.85]) { k.add(plate([[-0.42, 0], [0.42, 0], [0.42, 0.5], [0.24, 0.82], [-0.24, 0.82], [-0.42, 0.5]], 0.2, 0).move(0, 0.72, 1.86).rotY(a), v ? { c: '#221c22', lo: '#120e14', vary: 0, edge: 0 } : k.glow('#ffa030', 1, { flicker: true })); k.add(box(1.1, 0.16, 0.5, 0.03).move(0, 0.55, 2).rotY(a), S); k.add(lathe([[0.42, 0], [0.56, 0], [0.56, 0.14], [0.42, 0.14]], 8, 0, false).scale(1, 1, 0.4).rotX(1.571).move(0, 1.1, 1.92).rotY(a), S); }
  if (v) { k.debris(9, 2.3, B, 0.16, 0.36); return; } k.smoke(0, 4.1, 0, 2.6, 0.1); k.sparks(4, 0, 4.1, 0, { r: 0.2, h: 1.3, c: '#ffb548' }); for (const s of [-1, 1]) k.add(tube([[s * 1.5, 0.05, 2.25], [s * 0.4, 1.02, 1.95]], [0.035], 5), M);
}, true);
/** Glaskugeln: 0 im Gestell, von innen warm · 1 Kiste, die meisten sind zersprungen */
def('glass_orbs', 2, (k, v) => {
  const W = plank(k), orb = (x: number, y: number, z: number, r: number, i: number) => k.add(ico(r, 1).move(x, y, z), i % 3 === 0 ? k.glow('#ffb45a', 0.62) : { c: i % 3 === 1 ? '#c99a5c' : '#9a8f9c', lo: '#4a3a34', gloss: 0.9, edge: 0.9, vary: 0.06, surf: SURF.stone });
  if (v) { for (const [x, z, w, d] of [[0, 0.5, 1.5, 0.1], [0, -0.5, 1.5, 0.1], [0.72, 0, 0.1, 1], [-0.72, 0, 0.1, 1]] as const) k.add(box(w, 0.6, d, 0.02).move(x, 0, z), W); k.add(box(1.4, 0.3, 0.9, 0).move(0, 0, 0), { c: '#a8915c', lo: '#5c4c30', vary: 0.2, edge: 0.1, surf: SURF.leaf }); orb(-0.3, 0.48, 0.1, 0.25, 0); orb(0.25, 0.46, -0.15, 0.22, 1); for (let i = 0; i < 9; i++) k.add(plate([[-0.12, 0], [0.14, 0.02], [0.02, 0.26]], 0.03, 0).rotX(k.rnd(-1.3, -0.4)).rotY(i * 1.3).move(...pol(i * 0.7, 0.95 + (i % 2) * 0.2, 0.03)), { c: '#c99a5c', lo: '#6a4a30', gloss: 0.9, edge: 1, surf: SURF.stone }); return; }
  for (const x of [-1, 1]) { k.add(beam([x, 0, 0.3], [x, 2.1, -0.15], 0.12, 0.12, x), W); k.add(beam([x, 0, -0.45], [x, 1.9, -0.1], 0.12, 0.12, x + 3), W); } for (const y of [0.55, 1.15, 1.75]) k.add(box(2.2, 0.08, 0.42, 0.02).move(0, y, 0.1 - y * 0.12), W);
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) if ((r * 4 + i) % 7 !== 5) orb(-0.75 + i * 0.5, 0.63 + r * 0.6 + 0.2, 0.1 - (0.55 + r * 0.6) * 0.12, 0.19 + ((r + i) % 2) * 0.04, r * 4 + i);
});
/** Kohle: 0 Halde · 1 Meiler, schwelt noch */
def('coal_heap', 2, (k, v) => {
  if (!v) { pile(k, 1.75, 1.35, 0, coal, 26, 0.26); for (let i = 0; i < 4; i++) k.add(ico(0.1, 0).move(...pol(i * 1.7 + 0.4, 0.9 + (i % 2) * 0.4, 0.85 - (i % 2) * 0.35)), k.glow(HOT, 0.75, { flicker: true })); k.add(tube([[1.2, 0.2, 0.9], [1.5, 1.5, 0.5]], [0.05], 5), plank(k)); return; }
  k.add(lathe([[1.75, -0.05], [1.7, 0.35], [1.45, 1.05], [1, 1.7], [0.5, 2.1], [0.26, 2.15]], 16, 0, false).rough(0.1, 1.7, 4), k.rock({ c: '#7a6256', lo: '#33261f' })); k.add(lathe([[0.3, 2.05], [0.001, 2.12]], 9, 0, false), k.glow('#ff7a24', 0.8, { flicker: true }));
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; k.add(tube([pol(a, 1.78, 0.02), pol(a + 0.05, 1.15, 1.5)], [0.09, 0.06], 5, 0.14, i), plank(k, { c: '#5a483c' })); } for (const a of [0.2, 1.1, -0.9]) k.add(ico(0.17, 0).move(...pol(a, 1.62, 0.5)), k.glow(HOT, 0.8, { flicker: true })); k.smoke(0, 2.1, 0, 2.2, 0.1);
});

// ------------------------------------------------------------ Zoll, Siedlung, Kette
/** Schlagbaum, der Balken ragt nach rechts (+x): 0 offen, schräg nach oben · 1 abgebrochen */
def('toll_bar', 2, (k, v) => {
  const W = plank(k), M = iron(k), R = k.cloth({ c: '#a8803c', lo: '#5a4020', vivid: false }); k.block(0.9, 0.35, 0.9, 0, 0, 0, k.stone(), { rough: 0.03 }); for (const z of [-0.26, 0.26]) k.add(box(0.3, 1.7, 0.16, 0.02).move(0, 0.2, z), W); k.add(box(0.8, 0.55, 0.62, 0.06).move(-0.95, v ? 0.05 : 0.5, 0), k.rock());
  const L = v ? 1.5 : 5, t = v ? 0.5 : 0.62; k.add(tube([[-1, 0, 0], [0, 0, 0], [L, 0, 0]], [0.13, 0.12, 0.07], 7).rotZ(t).move(0, 1.5, 0), W); if (!v) for (let i = 0; i < 4; i++) k.add(lathe([[0.125, 0], [0.145, 0.02], [0.135, 0.42], [0.11, 0.44]], 7, 0, false).rotZ(-1.571).move(0.7 + i * 1.05, 0, 0).rotZ(t).move(0, 1.5, 0), R); else k.add(tube([[1.1, 0.1, 0.7], [3.1, 0.14, 1.4]], [0.12, 0.07], 7), W); k.add(lathe([[0.2, -0.3], [0.2, 0.3]], 8).rotX(1.571).move(0, 1.5, 0), M);
}, true);
/** Haus, von dem nur das Dach aus der Asche ragt: 0 Giebel mit Schornstein · 1 eingebrochen */
def('roof_buried', 2, (k, v) => {
  const W = plank(k), T: Paint = brick(k, { c: '#7c5a4c', vary: 0.3 }), w = 1.75, h = 1.75, L = 1.9; k.add(lathe([[2.75, -0.1], [2.3, 0.22], [1.6, 0.42], [0.4, 0.5]], 16, 0.05).rough(0.12, 1.2, v + 2), k.rock({ c: '#7a706a', topAmt: 0.7 }));
  for (const z of [-L, L]) k.add(plate([[-w, 0], [w, 0], [0, h]], 0.14, 0.02).move(0, 0.25, z), k.stone()); k.add(beam([0, 0.25 + h, -L - 0.25], [0, 0.25 + h - (v ? 0.35 : 0), L + 0.25], 0.18, 0.18, 3), W);
  for (const s of [-1, 1]) for (let r = 0; r < 5; r++) for (let i = 0; i < 6; i++) { if (v ? (s > 0 && r > 0 && i > 0 && i < 5) || (r * 5 + i) % 6 === 1 : (r * 7 + i * 3 + s) % 13 === 4) continue; const t = (r + 0.5) / 5, x = s * w * (1.08 - t * 1.05), y = 0.2 + h * t * 1.02; k.add(box(0.5, 0.07, 0.68, 0.015).rotZ(-s * (Math.atan2(h, w) - 0.08)).move(x, y, -L + 0.33 + i * 0.63), T); }
  if (v) { for (const z of [-0.9, 0, 0.9]) k.add(beam([1.6, 0.3, z], [0.1, 1.85, z], 0.12, 0.12, z), W); k.add(lathe([[1, 0.55], [0.001, 0.62]], 10, 0, false).move(0.7, 0, 0), k.rock({ c: '#4a4244', topAmt: 0 })); } else { k.block(0.62, 1.7, 0.62, -0.75, 1.1, -0.9, brick(k), { rough: 0.03, segs: 3 }); k.block(0.78, 0.16, 0.78, -0.75, 2.75, -0.9, k.stone()); }
}, true);
/** Glied der Sonnenkette, liegend, 5 m lang entlang z: 0 glüht noch · 1 kalt und gebrochen */
def('sun_link', 2, (k, v) => {
  const M = iron(k, { c: v ? '#6f6a72' : '#8a6a58', lo: '#2a2024', vary: 0.2 }), n = 20, R = 1.15, S = 1.25, q: V3[] = [], from = v ? 0.35 : 0, to = v ? TAU - 0.55 : TAU; for (let i = 0; i <= n; i++) { const a = from + ((to - from) * i) / n, c = Math.cos(a); q.push([Math.sin(a) * R, 0.28 + (v ? Math.max(0, Math.sin(a)) * 0.35 : 0), c * R + (c > 0.02 ? S : c < -0.02 ? -S : 0)]); }
  k.add(tube(q, [0.36], 9, 0.04, 2), M); for (const z of [-S, S]) k.add(box(0.95, 0.3, 0.34, 0.04).move(R, 0.12, z * 0.6), iron(k)), k.add(box(0.95, 0.3, 0.34, 0.04).move(-R, 0.12, z * 0.6), iron(k));
  if (v) { k.debris(7, 1.8, M, 0.14, 0.34, 0.4, 2.2); return; } for (let i = 1; i < n; i += 2) { const a = q[i]!, b = q[i + 1]!; k.add(tube([[a[0] * 0.98, 0.63, a[2]], [(a[0] + b[0]) / 2 + 0.05, 0.655, (a[2] + b[2]) / 2], [b[0] * 0.98, 0.63, b[2]]], [0.05, 0.1, 0.03], 5), k.glow(i % 4 === 1 ? '#ffb040' : '#ff7a24', 0.85, { flicker: true })); }
});
/** Schwanzhammer: 0 ein Balken schlägt auf den Amboss · 1 er ist heruntergebrochen */
def('trip_hammer', 2, (k, v) => {
  const W = plank(k, { c: '#745a46' }), M = iron(k), S = k.stone(); k.add(box(1.3, 0.7, 1.1, 0.08).move(0, 0, 1.35), S); k.add(box(0.95, 0.4, 0.75, 0.05).move(0, 0.68, 1.35), M);
  for (const s of [-1, 1]) { k.add(box(0.34, 2.6, 0.42, 0.03).move(s * 0.72, 0, -0.5), W); k.add(beam([s * 1.3, 0, -0.5], [s * 0.78, 1.7, -0.5], 0.18, 0.18, s), W); } k.add(box(1.9, 0.3, 0.4, 0.03).move(0, 2.5, -0.5), W); k.add(lathe([[0.17, -0.85], [0.17, 0.85]], 8).rotZ(1.571).move(0, 1.7, -0.5), M);
  const t = v ? 0.46 : -0.12, a = (p: Part) => p.rotX(t).move(0, 1.7, -0.5); k.add(a(beam([0, 0, -1.5], [0, 0, 1.9], 0.34, 0.38, 4)), W); k.add(a(box(0.8, 1.05, 0.72, 0.07).move(0, -0.62, 1.85)), M); k.add(a(box(0.46, 0.2, 0.5, 0.02).move(0, -0.12, -1.35)), M);
  k.add(lathe([[0.4, -0.35], [0.4, 0.35]], 10).rotZ(1.571).move(0, 1.05, -1.95), W); for (let i = 0; i < 4; i++) k.add(box(0.3, 0.2, 0.52, 0.02).move(0, -0.1, 0.42).rotX(i * 1.571 + 0.3).move(0, 1.05, -1.95), M); if (!v) k.add(box(0.5, 0.12, 0.34, 0.02).move(0, 1.08, 1.35), k.glow('#ff9a30', 0.9, { flicker: true })); else k.debris(6, 1.5, S, 0.14, 0.3);
}, true);
/** Schädel des Urtiers, so groß wie ein Haus; Blick nach +z */
def('giant_skull', 1, (k) => { const bone = k.bone({ top: k.t.moss, topAmt: k.t.mossAmt * 0.25, lo: '#7d6f54', vary: 0.1 }); skull(k, 0, 0.75, 0, 2.35, bone); for (let i = 0; i < 8; i++) k.add(rock(0.6, 0.35, 0.5, i, 1).move(...pol(i * 0.785 + 0.3, 2.5 + (i % 2) * 0.3, 0)), k.rock()); }, true);
/** Feuerschale aus Stein, weithin sichtbar: 0 brennt · 1 kalt */
def('fire_bowl', 2, (k, v) => {
  const S = k.stone(), M = iron(k); for (let i = 0; i < 2; i++) k.add(lathe([[2 - i * 0.45, i * 0.28 - 0.05], [2 - i * 0.45, i * 0.28 + 0.24], [1.9 - i * 0.45, i * 0.28 + 0.28]], 12, 0), S); k.add(lathe([[0.7, 0.5], [0.85, 0.85], [1.45, 1.35], [1.55, 1.5], [1.3, 1.52], [1.05, 1.3]], 14, 0, false), M); for (let i = 0; i < 6; i++) k.add(box(0.14, 0.5, 0.2, 0.02).rotX(-0.35).move(0, 1.4, 1.42).rotY((i / 6) * TAU), M);
  if (v) { k.add(lathe([[1.3, 1.36], [0.001, 1.5]], 12, 0, false), coal); return; } coals(k, 0, 1.35, 0, 1.15, 14); flames(k, 0, 1.5, 0, 2.2, 0.85, 7); k.smoke(0, 3, 0, 2.6, 0.12);
}, true);
