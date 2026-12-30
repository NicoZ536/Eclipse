/**
 * Was Figuren in der Ansicht „Einfach“ tun, als reine Rechnung am Film: hinstellen, drehen, gehen, schauen, etwas machen, ausblenden.
 * Alles gilt für ein Bild (eine Einstellung). Frühere Bilder bleiben, wie sie sind; spätere übernehmen die neue Lage, bis dort etwas anderes steht.
 */
import type { Prop } from '../../../../pack/shape/clips';
import { type P3, type Reel, type RoleDoc, starts } from '../../../../pack/shape/cutscenes';
import { type Key, thin, valuesAt } from '../../../../pack/shape/keys';
import type { Room } from '../game/solid';
import { whoOf } from './plan';

const r3 = (x: number) => Math.round(x * 1000) / 1000, EPS = 0.02, DEG = 180 / Math.PI, NOWHERE = [0, 0, 0];
const flat = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[2]! - b[2]!);
export const spanOf = (r: Reel, i: number): [number, number] => { const a = starts(r.cuts)[i]!; return [a, r3(a + r.cuts[i]!.dur)]; };
/** Wer gemeint ist: `who` wie im Kameraplan. Darsteller des Schauplatzes bekommen hier unbemerkt ihre Rolle. */
export interface Whom { who: string; name: string; newId(): string }
export function roleFor(r: Reel, i: number, w: Whom): RoleDoc { const [a, b] = spanOf(r, i), have = r.roles.find((x) => whoOf(x) === w.who && x.at < b - EPS && x.to > a + EPS); if (have) return have; if (!w.who.includes('|')) throw new Error('Diese Figur ist in diesem Bild nicht dabei.'); const x: RoleDoc = { id: w.newId(), kind: 'part', ref: w.who, name: w.name, at: a, to: b, tracks: [], acts: [] }; r.roles.push(x); return x; }

/** Schlüssel einer Eigenschaft, mit einem genau am Anfang des Bildes. Was davor liegt, hält bis dahin seinen Wert. */
function keysFrom(x: RoleDoc, prop: Prop, a: number, rest: readonly number[]): { keys: Key[] } {
  let k = x.tracks.find((q) => q.prop === prop); if (!k) x.tracks.push((k = { bone: '', prop, keys: [] })); const s = r3(Math.max(a, x.at)); if (!k.keys.length) k.keys = [{ t: x.at, v: [...rest], e: 'step' }];
  if (!k.keys.some((q) => Math.abs(q.t - s) <= EPS)) { const v = valuesAt(k.keys, s), before = k.keys.filter((q) => q.t < s).at(-1); if (!before) { const first = k.keys[0]!; if (first.t < s + 0.5 && k.keys.length === 1) first.t = s; else k.keys.unshift({ t: s, v: [...first.v], e: 'step' }); } else { const same = before.v.every((n, c) => Math.abs(n - v[c]!) < 1e-3), e = before.e; if (same) before.e = 'step'; k.keys.push({ t: s, v, ...(same ? { e: 'step' as const } : e ? { e } : {}) }); k.keys.sort((p, q) => p.t - q.t); } } return k;
}
/** Ein Stück Weg innerhalb eines Bildes, als Bereich der Schlüssel */
export interface Leg { from: number; to: number; t0: number; t1: number }
export function legsOf(x: RoleDoc | undefined, a: number, b: number): Leg[] {
  const keys = x?.tracks.find((q) => q.prop === 'pos')?.keys ?? [], out: Leg[] = []; for (let i = 0; i + 1 < keys.length; i++) { const p = keys[i]!, q = keys[i + 1]!; if (p.t < a - EPS || p.t >= b - EPS || p.e === 'step' || flat(p.v, q.v) < 0.02) continue; const last = out.at(-1); if (last && last.to === i) { last.to = i + 1; last.t1 = q.t; } else out.push({ from: i, to: i + 1, t0: p.t, t1: q.t }); } return out;
}
/** Anteil des Wegs an jedem Schlüssel eines Stücks, 0 am Anfang, 1 am Ziel */
function shares(keys: readonly Key[], l: Leg): number[] { const d = [0]; for (let i = l.from + 1; i <= l.to; i++) d.push(d.at(-1)! + flat(keys[i]!.v, keys[i - 1]!.v)); const all = d.at(-1)! || 1; return d.map((x) => x / all); }

