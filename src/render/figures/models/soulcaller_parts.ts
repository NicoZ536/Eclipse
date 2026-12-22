/** Bausteine des Seelenrufers: Federn, Geweih, Schädelhaube, Seelenlaternen, Stoffbahnen, Rippenschmuck. */
import type { ChainDef, Rig, V3 } from '../core/rig';
import { curve, type Paint, type Sculpt, type Skin } from '../core/sculpt';
import { bone, foreFrame, glow, leather, mantle, metal } from '../parts/body';
import { chainSkin } from '../parts/gear';

export const PI = Math.PI;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const SOUL = '#4fe3cf';
/** Verfärbung für Höhlungen; bleibt im Stich schwarz */
export const HOLLOW: Paint = { c: '#0a0a10', rough: 1, noise: 0, ao: false };
export const WOOD = leather('#5c4a38', '#7a6750', { noise: 0.35 });

/** Fester Wert 0..1 je Nummer (statt Zufall) */
export const pick = (i: number, k = 0) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };

/** Einzelne Feder: Ansatz p, zeigt nach yaw (ab +Z Richtung +X), pitch > 0 neigt sie abwärts. Fahnen links und rechts verschieden schraffiert. */
export function feather(s: Sculpt, p: V3, yaw: number, pitch: number, len: number, w: number, paint: Paint, skin: Skin, o: { curl?: number; roll?: number; notch?: boolean; noOcc?: boolean } = {}) {
  s.at(p, [pitch, yaw, o.roll ?? 0], 1, () => {
    const st: [number, number][] = [[0, 0.32], [0.2, 0.8], [0.52, 1], [0.8, 0.74], [1, 0.05]], curl = o.curl ?? 0.12;
    const y = (v: number) => -curl * len * v * v, top = s.begin({ skin, crease: 50, noOcc: o.noOcc ?? true }), rows: number[][] = [], back: number[][] = [];
    for (const [v, q] of st) { const z = v * len, zs = z - w * 0.35 * q, wr = w * q * (o.notch && v === 0.8 ? 0.45 : 1); rows.push([s.vert([-w * q, y(v), zs], paint, skin, 0, v, 1.12, [-w * q, z, 0.85]), s.vert([0, y(v) + 0.16 * w * (1 - v * 0.6), z], paint, skin, 0.5, v, 0.8, [0, z, 0.85]), s.vert([wr, y(v), zs], paint, skin, 1, v, 0.9, [w * q, z, -0.85])]); }
    for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < 2; i++) s.quad(rows[j]![i]!, rows[j + 1]![i]!, rows[j + 1]![i + 1]!, rows[j]![i + 1]!); s.end(top);
    const low = s.begin({ skin, crease: 50, noOcc: true, line: false }); for (const [v, q] of st) back.push([-1, 1].map((x) => s.vert([x * w * q * 0.97, y(v) - 0.003, v * len - w * 0.35 * q], paint, skin, 0, v, 0.45, [x * w * q, v * len, 0.85])));
    for (let j = 0; j + 1 < back.length; j++) s.quad(back[j]![0]!, back[j]![1]!, back[j + 1]![1]!, back[j + 1]![0]!); s.end(low);
  });
}
/** Schulterhaut: innen Brust, außen Schlüsselbein */
export const shoulderSkin: Skin = (x) => { const k = Math.min(1, Math.max(0, (Math.abs(x) - 0.07) / 0.12)) * 0.7; return ['chest', 1 - k, x > 0 ? 'shL' : 'shR', k]; };
/** Gestaffelte Federkränze um die Schultern: unterer Kranz lang, oberer kurz. */
export function featherMantle(s: Sculpt, paints: Paint[], o: { rows: number; n?: number; len?: number; w?: number }) {
  const n0 = s.rig.at('neck'), sh = s.rig.body.shW;
  for (let r = o.rows - 1; r >= 0; r--) {
    const t = o.rows > 1 ? r / (o.rows - 1) : 0.6, n = (o.n ?? 12) + r * 2, rx = lerp(0.07, 0.115, t) * (sh / 0.188), rz = lerp(0.075, 0.115, t), y = n0[1] + lerp(0.085, 0.05, t);
    for (let i = 0; i < n; i++) { const a = ((i + (r % 2) * 0.5) / n) * 2 * PI, side = Math.abs(Math.sin(a)), f = Math.max(0, Math.cos(a)), b = Math.max(0, -Math.cos(a)), q = pick(i, r), L = (o.len ?? 0.2) * lerp(0.72, 1.1, t) * (0.9 + q * 0.2) * (1 - 0.2 * f);
      feather(s, [Math.sin(a) * rx, y - f * 0.05 - b * 0.02, Math.cos(a) * rz - 0.02], Math.atan2(Math.sin(a), Math.cos(a) * 0.9) + (q - 0.5) * 0.14, 0.3 + (1 - side) * 0.55 - t * 0.12 + (q - 0.5) * 0.12, L, (o.w ?? 0.05) * (0.92 + q * 0.2), paints[(i * 3 + r) % paints.length]!, shoulderSkin, { curl: 0.26, notch: q > 0.7 }); }
  }
}

