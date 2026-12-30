/** Bearbeitbares Netz: Punkte einmal je Stelle, Ecken je Dreieck mit eigener Farbe und eigenem Muster. Jeder Arbeitsschritt ist eine feste Rechnung, damit dasselbe Rezept überall dasselbe Netz ergibt. */
import { washColor } from '../../../render/geo/Geo';
import { noise3 } from '../../../render/core/noise';
import { type Bend, type Op, type V3, unpack } from '../../shape/objects';
import { type Mesh, airy, boxOf, cloneMesh, emptyMesh, layMatrix, middle, points, through, weld } from './mesh';

/** Farbe 4, Material 4, Bewegung 4, Stoff 1 */ const WIDE = 13;
/** Mehr Dreiecke lässt kein Schritt entstehen */ export const MOST = 40_000;
const sub = (a: readonly number[], b: readonly number[]): V3 => [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!], cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a: V3) => Math.hypot(a[0], a[1], a[2]), unit = (a: V3): V3 => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, plus = (a: readonly number[], b: readonly number[], k = 1): V3 => [a[0]! + b[0]! * k, a[1]! + b[1]! * k, a[2]! + b[2]! * k];
const edge = (a: number, b: number) => (a < b ? a * 1e6 + b : b * 1e6 + a);
/** Ab diesem Winkel gilt eine Kante als hart */ const HARD = Math.cos((25 * Math.PI) / 180);

export class Body {
  /** Lagen der Punkte */ P: number[] = []; /** je Ecke: Punkt, Richtungsgruppe, Aussehen */ pt: number[] = []; ng: number[] = []; at: number[] = []; /** Muster je Ecke */ uv: number[] = []; /** Richtungen der Gruppen */ N: number[] = []; /** Vorzeichen: manche Netze zeigen absichtlich anders */ S: number[] = []; A: number[] = [];
  static from(m: Mesh): Body {
    const b = new Body(), w = weld(m), groups = new Map<string, number>(), looks = new Map<string, number>(); b.P = w.at;
    const ng = new Uint32Array(w.of.length), at = new Uint32Array(w.of.length);
    for (let i = 0; i < w.of.length; i++) {
      const n = [m.nor[i * 3]!, m.nor[i * 3 + 1]!, m.nor[i * 3 + 2]!], k = `${w.of[i]}|${n.map((x) => Math.round(x * 60)).join()}`; let g = groups.get(k); if (g === undefined) { groups.set(k, (g = b.N.length / 3)); b.N.push(...n); } ng[i] = g;
      const a = [...m.col.subarray(i * 4, i * 4 + 4), ...m.mat.subarray(i * 4, i * 4 + 4), ...m.mov.subarray(i * 4, i * 4 + 4), m.tone[i]!], q = a.join(); let l = looks.get(q); if (l === undefined) { looks.set(q, (l = b.A.length / WIDE)); b.A.push(...a); } at[i] = l;
    }
    for (const v of m.idx) { b.pt.push(w.of[v]!); b.ng.push(ng[v]!); b.at.push(at[v]!); b.uv.push(m.uv[v * 2]!, m.uv[v * 2 + 1]!); }
    const sum = b.sums(); b.S = Array.from({ length: b.N.length / 3 }, (_, g) => (sum[g * 3]! * b.N[g * 3]! + sum[g * 3 + 1]! * b.N[g * 3 + 1]! + sum[g * 3 + 2]! * b.N[g * 3 + 2]! < 0 ? -1 : 1)); return b;
  }
  get faces() { return this.pt.length / 3; } get points() { return this.P.length / 3; }
  p(i: number): V3 { return [this.P[i * 3]!, this.P[i * 3 + 1]!, this.P[i * 3 + 2]!]; }
  put(i: number, v: readonly number[]) { this.P[i * 3] = v[0]!; this.P[i * 3 + 1] = v[1]!; this.P[i * 3 + 2] = v[2]!; }
  add(v: readonly number[]): number { this.P.push(v[0]!, v[1]!, v[2]!); return this.P.length / 3 - 1; }
  /** Fläche mal Richtung */ normal(f: number): V3 { const a = this.p(this.pt[f * 3]!), b = this.p(this.pt[f * 3 + 1]!), c = this.p(this.pt[f * 3 + 2]!); return cross(sub(b, a), sub(c, a)); }
  middle(f: number): V3 { return [0, 1, 2].map((k) => (this.P[this.pt[f * 3]! * 3 + k]! + this.P[this.pt[f * 3 + 1]! * 3 + k]! + this.P[this.pt[f * 3 + 2]! * 3 + k]!) / 3) as V3; }
  /** Schwebt dieses Dreieck (Rauch, Funken)? Dann fassen es Werkzeuge nicht an. */ loose(f: number) { return airy(Math.round(this.A[this.at[f * 3]! * WIDE + 8]! * 255)); }
  private group(n: V3 = [0, 1, 0]): number { this.N.push(...n); this.S.push(1); return this.N.length / 3 - 1; }
  private face(p: [number, number, number], like: number, g: number | [number, number, number], uv: number[]) { for (let c = 0; c < 3; c++) { this.pt.push(p[c]!); this.ng.push(typeof g === 'number' ? g : g[c]!); this.at.push(this.at[like]!); this.uv.push(uv[c * 2]!, uv[c * 2 + 1]!); } }
  private sums(): Float64Array { const s = new Float64Array(this.N.length); for (let f = 0; f < this.faces; f++) { const n = this.normal(f); for (let c = 0; c < 3; c++) { const g = this.ng[f * 3 + c]! * 3; s[g]! += n[0]; s[g + 1]! += n[1]; s[g + 2]! += n[2]; } } return s; }
  /** Richtungen aller Flächen neu, die einen dieser Punkte berühren; ohne Angabe alle */
  renew(moved?: ReadonlySet<number>): void {
    const hit = new Set<number>(); for (let f = 0; f < this.faces; f++) { if (this.loose(f) || (moved && ![0, 1, 2].some((c) => moved.has(this.pt[f * 3 + c]!)))) continue; for (let c = 0; c < 3; c++) hit.add(this.ng[f * 3 + c]!); }
    const s = this.sums(); for (const g of hit) { const n: V3 = [s[g * 3]!, s[g * 3 + 1]!, s[g * 3 + 2]!]; if (len(n) < 1e-14) continue; const u = unit(n), k = this.S[g] ?? 1; this.N[g * 3] = u[0] * k; this.N[g * 3 + 1] = u[1] * k; this.N[g * 3 + 2] = u[2] * k; }
  }
  /** Kante → die zwei (oder mehr) anliegenden Dreiecke */
  edges(): Map<number, number[]> { const m = new Map<number, number[]>(); for (let f = 0; f < this.faces; f++) for (let c = 0; c < 3; c++) { const k = edge(this.pt[f * 3 + c]!, this.pt[f * 3 + ((c + 1) % 3)]!), l = m.get(k); if (l) l.push(f); else m.set(k, [f]); } return m; }
  /** Harte Kanten als Punktpaare: Knicke und offene Ränder */
  hard(): [number, number][] { const out: [number, number][] = []; for (const [k, l] of this.edges()) { if (this.loose(l[0]!)) continue; if (l.length === 2 && dot(unit(this.normal(l[0]!)), unit(this.normal(l[1]!))) > HARD) continue; out.push([Math.floor(k / 1e6), k % 1e6]); } return out; }
  /** Zusammenhängende ebene Fläche um ein Dreieck: das, was man als eine Fläche sieht */
  plane(f: number): number[] { const e = this.edges(), n = unit(this.normal(f)), seen = new Set([f]), todo = [f]; while (todo.length) { const g = todo.pop()!; for (let c = 0; c < 3; c++) for (const q of e.get(edge(this.pt[g * 3 + c]!, this.pt[g * 3 + ((c + 1) % 3)]!)) ?? []) if (!seen.has(q) && dot(unit(this.normal(q)), n) > 0.996) { seen.add(q); todo.push(q); } } return [...seen]; }

