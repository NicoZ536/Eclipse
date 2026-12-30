/**
 * Rechnung der Karte „Kamera“: aus wenigen Angaben (wen, wie nah, von wo, was sie tut) wird eine Kamerafahrt, quer und hochkant.
 * Reine Zahlen. Was im Bild steht und wie der Raum aussieht, misst der Spielteil (game/survey.ts) und reicht es als `Take` herein.
 */
import { barsFor } from '../../../../film/frame';
import { cameraAt } from '../../../../film/camera';
import { type CamKey, type CamPath, type CutDoc, type Format, type P3, type PlanDoc, type Reel, type RoleDoc, starts } from '../../../../pack/shape/cutscenes';
import { type Key, thin, valuesAt } from '../../../../pack/shape/keys';
import type { Room } from '../game/solid';
import type { Drive, Framing, ShotPlan, Side } from './contract';

export interface Box { lo: P3; hi: P3 }
/** Jemand zu einer Zeit: Standort der Füße, Blickrichtung (Bogenmaß, 0 = +z), Maße im eigenen Rahmen (m, Blick nach +z, linke Hand nach +x) */
export interface Pose { t: number; p: P3; yaw: number; /** Maßstab, in `body` und `head` schon enthalten */ k: number; body: Box; head: Box; seen: boolean }
/** Wer in einer Einstellung zu sehen ist. `who`: Kennung der Rolle, bei Darstellern des Schauplatzes ihr Verweis */
export interface Person { who: string; name: string; poses: Pose[]; /** Gegenstand: „Alle“ meint ihn nicht mit */ thing?: boolean }
/** Vermessene Einstellung. Die Rollen sind herausgerechnet: Rückt später eine Figur, stimmt die Messung weiter und `standing` setzt sie an ihren neuen Ort. */
export interface Take { sig: string; people: Person[]; room: Room | null }

export const whoOf = (r: Pick<RoleDoc, 'id' | 'kind' | 'ref'>) => (r.kind === 'part' ? r.ref : r.id);
const DEG = Math.PI / 180, r3 = (x: number) => Math.round(x * 1000) / 1000, clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), smooth = (u: number) => u * u * (3 - 2 * u);
const add = (a: P3, b: P3, k = 1): P3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a: P3, b: P3): P3 => add(a, b, -1), dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const track = (r: RoleDoc | undefined, prop: string) => r?.tracks.find((x) => x.prop === prop && !x.mute && x.keys.length);

// ---- Wer steht wo
/** Setzt die Rollen in eine Messung ein: `t` läuft ab dem Beginn der Einstellung. */
export function standing(take: Take, r: Reel, cut: number): Person[] {
  const from = starts(r.cuts)[cut]!, last = from + r.cuts[cut]!.dur - 0.002; /* Am Schnitt gilt schon das nächste Bild */ return take.people.flatMap((x): Person[] => {
    const roles = r.roles.filter((q) => whoOf(q) === x.who && !q.mute), own = roles.some((q) => q.kind !== 'part'); if (own && !roles.length) return [];
    return [{ ...x, poses: x.poses.map((q): Pose => {
      const t = Math.min(last, from + q.t), role = roles.find((y) => t >= y.at - 1e-6 && t < y.to + 1e-6); if (!role) return own ? { ...q, seen: false } : q;
      const v = (prop: string, rest: number[]) => { const k = track(role, prop); return k ? valuesAt(k.keys, t) : rest; }, p = v('pos', [0, 0, 0]), size = Math.max(0.001, v('scale', [1])[0]!), grow = (b: Box): Box => (size === 1 ? b : { lo: b.lo.map((n) => n * size) as P3, hi: b.hi.map((n) => n * size) as P3 });
      return { t: q.t, p: [q.p[0] + p[0]!, q.p[1] + p[1]!, q.p[2] + p[2]!], yaw: q.yaw + v('rot', [0, 0, 0])[1]! * DEG, k: q.k * size, body: grow(q.body), head: grow(q.head), seen: q.seen && v('visible', [1])[0]! >= 0.5 };
    }) }];
  });
}
/** Lage zu einer Zeit, zwischen den Messungen gemittelt */
export function poseAt(l: readonly Pose[], t: number): Pose { let i = 0; while (i < l.length - 2 && l[i + 1]!.t <= t) i++; const a = l[i]!, b = l[i + 1]; if (!b || t <= a.t) return a; const k = clamp((t - a.t) / Math.max(1e-6, b.t - a.t), 0, 1), d = Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)); return { ...(k < 0.5 ? a : b), t, p: a.p.map((x, n) => x + (b.p[n]! - x) * k) as P3, yaw: a.yaw + d * k }; }
export const sees = (x: Person, dur: number) => x.poses.some((q) => q.seen && q.t <= dur);

