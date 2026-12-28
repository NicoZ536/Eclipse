/** Kleidung und Rüstung: Umhang, Rock/Robe auf Schwungketten, Kapuze, Schulterplatten, Harnisch, Schienen, Gürtel. */
import type { ChainDef, Rig, V3 } from '../core/rig';
import { SEAM, noise3, type Paint, type PartOpt, type Sculpt, type Skin } from '../core/sculpt';
import { armFrame, foreFrame, mantle, shell } from './body';

const PI = Math.PI, lerp = (a: number, b: number, t: number) => a + (b - a) * t;
type ChainOpt = Partial<Pick<ChainDef, 'stiff' | 'gravity' | 'drag' | 'pad' | 'collide' | 'lift' | 'lid'>>;

/** Gewichtung eines Tuchs auf nebeneinanderliegende Ketten; oberer Rand hängt am Elternknochen. */
export const chainSkin = (rig: Rig, names: string[], closed = false, hold = 0.05): Skin => (_x, _y, _z, u, v) => {
  const n = names.length, f = closed ? (u * n) % n : u * (n - 1), i = Math.min(closed ? n - 1 : n - 1, Math.floor(f)), k = f - i, j = closed ? (i + 1) % n : Math.min(n - 1, i + 1), out: (string | number)[] = [];
  const top = Math.max(0, 1 - v / hold); if (top > 0) out.push(rig.names[rig.chains.find((c) => c.name === names[0])!.parent]!, top);
  for (const [c, w] of [[i, 1 - k], [j, k]] as const) { if (w <= 0) continue; const d = rig.chains.find((x) => x.name === names[c])!, r = v * d.count - 0.5, a = Math.max(0, Math.min(d.count - 1, Math.floor(r))), b = Math.min(d.count - 1, a + 1), t = Math.max(0, Math.min(1, r - a)); out.push(names[c]! + a, w * (1 - top) * (1 - t)); if (b !== a) out.push(names[c]! + b, w * (1 - top) * t); }
  return out;
};

export interface CapeShape { /** halbe Breite oben/unten */ w0?: number; w1?: number; y0?: number; y1?: number; z0?: number; z1?: number; cols?: number; segs?: number; name?: string; parent?: string }
/** Legt die Ketten eines Umhangs an. Vor dem Zeichnen aufrufen. */
export function capeChains(rig: Rig, o: CapeShape & ChainOpt = {}): string[] {
  const b = rig.body, n = o.cols ?? 3, segs = o.segs ?? 4, nm = o.name ?? 'cape', top = o.y0 ?? rig.at('armL')[1] + 0.02, bot = o.y1 ?? 0.16, w0 = o.w0 ?? b.shW * 0.95, w1 = o.w1 ?? b.shW * 1.45, z0 = o.z0 ?? -0.15, z1 = o.z1 ?? -0.3, out: string[] = [];
  for (let i = 0; i < n; i++) { const u = n === 1 ? 0 : (i / (n - 1)) * 2 - 1, pts: V3[] = []; for (let k = 0; k <= segs; k++) { const v = k / segs; pts.push([lerp(w0, w1, v) * u * 0.92, lerp(top, bot, v), lerp(z0, z1, v ** 0.8) + Math.abs(u) * 0.05 * (1 - v)]); } const name = nm + String.fromCharCode(97 + i); rig.chain(name, o.parent ?? 'chest', pts, { stiff: 0.035, gravity: 7, drag: 2.2, pad: 0.05, radial: [0, 0, -1], ...o, ...(i ? { side: out[i - 1]! } : {}) }); out.push(name); }
  return out;
}
export function cape(s: Sculpt, names: string[], p: Paint, o: CapeShape & { hem?: Paint; edge?: Paint; wear?: number; folds?: number; nu?: number; nv?: number; wrap?: number } = {}) {
  const b = s.rig.body, top = o.y0 ?? s.rig.at('armL')[1] + 0.02, bot = o.y1 ?? 0.16, w0 = o.w0 ?? b.shW * 0.95, w1 = o.w1 ?? b.shW * 1.45, z0 = o.z0 ?? -0.15, z1 = o.z1 ?? -0.3, fo = o.folds ?? 1, wrap = o.wrap ?? 0.09;
  const fold = (u: number, v: number) => fo * (Math.sin(u * PI * 5 + 0.6 + v * 0.8) * 0.5 + 0.5 * Math.sin(u * PI * 9 + 2 - v * 1.4)) * 0.03 * (0.25 + v);
  const fn = (u: number, v: number): V3 => { const x = u * 2 - 1, w = lerp(w0, w1, v) * (1 + 0.03 * Math.sin(v * 7)); return [x * w, lerp(top, bot, v) + (1 - v) * 0.02 * (1 - x * x), lerp(z0, z1, v ** 0.8) + Math.abs(x) ** 2.4 * wrap * (1 - v * 0.5) + fold(u, v)]; }, sk = chainSkin(s.rig, names);
  s.cloth(fn, p, { skin: sk, nu: o.nu ?? 14, nv: o.nv ?? 12, side: 1, ...(o.hem ? { hem: o.hem } : {}), ...(o.edge ? { edge: o.edge } : {}), wear: o.wear ?? 0, thick: 0.014, crease: 75, shade: (u, v) => 1 + fold(u, v) * -11 - v * 0.12 });
  return { fn, skin: sk };
}

