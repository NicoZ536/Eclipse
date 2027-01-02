/** Maße aus dem Netz einer Figur: Umfang des Kopfs und Länge des hinteren Waffenendes. So weichen Arme und Stäbe jedem Körper aus, ohne dass jemand Zahlen pflegt. */
import type { FigureModel } from '../model';
import { B } from '../core/rig';
import { finishSteps, type Steps } from '../core/tables';

export interface Bulk { /** umhüllende Kapsel dessen, was jede Hand hält: Anfang, Ende und Halbmesser entlang +Z (m) */ spanR?: Float64Array; spanL?: Float64Array; /** Held, Begleiter oder Bewohner: Rüstung und Röcke zählen voll, und ihr Gerät liegt mit seiner ganzen Breite auf dem Boden */ folk?: boolean; /** Mitte des Kopfs im Raum seines Knochens */ x: number; y: number; z: number; /** Halbmesser samt halber Armdicke; 0 = kein Kopf */ r: number; /** was eine große Hand über den Arm hinausragt */ fist: number; /** so weit ragt die rechte Waffe hinter die Hand (m) */ tail: number; /** halbe Breite ihres Kopfs: so hoch ruht sie liegend auf */ wide: number;
  /** Leib als Kapseln (erster und letzter Knochen, Halbmesser), damit weder Hand noch Waffe hindurchgehen; fehlt bei Helden, Begleitern und Bewohnern */ body?: Float64Array;
  /** äußerste Punkte dessen, was die Hand hält, gemessen vom Griff (x, y, z) */ ends: { R: Float64Array; L: Float64Array }; /** dasselbe rundum und fein, erst bei Bedarf ermittelt: für Sperriges, das flach liegen soll (flat.ts) */ hull?(right: boolean): Float64Array }
const known = new WeakMap<object, Bulk>();
export const bulkOf = (m: FigureModel): Bulk => known.get(m.geometry) ?? finishSteps(bulkSteps(m));
/** schon gemessen? */ export const bulkKnown = (m: FigureModel): boolean => known.has(m.geometry);
/** Dasselbe in Schritten: Am Stück hielt es beim Vorbauen ein Bild 5 bis 18 ms an (WebKit) */
export function* bulkSteps(m: FigureModel): Steps<Bulk> {
  const g = m.geometry, had = known.get(g); if (had) return had; const o: Bulk = { x: 0, y: 0, z: 0, r: 0, fist: 0, tail: 0, wide: 0, ends: { R: new Float64Array(0), L: new Float64Array(0) } }, done = () => { const first = known.get(g); if (first) return first; known.set(g, o); return o; }; /* ein anderer kann dazwischen fertig geworden sein */
  const P = g.getAttribute('position')?.array, J = g.getAttribute('skinIndex')?.array, w = g.getAttribute('skinIndex')?.itemSize ?? 1, rest = m.rig.pos; if (!P || !J || m.rig.kind === 'quad') return done();
  const R = endsOf(P, J, w, m, B.wpnR); yield; o.ends = { R, L: endsOf(P, J, w, m, B.wpnL) }; yield; o.hull = new Held(m, P, J, w).hull; o.spanR = spanOf(o.ends.R); o.spanL = spanOf(o.ends.L); if (!m.key.startsWith('film_')) { o.folk = /^(npc_|c_|guardian|shade\b|shade\||arcanist|soulcaller)/.test(m.key); o.body = capsulesOf(P, J, w, rest, m.opts?.skirt ?? 0, o.folk, m.key.startsWith('npc_') ? 0.75 : 0.6); yield; }
  const ax: number[][] = [[], [], []], side: number[] = [], hand: number[] = []; let back = 0;
  for (let i = 0, n = P.length / 3; i < n; i++) { const b = J[i * w]!; if (b === B.head) for (let k = 0; k < 3; k++) ax[k]!.push(P[i * 3 + k]! - rest[b * 3 + k]!); else if (b === B.handL) hand.push(Math.hypot(P[i * 3]! - rest[b * 3]!, P[i * 3 + 1]! - rest[b * 3 + 1]!, P[i * 3 + 2]! - rest[b * 3 + 2]!)); else if (b === B.wpnR) { const z = P[i * 3 + 2]! - rest[b * 3 + 2]!; back = Math.min(back, z); if (z > 0.2) side.push(Math.max(Math.abs(P[i * 3]! - rest[b * 3]!), Math.abs(P[i * 3 + 1]! - rest[b * 3 + 1]!))); } }
  yield; if (hand.length) { hand.sort((a, b) => a - b); o.fist = Math.max(0, hand[Math.floor(hand.length * 0.7)]! * 0.7 - (0.04 * (m.rig.body.armU + m.rig.body.armL)) / 0.56); }
  o.tail = -back; if (side.length) { side.sort((a, b) => a - b); o.wide = Math.min(0.3, side[Math.floor(side.length * 0.9)]!); } const n = ax[0]!.length; if (n < 12) return done();
  const [x, y, z] = ax.map((l) => { l.sort((a, b) => a - b); const lo = l[Math.floor(n * 0.1)]!, hi = l[Math.floor(n * 0.9)]!; return [(lo + hi) / 2, (hi - lo) / 2] as const; }); // Hörner und Zacken zählen nicht
  o.x = x![0]; o.y = y![0]; o.z = z![0]; o.r = (x![1] + y![1] + z![1]) / 3 + 0.04 * (m.rig.body.armU + m.rig.body.armL) / 0.56; return done();
}