/** Geweihstange (links) am Kopf: Hauptstange mit Sprossen; `size` steigert Länge, `tines` Anzahl, `cut` bricht sie ab. */
export function antler(s: Sculpt, c: V3, p: Paint, o: { size: number; tines: number; cut?: number; tip?: Paint; charm?: Paint }) {
  const k = o.size, at = (x: number, y: number, z: number): V3 => [c[0] + x * k, c[1] + y * k, c[2] + z * k], beam: V3[] = [[c[0] - 0.02, c[1] - 0.02, c[2]], at(0.075, 0.05, -0.03), at(0.2, 0.13, -0.075), at(0.285, 0.27, -0.07), at(0.27, 0.43, 0.0)], sk = 'head';
  const cut = o.cut ?? 1, main: V3[] = []; for (let i = 0; i <= 5; i++) main.push(curve(beam, (i / 5) * cut));
  s.horn(main, 0.026 * (0.7 + k * 0.3), p, { skin: sk, seg: 6, steps: 8, tip: cut < 1 ? 0.55 : 0, ribs: 0.05, taper: 1.5, noOcc: true });
  // Rosenstock
  s.loft([{ p: at(0.0, 0.0, 0), r: 0.02 }, { p: at(0.012, 0.008, -0.004), r: 0.036 }, { p: at(0.03, 0.02, -0.01), r: 0.024 }], p, { skin: sk, seg: 7, noOcc: true });
  const T: [number, V3][] = [[0.24, [0.0, 0.1, 0.13]], [0.5, [0.03, 0.17, 0.05]], [0.7, [0.13, 0.08, 0.05]], [0.86, [-0.07, 0.1, -0.06]], [0.4, [0.05, 0.02, -0.13]]];
  for (let i = 0; i < o.tines; i++) { const [t, d] = T[i]!; if (t > cut) continue; const b = curve(beam, t), e: V3 = [b[0] + d[0] * k, b[1] + d[1] * k, b[2] + d[2] * k]; s.horn([b, [b[0] + d[0] * k * 0.62, b[1] + d[1] * k * 0.36, b[2] + d[2] * k * 0.62], e], 0.018 * (0.75 + k * 0.25), p, { skin: sk, seg: 5, steps: 3, noOcc: true }); if (o.tip && i < 4) s.gem(e, 0.014, 0.034, o.tip, { skin: sk, noOcc: true, seg: 5 }); }
  if (o.tip && cut === 1) s.gem(beam[4]!, 0.016, 0.042, o.tip, { skin: sk, noOcc: true, seg: 5 });
  if (o.charm && cut === 1) { const b = curve(beam, 0.62), y = b[1] - 0.12 * k; s.tube([b, [b[0], y, b[2]]], 0.004, leather('#5a4a3c'), { skin: sk, seg: 4, steps: 1, noOcc: true }); s.gem([b[0], y - 0.01, b[2]], 0.014, 0.024, bone(), { skin: sk, noOcc: true, seg: 5 }); feather(s, [b[0], y - 0.02, b[2]], 0.4, 1.4, 0.1, 0.016, o.charm, sk); }
}