/** Aufgesticktes Sonnenzeichen auf einer Stofffläche: Ring mit Strahlen um (u, v), Halbmesser je Richtung; `have` Strahlen von `n` (Bruchstück) */
export function sunMark(s: Sculpt, f: { fn: (u: number, v: number) => V3; skin: Skin }, c: [number, number], r: [number, number], p: Paint, o: { n?: number; have?: number; side?: 1 | -1; from?: V3; lift?: number; w?: number; /** Strahlenlänge als Vielfaches des Rings; r · ray muss im Tuch bleiben */ ray?: number; /** gefüllter Stern statt Ring mit Strahlen: bleibt auch im groben Netz ein Zeichen */ star?: boolean } = {}) {
  const n = o.n ?? 12, long = o.ray ?? 1.95, w = o.w ?? 0.011, opt = { skin: f.skin, lift: o.lift ?? 0.012, ...(o.side ? { side: o.side } : {}), ...(o.from ? { from: o.from } : {}) }, at = (a: number, k: number): [number, number] => [c[0] + Math.sin(a) * r[0] * k, c[1] - Math.cos(a) * r[1] * k];
  if (o.star) { // Zacke, Kerbe, Zacke …: jede zweite lang; fehlende Zacken (niedrige Stufe) bleiben auf Kerbenlänge
    const tip = (i: number) => { const j = i / 2, len = i % 2 ? 0.58 : j >= (o.have ?? n) ? 0.6 : j % 2 ? 1 : long; return at((i / (2 * n)) * 2 * PI, len); };
    s.patch(f.fn, c, Array.from({ length: 2 * n }, (_, i) => tip(i)), p, opt); return;
  }
  s.crack(f.fn, Array.from({ length: 17 }, (_, i) => at((i / 16) * 2 * PI, 1)), w * 0.9, p, { ...opt, even: true });
  for (let i = 0; i < (o.have ?? n); i++) { const a = (i / n) * 2 * PI, l = i % 2 ? 1 + (long - 1) * 0.53 : long; s.crack(f.fn, [at(a, 1.05), at(a, (1.05 + l) * 0.47), at(a, l)], w * (i % 2 ? 0.9 : 1.35), p, opt); }
}

/** Gestickter Sternzug: vierstrahlige Sterne an den Punkten, dazwischen feine Fäden (Fäden nur in der Nahstufe) */
export function starMark(s: Sculpt, f: { fn: (u: number, v: number) => V3; skin: Skin }, pts: [number, number][], size: [number, number], p: Paint, o: { side?: 1 | -1; from?: V3; w?: number; lift?: number } = {}) {
  const w = o.w ?? 0.008, opt = { skin: f.skin, lift: o.lift ?? 0.01, ...(o.side ? { side: o.side } : {}), ...(o.from ? { from: o.from } : {}) };
  pts.forEach(([u, v], i) => { const k = i % 3 === 1 ? 1.35 : 0.85; s.crack(f.fn, [[u, v - size[1] * k], [u, v], [u, v + size[1] * k]], w, p, opt); s.crack(f.fn, [[u - size[0] * k * 0.7, v], [u, v], [u + size[0] * k * 0.7, v]], w, p, opt); if (i) s.seam(f.fn, [pts[i - 1]!, [u, v]], w * 0.28, { ...opt, paint: p, lift: opt.lift - 0.002 }); });
}