// ---- Bildausschnitt
/** Bildwinkel je Nähe, quer und hochkant */ const LENS: Record<Framing, [wide: number, tall: number]> = { wide: [42, 54], full: [36, 48], half: [32, 42], near: [28, 37], face: [24, 32] };
/** Sicherer Teil des Bildes: zwischen den Balken und noch etwas Rand, für jedes Gerät. quer: vom Tablet bis zum breiten Schirm, hochkant: bis zum schmalen Telefon */
const SAFE: Record<Format, { v: number; aspect: number }> = { wide: { v: 0.72, aspect: 1.44 }, tall: { v: 0.685, aspect: 0.45 } };
export const visible = (aspect: number) => { const b = barsFor(aspect); return 1 - b.top - b.bottom; };
/** Teil einer Figur, der bei dieser Nähe ganz im Bild sein soll, samt Luft darum; im Rahmen der Figur */
export function portion(q: Pick<Pose, 'body' | 'head'>, f: Framing): Box {
  const h = q.head, b: Box = { lo: q.body.lo.map((x, k) => Math.min(x, h.lo[k]!)) as P3, hi: q.body.hi.map((x, k) => Math.max(x, h.hi[k]!)) as P3 }, H = Math.max(0.1, b.hi[1] - b.lo[1]), hh = Math.max(0.06, h.hi[1] - h.lo[1]), hc = mid(h), bc = mid(b), around = (c: P3, rx: number, rz: number, lo: number, hi: number): Box => ({ lo: [c[0] - rx, lo, c[2] - rz], hi: [c[0] + rx, hi, c[2] + rz] }), wx = (h.hi[0] - h.lo[0]) / 2, wz = (h.hi[2] - h.lo[2]) / 2, /* Geweih und Helmzier gehören bei „Halb“ noch dazu, erhobene Arme nicht ganz */ top = f === 'wide' || f === 'full' ? b.hi[1] : f === 'half' ? Math.min(b.hi[1], h.hi[1] + hh * 1.3) : h.hi[1];
  switch (f) {
    case 'wide': return { lo: [b.lo[0] - H * 0.5, b.lo[1] - H * 0.42, b.lo[2] - H * 0.5], hi: [b.hi[0] + H * 0.5, top + H * 0.85, b.hi[2] + H * 0.5] };
    case 'full': return { lo: [b.lo[0], b.lo[1] - H * 0.05, b.lo[2]], hi: [b.hi[0], top + H * 0.09, b.hi[2]] };
    case 'half': { const c: P3 = [hc[0] * 0.7 + bc[0] * 0.3, 0, hc[2] * 0.7 + bc[2] * 0.3], rx = Math.max(H * 0.17, wx + Math.abs(c[0] - hc[0])), rz = Math.max(H * 0.17, wz + Math.abs(c[2] - hc[2])); return around(c, rx, rz, Math.max(b.lo[1], Math.min(h.lo[1] - hh * 0.4, top - Math.max(H * 0.54, hh * 2.05))), top + H * 0.05); }
    case 'near': return around(hc, wx * 1.12, wz * 1.12, h.lo[1] - clamp(H * 0.36 - hh * 1.2, hh * 0.3, hh * 0.75), top + hh * 0.2);
    case 'face': return around(hc, wx * 1.05, wz * 1.05, h.lo[1] - hh * 0.12, top + hh * 0.12);
  }
}
const mid = (b: Box): P3 => [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, (b.lo[2] + b.hi[2]) / 2];
const world = (q: Pose, v: P3): P3 => { const c = Math.cos(q.yaw), s = Math.sin(q.yaw); return [q.p[0] + v[0] * c + v[2] * s, q.p[1] + v[1], q.p[2] - v[0] * s + v[2] * c]; };
export const corners = (q: Pose, b: Box): P3[] => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => world(q, [i & 1 ? b.hi[0] : b.lo[0], i & 2 ? b.hi[1] : b.lo[1], i & 4 ? b.hi[2] : b.lo[2]]));
/** Liegt der Punkt in dieser Figur oder näher als `near` an ihr? */
export function inside(q: Pose, p: P3, near: number): boolean { const d = sub(p, q.p), c = Math.cos(q.yaw), s = Math.sin(q.yaw), l: P3 = [d[0] * c - d[2] * s, d[1], d[0] * s + d[2] * c]; return l.every((v, k) => v > q.body.lo[k]! - near && v < q.body.hi[k]! + near); }
/** Steht die Figur zwischen zwei Punkten? */
function between(q: Pose, a: P3, b: P3): boolean { const c = Math.cos(q.yaw), s = Math.sin(q.yaw), loc = (p: P3): P3 => { const d = sub(p, q.p); return [d[0] * c - d[2] * s, d[1], d[0] * s + d[2] * c]; }, o = loc(a), v = sub(loc(b), o); let lo = 0, hi = 1; for (let k = 0; k < 3; k++) { const w = (q.body.hi[k]! - q.body.lo[k]!) * (k === 1 ? 0 : 0.18), x0 = q.body.lo[k]! + w, x1 = q.body.hi[k]! - w; if (Math.abs(v[k]!) < 1e-6) { if (o[k]! < x0 || o[k]! > x1) return false; continue; } const t0 = (x0 - o[k]!) / v[k]!, t1 = (x1 - o[k]!) / v[k]!; lo = Math.max(lo, Math.min(t0, t1)); hi = Math.min(hi, Math.max(t0, t1)); } return hi > lo; }