/** Tierschädel als Haube: Hirnschale, lange Schnauze, Augenhöhlen mit Seelenlicht, Zahnreihe. Ursprung = Schädelmitte. */
export function skullCap(s: Sculpt, c: V3, p: Paint, eyes: Paint, o: { k?: number; pitch?: number; skin?: string; /** kleiner Schmuckschädel ohne Feinheiten */ mini?: boolean; marks?: Paint } = {}) {
  const sk = o.skin ?? 'head', k = o.k ?? 1; s.at(c, [o.pitch ?? 0.38, 0, 0], k, () => {
    const eye = (z: number, d: number) => (a: number) => 1 - d * Math.exp(-(((Math.abs(Math.cos(a)) - 0.9) / 0.22) ** 2)) * (Math.sin(a) < 0.35 ? 1 : 0.2) + z * Math.max(0, -Math.sin(a)) ** 6;
    // Ringe laufen von hinten nach vorn; Winkel π/2 zeigt nach unten
    s.loft([{ p: [0, 0.0, -0.125], r: [0.05, 0.05] }, { p: [0, 0.01, -0.1], r: [0.095, 0.085] }, { p: [0, 0.012, -0.05], r: [0.12, 0.09], back: 0.1 }, { p: [0, 0.008, 0.01], r: [0.124, 0.08], back: 0.098, f: eye(0.02, 0) }, { p: [0, 0.002, 0.05], r: [0.116, 0.07], back: 0.088, f: eye(0.05, 0.08) }, { p: [0, -0.006, 0.09], r: [0.094, 0.058], back: 0.064, f: eye(0, 0.24) }, { p: [0, -0.012, 0.13], r: [0.07, 0.048], back: 0.05, f: eye(0.05, 0.1) }, { p: [0, -0.016, 0.18], r: [0.054, 0.04], back: 0.042, f: eye(0.1, 0) }, { p: [0, -0.02, 0.235], r: [0.05, 0.034], back: 0.034, n: 2.4 }, { p: [0, -0.024, 0.268], r: [0.034, 0.024], back: 0.02 }],
      p, { skin: sk, seg: o.mini ? 8 : 16, caps: true, crease: 60, hatch: 0.5, shade: (a, v) => 1 - 0.35 * Math.exp(-(((v - 0.55) / 0.09) ** 2)) * Math.max(0, -Math.sin(a)) - 0.3 * Math.max(0, Math.sin(a)) + 0.14 * Math.max(0, -Math.sin(a)) - 0.3 * Math.exp(-(((Math.abs(Math.cos(a)) - 0.86) / 0.16) ** 2)) * (v > 0.5 ? 1 : 0.45) });
    const m = o.marks; if (m) { s.tube([[0, 0.108, -0.07], [0, 0.112, -0.02], [0, 0.099, 0.05], [0, 0.064, 0.11]], (t) => 0.013 * Math.sin((0.15 + t * 0.85) * PI) + 0.002, m, { skin: sk, seg: 5, steps: 6, noOcc: true }); }
    for (const x of [1, -1]) {
      s.ball([x * 0.09, 0.012, 0.086], [0.03, 0.032, 0.036], HOLLOW, { skin: sk, seg: 7, rows: 4, noOcc: true });
      s.ball([x * 0.099, 0.014, 0.096], [0.02, 0.02, 0.024], eyes, { skin: sk, seg: 6, rows: 3, noOcc: true, line: false });
      if (o.mini) continue; // Brauenwulst und Jochbogen
      s.tube([[x * 0.06, 0.056, 0.118], [x * 0.094, 0.064, 0.082], [x * 0.128, 0.044, 0.044], [x * 0.128, 0.0, 0.02]], (t) => 0.014 + 0.006 * Math.sin(t * PI), p, { skin: sk, seg: 5, steps: 5 });
      s.tube([[x * 0.062, -0.026, 0.13], [x * 0.1, -0.034, 0.1], [x * 0.126, -0.028, 0.05], [x * 0.12, -0.01, -0.01]], (t) => 0.013 - t * 0.003, p, { skin: sk, seg: 5, steps: 4 });
      s.tube([[x * 0.012, 0.024, 0.2], [x * 0.02, 0.014, 0.238], [x * 0.012, -0.002, 0.27]], (v) => 0.004 + 0.011 * Math.sin(v * PI), HOLLOW, { skin: sk, noOcc: true, seg: 5, steps: 4, line: false }); s.tube([[x * 0.05, 0.102, 0.0], [x * 0.07, 0.09, 0.03], [x * 0.052, 0.082, 0.05], [x * 0.064, 0.07, 0.07]], (v) => 0.0045 * Math.sin(v * PI) + 0.001, HOLLOW, { skin: sk, noOcc: true, seg: 4, steps: 4, line: false });
      for (let i = 0; i < 4; i++) { const z = 0.25 - i * 0.032; s.horn([[x * (0.036 + i * 0.006), -0.044, z], [x * (0.036 + i * 0.006), -0.07 - (i === 0 ? 0.022 : 0), z + 0.004]], 0.0095, p, { skin: sk, seg: 4, steps: 1, noOcc: true }); }
    }
  });
}

