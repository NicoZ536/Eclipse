/** Kopf der Arkanistin: Flügelkragen, silbernes Haar auf Schwungketten, Gesicht und Monddiadem. */
import type { Lid, Rig, V3 } from '../core/rig';
import { curve, type Paint, type Ring, type Sculpt, type Skin } from '../core/sculpt';
import { hairCap, head } from '../parts/body';
import { chainSkin } from '../parts/gear';
import { panel, panelChains, type Panel } from './shade_panels';

const PI = Math.PI, lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Flügelkragen: zwei steile Schwingen aus gestaffelten Federzungen, hinten für das Haar offen. Links höher als rechts.
 * `h` Höhe der linken Schwinge in Metern, `tips` goldene Dornen an den Federspitzen.
 */
export function wingCollar(s: Sculpt, outer: Paint, inner: Paint, trim: Paint, o: { h: number; tips?: Paint }) {
  const n = s.rig.at('neck'), sk: Skin = ['chest'];
  const wing = (h: number) => (u: number, v: number): V3 => {
    const a = lerp(2.66, 0.62, u), env = 0.3 + 0.7 * Math.exp(-(((u - 0.4) / (u < 0.4 ? 0.36 : 0.24)) ** 2)) - 0.06 * u, tongue = 1 - 0.62 * Math.abs(((u * 4 + 0.25) % 1) - 0.5) * v ** 2.5 * (1 - 0.35 * u), lay = Math.max(0, (u - 0.62) / 0.38) ** 1.6, H = h * env * tongue * (1 - 0.93 * lay); // vorn läuft der Kragen flach aus und legt sich auf den Mantel
    const r = lerp(0.088, lerp(0.12 + 0.42 * h * (0.55 + 0.45 * env), 0.115, lay), v ** 1.5); return [Math.sin(a) * r * 1.06, n[1] - 0.035 + 0.02 * Math.cos(a) + v * H - 0.03 * lay, n[2] - 0.012 + Math.cos(a) * r * 0.92 - 0.1 * v * v * h * (1 - lay) + 0.02 * lay];
  };
  const draw = (h: number) => {
    const f = wing(h), ridge = (u: number) => 0.006 * Math.cos((u * 4 + 0.25) * 2 * PI), p = { skin: sk, trimPaint: trim, nu: 13, nv: 3, trim: 0.05, hatch: 0.05 };
    s.plate(f, outer, { ...p, from: [0, n[1] + 0.15, n[2]], thick: 0.007, ridge }); s.plate(f, inner, { ...p, from: [2, n[1] + 0.15, n[2] - 1.2], thick: 0.004, ridge: (u) => -ridge(u) });
    if (o.tips) for (const u of [0.3125, 0.5625]) { const q = f(u, 1), b = f(u, 0.86); s.horn([b, q, [q[0] + (q[0] - b[0]) * 1.6, q[1] + 0.07, q[2] - 0.02]], 0.02, o.tips, { skin: sk, seg: 4, steps: 2, flat: 0.5, noOcc: true }); }
  };
  draw(o.h); s.right(() => draw(o.h * 0.8));
}