// ---- Fahrt
const AROUND: Record<Side, number> = { front: 0, frontLeft: 42, frontRight: -42, left: 90, right: -90, back: 180 };
interface Aim { t: number; /** Bildmitte */ l: P3; /** Ecken des Ausschnitts */ box: P3[]; heads: P3[]; /** Beine, wo sie zu sehen sein sollen */ legs: P3[]; poses: Pose[] }
/** Mittlere Blickrichtung aller Gezeigten. Stehen sie einander gegenüber, schaut man quer auf beide; `eye` entscheidet, von welcher Seite. */
function facing(aims: readonly Aim[], eye: P3 | null): number {
  let x = 0, z = 0; for (const a of aims) for (const q of a.poses) { x += Math.sin(q.yaw); z += Math.cos(q.yaw); } const n = aims.reduce((s, a) => s + a.poses.length, 0) || 1; if (Math.hypot(x, z) / n > 0.35) return Math.atan2(x, z);
  const l = aims[0]!.poses; if (l.length < 2) return l[0]?.yaw ?? 0; let far = 0, line: P3 = [1, 0, 0]; for (const a of l) for (const b of l) { const d = sub(b.p, a.p), w = Math.hypot(d[0], d[2]); if (w > far) { far = w; line = d; } } const yaw = Math.atan2(-line[2], line[0]), side = eye ? (eye[0] - aims[0]!.l[0]) * Math.sin(yaw) + (eye[2] - aims[0]!.l[2]) * Math.cos(yaw) : 1; return side < 0 ? yaw + Math.PI : yaw;
}
/** Glättet eine Reihe von Punkten über `sigma` Sekunden: Atem und Schritte sollen das Bild nicht schaukeln. */
function calm(l: readonly { t: number; v: P3 }[], sigma: number): P3[] { return l.map((a) => { const s: P3 = [0, 0, 0]; let w = 0; for (const b of l) { const g = Math.exp(-(((b.t - a.t) / sigma) ** 2) / 2); w += g; for (let k = 0; k < 3; k++) s[k]! += b.v[k]! * g; } return s.map((x) => x / w) as P3; }); }
const dirOf = (yaw: number, el: number): P3 => [Math.sin(yaw) * Math.cos(el), Math.sin(el), Math.cos(yaw) * Math.cos(el)], axes = (d: P3): { r: P3; u: P3 } => { const w = Math.hypot(d[0], d[2]) || 1, r: P3 = [d[2] / w, 0, -d[0] / w]; return { r, u: [d[1] * r[2] - d[2] * r[1], d[2] * r[0] - d[0] * r[2], d[0] * r[1] - d[1] * r[0]] }; };
/** Halbe Öffnung des sicheren Bildes als Tangens */ const opening = (fov: number, f: Format) => { const v = Math.tan((fov * DEG) / 2); return { x: v * SAFE[f].aspect, y: v * SAFE[f].v }; };
/** So weit muss die Kamera in Richtung `d` weg, damit alle Punkte ins Bild passen */
function room(box: readonly P3[], l: P3, d: P3, fov: number, f: Format): number { const { r, u } = axes(d), o = opening(fov, f); let far = 0; for (const p of box) { const v = sub(p, l); far = Math.max(far, dot(v, d) + Math.max(Math.abs(dot(v, r)) / o.x, Math.abs(dot(v, u)) / o.y, 0.12)); } return far; }
/** Bildwinkel, mit dem dieselben Punkte aus geringerem Abstand noch passen */
function widen(box: readonly P3[], l: P3, d: P3, dist: number, f: Format): number { const { r, u } = axes(d); let t = 0; for (const p of box) { const v = sub(p, l), far = Math.max(0.05, dist - dot(v, d)); t = Math.max(t, Math.abs(dot(v, r)) / far / SAFE[f].aspect, Math.abs(dot(v, u)) / far / SAFE[f].v); } return (2 * Math.atan(t)) / DEG; }