/** Verschiebt und dreht jemanden, wie man es vom Ziehen erwartet. Ohne Weg: im ganzen Bild. Mit Weg: den Anfang oder das Ziel, je nachdem, wo er gerade steht. */
export function shift(r: Reel, i: number, w: Whom, t: number, by: P3, turn: number, ground?: Room | null, /** Blickrichtung laut Schauplatz */ base = 0): RoleDoc {
  const [a, b] = spanOf(r, i), x = roleFor(r, i, w); if (Math.hypot(...by) > 1e-4) {
    const k = keysFrom(x, 'pos', a, NOWHERE), legs = legsOf(x, a, b), move = (q: Key, s: number) => { q.v = q.v.map((n, c) => r3(n + by[c]! * s)); };
    // Haltestelle, an der er gerade steht oder der er am nächsten ist: 0 = vor dem ersten Weg
    let stop = 0; legs.forEach((l, n) => { if (t > (l.t0 + l.t1) / 2) stop = n + 1; }); const before = legs[stop - 1], after = legs[stop], lo = before ? before.t1 : a, hi = after ? after.t0 : b, back = before && shares(k.keys, before), on = after && shares(k.keys, after);
    for (const q of k.keys) if (q.t >= lo - EPS && q.t <= hi + EPS && !(stop === legs.length && q.t >= b - EPS && b < x.to - EPS)) move(q, 1); back?.forEach((s, n, l) => { if (n && n < l.length - 1) move(k.keys[before!.from + n]!, s); }); on?.forEach((s, n, l) => { if (n && n < l.length - 1) move(k.keys[after!.from + n]!, 1 - s); });
    for (const l of [before, after]) if (l) { if (ground && x.kind !== 'part') for (let n = l.from; n <= l.to; n++) { const v = k.keys[n]!.v; v[1] = r3(ground.ground(v[0]!, v[1]!, v[2]!)); } face(x, l, k.keys, a, [0, base * DEG, 0]); }
  }
  if (Math.abs(turn) > 1e-4) { const k = keysFrom(x, 'rot', a, NOWHERE), at = k.keys.reduce((n, q, c) => (q.t <= t + EPS ? c : n), 0), yaw = k.keys[at]!.v[1]!, like = (q: Key) => Math.abs(q.v[1]! - yaw) < 0.6, set = new Set([at]); for (let n = at + 1; n < k.keys.length && like(k.keys[n]!); n++) set.add(n); for (let n = at - 1; n >= 0 && k.keys[n]!.t >= a - EPS && like(k.keys[n]!); n--) set.add(n); for (const n of set) k.keys[n]!.v = [k.keys[n]!.v[0]!, r3(k.keys[n]!.v[1]! + turn * DEG), k.keys[n]!.v[2]!]; } return x;
}
const near = (y: number, to: number) => y - 360 * Math.round((y - to) / 360);
/** Blickrichtung längs eines Wegs: beim Loslaufen dreht er sich hinein */
function face(x: RoleDoc, l: Leg, pos: readonly Key[], a: number, off: readonly number[]): void {
  const k = keysFrom(x, 'rot', a, NOWHERE), was = valuesAt(k.keys, l.t0), rest = k.keys.filter((q) => q.t <= l.t0 - EPS || q.t > l.t1 + EPS), before = rest.filter((q) => q.t < l.t0).at(-1), made: Key[] = [{ t: l.t0, v: was }], quick = Math.min(0.4, (l.t1 - l.t0) / 2); let yaw = was[1]!; if (before && before.v.every((n, c) => Math.abs(n - was[c]!) < 0.01)) before.e = 'step';
  for (let t = l.t0 + quick; t <= l.t1 + 1e-6; t += 0.12) { const p = valuesAt(pos, Math.max(l.t0, t - 0.1)), q = valuesAt(pos, Math.min(l.t1, t + 0.1)); if (flat(p, q) > 0.01) yaw = near(Math.atan2(q[0]! - p[0]!, q[2]! - p[2]!) * DEG - off[1]!, yaw); made.push({ t: r3(t), v: [was[0]!, r3(yaw), was[2]!] }); }
  const thinned = thin(made, 1.5); if (thinned.length === 1) thinned.push({ ...thinned[0]!, t: l.t1 }); thinned.at(-1)!.e = 'step'; k.keys = [...rest, ...thinned].sort((p, q) => p.t - q.t);
}

