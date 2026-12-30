/**
 * Gebaute Ufer (Versunkenes Heiligtum, Nebelmeer): Wo Pflaster oder Planken ans Wasser stoßen, steht eine Kante aus Quadern oder Deckbalken statt eines ausgefransten Rands.
 * Reine Zierde auf der Linie, an der man ohnehin anstößt; die niedrigen Schwellen im Raum sind höchstens 7 cm hoch, man geht darüber.
 */
import { GROUND, SOLID, type RegionId } from '../../../contracts/ids';
import { ExtraDefs } from '../../props';
import { box, lathe } from '../../geo/Part';
import { contours, simplify, type BorderKit, type Contour } from './common';
import { shade } from './shapes';
import type { LevelMap } from '../../../contracts/sim';

/** Gebiete mit gebauten Ufern */
export const BUILT: ReadonlySet<RegionId> = new Set<RegionId>(['sanctum', 'mistsea']);
const PAVED = new Set<number>([GROUND.stone, GROUND.tile, GROUND.slab]);

/** Kai am tiefen Wasser: Deckplatten über einer Quaderwand, die unter den Spiegel reicht. Vorn (+Z) liegt das Land. */
ExtraDefs.bq_quay = { n: 4, build(k, v) {
  const n = 2 + (v % 2), cap = k.stone({ c: shade(k.t.stone, 0.16), topAmt: 0.2 }), wall = k.stone({ c: shade(k.t.stone, -0.12), topAmt: 0.35, y0: -1.1 }); let x = -1;
  for (let i = 0; i < n; i++) { const w = i === n - 1 ? 1 - x : (2 / n) * k.rnd(0.86, 1.14); k.block(w - 0.03, 0.24, 0.62, x + w / 2, -0.16 + k.rnd(-0.012, 0.012), k.rnd(-0.02, 0.02), cap, { bevel: 0.045, rough: 0.012, segs: 2 }); x += w; }
  k.block(2.02, 0.95, 0.42, 0, -1.08, 0, wall, { bevel: 0.05, rough: 0.02, segs: 2 });
  if (v === 3) k.add(lathe([[0.15, 0], [0.13, 0.28], [0.19, 0.34], [0.17, 0.46], [0.001, 0.5]], 9).move(0.3, 0.06, 0.02), k.metal({ c: shade(k.t.metal, -0.2) }));
} };
/** Deckkante über dem Wasser: Randbalken, darunter Bretterstirn und runde Pfähle */
ExtraDefs.bq_deck = { n: 4, build(k, v) {
  const beam = k.wood({ c: shade(k.t.wood, 0.14) }), dark = k.wood({ c: shade(k.t.wood, -0.28) }); k.block(2.04, 0.17, 0.3, 0, -0.09, 0, beam, { bevel: 0.03, rough: 0.01, segs: 2 }); k.block(2.02, 0.3, 0.1, 0, -0.42, -0.06, dark, { bevel: 0.02 });
  for (const x of v % 2 ? [-0.62, 0.5] : [-0.2]) { const h = v === 2 ? 0.42 : 0.12; k.add(lathe([[0.15, -1.5], [0.14, h - 0.06], [0.1, h], [0.001, h + 0.01]], 9, 0.05).move(x, 0, -0.17), k.wood({ c: shade(k.t.wood, -0.08), y0: -1.2 })); if (v === 2) k.add(lathe([[0.17, h - 0.26], [0.18, h - 0.2], [0.17, h - 0.14]], 9).move(x, 0, -0.17), k.wood({ c: '#cdb98a', lo: '#75643f' })); }
} };
/** Schwelle eines flachen Beckens im Raum */
ExtraDefs.bq_curb = { n: 4, build(k, v) {
  const n = 2 + (v % 3 ? 1 : 0), cap = k.stone({ c: shade(k.t.stone, 0.12), topAmt: 0.15 }); let x = -1; for (let i = 0; i < n; i++) { const w = i === n - 1 ? 1 - x : (2 / n) * k.rnd(0.85, 1.15); if (!(v === 3 && i === 1)) k.block(w - 0.035, 0.2, 0.46 * k.rnd(0.94, 1.06), x + w / 2, -0.14 + k.rnd(-0.015, 0.008), k.rnd(-0.02, 0.02), cap, { bevel: 0.035, rough: 0.01, ry: k.rnd(-0.02, 0.02) }); x += w; }
} };
/** Randbohle eines Holzbodens an Land */
ExtraDefs.bq_sill = { n: 3, build(k, v) { k.block(2.03, 0.16, 0.26, 0, -0.09, 0, k.wood({ c: shade(k.t.wood, 0.1) }), { bevel: 0.025, rough: 0.012, segs: 2 }); if (v) k.add(box(0.26, 0.05, 0.3, 0.01).move(v === 1 ? -0.7 : 0.55, 0.05, 0), k.metal({ c: shade(k.t.metal, -0.25) })); } };

