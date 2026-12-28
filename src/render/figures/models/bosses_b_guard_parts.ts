/** Einzelteile des Gefallenen Wächters: Schartenschwert, halb zerbrochener Helm über dem Totenschädel, Keilschultern mit Riesenhörnern. */
import type { V3 } from '../core/rig';
import type { Paint, Sculpt, Skin } from '../core/sculpt';
import { armFrame, bone, glow, leather, metal } from '../parts/body';
import { PI, hash, jag, lerp, relic, type Fn } from './bosses_b_parts';

const raw = { raw: true } as const;
export const STEEL = metal('#7388ae', '#4d5f88', { ...raw, noise: 0.2 }), DARK = metal('#48547c', '#343c60', { ...raw, noise: 0.2 }), KEEN = metal('#ccd8ea', '#98aac8', { ...raw, noise: 0.1 }), BRASS = metal('#c39a52', '#8a6a3a', { ...raw, noise: 0.2 });
export const EDGE: Paint = { c: '#d3dcea', raw: true, metal: 0.3, noise: 0.35 }, VOID: Paint = { c: '#171029', raw: true, noise: 0.1 }, FIRE = glow('#a35cff', 0.95, '#c79bff'), EMBER = glow('#8a48e6', 0.7);
export const HORN = bone('#f4e8c8', '#7c6660', { ...raw, noise: 0.25 }), SKULL = bone('#fff2d4', '#cdb890', { ...raw, noise: 0.15 });

/** Klinge mit getrennten Schneiden: Scharten sitzen je Seite, die Spitze ist schräg abgebrochen. Liefert die Länge. */
export function ruinBlade(s: Sculpt, sk: string): number {
  // y, halbe Breite Rückenseite, halbe Breite Schneide, Stärke
  const st: [number, number, number, number][] = [
    [0.2, 0.08, 0.08, 0.034], [0.28, 0.12, 0.13, 0.036], [0.5, 0.124, 0.138, 0.036], [0.55, 0.124, 0.07, 0.034], [0.63, 0.126, 0.142, 0.034], [0.9, 0.13, 0.146, 0.033], [0.96, 0.066, 0.147, 0.033], [1.02, 0.1, 0.148, 0.032],
    [1.2, 0.132, 0.15, 0.031], [1.36, 0.134, 0.15, 0.03], [1.41, 0.134, 0.062, 0.03], [1.52, 0.134, 0.13, 0.029], [1.76, 0.134, 0.144, 0.027], [1.92, 0.13, 0.12, 0.025], [1.99, 0.124, 0.04, 0.02], [2.16, 0.1, -0.05, 0.012]];
  for (const e of st) { e[1] *= 1.32; e[2] *= 1.32; e[3] *= 1.35; } // breites Blatt, damit es in Spielgröße Stahl bleibt und kein Strich wird
  type E = [number, number, number, number];
  const stripe = (pa: Paint, x0: (e: E) => number, z0: number, x1: (e: E) => number, z1: number, sh: number) => {
    for (const zs of [1, -1]) s.later(() => {
      const part = s.begin({ skin: sk, crease: 22, noOcc: true }); let pr: [number, number] | null = null;
      st.forEach((e, i) => {
        const v = i / (st.length - 1), a = s.vert([x0(e), e[0], zs * z0 * e[3]], pa, sk, 0, v, sh, [x0(e), e[0], 0.75]), b = s.vert([x1(e), e[0], zs * z1 * e[3]], pa, sk, 1, v, sh, [x1(e), e[0], 0.75]);
        if (pr) { if (zs > 0) s.quad(pr[0], pr[1], b, a); else s.quad(pr[1], pr[0], a, b); } pr = [a, b];
      }); s.end(part);
    });
  };
  const back = (e: E) => Math.min(-0.028, e[2] - 0.01), front = (e: E) => Math.min(0.028, e[2] * 0.8), core = (e: E) => (back(e) + front(e)) / 2; // Schneiden und Hohlkehle schließen: Sonst klafft das ausgedünnte Blatt
  stripe(KEEN, (e) => -e[1], 0, (e) => -e[1] * 0.72, 0.62, 1.15); stripe(STEEL, (e) => -e[1] * 0.72, 0.62, back, 1, 0.82); stripe(DARK, back, 1, core, 0.5, 0.5); stripe(DARK, core, 0.5, front, 1, 0.55);
  stripe(STEEL, front, 1, (e) => e[2] * 0.72, 0.62, 1); stripe(KEEN, (e) => e[2] * 0.72, 0.62, (e) => e[2], 0, 1.2);
  for (const sd of [1, -1] as const) { // ein Riss, der von den Scharten in die Hohlkehle läuft
    const face: Fn = (u, v) => [(u - 0.5) * 0.31, 0.25 + v * 1.75, sd * (Math.abs(u - 0.5) < 0.12 ? 0.029 : 0.047)], o = { skin: sk, side: sd, lift: 0.001 };
    s.crack(face, [[0.5, 0.02], [0.42, 0.16], [0.56, 0.3], [0.45, 0.42], [0.54, 0.56], [0.46, 0.68], [0.52, 0.82]], 0.034, FIRE, o); s.crack(face, [[0.45, 0.42], [0.2, 0.43], [0.05, 0.42]], 0.024, FIRE, o); s.crack(face, [[0.46, 0.68], [0.7, 0.66], [0.82, 0.665]], 0.024, FIRE, o);
  }
  // Gefäß: Parierstange wie ein Stahlkeil, eine Seite gestutzt
  s.tube([[0, -0.46, 0], [0, 0.17, 0]], (t) => 0.036 + 0.005 * Math.sin(t * 46), leather('#7a5648', '#52383a', raw), { skin: sk, seg: 7, steps: 12, noOcc: true });
  for (const [x, l] of [[-1, 0.34], [1, 0.19]] as const) s.loft([{ p: [0, 0.18, 0], r: [0.068, 0.075], n: 3 }, { p: [x * l * 0.55, 0.2, 0], r: [0.062, 0.054], n: 3 }, { p: [x * l * 1.15, x < 0 ? 0.33 : 0.23, 0], r: [x < 0 ? 0.006 : 0.03, x < 0 ? 0.006 : 0.02], n: 3 }], DARK, { skin: sk, seg: 6, caps: true, crease: 28, noOcc: true });
  s.gem([0, 0.19, 0], 0.075, 0.08, BRASS, { skin: sk, noOcc: true }); s.gem([0, -0.48, 0], 0.07, 0.085, BRASS, { skin: sk, noOcc: true, waist: 0.3 });
  return 2.16;
}