export interface Walk { /** wo er stand, bevor der Film ihn führte: sein Ort laut Schauplatz (0 bei eigenen Figuren) */ base(t: number): { p: P3; yaw: number }; tall: number; ground?: Room | null }
export interface Went { t0: number; t1: number; /** läuft statt zu gehen */ runs: boolean; /** kommt erst nach dem Ende des Bildes an */ late: boolean; far: number }
/** Wann jemand losgeht, der bei `t` geschickt wird. Fast am Ende des Bildes sähe man nichts mehr davon: Dann geht er gleich am Anfang los. */
export function departure(r: Reel, i: number, who: string, t: number): number { const [a, b] = spanOf(r, i), s = Math.max(a, r.roles.find((x) => whoOf(x) === who && x.at < b - EPS && x.to > a + EPS)?.at ?? a), t0 = Math.max(s, t); return r3(b - t0 < Math.min(1, b - a) || t0 - s < 0.12 ? s : t0); }
/** Schickt jemanden ab `t0` einen Weg entlang (Punkte in der Welt, der erste ist sein Standort). Das Tempo richtet sich nach Größe und verbleibender Zeit. */
export function walkTo(r: Reel, i: number, w: Whom, t0: number, route: readonly P3[], o: Walk): Went {
  const [a, b] = spanOf(r, i), x = roleFor(r, i, w), k = keysFrom(x, 'pos', a, NOWHERE); let far = 0; const at = [0]; for (let n = 1; n < route.length; n++) at.push((far += Math.hypot(route[n]![0] - route[n - 1]![0], route[n]![2] - route[n - 1]![2]))); if (far < 0.05) throw new Error('Da steht die Figur schon.');
  const size = Math.sqrt(Math.max(0.2, o.tall) / 1.8), easy = 1.35 * size, top = 4.8 * size;
  const left = b - t0, ramp = 0.3, want = far / easy + ramp, speed = want <= left ? easy : Math.min(top, far / Math.max(0.2, left - ramp)), T = far / speed + ramp, t1 = r3(t0 + T), s = (q: number) => { const u = Math.min(ramp, T / 2); return q < u ? (speed * q * q) / (2 * u) : q > T - u ? far - (speed * (T - q) ** 2) / (2 * u) : speed * (q - u / 2); };
  const point = (d: number): P3 => { let n = 1; while (n < at.length - 1 && at[n]! < d) n++; const p = route[n - 1]!, q = route[n]!, f = Math.min(1, Math.max(0, (d - at[n - 1]!) / Math.max(1e-6, at[n]! - at[n - 1]!))); return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f]; };
  let y = route[0]![1]; const n = Math.max(2, Math.ceil(T / 0.1)), dense: Key[] = Array.from({ length: n + 1 }, (_, c) => { const q = (T * c) / n, p = point(Math.min(far, Math.max(0, s(q)))), base = o.base(t0 + q - a).p; if (o.ground && c) y = o.ground.ground(p[0], y, p[2]); return { t: r3(t0 + q), v: [p[0] - base[0], y - base[1], p[2] - base[2]].map(r3) }; });
  const made = thin(dense, 0.012); if (made.length === 1) made.push(dense.at(-1)!); made.at(-1)!.e = 'step'; const until = Math.max(t1, b - EPS), old = k.keys.filter((q) => q.t < t0 - EPS), prior = old.at(-1); if (prior && flat(prior.v, made[0]!.v) < 0.03) prior.e = 'step'; k.keys = [...old, ...made, ...k.keys.filter((q) => q.t > until)];
  for (const c of x.acts) if (c.move && c.at < t0 && c.at + c.dur > t0) c.dur = Math.max(0.05, r3(t0 - c.at)); x.acts = x.acts.filter((c) => !c.move || c.at < t0 - 1e-3 || c.at >= t1 - 0.05); if (x.kind === 'part') x.walk = true;
  const leg = { from: old.length, to: old.length + made.length - 1, t0, t1 }; { const rot = x.tracks.find((q) => q.prop === 'rot'); if (rot) rot.keys = rot.keys.filter((q) => q.t <= t0 + EPS || q.t > until); } face(x, leg, made.map((q) => ({ ...q, v: q.v.map((v, c) => v + (o.base(q.t - a).p[c] ?? 0)) })), a, [0, o.base(0).yaw * DEG, 0]);
  return { t0, t1, runs: speed > 2.1 * size, late: t1 > b + 0.05, far };
}
/** Wendet jemanden ab `t` in eine Richtung der Welt (Bogenmaß). Am Anfang des Bildes steht er gleich so da, später dreht er sich hin. */
export function lookTo(r: Reel, i: number, w: Whom, t: number, yaw: number, base = 0): void {
  const [a, b] = spanOf(r, i), x = roleFor(r, i, w), k = keysFrom(x, 'rot', a, NOWHERE), leg = legsOf(x, a, b).find((l) => t > l.t0 + EPS && t < l.t1), next = legsOf(x, a, b).find((l) => l.t0 >= t - EPS), s = r3(Math.max(a, x.at)), t0 = leg ? leg.t1 : t - s < 0.3 ? s : r3(t), until = next ? next.t0 - EPS : b - EPS, was = valuesAt(k.keys, t0), to = [was[0]!, r3(near((yaw - base) * DEG, was[1]!)), was[2]!];
  const rest = k.keys.filter((q) => q.t < t0 - EPS || q.t > until), prior = rest.filter((q) => q.t < t0).at(-1); if (prior && prior.v.every((n, c) => Math.abs(n - was[c]!) < 0.01)) prior.e = 'step'; const T = Math.min(0.5, Math.max(0.15, (until - t0) / 2)); k.keys = [...rest, ...(t0 <= s + EPS ? [{ t: t0, v: to, e: 'step' as const }] : [{ t: t0, v: was }, { t: r3(t0 + T), v: to, e: 'step' as const }])].sort((p, q) => p.t - q.t);
}
/** Lässt jemanden ab `t` etwas machen. `dur` null = bis zum Ende des Bildes oder bis etwas Neues kommt */
export function perform(r: Reel, i: number, w: Whom, t: number, move: string, dur: number | null): void {
  const [a, b] = spanOf(r, i), x = roleFor(r, i, w), at = r3(Math.min(b - 0.1, Math.max(a, x.at, t - a < 0.12 ? a : t))), end = r3(Math.min(b, dur === null ? b : at + dur)); for (const c of x.acts) if (c.move && c.at < at - 1e-3 && c.at + c.dur > at) c.dur = Math.max(0.05, r3(at - c.at)); x.acts = [...x.acts.filter((c) => !c.move || c.at < at - 1e-3 || c.at >= end - 1e-3), { at, dur: r3(end - at), move }].sort((p, q) => p.at - q.at);
}
/** Blendet jemanden für dieses Bild aus oder wieder ein */
export function hide(r: Reel, i: number, w: Whom, off: boolean): void { const [a, b] = spanOf(r, i), x = roleFor(r, i, w), k = keysFrom(x, 'visible', a, [1]); k.keys = k.keys.filter((q) => q.t < a - EPS || q.t >= b - EPS); k.keys.push({ t: r3(Math.max(a, x.at)), v: [off ? 0 : 1], e: 'step' }); if (off && x.to > b + EPS && !k.keys.some((q) => q.t < b + EPS && q.t >= b - EPS)) k.keys.push({ t: b, v: [1], e: 'step' }); k.keys.sort((p, q) => p.t - q.t); if (k.keys.every((q) => q.v[0] === 1)) x.tracks = x.tracks.filter((q) => q !== k); if (x.kind === 'part' && !x.tracks.length && !x.acts.length) r.roles = r.roles.filter((q) => q !== x); }
export const hidden = (x: RoleDoc | undefined, a: number) => { const k = x?.tracks.find((q) => q.prop === 'visible'); return !!k?.keys.length && valuesAt(k.keys, a + EPS)[0]! < 0.5; };
/** Nimmt jemanden aus diesem Bild. In anderen Bildern bleibt er. Darsteller des Schauplatzes stehen danach wieder wie im Original. */
export function dismiss(r: Reel, i: number, w: Whom): void { const [a, b] = spanOf(r, i); r.roles = r.roles.flatMap((x): RoleDoc[] => { if (whoOf(x) !== w.who || x.at >= b - EPS || x.to <= a + EPS) return [x]; const out: RoleDoc[] = []; if (x.at < a - EPS) out.push({ ...x, to: a }); if (x.to > b + EPS) out.push({ ...structuredClone(x), id: x.at < a - EPS ? w.newId() : x.id, at: b, tracks: x.tracks.map((k) => ({ ...k, keys: carry(k.keys, b) })) }); return out; }); }
/** Schlüssel ab `t`, beginnend mit dem Wert, der dort galt */ function carry(keys: readonly Key[], t: number): Key[] { return keys.length ? [{ t, v: valuesAt(keys, t), e: (keys.filter((q) => q.t <= t).at(-1) ?? keys[0]!).e ?? 'cubic' }, ...keys.filter((q) => q.t > t + EPS)] : []; }
/** Holt jemanden aus einem anderen Bild auch in dieses: dort, wo er zuletzt stand */
export function bringIn(r: Reel, i: number, x: RoleDoc, id: string): RoleDoc { const [a, b] = spanOf(r, i), from = x.to <= a ? x.to : x.at, y: RoleDoc = { ...structuredClone(x), id, at: a, to: b, acts: [], tracks: x.tracks.filter((k) => k.prop !== 'visible').map((k) => ({ ...structuredClone(k), keys: k.keys.length ? [{ t: a, v: valuesAt(k.keys, from), e: 'step' as const }] : [] })) }; r.roles.push(y); return y; }

