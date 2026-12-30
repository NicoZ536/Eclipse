/**
 * Stellt die Teile einer Figur an ihren Platz. Gerechnet wird nach allen Bewegungen und vor Stoff und Haar: Was an der Waffe hängt, schwingt von selbst mit.
 * Wechselt ein Teil seinen Halt, bleibt es genau dort, wo es in diesem Augenblick war; erst danach gelten neue Schlüssel. Wer nichts verändert, bezahlt nichts und sieht nichts.
 */
import * as THREE from 'three';
import type { RiggedFigure } from '../../../render/figures/figure';
import { type FigureParts, type Hand, type Hold, type PartKey, type PartTrack, GLIDE, glideAt, grabs, handAt, holdAt, homeHand, isMoving, keyAt, pathAt, sameHold, trackOfLook, untouchable } from '../../shape/parts';
import { type Local, reach } from '../skeleton';
import { Dress } from './dress';
import { type FoundPart, type Parted, findPart, partsOf } from './find';
import { type Frame, against, alike, blend, copyOf, frame, ofMatrix, ofRel, turnOf, under } from './frame';

/** Spuren einer Quelle zu einer Zeit. `fixed`: Freie Lagen zählen im Raum der Bühne, sonst gegen die Figur im Augenblick des Wechsels */
export interface Course { id: string; tracks: readonly PartTrack[]; t: number; /** Gewicht 0..1 */ w: number; fixed?: boolean }
interface State { /** Spuren, zu denen er gehört */ of: unknown; t: number; i: number; /** Lage am neuen Halt im Augenblick des Wechsels, je Schlüssel */ stuck: Map<number, Frame>; /** … und in der Welt */ stood: Map<number, Frame>; /** Figur in der Welt, als ein freier Weg begann */ roots: Map<number, Frame>; /** letzte Lage in der Welt */ last: Frame | null; /** Stand vor diesem Bild: Dasselbe Bild noch einmal zu rechnen, darf nichts verschieben */ prev: { t: number; i: number; last: Frame | null; far: boolean } }
const q = new THREE.Quaternion(), v = new THREE.Vector3(), ONE = frame();
const isFree = (h: Hold) => h.k === 'world' || h.k === 'ground';
const smooth = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
/** So weit (rad) beugt sich der Rumpf nach einem Teil */ const LEAN = 0.62;
/** Ab hier gilt eine Lage als unverändert */ const SAME = 1e-7;
/** Der Editor reicht nach jeder Änderung eine Kopie herein; nur wenn sich an diesem Teil etwas geändert hat, zählt sie als neu. */ const texts = new WeakMap<object, string>(), textOf = (k: readonly PartKey[]) => { let s = texts.get(k); if (s === undefined) texts.set(k, (s = JSON.stringify(k))); return s; }, sameKeys = (a: readonly PartKey[], b: readonly PartKey[]) => a.length === b.length && textOf(a) === textOf(b);
export interface Placed { part: FoundPart; /** jetzige Lage im Raum der Figur */ now: Frame; /** Lage ohne eigene Schlüssel */ home: Frame; hidden: boolean; /** führende Hände */ hands: Partial<Record<Hand, number>> }