/** Seelenlaterne, hängt am Ursprung nach unten (Höhe ≈ 0,2·k): Kappe, Stege, leuchtender Kern. */
export function lantern(s: Sculpt, p: V3, frame: Paint, core: Paint, skin: Skin, k = 1, o: { rot?: V3; cage?: 'bone' | 'metal' } = {}) {
  s.at(p, o.rot ?? [0, 0, 0], k, () => {
    s.tube([[0, 0.012, 0], [0.012, -0.004, 0], [0, -0.02, 0], [-0.012, -0.004, 0], [0, 0.012, 0]], 0.0045, frame, { skin, seg: 3, steps: 4, noOcc: true, caps: false });
    s.loft([{ p: [0, -0.02, 0], r: 0.008 }, { p: [0, -0.03, 0], r: 0.02 }, { p: [0, -0.058, 0], r: 0.056 }, { p: [0, -0.068, 0], r: 0.056 }, { p: [0, -0.07, 0], r: 0.03 }], frame, { skin, seg: 6, flat: true, crease: 20, caps: true, noOcc: true });
    s.loft([{ p: [0, -0.068, 0], r: 0.02 }, { p: [0, -0.09, 0], r: 0.041 }, { p: [0, -0.135, 0], r: 0.043 }, { p: [0, -0.16, 0], r: 0.024 }], core, { skin, seg: 7, flat: true, crease: 60, caps: true, noOcc: true });
    for (let i = 0; i < 4; i++) { const a = (i / 4) * 2 * PI + 0.4, x = Math.sin(a), z = Math.cos(a); s.tube([[x * 0.05, -0.064, z * 0.05], [x * 0.058, -0.11, z * 0.058], [x * 0.04, -0.166, z * 0.04]], 0.0062, o.cage === 'bone' ? bone() : frame, { skin, seg: 4, steps: 2, noOcc: true }); }
    s.loft([{ p: [0, -0.158, 0], r: 0.03 }, { p: [0, -0.164, 0], r: 0.049 }, { p: [0, -0.178, 0], r: 0.044 }, { p: [0, -0.205, 0], r: 0.008 }], frame, { skin, seg: 6, flat: true, crease: 20, caps: true, noOcc: true });
  });
}