/** Was jemand in einem Bild der Reihe nach tut */
export interface Deed { kind: 'walk' | 'turn' | 'act'; t: number; end: number; move?: string; runs?: boolean }
export function deedsOf(x: RoleDoc | undefined, a: number, b: number, tall = 1.8): Deed[] {
  if (!x) return []; const legs = legsOf(x, a, b), out: Deed[] = legs.map((l) => { const k = x.tracks.find((q) => q.prop === 'pos')!.keys; let d = 0; for (let n = l.from + 1; n <= l.to; n++) d += flat(k[n]!.v, k[n - 1]!.v); return { kind: 'walk', t: l.t0, end: l.t1, runs: d / (l.t1 - l.t0) > 1.95 * Math.sqrt(tall / 1.8) }; });
  const rot = x.tracks.find((q) => q.prop === 'rot')?.keys ?? []; for (let n = 0; n + 1 < rot.length; n++) { const p = rot[n]!, q = rot[n + 1]!; if (p.t >= a - EPS && p.t < b - EPS && p.e !== 'step' && Math.abs(p.v[1]! - q.v[1]!) > 1 && !legs.some((l) => p.t >= l.t0 - EPS && p.t < l.t1 - EPS)) out.push({ kind: 'turn', t: p.t, end: q.t }); }
  for (const c of x.acts) if (c.move && c.at >= a - EPS && c.at < b - EPS) out.push({ kind: 'act', t: c.at, end: Math.min(b, r3(c.at + c.dur)), move: c.move }); return out.sort((p, q) => p.t - q.t);
}
/** Streicht eine dieser Handlungen; nach einem gestrichenen Weg bleibt er, wo er losging. */
export function undo(r: Reel, i: number, w: Whom, d: Deed): void {
  const [a, b] = spanOf(r, i), x = roleFor(r, i, w), pos = x.tracks.find((q) => q.prop === 'pos'), rot = x.tracks.find((q) => q.prop === 'rot'); if (d.kind === 'act') { x.acts = x.acts.filter((c) => !(c.move === d.move && Math.abs(c.at - d.t) < EPS)); return; }
  if (d.kind === 'walk' && pos) { const l = legsOf(x, a, b).find((q) => Math.abs(q.t0 - d.t) < EPS); if (!l) return; const p = pos.keys[l.from]!, q = pos.keys[l.to]!, by = p.v.map((n, c) => n - q.v[c]!); pos.keys = pos.keys.filter((_, n) => n <= l.from || n > l.to).map((k) => (k.t > l.t1 && k.t < b - EPS ? { ...k, v: k.v.map((n, c) => r3(n + by[c]!)) } : k)); pos.keys[l.from]!.e = 'step'; }
  if (rot) { const at = rot.keys.findIndex((q) => Math.abs(q.t - d.t) < EPS); if (at >= 0) { rot.keys = rot.keys.filter((q, n) => n <= at || q.t > d.end + EPS); rot.keys[at]!.e = 'step'; } }
}