export class PartRig {
  readonly found: Parted; private states = new Map<string, State>(); private dress: Dress; private laid = new Map<string, Placed>(); /** Figur einer anderen Rolle des Films */ other: (who: string) => { fig: RiggedFigure; rig: PartRig } | null = () => null;
  private look: FigureParts | null = null; /** Teile, die ein anderes Modell zeigen */ private swaps: string[] = []; private looks: Course = { id: 'looks', tracks: [], t: 0, w: 1 }; private kids = new Map<number, number[]>();
  constructor(readonly fig: RiggedFigure) { this.found = partsOf(fig.model); this.dress = new Dress(fig, this.found); }
  /** Hat das Modell inzwischen andere Netze oder ein anderes Skelett? */ get stale() { return partsOf(this.fig.model) !== this.found; }
  index(id: string) { return findPart(this.found, id); }
  /** Teile, die eine Rolle spielen, seit der Editor sie anfasst: Sie werden gelöst, auch wenn sie noch an ihrem Platz sind */ readonly wanted = new Set<string>();
  /** dauerhafte Änderungen */
  setLook(l: FigureParts | null) { if (l === this.look) return; this.look = l; this.looks = { id: 'looks', tracks: Object.entries(l?.looks ?? {}).map(([id, x]) => trackOfLook(id, x)).filter(isMoving), t: 0, w: 1 }; this.swaps = Object.keys(l?.looks ?? {}).filter((id) => l!.looks[id]!.swap); for (const k of [...this.states.keys()]) if (k.startsWith('looks|')) this.states.delete(k); }
  /** von vorn: Kein Wechsel hat bisher stattgefunden */ reset(source?: string) { for (const k of [...this.states.keys()]) if (!source || k.startsWith(`${source}|`)) this.states.delete(k); }
  /** Lage eines Teils, wie sie gerade gilt */ at(id: string): Placed | null { const i = this.index(id); return i < 0 ? this.laid.get(id) ?? null : this.laid.get(this.found.parts[i]!.id) ?? null; }

  // ---- Lagen
  private boneFrame(i: number): Frame { const { S } = this.fig; return { p: S.p[i]!.clone(), q: S.q[i]!.clone(), s: S.s[i]! }; }
  /** Lage eines Teils, wie das Skelett sie jetzt vorgibt */
  natural(p: FoundPart): Frame { const { S } = this.fig, i = S.rig.id(p.bone); if (p.way === 'bone') return this.boneFrame(i); const s = S.s[i]!, r = S.rest[i]!; return { p: v.set(p.at[0] - r.x, p.at[1] - r.y, p.at[2] - r.z).multiplyScalar(s).applyQuaternion(S.q[i]!).add(S.p[i]!).clone(), q: S.q[i]!.clone(), s }; }
  private root(): Frame { return ofMatrix(this.fig.root.matrixWorld); }
  private toWorld(a: Frame, r = this.root()) { return under(r, a); }
  private toFigure(a: Frame, r = this.root()) { return against(r, a); }

