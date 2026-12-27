/**
 * Schließt die Hände der umgewandelten Figuren. Der Generator liefert flach ausgestreckte Hände; ein Stiel läge nur daran, und leere Hände wirkten wie Paddel.
 * Um einen Griff schließen sich die Finger zur Faust, leere Hände krümmen sich locker. Der Griffpunkt (Waffenknochen) kommt in die Mitte der Faust.
 * Gemessen wird an der feinsten Datei einer Figur, verformt werden alle ihre Dateien gleich.
 */
import { Quaternion, Vector3 } from 'three';
import { FIELDS, type Grip, type MeshData, type ModelHead } from '../../src/render/imported/format';

export type { Grip };
/** Eine vermessene Hand in der Ruhelage; Achsen: `a` vom Gelenk zu den Fingern, `n` zur Handfläche, Daumen und Waffe entlang +Z */
export interface Hand {
  side: 'L' | 'R'; grip: Grip; at: Vector3; a: Vector3; n: Vector3; t: Vector3; /** Drehung um den Unterarm, die den Daumen nach vorn bringt */ twist: Quaternion;
  /** Länge ab dem Gelenk, halbe Dicke, Mittellinie quer dazu */ length: number; half: number; line: number[]; /** ab hier quer gemessen ist es der Daumen */ thumb: number; /** Halbmesser der Krümmung */ round: number; /** Beginn der Finger */ from: number; /** größter Winkel */ most: number; elbow: Vector3;
}
/** Halbmesser eines Griffs (m) */ const BAR = 0.017;
const V = (p: ArrayLike<number>, i = 0) => new Vector3(p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!);
const rank = (l: number[], k: number) => l.sort((x, y) => x - y)[Math.min(l.length - 1, Math.floor(l.length * k))]!;

/** Anteil eines Knochens je Ort */
export function share(d: MeshData, bone: string): Float32Array {
  const hand = d.bones!.indexOf(bone), out = new Float32Array(d.places); if (hand < 0) return out;
  for (let v = 0; v < d.n; v++) { let w = 0; for (let k = 0; k < 4; k++) if (d.skinIndex[v * 4 + k] === hand) w += d.skinWeight[v * 4 + k]!; out[d.place[v]!] = w; }
  return out;
}
const spots = (d: MeshData): Float32Array => { const P = new Float32Array(d.places * 3); for (let v = 0; v < d.n; v++) P.set(d.position.subarray(v * 3, v * 3 + 3), d.place[v]! * 3); return P; };