/** Richtungen, in denen ein Gegenstand am weitesten reichen kann */
const WAYS = [[0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0.6, 0.6, 0.5], [-0.6, 0.6, 0.5], [0.6, -0.6, 0.5], [-0.6, -0.6, 0.5]] as const;
const ROUND_WAYS = [-1, -0.45, -0.15, 0, 0.15, 0.45, 1].flatMap((z) => Array.from({ length: 12 }, (_, i) => [Math.cos((i * Math.PI) / 6), Math.sin((i * Math.PI) / 6), z] as const));
function endsOf(P: ArrayLike<number>, J: ArrayLike<number>, w: number, m: FigureModel, bone: number, alone = false, ways: readonly (readonly [number, number, number])[] = WAYS): Float64Array {
  const { pos: rest, parent, chains } = m.rig, height = m.height, on = new Set([bone]); if (!alone) parent.forEach((p, i) => { if (on.has(p) && !chains.some((c) => i >= c.first && i < c.first + c.count)) on.add(i); }); // starre Teile zählen mit, Ketten und Tücher hängen frei
  const best = ways.map(() => ({ d: alone ? 0 : 0.05 * height, i: -1 })), at = (i: number, k: number) => P[i * 3 + k]! - rest[bone * 3 + k]!;
  const held = Uint8Array.from({ length: Math.max(256, parent.length) }, (_, i) => (on.has(i) ? 1 : 0));
  for (let i = 0, n = P.length / 3; i < n; i++) if (held[J[i * w]!]) { const x = at(i, 0), y = at(i, 1), z = at(i, 2); for (let k = 0; k < ways.length; k++) { const v = ways[k]!, d = x * v[0] + y * v[1] + z * v[2], b = best[k]!; if (d > b.d) { b.d = d; b.i = i; } } }
  return Float64Array.from([...new Set(best.map((b) => b.i))].filter((i) => i >= 0).flatMap((i) => [at(i, 0), at(i, 1), at(i, 2)]));
}
export interface Hanging { bone: number; points: Float64Array }
/** Was frei an der Figur hängt (`opts.hang`), mit den äußersten Punkten seines Netzes */
export function hanging(m: FigureModel): readonly Hanging[] { let l = hangs.get(m.geometry); if (!l) hangs.set(m.geometry, (l = hangingOf(m))); return l; }
/**
 * Punkte dessen, was in den Händen liegt, mit eigenen Feldern: Sonst hielte jede Figur ihr ganzes Netz fest. Eine Klasse, denn eine kleine Funktion setzt der Bau an der Aufrufstelle ein,
 * und dann hängt das Netz wieder am gemeinsamen Rahmen (35 MB nach allen Gebieten, nur im ausgelieferten Spiel).
 */
