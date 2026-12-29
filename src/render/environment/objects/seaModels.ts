/** Modelle der Seefahrt: das Ruderboot der Gruppe mit seinen Ausbauten, Anleger, Signalfeuer, Treibgut, Hafentafel. Bug bei +z. */
import { SURF, type Paint } from '../../geo/Geo';
import { box, ico, lathe, Part, plate, tube, type V3 } from '../../geo/Part';
import { ExtraDefs } from '../../props';
import { sack } from '../../props/campGear';
import { linen, oak, steel } from '../../props/doorKit';
import type { Kit, PropDef } from '../../props/kit';
import { flames } from '../../props/magicKit';
import { HEMP, brass, pale, weed, wet } from '../../props/seaKit';
import { beam, relight, rope } from '../../props/stonework';

const add = (name: string, n: number, build: PropDef['build']) => { ExtraDefs[name] = { n, build(k, v) { build(k, v); relight(k, 1.9); } }; };
const TAU = Math.PI * 2;
/** halbe Länge und Breite des Rumpfs */ const L = 2.75, B = 1.22;
/** Punkt auf der Außenhaut: t −1 Heck … 1 Bug, j 0 Kiel … 5 Bord */
const skin = (t: number, j: number, s: number): V3 => { const w = B * (t > 0 ? Math.sqrt(Math.max(0, 1 - t ** 2.6)) : 0.62 + 0.38 * Math.sqrt(Math.max(0, 1 - t ** 4))), u = j / 5, rise = t > 0 ? 0.34 * t ** 3 : 0.1 * t * t; return [s * w * Math.sin(u * 1.5) * (0.96 + u * 0.06), 0.02 + rise * (0.4 + u * 0.6) + (1 - Math.cos(u * 1.5)) * 0.72, t * L * (0.93 + u * 0.07)]; };
/** Rumpf in Plankengängen; `v` = Ausbau 0–3: alt und geflickt, neue Ruder, Kupferband, Ladung */
add('s_boat', 4, (k, v) => {
  const C: Paint = oak(k, { c: ['#93806a', '#a88a62', '#c09a63', '#c09a63'][v]!, lo: ['#463d38', '#4e3f30', '#5c432a', '#5c432a'][v]!, edge: 0.7 }), T = pale(k, { c: v > 1 ? '#dcb67a' : '#b9a888' }), N = 14;
  for (let j = 0; j < 5; j++) for (const s of [-1, 1]) { const p = new Part(); for (let i = 0; i <= N; i++) { const t = -1 + (2 * i) / N, a = skin(t, j, s), b = skin(t, j + 1, s), o = 1.03; p.vert(a[0] * o, a[1] - 0.012, a[2]); p.vert(b[0], b[1], b[2]); } for (let i = 0; i < N; i++) { const a = i * 2; s > 0 ? p.quad(a, a + 1, a + 3, a + 2) : p.quad(a, a + 2, a + 3, a + 1); } k.add(p.autoUV(), j % 2 ? C : { ...C, c: v > 1 ? '#b38f5c' : '#8a7762' }); const q = p.clone().flip().map((x, y, z) => [x * 0.95, y + 0.02, z * 0.97]); k.add(q, wet(k, { c: '#6f5f4e', topAmt: 0 })); }
  k.add(plate([...[5, 4, 3, 2, 1, 0].map((j) => { const q = skin(-1, j, -1); return [q[0], q[1]] as [number, number]; }), ...[1, 2, 3, 4, 5].map((j) => { const q = skin(-1, j, 1); return [q[0], q[1]] as [number, number]; })], 0.1, 0.02).move(0, 0, -L * 0.985), C); // Spiegel
  for (const s of [-1, 1]) k.add(tube(Array.from({ length: 13 }, (_, i) => { const q = skin(-1 + i / 6, 5, s); return [q[0] * 1.02, q[1] + 0.03, q[2]] as V3; }), [0.07], 6), T); k.add(tube([[0, 0, L * 0.5], [0, 0.18, L * 0.93], [0, 0.75, L * 1.02], [0, 1.18, L * 1.04]], [0.07, 0.09, 0.09, 0.06], 6), T);
  for (let i = 0; i < 6; i++) { const t = -0.8 + i * 0.29; k.add(tube([5, 3.5, 2, 0.6].map((j) => { const q = skin(t, j, -1); return [q[0] * 0.92, q[1] + 0.03, q[2]] as V3; }).concat([0.6, 2, 3.5, 5].map((j) => { const q = skin(t, j, 1); return [q[0] * 0.92, q[1] + 0.03, q[2]] as V3; })), [0.045], 4), T); }
  k.add(box(1.1, 0.05, 4.1, 0.01).move(0, 0.2, -0.1), pale(k)); for (const z of [0.85, -0.5, -1.85]) k.add(box(z < -1 ? 1.75 : 2.1, 0.08, 0.36, 0.02).move(0, 0.48, z), T); for (const z of [0.55, -0.8]) for (const s of [-1, 1]) k.add(tube([[s * 1.16, 0.78, z], [s * 1.16, 1.0, z]], [0.035], 5), steel(k));
  if (!v) { k.add(box(0.05, 0.36, 0.7, 0.01).rotZ(0.24).move(1.13, 0.42, -0.1), T); k.add(box(0.05, 0.3, 0.55, 0.01).rotZ(-0.24).move(-1.13, 0.44, 1), linen({ c: '#a59a7e' })); }
  if (v > 1) for (const s of [-1, 1]) { const p = new Part(); for (let i = 0; i <= N; i++) { const t = -1 + (2 * i) / N, a = skin(t, 3.9, s), b = skin(t, 4.8, s); p.vert(a[0] * 1.06, a[1], a[2] * 1.005); p.vert(b[0] * 1.05, b[1], b[2] * 1.005); } for (let i = 0; i < N; i++) { const a = i * 2; s > 0 ? p.quad(a, a + 1, a + 3, a + 2) : p.quad(a, a + 2, a + 3, a + 1); } k.add(p.autoUV(), k.metal({ c: '#c77f4c', lo: '#5d3521', edge: 0.9 })); }
  if (v > 2) { k.add(box(0.6, 0.46, 0.5, 0.03).move(0.18, 0.2, 1.62), pale(k)); k.add(box(0.64, 0.06, 0.54, 0.01).move(0.18, 0.42, 1.62), steel(k)); sack(k, -0.36, 0.2, 1.55, 0.85); }
  k.add(tube(Array.from({ length: 16 }, (_, i) => { const a = i * 0.8, r = 0.24 - i * 0.004; return [-0.1 + Math.sin(a) * r, 0.24 + i * 0.012, -2.2 + Math.cos(a) * r] as V3; }), [0.035], 5), HEMP);
});
/** Ein Ruder, gelagert bei 0, Blatt nach außen (+x) */
add('s_oar', 2, (k, v) => { const P = v ? pale(k, { c: '#dcb67a' }) : pale(k); k.add(tube([[-0.95, 0.14, 0], [0, 0, 0], [1.7, -0.26, 0]], [0.034, 0.042, 0.036], 6), P); k.add(box(0.72, 0.04, 0.24, 0.015).rotZ(-0.153).move(2.0, -0.33, 0), P); k.add(lathe([[0.05, -0.08], [0.05, 0.08]], 6, 0, false).rotZ(1.57), HEMP); });
/** Schleppseil, 1 m lang nach +z; hängt in der Mitte durch und wird auf seine Länge gezogen */
add('s_towline', 1, (k) => { k.add(tube(Array.from({ length: 9 }, (_, i) => [0, -Math.sin((i / 8) * Math.PI) * 0.34, i / 8] as V3), [0.045], 5), HEMP); });
/** Bootslaterne am Heck: An ihr erkennt man die Fischer im Nebel */
add('s_sternlight', 1, (k) => { k.add(tube([[0, 0.5, 0], [0, 2.1, 0], [0, 2.25, 0.22]], [0.05, 0.04], 6), pale(k)); k.add(lathe([[0.001, 1.72], [0.15, 1.75], [0.16, 2.06], [0.05, 2.16], [0.001, 2.17]], 6).move(0, 0, 0.24), brass(k)); k.add(ico(0.11, 1).move(0, 1.9, 0.24), k.glow(k.t.warm, 1.2, { flicker: true })); });
/** Wasser im Boot, wenn es leckt */
add('s_leak', 1, (k) => { const p = new Part(), n = 12; p.vert(0, 0, 0); for (let i = 0; i < n; i++) { const a = (i / n) * TAU; p.vert(Math.sin(a) * 0.62, Math.sin(a * 3) * 0.02, Math.cos(a) * 1.7); } for (let i = 0; i < n; i++) p.tri(0, 1 + i, 1 + ((i + 1) % n), [0, 0, 1, 0, 1, 1]); k.add(p, { c: '#5d8a90', lo: '#3b626b', vary: 0.1, edge: 0, surf: SURF.leaf, gloss: 0.8 }); });
/** Anleger: Steg mit Pollern und Laterne, führt nach +z ins Wasser */
add('s_landing', 1, (k) => {
  const P = pale(k), W = wet(k); for (let i = 0; i < 11; i++) k.add(box(2.7 + k.rnd(-0.1, 0.1), 0.09, 0.3, 0.015).rotY(k.rnd(-0.02, 0.02)).move(k.rnd(-0.03, 0.03), 0.02, -1.5 + i * 0.335), i % 4 === 2 ? W : P);
  for (const s of [-1, 1]) { k.add(box(0.15, 0.16, 3.7, 0.02).move(s * 1.05, -0.12, 0.15), W); for (const z of [0.2, 1.75]) { k.add(tube([[s * 1.32, -1.5, z], [s * 1.32, 0.75, z]], [0.14, 0.12], 7, 0.06, z + s), W); k.add(lathe([[0.15, 0.5], [0.16, 0.56], [0.15, 0.62]], 8, 0, false).move(s * 1.32, 0, z), HEMP); } weed(k, s * 1.4, 0, 1.8, 0.5); }
  k.add(tube([[1.32, 0.7, 1.75], [1.32, 2.3, 1.75], [1.0, 2.45, 1.75]], [0.05], 6), W); k.add(lathe([[0.001, 1.95], [0.14, 1.98], [0.15, 2.3], [0.05, 2.4], [0.001, 2.41]], 6).move(0.98, 0, 1.75), brass(k)); k.add(ico(0.1, 1).move(0.98, 2.13, 1.75), k.glow(k.t.warm, 1, { flicker: true }));
});
/** Signalfeuer: gemauerter Ring, eiserner Korb auf drei Beinen, Holzstoß; die Flammen kommen dazu, sobald es brennt */
add('s_signal', 1, (k) => {
  const S = k.stone(), M = steel(k), W = wet(k); for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) k.add(box(0.72 - r * 0.06, 0.4, 0.5, 0.07).rough(0.03, 3, r * 9 + i).move(0, 0, 0.98 - r * 0.1).rotY(((i + r * 0.5) / 9) * TAU).move(0, -0.05 + r * 0.38, 0), S); k.add(lathe([[0.9, 0.7], [0.001, 0.72]], 12), { c: '#3a3236', lo: '#1c181c', vary: 0.2, edge: 0 });
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; k.add(beam([Math.sin(a) * 0.95, 0.6, Math.cos(a) * 0.95], [Math.sin(a) * 0.52, 2.0, Math.cos(a) * 0.52], 0.12, 0.12, i), M); } for (const [r, y] of [[0.55, 1.75], [0.78, 2.3]] as const) k.add(tube(Array.from({ length: 15 }, (_, i) => [Math.sin((i / 14) * TAU) * r, y, Math.cos((i / 14) * TAU) * r] as V3), [0.05], 5), M); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; k.add(tube([[Math.sin(a) * 0.4, 1.62, Math.cos(a) * 0.4], [Math.sin(a) * 0.62, 1.95, Math.cos(a) * 0.62], [Math.sin(a) * 0.84, 2.5, Math.cos(a) * 0.84]], [0.034], 4), M); } k.add(lathe([[0.42, 1.62], [0.001, 1.6]], 9), M);
  for (let i = 0; i < 8; i++) { const a = i * 0.8; k.add(tube([[Math.sin(a) * 0.5, 1.75, Math.cos(a) * 0.5], [-Math.sin(a) * 0.12, 2.75 - (i % 3) * 0.12, -Math.cos(a) * 0.12]], [0.085, 0.06], 6, 0.1, i), i % 3 ? W : pale(k)); }
});
add('s_signal_fire', 1, (k) => { flames(k, 0, 2.05, 0, 2.3, 0.62, 9); k.sparks(12, 0, 2.6, 0, { r: 0.6, h: 3.6, s: 0.09 }); k.smoke(0, 4.1, 0, 3.2, 0.13); });
/** Treibgut: 0 Kiste · 1 Fass · 2 Bündel im Netz */
add('s_flotsam', 3, (k, v) => {
  const P = pale(k), W = wet(k); if (v === 0) { k.add(box(0.95, 0.75, 0.75, 0.04).rotZ(0.22).rotX(0.12).move(0, -0.28, 0), P); for (const x of [-0.36, 0.36]) k.add(box(0.1, 0.8, 0.8, 0.02).rotZ(0.22).rotX(0.12).move(x, -0.3 + x * 0.22, 0), W); } if (v === 1) { k.add(lathe([[0.3, -0.55], [0.4, -0.2], [0.42, 0], [0.4, 0.2], [0.3, 0.55], [0.001, 0.55]], 11, 0.02).rotZ(1.35).rotY(0.4).move(0, 0.05, 0), P); for (const x of [-0.28, 0.28]) k.add(lathe([[0.41, -0.05], [0.41, 0.05]], 11, 0, false).move(0, x, 0).rotZ(1.35).rotY(0.4).move(0, 0.05, 0), steel(k)); }
  if (v === 2) { k.add(ico(0.5, 1).scale(1.2, 0.7, 0.95).move(0, 0.02, 0), linen({ c: '#c6b68e' })); for (let i = 0; i < 3; i++) k.add(tube(Array.from({ length: 11 }, (_, j) => { const a = (j / 10) * TAU; return [Math.sin(a) * 0.61, 0.02 + Math.cos(a) * 0.36, 0] as V3; }), [0.035], 5).rotY((i / 3) * Math.PI), HEMP); k.add(ico(0.17, 1).move(0.62, 0.02, 0.3), { c: '#d9a441', lo: '#7d5320', vary: 0.1 }); }
  k.add(rope([0.3, 0.2, 0.3], [0.95, -0.15, 0.6], 0.06, 0.03), HEMP); weed(k, -0.4, 0.12, 0.3, 0.25);
});
/** Hafentafel: Anker an einem Pfahl, darunter ein Brett mit den Bootsplänen und Onnos Kelle */
add('s_harbor', 1, (k) => {
  const P = pale(k), W = wet(k), M = steel(k); for (const s of [-1, 1]) k.add(tube([[s * 0.95, -0.3, 0], [s * 0.92, 2.5, 0]], [0.11, 0.09], 7, 0.06, s + 2), W); k.add(box(2.3, 0.14, 0.2, 0.03).move(0, 2.32, 0), P); k.add(box(1.75, 1.1, 0.09, 0.02).move(0, 0.95, 0), P); k.add(box(1.5, 0.86, 0.03, 0).move(0, 1.07, 0.05), linen({ c: '#e6dabb' }));
  const p = new Part(), T = (a: V3, b: V3) => p.add(tube([a, b], [0.014], 4)); const arc = Array.from({ length: 9 }, (_, i) => [-0.55 + i * 0.1375, 1.38 - Math.sin((i / 8) * Math.PI) * 0.2, 0.08] as V3); for (let i = 0; i < 8; i++) T(arc[i]!, arc[i + 1]!); T(arc[0]!, arc[8]!); for (let i = 1; i < 8; i++) T(arc[i]!, [arc[i]![0], 1.38, 0.08]); T([-0.4, 1.7, 0.08], [0.1, 1.7, 0.08]); T([-0.4, 1.62, 0.08], [0.3, 1.62, 0.08]); k.add(p, { c: '#4c4a58', lo: '#2b2937', vary: 0 });
  k.add(tube([[0, 2.95, 0.05], [0, 3.75, 0.05]], [0.06], 6), M); k.add(tube(Array.from({ length: 8 }, (_, i) => { const a = -1.2 + (i / 7) * 2.4; return [Math.sin(a) * 0.42, 3.38 - Math.cos(a) * 0.42, 0.05] as V3; }), [0.04, 0.055, 0.065, 0.07, 0.07, 0.065, 0.055, 0.04], 6), M); k.add(box(0.62, 0.08, 0.08, 0.02).move(0, 3.55, 0.05), P); k.add(tube([[0, 2.4, 0], [0, 3, 0.05]], [0.05], 5), W);
  k.add(tube([[0.72, 0.9, 0.1], [0.72, 0.35, 0.12]], [0.022], 5), M); k.add(lathe([[0.001, 0], [0.11, 0.03], [0.13, 0.12], [0.12, 0.12], [0.001, 0.05]], 9).move(0.72, 0.2, 0.14), M); k.add(tube(Array.from({ length: 22 }, (_, i) => { const a = i * 0.62, r = 0.26 - (i % 10) * 0.004; return [-0.72 + Math.sin(a) * r, 0.08 + i * 0.011, 0.42 + Math.cos(a) * r] as V3; }), [0.045], 5), HEMP);
});
/** Nebelbernstein: honiggelbe Stücke zwischen Tang und Stein */
add('r_seaamber', 1, (k) => { for (let i = 0; i < 7; i++) { const a = i * 0.9; k.add(ico(0.26, 1).scale(1.1, 0.7, 1).rough(0.06, 3, i).move(Math.sin(a) * 0.6, 0.02, Math.cos(a) * 0.6), k.rock()); } weed(k, 0.3, 0.5, 0.35, 0.45, 5); weed(k, -0.4, 0.42, 0.2, 0.4, 5); k.add(ico(0.42, 1).scale(1.1, 0.6, 1).move(0, 0.1, 0), k.rock()); });
add('r_seaamber_x', 1, (k) => { const A = (x: number, y: number, z: number, s: number, i: number) => k.add(ico(s, 1).scale(1, 0.85, 0.92).rough(s * 0.12, 3, i).move(x, y, z), { ...k.glow('#ffb347', 0.5), vary: 0.12, edge: 0.6, move: { kind: 'shine', a: 0.3, d: 0.5, ph: i * 0.23 } }); A(0, 0.55, 0.05, 0.32, 1); A(0.36, 0.38, 0.22, 0.2, 2); A(-0.32, 0.4, 0.2, 0.23, 3); A(0.1, 0.36, 0.45, 0.15, 4); k.add(ico(0.12, 0).move(0, 0.62, 0.14), k.glow('#fff0c0', 0.9)); k.sparks(3, 0, 0.7, 0, { r: 0.4, h: 0.9, c: '#ffd58a', slow: true }); });