/** Breite Achse einer Punktwolke quer zu `a` und das Verhältnis der dünnen zur breiten Ausdehnung */
function across2(l: readonly Vector3[], a: Vector3): { wide: Vector3; ratio: number } {
  const u = new Vector3(0, 0, 1).addScaledVector(a, -a.z).normalize(), v = new Vector3().crossVectors(a, u), x = l.map((p) => p.dot(u)), y = l.map((p) => p.dot(v)), n = l.length || 1, mx = x.reduce((s, q) => s + q, 0) / n, my = y.reduce((s, q) => s + q, 0) / n;
  let xx = 0, xy = 0, yy = 0; for (let i = 0; i < l.length; i++) { const p = x[i]! - mx, q = y[i]! - my; xx += p * p; xy += p * q; yy += q * q; }
  const turn = 0.5 * Math.atan2(2 * xy, xx - yy), mean = (xx + yy) / 2, d = Math.hypot((xx - yy) / 2, xy);
  return { wide: u.multiplyScalar(Math.cos(turn)).addScaledVector(v, Math.sin(turn)).normalize(), ratio: Math.sqrt(Math.max(0, mean - d) / Math.max(1e-12, mean + d)) };
}
/** Vermisst eine Hand; liefert einen Grund, wenn sie nicht zu schließen ist (Klaue, Stumpf, schon eine Faust). `at` = Gelenk, `from` = Ellbogen */
export function measureHand(d: MeshData, side: 'L' | 'R', grip: Grip, wrist: ArrayLike<number>, elbow: ArrayLike<number>): Hand | string {
  const P = spots(d), w = share(d, 'hand' + side), at = V(wrist), arm = at.clone().sub(V(elbow)).normalize(), l: Vector3[] = [];
  for (let o = 0; o < d.places; o++) if (w[o]! > 0.6) { const p = V(P, o).sub(at); if (p.dot(arm) > 0.015) l.push(p); }
  if (l.length < 12) return `nur ${l.length} Orte`;
  // Achse der Hand: vom Gelenk zur Mitte des äußeren Drittels
  const reach = rank(l.map((p) => p.dot(arm)), 0.97), tip = new Vector3(); let n = 0; for (const p of l) if (p.dot(arm) > reach * 0.72) { tip.add(p); n++; } if (!n) return 'keine Finger';
  const a = tip.divideScalar(n).normalize(); if (a.dot(arm) < 0.6) return 'Finger schon abgewinkelt';
  const length = rank(l.map((p) => p.dot(a)), 0.98); const fore = V(wrist).distanceTo(V(elbow)); if (length < 0.075 || length > fore * 1.7) return `Länge ${length.toFixed(2)} m bei ${fore.toFixed(2)} m Unterarm`;
  // Quer dazu: breite Achse (Daumen) und dünne (Handfläche)
  const flat = l.filter((p) => p.dot(a) > length * 0.3), { wide: t, ratio } = across2(flat, a), forward = new Vector3(0, 0, 1).addScaledVector(a, -a.z).normalize(); if (ratio > 0.86) return `so dick wie breit (${ratio.toFixed(2)})`;
  if (t.z < 0) t.negate();
  if (t.angleTo(forward) > 1.1) { // Handrücken nach vorn oder hinten: Vorn ist, wo der Daumen über die Finger hinaussteht
    const over = (sign: number) => rank(l.filter((p) => p.dot(a) > length * 0.2 && p.dot(a) < length * 0.62).map((p) => p.dot(t) * sign), 0.97) - rank(l.filter((p) => p.dot(a) > length * 0.78).map((p) => p.dot(t) * sign), 0.95);
    if (over(-1) > over(1)) t.negate();
  }
  const twist = new Quaternion().setFromUnitVectors(t, forward), inward = new Vector3().crossVectors(a, forward); if (inward.x * (side === 'L' ? 1 : -1) > 0) inward.negate(); // Handfläche zum Leib
  // Mittellinie: Manche Hand ist schon leicht gekrümmt; sie wird erst gestreckt, dann geschlossen
  const turned = l.map((p) => p.clone().applyQuaternion(twist)), front = rank(turned.filter((p) => p.dot(a) > length * 0.78).map((p) => p.dot(forward)), 0.95), line: number[] = [], thick: number[] = [];
  for (let i = 0; i < BINS; i++) { const c = turned.filter((p) => Math.abs(p.dot(a) / length - (i + 0.5) / BINS) < 0.9 / BINS && p.dot(forward) <= front + 0.004).map((p) => p.dot(inward)); if (c.length < 3) { line.push(NaN); continue; } line.push((rank(c, 0.08) + rank(c, 0.92)) / 2); thick.push((rank(c, 0.92) - rank(c, 0.08)) / 2); }
  let known = line.find((x) => !Number.isNaN(x)); if (known === undefined || !thick.length) return 'keine Dicke'; for (let i = 0; i < BINS; i++) if (Number.isNaN(line[i]!)) line[i] = known; else known = line[i]!;
  const half = Math.max(0.006, rank(thick, 0.5)); if (half > length * 0.34) return `dick (${half.toFixed(3)} auf ${length.toFixed(2)} m)`; const fall = (line[BINS - 1]! - line[2]!) / length; if (Math.abs(fall) > 0.75) return `stark gekrümmt (${fall.toFixed(2)})`;
  const fist = grip === 'fist', round = fist ? Math.max(BAR, length * 0.08) + Math.min(half, half * 0.55 + 0.009) : length * 0.62;
  return { side, grip, at, a, n: inward, t: forward, twist, length, half, line, thumb: front + 0.004, round, from: length * (fist ? 0.4 : 0.34), most: fist ? 3.75 : 1.05, elbow: V(elbow) };
}
const BINS = 8;
/** Mitte der Hand an der Stelle `s` */
function middle(h: Hand, s: number): number { const x = Math.min(BINS - 1, Math.max(0, (s / h.length) * BINS - 0.5)), i = Math.min(BINS - 2, Math.floor(x)); return h.line[i]! + (h.line[i + 1]! - h.line[i]!) * (x - i); }
/** Mitte des Griffs in der Ruhelage: Dort sitzt der Waffenknochen */
export function gripPoint(h: Hand): Vector3 { return h.at.clone().addScaledVector(h.a, h.from).addScaledVector(h.n, middle(h, h.from) + h.round); }