class Held {
  private readonly P: Float32Array; private readonly J: Uint8Array; private readonly fine: Partial<Record<'R' | 'L', Float64Array>> = {};
  readonly hull = (right: boolean): Float64Array => (this.fine[right ? 'R' : 'L'] ??= endsOf(this.P, this.J, 1, this.m, right ? B.wpnR : B.wpnL, false, ROUND_WAYS));
  constructor(private readonly m: FigureModel, P: ArrayLike<number>, J: ArrayLike<number>, w: number) {
    const held = new Set<number>([B.wpnR, B.wpnL]), at: number[] = []; m.rig.parent.forEach((p, i) => { if (held.has(p)) held.add(i); }); for (let i = 0, n = P.length / 3; i < n; i++) if (held.has(J[i * w]!)) at.push(i);
    this.P = new Float32Array(at.length * 3); this.J = new Uint8Array(at.length); at.forEach((v, i) => { this.J[i] = J[v * w]!; for (let k = 0; k < 3; k++) this.P[i * 3 + k] = P[v * 3 + k]!; });
  }
}
/** je Netz einmal gemessen: Jede weitere Figur weckte sonst das ruhende Netz (core/rest.ts) */ const hangs = new WeakMap<object, readonly Hanging[]>();
function hangingOf(m: FigureModel): Hanging[] {
  const P = m.geometry.getAttribute('position')?.array, J = m.geometry.getAttribute('skinIndex')?.array, w = m.geometry.getAttribute('skinIndex')?.itemSize ?? 1; if (!P || !J) return [];
  return (m.opts?.hang ?? []).flatMap((name) => { const bone = m.rig.names.indexOf(name); return bone < 0 ? [] : [{ bone, points: endsOf(P, J, w, m, bone, true) }]; });
}
/** Halbmesser gelten auf volle 5 mm: Sonst kippte schon ein um 0,1 mm verschobener Saumpunkt einen ganzen Schwung (`weaponOut` in biped.ts) */ const GRAIN = 0.005;
/** Glieder und Rumpf: Halbmesser = mittlerer Abstand der Haut vom Knochen */
function capsulesOf(P: ArrayLike<number>, J: ArrayLike<number>, w: number, rest: readonly number[], /** Halbmesser eines weiten Rocks an den Unterschenkeln */ skirt: number, /** Leute tragen dicke Röcke und Harnische: Ihre Maße gelten voll */ full: boolean, share: number): Float64Array {
  const out: number[] = [];
  for (const [a, b, of] of [[B.legL, B.shinL, [B.legL]], [B.legR, B.shinR, [B.legR]], [B.shinL, B.footL, [B.shinL]], [B.shinR, B.footR, [B.shinR]], [B.hips, B.neck, [B.hips, B.spine, B.chest]]] as const) {
    const A = [0, 1, 2].map((k) => rest[a * 3 + k]!), D = [0, 1, 2].map((k) => rest[b * 3 + k]! - A[k]!), l2 = D[0]! ** 2 + D[1]! ** 2 + D[2]! ** 2, far: number[] = [];
    for (let i = 0, n = P.length / 3; i < n; i++) { if (!(of as readonly number[]).includes(J[i * w]!)) continue; const x = P[i * 3]! - A[0]!, y = P[i * 3 + 1]! - A[1]!, z = P[i * 3 + 2]! - A[2]!, t = (x * D[0]! + y * D[1]! + z * D[2]!) / l2; if (t < 0 || t > 1) continue; far.push(Math.hypot(x - D[0]! * t, y - D[1]! * t, z - D[2]! * t)); }
    if (far.length < 6) { if (!skirt || a === B.hips) continue; far.push(0); } far.sort((x, y) => x - y); const r = full ? far[Math.floor(far.length * share)]! : far[Math.floor(far.length * 0.4)]! * 0.9;
    out.push(a, b, Math.max(Math.ceil(r / GRAIN) * GRAIN, a === B.shinL || a === B.shinR ? skirt : a === B.hips ? 0 : 0.6 * skirt));
  }
  return Float64Array.from(out);
}

function spanOf(E: Float64Array): Float64Array { let lo = 0, hi = 0, wide = 0; for (let i = 0; i < E.length; i += 3) { lo = Math.min(lo, E[i + 2]!); hi = Math.max(hi, E[i + 2]!); wide = Math.max(wide, Math.hypot(E[i]!, E[i + 1]!)); } return Float64Array.of(lo, hi, wide); }

/** Welche Hand nichts hält: Am Waffenknochen dieser Seite hängt keine Fläche. */
export interface Empty { R: boolean; L: boolean }
const bare = new WeakMap<object, Empty>();
export function emptyHands(m: FigureModel): Empty {
  const g = m.geometry; let o = bare.get(g); if (o) return o; bare.set(g, (o = { R: true, L: true })); const J = g.getAttribute('skinIndex'); if (!J || m.rig.kind === 'quad') return o;
  const right = new Set<number>([B.wpnR]), left = new Set<number>([B.wpnL]); m.rig.parent.forEach((p, i) => { if (right.has(p)) right.add(i); if (left.has(p)) left.add(i); }); // was am Waffenknochen hängt, zählt mit (Sehne, schwebende Kugel)
  for (let i = 0; i < J.count && (o.R || o.L); i++) { const b = J.getX(i); if (right.has(b)) o.R = false; else if (left.has(b)) o.L = false; }
  return o;
}