export interface SkirtShape { y0?: number; y1?: number; r0?: [number, number]; r1?: [number, number]; n?: number; segs?: number; name?: string; parent?: string; /** Azimutbereich ab vorn; Standard rundum */ az?: [number, number] }
const skirtDefaults = (rig: Rig, o: SkirtShape) => ({ y0: o.y0 ?? rig.body.hipH + 0.03, y1: o.y1 ?? 0.08, r0: o.r0 ?? [0.155, 0.125], r1: o.r1 ?? [0.33, 0.33], n: o.n ?? 8, segs: o.segs ?? 3, nm: o.name ?? 'robe', closed: !o.az, az: o.az ?? [0, 2 * PI] });
export function skirtChains(rig: Rig, o: SkirtShape & ChainOpt = {}): string[] {
  const d = skirtDefaults(rig, o), out: string[] = [];
  for (let i = 0; i < d.n; i++) { const a = d.closed ? (i / d.n) * 2 * PI : lerp(d.az[0]!, d.az[1]!, d.n === 1 ? 0.5 : i / (d.n - 1)), pts: V3[] = []; for (let k = 0; k <= d.segs; k++) { const v = k / d.segs; pts.push([Math.sin(a) * lerp(d.r0[0]!, d.r1[0]!, v), lerp(d.y0, d.y1, v), Math.cos(a) * lerp(d.r0[1]!, d.r1[1]!, v)]); } const name = d.nm + String.fromCharCode(97 + i); rig.chain(name, o.parent ?? 'hips', pts, { stiff: 0.09, gravity: 6, drag: 4, pad: 0.03, radial: [Math.sin(a), 0, Math.cos(a)], ...o, ...(i ? { side: out[i - 1]! } : {}) }); out.push(name); }
  return out;
}
/** Rock, Waffenrock oder Robe auf den Ketten aus skirtChains (gleiche Formangaben übergeben). */
export function skirt(s: Sculpt, names: string[], p: Paint, o: SkirtShape & { hem?: Paint; edge?: Paint; wear?: number; folds?: number; foldN?: number; nu?: number; nv?: number; bulge?: number; hemRows?: number } = {}) {
  const d = skirtDefaults(s.rig, o), fo = o.folds ?? 1, fn = o.foldN ?? 9, fold = (u: number, v: number) => fo * 0.07 * v * (Math.sin(u * 2 * PI * fn) * 0.6 + Math.sin(u * 2 * PI * (fn * 0.6 | 0) + 1.3) * 0.4), bu = o.bulge ?? 0.12;
  const f = (u: number, v: number): V3 => { const a = d.closed ? u * 2 * PI : lerp(d.az[0]!, d.az[1]!, u), k = 1 + fold(u, v) + bu * Math.sin(v * PI) * 0.5; return [Math.sin(a) * lerp(d.r0[0]!, d.r1[0]!, v) * k, lerp(d.y0, d.y1, v), Math.cos(a) * lerp(d.r0[1]!, d.r1[1]!, v) * k]; }, sk = chainSkin(s.rig, names, d.closed);
  s.cloth(f, p, { skin: sk, nu: o.nu ?? (d.closed ? 26 : 8), nv: o.nv ?? 8, from: [0, (d.y0 + d.y1) / 2, 0], ...(o.hem ? { hem: o.hem, hemRows: o.hemRows ?? 1 } : {}), ...(o.edge && !d.closed ? { edge: o.edge } : {}), wear: o.wear ?? 0, thick: 0.012, crease: 70, shade: (u, v) => 1 + fold(u, v) * 3.4 });
  return { fn: f, skin: sk };
}
/** Einzelne Tuchbahn (Schurz, Schärpe, Banner) mit eigener Kette. */
export function sash(s: Sculpt, name: string, p: Paint, o: { w0?: number; w1?: number; pts: V3[]; hem?: Paint; edge?: Paint; wear?: number; side?: V3; point?: number; nu?: number; nv?: number; emblem?: (fn: (u: number, v: number) => V3, skin: Skin) => void }) {
  const P = o.pts, side = o.side ?? [1, 0, 0], w0 = o.w0 ?? 0.09, w1 = o.w1 ?? 0.11, n = P.length - 1, sk = chainSkin(s.rig, [name]);
  const fn = (u: number, v: number): V3 => { const x = u * 2 - 1, vv = o.point ? v * (1 - o.point * Math.abs(x)) : v, f = Math.min(n - 1e-6, vv * n), i = Math.floor(f), k = f - i, a = P[i]!, b = P[i + 1]!, w = lerp(w0, w1, vv) * x; return [lerp(a[0], b[0], k) + side[0] * w, lerp(a[1], b[1], k) + side[1] * w, lerp(a[2], b[2], k) + side[2] * w + 0.012 * Math.cos(x * 4)]; };
  s.cloth(fn, p, { skin: sk, nu: o.nu ?? 4, nv: o.nv ?? 7, from: [0, (P[0]![1] + P[n]![1]) / 2, 0], ...(o.hem ? { hem: o.hem } : {}), ...(o.edge ? { edge: o.edge } : {}), wear: o.wear ?? 0, thick: 0.01 }); o.emblem?.(fn, sk); return fn;
}

export interface HoodOpt { lining?: Paint; edge?: Paint; r?: number; /** Spitze nach hinten */ peak?: number; /** Tiefe der Öffnung nach vorn */ brim?: number; /** Höhe der Öffnung unten */ low?: number; collar?: boolean; face?: Paint | null; skin?: Skin }
/** Kapuze: weiter Mantel um den Kopf, Öffnung nach vorn, dunkles Innenfutter; `face` legt ein Schattengesicht hinein. */
export function hood(s: Sculpt, p: Paint, o: HoodOpt = {}) {
  const H = s.rig.body.head, c = s.rig.at('head'), r = o.r ?? 1, cy = c[1] + H * 0.42, br = o.brim ?? 0.14, pk = o.peak ?? 0.2, sk = o.skin ?? 'head';
  // u: Bogen von links unten über den Scheitel nach rechts unten, v: vorn → hinten
  const fn = (grow: number) => (u: number, v: number): V3 => {
    const a = (u - 0.5) * 2 * 2.3, top = Math.max(0, Math.cos(a)), low = 1 - top, k = Math.max(0.03, Math.sqrt(Math.max(0, 1 - v ** 2.7))) * (0.92 + 0.12 * Math.sin(Math.min(1, v * 2) * PI * 0.5)) * grow, beak = Math.exp(-((a / 0.55) ** 2)) * (1 - v) ** 3;
    const x = Math.sin(a) * 0.52 * H * r * k, y = Math.cos(a) * 0.66 * H * r * k + top * pk * H * Math.sin(Math.min(1, v * 1.15) * PI) * 0.55 - low * v * 0.12 * H - v * v * 0.12 * H, z = c[2] + ((0.5 + br) * (1 - v) - (0.6 + pk * 0.5) * v) * H * r - low * (1 - v) * 0.16 * H + beak * 0.13 * H;
    return [x, cy + y - beak * 0.05 * H, z]; };
  s.cloth(fn(1), p, { skin: sk, nu: 16, nv: 9, from: [0, cy, c[2] - H * 0.1], thick: 0.02, crease: 65, shade: (u, v) => 1 + 0.1 * Math.sin(u * 24 + v * 3) * v });
  if (o.edge) { const f = fn(1.0), pts: V3[] = []; for (let i = 0; i <= 14; i++) pts.push(f(i / 14, 0)); s.tube(pts, 0.012, o.edge, { skin: sk, seg: 5, steps: 14 }); }
  if (o.face !== null) { const f = fn(0.84), part = s.begin({ skin: sk, noOcc: true }), pa = o.face ?? { c: '#07070c', rough: 1, ao: false, noise: 0 }, mid = s.vert([0, cy - H * 0.05, c[2] + H * 0.12], pa, sk); let prev = -1; const n = 12; for (let i = 0; i <= n; i++) { const q = f(i / n, 0.16), v = s.vert(q, pa, sk); if (prev >= 0) s.tri(mid, v, prev); prev = v; } const a = s.vert(f(0, 0.16), pa, sk), b = s.vert(f(1, 0.16), pa, sk); s.tri(mid, a, b); s.end(part); }
  // Nackentuch verbindet Kapuze und Schultern
  s.cloth(mantle(cy - 0.02 * H, s.rig.at('neck')[1] - 0.03, (v, a) => [lerp(0.47 * H * r, s.rig.body.shW * 0.8, v ** 1.6), lerp(0.52 * H * r * (Math.cos(a) < 0 ? 1.05 : 0.8), 0.135, v)], 0.75, 2 * PI - 0.75, [0, c[2] - 0.05 * H]), p, { skin: ['head', 'neck', 'chest'], nu: 14, nv: 5, from: [0, cy, c[2]], thick: 0.012, shade: (u, v) => 0.92 + 0.12 * Math.sin(u * 30 + v * 3) });
  if (o.collar !== false) cowl(s, p);
}
/** Kragen / Kapuzenansatz auf den Schultern */
export function cowl(s: Sculpt, p: Paint, o: { w?: number; y0?: number; drop?: number; edge?: Paint; h?: number } = {}) {
  const n = s.rig.at('neck'), sh = s.rig.body.shW, w = o.w ?? 1, y0 = o.y0 ?? n[1] + (o.h ?? 0.085), drop = o.drop ?? 0.16;
  s.cloth(mantle(y0, y0 - drop, (v, a) => { const f = 0.5 + 0.5 * Math.cos(a); return [lerp(0.088, sh * 0.98 * w, v ** 0.75), lerp(0.092, 0.135 * w + f * 0.012, v ** 0.7)]; }, 0, 2 * PI, [0, -0.012]), p, { skin: ['chest', 'neck'], nu: 20, nv: 4, from: [0, y0 - drop, 0], thick: 0.012, ...(o.edge ? { hem: o.edge } : {}), shade: (u, v) => 1 + 0.12 * Math.sin(u * PI * 14 + v * 2) });
}

