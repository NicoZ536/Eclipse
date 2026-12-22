import { flutter, glint, lick, rise, spread, swing, type Move } from '../../core/move';
import { SURF, Geo, type Paint } from '../../geo/Geo';
import { blade, box, ico, lathe, Part, plate, tube, type V3 } from '../../geo/Part';
import { Kit } from '../kit';
import { clad, cross, norm, plane, shingles } from './surface';

/** Gefärbte Stoffe und Dächer der Zuflucht: gedämpft (unter 25 % Sättigung), niemals rot – Rot heißt Gefahr. */
export const DYE = { linen: '#b9ac90', umber: '#7d6c58', olive: '#6f6e54', slate: '#525c70', night: '#444a62', plum: '#544c64', shingle: '#5a4c42', soot: '#45424c' } as const;
/** Buchrücken in drei ruhigen Tönen */
export const TOMES = ['#6a5248', '#4d5668', '#857656'];
/** Anstriche je Ausbaustufe: grau und bemoost → sauber, warm, mit Gold. */
export function palette(k: Kit, v: number) {
  const st = ['#8b8780', '#9a9388', '#aaa294', '#b9b0a0'][v]!, moss = [0.75, 0.4, 0.12, 0][v]!, wd = ['#7c736a', '#86705a', '#8a6440', '#85532f'][v]!;
  return {
    stone: k.stone({ c: st, lo: '#4c4a50', topAmt: moss, vary: 0.24 }), stoneB: k.stone({ c: ['#77746f', '#857e76', '#8f8a86', '#8d8c98'][v]!, lo: '#45444c', topAmt: moss * 0.7, vary: 0.2 }), trim: k.stone({ c: ['#938d82', '#a39a8a', '#c2b79f', '#d6c9aa'][v]!, lo: '#5b564e', topAmt: moss * 0.6, vary: 0.12 }),
    wood: k.wood({ c: wd, lo: '#4a3a2e' }), woodD: k.wood({ c: ['#686058', '#6d5a48', '#69482e', '#5f3a24'][v]!, lo: '#3a2c22' }), plank: k.wood({ c: ['#8d857a', '#9c866a', '#a8835a', '#a97c4c'][v]!, lo: '#5b4a3a', vary: 0.3 }),
    iron: k.metal({ c: ['#7d6a5e', '#7b7672', '#7f8794', '#8b94a6'][v]!, lo: '#3a3c46' }), gold: k.metal({ c: '#c4a05e', lo: '#75552c', vivid: true, edge: 0.9, vary: 0.2, glow: 0.03 }), rope: k.wood({ c: '#b59f78', lo: '#6a5840' }), canvas: { c: '#cdbf9e', lo: '#7d7058', surf: SURF.cloth, vary: 0.08, edge: 0.15 } as Paint,
  };
}
export type Pal = ReturnType<typeof palette>;
/** Dach- oder Tuchton, bleibt dunkel statt zu verblassen */
export const tinted = (c: string, lo: string, surf: number = SURF.wood, vivid = true): Paint => ({ c, lo, vivid, vary: 0.26, edge: 0.45, surf });

/** Untergruppe mit eigener Lage und Neigung */
export function group(k: Kit, o: { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; s?: number }, fn: (k: Kit) => void) {
  const g = new Geo(k.r.int(1, 999)), q = new Kit(g, k.t, k.r.int(0, 9999), k.v); fn(q);
  const rot = (a: number[]) => { const p = new Part(); p.v = a; if (o.rx) p.rotX(o.rx); if (o.rz) p.rotZ(o.rz); }; rot(g.pos); rot(g.nor); k.g.merge(g, o.x, o.y, o.z, o.ry, o.s);
}
/** Balken zwischen zwei Punkten, leicht unregelmäßig behauen. w quer, h hoch */
export function beam(k: Kit, a: V3, b: V3, w: number, h: number, paint: Paint, o: { sag?: number; rough?: number; tip?: number } = {}) {
  const t = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), s = Math.abs(t[1]) > 0.98 ? ([1, 0, 0] as V3) : norm(cross([0, 1, 0], t)), u = cross(t, s), p = new Part(), n = 2, e = o.rough ?? 0.012;
  for (let i = 0; i <= n; i++) { const q = i / n, y = -(o.sag ?? 0) * Math.sin(q * Math.PI), m = i === n && o.tip !== undefined ? o.tip : 1; for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) { const X = (x * w * 0.5 + k.rnd(-e, e)) * m, Z = (z * h * 0.5 + k.rnd(-e, e)) * m; p.vert(a[0] + (b[0] - a[0]) * q + s[0] * X + u[0] * Z, a[1] + (b[1] - a[1]) * q + s[1] * X + u[1] * Z + y, a[2] + (b[2] - a[2]) * q + s[2] * X + u[2] * Z); } }
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / n; for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) { const d = (c + 1) % 4, q = i * 4, W = c % 2 ? h : w; p.quad(q + c, q + d, q + 4 + d, q + 4 + c, [c * W, i * L, (c + 1) * W, i * L, (c + 1) * W, (i + 1) * L, c * W, (i + 1) * L]); }
  p.quad(3, 2, 1, 0, [0, 0, w, 0, w, h, 0, h]); const q = n * 4; p.quad(q, q + 1, q + 2, q + 3, [0, 0, w, 0, w, h, 0, h]); k.add(p, paint);
}
export const post = (k: Kit, x: number, z: number, y0: number, y1: number, w: number, paint: Paint, lean = 0) => beam(k, [x, y0, z], [x + lean, y1, z], w, w, paint);
/** Runde Säule/Pfosten */
export const pole = (k: Kit, a: V3, b: V3, r: number, paint: Paint, r2 = r * 0.85, sides = 6) => k.add(tube([a, b], [r, r2], sides), paint);
/** einfacher Quader mit wenigen Dreiecken */
export const slab = (k: Kit, w: number, h: number, d: number, x: number, y: number, z: number, paint: Paint, o: { ry?: number; rx?: number; rz?: number; bevel?: number; rough?: number } = {}) => k.block(w, h, d, x, y, z, paint, { bevel: 0, ...o });