export interface Hair { back: Panel; left: Panel }
/** Schwungketten (Rückenhaar am aufrechten Hilfsknochen x_crown): Haarbahn liegt am Hinterkopf an und fällt bis über die Hüfte, links eine lange Strähne vor der Schulter. */
export function hairChains(rig: Rig, len: number, /** ein Rückenteil liegt auf dem Haar */ lid?: Lid, /** so weit trägt eine Brustrüstung vorn auf (m) */ armor = 0, /** Tiefe (z) des Umhangs auf dieser Höhe: Das Haar liegt schon in Ruhe darüber, sonst stünde sein Ende gebacken im Schatten */ behind: (y: number) => number = () => 0): Hair {
  const H = rig.body.head, h = rig.at('head'), n = rig.at('neck')[1], cy = h[1] + 0.46 * H, col = (x: number): V3[] => [[x * 0.95, cy + 0.14 * H, h[2] - 0.45 * H], [x * 1.2, n + 0.05, h[2] - 0.135], [x * 1.3, n - 0.22, -0.21], [x * 1.7 + 0.03, n - 0.22 - 0.24 * len, -0.26], [x * 1.9 + 0.07, n - 0.22 - 0.5 * len, -0.29]].map((p, i): V3 => (i < 2 ? (p as V3) : [p[0]!, p[1]!, Math.min(p[2]!, behind(p[1]!) - 0.05)]));
  const o = { hair: true, out: [0, 0, -1] as V3, stiff: 0.028, gravity: 24, drag: 4, pad: 0.065, lift: 0.95, onto: 'chest', guard: true };
  // Vordere Strähne, vom Kopfknochen aus gemessen: setzt an der Schläfe an, fällt an der Wange entlang und liegt auf Kragen und Brust. Eigener Name, denn `hl*` schöbe die Modelldatei auf ihre alten, zu weiten Maße
  const side = ([[0.084, 0.118, 0.045], [0.098, 0.05, 0.066], [0.097, -0.02, 0.068], [0.095, -0.09, 0.074], [0.1, -0.17, 0.092], [0.108, -0.3, 0.118], [0.115, -0.44, 0.115], [0.12, -0.56, 0.1]] as V3[]).map(([x, y, z]): V3 => [x, h[1] + y, h[2] + z + armor * Math.min(1, Math.max(0, 0.02 - y) / 0.12)]);
  rig.bone('x_crown', 'head', [0, cy + 0.14 * H, h[2] - 0.45 * H]);
  return { back: panelChains(rig, 'hb', 'x_crown', [col(0.085), col(0), col(-0.085)], 5, { ...o, ...(lid ? { lid } : {}) }), left: panelChains(rig, 'lock', 'head', [side], 7, { hair: true, out: [0, 0, 1], stiff: 0.12, pad: 0.012 + armor, onto: 'chest' }) };
}
/** Strähne entlang einer Kurve, an beiden Enden spitz. */
function lock(s: Sculpt, p: Paint, pts: V3[], r: number, skin: Skin = 'head', steps = 7, flat = 0.7) {
  const rings: Ring[] = []; for (let i = 0; i <= steps; i++) { const t = i / steps, q = r * (Math.min(1, 0.2 + t * 4) * (1 - t ** 2.6) + 0.03); rings.push({ p: curve(pts, t), r: [q, q * flat], v: t }); }
  s.loft(rings, p, { skin, seg: 6, crease: 55, noOcc: true, hatch: 0.05 });
}
/** Gesicht, Haar und Diadem. */
export function moonHead(s: Sculpt, hair: Hair, o: { skin: Paint; hair: Paint; eyes: Paint; circlet: Paint; stone: Paint; tier: number; /** Ein Helmstück ersetzt das Diadem */ bare?: boolean }) {
  const H = s.rig.body.head, c = s.rig.at('head'), cy = c[1] + H * 0.46, z = c[2], t = o.tier;
  // Schmales, blasses Gesicht mit schwerem Lid; Lidstrich und leuchtende Iris groß genug, dass die Augen auf Spielgröße zwei klare Punkte bleiben
  head(s, o.skin, { eyes: o.eyes, brow: { ...o.hair, c: '#8a89a4' }, gaunt: 0.3, cheek: 1.15, jaw: 0.72, nose: 0.85, browRidge: 0.4, lips: '#96617c', ears: false, look: { tone: '#ecd2c4', deep: '#a8828e', warm: '#cf9a9a', raw: true, irisGlow: 0.85, browTilt: 0.8, browW: 0.8, lids: 0.35, smile: 0.12, lit: 1.3, nose: [0.85, 0.8, 0.05] } });
  s.both(() => { const ey = cy + 0.032 * H, ez = z + 0.4 * H; s.tube([[0.05 * H, ey + 0.022 * H, ez + 0.018 * H], [0.135 * H, ey + 0.058 * H, ez + 0.022 * H], [0.27 * H, ey + 0.085 * H, ez - 0.075 * H]], (v) => H * 0.02 * Math.sin(Math.min(1, v * 0.85 + 0.12) * PI) + 0.001, { c: '#3a2c56', raw: true, noise: 0, ao: false }, { skin: 'head', seg: 4, steps: 5, noOcc: true, line: false }); });
  hairCap(s, o.hair, { r: 1.1, front: 0.06, back: 1.7 });
  // Haarmasse vom Hinterkopf bis in den Nacken: schließt die Lücke zwischen Kappe und Haarbahn
  s.loft([[0.3, -0.12, 0.38, 0.3], [-0.05, -0.16, 0.42, 0.29], [-0.45, -0.18, 0.42, 0.24], [-0.85, -0.2, 0.38, 0.18], [-1.15, -0.26, 0.32, 0.1]].map(([y, dz, rx, rz]): Ring => ({ p: [0, cy + y! * H, z + dz! * H], r: [rx! * H, rz! * H], f: (a) => 1 + 0.06 * Math.sin(a * 9) })), o.hair, { skin: ['head', 'neck'], seg: 18, flat: true, crease: 50, hatch: 0.03, shade: (a) => 1 + 0.2 * Math.sin(a * 9) });
  s.keep(() => {
  // Haarbahn im Rücken mit spitzen Enden, darüber drei Einzelsträhnen
  panel(s, hair.back, o.hair, { nu: 11, nv: 11, wear: 0.24, folds: 0.03, foldN: 2.6, cut: (u) => 0.16 * Math.abs(u - 0.4) * 2, hatch: 0.03 });
  for (const [k, du, r, end] of [[0, 0.02, 0.03, 0.9], [1, 0.03, 0.034, 1.02], [2, -0.02, 0.028, 0.8]] as const) { const src = hair.back.cols[k]!, sk = chainSkin(s.rig, [hair.back.names[k]!]); lock(s, o.hair, src.map((q, i): V3 => [q[0] + du * Math.sin(i * 1.7), lerp(src[0]![1], q[1], end), q[2] - 0.028 * Math.min(1, i / 2)]), r, sk, 8, 0.6); }
  });
  // vom schrägen Scheitel über den Kopf nach hinten gestrichen
  for (let i = 0; i < 9; i++) { const q = (i - 4) / 4, x = q * 0.34 * H, px = 0.1 * H + x * 0.5, up = 0.5 * Math.sqrt(1 - q * q * 0.72); lock(s, o.hair, [[px, cy + 0.5 * H, z + (0.3 - 0.12 * q * q) * H], [x * 1.04, cy + (up + 0.12) * H, z + (0.22 - 0.14 * q * q) * H], [x * 1.1, cy + (up + 0.13) * H, z - 0.04 * H], [x * 1.12, cy + (up - 0.06) * H, z - 0.36 * H], [x * 1.08, cy + (up - 0.55) * H, z - 0.47 * H], [x * 1.05, cy - 0.6 * H, z - 0.44 * H]], 0.029 + (i % 2) * 0.006, 'head', 7, 0.8); }
  // je eine breite Schläfensträhne rahmt das Gesicht und fällt hinter die Wange zurück
  s.both(() => lock(s, o.hair, [[0.12 * H, cy + 0.5 * H, z + 0.3 * H], [0.4 * H, cy + 0.34 * H, z + 0.04 * H], [0.46 * H, cy - 0.02 * H, z - 0.16 * H], [0.43 * H, cy - 0.55 * H, z - 0.24 * H]], 0.036, 'head', 7, 0.8));
  s.keep(() => {
  const front = hair.left.cols[0]!, fsk = chainSkin(s.rig, hair.left.names, false, 0.04); lock(s, o.hair, front, 0.027, fsk, 14, 0.5); lock(s, o.hair, front.map((q, i): V3 => [q[0] + 0.012 * Math.sin(i * 0.9 + 0.6), q[1] + 0.012 * i, q[2] + 0.009]), 0.017, fsk, 12, 0.65);
  // Spange: sitzt fest an einer Stelle der Strähne. Mit `fsk` selbst verteilte sich ihre eigene Länge auf die ganze Kette, und sie zog sich beim Schwingen zum Balken
  const clasp: Skin = typeof fsk === 'function' ? (x, y, z) => fsk(x, y, z, 0, 0.8) : fsk;
  if (t >= 1) s.gem(curve(front, 0.8), 0.03, 0.02, o.circlet, { skin: clasp, noOcc: true, seg: 6, waist: 0.5 });
  if (o.bare) return;
  // Stirnreif, ab Stufe 2 mit aufrechter Mondsichel, ab Stufe 4 mit Zinken
  s.plate((u, v) => { const a = lerp(-2.0, 2.0, u), pk = Math.exp(-((a / 0.3) ** 2)); return [Math.sin(a) * 0.43 * H, cy + (lerp(0.35 + 0.05 * pk, 0.26 - 0.06 * pk, v) - 0.03 * Math.cos(a)) * H, z + Math.cos(a) * 0.49 * H]; }, o.circlet, { skin: 'head', nu: 10, nv: 1, trim: 0.12, from: [0, cy, z], thick: 0.007, raise: 0.003, noOcc: true });
  s.gem([0, cy + 0.27 * H, z + 0.51 * H], 0.018 + t * 0.001, 0.03, o.stone, { skin: 'head', noOcc: true });
  if (t >= 2) { const R = 0.052 + t * 0.012, y0 = cy + 0.45 * H + R; s.tube(Array.from({ length: 9 }, (_, i): V3 => { const a = lerp(-2.25, 2.0, i / 8); return [Math.sin(a) * R, y0 - Math.cos(a) * R, z + 0.34 * H - 0.35 * R * (1 - Math.cos(a))]; }), (v) => 0.0145 * Math.sin(Math.min(1, Math.max(0.03, v)) * PI) ** 0.7 + 0.002, o.circlet, { skin: 'head', seg: 5, steps: 12, noOcc: true }); }
  if (t >= 4) s.both(() => { for (let i = 0; i < 3; i++) { const a = 0.5 + i * 0.4, l = (0.42 - i * 0.07 + (t - 4) * 0.1) * H, x = Math.sin(a) * 0.43 * H, zz = z + Math.cos(a) * 0.48 * H; s.horn([[x, cy + 0.3 * H, zz], [x * 1.25, cy + 0.32 * H + l * 0.5, zz], [x * 1.3, cy + 0.32 * H + l, zz - 0.02]], 0.016, o.circlet, { skin: 'head', seg: 4, steps: 3, flat: 0.6, noOcc: true }); } });
  });
}