/** Lange Stoffbahn auf eigener Kette mit Falten; `rune` setzt Zeichen in Leuchtfarbe oder Garn darauf. */
export function bannerChain(rig: Rig, name: string, parent: string, pts: V3[], radial: V3, o: Partial<Pick<ChainDef, 'stiff' | 'gravity' | 'drag' | 'pad' | 'collide'>> & { side?: string } = {}) { rig.chain(name, parent, pts, { stiff: 0.035, gravity: 7, drag: 2.6, pad: 0.05, radial, ...o }); }
export function banner(s: Sculpt, name: string, p: Paint, pts: V3[], o: { w0: number; w1: number; hem?: Paint; edge?: Paint; wear?: number; point?: number; folds?: number; nu?: number; nv?: number; rune?: Paint; side?: 1 | -1; phase?: number; from?: V3 }) {
  const n = pts.length - 1, sk = chainSkin(s.rig, [name]), f = o.folds ?? 1, ph = o.phase ?? 0, wave = (u: number, v: number) => f * (0.6 * Math.sin(u * PI * 3.4 + ph + v) + 0.4 * Math.sin(u * PI * 6.8 + ph * 2 - v * 1.6)) * (0.35 + v), sg = pts[0]![2] < 0 ? -1 : 1;
  const fn = (u: number, v: number): V3 => { const x = u * 2 - 1, vv = v * (1 - (o.point ?? 0) * Math.abs(x)), t = Math.min(n - 1e-6, vv * n), i = Math.floor(t), k = t - i, a = pts[i]!, b = pts[i + 1]!, w = lerp(o.w0, o.w1, vv); return [lerp(a[0], b[0], k) + x * w, lerp(a[1], b[1], k), lerp(a[2], b[2], k) + sg * (0.014 * wave(u, v) - 0.02 * x * x)]; };
  s.cloth(fn, p, { skin: sk, nu: o.nu ?? 7, nv: o.nv ?? 7, from: o.from ?? [0, (pts[0]![1] + pts[n]![1]) / 2, 0], ...(o.hem ? { hem: o.hem, hemW: 0.07 } : {}), ...(o.edge ? { edge: o.edge, edgeW: 0.12 } : {}), wear: o.wear ?? 0, thick: 0.012, crease: 75, shade: (u, v) => 1 + 0.3 * wave(u, v) - 0.1 * v });
  const yTop = pts[0]![1], yEnd = pts[n]![1], follow: Skin = (x, y, z) => (sk as (x: number, y: number, z: number, u: number, v: number) => (string | number)[])(x, y, z, 0.5, (yTop - y) / (yTop - yEnd)); // crack reicht u,v nicht an die Gewichtung weiter
  if (o.rune) for (const [cv, h] of [[0.42, 0.055], [0.6, 0.075], [0.78, 0.055]] as const) { const g = (l: [number, number][]) => s.crack(sg > 0 ? (u, v) => fn(1 - u, v) : fn, l, 0.011, o.rune!, { skin: follow, from: [0, (pts[0]![1] + pts[n]![1]) / 2, 0], lift: 0.016 }); g([[0.5, cv - h], [0.72, cv], [0.5, cv + h]]); g([[0.5, cv - h], [0.28, cv], [0.5, cv + h]]); }
  return fn;
}

/** Robe auf den Ketten aus skirtChains: tiefe Faltentäler, nach unten dunkler. */
export function robe(s: Sculpt, names: string[], p: Paint, o: { y1: number; r0: [number, number]; r1: [number, number]; hem?: Paint; wear?: number; folds?: number; n?: number; nu?: number; dark?: number }) {
  const y0 = s.rig.body.hipH + 0.03, n = o.n ?? 9, f = (u: number, v: number) => (o.folds ?? 1) * (0.62 * Math.sin(u * 2 * PI * n) + 0.38 * Math.sin(u * 2 * PI * (n - 4) + 1.3)) * Math.min(1, v * 1.4), dk = o.dark ?? 0.72;
  s.cloth((u, v) => { const a = u * 2 * PI, k = 1 + 0.085 * f(u, v) + 0.05 * Math.sin(v * PI); return [Math.sin(a) * lerp(o.r0[0], o.r1[0], v) * k, lerp(y0, o.y1, v), Math.cos(a) * lerp(o.r0[1], o.r1[1], v) * k]; }, p, { skin: chainSkin(s.rig, names, true), nu: o.nu ?? 28, nv: 6, from: [0, (y0 + o.y1) / 2, 0], ...(o.hem ? { hem: o.hem, hemW: 0.07 } : {}), wear: o.wear ?? 0, thick: 0.012, crease: 70, shade: (u, v) => lerp(1, dk, v) * (1 + 0.42 * f(u, v)) });
}

/** Glockenärmel (links) mit offenem Rand, hinten länger. */
export function bellSleeve(s: Sculpt, p: Paint, o: { hem?: Paint; r?: number; drop?: number; wear?: number; from?: number } = {}) {
  const L = s.rig.body.armL, r1 = o.r ?? 0.13, y0 = -L * (o.from ?? -0.1);
  foreFrame(s, () => s.cloth((u, v) => { const a = u * 2 * PI, back = 0.5 - 0.5 * Math.cos(a), r = lerp(0.058, r1, v ** 1.4) * (1 + 0.09 * v * Math.sin(a * 5 + 1)); return [Math.cos(a + PI) * -r * 0.8, y0 - v * (L * 0.86 + (o.drop ?? 0.1) * back), Math.sin(a + PI) * r - 0.0 - back * v * 0.02]; }, p, { skin: ['foreL', 'armL'], nu: 14, nv: 5, from: [0, -L * 0.5, 0], thick: 0.012, ...(o.hem ? { hem: o.hem, hemW: 0.14 } : {}), wear: o.wear ?? 0, crease: 70, shade: (u, v) => 1 + 0.32 * v * Math.sin(u * 2 * PI * 5 + 1) }));
}