  private blend(a: number, b: number): number { if (a === b) return a; const i = this.A.length / WIDE; for (let k = 0; k < WIDE; k++) this.A.push(k >= 8 || k === 6 ? this.A[a * WIDE + k]! : (this.A[a * WIDE + k]! + this.A[b * WIDE + k]!) / 2); return i; }
  /** Teilt jede Kante, die `want` nennt, in der Mitte; Nachbarn teilen mit, so reißt nichts auf. */
  split(want: (a: number, b: number) => boolean): boolean {
    if (this.faces > MOST) return false; const mid = new Map<number, number>(), groups = new Map<string, number>(), mixes = new Map<string, number>(), n = this.faces; for (let f = 0; f < n; f++) { if (this.loose(f)) continue; for (let c = 0; c < 3; c++) { const a = this.pt[f * 3 + c]!, b = this.pt[f * 3 + ((c + 1) % 3)]!, k = edge(a, b); if (!mid.has(k) && want(a, b)) { const p = this.p(a), q = this.p(b); mid.set(k, this.add([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2])); } } }
    if (!mid.size) return false; type Corner = { pt: number; ng: number; at: number; u: number; v: number }; const old = { pt: this.pt, ng: this.ng, at: this.at, uv: this.uv }; this.pt = []; this.ng = []; this.at = []; this.uv = [];
    const corner = (i: number): Corner => ({ pt: old.pt[i]!, ng: old.ng[i]!, at: old.at[i]!, u: old.uv[i * 2]!, v: old.uv[i * 2 + 1]! }), out = (...l: Corner[]) => { for (const c of l) { this.pt.push(c.pt); this.ng.push(c.ng); this.at.push(c.at); this.uv.push(c.u, c.v); } };
    const half = (a: Corner, b: Corner): Corner => { const m = mid.get(edge(a.pt, b.pt))!, lo = Math.min(a.ng, b.ng), hi = Math.max(a.ng, b.ng), gk = `${m}|${lo}|${hi}`; let g = groups.get(gk); if (g === undefined) { const x = unit([this.N[lo * 3]! + this.N[hi * 3]!, this.N[lo * 3 + 1]! + this.N[hi * 3 + 1]!, this.N[lo * 3 + 2]! + this.N[hi * 3 + 2]!]); groups.set(gk, (g = this.group(x))); this.S[g] = this.S[lo] ?? 1; } const ak = `${Math.min(a.at, b.at)}|${Math.max(a.at, b.at)}`; let l = mixes.get(ak); if (l === undefined) mixes.set(ak, (l = this.blend(Math.min(a.at, b.at), Math.max(a.at, b.at)))); return { pt: m, ng: g, at: l, u: (a.u + b.u) / 2, v: (a.v + b.v) / 2 }; };
    for (let f = 0; f < n; f++) {
      const q = [corner(f * 3), corner(f * 3 + 1), corner(f * 3 + 2)] as const, on = [0, 1, 2].map((c) => mid.has(edge(q[c]!.pt, q[(c + 1) % 3]!.pt))), many = on.filter(Boolean).length; if (!many) { out(...q); continue; }
      if (many === 3) { const x = half(q[0], q[1]), y = half(q[1], q[2]), z = half(q[2], q[0]); out(q[0], x, z, x, q[1], y, z, y, q[2], x, y, z); continue; }
      const r = many === 1 ? on.indexOf(true) : (on.indexOf(false) + 1) % 3, a = q[r]!, b = q[(r + 1) % 3]!, c = q[(r + 2) % 3]!, x = half(a, b); if (many === 1) { out(a, x, c, x, b, c); continue; } const y = half(b, c); out(x, b, y, a, x, y, a, y, c);
    }
    return true;
  }