interface Way { yaw: number; el: number; pull: number }
/** Auswege, wenn der gewünschte Platz nicht frei ist: der nächstliegende zuerst */
const WAYS: readonly Way[] = [0, 12, -12, 25, -25, 42, -42, 65, -65, 95, -95, 140, -140].flatMap((yaw) => [0, 8, 18, 30, 45, 62].flatMap((el) => [1, 0.8, 0.62, 0.46].map((pull) => ({ yaw, el, pull })))).sort((a, b) => price(a) - price(b));
/** Was ein Umweg kostet, gemessen an verdeckter Sicht */ const TOLL = 0.03;
function price(w: Way) { return Math.abs(w.yaw) / 25 + w.el / 16 + (1 - w.pull) * 2.6; }
interface Shot { t: number; p: P3; l: P3; fov: number }

function drive(plan: ShotPlan, aims: readonly Aim[], dur: number, f: Format, yaw: number, w: Way): Shot[] | null {
  const a = clamp(plan.amount, 0, 1), H = Math.max(...aims[0]!.poses.map((q) => q.body.hi[1] - q.body.lo[1]), 0.1), lens = LENS[plan.framing][f === 'wide' ? 0 : 1], base = plan.framing === 'wide' ? 11 : plan.framing === 'full' ? 5 : 2.5, u = (t: number) => (dur > 0 ? smooth(clamp(t / dur, 0, 1)) : 0);
  // Große schaut man leicht von unten an, sonst sähe man nur ihren Rücken; Kleine auf ihrer Höhe
  const el0 = (base - clamp((H - 2.6) * 2.2, 0, 13)) + w.el, turn = plan.drive === 'orbit' ? 30 + 150 * a : 0, lift = plan.drive === 'rise' || plan.drive === 'sink' ? 12 + 38 * a : 0;
  const dirs = aims.map((x) => { const k = u(x.t), el = clamp(el0 + lift * (plan.drive === 'sink' ? 1 - k : k), -20, 80); return dirOf(yaw + (w.yaw + turn * k) * DEG, el * DEG); });
  const pan = plan.drive === 'left' || plan.drive === 'right', need = Math.max(...aims.map((x, i) => room(x.box, x.l, dirs[i]!, lens, f))) * (pan ? 1.12 + 0.4 * a : 1), zoom = plan.drive === 'in' || plan.drive === 'out' ? 0.35 + 0.95 * a : 0, dist = need * w.pull; let fov = lens;
  if (w.pull < 1) { fov = Math.max(lens, ...aims.map((x, i) => widen(x.box, x.l, dirs[i]!, dist, f))); if (fov > (f === 'wide' ? 62 : 76)) return null; }
  /* „Steht still“ bei einer Figur, die unterwegs ist: ein Stativ, das ihr nachsieht. Es steht so, dass sie nie näher kommt als gewünscht. */
  const walks = Math.max(...aims.map((x) => Math.hypot(x.l[0] - aims[0]!.l[0], x.l[2] - aims[0]!.l[2]))) > 0.4, tripod = plan.drive === 'still' && walks; let stand: P3 | null = null; if (tripod) { const d = dirs[0]!, m = aims.reduce<P3>((s, x) => add(s, x.l, 1 / aims.length), [0, 0, 0]), ahead = Math.max(...aims.map((x) => dot(sub(x.l, m), d))); stand = add(m, d, dist + ahead); }
  return aims.map((x, i) => { const k = u(x.t), d = dirs[i]!, D = dist * (1 + zoom * (plan.drive === 'in' ? 1 - k : k)), p = stand ?? add(x.l, d, D); let l = x.l;
    if (pan) { const { r } = axes(d), o = opening(fov, f), wide = Math.max(...x.box.map((c) => Math.abs(dot(sub(c, x.l), r)) / Math.max(0.05, D - dot(sub(c, x.l), d)))), slack = Math.max(0, Math.atan(o.x) - Math.atan(wide)) * (0.45 + 0.5 * a), by = slack * (plan.drive === 'left' ? 2 * k - 1 : 1 - 2 * k), v = sub(x.l, p), c = Math.cos(by), s = Math.sin(by); l = add(p, [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]); }
    return { t: x.t, p, l, fov }; });
}
/** Wie sehr steht etwas im Weg? 0 = freie Sicht und freier Platz für die Kamera. Ab 1 ist ein Gesicht verdeckt oder die Kamera steckt fest; darunter ragt nur etwas ins Bild. */
function trouble(at: readonly Shot[], aims: readonly Aim[], all: readonly Person[], space: Room | null, stop: number): number {
  let bad = 0;
  for (let i = 0; i < at.length; i++) {
    const { p, t } = at[i]!, x = aims[i]!, feet = Math.min(...x.poses.map((q) => q.p[1] + Math.min(0, q.body.lo[1])));
    if (space) {
      for (const h of x.heads) if (space.blocked(h, p, 0.3) !== null) bad += 1 / x.heads.length; if (space.blocked(x.l, p, 0.3) !== null) bad += 0.12; for (const h of x.legs) if (space.blocked(h, p, 0.3) !== null) bad += 0.35 / x.legs.length;
      const low = space.floor(p[0], p[1], p[2]); if (low !== null ? p[1] - low < 0.16 : p[1] < feet + 0.12) bad += 1; for (const d of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]] as P3[]) if (space.ray(p, d, 0.22)) bad += 0.5;
    } else if (p[1] < feet + 0.12) bad += 1;
    for (const y of all) { const q = poseAt(y.poses, t); if (!q.seen) continue; if (inside(q, p, 0.28)) bad += 2; else if (!x.poses.some((z) => z.p === q.p || Math.hypot(...sub(z.p, q.p)) < 1e-6) && x.heads.some((h) => between(q, h, p))) bad += 0.5; }
    if (bad / at.length > stop) return bad / at.length;
  } return bad / at.length;
}