/** Keilhelm: rechte Hälfte steht noch, links ist er weggebrochen und der Totenschädel liegt frei. */
export function brokenHelm(s: Sculpt) {
  const h0 = s.rig.at('head'), H = s.rig.body.head * 1.5, cy = h0[1] + s.rig.body.head * 0.46, cz = h0[2] + 0.02, from: V3 = [0, cy, cz], sk = 'head';
  const rad = (y: number, a: number, k = 1): V3 => { const f = Math.max(0, Math.cos(a)), up = y > 0.1 ? Math.sqrt(Math.max(0, 1 - ((y - 0.1) / 0.62) ** 2)) : 1 - 0.12 * Math.max(0, -y) * (f + 0.3); return [Math.sin(a) * 0.43 * H * up * k, cy + y * H, cz + Math.cos(a) * (0.49 + 0.1 * f ** 6) * H * up * k]; };
  // Schädel: hohe Stirn, Augenhöhlen, Jochbein, Zahnreihe
  s.loft([[-0.2, 0.2, 0.33, 0.05], [-0.1, 0.3, 0.38, 0.02], [0.0, 0.33, 0.38, 0.01], [0.13, 0.385, 0.45, 0], [0.32, 0.37, 0.44, -0.01], [0.49, 0.26, 0.32, -0.02], [0.58, 0.1, 0.13, -0.02]].map(([y, x, z, d]) => ({ p: [0, cy + y! * H, cz + d! * H] as V3, r: [x! * H, z! * H] as [number, number], n: 2.2 })), SKULL, { skin: sk, seg: 12, caps: true, flat: true, crease: 48 });
  s.loft([[-0.56, 0.11, 0.1, 0.27], [-0.5, 0.17, 0.2, 0.2], [-0.42, 0.2, 0.26, 0.15], [-0.33, 0.18, 0.24, 0.15]].map(([y, x, z, d]) => ({ p: [0, cy + y! * H, cz + d! * H] as V3, r: [x! * H, z! * H] as [number, number], n: 2.8 })), SKULL, { skin: sk, seg: 10, caps: true, flat: true, crease: 40 }); // Kiefer hängt einen Spalt offen
  s.ball([0, cy - 0.27 * H, cz + 0.12 * H], [0.17 * H, 0.12 * H, 0.22 * H], VOID, { skin: sk, seg: 8, rows: 4, noOcc: true, line: false });
  s.horn([[0, cy - 0.15 * H, cz + 0.37 * H], [0, cy + 0.02 * H, cz + 0.4 * H]], 0.075 * H, VOID, { skin: sk, seg: 3, steps: 1, noOcc: true, line: false }); // Nasenloch
  s.both(() => {
    s.ball([0.175 * H, cy + 0.0 * H, cz + 0.33 * H], [0.135 * H, 0.105 * H, 0.09 * H], VOID, { skin: sk, seg: 8, rows: 4, noOcc: true, line: false }); s.tube([[0.09 * H, cy - 0.02 * H, cz + 0.41 * H], [0.17 * H, cy + 0.015 * H, cz + 0.42 * H], [0.25 * H, cy + 0.03 * H, cz + 0.36 * H]], (t) => H * 0.05 * (1 - t * 0.6), FIRE, { skin: sk, seg: 5, steps: 3, noOcc: true, line: false });
    s.tube([[0.02 * H, cy + 0.08 * H, cz + 0.45 * H], [0.18 * H, cy + 0.15 * H, cz + 0.43 * H], [0.36 * H, cy + 0.13 * H, cz + 0.2 * H]], (t) => 0.06 * H * (1 - t * 0.35), SKULL, { skin: sk, seg: 5, steps: 4 });
    s.tube([[0.1 * H, cy - 0.17 * H, cz + 0.36 * H], [0.26 * H, cy - 0.11 * H, cz + 0.33 * H], [0.36 * H, cy - 0.03 * H, cz + 0.08 * H]], (t) => 0.055 * H * (1 - t * 0.3), SKULL, { skin: sk, seg: 5, steps: 4 });
    for (let i = 0; i < 4; i++) for (const [y0, y1] of [[-0.17, -0.27], [-0.34, -0.27]] as const) s.horn([[(0.03 + i * 0.05) * H, cy + y0 * H, cz + (0.39 - i * i * 0.012) * H], [(0.03 + i * 0.05) * H, cy + y1 * H, cz + (0.385 - i * i * 0.012) * H]], 0.03 * H, SKULL, { skin: sk, seg: 4, steps: 1, noOcc: true, taper: 3 });
  });
  // rechte Kalotte ganz, links nur ein Rest am Hinterkopf
  const o = { skin: sk, from, edge: EDGE, trim: KEEN };
  relic(s, (u, v) => rad(lerp(0.13, 0.715, v ** 0.8), -u * PI + 0.16 * (1 - u), 1.03), STEEL, { ...o, nu: 7, nv: 4, trimW: 0.09, sides: ['v0'], thick: 0.02, cut: { u0: jag(9, 0.1, 5) } });
  relic(s, (u, v) => rad(lerp(0.13, 0.715, v ** 0.8), lerp(1.7, PI, u), 1.03), STEEL, { ...o, nu: 4, nv: 3, thick: 0.02, cut: { u0: jag(4, 0.45, 3), v1: jag(6, 0.3, 3) } });
  relic(s, (u, v) => { const a = lerp(1.75, 2 * PI - 1.3, u), q = rad(lerp(0.15, -0.6 - 0.07 * Math.cos(a), v), a, 1.02), k = 1 + 0.26 * v * v; return [q[0] * k, q[1], cz + (q[2] - cz) * k]; }, STEEL, { ...o, nu: 7, nv: 3, sides: ['v1'], cut: { u0: jag(5, 0.14, 4) } });
  // Visier als Keil: nur die rechte Wange, Bruchkante läuft durch die Nase
  const vis = relic(s, (u, v) => { const a = lerp(-1.45, 0.12, u), pt = Math.exp(-((a / 0.42) ** 2)), q = rad(lerp(0.0, -0.5 - 0.2 * pt, v), a), k = 1.06 + 0.26 * pt * (1 - Math.abs(v - 0.35)); return [q[0] * 1.06, q[1], cz + (q[2] - cz) * k]; }, STEEL, { ...o, nu: 6, nv: 4, sides: ['v0'], thick: 0.018, cut: { u1: jag(9, 0.16, 4) } });
  for (let i = 0; i < 3; i++) s.crack(vis, [[0.34 + i * 0.15, 0.32], [0.36 + i * 0.15, 0.7]], 0.009, { ...VOID, ao: false }, { skin: sk, from, lift: 0.022 });
  relic(s, (u, v) => { const a = lerp(-1.6, 0.2, u); return rad(lerp(0.26 + 0.07 * Math.exp(-((a / 0.3) ** 2)), 0.08, v), a, 1.09); }, KEEN, { skin: sk, from, nu: 6, nv: 1, edge: EDGE, thick: 0.014, cut: { u1: jag(7, 0.12, 2) } });
  // Mittelkiel nach hinten hochgezogen, vorn abgebrochen
  for (const sd of [1, -1] as const) s.plate((u, v) => { const a = lerp(-0.25, 2.0, u), r = 0.56 * H, h = v * 0.34 * H * Math.sin(PI * Math.min(1, u * 0.72 + 0.12)); return [-0.02 - 0.012 * sd, cy + 0.13 * H + Math.cos(a) * (r + h), cz - Math.sin(a) * (r * 0.9 + h * 1.4)]; }, DARK, { skin: sk, trimPaint: KEEN, nu: 6, nv: 1, trim: 0.16, side: sd, thick: 0.012 });
}