  /** eine Berechnung: was in diesem Bild schon feststeht */ private busy = new Set<string>(); private done = new Map<string, Frame>(); private list: readonly Course[] = [];
  /** Lage eines Halts im Raum der Figur; null = es gibt ihn hier nicht */
  private holder(h: Hold, home: Frame, st: State | null, run: number, c: Course | null): Frame | null {
    if (h.who) { const o = this.other(h.who); if (!o) return null; o.fig.root.updateWorldMatrix(true, false); const inner = h.k === 'body' ? frame() : h.k === 'bone' ? (() => { const i = o.fig.S.rig.index.get(h.id!); return i === undefined ? null : o.rig.boneFrame(i); })() : h.k === 'part' ? o.rig.at(h.id!)?.now ?? (() => { const i = o.rig.index(h.id!); return i < 0 ? null : o.rig.natural(o.rig.found.parts[i]!); })() : null; return inner && this.toFigure(o.rig.toWorld(inner)); }
    switch (h.k) {
      case 'home': return home; case 'body': return frame();
      case 'bone': { const i = this.fig.S.rig.index.get(h.id!); return i === undefined ? null : this.boneFrame(i); }
      case 'part': { const i = this.index(h.id!); return i < 0 ? this.extra(h.id!) : this.place(i); }
      default: { if (c?.fixed) return this.toFigure(frame()); let r = st?.roots.get(run); if (!r) { r = this.root(); st?.roots.set(run, r); } return this.toFigure(r); }
    }
  }
  /** erster Schlüssel des zusammenhängenden Wegs am selben Halt */ private runOf(keys: readonly PartKey[], i: number) { let n = i; while (n > 0 && sameHold(keys[n - 1]!.to, keys[i]!.to)) n--; return n; }
  /** Lage, die Schlüssel `i` dem Teil zur Zeit `t` gibt */
  private value(c: Course, st: State, keys: readonly PartKey[], i: number, t: number, home: Frame): Frame {
    if (i < 0) return home; const run = this.runOf(keys, i), h = this.holder(keys[i]!.to, home, st, run, c); if (!h) return home;
    /* Abholen: Der Weg führt durch den Raum. Am drehenden Leib gerechnet schwänge ein fernes Teil wie an einer langen Stange. */ const g = keys[run]!, stood = st.stood.get(run); if (stood && g.back) { const n = keys[run + 1], end = n && sameHold(n.to, g.to) && n.t < g.t + g.back ? n : null, to = end ? end.t : g.t + g.back; if (t < to) return blend(this.toFigure(stood), under(h, ofRel(end ?? g)), smooth((t - g.t) / (to - g.t))); }
    const first = st.stuck.get(run) ?? null, x = pathAt(keys, i, t, first && { p: first.p.toArray(), r: [0, 0, 0], s: first.s });
    if (!first && x.s === 1 && !x.p.some(Boolean) && !x.a.some(Boolean) && !x.b.some(Boolean)) return h; /* genau dort: nichts zu rechnen, nichts zu runden */
    /* Die Drehung beim Wechsel steht als Quaternion fest: Über Winkel geführt verlöre sie Genauigkeit */ const turn = (r: PartKey['r'], here: boolean) => (here && first ? first.q.clone() : turnOf(r)), k = keys[run]!, split = !!first && t < (keys.length > run + 1 && sameHold(keys[run + 1]!.to, k.to) ? Math.min(keys[run + 1]!.t, k.t + (k.back ?? Infinity)) : k.t + (k.back ?? Infinity)), a = turn(x.a, split), b = split && x.a === x.b ? a : turn(x.b, false);
    return under(h, { p: new THREE.Vector3(...x.p), q: x.k > 0 ? a.slerp(b, x.k) : a, s: x.s });
  }
  private step(c: Course, track: PartTrack, home: Frame): { f: Frame; hide: boolean; hands: Partial<Record<Hand, { w: number; key: PartKey }>> } {
    const { keys } = track, id = `${c.id}|${track.part}`; let st = this.states.get(id); if (st && st.of !== keys && sameKeys(st.of as readonly PartKey[], keys)) st.of = keys; if (st && (c.t < st.t - 1e-5 || st.of !== keys)) { this.states.delete(id); st = undefined; } if (!st) this.states.set(id, (st = { of: keys, t: c.t, i: -1, stuck: new Map(), stood: new Map(), roots: new Map(), last: null, prev: { t: c.t, i: -1, last: null, far: true } })); else if (c.t === st.t) { st.i = st.prev.i; st.t = st.prev.t; st.last = st.prev.last; } else { const far = c.t - st.t > 0.25; st.prev = { t: st.t, i: st.i, last: far ? null : st.last, far }; if (far) st.last = null; } const i = keyAt(keys, c.t), { far } = st.prev;
    for (let j = st.i + 1; j <= i; j++) {
      const k = keys[j]!; if (!k.stay || sameHold(k.to, holdAt(keys, j - 1).to)) continue; /* Mitten hineingesprungen: Dann gilt die gespeicherte Lage. Ein freier Weg im Film steht dagegen fest, von ihm lässt es sich noch abholen. */ if (far && c.t - k.t > 0.06 && !(k.back && c.fixed && isFree(holdAt(keys, j - 1).to))) continue;
      let was = this.value(c, st, keys, j - 1, k.t, home); if (st.last && c.t > st.t) was = blend(this.toFigure(st.last), was, Math.min(1, Math.max(0, (k.t - st.t) / (c.t - st.t)))); const h = this.holder(k.to, home, st, j, c); if (h) { st.stuck.set(j, against(h, was)); st.stood.set(j, this.toWorld(was)); }
    }
    let f = this.value(c, st, keys, i, c.t, home); const g = glideAt(keys, i, c.t); if (g > 0) f = blend(f, this.value(c, st, keys, i + 1, keys[i + 1]!.t, home), g); st.i = i; st.t = c.t; st.last = this.toWorld(f);
    const hands: Partial<Record<Hand, { w: number; key: PartKey }>> = {}; for (const h of ['R', 'L'] as const) { const x = handAt(track.part, keys, i, c.t, h); if (x) hands[h] = x; } return { f, hide: !!holdAt(keys, i).hide, hands };
  }
  /** Teil samt allen Quellen, der Reihe nach übereinander */
  private place(n: number): Frame {
    const part = this.found.parts[n]!, had = this.done.get(part.id); if (had) return had; const home = this.natural(part); if (this.busy.has(part.id)) return home; this.busy.add(part.id);
    let f = home, hide = false; const hands: Placed['hands'] = {}, lead: Partial<Record<Hand, PartKey>> = {}; for (const c of this.list) for (const t of c.tracks) { if (t.mute || c.w <= 0 || this.index(t.part) !== n) continue; const r = this.step(c, t, f); f = blend(f, r.f, c.w); if (c.w >= 0.5) hide = r.hide || hide; for (const h of ['R', 'L'] as const) if (r.hands[h]) { hands[h] = Math.max(hands[h] ?? 0, r.hands[h]!.w * c.w); lead[h] = r.hands[h]!.key; } }
    this.busy.delete(part.id); this.done.set(part.id, f); this.laid.set(part.id, { part, now: f, home, hidden: hide, hands }); this.lead.set(part.id, lead); return f;
  }
  private lead = new Map<string, Partial<Record<Hand, PartKey>>>();
  private extra(id: string): Frame | null { const had = this.done.get(id); if (had) return had; const x = this.look?.extras[id]; if (!x || this.busy.has(id)) return null; this.busy.add(id); const h = this.holder(x.to, frame(), null, 0, this.looks); this.busy.delete(id); if (!h) return null; const f = under(h, ofRel(x)); this.done.set(id, f); return f; }