/** Neue Lage eines Orts der Hand */
export function curl(h: Hand, p: Vector3): Vector3 {
  const q = p.clone().sub(h.at); q.applyQuaternion(h.twist);
  let s = q.dot(h.a), n = q.dot(h.n), t = q.dot(h.t); const { from, round, length } = h, mid = middle(h, from); n += mid - middle(h, Math.max(s, from));
  if (t > h.thumb && s < length * 0.85) { // Daumen: legt sich von vorn über die Finger
    const over = t - h.thumb, turn = Math.min(1, over / 0.02) * (h.grip === 'fist' ? 1.15 : 0.35), c = Math.cos(turn), d = Math.sin(turn);
    n += over * d + (h.grip === 'fist' ? Math.min(over, 0.02) * 0.4 : 0); t = h.thumb + over * c; if (h.grip === 'fist') s = Math.min(s, from + 0.01 + (s - from) * 0.35);
  } else if (s > from) { // Finger: um den Griff
    const arc = s - from, angle = Math.min(h.most, arc / round), rest = arc - angle * round, r = Math.max(BAR * 0.8, round - (n - mid)), c = Math.cos(angle), d = Math.sin(angle);
    s = from + d * r + rest * c; n = mid + round - c * r + rest * d;
  }
  return h.at.clone().addScaledVector(h.a, s).addScaledVector(h.n, n).addScaledVector(h.t, t);
}
/** Datei mit geschlossenen Händen: neue Lagen, Griffpunkte im Kopf, dazu der Vermerk, dass es geschehen ist */
export function withHands(file: Uint8Array, d: MeshData, hands: readonly Hand[], done: Record<string, Grip | 'flat'>): Uint8Array {
  const P = spots(d);
  for (const h of hands) {
    const w = share(d, 'hand' + h.side), fore = share(d, 'fore' + h.side), arm = h.at.clone().sub(h.elbow), long = arm.length(); arm.normalize();
    for (let o = 0; o < d.places; o++) { // der Unterarm dreht sich zum Handgelenk hin mit, wie Elle und Speiche
      const own = w[o]!, down = fore[o]!; if (own + down <= 0.01) continue; const p = V(P, o), to = curl(h, p), s = Math.min(1, Math.max(0, p.clone().sub(h.elbow).dot(arm) / long)), q = p.clone().sub(h.elbow).applyQuaternion(new Quaternion().slerp(h.twist, s * s * (3 - 2 * s))).add(h.elbow);
      new Vector3().addScaledVector(p, Math.max(0, 1 - own - down)).addScaledVector(to, own).addScaledVector(q, down).toArray(P, o * 3);
    }
  }
  const view = new DataView(file.buffer, file.byteOffset, file.byteLength), size = view.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(file.subarray(8, 8 + size))) as ModelHead, fit = (head.fit ??= { bones: [], pos: [] });
  head.hands = done; for (const h of hands) { if (h.grip !== 'fist' || d.bones!.includes('wpn' + h.side)) continue; const name = 'wpn' + h.side, at = fit.bones.indexOf(name), slot = at < 0 ? fit.bones.push(name) - 1 : at; gripPoint(h).toArray().forEach((x, k) => { fit.pos[slot * 3 + k] = Math.round(x * 1e5) / 1e5; }); }
  const bytes: number[] = [], unsigned = (v: number) => { while (v >= 128) { bytes.push((v % 128) + 128); v = Math.floor(v / 128); } bytes.push(v); };
  for (let k = 0; k < 3; k++) { let was = 0; for (let o = 0; o < d.places; o++) { const q = Math.round((P[o * 3 + k]! - head.origin[k]!) / head.step), by = q - was; unsigned(by < 0 ? -2 * by - 1 : 2 * by); was = q; } }
  let text = new TextEncoder().encode(JSON.stringify(head)); const parts: Uint8Array[] = [], start = new Uint8Array(8); start.set(file.subarray(0, 4)); new DataView(start.buffer).setUint32(4, text.length, true); parts.push(start, text); let at = 8 + size;
  for (const name of FIELDS) { const n = view.getUint32(at, true), body = name === 'position' ? Uint8Array.from(bytes) : file.subarray(at + 4, at + 4 + n), l = new Uint8Array(4); new DataView(l.buffer).setUint32(0, body.length, true); parts.push(l, body); at += 4 + n; }
  const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0)); let to = 0; for (const p of parts) { out.set(p, to); to += p.length; } return out;
}