export interface Result { path: CamPath; /** freie Sicht über die ganze Fahrt */ clear: boolean; /** Der gewünschte Platz war nicht frei, die Kamera steht daneben */ moved: boolean }
/** Rechnet die Fahrt. null = von den Gewünschten ist niemand zu sehen. `eye`: jetziger Kameraort, er entscheidet nur bei Gleichstand. */
export function shoot(plan: ShotPlan, people: readonly Person[], space: Room | null, dur: number, eye: P3 | null = null): Result | null {
  const seen = people.filter((x) => sees(x, dur)), folk = seen.filter((x) => !x.thing), who = plan.who ? seen.filter((x) => x.who === plan.who) : folk.length ? folk : seen; if (!who.length) return null;
  const n = Math.max(2, Math.min(80, Math.ceil(dur / 0.15))), times = Array.from({ length: n + 1 }, (_, i) => (dur * i) / n);
  const raw = times.map((t) => ({ t, l: who.map((x) => poseAt(x.poses, t)).filter((q) => q.seen) })); /* Ist zwischendurch niemand zu sehen, bleibt die Kamera, wo sie war */ let hold = raw.find((x) => x.l.length)?.l; if (!hold) return null; for (const x of raw) { if (x.l.length) hold = x.l; else x.l = hold; }
  /* Der Weg der Füße gilt genau; nur was die Haltung dazutut, wird beruhigt */
  const feet = raw.map((x): P3 => { const s: P3 = [0, 0, 0]; for (const y of x.l) for (let k = 0; k < 3; k++) s[k]! += y.p[k]! / x.l.length; return s; }), boxes = raw.map((x) => x.l.flatMap((y) => corners(y, portion(y, plan.framing)))), centre = boxes.map((b): P3 => mid({ lo: [0, 1, 2].map((k) => Math.min(...b.map((p) => p[k]!))) as P3, hi: [0, 1, 2].map((k) => Math.max(...b.map((p) => p[k]!))) as P3 }));
  const off = centre.map((c, i) => ({ t: raw[i]!.t, v: sub(c, feet[i]!) })), size = Math.max(...boxes[0]!.map((p) => Math.abs(p[1] - centre[0]![1]))) * 2, spread = Math.max(...[0, 1, 2].map((k) => Math.max(...off.map((o) => o.v[k]!)) - Math.min(...off.map((o) => o.v[k]!)))), middle = [0, 1, 2].map((k) => (Math.max(...off.map((o) => o.v[k]!)) + Math.min(...off.map((o) => o.v[k]!))) / 2) as P3, soft = spread < size * 0.22 ? off.map(() => middle) : calm(off, 0.28);
  const stays = Math.max(...feet.map((p) => Math.hypot(...sub(p, feet[0]!)))) < 0.12 ? feet[0]! : null, aims = raw.map((x, i): Aim => ({ t: x.t, l: add(stays ?? feet[i]!, soft[i]!), box: boxes[i]!, heads: x.l.map((y) => world(y, mid(y.head))), legs: plan.framing === 'full' || plan.framing === 'wide' ? x.l.map((y) => world(y, [0, y.body.lo[1] + (y.body.hi[1] - y.body.lo[1]) * 0.15, 0])) : [], poses: x.l }));
  const yaw = facing(aims, eye) + AROUND[plan.side] * DEG; let clear = true, moved = false;
  const make = (f: Format): CamKey[] => {
    let best: { s: Shot[]; bad: number; w: Way } | null = null; const few = aims.length > 14 ? aims.filter((_, i) => i % Math.ceil(aims.length / 14) === 0 || i === aims.length - 1) : aims;
    for (const w of WAYS) { if (best && best.bad + price(best.w) * TOLL <= price(w) * TOLL) break; const s = drive(plan, few, dur, f, yaw, w); if (!s) continue; const bad = trouble(s, few, seen, space, best ? best.bad + price(best.w) * TOLL : Infinity); if (!best || bad + price(w) * TOLL < best.bad + price(best.w) * TOLL - 1e-6) best = { s, bad, w }; if (bad === 0) break; }
    const full = few === aims ? best!.s : drive(plan, aims, dur, f, yaw, best!.w) ?? best!.s; if (best!.bad > 0.48) clear = false; if (best!.w !== WAYS[0]) moved = true;
    const keys = thin(full.map((k): Key => ({ t: k.t, v: [...k.p, ...k.l] })), clamp(size * 0.006, 0.002, 0.02)), fov = Math.round(full[0]!.fov * 10) / 10; return keys.map((k) => ({ t: r3(k.t), p: k.v.slice(0, 3).map(r3) as P3, l: k.v.slice(3, 6).map(r3) as P3, fov }));
  };
  return { path: { wide: make('wide'), tall: make('tall') }, clear, moved };
}