/** Schulter als Stahlkeil (links gezeichnet): spitz ausgezogene Kappe, Lagen am Oberarm, darauf ein Riesenhorn. */
export function wedgeShoulder(s: Sculpt, o: { k: number; horn: V3[]; hornR: number; tip?: number; layers: number; broken?: boolean; small?: [number, number][] }) {
  const k = o.k, top: Skin = () => ['shL', 0.72, 'armL', 0.28];
  armFrame(s, () => {
    for (let i = o.layers; i >= 1; i--) relic(s, (u, v) => { const a = lerp(-1.75, 1.75, u), q = (0.182 - i * 0.012) * k * (1 + 0.2 * v + 0.12 * Math.exp(-((a / 0.4) ** 2))); return [Math.cos(a) * q, -0.03 - i * 0.085 * k - v * 0.13 * k - Math.max(0, Math.cos(a)) * 0.05 * v, Math.sin(a) * q * 1.05]; }, i % 2 ? DARK : STEEL, { skin: 'armL', from: [0, -0.1 - i * 0.08, 0], nu: 7, nv: 2, edge: EDGE, trim: KEEN, trimW: 0.18, sides: ['v1'], thick: 0.016, cut: o.broken && i === 2 ? { u1: jag(31, 0.4, 2) } : {} });
    const cap: Fn = (u, v) => { const a = lerp(-2.05, 2.05, u), e = lerp(1.3, -0.5, v), c = Math.cos(e), keel = Math.exp(-((a / 0.42) ** 2)), out = 1 + v * v * (0.22 + 0.5 * keel); return [Math.cos(a) * c * 0.2 * k * out - 0.03, Math.sin(e) * 0.17 * k + 0.03 + 0.05 * k * keel * v, Math.sin(a) * c * 0.235 * k * (1 + 0.2 * v * v)]; };
    const g = relic(s, cap, STEEL, { skin: top, from: [0, -0.05, 0], nu: 10, nv: 4, edge: EDGE, trim: KEEN, trimW: 0.14, sides: ['v1'], thick: 0.03, inner: true, ridge: (u) => 0.05 * k * Math.exp(-(((u - 0.5) / 0.06) ** 2)), ...(o.broken ? { cut: { u1: jag(17, 0.24, 4), v1: (u: number) => 0.1 * hash(Math.round(u * 9) + 2) * (u > 0.55 ? 1.8 : 0.2) } } : {}) });
    if (o.broken) s.crack(g, [[0.98, 0.7], [0.82, 0.5], [0.72, 0.62], [0.6, 0.45], [0.55, 0.2]], 0.034, FIRE, { skin: top, from: [0, -0.05, 0], lift: 0.036 });
    // Hornschuh und Horn
    const a = o.horn[0]!, b = o.horn[1]!, d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], at = (t: number): V3 => [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t];
    s.loft([{ p: at(-0.12), r: o.hornR * 1.5 }, { p: at(0.12), r: o.hornR * 1.42 }, { p: at(0.2), r: o.hornR * 1.55 }, { p: at(0.32), r: o.hornR * 1.5 }, { p: at(0.34), r: o.hornR * 1.0 }], DARK, { skin: top, seg: 9, crease: 28 });
    s.horn(o.horn, o.hornR * 1.18, HORN, { skin: top, seg: 9, steps: 16, ribs: 0.045, taper: 1.35, crease: 70, ...(o.tip ? { tip: o.tip } : {}) });
    for (const [an, l] of o.small ?? []) s.horn([[Math.cos(an) * 0.17 * k, 0.03, Math.sin(an) * 0.2 * k], [Math.cos(an) * 0.3 * k, 0.07, Math.sin(an) * 0.32 * k], [Math.cos(an) * 0.34 * k, 0.07 + l, Math.sin(an) * 0.36 * k]], 0.06 * k, HORN, { skin: top, seg: 6, steps: 5, ribs: 0.05 });
  });
}