export interface Roof { /** Mitte des Firsts */ x: number; y: number; z: number; w: number; /** waagerechte Tiefe und Fall je Seite: vorn (+z), hinten */ front: [number, number]; back: [number, number]; rows?: number; len?: number; lift?: number; sag?: number; miss?: number; hole?: (side: number, u: number, v: number) => boolean; jag?: number; round?: boolean }
/** Satteldach (First entlang x) aus Schindelreihen; Firstbohlen, Ortgangbretter und vorstehende Balkenköpfe. */
export function gable(k: Kit, r: Roof, tile: Paint, wood: Paint, o: { ridge?: Paint; rafters?: boolean; cover?: boolean; /** Ortgangbretter: -1 links, 1 rechts */ ends?: number[] } = {}) {
  const sag = r.sag ?? 0.12, dip = (x: number) => sag * Math.cos(((x - r.x) / r.w) * Math.PI);
  [r.front, r.back].forEach(([run, fall], s) => {
    if (run <= 0) return; const L = Math.hypot(run, fall), d = s ? -1 : 1, base = plane([r.x, r.y - fall, r.z + d * run], [d, 0, 0], [0, fall, -d * run]), f = (u: number, v: number, q: number): V3 => { const p = base(u, v, q); p[1] -= dip(p[0]) * (0.4 + (0.6 * v) / L); return p; };
    if (o.cover !== false) shingles(k, f, tile, { u: [-r.w / 2, r.w / 2], v: [0, L], rows: r.rows ?? Math.max(2, Math.round(L / 0.42)), len: r.len ?? 0.46, lift: r.lift, miss: r.miss, jag: r.jag, round: r.round, hole: r.hole ? (u, v) => r.hole!(s, u * d, v / L) : undefined });
    for (const e of o.ends ?? [-1, 1]) beam(k, [r.x + (e * r.w) / 2, r.y - dip(r.x + r.w / 2) * 0.4 + 0.05, r.z], [r.x + (e * r.w) / 2, r.y - fall - 0.02, r.z + d * (run + 0.06)], 0.1, 0.24, wood);
    if (o.rafters !== false) for (let i = 0; i <= 4; i++) { const x = r.x + ((i / 4 - 0.5) * r.w * 0.9); beam(k, [x, r.y - 0.14 - dip(x), r.z], [x, r.y - fall - 0.16 - fall / run * 0.16 - dip(x) * 0.4, r.z + d * (run + 0.16)], 0.12, 0.14, wood); }
  });
  beam(k, [r.x - r.w / 2 - 0.18, r.y + 0.05, r.z], [r.x + r.w / 2 + 0.18, r.y + 0.05, r.z], 0.24, 0.16, o.ridge ?? wood, { sag });
}