// ---- Am Film
/** Kennzeichen einer Fahrt */
export function markOf(p: CamPath | undefined): string { let a = 2166136261, b = 5381; for (const c of JSON.stringify([p?.wide, p?.tall])) { const n = c.charCodeAt(0); a = Math.imul(a ^ n, 16777619) >>> 0; b = (Math.imul(b, 33) + n) >>> 0; } return a.toString(36) + b.toString(36); }
/** Geltender Plan einer Einstellung; null = die Kamera wurde von Hand gesetzt */
export function planOf(r: Reel, c: CutDoc | null | undefined): PlanDoc | null { return c?.plan && c.plan.mark === markOf(r.cams[c.id]) ? c.plan : null; }
export function putPlan(r: Reel, id: string, plan: ShotPlan, path: CamPath): void { const c = r.cuts.find((x) => x.id === id); if (!c) return; r.cams[id] = path; c.plan = { who: plan.who, framing: plan.framing, side: plan.side, drive: plan.drive, amount: r3(plan.amount), mark: markOf(path) }; }
const DEFAULT: ShotPlan = { who: '', framing: 'full', side: 'front', drive: 'still', amount: 0.4 };
export const freshPlan = (who = ''): ShotPlan => ({ ...DEFAULT, who });
/** Alles, wovon das Bild einer Einstellung abhängt, ohne die Kamera selbst */
function inputs(r: Reel, i: number): string { const c = r.cuts[i]!, a = starts(r.cuts)[i]!, b = a + c.dur, near = (t: number) => Math.round((t - a) * 1000) / 1000, n = Math.max(2, Math.ceil(c.dur / 0.25)), path = (k: { keys: Key[] }) => Array.from({ length: n + 1 }, (_, j) => valuesAt(k.keys, Math.min(b - 0.002, a + (c.dur * j) / n)).map((v) => Math.round(v * 1000) / 1000)); return JSON.stringify([c.dur, c.set, c.film, c.cut, c.skip, c.speed, r.roles.filter((x) => x.at < b && x.to > a && x.kind !== 'lamp').map((x) => [whoOf(x), x.ref, near(Math.max(a, x.at)), near(Math.min(b, x.to)), x.mute, x.tracks.filter((k) => k.prop !== 'color').map((k) => [k.prop, k.mute, k.keys.length ? path(k) : 0]), x.acts.filter((y) => y.at < b && y.at + y.dur > a).map((y) => [near(y.at), y.dur, y.move, y.take, y.clip])])]); }
/** Zieht die Kamera aller Einstellungen nach, deren Figuren sich geändert haben. Von Hand gesetzte Fahrten bleiben. Liefert, wo eine Messung fehlt. */
export function follow(r: Reel, was: Reel, takeOf: (cut: CutDoc) => Take | null): string[] {
  const lacks: string[] = []; r.cuts.forEach((c, i) => { const plan = planOf(r, c), old = was.cuts.findIndex((x) => x.id === c.id); if (!plan || old < 0 || inputs(r, i) === inputs(was, old)) return; const take = takeOf(c); if (!take) { lacks.push(c.id); return; } aim(r, i, plan, take); }); return lacks;
}
/** Rechnet eine Einstellung nach ihrem Plan. Ist der Gezeigte fort, zeigt sie alle. `false` = niemand zu sehen, die Kamera bleibt */
export function aim(r: Reel, i: number, plan: ShotPlan, take: Take): Result | null { const c = r.cuts[i]!, people = standing(take, r, i), eye = r.cams[c.id]?.wide[0]?.p ?? null, go = (p: ShotPlan) => shoot(p, people, take.room, c.dur, eye), got = go(plan) ?? (plan.who ? go({ ...plan, who: '' }) : null); if (!got) return null; putPlan(r, c.id, people.some((x) => x.who === plan.who && sees(x, c.dur)) ? plan : { ...plan, who: '' }, got.path); return got; }