  // ---- Fragen des Editors
  /** jetzige Lage eines Teils in der Welt */ worldOf(id: string): Frame | null { const i = this.index(id), f = this.at(id)?.now ?? (i < 0 ? null : this.natural(this.found.parts[i]!)); return f && this.toWorld(f); }
  /** Lage eines Halts in der Welt; `source`: Quelle, deren freie Wege schon begonnen haben */
  holdOf(id: string, h: Hold, fixed: boolean, source?: { id: string; keys: readonly PartKey[]; i: number }): Frame | null { const i = this.index(id), home = this.at(id)?.home ?? (i < 0 ? null : this.natural(this.found.parts[i]!)); if (!home) return null; if (h.k === 'world' || h.k === 'ground') { if (fixed) return frame(); const st = source && source.i >= 0 && sameHold(source.keys[source.i]!.to, h) ? this.states.get(`${source.id}|${id}`)?.roots.get(this.runOf(source.keys, source.i)) : null; return st ? copyOf(st) : this.root(); } this.busy.add(this.found.parts[i]?.id ?? id); try { const f = this.holder(h, home, null, 0, null); return f && this.toWorld(f); } finally { this.busy.clear(); } }
  /** Netze der gelösten Stücke */ loose() { return this.dress.loose(); }

  // ---- Hände
  /** gewöhnlicher Griff: Lage der Hand gegen das Teil */
  gripOf(part: FoundPart, hand: Hand, now: Frame, home: Frame): Frame {
    const { S } = this.fig, h = S.rig.id(`hand${hand}`), palm = this.boneFrame(h); if (homeHand(part.id) === hand) return against(home, palm); const w = S.rig.index.get(`wpn${hand}`); if (w === undefined) return against(now, palm);
    const inFist = against(this.boneFrame(w), palm); if (part.kind === 'weapon') { /* zweite Hand am Griff, ein Stück hinter der ersten */ const o = (this.fig as unknown as { opts?: { grip2?: number } }).opts; return under({ p: new THREE.Vector3(0, 0, o?.grip2 ?? -0.12), q: new THREE.Quaternion(), s: 1 }, inFist); }
    /* sonst fasst die Hand das Stück dort an, wo sie ihm am nächsten ist */ const near = against(now, palm), k = this.fig.S.s[h]! / (now.s || 1), half = part.hi.map((x, i) => Math.max(0.01, (x - part.lo[i]!) / 2)), c = part.hi.map((x, i) => (x + part.lo[i]!) / 2 - part.at[i]!); near.p.set(...([near.p.x, near.p.y, near.p.z].map((x, i) => Math.min(c[i]! + half[i]!, Math.max(c[i]! - half[i]!, x))) as [number, number, number])).addScaledVector(v.set(0, 1, 0).applyQuaternion(near.q), S.palm * k); return near;
  }
  /** Fehlt den Armen noch ein Stück, beugt sich der Rumpf hin, höchstens so weit, wie man es im Stehen tut. Greifen beide Hände, zählt der Arm, dem am meisten fehlt. */
  private lean(L: Local, goals: readonly { h: Hand; to: Frame; w: number }[]) {
    const { S } = this.fig, r = S.rig, hip = r.index.get('hips'), bones = ['spine', 'chest'].flatMap((n) => r.index.get(n) ?? []); if (hip === undefined || !bones.length) return; let left = LEAN;
    const arms = goals.flatMap(({ h, to, w }) => { const arm = r.index.get(`arm${h}`), fore = r.index.get(`fore${h}`), hand = r.id(`hand${h}`); return arm === undefined || fore === undefined ? [] : [{ arm, hand, to, w, long: (S.p[fore]!.distanceTo(S.p[arm]!) + S.p[hand]!.distanceTo(S.p[fore]!)) * 0.985 }]; });
    for (let n = 0; n < 6 && left > 1e-4; n++) {
      const want = arms.map((x) => { const to = S.p[x.hand]!.clone().lerp(x.to.p, x.w); return { arm: x.arm, to, gap: S.p[x.arm]!.distanceTo(to) - x.long }; }).sort((a, b) => b.gap - a.gap)[0]; if (!want || want.gap <= 1e-5) return;
      const from = S.p[want.arm]!.clone().sub(S.p[hip]!), axis = new THREE.Vector3().crossVectors(from, want.to.sub(S.p[hip]!)); if (axis.lengthSq() < 1e-8) return; axis.normalize(); const by = Math.min(left, want.gap / Math.max(0.1, from.length())); left -= by;
      L.read(); for (const b of bones) { /* um die Achse im Raum der Figur, je Wirbel ein Teil */ q.setFromAxisAngle(v.copy(axis).applyQuaternion(S.q[r.parent[b]!]!.clone().invert()), by / bones.length); L.q[b]!.premultiply(q); L.hot[b] = 1; } L.write(); L.hot.fill(0);
    }
  }
  /** So weit (m) kam eine Hand zuletzt nicht an ihr Teil heran */ readonly missed: Partial<Record<Hand, number>> = {};
  /** Wohin die Hände wollen, die dieses Teil führt */
  private goals(part: FoundPart, home: Frame, now: Frame, hands: Placed['hands'], lead: Partial<Record<Hand, PartKey>>): { h: Hand; to: Frame; w: number }[] {
    const { S } = this.fig; if (S.rig.kind !== 'biped') return []; return (['R', 'L'] as const).flatMap((h) => { const w = hands[h] ?? 0, i = S.rig.index.get(`hand${h}`); if (w <= 0 || i === undefined) return []; const key = lead[h], own = key?.grip?.[h], fist = key?.to.k === 'bone' && !key.to.who && grabs(part.id, key) === h ? S.rig.index.get(key.to.id!) : undefined; /* Holt sie es in ihre Faust, greift sie schon so, wie es dort liegen wird */ return [{ h, w, to: under(now, own ? { p: new THREE.Vector3(...own.p), q: turnOf(own.r), s: 1 } : fist !== undefined ? against(under(this.boneFrame(fist), ofRel(key!)), this.boneFrame(i)) : this.gripOf(part, h, now, home)) }]; });
  }
  /** Zieht die Hände an ihre Teile. Reicht ein Arm nicht, streckt er sich, ohne länger zu werden. */
  private grab(L: Local, all: readonly { h: Hand; to: Frame; w: number }[]) {
    const { S } = this.fig, hand = (h: Hand) => S.rig.id(`hand${h}`), end = (g: { h: Hand; to: Frame; w: number }) => { const i = hand(g.h); return { p: S.p[i]!.clone().lerp(g.to.p, g.w), q: S.q[i]!.clone().slerp(g.to.q, g.w) }; }; const goals = all.filter((g) => { const e = end(g), i = hand(g.h); return e.p.distanceTo(S.p[i]!) >= SAME || 1 - Math.abs(e.q.dot(S.q[i]!)) >= 1e-12; }); if (!goals.length) return;
    this.lean(L, goals); const ends = goals.map(end); goals.forEach((g, n) => { L.read(); reach(L, `hand${g.h}`, ends[n]!.p, ends[n]!.q); L.hot.fill(0); }); goals.forEach((g, n) => { this.missed[g.h] = S.p[hand(g.h)]!.distanceTo(ends[n]!.p); });
  }