/** Rippenschmuck vor der Brust: Brustbein und gebogene Rippenpaare, hinten Wirbelsäule. */
export function ribs(s: Sculpt, p: Paint, o: { n: number; spine?: number; bind?: Paint }) {
  const y1 = s.rig.at('armL')[1] - 0.09, k = s.rig.body.shW / 0.205, sk: Skin = ['chest', 'spine'];
  s.both(() => { for (let i = 0; i < o.n; i++) { const y = y1 - i * 0.05, w = (0.155 - i * 0.008) * k, z = 0.146 - i * 0.006; s.tube([[0.014, y, z + 0.004], [w * 0.5, y + 0.012, z - 0.004], [w * 0.98, y - 0.004, z * 0.55], [w * 1.12, y - 0.028, -0.01]], (t) => 0.0155 * (1 - t * 0.55), p, { skin: sk, seg: 5, steps: 5, flat: 1.25 }); } });
  s.tube([[0, y1 + 0.035, 0.142], [0, y1 - o.n * 0.025, 0.152], [0, y1 - o.n * 0.05 - 0.01, 0.142]], (t) => 0.019 - 0.007 * t, p, { skin: sk, seg: 6, steps: 5 });
  for (let i = 0; i < (o.spine ?? 0); i++) { const y = s.rig.at('neck')[1] - 0.05 - i * 0.055, z = -0.15 - 0.012 * Math.sin(i * 0.8); s.horn([[0, y, z + 0.03], [0, y + 0.004, z - 0.03], [0, y - 0.014, z - 0.075]], 0.026, p, { skin: ['chest', 'spine', 'hips'], seg: 5, steps: 3 }); s.both2(() => s.horn([[0.01, y, z], [0.05, y + 0.008, z - 0.012], [0.072, y - 0.006, z + 0.004]], 0.014, p, { skin: ['chest', 'spine', 'hips'], seg: 4, steps: 2 })); }
}
/** Fell- oder Haarmähne: herabfallende Strähnen auf Nackenbogen. */
export function pelt(s: Sculpt, p: Paint, c: V3, o: { n?: number; len?: number; r?: number; spread?: number; z?: number } = {}) {
  const n = o.n ?? 11, r = o.r ?? 0.1, L = o.len ?? 0.24; s.cloth(mantle(c[1] + 0.03, c[1] - L * 0.8, (v) => [r * lerp(0.98, 1.35, v), r * lerp(1.02, 1.5, v)], 1.35, 2 * PI - 1.35, [c[0], c[2]]), p, { skin: ['head', 'neck', 'chest'], nu: 10, nv: 3, from: c, wear: 0.3, thick: 0.01, shade: (u) => 0.78 + 0.3 * Math.sin(u * 40) });
  for (let i = 0; i < n; i++) { const a = lerp(1.5, 2 * PI - 1.5, i / (n - 1)), q = pick(i, 4), x = Math.sin(a), z = Math.cos(a), l = L * (0.8 + q * 0.4), rr = r * 1.08; s.horn([[c[0] + x * rr, c[1] + 0.035, c[2] + z * rr], [c[0] + x * rr * 1.25, c[1] - l * 0.35, c[2] + z * rr * 1.3], [c[0] + x * rr * 1.5, c[1] - l, c[2] + z * rr * 1.55]], 0.03, p, { skin: ['head', 'neck', 'chest'], seg: 5, steps: 4, flat: 0.5, taper: 1.7 }); }
}
export const trimMetal = (t: number) => metal(['#5c5348', '#7a6547', '#8f98ab', '#a9874a', '#d9a94e', '#c96a7c'][t]!, undefined, { rough: 0.35 });
export { glow };
