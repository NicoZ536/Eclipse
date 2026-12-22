/** Ausrüstung des Arkanisten: Fächerkragen, Schultermantel, Hängeärmel, Runenbänder, Kopfschmuck, Stab und schwebende Fokusse. */
import type { Rig, V3 } from '../core/rig';
import { curve, type Paint, type Ring, type Sculpt, type Skin } from '../core/sculpt';
import { cloth, foreFrame, glow, hairCap, head, leather, metal } from '../parts/body';
import { chainSkin } from '../parts/gear';
import { TIER_GLOW, steelFor, trimFor } from '../parts/weapons';
import { rune } from './shade_panels';

const PI = Math.PI, lerp = (a: number, b: number, t: number) => a + (b - a) * t;
type Fn = (u: number, v: number) => V3;

/** Hoher Fächerkragen: umschließt den Kopf hinten wie eine Mondsichel, innen Spielerfarbe. */
export function fanCollar(s: Sculpt, outer: Paint, inner: Paint, trim: Paint, o: { h?: number; points?: number } = {}) {
  const n = s.rig.at('neck'), h = o.h ?? 1, pts = o.points ?? 0, sk: Skin = ['chest', 'neck'], y0 = n[1] - 0.005;
  const f = (g: number): Fn => (u, v) => { const a = lerp(0.62, 2 * PI - 0.62, u), back = 0.5 - 0.5 * Math.cos(a), r = lerp(0.092, 0.2 + 0.03 * h, v ** 1.25) + g, tooth = pts ? pts * Math.abs(Math.sin(u * PI * 3.5)) ** 0.7 * v ** 3 : 0; return [Math.sin(a) * r * (1.02 + 0.12 * v), y0 + v * (0.1 + 0.2 * back ** 1.5) * h + tooth, n[2] - 0.012 + Math.cos(a) * r * 0.95 - 0.03 * v * back]; };
  s.plate(f(0), outer, { skin: sk, trimPaint: trim, nu: 11, nv: 3, trim: 0.07, from: [0, y0 + 0.1, 0.1], thick: 0.006, hatch: 0.05, ridge: (u) => 0.004 * Math.sin(u * PI * 14) });
  s.plate(f(0), inner, { skin: sk, trimPaint: trim, nu: 11, nv: 3, trim: 0.07, from: [0, y0 + 0.1, -2], thick: 0.004, hatch: 0.05, ridge: (u) => -0.004 * Math.sin(u * PI * 14) });
}
/** Schultermantel mit ausgezogenen Spitzen über den Armen; liefert die Flächenfunktion für Runen. */
export function pelerine(s: Sculpt, p: Paint, o: { y0: number; drop: number; w: number; wing: number; hem?: Paint; hemW?: number; r0?: number; ph?: number; /** zweite, kürzere Lage darüber bis zum Anteil `to` */ over?: { paint: Paint; hem: Paint; to: number } }): { f: Fn; skin: Skin; from: V3 } {
  const sh = s.rig.body.shW, y0 = o.y0, sk: Skin = ['chest', 'shL', 'armL', 'shR', 'armR'], ph = o.ph ?? 0, fo = (u: number, v: number) => Math.sin(u * 2 * PI * 8 + ph + v * 1.2) * 0.62 + Math.sin(u * 2 * PI * 5 + 1 + ph) * 0.38;
  // vorn und hinten fällt das Tuch, seitlich wölbt es sich über die Schulter und läuft in eine Spitze aus
  const f: Fn = (u, v) => { const a = u * 2 * PI, sa = Math.abs(Math.sin(a)), si = sa ** 3, tip = sa ** 9 * v ** 3, e = v ** 0.72, w = fo(u, v) * 0.009 * v * (1 - si * 0.6), y1 = lerp(y0, y0 - o.drop, v ** 1.35), y2 = y0 + 0.042 * Math.sin(Math.min(1, v * 1.15) * PI) - o.drop * 0.72 * v ** 2; return [Math.sin(a) * (lerp(o.r0 ?? 0.1, sh * lerp(o.w, 1.72, si), e) + w + tip * o.wing), lerp(y1, y2, si) + tip * o.wing * 0.55 - 0.05 * Math.max(0, Math.cos(a)) ** 6 * v, -0.014 + Math.cos(a) * (lerp((o.r0 ?? 0.1) * 0.98, 0.17 * Math.min(1.15, o.w), e) + w)]; };
  const from: V3 = [0, y0 - o.drop, 0]; if (o.over) { const c = o.over, g: Fn = (u, v) => { const q = f(u, 0.02 + v * (c.to - 0.05 * Math.sin(u * 2 * PI * 5.5) ** 2)), a = u * 2 * PI; return [q[0] + Math.sin(a) * 0.016, q[1] + 0.012, q[2] + Math.cos(a) * 0.016]; }; s.cloth(g, c.paint, { skin: sk, nu: 22, nv: 3, from, thick: 0.012, crease: 62, hatch: 0.12, shade: (u, v) => 1.02 + fo(u, v) * 0.36 * v, hem: c.hem, hemW: 0.2 }); }
  s.cloth(f, p, { skin: sk, nu: 22, nv: 4, from, thick: 0.012, crease: 62, hatch: 0.12, shade: (u, v) => 1.02 + fo(u, v) * 0.42 * v, ...(o.hem ? { hem: o.hem, hemW: o.hemW ?? 0.14 } : {}) }); return { f, skin: sk, from };
}
/** Legt die Schwungketten der Hängeärmel an. */
export function sleeveChains(rig: Rig, len = 1) {
  const e = rig.at('foreL'), sn = Math.sin(0.32), cs = Math.cos(0.32), L = rig.body.armL; for (const [S, m] of [['L', 1], ['R', -1]] as const) { const at = (d: number, z: number): V3 => [m * (e[0] + sn * d), e[1] - cs * d, z]; rig.chain('sl' + S, 'fore' + S, [at(L * 0.6, -0.05), at(L * 0.8, -0.05 - 0.13 * len), at(L * 0.95, -0.05 - 0.27 * len)], { stiff: 0.05, gravity: 9, drag: 3.5, collide: false }); }
}
/** Weiter Hängeärmel (links): schmal am Ellbogen, Mündung läuft hinten in einen langen Zipfel aus. */
export function bellSleeve(s: Sculpt, p: Paint, o: { hem: Paint; len?: number; r?: number }) {
  const L = s.rig.body.armL, R = o.r ?? 1, len = o.len ?? 1, sk: Skin = (_x, _y, _z, u, v) => { const k = Math.min(1, Math.max(0, -Math.sin(u * 2 * PI)) * v * v * 1.25); return ['foreL', 1 - k, 'slL0', k * (1 - k * 0.7), 'slL1', k * k * 0.7]; };
  foreFrame(s, () => s.cloth((u, v) => { const a = u * 2 * PI, sa = Math.sin(a), dn = Math.max(0, -sa) ** 1.6, r = lerp(0.058, 0.085, v) * R * (1 + 0.05 * Math.sin(a * 5 + v * 2) * v); return [Math.cos(a) * r * (1 - 0.35 * dn * v), 0.03 - v * (L * 0.93) - dn * v * v * 0.05 + 0.03 * Math.max(0, sa) * v, sa * r - dn * v ** 1.8 * 0.25 * len]; }, p, { skin: sk, nu: 14, nv: 7, from: [0, -L * 0.5, 0], hem: o.hem, hemW: 0.1, thick: 0.01, crease: 62, hatch: 0.15, shade: (u, v) => 1 + 0.4 * Math.sin(u * 2 * PI * 4 + v * 5) * (0.3 + 0.7 * v) }));
}
/** Haarsträhne, an beiden Enden spitz. */
function lock(s: Sculpt, p: Paint, pts: V3[], r: number, flat = 0.6, steps = 7) { const rings: Ring[] = []; for (let i = 0; i <= steps; i++) { const t = i / steps, q = r * (Math.min(1, 0.15 + t * 4) * (1 - t ** 2.2) + 0.02); rings.push({ p: curve(pts, t), r: [q, q * flat] }); } s.loft(rings, p, { skin: 'head', seg: 5, crease: 55, noOcc: true, hatch: 0.05 }); }
/** Hageres Gesicht, zurückgekämmtes Silberhaar mit langem Zopf, Stirnreif. */
export function scholarHead(s: Sculpt, o: { skin: Paint; hair: Paint; eyes: Paint; circlet: Paint; stone: Paint; tier: number; braid: { names: string[]; pts: V3[] } }) {
  const H = s.rig.body.head, c = s.rig.at('head'), cy = c[1] + H * 0.46, t = o.tier;
  head(s, o.skin, { eyes: o.eyes, brow: { ...o.hair, c: '#77706a' }, gaunt: 1, cheek: 1.25, jaw: 0.92, nose: 1.15, long: 1.04, lips: '#7d5a52' });
  hairCap(s, o.hair, { r: 1.1, front: -0.06, back: 1.25 });
  // zurückgestrichene Strähnen vom Ansatz über den Scheitel, seitlich bis zum Kragen
  for (let i = 0; i < 9; i++) { const q = (i - 4) / 4, x = q * 0.33 * H, up = 0.5 * Math.sqrt(1 - q * q * 0.72); lock(s, o.hair, [[x * 1.0, cy + 0.36 * H, c[2] + (0.4 - 0.2 * q * q) * H], [x * 1.04, cy + (up + 0.12) * H, c[2] + (0.27 - 0.12 * q * q) * H], [x * 1.05, cy + (up + 0.17) * H, c[2] + 0.08 * H], [x * 1.1, cy + (up - 0.02) * H, c[2] - 0.4 * H], [x * 0.7, cy + (up - 0.5) * H, c[2] - 0.62 * H], [x * 0.3, cy - 0.34 * H, c[2] - 0.6 * H]], 0.024 + (i % 2) * 0.007, 0.8); }
  s.both(() => { lock(s, o.hair, [[0.33 * H, cy + 0.34 * H, c[2] + 0.22 * H], [0.42 * H, cy + 0.05 * H, c[2] + 0.12 * H], [0.42 * H, cy - 0.3 * H, c[2] + 0.13 * H], [0.36 * H, cy - 0.72 * H, c[2] + 0.2 * H]], 0.021); lock(s, o.hair, [[0.36 * H, cy + 0.3 * H, c[2]], [0.44 * H, cy - 0.1 * H, c[2] - 0.08 * H], [0.36 * H, cy - 0.55 * H, c[2] - 0.14 * H]], 0.026); });
  // geflochtener Zopf
  const kn = 8, bs: Ring[] = []; for (let i = 0; i <= kn * 3; i++) { const v = i / (kn * 3), w = [0.62, 1.12, 0.98][i % 3]!, r = (0.026 - 0.011 * v) * w; bs.push({ p: curve(o.braid.pts, v), r: [r, r * 0.8], v }); }
  s.loft(bs, o.hair, { skin: chainSkin(s.rig, o.braid.names, false, 0.03), seg: 6, crease: 40, hatch: 0.5, caps: true, shade: (a, v) => 1.05 + 0.4 * Math.sin((v * kn - 0.18) * 2 * PI) + 0.1 * Math.sin(a * 2) }); s.gem(o.braid.pts[o.braid.pts.length - 1]!, 0.017, 0.03, o.circlet, { skin: o.braid.names[0]! + '2', noOcc: true });
  // Stirnreif: vorn zur Spitze gezogen, höhere Stufen mit Sichelzinken
  s.plate((u, v) => { const a = lerp(-2.3, 2.3, u), pk = Math.exp(-((a / 0.3) ** 2)); return [Math.sin(a) * 0.4 * H, cy + (lerp(0.33 + 0.09 * pk, 0.25 - 0.05 * pk, v) - 0.03 * Math.cos(a)) * H, c[2] + (Math.cos(a) * 0.475 + 0.0) * H]; }, o.circlet, { skin: 'head', nu: 12, nv: 1, trim: 0.12, from: [0, cy, c[2]], thick: 0.006, raise: 0.003, noOcc: true });
  s.gem([0, cy + 0.32 * H, c[2] + 0.49 * H], 0.016 + t * 0.001, 0.026, o.stone, { skin: 'head', noOcc: true, rot: [-0.12, 0, 0] });
  if (t >= 3) s.both(() => { for (let i = 0; i < (t >= 4 ? 3 : 2); i++) { const a = 0.42 + i * 0.42, l = (0.34 - i * 0.05 + (t - 3) * 0.07) * H, x = Math.sin(a) * 0.41 * H, z = c[2] + Math.cos(a) * 0.48 * H; s.horn([[x, cy + 0.27 * H, z], [x * 1.25, cy + 0.3 * H + l * 0.5, z * 1.02 + 0.006], [x * 1.12, cy + 0.3 * H + l, z - 0.01]], 0.0135, o.circlet, { skin: 'head', seg: 4, flat: 0.6, noOcc: true }); } });
}
/** Angekettetes Buch an der Hüfte. Rahmen: Rücken entlang Y, Deckel nach ±Z. */
export function grimoire(s: Sculpt, cover: Paint, trim: Paint, gl: Paint, sk: Skin) {
  const box = (w: number, h: number, d: number, p: Paint, x = 0) => s.loft([[-h, 0.96], [-h, 1], [h, 1], [h, 0.96]].map(([y, k]) => ({ p: [x, y!, 0] as V3, r: [w * k!, d * k!] as [number, number], n: 9 })), p, { skin: sk, seg: 12, caps: true, crease: 30, flat: true, noOcc: true });
  box(0.056, 0.082, 0.02, cloth('#d6c9a8', '#a8987a')); for (const z of [1, -1]) s.at([-0.002, 0, z * 0.024], [0, 0, 0], 1, () => box(0.064, 0.092, 0.0055, cover)); s.at([-0.062, 0, 0], [0, 0, 0], 1, () => box(0.009, 0.092, 0.028, cover));
  for (const y of [0.075, -0.075]) for (const x of [0.05, -0.045]) s.gem([x, y, 0.031], 0.014, 0.006, trim, { skin: sk, rot: [PI / 2, 0, 0], seg: 4, noOcc: true }); s.gem([0, 0, 0.032], 0.024, 0.008, gl, { skin: sk, rot: [PI / 2, 0, 0], seg: 6, noOcc: true }); s.at([0.056, 0, 0], [0, 0, 0], 1, () => box(0.012, 0.014, 0.031, trim));
}