// ---- Wege
/** Kann man geradeaus gehen? Stufen bis Kniehöhe ja, Mauern und Abgründe nein */
function open(m: Room, a: P3, b: P3, tall: number): boolean {
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.ceil(l / 0.3)); let y = a[1], px = a[0], pz = a[2]; for (let i = 1; i <= n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[2] + ((b[2] - a[2]) * i) / n, h = m.ground(x, y, z); if (Math.abs(h - y) > 0.42) return false; for (const k of [0.32, 0.7]) if (m.blocked([px, y + tall * k, pz], [x, h + tall * k, z], i === n ? 0.05 : 0.2) !== null) return false; y = h; px = x; pz = z; } return true;
}
/** Weg um Hindernisse herum; `through` = es gibt keinen, er ginge hindurch */
export function route(m: Room | null, from: P3, to: P3, tall: number): { way: P3[]; through: boolean } {
  if (!m || open(m, from, to, tall)) return { way: [from, to], through: false }; const C = 0.5, x0 = Math.min(from[0], to[0]) - 5, z0 = Math.min(from[2], to[2]) - 5, W = Math.min(90, Math.ceil((Math.max(from[0], to[0]) + 5 - x0) / C)), H = Math.min(90, Math.ceil((Math.max(from[2], to[2]) + 5 - z0) / C)), cell = (p: P3) => Math.min(W - 1, Math.max(0, Math.round((p[0] - x0) / C))) + Math.min(H - 1, Math.max(0, Math.round((p[2] - z0) / C))) * W, goal = cell(to), s = cell(from);
  const cost = new Map([[s, 0]]), back = new Map<number, number>(), at = new Map<number, P3>([[s, from]]), todo: [number, number][] = [[0, s]], done = new Set<number>(), spot = (c: number, y: number): P3 => { const x = x0 + (c % W) * C, z = z0 + Math.floor(c / W) * C; return [x, m.ground(x, y, z), z]; }, rest = (c: number) => Math.hypot((c % W) - (goal % W), Math.floor(c / W) - Math.floor(goal / W)) * C;
  while (todo.length) {
    let k = 0; for (let i = 1; i < todo.length; i++) if (todo[i]![0] < todo[k]![0]) k = i; const [, c] = todo.splice(k, 1)[0]!; if (done.has(c)) continue; done.add(c); const p = at.get(c)!;
    if (c === goal || (rest(c) < 1 && open(m, p, to, tall))) { const way: P3[] = [to]; for (let q: number | undefined = c; q !== undefined; q = back.get(q)) way.unshift(at.get(q)!); /* gerade ziehen */ const out: P3[] = [way[0]!]; for (let i = 0; i < way.length - 1;) { let j = way.length - 1; while (j > i + 1 && !open(m, way[i]!, way[j]!, tall)) j--; out.push(way[j]!); i = j; } return { way: out, through: false }; }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const) { const x = (c % W) + dx, z = Math.floor(c / W) + dz; if (x < 0 || z < 0 || x >= W || z >= H) continue; const n = x + z * W; if (done.has(n)) continue; const g = cost.get(c)! + Math.hypot(dx, dz) * C; if (g >= (cost.get(n) ?? Infinity)) continue; const q = spot(n, p[1]); if (!open(m, p, q, tall)) continue; cost.set(n, g); back.set(n, c); at.set(n, q); todo.push([g + rest(n), n]); }
  }
  return { way: [from, to], through: true };
}
