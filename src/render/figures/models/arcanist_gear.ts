/** Ausrüstung der Arkanistin: Schultermantel, Hängeärmel, Runentafeln, Mondsichel sowie Stab, Runenscheibe und Splitterkristall. */
import type { Rig, V3 } from '../core/rig';
import { curve, type Paint, type Ring, type Sculpt, type Skin } from '../core/sculpt';
import { foreFrame, glow, metal } from '../parts/body';
import { dark, goldTrim as trimFor } from './shade_gear';
import { rune } from './shade_panels';

/** Einzige Leuchtfarbe der Klasse: blasses Mondviolett, je Stufe heller */
export const MOON = ['#8f97c8', '#9d9ce6', '#a796ff', '#b39cff', '#c0a8ff', '#cdb8ff'];
/** Kristalle: satteres Violett, das zur Spitze in Mondlicht übergeht */
const CRYSTAL = ['#7a7ec4', '#8a80dc', '#9478ee', '#9c74fa', '#a878fc', '#b484ff'];
const slate: Paint = { c: '#6a76b0', c2: '#48528c', raw: true, noise: 0.25, stipple: true };
const PI = Math.PI, lerp = (a: number, b: number, t: number) => a + (b - a) * t;
type Fn = (u: number, v: number) => V3;

/** Schultermantel mit ausgezogenen Spitzen über den Armen; liefert die Flächenfunktion für Runen. */
export function pelerine(s: Sculpt, p: Paint, o: { y0: number; drop: number; w: number; wing: number; hem?: Paint; hemW?: number; r0?: number; ph?: number; /** zweite, kürzere Lage darüber bis zum Anteil `to` */ over?: { paint: Paint; hem: Paint; to: number } }): { f: Fn; skin: Skin; from: V3 } {
  const sh = s.rig.body.shW, y0 = o.y0, sk: Skin = (x) => { const k = Math.min(1, Math.max(0, (Math.abs(x) - 0.05) / 0.11)), S = x > 0 ? 'L' : 'R'; return ['chest', 1 - k * 0.85, 'sh' + S, k * 0.3, 'arm' + S, k * 0.55]; }, ph = o.ph ?? 0, fo = (u: number, v: number) => Math.sin(u * 2 * PI * 8 + ph + v * 1.2) * 0.62 + Math.sin(u * 2 * PI * 5 + 1 + ph) * 0.38;
  // vorn und hinten fällt das Tuch, seitlich wölbt es sich über die Schulter und läuft in eine Spitze aus
  const f: Fn = (u, v) => { const a = u * 2 * PI, sa = Math.abs(Math.sin(a)), si = sa ** 3, tip = sa ** 9 * v ** 3, e = v ** 0.72, w = fo(u, v) * 0.009 * v * (1 - si * 0.6), y1 = lerp(y0, y0 - o.drop, v ** 1.35), y2 = y0 + 0.054 * Math.sin(Math.min(1, v * 1.15) * PI) - o.drop * 0.72 * v ** 2; return [Math.sin(a) * (lerp(o.r0 ?? 0.1, sh * lerp(o.w, 1.72, si), e) + w + tip * o.wing), lerp(y1, y2, si) + tip * o.wing * 0.55 - 0.05 * Math.max(0, Math.cos(a)) ** 6 * v, -0.014 + Math.cos(a) * (lerp((o.r0 ?? 0.1) * 0.98, 0.17 * Math.min(1.15, o.w), e) + w)]; };
  const from: V3 = [0, y0 - o.drop, 0]; if (o.over) { const c = o.over, g: Fn = (u, v) => { const q = f(u, 0.02 + v * (c.to - 0.05 * Math.sin(u * 2 * PI * 5.5) ** 2)), a = u * 2 * PI; return [q[0] + Math.sin(a) * 0.022, q[1] + 0.018, q[2] + Math.cos(a) * 0.022]; }; s.cloth(g, c.paint, { skin: sk, nu: 20, nv: 3, from, thick: 0.012, crease: 62, hatch: 0.12, shade: (u, v) => 1.02 + fo(u, v) * 0.36 * v, hem: c.hem, hemW: 0.2 }); }
  s.cloth(f, p, { skin: sk, nu: 20, nv: 4, from, thick: 0.012, crease: 62, hatch: 0.12, shade: (u, v) => 1.02 + fo(u, v) * 0.42 * v, ...(o.hem ? { hem: o.hem, hemW: o.hemW ?? 0.14 } : {}) }); return { f, skin: sk, from };
}
/** Legt die Schwungketten der Hängeärmel an. */
export function sleeveChains(rig: Rig, lenL = 1, lenR = lenL) {
  const e = rig.at('foreL'), sn = Math.sin(0.32), cs = Math.cos(0.32), L = rig.body.armL; for (const [S, m, len] of [['L', 1, lenL], ['R', -1, lenR]] as const) { const at = (d: number, z: number): V3 => [m * (e[0] + sn * d), e[1] - cs * d, z]; rig.chain('sl' + S, 'fore' + S, [at(L * 0.6, -0.05), at(L * 0.8, -0.05 - 0.13 * len), at(L * 0.95, -0.05 - 0.27 * len)], { stiff: 0.05, gravity: 9, drag: 3.5, collide: false }); }
}
/** Weiter Hängeärmel (links): schmal am Ellbogen, Mündung läuft hinten in einen langen Zipfel aus. */
export function bellSleeve(s: Sculpt, p: Paint, o: { hem: Paint; len?: number; r?: number }) {
  const L = s.rig.body.armL, R = o.r ?? 1, len = o.len ?? 1, sk: Skin = (_x, _y, _z, u, v) => { const k = Math.min(1, Math.max(0, -Math.sin(u * 2 * PI)) * v * v * 1.25); return ['foreL', 1 - k, 'slL0', k * (1 - k * 0.7), 'slL1', k * k * 0.7]; };
  foreFrame(s, () => s.cloth((u, v) => { const a = u * 2 * PI, sa = Math.sin(a), dn = Math.max(0, -sa) ** 1.6, r = lerp(0.058, 0.085, v) * R * (1 + 0.05 * Math.sin(a * 5 + v * 2) * v); return [Math.cos(a) * r * (1 - 0.35 * dn * v), 0.03 - v * (L * 0.93) - dn * v * v * 0.05 + 0.03 * Math.max(0, sa) * v, sa * r - dn * v ** 1.8 * 0.25 * len]; }, p, { skin: sk, nu: 12, nv: o.len && o.len > 1 ? 6 : 5, from: [0, -L * 0.5, 0], hem: o.hem, hemW: 0.1, thick: 0.01, crease: 62, hatch: 0.15, shade: (u, v) => 1 + 0.4 * Math.sin(u * 2 * PI * 4 + v * 5) * (0.3 + 0.7 * v) }));
}
/** Gewachsener Holzstab; der Kristall ruht in einer offenen Mondsichel. Liefert die Höhe bis zur Spitze. */
export function arcStaff(s: Sculpt, sk: string, t: number): number {
  const tr = trimFor(t), gl = glow(MOON[t]!, 0.92), wood = dark('#8a7ca8', '#a89cc6'), o = { skin: sk, noOcc: true }, top = 0.72, cy = top + 0.21, R = 0.135 + t * 0.006;
  s.tube([[0.012, -1.02, 0], [-0.008, -0.6, 0.008], [0.01, -0.2, -0.004], [-0.004, 0.25, 0.006], [0, top, 0]], (v) => 0.0165 + 0.0025 * Math.sin(v * 31) + 0.006 * Math.max(0, v - 0.82), wood, { ...o, seg: 6, steps: 12 });
  for (const [y, r] of [[-0.98, 0.026], [-0.12, 0.024], [0.13, 0.024], [0.58, 0.029], [0.7, 0.034]] as const) s.loft([{ p: [0, y - 0.022, 0], r: r * 0.8 }, { p: [0, y - 0.014, 0], r }, { p: [0, y + 0.014, 0], r }, { p: [0, y + 0.022, 0], r: r * 0.8 }], tr, { ...o, seg: 7, caps: true, crease: 30 });
  s.horn([[0, -1.0, 0], [0, -1.05, 0], [0, -1.09, 0]], 0.02, tr, { ...o, seg: 5, steps: 2 });
  // Sichel: seitlich offen, unten kräftig, Enden spitz
  const arc: V3[] = []; for (let i = 0; i <= 8; i++) { const a = -PI / 2 + lerp(-2.45, 2.05, i / 8); arc.push([0, cy + Math.sin(a) * R, Math.cos(a) * R]); } const w = (v: number) => 0.027 * Math.sin(Math.min(1, Math.max(0.02, v)) * PI) ** 0.55 + 0.002; s.tube(arc, w, tr, { ...o, seg: 5, steps: 14, flat: 0.75 });
  if (t >= 2) { const a2 = arc.map((p) => [p[0], cy + (p[1] - cy) * 0.86, p[2] * 0.86] as V3); s.tube(a2, (v) => w(v) * 0.36, { ...gl, glow: 0.6 }, { ...o, seg: 4, steps: 12, line: false } as never); }
  s.horn([[0, top, 0], [0.05, cy - 0.12, 0], [0.034, cy - 0.03, 0]], 0.014, tr, { ...o, seg: 4 }); s.horn([[0, top, 0], [-0.05, cy - 0.12, 0], [-0.034, cy - 0.03, 0]], 0.014, tr, { ...o, seg: 4 });
  s.gem([0, cy + 0.012, 0], 0.05 + t * 0.003, 0.115 + t * 0.006, glow(CRYSTAL[t]!, 0.72, MOON[t]!), { ...o, seg: 6, waist: 0.16 }); if (t >= 1) s.gem([0.01, cy - 0.03, 0.05], 0.022, 0.055, gl, { ...o, seg: 5, rot: [0.5, 0, 0] });
  if (t >= 3) for (const [a, l] of [[-0.35, 0.1], [-1.1, 0.13], [-1.85, 0.1]] as const) { const y = cy + Math.sin(a) * R, z = Math.cos(a) * R; s.horn([[0, y, z], [0, y + Math.sin(a) * l * 0.6, z + Math.cos(a) * l * 0.6], [0, y + Math.sin(a) * l * 0.6 + 0.04, z + Math.cos(a) * l]], 0.015, tr, { ...o, seg: 4, flat: 0.7 }); }
  if (t >= 4) for (const z of [1, -1]) s.gem([0, cy + R + 0.03, z * 0.055], 0.016, 0.04, gl, { ...o, seg: 5, rot: [z * 0.4, 0, 0] });
  // Stoffband am Schaft
  s.horn([[0.012, 0.48, 0.02], [0.03, 0.36, 0.05], [0.014, 0.2, 0.06], [0.03, 0.06, 0.085]], 0.022, dark('#6f5aa0', '#54417f'), { ...o, seg: 4, flat: 0.25, steps: 6 }); return cy + R;
}
/** Runenscheibe: gebrochener Steinring (Knochen outer) um eine Kernscheibe (Knochen core), Mitte je am Knochen. */
export function runeDisc(s: Sculpt, core: string, outer: string, t: number) {
  const st = metal('#7f86ad', '#5a6189', { metal: 0.5 }), tr = trimFor(t), gl = glow(MOON[t]!, 0.95), stone = slate, c = s.rig.at(core);
  s.at(c, [0, 0, 0], 1, () => {
    const seg = (sk: string, r0: number, r1: number, a0: number, a1: number, p: Paint, h: number, nu: number, i: number, y: number) => { const f: Fn = (u, v) => { const a = lerp(a0, a1, u), r = lerp(r0, r1, v); return [Math.sin(a) * r, y + 0.006 * Math.sin(v * PI), Math.cos(a) * r]; }; s.plate(f, p, { skin: sk, trimPaint: tr, nu, nv: 1, trim: 0.16, from: [0, y - 3, 0], thick: h, noOcc: true, hatch: 0.2, inner: true }); if (i >= 0) rune(s, f, i, 0.5, 0.5, 0.16, 0.26, gl, { skin: sk, from: [0, y - 3, 0], w: 0.0085, lift: h + 0.009 }); };
    const n = 6; for (let i = 0; i < n; i++) seg(outer, 0.128, 0.205 + (t >= 3 ? 0.012 : 0) - (i === 4 && t < 2 ? 0.03 : 0), (i / n) * 2 * PI + 0.07, ((i + 1) / n) * 2 * PI - 0.07, stone, 0.009, 3, i, 0);
    for (let i = 0; i < 3; i++) seg(core, 0.045, 0.108, (i / 3) * 2 * PI + 0.06, ((i + 1) / 3) * 2 * PI - 0.06, st, 0.007, 4, -1, 0.012);
    s.gem([0, 0.02, 0], 0.038, 0.06 + t * 0.006, gl, { skin: core, seg: 6, noOcc: true, waist: 0.2 });
    if (t >= 3) for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * 2 * PI, x = Math.sin(a), z = Math.cos(a); s.horn([[x * 0.21, 0, z * 0.21], [x * 0.25, 0.012, z * 0.25], [x * (0.27 + t * 0.012), 0.04, z * (0.27 + t * 0.012)]], 0.017, tr, { skin: outer, seg: 4, flat: 0.6, noOcc: true }); }
  });
}
/** Splitterkristall: großer Kern mit angewachsenen Nadeln; lose Splitter hängen an eigenen Knochen. */
export function shardCrystal(s: Sculpt, core: string, bits: string[], t: number) {
  const g = CRYSTAL[t]!, gl = glow(g, 0.8, MOON[t]!), dim = glow(g, 0.55), k = 1.2 + t * 0.05, c = s.rig.at(core), tr = trimFor(t), o = { skin: core, noOcc: true };
  s.at(c, [0, 0, 0], k, () => {
    s.gem([0, 0, 0], 0.062, 0.17, glow(g, 0.7, MOON[t]!), { ...o, seg: 6, waist: 0.22 }); for (const [a, l, q] of [[0.4, 0.1, 0.5], [2.3, 0.12, 0.62], [4.3, 0.085, 0.75]] as const) s.gem([Math.sin(a) * 0.05, -0.03 + l * 0.2, Math.cos(a) * 0.05], 0.026, l, dim, { ...o, seg: 5, rot: [Math.cos(a) * q, 0, -Math.sin(a) * q], waist: 0.2 });
    // Fassung: drei gebogene Krallen unter dem Kern
    for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * PI + 0.9, x = Math.sin(a), z = Math.cos(a); s.horn([[0, -0.2, 0], [x * 0.055, -0.165, z * 0.055], [x * 0.088, -0.08, z * 0.088], [x * 0.07, 0.0 + t * 0.008, z * 0.07]], 0.017, tr, { ...o, seg: 5, steps: 6 }); } s.gem([0, -0.205, 0], 0.024, 0.036, metal(typeof tr.c === 'string' ? tr.c : '#a9874a'), { ...o, seg: 6 });
  });
  bits.forEach((b, i) => { s.at(s.rig.at(b), [0, 0, 0], k, () => s.gem([0, 0, 0], 0.02 + (i % 2) * 0.006, 0.055 + (i % 3) * 0.012, i % 2 ? dim : gl, { skin: b, noOcc: true, seg: 5, rot: [0.3, 0, 0.25], waist: 0.2 })); });
}
/** Schwebende Runentafel: Schieferscherbe mit Goldrand und großem leuchtendem Zeichen. Mitte am Knochen, Schrift nach +Z (wendet sich stets dem Betrachter zu). */
export function runeSlab(s: Sculpt, bone: string, i: number, trim: Paint, gl: Paint, k = 1) {
  const f: Fn = (u, v) => { const x = u * 2 - 1, y = 1 - 2 * v; return [x * 0.07 * (1 - 0.5 * Math.max(0, -y) ** 1.6 - 0.28 * Math.max(0, y) ** 2) + 0.012 * y * (i % 3 - 1), y * 0.125 + 0.018 * x * (i % 2 ? 1 : -1), 0]; }, from: V3 = [0, 0, -1];
  s.at(s.rig.at(bone), [0, 0, (i % 2 ? 1 : -1) * 0.12], k, () => { s.plate(f, slate, { skin: bone, trimPaint: trim, nu: 3, nv: 3, trim: 0.1, from, thick: 0.013, raise: 0.006, noOcc: true, hatch: 0.6, line: false }); rune(s, f, i, 0.5, 0.48, 0.24, 0.27, gl, { skin: bone, from, w: 0.019, lift: 0.0155 });
    // geschlossene Rückseite als flacher Kegel: trägt allein den Tuscherand, damit er satt anliegt
    const back = s.begin({ skin: bone, noOcc: true, crease: 60 }), n = 12, mid = s.vert([0, 0, -0.024], slate, bone), rim: number[] = []; for (let k = 0; k < n; k++) { const e = Math.floor(k / 3), q = (k % 3) / 3, p = f(...([[q, 0], [1, q], [1 - q, 1], [0, 1 - q]] as [number, number][])[e]!); rim.push(s.vert(p, trim, bone)); } for (let k = 0; k < n; k++) s.tri(mid, rim[k]!, rim[(k + 1) % n]!); s.end(back);
    // dieselbe Schale von innen: Ausgedünnt schließen Tafel und Rückseite nicht mehr genau aneinander
    const inside = s.begin({ skin: bone, noOcc: true, line: false, crease: 60 }), hub = s.vert([0, 0, -0.024], slate, bone, 0, 0, 0.5), edge = rim.map((_, k) => { const e = Math.floor(k / 3), q = (k % 3) / 3; return s.vert(f(...([[q, 0], [1, q], [1 - q, 1], [0, 1 - q]] as [number, number][])[e]!), trim, bone, 0, 0, 0.6); }); for (let k = 0; k < n; k++) s.tri(hub, edge[(k + 1) % n]!, edge[k]!); s.end(inside); });
}
/** Liegende Mondsichel hinter den Schultern, nach vorn offen, mit Zinken nach außen; Mitte am Knochen, Fläche waagerecht. */
export function moonCradle(s: Sculpt, bone: string, trim: Paint, gl: Paint, R: number, rays: number) {
  const o = { skin: bone, noOcc: true }, P = (a: number, r: number, y = 0): V3 => [Math.sin(a) * r, y, -Math.cos(a) * r], w = (v: number) => Math.sin(Math.min(1, Math.max(0.015, v)) * PI);
  s.at(s.rig.at(bone), [0, 0, 0], 1, () => {
    const arc = (r: number): V3[] => Array.from({ length: 13 }, (_, i) => P(lerp(-1.6, 1.6, (i / 12) ** 0.9), r));
    s.tube(arc(R), (v) => 0.066 * w(v) ** 0.9 + 0.003, trim, { ...o, seg: 5, steps: 18, flat: 0.4 }); s.tube(arc(R * 0.86), (v) => 0.024 * w(v) ** 0.6 + 0.001, gl, { ...o, seg: 3, steps: 12 });
    for (let i = 0; i < rays; i++) { const a = lerp(-1.1, 1.1, i / (rays - 1)), l = (i % 2 ? 0.07 : 0.15) * (1 - Math.abs(a) * 0.25); s.horn([P(a, R), P(a + 0.03, R + l * 0.6, 0.02), P(a + 0.09, R + l, 0.06)], 0.026, trim, { ...o, seg: 4, steps: 2, flat: 0.5 }); }
  });
}