/** Gerade Stücke entlang eines Zugs; `free` prüft jedes für sich */
function lay(b: BorderKit, pts: [number, number][], closed: boolean, kind: string, off: number, free: (x: number, z: number, dx: number, dz: number) => boolean) {
  const half = pts.length >> 1, line = closed && pts.length > 5 ? [...simplify(pts.slice(0, half + 1), 0.3).slice(0, -1), ...simplify([...pts.slice(half), pts[0]!], 0.3)] : simplify(pts, 0.3);
  for (let i = 0; i < line.length - 1; i++) {
    const A = line[i]!, B = line[i + 1]!, L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 0.3) continue; const dx = (B[0] - A[0]) / L, dz = (B[1] - A[1]) / L, n = Math.max(1, Math.round(L / 2)), w = L / n;
    for (let j = 0; j < n; j++) { const x = A[0] + dx * w * (j + 0.5) - dz * off, z = A[1] + dz * w * (j + 0.5) + dx * off; if (!free(x, z, dx, dz)) continue; const p = { kind, variant: b.r.int(0, 11), x, z, rot: Math.atan2(dz, -dx), y: 0, scale: (w + 0.04) / 2, sy: 1 }; if (b.jams(p)) p.variant = 0; /* ohne Poller und Pfahl passt sie unter alles */ b.c.place(p); }
  }
}
/** Kanten zum tiefen Wasser. Liefert, wo eine steht: Dort liegen keine Ufersteine. */
export function buildQuays(b: BorderKit, lines: Contour[]): (x: number, z: number) => boolean {
  const { c } = b, f = c.field, m = c.map; if (!BUILT.has(m.regionId)) return () => false; const built = new Set<number>(), key = (x: number, z: number) => Math.floor(z) * m.w + Math.floor(x);
  /** Belag auf der Landseite */ const floor = (x: number, z: number, dx: number, dz: number) => { for (const d of [0.6, 1.1]) { const X = x + dz * d, Z = z - dx * d, i = key(X, Z); if (!m.solid[i]) return m.ground[i]!; } return -1; };
  for (const line of lines) {
    const n = line.pts.length, sort = line.pts.map((p, i) => { const q = line.pts[Math.min(n - 1, i + 1)]!, o = line.pts[Math.max(0, i - 1)]!, l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1, dx = (q[0] - o[0]) / l, dz = (q[1] - o[1]) / l; if (f.fillAt(p[0] - dz * 0.8, p[1] + dx * 0.8) !== SOLID.water) return ''; const g = floor(p[0], p[1], dx, dz); return g === GROUND.wood ? 'wood' : PAVED.has(g) ? 'paved' : ''; });
    // Einzelne Ausreißer gehören zum Nachbarn, sonst zerfällt die Kante in Stummel
    for (let i = 1; i < n - 1; i++) if (sort[i] !== sort[i - 1] && sort[i - 1] === (sort[i + 1] ?? '')) sort[i] = sort[i - 1]!;
    let from = 0; for (let i = 1; i <= n; i++) if (i === n || sort[i] !== sort[from]) { const s = sort[from]! as '' | 'wood' | 'paved', run = line.pts.slice(from, Math.min(n, i + 1)); if (s && run.length > 3) { if (line.closed && from === 0 && i === n) run.push(line.pts[0]!); for (const p of run) for (let a = -1; a <= 1; a++) for (let e = -1; e <= 1; e++) built.add(key(p[0] + a, p[1] + e)); lay(b, run, line.closed && from === 0 && i === n, s === 'wood' ? 'bq_deck' : 'bq_quay', s === 'wood' ? 0.05 : 0.12, () => true); } from = i; }
  }
  return (x, z) => built.has(key(x, z));
}
/** Abstand jeder Zelle zur nächsten passenden (höchstens 60); trägt auf Wunsch deren Bodenart weiter */
export function reachOf(w: number, h: number, from: (i: number) => boolean, carry?: Uint8Array): Float32Array {
  const n = w * h, d = new Float32Array(n), f = Math.fround; for (let i = 0; i < n; i++) d[i] = from(i) ? 0 : 60;
  // Einmal vorwärts, einmal rückwärts, je Zelle Nachbarn derselben Zeile, dann der vorigen; `at` merkt sich, von wem der Wert kommt
  for (const s of [1, -1]) for (let zi = 0; zi < h; zi++) {
    const z = s > 0 ? zi : h - 1 - zi, up = zi > 0, row = z * w;
    for (let xi = 0; xi < w; xi++) {
      const x = s > 0 ? xi : w - 1 - xi, i = row + x, was = d[i]!, j = i - s * w; let v = was, at = -1, c: number; if (!was) continue;
      if (xi > 0 && (c = d[i - s]! + 1) < v) { v = f(c); at = i - s; }
      if (up) {
        if ((c = d[j]! + 1) < v) { v = f(c); at = j; }
        if (xi > 0 && (c = d[j - s]! + 1.414) < v) { v = f(c); at = j - s; }
        if (xi < w - 1 && (c = d[j + s]! + 1.414) < v) { v = f(c); at = j + s; }
      }
      if (at >= 0) { d[i] = v; if (carry) carry[i] = carry[at]!; }
    }
  }
  return d;
}
/** zweimal über die Nachbarn gemittelt */
export function soften(sd: Float32Array, w: number, h: number): Float32Array { for (let p = 0; p < 2; p++) { const o = sd.slice(); for (let z = 1; z < h - 1; z++) for (let x = 1; x < w - 1; x++) { const i = z * w + x; o[i] = (sd[i]! * 4 + (sd[i - 1]! + sd[i + 1]! + sd[i - w]! + sd[i + w]!) * 2 + sd[i - w - 1]! + sd[i - w + 1]! + sd[i + w - 1]! + sd[i + w + 1]!) / 16; } sd = o; } return sd; }
/** Abstand zur Grenze einer Zellmenge, >0 innen */
export const signed = ({ w, h }: Pick<LevelMap, 'w' | 'h'>, inside: (i: number) => boolean): Float32Array => { const a = reachOf(w, h, (i) => !inside(i)), e = reachOf(w, h, inside); return soften(a.map((v, i) => (v > 0 ? v - 0.5 : 0.5 - e[i]!)), w, h); };
/** Schwellen im Raum: flaches Becken neben Pflaster, Holzboden neben allem anderen */
export function buildSills(b: BorderKit) {
  const { c } = b, m = c.map, f = c.field; if (!BUILT.has(m.regionId)) return; const at = (x: number, z: number) => m.ground[Math.floor(z) * m.w + Math.floor(x)]!, inner = (x: number, z: number) => f.sdAt(x, z) < -0.35, open = (x: number, z: number) => inner(x, z) && b.keep.free(x, z, 0);
  /** Grenze einer Zellmenge als geglätteter Zug */ const border = (inside: (i: number) => boolean) => contours({ ...c, field: { ...f, sd: signed(m, inside) } }, 0);
  for (const line of border((i) => m.ground[i] === GROUND.shallow || (!!m.solid[i] && f.near[i] === SOLID.water))) lay(b, line.pts, line.closed, 'bq_curb', 0, (x, z, dx, dz) => open(x, z) && PAVED.has(at(x + dz * 0.9, z - dx * 0.9)) && at(x - dz * 0.9, z + dx * 0.9) === GROUND.shallow);
  for (const line of border((i) => m.ground[i] === GROUND.wood && !m.solid[i])) lay(b, line.pts, line.closed, 'bq_sill', 0, (x, z, dx, dz) => open(x, z) && inner(x + dz * 0.7, z - dx * 0.7) && at(x - dz * 0.9, z + dx * 0.9) === GROUND.wood && at(x + dz * 0.9, z - dx * 0.9) !== GROUND.wood);
}