export interface PlateOpt { trim?: Paint; layers?: number; size?: number; flare?: number; spike?: number; glow?: Paint; /** eigene Farbe der Kappe, z. B. Spielerfarbe (von oben gut sichtbar) */ cap?: Paint }
/** Geschichtete Schulterplatte (links): gewölbte Kappe mit Kragenleiste zum Hals, darunter Lamellen den Oberarm hinab. */
export function pauldron(s: Sculpt, p: Paint, o: PlateOpt = {}) {
  const k = o.size ?? 1, tr = o.trim ?? p, fl = o.flare ?? 0.2, n = o.layers ?? 3; const sk: Skin = (_x, _y, _z, _u, _v) => ['armL', 0.3, 'shL', 0.7]; // Kappe bleibt auf der Schulter, wenn der Arm steigt
  armFrame(s, () => {
    for (let i = n - 1; i >= 1; i--) { const y = -0.05 * k - i * 0.05 * k, r = (0.108 - i * 0.006) * k; s.plate((u, v) => { const a = lerp(-1.75, 1.75, u), q = r * (1 + 0.15 * v + 0.05 * Math.cos(a)); return [Math.cos(a) * q * 1.02, y + 0.02 * k - v * 0.075 * k - Math.cos(a) * 0.012 - 0.012 * k * Math.exp(-((a / 0.35) ** 2)) * v, Math.sin(a) * q * 1.08]; }, p, { skin: () => ['armL', 0.4 + i * 0.14, 'shL', 0.6 - i * 0.14], inner: true, trimPaint: tr, nu: 7, nv: 1, trim: 0.13, from: [0, y, 0], thick: 0.012, studs: 4 }); }
    const cap = (u: number, v: number): V3 => { const a = lerp(-2.0, 2.0, u), e = lerp(1.32, -0.34 - 0.18 * Math.cos(a), v), c = Math.cos(e), out = 1 + fl * v * v * (0.4 + 0.6 * Math.cos(a)); return [Math.cos(a) * c * 0.128 * k * out - 0.012 * k, Math.sin(e) * 0.112 * k + 0.004 * k + (1 - v) * 0.01, Math.sin(a) * c * 0.138 * k * out]; };
    s.plate(cap, o.cap ?? p, { skin: sk, trimPaint: tr, nu: 9, nv: 4, trim: 0.1, from: [0, -0.04, 0], thick: 0.02 * k, ridge: (u) => 0.016 * k * Math.exp(-(((u - 0.5) / 0.09) ** 2)), studs: 7, inner: true });
    if (o.spike) for (const [a, l] of [[0.1, 1.15], [-0.62, 0.8], [0.75, 0.62]] as const) { const q = 0.125 * k, ca = Math.cos(a), sa = Math.sin(a), h = o.spike * l; s.horn([[ca * q * 0.95, 0.03 * k, sa * q * 0.95], [ca * q * (1.25 + 0.5 * h), 0.07 * k + 0.05 * h, sa * q * (1.2 + 0.35 * h)], [ca * q * (1.35 + 1.1 * h), 0.1 * k + 0.2 * h, sa * q * (1.3 + 0.7 * h)]], 0.026 * k, tr, { skin: sk, seg: 5 }); } // an der Außenkante, nach außen oben
    if (o.glow) s.gem([0.118 * k, 0.03 * k, 0], 0.022 * k, 0.034 * k, o.glow, { skin: sk, rot: [0, 0, -0.5] });
  });
}
/** Brustharnisch: gewölbte Brust mit Mittelgrat, zur Taille eingezogen, Armausschnitte, Rückenplatte, darunter Bauchreifen. */
export function cuirass(s: Sculpt, p: Paint, o: { trim?: Paint; k?: number; depth?: number; belly?: boolean; neckTrim?: boolean; low?: number; back?: boolean; /** auch von innen geschlossen, wo kein Leib darin steckt (Geister) */ hollow?: boolean; ridge?: number; /** eigene Farbe der Bauchreifen */ lame?: Paint; /** eingelassenes Feld in der Brustmitte, z. B. Spielerfarbe */ panel?: Paint } = {}) {
  const b = s.rig.body, h = b.hipH, sh = s.rig.at('armL')[1], Y = (t: number) => h + (sh - h) * t, k = (o.k ?? 1) * (b.shW / 0.205), d = o.depth ?? 1, tr = o.trim ?? p, sk: Skin = ['chest', 'spine'];
  const form = (sgn: number) => (u: number, v: number): V3 => { const a = lerp(-1.42, 1.42, u), q = a / 1.42, arm = 0.1 * Math.abs(q) ** 5 * Math.max(0, 1 - v * 2.2), y = Y(lerp(0.98 - 0.13 * Math.exp(-((a / 0.5) ** 2)) - arm, (o.low ?? 0.36) - 0.06 * Math.exp(-((a / 0.45) ** 2)), v)), t = (y - h) / (sh - h), rx = lerp(0.133, 0.2, Math.min(1, Math.max(0, (t - 0.25) / 0.42)) ** 0.85) * k * (t > 0.8 ? 1 - (t - 0.8) * 0.75 : 1), chest = Math.exp(-(((t - 0.7) / 0.24) ** 2)), pec = sgn > 0 ? 0.012 * chest * Math.exp(-(((Math.abs(a) - 0.62) / 0.36) ** 2)) : 0.01 * Math.exp(-(((Math.abs(a) - 0.75) / 0.4) ** 2)) * chest, rz = (0.106 + 0.044 * chest + pec) * d * (t > 0.85 ? 1 - (t - 0.85) * 1.6 : 1); return [Math.sin(a) * rx, y, sgn * Math.cos(a) ** 0.8 * rz * 1.05]; };
  const front = form(1), at: V3 = [0, Y(0.6), 0];
  s.plate(front, p, { skin: sk, trimPaint: tr, nu: 10, nv: 5, trim: 0.075, from: at, thick: 0.014, inner: !!o.hollow, ridge: (u, v) => (o.ridge ?? 1) * 0.02 * Math.exp(-(((u - 0.5) / 0.07) ** 2)) * (0.4 + v), studs: 6 });
  for (const m of [1, -1]) { s.seam(front, [[0.5 + m * 0.4, 0.42], [0.5 + m * 0.3, 0.6], [0.5 + m * 0.16, 0.7], [0.5 + m * 0.05, 0.86]], 0.003, { skin: sk, from: at, lift: 0.0165 }); s.seam(front, [[0.5 + m * 0.43, 0.6], [0.5 + m * 0.33, 0.76], [0.5 + m * 0.22, 0.88]], 0.002, { skin: sk, from: at, lift: 0.016 }); }
  if (o.panel) s.plate((u, v) => front(0.5 + (u - 0.5) * lerp(0.5, 0.2, v ** 1.5), lerp(0.1, 0.93, v - 0.1 * v * Math.abs(u * 2 - 1))), o.panel, { skin: sk, trimPaint: tr, nu: 4, nv: 4, trim: 0.09, from: at, thick: 0.021, raise: 0.006, noOcc: true, ridge: (u) => (o.ridge ?? 1) * 0.02 * Math.exp(-(((u - 0.5) / 0.16) ** 2)) });
  if (o.back !== false) s.plate(form(-1), p, { skin: sk, trimPaint: tr, nu: 7, nv: 4, trim: 0.075, from: at, thick: 0.012, inner: !!o.hollow });
  if (o.belly !== false) for (let i = 0; i < 3; i++) s.plate((u, v) => { const a = lerp(-1.5, 1.5, u), t = 0.4 - i * 0.13 - v * 0.17, r = 1 + v * 0.05 + (2 - i) * 0.01; return [Math.sin(a) * 0.138 * k * r * (1 + i * 0.06), Y(t) - 0.02 * Math.cos(a), Math.cos(a) * 0.112 * d * r * (1 + i * 0.03)]; }, o.lame ?? p, { skin: ['spine', 'hips'], trimPaint: tr, nu: 7, nv: 1, trim: 0.12, from: [0, Y(0.3), 0], thick: 0.01, studs: 2, inner: !!o.hollow });
}
/** Hüftschürze aus Platten (Tassetten). */
export function tassets(s: Sculpt, p: Paint, o: { trim?: Paint; len?: number; n?: number; k?: number } = {}) {
  const h = s.rig.body.hipH, k = o.k ?? s.rig.body.hipW / 0.105, L = o.len ?? 0.24;
  s.both(() => { for (const [a0, a1, f] of [[0.42, 1.22, 1], [1.28, 2.1, 1.04], [2.16, 2.85, 0.9]] as const) for (let i = 1; i >= 0; i--) { const y0 = h + 0.02 - i * L * 0.42; s.plate((u, v) => { const a = lerp(a0, a1, u), q = 1 + (v + i * 0.8) * 0.17, e = 1 - (2 * u - 1) ** 2; return [Math.sin(a) * 0.168 * k * q, y0 - v * L * 0.58 * f - e * 0.03 * v, Math.cos(a) * 0.14 * k * q]; }, p, { skin: (_x, _y, _z) => (Math.cos((a0 + a1) / 2) > -0.4 ? ['hips', 0.55 - i * 0.2, 'legL', 0.45 + i * 0.2] : ['hips', 0.8, 'legL', 0.2]), trimPaint: o.trim ?? p, nu: 3, nv: 2, trim: 0.12, from: [0, y0, 0], thick: 0.012, inner: true, studs: i ? 0 : 2 }); } });
}
/** Armschiene mit Stulpe (links). */
export function vambrace(s: Sculpt, p: Paint, o: { trim?: Paint; k?: number; elbow?: boolean; glow?: Paint } = {}) {
  const L = s.rig.body.armL, k = o.k ?? 1, tr = o.trim ?? p;
  foreFrame(s, () => { s.plate((u, v) => { const a = lerp(-2.7, 2.7, u), r = lerp(0.063, 0.047, v) * k * (1 + 0.16 * Math.max(0, 0.18 - v) * 5); return [Math.cos(a) * r, -L * lerp(0.06, 0.92, v) + 0.03 * Math.cos(a) * (1 - v), Math.sin(a) * r * 1.05]; }, p, { skin: 'foreL', trimPaint: tr, nu: 7, nv: 3, trim: 0.1, from: [0, -L * 0.5, 0], thick: 0.01, inner: true, studs: 5, ridge: (u) => 0.01 * Math.exp(-(((u - 0.5) / 0.08) ** 2)) });
    if (o.elbow !== false) s.plate(shell([0, 0, -0.012], [0.062 * k, 0.066 * k, 0.066 * k], PI - 1.3, PI + 1.3, -0.95, 0.95), p, { skin: ['armL', 'foreL'], trimPaint: tr, nu: 4, nv: 3, trim: 0.16, from: [0, 0, 0], thick: 0.01 });
    if (o.glow) s.gem([0.062 * k, -L * 0.35, 0], 0.014, 0.03, o.glow, { skin: 'foreL' }); });
}
/** Handschuhplatten über der Faust (links): Handrücken, in der Nahstufe Knöchelkappen. */
export function gauntlet(s: Sculpt, p: Paint, o: { trim?: Paint; k?: number } = {}) {
  const k = o.k ?? 1, h = s.rig.at('handL'), tr = o.trim ?? p; s.at(h, [0, 0, 0.32], 1, () => {
    s.plate((u, v) => { const a = lerp(-1.25, 1.25, u); return [Math.cos(a) * 0.036 * k * (1 - v * 0.1) + 0.004, 0.012 * k - v * 0.086 * k, Math.sin(a) * 0.056 * k + 0.004]; }, p, { skin: 'handL', trimPaint: tr, nu: 4, nv: 3, trim: 0.13, from: [0, -0.04, 0], thick: 0.009 });
    s.fine(() => { for (let i = 0; i < 4; i++) { const z = (0.039 - i * 0.0225) * k; s.ball([0.026 * k, -0.078 * k, z], [0.013 * k, 0.013 * k, 0.0105 * k], tr, { skin: 'handL', seg: 5, rows: 3, noOcc: true }); } });
  });
}
/** Beinschiene mit Kniekachel (links). `wing` setzt der Kachel außen einen Flügel an. */
export function greave(s: Sculpt, p: Paint, o: { trim?: Paint; k?: number; knee?: boolean; spike?: number; thigh?: boolean; wing?: boolean } = {}) {
  const b = s.rig.body, k = o.k ?? 1, tr = o.trim ?? p, a0 = s.rig.at('shinL'), hip = s.rig.at('legL');
  const shin = (u: number, v: number): V3 => { const a = lerp(-2.2, 2.2, u), r = (lerp(0.07, 0.049, v) + 0.009 * Math.sin(Math.min(1, v * 1.5) * PI) * (0.5 - 0.5 * Math.cos(a))) * k * (1 + 0.24 * Math.max(0, v - 0.8) * 2); return [a0[0] + Math.sin(a) * r, a0[1] - 0.04 - v * (b.legL * 0.86), a0[2] - 0.008 + Math.cos(a) * r * 1.12]; }, mid: V3 = [a0[0], a0[1] - 0.2, 0];
  s.plate(shin, p, { skin: 'shinL', trimPaint: tr, nu: 7, nv: 4, trim: 0.1, from: mid, thick: 0.011, ridge: (u) => 0.017 * Math.exp(-(((u - 0.5) / 0.08) ** 2)), studs: 5 });
  for (const m of [0.3, 0.7]) s.seam(shin, [[m, 0.13], [m + (m - 0.5) * 0.15, 0.4], [m, 0.8]], 0.0026, { skin: 'shinL', from: mid, lift: 0.0125 });
  if (o.knee !== false) { s.plate((u, v) => shell([a0[0], a0[1], 0.006], [0.074 * k, 0.082 * k, 0.09 * k], -1.35, 1.35, -0.9 - 0.25 * Math.sin(u * PI), 0.9 + 0.2 * Math.sin(u * PI))(u, v), p, { skin: ['legL', 'shinL'], trimPaint: tr, nu: 5, nv: 3, trim: 0.14, from: a0, thick: 0.013, ridge: (u) => 0.01 * Math.exp(-(((u - 0.5) / 0.12) ** 2)) }); if (o.spike) s.horn([[a0[0], a0[1] + 0.01, 0.085 * k], [a0[0], a0[1] + 0.03, 0.12 * k + 0.03 * o.spike], [a0[0], a0[1] + 0.07 * o.spike, 0.13 * k + 0.05 * o.spike]], 0.022, tr, { skin: ['legL', 'shinL'], seg: 5 }); }
  if (o.wing) s.plate((u, v) => { const a = lerp(-1.0, 1.0, u), r = lerp(0.02, 0.078, v) * k; return [a0[0] + 0.078 * k + 0.012 * v * Math.cos(a), a0[1] + Math.sin(a) * r, a0[2] - 0.012 - Math.cos(a) * r * 0.9 + 0.022]; }, p, { skin: ['legL', 'shinL'], trimPaint: tr, nu: 4, nv: 1, trim: 0.16, from: a0, thick: 0.009, inner: true });
  if (o.thigh) s.plate((u, v) => { const a = lerp(-1.5, 1.7, u), r = lerp(0.105, 0.08, v) * k; return [hip[0] + Math.sin(a) * r, hip[1] - 0.1 - v * b.legU * 0.66, 0.006 + Math.cos(a) * r * 1.08]; }, p, { skin: 'legL', trimPaint: tr, nu: 5, nv: 3, trim: 0.11, from: [hip[0], hip[1] - 0.25, 0], thick: 0.011, studs: 4, ridge: (u) => 0.01 * Math.exp(-(((u - 0.47) / 0.1) ** 2)) });
}
/** Schuhplatten (links): überlappende Reifen vom Spann zur Spitze, Kappe vorn; über einem `boot` gleicher Größe. */
export function sabaton(s: Sculpt, p: Paint, o: { trim?: Paint; size?: number; n?: number } = {}) {
  const a = s.rig.at('footL'), k = o.size ?? 1, f = s.rig.body.foot, H = a[1], n = o.n ?? 4, tr = o.trim ?? p;
  for (let i = n - 1; i >= 0; i--) { const z0 = lerp(0.028, f * 0.98, i / n), z1 = lerp(0.028, f * 0.98, (i + 1) / n) + 0.02 * k + (i === n - 1 ? 0.025 : 0), toe = i >= n - 1 ? 0.75 : i === n - 2 ? 0.3 : 0; s.plate((u, v) => { const e = lerp(-1.62, 1.62, u), z = lerp(z0, z1, v), q = Math.min(1.1, z / f), w = 0.05 * k * (1.0 + 0.2 * Math.sin(Math.min(1, q) * 2.4)) * (q > 0.85 ? 1 - (q - 0.85) * 1.5 : 1), y = H * lerp(1.36, 0.62, Math.min(1, q) ** 0.75) * (q > 0.9 ? 1 - (q - 0.9) * 1.4 : 1); return [a[0] + 0.003 + Math.sin(e) * w * 1.1, Math.max(0.012, Math.cos(e) * y + 0.01), z - 0.012 * Math.abs(Math.sin(e))]; }, p, { skin: () => ['footL', 1 - toe, 'toeL', toe], trimPaint: tr, nu: 4, nv: 1, trim: 0.15, from: [a[0], 0, (z0 + z1) / 2], thick: 0.008, raise: 0.004, noOcc: true }); }
}
/** Gürtel mit Schnalle, Taschen optional. */
export function belt(s: Sculpt, p: Paint, o: { y?: number; buckle?: Paint; pouch?: Paint; r?: [number, number]; h?: number; pouches?: number } = {}) {
  const y = o.y ?? s.rig.body.hipH + 0.045, [rx, rz] = o.r ?? [0.156, 0.122], h = o.h ?? 0.028;
  s.loft([{ p: [0, y - h, 0], r: [rx * 0.98, rz * 0.98] }, { p: [0, y - h * 0.9, 0], r: [rx * 1.05, rz * 1.06] }, { p: [0, y + h * 0.9, 0], r: [rx * 1.02, rz * 1.03] }, { p: [0, y + h, 0], r: [rx * 0.95, rz * 0.95] }], p, { skin: ['hips', 'spine'], seg: 14, flat: true, crease: 30 });
  if (o.buckle) s.plate((u, v) => { const x = (u - 0.5) * 2, q = (v - 0.5) * 2; return [x * 0.042 * (1 - Math.abs(q) * 0.25), y + q * h * 1.35, rz * 1.08 + 0.006 - x * x * 0.008]; }, o.buckle, { skin: ['hips', 'spine'], nu: 2, nv: 2, trim: 0.22, from: [0, y, 0], thick: 0.01 });
  if (o.buckle) s.fine(() => { const z = rz * 1.08; s.tube([[-0.02, y, z + 0.022], [0.034, y - 0.002, z + 0.026]], 0.0045, p, { skin: ['hips', 'spine'], seg: 5, steps: 1, noOcc: true }); for (let i = 0; i < 4; i++) { const a = 0.55 + i * 0.17; s.ball([Math.sin(a) * rx * 1.05, y, Math.cos(a) * rz * 1.06], [0.005, 0.005, 0.003], SEAM, { skin: ['hips', 'spine'], seg: 5, rows: 3, noOcc: true, line: false }); } });
  if (o.pouch) for (let i = 0; i < (o.pouches ?? 2); i++) { const a = [1.15, -1.3, 1.9, -2.1][i]!, x = Math.sin(a) * rx * 1.16, z = Math.cos(a) * rz * 1.16; s.at([x, y - 0.035, z], [0, a, 0], 1, () => { s.loft([{ p: [0, -0.05, 0], r: [0.03, 0.018], n: 4 }, { p: [0, -0.03, 0], r: [0.04, 0.026], n: 4 }, { p: [0, 0.02, 0], r: [0.038, 0.024], n: 4 }, { p: [0, 0.035, 0], r: [0.034, 0.016], n: 4 }], o.pouch!, { skin: 'hips', seg: 8, caps: true, crease: 30, flat: true }); s.loft([{ p: [0, 0.0, 0.004], r: [0.042, 0.028], n: 4 }, { p: [0, 0.036, 0.0], r: [0.042, 0.024], n: 4 }, { p: [0, 0.044, 0], r: [0.03, 0.014], n: 4 }], p, { skin: 'hips', seg: 8, caps: 'end', crease: 30, flat: true }); }); }
}
/** Riemen quer über den Rumpf: dickes Band mit gewölbtem Querschnitt; `buckle` setzt eine Schnalle auf Höhe t. */
export function strap(s: Sculpt, p: Paint, a: V3, b: V3, o: { w?: number; bulge?: number; skin?: Skin; buckle?: Paint; at?: number } = {}) {
  const w = o.w ?? 0.02, sg = Math.sign(a[2] + b[2]) || 1, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, sk = o.skin ?? ['chest', 'spine', 'hips'];
  const fn = (u: number, v: number, h = 0): V3 => { const q = (u - 0.5) * 2, z = (o.bulge ?? 0.06) * Math.sin(v * PI) * sg; return [lerp(a[0], b[0], v) + nx * w * q, lerp(a[1], b[1], v) + ny * w * q, lerp(a[2], b[2], v) + z + sg * h]; };
  s.cloth(fn, p, { skin: sk, nu: 3, nv: 7, side: sg > 0 ? -1 : 1, thick: 0.008, crease: 50, hatch: 0.1 });
  if (o.buckle) { const t = o.at ?? 0.4, z = (u: number, v: number) => fn(0.5 + (u - 0.5) * 1.7, t + (v - 0.5) * 0.09, 0.006); s.plate(z, o.buckle, { skin: sk, nu: 2, nv: 2, trim: 0.24, from: [0, (a[1] + b[1]) / 2, 0], thick: 0.006, raise: 0.004, noOcc: true }); }
}
/** Pelzkragen: weicher Wulst mit dichten, überlappenden Zotteln. */
export function fur(s: Sculpt, p: Paint, o: { r?: number; y?: number; n?: number; len?: number; skin?: Skin; rows?: number; thick?: number } = {}) {
  const sh = s.rig.body.shW, y = o.y ?? s.rig.at('neck')[1] - 0.015, n = s.seg(o.n ?? 26, 9), L = o.len ?? 0.1, r = o.r ?? 1, th = o.thick ?? 1, sk = o.skin ?? ['chest', 'shL'], rows = o.rows ?? 3;
  const ring: V3[] = []; for (let i = 0; i <= 16; i++) { const a = (i / 16) * 2 * PI; ring.push([Math.sin(a) * sh * 0.66 * r, y - 0.005 + 0.02 * Math.cos(a * 2), Math.cos(a) * 0.1 * r - 0.025]); } s.tube(ring, 0.045 * th, p, { skin: sk, seg: 7, steps: 16, caps: false });
  for (let row = 0; row < rows; row++) { // gestaffelte Zottelkränze, oben kurz, unten lang
    const t = rows > 1 ? row / (rows - 1) : 1, m = n * 2, el = lerp(1.15, -0.35, t), part = s.begin({ skin: sk, crease: 65, noOcc: true }), rings: number[][] = [];
    for (let k = 0; k < 4; k++) { const f = k / 3, id: number[] = []; for (let i = 0; i < m; i++) { const a = ((i + row) / m) * 2 * PI, q = noise3(i * 0.9, row * 3.1, 2.2), tip = i % 2 ? 1 : 0.35, l = L * (0.65 + q * 0.7) * lerp(0.8, 1.25, t) * f * (0.4 + 0.6 * tip), ca = Math.cos(el), up = 0.034 * th * Math.sin(el), w = f * (i % 2 ? 0.05 : -0.05) * (q - 0.5) * 3, x = Math.sin(a + w), z = Math.cos(a + w), pf = Math.sin(f * PI) * 0.02 * th * (i % 2 ? 1 : 0.2), out = 0.034 * th * ca + l * lerp(0.75, 0.62, t);
      id.push(s.vert([x * (sh * 0.66 * r + out), y + up + pf - l * lerp(0.15, 0.78, t) * f, z * (0.1 * r + out) - 0.025], { ...p, noise: 0.3 }, sk, i / m, f, (i % 2 ? 1.12 : 0.62) * (0.7 + 0.45 * f))); } rings.push(id); }
    for (let k = 0; k < 3; k++) for (let i = 0; i < m; i++) { const a = rings[k]!, b = rings[k + 1]!, i1 = (i + 1) % m; s.quad(a[i]!, b[i]!, b[i1]!, a[i1]!); s.quad(a[i1]!, b[i1]!, b[i]!, a[i]!); } s.end(part); }
}
export type { PartOpt };