  // ---- Arbeitsschritte
  apply(o: Op): this {
    const all = (s: string) => unpack(s, this.faces).filter((f) => !this.loose(f));
    switch (o.do) {
      case 'lay': { const m = layMatrix(o), hit = new Set(unpack(o.pts, this.points)); for (const i of hit) this.put(i, through(m, this.p(i))); this.renew(hit); break; }
      case 'pull': this.pull(all(o.faces), o.by, o.k); break;
      case 'bevel': this.bevel(o.edges === '*' ? this.hard() : o.edges ? o.edges.split(',').map((p) => p.split(':').map(Number) as [number, number]).filter(([a, b]) => a < this.points && b < this.points) : [], o.by); break;
      case 'round': this.round(new Set(unpack(o.pts, this.points)), o.n); break;
      case 'dense': { const e = new Set<number>(); for (const f of all(o.faces)) for (let c = 0; c < 3; c++) e.add(edge(this.pt[f * 3 + c]!, this.pt[f * 3 + ((c + 1) % 3)]!)); if (this.faces * 4 <= MOST * 1.5) this.split((a, b) => e.has(edge(a, b))); break; }
      case 'thin': this.thin(o.to); break;
      case 'cut': this.drop(new Set(all(o.faces))); break;
      case 'dye': this.dye(all(o.faces), o.c); break;
      case 'paint': this.paint(o); break;
      case 'bend': Object.assign(this, Body.from(bendMesh(this.mesh(), o))); break;
    } return this;
  }
  drop(gone: ReadonlySet<number>) { const keep = <T>(l: T[], w: number) => l.filter((_, i) => !gone.has(Math.floor(i / w))); this.pt = keep(this.pt, 3); this.ng = keep(this.ng, 3); this.at = keep(this.at, 3); this.uv = keep(this.uv, 6); }
  /** Zieht Flächen heraus oder hinein und schließt den Rand mit Seitenflächen */
  private pull(list: number[], by: number, k: number) {
    const inside = new Set(list); if (!inside.size) return; const e = this.edges(), left = new Set(list), moved = new Set<number>();
    while (left.size) {
      const first = left.values().next().value!, part = [first]; left.delete(first); for (let i = 0; i < part.length; i++) for (let c = 0; c < 3; c++) for (const g of e.get(edge(this.pt[part[i]! * 3 + c]!, this.pt[part[i]! * 3 + ((c + 1) % 3)]!)) ?? []) if (left.delete(g)) part.push(g);
      const n: V3 = [0, 0, 0], mid: V3 = [0, 0, 0]; let w = 0; for (const f of part) { const a = this.normal(f), l = len(a), m = this.middle(f); w += l; for (let i = 0; i < 3; i++) { n[i]! += a[i]!; mid[i]! += m[i]! * l; } } const way = unit(n), heart = mid.map((v) => v / (w || 1)) as V3, own = new Set(part), to = new Map<number, number>();
      const twin = (p: number) => { let q = to.get(p); if (q === undefined) { const x = this.p(p); to.set(p, (q = this.add(plus(plus(heart, sub(x, heart), k), way, by)))); moved.add(q); } return q; }, rim: [number, number, number][] = [];
      for (const f of part) for (let c = 0; c < 3; c++) { const a = this.pt[f * 3 + c]!, b = this.pt[f * 3 + ((c + 1) % 3)]!; if ((e.get(edge(a, b)) ?? []).filter((g) => own.has(g)).length === 1) rim.push([a, b, f * 3 + c]); }
      for (const f of part) for (let c = 0; c < 3; c++) this.pt[f * 3 + c] = twin(this.pt[f * 3 + c]!);
      for (const [a, b, like] of rim) { const g = this.group(), l = len(sub(this.p(a), this.p(b))), h = Math.hypot(by, l * Math.abs(1 - k) / 2); this.face([a, b, to.get(b)!], like, g, [0, 0, l, 0, l, h]); this.face([a, to.get(b)!, to.get(a)!], like, g, [0, 0, l, h, 0, h]); }
    } this.renew();
  }
  /** Bricht Kanten: Jede anliegende Fläche rückt um `by` zurück, eine schmale Fläche schließt die Lücke, an den Ecken eine Kappe */
  private bevel(list: [number, number][], by: number) {
    if (by <= 0) return; const e = this.edges(), cut = new Set(list.map(([a, b]) => edge(a, b)).filter((k) => e.get(k)?.length === 2)); if (!cut.size) return; const touched = new Set<number>(); for (const k of cut) { touched.add(Math.floor(k / 1e6)); touched.add(k % 1e6); }
    const sharp = (k: number) => { const l = e.get(k)!; return cut.has(k) || l.length !== 2 || dot(unit(this.normal(l[0]!)), unit(this.normal(l[1]!))) < HARD; }, was = this.pt.slice(), place = new Map<number, number>(), around = new Map<number, number[]>(); for (let i = 0; i < was.length; i++) if (touched.has(was[i]!)) { const l = around.get(was[i]!); if (l) l.push(i); else around.set(was[i]!, [i]); }
    for (const [v, corners] of around) {
      // Ecken, zwischen denen keine harte Kante liegt, bilden einen Fächer und rücken gemeinsam
      const up = new Map(corners.map((i) => [i, i])), find = (i: number): number => (up.get(i) === i ? i : find(up.get(i)!)), next = (i: number) => was[Math.floor(i / 3) * 3 + ((i + 1) % 3)]!, prev = (i: number) => was[Math.floor(i / 3) * 3 + ((i + 2) % 3)]!;
      for (const i of corners) for (const j of corners) if (i !== j && next(i) === prev(j) && !sharp(edge(v, next(i)))) up.set(find(i), find(j));
      const fans = new Map<number, number[]>(); for (const i of corners) { const r = find(i), l = fans.get(r); if (l) l.push(i); else fans.set(r, [i]); }
      for (const fan of fans.values()) {
        const start = fan.map(next).find((x) => sharp(edge(v, x))), end = fan.map(prev).find((x) => sharp(edge(v, x))); if (start === undefined || end === undefined) continue; const c1 = cut.has(edge(v, start)), c2 = cut.has(edge(v, end)); if (!c1 && !c2) continue;
        const at = this.p(v), d1 = sub(this.p(start), at), d2 = sub(this.p(end), at), l1 = len(d1), l2 = len(d2), u1 = unit(d1), u2 = unit(d2), n = unit(fan.reduce<V3>((s, i) => plus(s, this.normal(Math.floor(i / 3))), [0, 0, 0])); let angle = 0; for (const i of fan) angle += Math.acos(Math.max(-1, Math.min(1, dot(unit(sub(this.p(next(i)), at)), unit(sub(this.p(prev(i)), at))))));
        const sin = Math.sin(angle), w = Math.min(by, l1 * 0.45, l2 * 0.45); let to: V3; const flat = Math.abs(sin) < 0.25;
        if (flat) to = plus(at, cross(n, c1 ? u1 : [-u2[0], -u2[1], -u2[2]]), w); else if (c1 && c2) { const k = w / sin, far = Math.hypot(...plus([0, 0, 0], plus(u1, u2), k)); to = plus(at, plus(u1, u2), far > Math.min(l1, l2) * 0.49 ? (Math.sign(k) * Math.min(l1, l2) * 0.49) / (len(plus(u1, u2)) || 1) : k); } else to = plus(at, c1 ? u2 : u1, Math.min((c1 ? l2 : l1) * 0.49, w / Math.abs(sin)));
        const q = this.add(to); for (const i of fan) place.set(i, q);
      }
    }
    const pos = (i: number) => place.get(i) ?? was[i]!, caps = new Map<number, [number, number][]>(), likes = new Map<number, number>(), seg = (v: number, a: number, b: number, like: number) => { if (a === b) return; const l = caps.get(v); if (l) l.push([a, b]); else caps.set(v, [[a, b]]); likes.set(v, like); }; for (const [i, q] of place) this.pt[i] = q;
    for (const [k, l] of e) {
      if (l.length !== 2) continue; const lo = Math.floor(k / 1e6), hi = k % 1e6; if (!touched.has(lo) && !touched.has(hi)) continue; const side = (f: number) => [0, 1, 2].map((c) => f * 3 + c).find((i) => edge(was[i]!, was[Math.floor(i / 3) * 3 + ((i + 1) % 3)]!) === k)!, i = side(l[0]!), j = side(l[1]!), i2 = Math.floor(i / 3) * 3 + ((i + 1) % 3), j2 = Math.floor(j / 3) * 3 + ((j + 1) % 3), a = was[i]!, b = was[i2]!; if (was[j] !== b) continue;
      const Fa = pos(i), Fb = pos(i2), Gb = pos(j), Ga = pos(j2); if (cut.has(k)) { const g = this.group(), L = len(sub(this.p(Fa), this.p(Fb))), W = len(sub(this.p(Fa), this.p(Ga))); if (Fa !== Ga) this.face([Fb, Fa, Ga], i, g, [L, 0, 0, 0, 0, W]); if (Fb !== Gb) this.face([Fb, Ga, Gb], i, g, [L, 0, 0, W, L, W]); }
      if (touched.has(a)) seg(a, Ga, Fa, i); if (touched.has(b)) seg(b, Fb, Gb, i);
    }
    for (const [v, list2] of caps) { const go = new Map(list2), from = list2[0]![0], ring = [from]; for (let x = go.get(from); x !== undefined && x !== from && ring.length < 64; x = go.get(x)) ring.push(x); if (ring.length < 3 || go.get(ring[ring.length - 1]!) !== from) continue; const g = this.group(), o = this.p(ring[0]!); for (let i = 1; i + 1 < ring.length; i++) { const a = sub(this.p(ring[i]!), o), b = sub(this.p(ring[i + 1]!), o); if (len(cross(a, b)) < 1e-12) continue; this.face([ring[0]!, ring[i]!, ring[i + 1]!], likes.get(v)!, g, [0, 0, len(a), 0, 0, len(b)]); } }
    this.renew();
  }
  /** Rundet: Punkte rücken zur Mitte ihrer Nachbarn, sanfte Knicke verschwinden aus der Schattierung */
  private round(pts: Set<number>, n: number) {
    const near = new Map<number, Set<number>>(); for (let f = 0; f < this.faces; f++) { if (this.loose(f)) continue; for (let c = 0; c < 3; c++) { const a = this.pt[f * 3 + c]!, b = this.pt[f * 3 + ((c + 1) % 3)]!; for (const [x, y] of [[a, b], [b, a]] as const) { let s = near.get(x); if (!s) near.set(x, (s = new Set())); s.add(y); } } }
    for (let i = 0; i < n * 2 - 1; i++) { const to = [...pts].flatMap((p) => { const l = near.get(p); if (!l?.size) return []; const m: V3 = [0, 0, 0]; for (const q of l) for (let k = 0; k < 3; k++) m[k]! += this.P[q * 3 + k]! / l.size; return [[p, m] as const]; }); for (const [p, m] of to) this.put(p, plus(this.p(p), sub(m, this.p(p)), i % 2 ? -0.3 : 0.5)); } // jeder zweite Durchgang bläht wieder auf, sonst schrumpfte das Teil
    this.soften(pts, 50); this.renew(pts);
  }
  /** Fasst Richtungen an einem Punkt zusammen, die weniger als `deg` auseinanderliegen */
  private soften(pts: ReadonlySet<number>, deg: number) {
    const lim = Math.cos((deg * Math.PI) / 180), at = new Map<number, number[]>(); for (let i = 0; i < this.pt.length; i++) if (pts.has(this.pt[i]!) && !this.loose(Math.floor(i / 3))) { const l = at.get(this.pt[i]!); if (l) l.push(i); else at.set(this.pt[i]!, [i]); }
    for (const l of at.values()) { const sets: { n: V3; g: number }[] = []; for (const i of l) { const n = unit(this.normal(Math.floor(i / 3))); let s = sets.find((q) => dot(unit(q.n), n) > lim); if (!s) sets.push((s = { n: [0, 0, 0], g: this.group() })); s.n = plus(s.n, n); this.ng[i] = s.g; } }
  }
  /** Vereinfacht: zieht die Kante zusammen, deren Verschwinden am wenigsten auffällt, bis nur noch der Anteil `to` steht */
  private thin(to: number) {
    const goal = Math.max(8, Math.round(this.faces * to)), n = this.points, Q = new Float64Array(n * 10), alive = new Uint8Array(this.faces).fill(1), by: Set<number>[] = Array.from({ length: n }, () => new Set()); let left = this.faces;
    const plane = (p: number, a: V3, d: number, w: number) => { const q = [a[0] * a[0], a[0] * a[1], a[0] * a[2], a[0] * d, a[1] * a[1], a[1] * a[2], a[1] * d, a[2] * a[2], a[2] * d, d * d]; for (let i = 0; i < 10; i++) Q[p * 10 + i]! += q[i]! * w; };
    for (let f = 0; f < this.faces; f++) { const m = this.normal(f), w = len(m), u = unit(m), d = -dot(u, this.p(this.pt[f * 3]!)); for (let c = 0; c < 3; c++) { const p = this.pt[f * 3 + c]!; by[p]!.add(f); if (w > 0 && !this.loose(f)) plane(p, u, d, w); } }
    for (const [k, l] of this.edges()) { const a = Math.floor(k / 1e6), b = k % 1e6, seam = l.length === 2 && Math.hypot(...[0, 1, 2].map((i) => this.A[this.at[l[0]! * 3]! * WIDE + i]! - this.A[this.at[l[1]! * 3]! * WIDE + i]!)) > 0.12; if (l.length === 2 && !seam) continue; /* Rand und Farbgrenze halten */ const d = sub(this.p(b), this.p(a)), u = unit(cross(unit(d), unit(this.normal(l[0]!)))), w = dot(d, d) * (seam ? 0.5 : 4); for (const p of [a, b]) plane(p, u, -dot(u, this.p(a)), w); }
    const cost = (a: number, b: number) => { const [x, y, z] = this.p(b); let s = 0; for (const p of [a, b]) { const q = Q.subarray(p * 10, p * 10 + 10); s += q[0]! * x * x + 2 * q[1]! * x * y + 2 * q[2]! * x * z + 2 * q[3]! * x + q[4]! * y * y + 2 * q[5]! * y * z + 2 * q[6]! * y + q[7]! * z * z + 2 * q[8]! * z + q[9]!; } const d = sub(this.p(a), this.p(b)); return Math.max(0, s) + dot(d, d) * 1e-5; };
    // Kellerhaufen: billigste Kante oben; überholte Einträge erkennt der Zähler
    const heap: [number, number, number, number][] = [], stamp = new Uint32Array(n), less = (i: number, j: number) => heap[i]![0] < heap[j]![0] || (heap[i]![0] === heap[j]![0] && heap[i]![1] * 1e6 + heap[i]![2] < heap[j]![1] * 1e6 + heap[j]![2]), swap = (i: number, j: number) => { const t = heap[i]!; heap[i] = heap[j]!; heap[j] = t; };
    const push = (a: number, b: number) => { heap.push([cost(a, b), a, b, stamp[a]! + stamp[b]!]); for (let i = heap.length - 1; i && less(i, (i - 1) >> 1); i = (i - 1) >> 1) swap(i, (i - 1) >> 1); }, pop = () => { const t = heap[0]!, l = heap.pop()!; if (heap.length) { heap[0] = l; for (let i = 0; ; ) { let m = i; for (const c of [i * 2 + 1, i * 2 + 2]) if (c < heap.length && less(c, m)) m = c; if (m === i) break; swap(i, m); i = m; } } return t; };
    const neighbours = (p: number) => { const s = new Set<number>(); for (const f of by[p]!) for (let c = 0; c < 3; c++) if (this.pt[f * 3 + c] !== p) s.add(this.pt[f * 3 + c]!); return s; }; for (let p = 0; p < n; p++) for (const q of neighbours(p)) if (!this.loose(by[p]!.values().next().value!)) push(p, q);
    while (left > goal && heap.length) {
      const [, a, b, s] = pop(); if (s !== stamp[a]! + stamp[b]! || !by[a]!.size || !by[b]!.size) continue; const shared = [...by[a]!].filter((f) => by[b]!.has(f)); if (!shared.length) continue; const na = neighbours(a), common = [...neighbours(b)].filter((x) => na.has(x)).length; if (common > shared.length) continue;
      const target = this.p(b); if ([...by[a]!].some((f) => { if (by[b]!.has(f)) return false; const old = this.normal(f), v = [0, 1, 2].map((c) => (this.pt[f * 3 + c] === a ? target : this.p(this.pt[f * 3 + c]!))) as [V3, V3, V3], now = cross(sub(v[1], v[0]), sub(v[2], v[0])); return dot(unit(old), unit(now)) < 0.2 || len(now) < 1e-10; })) continue;
      for (const f of shared) { alive[f] = 0; left--; for (let c = 0; c < 3; c++) by[this.pt[f * 3 + c]!]!.delete(f); } for (const f of by[a]!) { for (let c = 0; c < 3; c++) if (this.pt[f * 3 + c] === a) this.pt[f * 3 + c] = b; by[b]!.add(f); } by[a]!.clear(); for (let i = 0; i < 10; i++) Q[b * 10 + i]! += Q[a * 10 + i]!; stamp[a]!++; stamp[b]!++; for (const q of neighbours(b)) { push(b, q); push(q, b); }
    }
    // Ecken, die auf einen anderen Punkt rückten, sind dort ihre eigene Gruppe; was nun flach beieinanderliegt, wird eine
    this.drop(new Set(Array.from(alive, (v, f) => (v ? -1 : f)).filter((f) => f >= 0))); const key = new Map<string, number>(); for (let i = 0; i < this.ng.length; i++) { const k = `${this.pt[i]}|${this.ng[i]}`; let g = key.get(k); if (g === undefined) { key.set(k, (g = this.group([this.N[this.ng[i]! * 3]!, this.N[this.ng[i]! * 3 + 1]!, this.N[this.ng[i]! * 3 + 2]!]))); this.S[g] = this.S[this.ng[i]!] ?? 1; } this.ng[i] = g; } this.compact(); this.renew();
  }
  /** Wirft Punkte ohne Fläche hinaus */
  compact() { const to = new Map<number, number>(), P: number[] = []; this.pt = this.pt.map((p) => { let q = to.get(p); if (q === undefined) { to.set(p, (q = P.length / 3)); P.push(...this.p(p)); } return q; }); this.P = P; }
  private tint(from: number, c: readonly number[], k: number, tone = 1): number { const i = this.A.length / WIDE; for (let j = 0; j < WIDE; j++) this.A.push(this.A[from * WIDE + j]!); for (let j = 0; j < 3; j++) { const o = i * WIDE + j; this.A[o] = Math.sqrt(this.A[o]! ** 2 * (1 - k) + c[j]! * k); } this.A[i * WIDE + 3] = Math.min(1, this.A[i * WIDE + 3]! * tone); if (k > 0.5) this.A[i * WIDE + 12] = 0; return i; }
  private dye(list: number[], c: string) { const w = washColor(c, true), done = new Map<number, number>(); for (const f of list) for (let i = f * 3; i < f * 3 + 3; i++) { const a = this.at[i]!; let q = done.get(a); if (q === undefined) done.set(a, (q = this.tint(a, w, 1))); this.at[i] = q; } }
  /** Pinselstrich: verfeinert das Netz unter dem Strich, färbt dann die Ecken mit unruhigem Rand, wie von Hand koloriert */
  private paint(o: Extract<Op, { do: 'paint' }>) {
    const way: V3[] = []; for (let i = 0; i < o.path.length; i += 3) way.push([o.path[i]!, o.path[i + 1]!, o.path[i + 2]!]); const far = (p: V3) => { let best = Infinity; for (let i = 0; i < Math.max(1, way.length - 1); i++) { const a = way[i]!, b = way[Math.min(i + 1, way.length - 1)]!, d = sub(b, a), t = Math.max(0, Math.min(1, dot(sub(p, a), d) / (dot(d, d) || 1))); best = Math.min(best, len(sub(p, plus(a, d, t)))); } return best; };
    const fine = Math.max(0.012, o.r * 0.42); for (let r = 0; r < 9; r++) { const cache = new Map<number, number>(), of = (p: number) => { let d = cache.get(p); if (d === undefined) cache.set(p, (d = far(this.p(p)))); return d; }; if (this.faces > MOST * 0.8 || !this.split((a, b) => { const p = this.p(a), q = this.p(b), l = len(sub(p, q)); return l > fine && (Math.min(of(a), of(b)) < o.r * 1.15 || far([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]) < o.r * 1.15 || (l > o.r && Math.min(of(a), of(b)) < l)); })) break; }
    const wash = washColor(o.c, true), done = new Map<string, number>(); for (let i = 0; i < this.pt.length; i++) { if (this.loose(Math.floor(i / 3))) continue; const p = this.p(this.pt[i]!), d = far(p) / o.r + (noise3(p[0] * 9, p[1] * 9, p[2] * 9, 5) - 0.5) * 0.3; if (d >= 1) continue; const k = Math.round(Math.min(1, (1 - d) * 3.2) * o.k * 12) / 12; if (k <= 0) continue; const a = this.at[i]!, key = `${a}|${k}`; let q = done.get(key); if (q === undefined) done.set(key, (q = o.way === 'c' ? this.tint(a, wash, k) : this.tint(a, wash, 0, o.way === 'd' ? 1 - 0.55 * k : 1 + 0.6 * k))); this.at[i] = q; }
  }
  mesh(): Mesh {
    const known = new Map<string, number>(), from: number[] = [], idx = new Uint32Array(this.pt.length); for (let i = 0; i < this.pt.length; i++) { const k = `${this.pt[i]}|${this.ng[i]}|${this.at[i]}|${this.uv[i * 2]!.toFixed(4)}|${this.uv[i * 2 + 1]!.toFixed(4)}`; let v = known.get(k); if (v === undefined) { known.set(k, (v = from.length)); from.push(i); } idx[i] = v; }
    const m = emptyMesh(from.length); m.idx = idx; from.forEach((i, v) => { const a = this.at[i]! * WIDE; m.pos.set(this.p(this.pt[i]!), v * 3); for (let k = 0; k < 3; k++) m.nor[v * 3 + k] = this.N[this.ng[i]! * 3 + k]!; for (let k = 0; k < 4; k++) { m.col[v * 4 + k] = this.A[a + k]!; m.mat[v * 4 + k] = this.A[a + 4 + k]!; m.mov[v * 4 + k] = this.A[a + 8 + k]!; } m.tone[v] = this.A[a + 12]!; m.uv[v * 2] = this.uv[i * 2]!; m.uv[v * 2 + 1] = this.uv[i * 2 + 1]!; }); return m;
  }
}