  // ---- Bild
  /** Knochen unter einem Knochen, ohne Ketten: Die rechnen sich selbst */
  private under(i: number): number[] { let l = this.kids.get(i); if (l) return l; const r = this.fig.S.rig, chain = new Set(r.chains.flatMap((c) => Array.from({ length: c.count }, (_, k) => c.first + k))), on = new Set([i]); l = []; r.parent.forEach((up, k) => { if (on.has(up) && !chain.has(k)) { on.add(k); l!.push(k); } }); this.kids.set(i, l); return l; }
  private carry(part: FoundPart, now: Frame, hidden: boolean) {
    const { S } = this.fig, i = S.rig.id(part.bone), was = this.boneFrame(i), size = hidden ? 1e-4 : now.s; if (!hidden && alike(was, now)) return; const by = now.q.clone().multiply(q.copy(was.q).invert()), k = size / (was.s || 1e-6);
    S.p[i]!.copy(now.p); S.q[i]!.copy(now.q); S.s[i] = size; for (const n of this.under(i)) { S.p[n]!.sub(was.p).multiplyScalar(k).applyQuaternion(by).add(now.p); S.q[n]!.premultiply(by); S.s[n] = S.s[n]! * k; }
  }
  /** Hat diese Figur gerade etwas zu tun? */ private needs(l: readonly Course[]) { return this.wanted.size > 0 || l.some((c) => c.tracks.some(isMoving)) || this.swaps.length > 0 || !!this.look && Object.keys(this.look.extras).length > 0; }
  /** nach allen Bewegungen, vor Stoff und Haar */
  run(L: Local, courses: readonly Course[], dt: number): void {
    const all = this.looks.tracks.length ? [this.looks, ...courses] : courses; this.done.clear(); this.busy.clear(); this.laid.clear(); this.lead.clear(); this.list = all; delete this.missed.R; delete this.missed.L; if (untouchable(this.fig.model.key)) return; if (!this.needs(all)) { this.dress.clear(); return; }
    const ids = new Set<number>(); for (const c of all) for (const t of c.tracks) if (!t.mute) { const n = this.index(t.part); if (n >= 0) ids.add(n); } for (const id of this.wanted) { const n = this.index(id); if (n >= 0) ids.add(n); } for (const id of this.swaps) { const n = this.index(id); if (n >= 0) ids.add(n); }
    // Zuerst, was die Hände führt; danach stehen die Arme, und der Rest hängt sich an sie
    const led = [...ids].filter((n) => all.some((c) => c.w > 0 && c.tracks.some((t) => !t.mute && this.index(t.part) === n && (['R', 'L'] as const).some((h) => handAt(t.part, t.keys, keyAt(t.keys, c.t), c.t, h))))); for (const n of led) this.place(n); this.grab(L, led.flatMap((n) => { const p = this.laid.get(this.found.parts[n]!.id)!; return this.goals(p.part, p.home, p.now, p.hands, this.lead.get(p.part.id) ?? {}); }));
    for (const n of ids) this.place(n); for (const n of ids) { const p = this.laid.get(this.found.parts[n]!.id)!; if (p.part.way === 'bone') this.carry(p.part, p.now, p.hidden || this.swapped(p.part.id)); }
    const pieces = [...ids].filter((n) => this.found.parts[n]!.way === 'piece'); this.dress.set(pieces); for (const n of pieces) { const p = this.laid.get(this.found.parts[n]!.id)!; this.dress.put(n, p.home, p.now, p.hidden || this.swapped(p.part.id), this.free(p.part.id), dt); }
    for (const [id, x] of Object.entries(this.look?.extras ?? {})) { const f = this.extra(id); if (!f) continue; this.laid.set(id, { part: extraPart(id, x.name), now: f, home: f, hidden: !!x.hide, hands: {} }); this.dress.putExtra(id, x.from, f, !!x.hide); }
    for (const n of ids) { const p = this.laid.get(this.found.parts[n]!.id)!, l = this.look?.looks[p.part.id]; if (l?.swap) this.dress.putSwap(p.part, l, p.now, p.hidden); }
  }
  /** Hängt dieses Stück an etwas anderem als seinem Platz? Dann schwingt sein Stoff nicht mehr mit dem Körper. */
  private free(id: string) { return this.list.some((c) => c.tracks.some((t) => t.part === id && holdAt(t.keys, keyAt(t.keys, c.t)).to.k !== 'home')); }
  /** Zeigt sich statt seiner ein anderes Modell? */ private swapped(id: string) { return !!this.look && Object.hasOwn(this.look.looks, id) && !!this.look.looks[id]!.swap; }
  /** nach Stoff und Haar: Die Netze der gelösten Stücke übernehmen ihre Knochen */ finish() { this.dress.finish(); }
  /** ohne Zeit noch einmal, etwa weil eine andere Figur ihr Teil erst danach bewegt hat */
  settle(): void { const cross = [...this.laid.values()].filter((p) => this.list.some((c) => c.tracks.some((t) => t.part === p.part.id && t.keys.some((k) => k.to.who)))); if (!cross.length) return; for (const p of cross) this.done.delete(p.part.id); for (const p of cross) { const n = this.index(p.part.id), home = p.home; this.done.delete(p.part.id); let f = home; for (const c of this.list) for (const t of c.tracks) if (!t.mute && this.index(t.part) === n) f = blend(f, this.step(c, t, f).f, c.w); p.now = f; this.done.set(p.part.id, f); if (p.part.way === 'bone') this.carry(p.part, f, p.hidden); else this.dress.put(n, home, f, p.hidden, true, 0); } const F = this.fig as unknown as { skel: { boneMatrices: Float32Array; touch(): void } }; this.fig.S.toMatrices(F.skel.boneMatrices); F.skel.touch(); this.finish(); }
  dispose() { this.dress.clear(); this.states.clear(); }
}
export const extraPart = (id: string, _name: string): FoundPart => ({ id, kind: 'gear', way: 'piece', bone: '', at: [0, 0, 0], lo: [-0.1, -0.1, -0.1], hi: [0.1, 0.1, 0.1], area: 0, tris: 0, color: [1, 1, 1], grown: false });
export { GLIDE, ONE, copyOf };