/** Gewachsener Holzstab; der Kristall ruht in einer offenen Mondsichel. Liefert die Höhe bis zur Spitze. */
export function arcStaff(s: Sculpt, sk: string, t: number): number {
  const tr = trimFor(t), gl = glow(TIER_GLOW[t]!, 0.92), wood = leather('#5a4433', '#7a604a'), o = { skin: sk, noOcc: true }, top = 0.72, cy = top + 0.21, R = 0.135 + t * 0.006;
  s.tube([[0.012, -1.02, 0], [-0.008, -0.6, 0.008], [0.01, -0.2, -0.004], [-0.004, 0.25, 0.006], [0, top, 0]], (v) => 0.0165 + 0.0025 * Math.sin(v * 31) + 0.006 * Math.max(0, v - 0.82), wood, { ...o, seg: 6, steps: 12 });
  for (const [y, r] of [[-0.98, 0.026], [-0.12, 0.024], [0.13, 0.024], [0.58, 0.029], [0.7, 0.034]] as const) s.loft([{ p: [0, y - 0.022, 0], r: r * 0.8 }, { p: [0, y - 0.014, 0], r }, { p: [0, y + 0.014, 0], r }, { p: [0, y + 0.022, 0], r: r * 0.8 }], tr, { ...o, seg: 7, caps: true, crease: 30 });
  s.horn([[0, -1.0, 0], [0, -1.05, 0], [0, -1.09, 0]], 0.02, tr, { ...o, seg: 5, steps: 2 });
  // Sichel: seitlich offen, unten kräftig, Enden spitz
  const arc: V3[] = []; for (let i = 0; i <= 8; i++) { const a = -PI / 2 + lerp(-2.45, 2.05, i / 8); arc.push([0, cy + Math.sin(a) * R, Math.cos(a) * R]); } const w = (v: number) => 0.027 * Math.sin(Math.min(1, Math.max(0.02, v)) * PI) ** 0.55 + 0.002; s.tube(arc, w, tr, { ...o, seg: 5, steps: 14, flat: 0.75 });
  if (t >= 2) { const a2 = arc.map((p) => [p[0], cy + (p[1] - cy) * 0.86, p[2] * 0.86] as V3); s.tube(a2, (v) => w(v) * 0.36, { ...gl, glow: 0.6 }, { ...o, seg: 4, steps: 12, line: false } as never); }
  s.horn([[0, top, 0], [0.05, cy - 0.12, 0], [0.034, cy - 0.03, 0]], 0.014, tr, { ...o, seg: 4 }); s.horn([[0, top, 0], [-0.05, cy - 0.12, 0], [-0.034, cy - 0.03, 0]], 0.014, tr, { ...o, seg: 4 });
  s.gem([0, cy + 0.012, 0], 0.05 + t * 0.003, 0.115 + t * 0.006, glow(TIER_GLOW[t]!, 0.8, '#ffffff'), { ...o, seg: 6, waist: 0.16 }); if (t >= 1) s.gem([0.01, cy - 0.03, 0.05], 0.022, 0.055, gl, { ...o, seg: 5, rot: [0.5, 0, 0] });
  if (t >= 3) for (const [a, l] of [[-0.35, 0.1], [-1.1, 0.13], [-1.85, 0.1]] as const) { const y = cy + Math.sin(a) * R, z = Math.cos(a) * R; s.horn([[0, y, z], [0, y + Math.sin(a) * l * 0.6, z + Math.cos(a) * l * 0.6], [0, y + Math.sin(a) * l * 0.6 + 0.04, z + Math.cos(a) * l]], 0.015, tr, { ...o, seg: 4, flat: 0.7 }); }
  if (t >= 4) for (const z of [1, -1]) s.gem([0, cy + R + 0.03, z * 0.055], 0.016, 0.04, gl, { ...o, seg: 5, rot: [z * 0.4, 0, 0] });
  // Stoffband am Schaft
  s.horn([[0.012, 0.48, 0.02], [0.03, 0.36, 0.05], [0.014, 0.2, 0.06], [0.03, 0.06, 0.085]], 0.022, cloth('#b9ab8a', '#8d7f62'), { ...o, seg: 4, flat: 0.25, steps: 6 }); return cy + R;
}
/** Runenscheibe: gebrochener Steinring (Knochen outer) um eine Kernscheibe (Knochen core), Mitte je am Knochen. */
export function runeDisc(s: Sculpt, core: string, outer: string, t: number) {
  const st = steelFor(t), tr = trimFor(t), gl = glow(TIER_GLOW[t]!, 0.95), stone = cloth('#8d8a90', '#5f5d68'), c = s.rig.at(core);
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
  const g = TIER_GLOW[t]!, gl = glow(g, 0.95), dim = glow(g, 0.62), k = 1 + t * 0.05, c = s.rig.at(core), tr = trimFor(t), o = { skin: core, noOcc: true };
  s.at(c, [0, 0, 0], k, () => {
    s.gem([0, 0, 0], 0.062, 0.17, glow(g, 0.74, '#ffffff'), { ...o, seg: 6, waist: 0.22 }); for (const [a, l, q] of [[0.4, 0.1, 0.5], [2.3, 0.12, 0.62], [4.3, 0.085, 0.75]] as const) s.gem([Math.sin(a) * 0.05, -0.03 + l * 0.2, Math.cos(a) * 0.05], 0.026, l, dim, { ...o, seg: 5, rot: [Math.cos(a) * q, 0, -Math.sin(a) * q], waist: 0.2 });
    // Fassung: drei gebogene Krallen unter dem Kern
    for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * PI + 0.9, x = Math.sin(a), z = Math.cos(a); s.horn([[0, -0.2, 0], [x * 0.055, -0.165, z * 0.055], [x * 0.088, -0.08, z * 0.088], [x * 0.07, 0.0 + t * 0.008, z * 0.07]], 0.017, tr, { ...o, seg: 5, steps: 6 }); } s.gem([0, -0.205, 0], 0.024, 0.036, metal(typeof tr.c === 'string' ? tr.c : '#a9874a'), { ...o, seg: 6 });
  });
  bits.forEach((b, i) => { s.at(s.rig.at(b), [0, 0, 0], k, () => s.gem([0, 0, 0], 0.02 + (i % 2) * 0.006, 0.055 + (i % 3) * 0.012, i % 2 ? dim : gl, { skin: b, noOcc: true, seg: 5, rot: [0.3, 0, 0.25], waist: 0.2 })); });
}
/** Schwebender Runenstein: flache Tafel mit leuchtendem Zeichen auf beiden Seiten. */
export function runeStone(s: Sculpt, bone: string, i: number, p: Paint, trim: Paint, gl: Paint) {
  s.at(s.rig.at(bone), [0, 0, 0], 1.45, () => { const f = (): Fn => (u, v) => { const x = u * 2 - 1, y = 1 - 2 * v, w = 0.036 * (1 - 0.42 * Math.max(0, -y) ** 2 - 0.2 * Math.max(0, y) ** 3); return [x * w, y * 0.062, 0]; }; for (const sd of [1, -1]) { const g = f(), from: V3 = [0, 0, -sd]; s.plate(g, p, { skin: bone, trimPaint: trim, nu: 2, nv: 2, trim: 0.16, from, thick: 0.011, raise: 0.004, noOcc: true, hatch: 0.6 }); rune(s, g, i, 0.5, 0.48, 0.22, 0.24, gl, { skin: bone, from, w: 0.0058, lift: 0.0125 }); } });
}
/** Finsterniskranz: offener Ring mit ungleichen Strahlen, Mitte am Knochen, Fläche nach vorn. */
export function eclipseHalo(s: Sculpt, bone: string, trim: Paint, gl: Paint, R = 0.25, rays = 11) {
  const o = { skin: bone, noOcc: true }; s.at(s.rig.at(bone), [0, 0, 0], 1, () => {
    const pts: V3[] = []; for (let i = 0; i <= 12; i++) { const a = lerp(0.55, 2 * PI - 0.2, i / 12) - PI / 2; pts.push([Math.cos(a) * R, Math.sin(a) * R, 0]); } s.tube(pts, (v) => 0.019 * Math.sin(Math.min(1, Math.max(0.03, v)) * PI) ** 0.5 + 0.002, trim, { ...o, seg: 5, steps: 24, flat: 0.6 }); s.tube(pts.map((p) => [p[0] * 0.9, p[1] * 0.9, 0.004] as V3), (v) => 0.007 * Math.sin(Math.min(1, Math.max(0.03, v)) * PI) ** 0.5 + 0.001, gl, { ...o, seg: 4, steps: 20, line: false } as never);
    for (let i = 0; i < rays; i++) { const a = lerp(0.8, 2 * PI - 0.45, i / (rays - 1)) - PI / 2, l = i % 2 ? 0.05 : 0.11, x = Math.cos(a), y = Math.sin(a); s.horn([[x * R, y * R, 0], [x * (R + l * 0.5), y * (R + l * 0.5), 0], [x * (R + l), y * (R + l), 0]], 0.014, trim, { ...o, seg: 4, steps: 2, flat: 0.5 }); }
  });
}