/** Freie Ansicht als Kamera: für die ganze Einstellung, nur ihren Anfang oder nur ihr Ende. Die andere Fassung wird abgeleitet. */
export function viewFrom(path: CamPath | undefined, which: 'all' | 'start' | 'end', v: { p: P3; l: P3; fov: number }, dur: number, format: Format, space: Room | null = null): CamPath {
  const key = (t: number, x: { p: P3; l: P3; fov: number }): CamKey => ({ t, p: x.p.map(r3) as P3, l: x.l.map(r3) as P3, fov: x.fov }), at = (t: number) => { const c = cameraAt(path!, t, format === 'wide' ? 1.78 : 0.46, true); return { p: c.p, l: c.l, fov: Math.round(c.fov * 10) / 10 }; };
  const keys = which === 'all' || !path ? [key(0, v)] : which === 'start' ? [key(0, v), key(r3(dur), at(dur))] : [key(0, at(0)), key(r3(dur), v)], k = format === 'wide' ? 1.3 : 1 / 1.3, w = format === 'wide' ? 1.28 : 1 / 1.28;
  const other = keys.map((q): CamKey => { let f = k; const d = Math.hypot(...sub(q.p, q.l)); if (f > 1 && space && d > 1e-3) { /* beim Zurückgehen nicht in die Wand */ const back = add(q.p, sub(q.p, q.l), (f - 1) + 0.3 / d), hit = space.blocked(q.p, back); if (hit !== null) f = Math.max(1, 1 + (hit - 0.3) / d); } return { t: q.t, p: add(q.l, sub(q.p, q.l), f).map(r3) as P3, l: q.l, fov: Math.round(clamp(q.fov! * w * (k > 1 ? k / f : 1), 12, 78) * 10) / 10 }; });
  return { ...(format === 'wide' ? { wide: keys, tall: other } : { wide: other, tall: keys }) };
}
export const SIDES_TEXT: Record<Side, string> = { front: 'von vorn', frontLeft: 'schräg links', frontRight: 'schräg rechts', left: 'von links', right: 'von rechts', back: 'von hinten' };
export const FRAMINGS_TEXT: Record<Framing, string> = { wide: 'Weit weg', full: 'Ganz', half: 'Halb', near: 'Nah', face: 'Gesicht' };
export const DRIVES_TEXT: Record<Drive, string> = { still: 'steht still', in: 'geht näher heran', out: 'geht weiter weg', left: 'schwenkt nach links', right: 'schwenkt nach rechts', rise: 'steigt', sink: 'sinkt', orbit: 'umkreist', follow: 'folgt der Figur' };