const RAD = Math.PI / 180;
/** Verjüngen, Bauch, Verdrehen, Biegen entlang der langen Achse. Zu grobe Netze werden vorher längs geteilt, sonst knickten sie nur an den Enden. */
export function bendMesh(m: Mesh, b: Bend): Mesh {
  if (!b.taper && !b.bend && !b.twist && !b.bulge) return m; const box = boxOf(m), A = b.axis, U = ((A + 1) % 3) as 0 | 1 | 2, V = ((A + 2) % 3) as 0 | 1 | 2, long = box.max[A] - box.min[A]; if (!(long > 1e-5)) return m; const mid = middle(box);
  if (b.bend || b.twist || b.bulge) { const steps = Math.min(24, 4 + Math.ceil((Math.abs(b.bend) + Math.abs(b.twist)) / 24)), most = long / steps, body = Body.from(m); for (let r = 0; r < 7; r++) if (!body.split((p, q) => Math.abs(body.P[p * 3 + A]! - body.P[q * 3 + A]!) > most * 1.01)) break; m = body.mesh(); } else m = cloneMesh(m);
  const f = (p: V3): V3 => {
    const t = (p[A] - box.min[A]) / long; let u = p[U] - mid[U], v = p[V] - mid[V], a = p[A] - box.min[A]; const k = Math.max(0.01, 1 + b.taper * t) * (1 + b.bulge * Math.sin(Math.PI * Math.min(1, Math.max(0, t)))); u *= k; v *= k;
    if (b.twist) { const w = b.twist * RAD * t, c = Math.cos(w), s = Math.sin(w); [u, v] = [u * c - v * s, u * s + v * c]; } if (b.bend) { const r = long / (b.bend * RAD), w = a / r; a = Math.sin(w) * (r - u); u = r - Math.cos(w) * (r - u); }
    const out: V3 = [0, 0, 0]; out[U] = u + mid[U]; out[V] = v + mid[V]; out[A] = a + box.min[A]; return out;
  }, h = long * 1e-3;
  for (let i = 0; i < points(m); i++) {
    const p: V3 = [m.pos[i * 3]!, m.pos[i * 3 + 1]!, m.pos[i * 3 + 2]!], q = f(p); m.pos.set(q, i * 3); const J = [0, 1, 2].map((k) => { const e: V3 = [...p]; e[k]! += h; const r = f(e); return r.map((x, j) => (x - q[j]!) / h); }) as [V3, V3, V3], n = m.nor.subarray(i * 3, i * 3 + 3), c = (a: V3, d: V3): V3 => [a[1] * d[2] - a[2] * d[1], a[2] * d[0] - a[0] * d[2], a[0] * d[1] - a[1] * d[0]], [x, y, z] = [c(J[1], J[2]), c(J[2], J[0]), c(J[0], J[1])];
    const r = [0, 1, 2].map((k) => x[k]! * n[0]! + y[k]! * n[1]! + z[k]! * n[2]!), l = Math.hypot(...r) || 1; m.nor.set(r.map((e) => e / l), i * 3);
  }
  return m;
}