export type Emblem = 'hammer' | 'book' | 'flame' | 'coin' | 'swords' | 'ring';
/** Zunftzeichen als flaches Relief in der x/y-Ebene, Größe ~1 */
export function emblem(kind: Emblem): Part {
  const p = new Part(), P = (poly: [number, number][], x = 0, y = 0, r = 0) => p.add(plate(poly, 0.12, 0.02).rotZ(r).move(x, y, 0)), rect = (w: number, h: number, x = 0, y = 0, r = 0) => P([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], x, y, r);
  if (kind === 'hammer') { rect(0.13, 0.85, 0, -0.12); P([[-0.38, -0.14], [0.3, -0.14], [0.44, 0.02], [0.3, 0.17], [-0.38, 0.17]], 0, 0.3); }
  else if (kind === 'book') { P([[-0.46, -0.3], [-0.03, -0.38], [-0.03, 0.26], [-0.46, 0.34]]); P([[0.03, -0.38], [0.46, -0.3], [0.46, 0.34], [0.03, 0.26]]); }
  else if (kind === 'flame') { P([[0, -0.46], [0.24, -0.3], [0.3, -0.04], [0.16, 0.2], [0.02, 0.52], [-0.1, 0.18], [-0.28, 0.02], [-0.24, -0.3]]); }
  else if (kind === 'coin') { P(Array.from({ length: 10 }, (_, i) => [Math.cos(i * 0.6283) * 0.42, Math.sin(i * 0.6283) * 0.42] as [number, number])); }
  else if (kind === 'swords') for (const s of [-1, 1]) { P([[-0.055, -0.36], [0.055, -0.36], [0.055, 0.44], [0, 0.58], [-0.055, 0.44]], 0, 0, s * 0.72); rect(0.3, 0.07, s * 0.24, -0.25, s * 0.72); }
  else for (let i = 0; i < 10; i++) { const a = i * 0.6283; P([[-0.1, 0.27], [0.1, 0.27], [0.14, 0.44], [-0.14, 0.44]], 0, 0, a); }
  return p;
}
type Poly = [number, number][];
/** Sinnbilder der Trittsteine aus gewölbten Vielecken (gegen den Uhrzeiger), Größe ~1; keine Teile unter 9 cm, sonst schluckt sie die grobe Stufe */
const box2 = (x: number, y: number, w: number, h: number): Poly => [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]];
const flip = (q: Poly, s: number): Poly => (s < 0 ? q : q.map(([x, y]): [number, number] => [-x, y]).reverse());
const SIGNS = {
  anvil: [[[-0.54, 0.24], [-0.26, 0.04], [0.42, 0.04], [0.42, 0.28], [-0.46, 0.3]], [[-0.11, -0.2], [0.17, -0.2], [0.24, 0.04], [-0.18, 0.04]], [[-0.32, -0.38], [0.38, -0.38], [0.24, -0.2], [-0.18, -0.2]]],
  book: [-1, 1].map((s) => flip([[-0.36, -0.36], [0, -0.52], [0, 0.34], [-0.36, 0.48], [-0.66, 0.4], [-0.66, -0.36]], s)),
  candle: [[[-0.44, -0.45], [-0.3, -0.57], [0.3, -0.57], [0.44, -0.45]], box2(0, -0.19, 0.21, 0.54)],
  scales: [box2(0, 0.32, 0.98, 0.1), box2(0, -0.06, 0.1, 0.66), [[-0.26, -0.46], [0.26, -0.46], [0.12, -0.36], [-0.12, -0.36]], ...[-0.42, 0.42].flatMap((x): Poly[] => [[[x - 0.19, -0.02], [x + 0.19, -0.02], [x, 0.28]], [[x - 0.12, -0.18], [x + 0.12, -0.18], [x + 0.2, -0.06], [x - 0.2, -0.06]]])],
  sword: [[[-0.09, -0.12], [0.09, -0.12], [0.09, 0.42], [0, 0.62], [-0.09, 0.42]], box2(0, -0.19, 0.5, 0.11), box2(0, -0.35, 0.1, 0.2), [[-0.1, -0.5], [0, -0.58], [0.1, -0.5], [0, -0.42]]],
  moon: Array.from({ length: 8 }, (_, i): Poly => { const P = (q: number, r: number): [number, number] => { const a = 0.75 + q * 0.6; return r ? [Math.cos(a) * 0.48, Math.sin(a) * 0.48] : [0.14 + Math.cos(0.75 + 0.35 + q * 0.5125) * 0.37, 0.1 + Math.sin(0.75 + 0.35 + q * 0.5125) * 0.37]; }; return [P(i, 1), P(i + 1, 1), P(i + 1, 0), P(i, 0)]; }),
} satisfies Record<string, Poly[]>;
/** zweite, hellere Einlage: Buchseiten auf dem Einband (dazwischen bleibt der Rücken stehen), Tropfenflamme über dem Docht */
const INLAY: Partial<Record<keyof typeof SIGNS, Poly[]>> = {
  book: [-1, 1].map((s) => flip([[-0.35, -0.24], [-0.05, -0.38], [-0.05, 0.27], [-0.35, 0.39], [-0.58, 0.32], [-0.58, -0.24]], s)),
  candle: [[[0, 0.14], [0.13, 0.21], [0.15, 0.31], [0.03, 0.59], [-0.1, 0.39], [-0.14, 0.24]]],
};
/** Trittstein vor der Tür: flache, bestoßene Platte (rund 3 cm hoch, begehbar) mit dunklem Feld und eingelegtem Sinnbild in Altgold. Eckig, damit ihn niemand für einen Bodenring hält. */
export function threshold(k: Kit, x: number, z: number, ry: number, sign: keyof typeof SIGNS, pal: Pal, v: number) {
  const out: Poly = [[-1.02, -0.6], [-0.84, -0.78], [0.78, -0.8], [1.03, -0.62], [1, 0.56], [0.84, 0.77], [-0.72, 0.79], [-1.01, 0.6]], put = (ps: Poly[], y: number, s: number, c: Paint) => { const p = new Part(); for (const poly of ps) { const n = poly.map(([a, b]) => p.vert(a * s, y, -b * s)); for (let i = 1; i < n.length - 1; i++) p.tri(n[0]!, n[i]!, n[i + 1]!); } k.add(p.rotY(ry).move(x, 0, z), { ...c, noAo: true }); };
  const rim = new Part(), a = out.map(([u, w]) => rim.vert(u * 1.06, -0.03, -w * 1.08)), b = out.map(([u, w]) => rim.vert(u, 0.048, -w)); a.forEach((_, i) => { const j = (i + 1) % a.length; rim.quad(a[i]!, a[j]!, b[j]!, b[i]!); }); k.add(rim.rotY(ry).move(x, 0, z), { ...pal.stoneB, c: '#3a3344', lo: '#241f30', topAmt: 0, edge: 0, noAo: true }); // dunkle Fase = Tuschekontur
  // Feld und Gold tragen ihren Ton überwiegend selbst (Rohfarbe, glow > 0.5): sonst zerteilen Hausschatten und Schraffur das Sinnbild
  const own = (c: string, glow: number): Paint => ({ c, lo: c, surf: SURF.plain, vary: 0, edge: 0, glow }), top = INLAY[sign], gold = v ? '#8d7140' : '#766644', back = '#5b4427';
  put([out], 0.048, 1, { ...pal.trim, glow: 0.12 }); put([out.map(([u, w]) => [u * 0.96, w] as [number, number])], 0.055, 0.86, own('#2b2836', 0.6)); put(SIGNS[sign], 0.062, 1.12, own(sign === 'book' ? back : gold, 0.85)); if (top) put(top, 0.067, 1.12, own(sign === 'book' ? gold : v ? '#b39a66' : '#8f7f5a', 0.85));
  if (sign === 'book') put([-1, 1].flatMap((s) => [0.2, 0.04, -0.12].map((y) => flip([[-0.33, y - 0.025], [-0.12, y - 0.115], [-0.12, y - 0.06], [-0.33, y + 0.03], [-0.5, y - 0.01], [-0.5, y - 0.065]], s))), 0.071, 1.12, own(back, 0.85)); // Schriftzeilen
}
/** Banner an Querstange: Schwalbenschwanz, Saum und Zunftzeichen. (x,y,z) = Mitte der Stange */
export function banner(k: Kit, x: number, y: number, z: number, ry: number, w: number, h: number, c: string, sign: Emblem | null, pal: Pal, o: { torn?: boolean; bar?: boolean } = {}) {
  group(k, { x, y, z, ry }, (q) => {
    const s = k.r.int(0, 99), move = flutter(0, h, 0, s * 0.13 + x * 0.3), P = (u: number, t: number): V3 => [(u - 0.5) * w * (1 - t * 0.06), -t * h, Math.sin(t * 5 + s) * 0.05 * t + Math.sin(u * 7 + t * 2) * 0.03 * (0.4 + t)], p = new Part(), hem = new Part(), nu = 4, nv = 6;
    const cut = (u: number) => (o.torn ? 0.72 + 0.28 * Math.abs(Math.sin(u * 11 + s)) : 0.82 + 0.18 * Math.abs(u - 0.5) * 2);
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.vert(...P(i / nu, (j / nv) * cut(i / nu)));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; p.quad(a, a + nu + 1, a + nu + 2, a + 1); } q.add(p, { ...q.cloth({ c, lo: c }), smooth: true, edge: 0.3, glow: 0.05, move });
    if (!o.torn) { for (const e of [0, 1]) for (let j = 0; j < nv; j++) { const u = e ? 0.9 : 0, A = P(u, (j / nv) * cut(u)), B = P(u + 0.1, (j / nv) * cut(u + 0.1)), C = P(u + 0.1, ((j + 1) / nv) * cut(u + 0.1)), D = P(u, ((j + 1) / nv) * cut(u)); for (const v of [A, D, C, B]) hem.vert(v[0], v[1], v[2] + 0.02); const b = hem.v.length / 3 - 4; hem.quad(b, b + 1, b + 2, b + 3); } q.add(hem, { ...pal.gold, move }); }
    if (sign) q.add(emblem(sign).scale(w * 0.72, w * 0.72, 0.5).move(0, -h * 0.42, 0.09), { ...pal.gold, move });
    if (o.bar !== false) { pole(q, [-w / 2 - 0.12, 0.02, 0], [w / 2 + 0.12, 0.02, 0], 0.045, pal.woodD); for (const e of [-1, 1]) q.add(ico(0.08, 0).move(e * (w / 2 + 0.14), 0.02, 0), o.torn ? pal.iron : pal.gold); }
  });
}
/** Standarte: Banner an freistehender Stange mit Spitze */
export function standard(k: Kit, x: number, z: number, h: number, ry: number, c: string, sign: Emblem | null, pal: Pal, o: { torn?: boolean; w?: number; len?: number; lean?: number; y?: number } = {}) {
  const y0 = o.y ?? 0, w = o.w ?? 0.8; pole(k, [x, y0 - 0.1, z], [x + (o.lean ?? 0), y0 + h, z], 0.06, pal.woodD); k.add(lathe([[0.03, 0], [0.09, 0.1], [0.03, 0.2], [0, 0.42]], 5).move(x + (o.lean ?? 0), y0 + h, z), o.torn ? pal.iron : pal.gold); banner(k, x + (o.lean ?? 0) + Math.sin(ry) * 0.1, y0 + h - 0.12, z + Math.cos(ry) * 0.1, ry, w, o.len ?? h * 0.55, c, sign, pal, o);
}
/** Laterne; hängt an (x,y,z) und pendelt dort, falls nicht `move` etwas anderes sagt */
export function lantern(k: Kit, x: number, y: number, z: number, pal: Pal, lit = true, s = 1, c = k.t.warm, move: Move = swing(y, 0.1, x * 0.4 + z * 0.3)) {
  k.moving(move, () => {  pole(k, [x, y, z], [x, y - 0.12 * s, z], 0.018, pal.iron, 0.018, 3); k.add(lathe([[0.17 * s, -0.24 * s], [0.13 * s, -0.17 * s], [0.03 * s, -0.08 * s]], 6).move(x, y, z), pal.iron); k.add(lathe([[0.1 * s, -0.5 * s], [0.14 * s, -0.46 * s], [0.14 * s, -0.26 * s], [0.1 * s, -0.24 * s]], 6).move(x, y, z), lit ? k.glow(c, 1, { flicker: true }) : pal.iron); k.add(lathe([[0.06 * s, -0.58 * s], [0.16 * s, -0.53 * s], [0.16 * s, -0.48 * s]], 6).move(x, y, z), pal.iron); });
}
export function barrel(k: Kit, x: number, z: number, pal: Pal, o: { r?: number; h?: number; y?: number; fill?: Paint; open?: boolean } = {}) {
  const r = o.r ?? 0.32, h = o.h ?? 0.8, y = o.y ?? 0, bulge = (t: number) => r * (0.84 + 0.18 * Math.sin(t * Math.PI)), rows = [0, 0.25, 0.5, 0.75, 1].map((t) => [bulge(t), t * h] as [number, number]); k.add(lathe(rows, 9, 0.03, !o.open).move(x, y, z), pal.plank);
  for (const t of [0.14, 0.82]) k.add(lathe([[bulge(t) * 1.05, (t - 0.05) * h], [bulge(t) * 1.07, (t + 0.05) * h]], 9, 0, false).move(x, y, z), pal.iron); if (o.fill) k.add(lathe([[r * 0.2, h * 0.9], [r * 0.8, h * 0.9]], 9, 0, false).scale(1, 1, 1).move(x, y, z), o.fill); if (o.fill) k.add(lathe([[r * 0.82, h * 0.9], [0.01, h * 0.92]], 9).move(x, y, z), { ...o.fill, move: glint(0.3) });
}
export function crate(k: Kit, x: number, z: number, s: number, ry: number, pal: Pal, y = 0) { group(k, { x, y, z, ry }, (q) => { slab(q, s * 0.94, s * 0.94, s * 0.94, 0, 0.02, 0, pal.plank); for (const a of [-1, 1]) for (const b of [-1, 1]) beam(q, [a * s * 0.47, 0, b * s * 0.47], [a * s * 0.47, s, b * s * 0.47], 0.09, 0.09, pal.woodD); for (const b of [-1, 1]) { beam(q, [-s * 0.47, s * 0.93, b * s * 0.48], [s * 0.47, s * 0.93, b * s * 0.48], 0.07, 0.1, pal.woodD); beam(q, [b * s * 0.48, s * 0.93, -s * 0.47], [b * s * 0.48, s * 0.93, s * 0.47], 0.07, 0.1, pal.woodD); } }); }
export function sack(k: Kit, x: number, z: number, s: number, c = '#b8a27a', y = 0) { k.add(lathe([[s * 0.7, 0], [s, s * 0.35], [s * 0.85, s * 1.0], [s * 0.36, s * 1.38], [s * 0.5, s * 1.62]], 8).rough(s * 0.12, 4, k.r.int(0, 99)).move(x, y - 0.02, z), { c, lo: '#6a5a40', surf: SURF.cloth, vary: 0.1, smooth: true }); }
/** offener Korb/Kiste voller Ware: Haufen runder Früchte */
export function heap(k: Kit, x: number, y: number, z: number, r: number, c: string, pal: Pal, n = 7) { k.add(lathe([[r * 0.75, 0], [r, r * 0.55], [r * 1.06, r * 0.6]], 8, 0, false).move(x, y, z), pal.rope); const p = new Part(); for (let i = 0; i < n; i++) { const a = i * 2.4, d = i ? r * 0.58 : 0; p.add(ico(r * 0.36, 0).move(x + Math.sin(a) * d, y + r * (i ? 0.6 : 0.88), z + Math.cos(a) * d)); } k.add(p, { c, lo: '#3a2418', vivid: true, vary: 0.2 }); }
/** Bücherreihe entlang x, gleiche Einbände stehen in Gruppen */
export function books(k: Kit, x0: number, x1: number, y: number, z: number, h: number, colors: string[], gap = 0.1, d = 0.24) { const ps = colors.map(() => new Part()); let x = x0, tone = k.r.int(0, colors.length - 1), run = 0; while (x < x1 - 0.08) { const w = Math.min(x1 - x, k.rnd(0.09, 0.17)), H = h * k.rnd(0.68, 1), lean = k.r.chance(0.15) ? 0.2 : 0; if (!k.r.chance(gap)) ps[tone]!.add(box(w - 0.015, H, d, 0).rotZ(lean).move(x + w / 2, y, z)); x += w; if (++run > 3 && k.r.chance(0.5)) { run = 0; tone = (tone + 1) % colors.length; } } ps.forEach((p, i) => { if (p.f.length) k.add(p, { c: colors[i]!, lo: '#2c2230', vivid: true, vary: 0.24, edge: 0.4, y0: y - h, y1: y + h }); }); }
export function bookStack(k: Kit, x: number, y: number, z: number, n: number, colors: string[], s = 1) { let h = y; for (let i = 0; i < n; i++) { const t = k.rnd(0.09, 0.14) * s, w = k.rnd(0.36, 0.5) * s, d = w * 0.75, ry = k.rnd(-0.5, 0.5) + 0.4; slab(k, w, t, d, x, h, z, { c: colors[i % colors.length]!, lo: '#2c2230', vivid: true, vary: 0.1 }, { ry }); slab(k, w * 0.96, t * 0.62, d * 0.96, x + Math.sin(ry) * 0.02 + 0.015, h + t * 0.19, z + 0.02, { c: '#e6dcc0', lo: '#9a8c6c', vary: 0.05 }, { ry }); h += t; } return h; }
export function crystal(k: Kit, x: number, y: number, z: number, h: number, r: number, c: string, tilt = 0, dir = 0, glow = 0.8) { k.add(lathe([[r * 0.7, 0], [r, h * 0.2], [r * 0.78, h * 0.72], [0.004, h]], 5).rotZ(tilt).rotY(dir).move(x, y, z), glow > 0.5 ? k.glow(c, glow, { vary: 0.5, move: k.g.motion ?? rise(0.45, 0.6, 0.7, x * 0.3 + z * 0.4) }) : { c, lo: '#20304a', vivid: true, vary: 0.35, edge: 0.8, gloss: 0.6 }); }
/** Feuer aus gestaffelten Zungen */
export function fire(k: Kit, x: number, y: number, z: number, s: number, c: string, core = '#ffe9a8') { const T = (q: number, w: number, h: number, a: number) => { const p = new Part(); for (const t of [0, 1.05]) p.add(plate([[-w * 0.5, 0], [w * 0.5, 0.02], [w * 0.62, h * 0.32], [w * 0.2, h * 0.62], [w * 0.14, h], [-w * 0.22, h * 0.66], [-w * 0.6, h * 0.36]], w * 0.3, w * 0.08).rotY(a + t * 1.5)); return p.move(x + Math.sin(a) * q, y, z + Math.cos(a) * q); }, L = (i: number, h: number) => ({ flicker: true, move: lick(y, h, 0.02 + h * 0.11, i * 0.37 + x * 0.2 + z * 0.3) }); k.add(T(0, s * 0.55, s * 1.5, 0.6), k.glow(c, 1, L(0, s * 1.5))); for (let i = 0; i < 3; i++) k.add(T(s * 0.32, s * 0.34, s * k.rnd(0.7, 1), i * 2.1), k.glow(c, 1, L(i + 1, s))); k.add(ico(s * 0.24, 0).scale(1, 1.5, 1).move(x, y + s * 0.34, z), k.glow(core, 1, L(0, s * 1.5))); k.sparks(3, x, y + s * 0.6, z, { r: s * 0.3, h: s * 2.4 + 0.3, s: 0.02 + s * 0.012, seed: x }); }
/** Glutbett: Brocken, teils glühend */
export function coals(k: Kit, x: number, y: number, z: number, w: number, d: number, lit: number, n = 14) { const hot = new Part(), cold = new Part(); for (let i = 0; i < n; i++) (k.r.chance(lit) ? hot : cold).add(ico(k.rnd(0.09, 0.16), 0).move(x + k.rnd(-0.5, 0.5) * w, y + k.rnd(0, 0.06), z + k.rnd(-0.5, 0.5) * d)); if (cold.f.length) k.add(cold, { c: '#5c5552', lo: '#2a2524' }); if (hot.f.length) k.add(hot, k.glow('#ff6a1e', 1, { flicker: true, vary: 0.6, move: spread(0.45, 0.8, x, z, 0.9) })); }
/** Ranken und Büschel für verfallene Stufen */
export function weeds(k: Kit, n: number, r0: number, r1: number, s = 0.5) { const p = new Part(); for (let i = 0; i < n; i++) { const a = k.rnd(0, 6.283), d = k.rnd(r0, r1), x = Math.sin(a) * d * 1.05, z = Math.cos(a) * d * 0.85; for (let q = 0; q < 5; q++) p.add(blade(s * k.rnd(0.6, 1.2), 0.1, k.rnd(0.5, 1.2), 2, 0.1).rotY(q * 1.26 + a).move(x, -0.03, z)); } k.add(p, k.leaf({ c: '#7d8f5a', lo: '#33402a', y0: 0, y1: s })); }
export const ivy = (k: Kit, x: number, y: number, z: number, len: number) => k.vine(x, y, z, len, k.leaf({ c: '#7a9460', lo: '#33402a', sway: 0 }));
/** Runder oder eckiger Stufensockel aus Quadern; fan = Steine je Ring */
export function dais(k: Kit, r: number, h: number, y: number, paint: Paint, n: number, o: { x?: number; z?: number; sq?: number; miss?: number; inner?: number; tilt?: number } = {}) {
  const p = new Part(), sq = o.sq ?? 1, x = o.x ?? 0, z = o.z ?? 0, ri = o.inner ?? 0, bev = 0.05; for (let i = 0; i < n; i++) {
    if (o.miss && k.r.chance(o.miss)) continue; const a0 = (i / n) * 6.2832, a1 = ((i + 1) / n) * 6.2832, g = 0.012 * (3 / r), dy = k.rnd(-1, 1) * (o.tilt ?? 0.012), R = r * (1 + k.rnd(-1, 1) * (o.tilt ?? 0.012)), P = (a: number, q: number, yy: number) => p.vert(x + Math.sin(a) * q, yy, z + Math.cos(a) * q * sq), Y = y + h + dy;
    const b0 = P(a0 + g, R, y), b1 = P(a1 - g, R, y), c0 = P(a0 + g, R, Y - bev), c1 = P(a1 - g, R, Y - bev), t0 = P(a0 + g, R - bev, Y), t1 = P(a1 - g, R - bev, Y), i0 = P(a0 + g, ri, Y), i1 = P(a1 - g, ri, Y); p.quad(b0, b1, c1, c0); p.quad(c0, c1, t1, t0); p.quad(t0, t1, i1, i0); const s0 = P(a0 + g, ri, y), s1 = P(a1 - g, ri, y); p.quad(b0, c0, t0, i0); p.tri(b0, i0, s0); p.quad(b1, s1, i1, t1); p.tri(b1, t1, c1);
  } k.add(p, paint);
}
/** Säule mit Basis, Schaft (kanneliert) und Kapitell; broken = Bruchhöhe */
export function column(k: Kit, x: number, z: number, y: number, h: number, r: number, paint: Paint, trim: Paint, o: { broken?: number; sides?: number } = {}) {
  const n = o.sides ?? 12, H = o.broken ?? h; k.add(lathe([[r * 1.5, 0], [r * 1.5, 0.1], [r * 1.2, 0.18], [r * 1.12, 0.26]], 8).move(x, y, z), trim); const p = lathe([[r, 0.2], [r * 0.98, H * 0.5], [r * 0.86, H]], n, 0.13); if (o.broken) p.map((a, b, c) => [a, b > H - 0.01 ? b - 0.35 * Math.abs(Math.sin(a * 9 + c * 5)) : b, c]); k.add(p.move(x, y, z), paint);
  if (!o.broken) k.add(lathe([[r * 0.9, h - 0.05], [r * 1.05, h + 0.05], [r * 1.5, h + 0.2], [r * 1.5, h + 0.32]], 8).move(x, y, z), trim);
}
/** Gemauerter Schacht/Pfeiler mit rechteckigem, verjüngbarem Grundriss */
export function stack(k: Kit, paint: Paint, o: { x: number; z: number; y0: number; y1: number; w: number; d: number; w1?: number; d1?: number; rows: number; len: number; depth?: number; sides?: number[]; top?: (side: number, u: number) => number; hole?: (side: number, u: number, v: number) => boolean; thick?: number }) {
  const H = o.y1 - o.y0, w1 = o.w1 ?? o.w, d1 = o.d1 ?? o.d; for (const s of o.sides ?? [0, 1, 2, 3]) {
    const [W, D, W1, D1] = s % 2 ? [o.d, o.w, d1, w1] : [o.w, o.d, w1, d1], a = (s * Math.PI) / 2, sn = Math.sin(a), cs = Math.cos(a);
    clad(k, (u, v, q) => { const t = v / H, X = u * (1 + (W1 / W - 1) * t), Z = (D + (D1 - D) * t) / 2 + q; return [o.x + X * cs + Z * sn, o.y0 + v, o.z + Z * cs - X * sn]; }, paint, { u: [-W / 2, W / 2], v: [0, H], rows: o.rows, len: o.len, depth: o.depth ?? 0.07, thick: o.thick, top: o.top ? (u) => o.top!(s, u) : undefined, hole: o.hole ? (u, v) => o.hole!(s, u, v) : undefined });
  }
}
/** Klinge mit Griff; Spitze nach +y */
export function sword(len: number, w = 0.1): { blade: Part; hilt: Part } { return { blade: plate([[-w / 2, 0], [w / 2, 0], [w / 2, len * 0.82], [0, len], [-w / 2, len * 0.82]], 0.05, 0.02), hilt: box(w * 3.4, 0.07, 0.08, 0).move(0, -0.06, 0).add(box(0.06, 0.24, 0.06, 0).move(0, -0.3, 0)).add(ico(0.06, 0).move(0, -0.32, 0)) }; }
/** Waffenständer entlang x: angelehnte Klingen, Speere, Äxte, Schild */
export function weaponRack(k: Kit, x: number, y: number, z: number, ry: number, w: number, n: number, pal: Pal, o: { glow?: string; gold?: boolean; shield?: string } = {}) {
  group(k, { x, y, z, ry }, (q) => {
    for (const e of [-1, 1]) { beam(q, [e * w / 2, 0, 0.18], [e * w / 2, 1.25, -0.06], 0.11, 0.11, pal.woodD); beam(q, [e * w / 2, 0, -0.35], [e * w / 2, 0.9, 0], 0.09, 0.09, pal.woodD); } beam(q, [-w / 2 - 0.1, 1.1, 0], [w / 2 + 0.1, 1.1, 0], 0.12, 0.12, pal.wood); beam(q, [-w / 2 - 0.1, 0.3, 0.16], [w / 2 + 0.1, 0.3, 0.16], 0.16, 0.1, pal.wood);
    for (let i = 0; i < n; i++) { const X = (((i + 0.5) / n) - 0.5) * w * 0.92, put = (p: Part, c: Paint) => q.add(p.rotX(-0.16).move(X, 0.4, 0.2), c), kind = i % 3; if (kind === 0) { const s = sword(k.rnd(1, 1.25), 0.13); put(s.blade.rotZ(Math.PI).move(0, 1.3, 0), o.glow && i === 0 ? q.glow(o.glow, 1) : pal.iron); put(s.hilt.rotZ(Math.PI).move(0, 1.3, 0), o.gold ? pal.gold : pal.woodD); } else if (kind === 1) { put(tube([[0, 0, 0], [0, 1.75, 0]], [0.035, 0.03], 4), pal.wood); put(plate([[-0.1, 1.7], [0, 1.62], [0.1, 1.7], [0, 2.15]], 0.06, 0.02), pal.iron); } else { put(tube([[0, 0, 0], [0, 1.35, 0]], [0.04, 0.035], 4), pal.wood); put(plate([[-0.03, 0.98], [0.2, 0.86], [0.34, 1.12], [0.22, 1.38], [-0.03, 1.24]], 0.07, 0.03), o.gold ? pal.gold : pal.iron); } }
    if (o.shield) shield(q, w / 2 + 0.05, 0.55, 0.32, 0.42, o.shield, pal, -0.25);
  });
}
/** Wappenschild mit Buckel, Vorderseite +z */
export function shield(k: Kit, x: number, y: number, z: number, r: number, c: string, pal: Pal, tilt = 0, rim = true) {
  const S = (q: number, d: number) => plate([[-0.8 * q, 0.85 * q], [0, q], [0.8 * q, 0.85 * q], [0.78 * q, 0], [0.45 * q, -0.75 * q], [0, -1.1 * q], [-0.45 * q, -0.75 * q], [-0.78 * q, 0]], d, 0.02); if (rim) k.add(S(r, 0.08).rotX(tilt).move(x, y, z), pal.gold); k.add(S(r * 0.86, 0.1).rotX(tilt).move(x, y, z + 0.02), { ...tinted(c, c, SURF.metal), glow: 0.05 }); k.add(ico(r * 0.24, 0).scale(1, 1, 0.6).rotX(tilt).move(x, y, z + 0.07), rim ? pal.gold : pal.iron);
}
