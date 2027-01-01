/**
 * Tastet Bewegungen an einer eigenen, unsichtbaren Figur ab: Die gezeigte läuft derweil ungestört weiter. Gerechnet wird in kleinen Schritten.
 * `Reel` hält das Ergebnis; `Bench` stellt daraus jede Haltung wieder her, auch mit einem Clip darauf, ohne das Spiel zu bemühen.
 */
import * as THREE from 'three';
import type { Actor } from '../../../../contracts/sim';
import { BoneState } from '../../../../render/figures/anim/biped';
import { RiggedFigure } from '../../../../render/figures/figure';
import type { FigureModel } from '../../../../render/figures/model';
import type { QualitySettings } from '../../../../render/quality';
import { type Motion, momentOf } from '../../../../pack/motion/clips';
import { type Fit, fitting } from '../../../../pack/motion/keyfit';
import { Subject, type Timing } from '../../../../pack/motion/subject';
import { Local, ORDER, pose } from '../../../../pack/motion/skeleton';
import { type ClipDoc, type Track, blankClip } from '../../../../pack/shape/clips';
import type { Key } from '../../../../pack/shape/keys';

const DEG = 180 / Math.PI, e = new THREE.Euler();
const near = (x: number, to: number) => x - 360 * Math.round((x - to) / 360);
/** Drehung als Winkel, unter allen gleichwertigen Angaben die nächste an `was`: So springt keine Kurve */
export function angles(a: THREE.Quaternion, was: readonly number[] = [0, 0, 0]): number[] { e.setFromQuaternion(a, ORDER); const one = [e.x * DEG, e.y * DEG, e.z * DEG], two = [180 - one[0]!, one[1]! + 180, one[2]! + 180], fit = (l: number[]) => l.map((x, i) => near(x, was[i]!)), cost = (l: number[]) => l.reduce((s, x, i) => s + Math.abs(x - was[i]!), 0), f1 = fit(one), f2 = fit(two); return cost(f1) <= cost(f2) + 1e-6 ? f1 : f2; }

/** Ein Fuß setzt auf */ export interface Step { bone: string; u: number }
/** Abgetastete Bewegung: örtliche Haltung je Bild. `u` zählt in der Uhr des Clips, `sec` in Sekunden */
export interface Reel { rig: FigureModel['rig']; move: string; take: number; clock: ClipDoc['clock']; timing: Timing; fps: number; sec: number[]; u: number[]; q: Float32Array[]; p: Float32Array[]; s: Float32Array[]; /** Ort jedes Knochens im Raum der Figur */ at: Float32Array[]; steps: Step[] }
export const clockOf = (move: string): ClipDoc['clock'] => (move === 'walk' || move === 'run' || move === 'sprint' ? 'gait' : move === 'idle' ? 'sec' : 'move');
/** Knochen, die ein Clip aus Schlüsselbildern selbst führt. Stoff, Haar und Gesicht rechnet weiter das Spiel. */
export function bonesOf(r: FigureModel['rig']): { ids: number[]; body: number } { const body = r.kind === 'quad' ? 19 : 23, head = r.id('head'), chains = new Set(r.chains.flatMap((c) => Array.from({ length: c.count }, (_, i) => c.first + i))), inHead = (i: number): boolean => i === head || (i >= 0 && inHead(r.parent[i]!)); return { ids: r.names.flatMap((_, i) => (chains.has(i) || (i >= body && inHead(i)) ? [] : [i])), body }; }

interface Loose { stand(): void; chains: { step(...a: unknown[]): void } }
export class Sampler {
  readonly fig: RiggedFigure; private subject: Subject; private shot: (() => void) | null = null;
  constructor(model: FigureModel, q: QualitySettings, base: Partial<Actor>, motion: Motion) {
    const f = (this.fig = new RiggedFigure(model, q)), loose = f as unknown as Loose, stand = loose.stand;
    /* Stoff und Haar entfallen hier: An ihrer Stelle wird die fertige Haltung gelesen, noch ehe ein Clip darüberkäme. */
    const blind = () => { loose.chains.step = () => { this.shot?.(); }; }; loose.stand = function (this: Loose) { stand.call(this); blind(); }; blind(); this.subject = new Subject(f, base, motion);
  }
  *run(move: string, take: number): Generator<void, Reel> {
    const s = this.subject, timing = { ...s.show(move, take) }, /* Wer schwebt, macht keine Schritte: Sein Gang zählt in Sekunden wie der Stand */ floats = clockOf(move) === 'gait' && Math.max(...timing.u) - Math.min(...timing.u) < 0.5, /* Lange Zustände: Die Clipuhr ist abgelaufen, der Leib regt sich weiter. Auch dann zählen Sekunden, sonst stünde er still */ spent = clockOf(move) === 'move' && timing.end < 1.5 && !timing.loops && timing.u.findIndex((u) => u >= timing.end - 1e-3) / 60 < timing.dur * 0.85 && timing.u.some((u) => u >= timing.end - 1e-3), clock = floats || spent ? 'sec' : clockOf(move), idle = move === 'idle' || floats; if (idle) s.timing = { ...timing, dur: IDLE[1] }; const dur = s.timing.dur, fps = idle || dur > 9 ? 30 : 60, n = Math.max(2, Math.ceil(dur * fps - 1e-6)), r = this.fig.S.rig, out: Reel = { rig: r, move, take, clock, timing, fps, sec: [], u: [], q: [], p: [], s: [], at: [], steps: [] }; yield;
    let L: Local | null = null; const read = () => { const S = this.fig.S; if (L?.S !== S) L = new Local(S); L.read(); };
    /* Die Zeit, wie sie der Clip im Spiel sieht: Zwischen zwei Bildern läuft sie bei schnellen Schlägen nicht gleichmäßig */ const own: ClipDoc = { ...blankClip('', { kind: 'figure', figure: '', move }), clock }, clockAt = (t: number) => { const x = clock === 'sec' ? -1 : momentOf(this.fig, s.actor, own); return Math.round((clock === 'sec' ? t : x !== null && x >= 0 ? x : s.uOf(t)) * 1e4) / 1e4; }, N = r.names.length;
    const take_ = (t: number, fresh: boolean, at: number): boolean => { this.shot = read; s.seek(t, fresh); this.shot = null; if (!L) read(); const l = L!, u = clockAt(t); if (at > 0 && u <= out.u[at - 1]!) return false; if (at < out.u.length && u >= out.u[at]!) return false; const q = new Float32Array(N * 4), p = new Float32Array(N * 3), w = new Float32Array(N * 3); l.q.forEach((x, i) => x.toArray(q, i * 4)); l.p.forEach((x, i) => x.toArray(p, i * 3)); l.S.p.forEach((x, i) => x.toArray(w, i * 3)); out.sec.splice(at, 0, t); out.u.splice(at, 0, u); out.q.splice(at, 0, q); out.p.splice(at, 0, p); out.s.splice(at, 0, l.s.slice()); out.at.splice(at, 0, w); return true; };
    for (let k = 0; k <= n; k++) { take_(Math.min(dur, k / fps), k === 0, out.u.length); if (k % 6 === 5) yield; }
    /* Ein langsamer Leib (der wiegende Kopf eines Hirschs) ist nach sieben Sekunden noch weit von seinem Anfang: dann weiter bis doppelt so lang */ if (idle && seam(out).gap > NEAR * Math.max(1, this.fig.model.height / 1.8)) { s.timing = { ...timing, dur: IDLE[2] }; for (let k = n + 1; k <= IDLE[2] * fps; k++) { take_(k / fps, false, out.u.length); if (k % 6 === 5) yield; } }
    /* Wo ein Glied von Bild zu Bild weit springt, genügt ein Bild je Sechzigstel nicht: dort noch die Stelle dazwischen, jede von vorn gerechnet, damit nichts anderes herauskommt als beim Abspielen */
    if (!idle && dur < 3.7) for (const gap of [0.012, 0.006]) { const far = 0.055 * Math.max(1, this.fig.model.height / 1.8), wide: number[] = []; for (let k = 0; k + 1 < out.at.length; k++) { let d = 0; const a = out.at[k]!, b = out.at[k + 1]!; for (const i of bonesOf(r).ids) d = Math.max(d, Math.hypot(a[i * 3]! - b[i * 3]!, a[i * 3 + 1]! - b[i * 3 + 1]!, a[i * 3 + 2]! - b[i * 3 + 2]!)); if (d > far && out.sec[k + 1]! - out.sec[k]! > gap) wide.push(k); } for (const k of wide.slice(0, 40).reverse()) { take_((out.sec[k]! + out.sec[k + 1]!) / 2, true, k + 1); yield; } }
    if (clock !== 'gait' && out.u[0]! < 0.02 * out.u[out.u.length - 1]!) out.u[0] = 0; if (idle) {
      let from = 0, to = seam(out).at; /* Kehrt er auch dann nicht an seinen Anfang zurück, beginnt die Schleife dort, wo sie sich am besten schließt */
      if (seam(out).gap > NEAR * Math.max(1, this.fig.model.height / 1.8)) { s.timing = { ...timing, dur: IDLE[3] }; for (let k = out.u.length; k <= IDLE[3] * fps; k++) { take_(k / fps, false, out.u.length); if (k % 6 === 5) yield; } const low = seam(out); let best = low; to = low.at; for (let a = 2; a < IDLE[2] * fps; a += 2) { const x = seam(out, a); if (x.cost < best.cost) { best = x; from = a; to = x.at; } if (a % 20 === 0) yield; } }
      const t0 = out.sec[from]!; for (const l of [out.sec, out.u, out.q, out.p, out.s, out.at]) { l.length = to + 1; l.splice(0, from); } if (from) { timing.from = t0; out.sec = out.sec.map((t) => t - t0); out.u = out.u.map((u) => Math.round((u - t0) * 1e4) / 1e4); } timing.dur = out.sec[out.sec.length - 1]!;
    } out.steps = stepsIn(out); return out;
  }
  dispose() { this.subject.dispose(); this.fig.dispose(); }
}
/** Der Stand kehrt nie genau wieder. Gesucht ist die Länge (s), nach der er seinem Anfang am nächsten kommt: So schließt sich die Schleife, ohne zu rucken. Die dritte Zahl gilt, wenn bis zur zweiten nichts nahe genug liegt, die vierte, wenn auch dann der Anfang wandern darf. */ const IDLE = [2.6, 7, 14, 20] as const, /** So nahe (m) genügt */ NEAR = 0.02;
/** Beste Länge für eine Schleife, die beim Bild `from` beginnt. Verglichen wird auch das Bild danach: So stimmt an der Naht nicht nur die Haltung, sondern auch ihr Schwung. */
function seam(r: Reel, from = 0): { at: number; cost: number; /** größter Abstand eines Knochens zum Anfang (m) */ gap: number } {
  const n = r.u.length, { ids: all, body } = bonesOf(r.rig), ids = [...new Set([...all.filter((i) => i < body), r.rig.id('head')])], of = (a: number, b: number, most: number) => { let d = 0; for (const i of ids) { for (let c = 0; c < 3; c++) d = Math.max(d, Math.abs(r.at[a]![i * 3 + c]! - r.at[b]![i * 3 + c]!)); if (d > most) return d; } return d; };
  let best = n - 1, low = Infinity; for (let k = from + Math.round(IDLE[0] * r.fps); k < n - 1; k++) { const a = of(k, from, low); if (a >= low) continue; const d = a + 0.6 * of(k + 1, from + 1, low); if (d < low) { low = d; best = k; } } return { at: best, cost: low, gap: of(best, from, Infinity) };
}
/** Füße, die in dieser Bewegung aufsetzen: Der Knochen war deutlich oben und kommt am Boden zur Ruhe. */
function stepsIn(r: Reel): Step[] {
  const feet = r.rig.names.filter((b) => /^(foot[LR]|(front|back)[LR]F)$/.test(b)), n = r.u.length, loop = r.timing.loops && r.clock === 'gait', out: Step[] = []; if (r.clock === 'sec' && r.timing.loops) return out;
  for (const bone of feet) { const i = r.rig.id(bone), y = r.at.map((a) => a[i * 3 + 1]!), lo = Math.min(...y), hi = Math.max(...y); if (hi - lo < 0.035) continue; const down = lo + (hi - lo) * 0.16, up = lo + (hi - lo) * 0.45; let air = loop ? y.some((x, k) => k > n * 0.5 && x > up && !y.slice(k).some((z) => z < down)) : y[0]! > up; for (let k = 0; k < n; k++) { if (y[k]! > up) air = true; else if (air && y[k]! < down) { air = false; out.push({ bone, u: r.u[k]! }); } } }
  return out.sort((a, b) => a.u - b.u);
}

/** Dichte Spuren: ein Schlüssel je Bild */
export function dense(r: Reel, seconds = false): Track[] {
  const { ids, body } = bonesOf(r.rig), q = new THREE.Quaternion(), out: Track[] = [], up = r.rig.parent, rest = r.rig.pos, cut = (x: number, k: number) => Math.round(x * k) / k;
  for (const i of ids) {
    const rot: Key[] = [], pos: Key[] = [], j = up[i]!; (seconds ? r.sec.map((t) => Math.round(t * 1e4) / 1e4) : r.u).forEach((t, k) => { rot.push({ t, v: angles(q.fromArray(r.q[k]!, i * 4), rot[k - 1]?.v).map((x) => cut(x, 1000)) }); pos.push({ t, v: [0, 1, 2].map((c) => cut(r.p[k]![i * 3 + c]! - (rest[i * 3 + c]! - (j < 0 ? 0 : rest[j * 3 + c]!)), 1e5)) }); });
    const still = (l: Key[]) => l.every((x) => x.v.every((y) => Math.abs(y) < 1e-3)), name = r.rig.names[i]!; if (i < body || !still(rot)) out.push({ bone: name, prop: 'rot', keys: rot }); if (!still(pos) && (i === 0 || i >= body || pos.some((x) => x.v.some((y) => Math.abs(y) > 0.004)))) out.push({ bone: name, prop: 'pos', keys: pos });
  } return out;
}
/** Stellen, die auf jeden Fall eine Haltung bekommen: größte Spannung, Treffer, Aufsetzen */
export function musts(r: Reel): number[] { const { timing: t } = r, out: number[] = []; if (t.marks && t.end > 1.5) { const hit = at(r, t.marks.strike), load = Math.min(0.86, hit * 0.82); if (r.u[0]! < load) out.push(load); out.push(hit); } if (r.clock === 'gait') out.push(...r.steps.map((s) => s.u)); return out; }
const at = (r: Reel, sec: number) => { let k = 0; while (k < r.sec.length - 1 && r.sec[k]! < sec - 1e-6) k++; return r.u[k]!; };
/** Von diesen Knochen hängt der ganze Leib ab: Schon ein halbes Grad wäre an Hand und Kopf zu sehen. */
const STRICT: Record<string, number> = { hips: 0.5, spine: 0.6, chest: 0.6, shL: 0.8, shR: 0.8, armL: 0.9, armR: 0.9, legL: 0.6, legR: 0.6, shinL: 0.8, shinR: 0.8 };
export const TOLERANCE = { deg: 1.2, m: 0.005 };
/** `seconds`: Der Clip soll in Sekunden zählen, nicht in der Uhr der Bewegung */
export function* fitReel(r: Reel, seconds = false): Generator<void, Fit> {
  const tracks = dense(r, seconds); yield; const size = Math.max(0.6, r.rig.at('head')[1]), must = musts(r), sec = (u: number) => { let k = 0; while (k < r.u.length - 1 && r.u[k]! < u - 1e-6) k++; return r.sec[k]!; }, plain = seconds || r.clock === 'sec';
  return yield* fitting({ dur: tracks[0]!.keys.at(-1)!.t, tracks }, { fps: r.fps, min: r.clock === 'sec' && r.timing.loops ? 3 : Math.max(4, Math.min(12, Math.round(3 + r.timing.dur * 1.5))), deg: TOLERANCE.deg, m: TOLERANCE.m * Math.max(1, size / 1.6), must: seconds ? must.map(sec) : must, strict: STRICT, ...(r.timing.loops && r.clock !== 'move' ? { loop: true, dur: plain ? r.timing.dur : 1 } : {}) });
}

/** Benennt die Haltungen nach dem, was in ihnen geschieht: Spannung, Treffer, Aufsetzen, höchster und tiefster Stand. `times` in der Uhr der Bewegung */
export function nameAll(r: Reel, times: readonly number[], calls: boolean): string[] {
  const { timing: t } = r, end = times[times.length - 1]!, span = Math.max(1e-6, end - times[0]!), names: string[] = [], hip = r.rig.id('hips') * 3 + 1, frame = (u: number) => { let k = 0; while (k < r.u.length - 1 && Math.abs(r.u[k + 1]! - u) <= Math.abs(r.u[k]! - u)) k++; return k; }, high = (u: number) => r.at[frame(u)]![hip]!, used = new Set<string>(), once = (s: string) => { if (used.has(s)) return ''; used.add(s); return s; };
  const phased = t.marks && t.end > 1.5, hit = phased ? at(r, t.marks!.strike) : 0, hitAt = phased ? times.reduce((b, x) => (Math.abs(x - hit) < Math.abs(b - hit) ? x : b)) : -1, load = phased ? [...times].reverse().find((x) => x < hitAt - 0.05) : undefined, hs = times.map(high), top = Math.max(...hs), low = Math.min(...hs), whole = r.rig.pos[hip]!, moves = top - low > whole * 0.03;
  times.forEach((u, i) => {
    if (phased) { names.push(u === hitAt ? (calls ? 'Auslösen' : 'Treffer') : i === 0 ? 'Anfang' : u === end ? 'Ende' : u === load && u > hit * 0.6 ? 'Ausholen' : u < hitAt ? 'Ansatz' : u < 2 ? 'Durchziehen' : 'Zurück'); return; }
    const step = r.clock === 'gait' ? r.steps.find((s) => Math.abs(s.u - u) < span * 0.05 || (i === 0 && s.u > 0.95)) : undefined; if (step) { const m = /([LR])/.exec(step.bone.replace(/^(foot|front|back)/, ''))![1] === 'L'; names.push(once(/^foot/.test(step.bone) ? `${m ? 'Linker' : 'Rechter'} Fuß setzt auf` : `${/^front/.test(step.bone) ? 'Vorn' : 'Hinten'} ${m ? 'links' : 'rechts'} setzt auf`) || 'Schritt'); return; }
    names.push(i === 0 ? 'Anfang' : u === end ? (t.loops ? 'Wieder am Anfang' : 'Ende') : moves && hs[i] === top ? once('Höchster Punkt') || 'Mitte' : moves && hs[i] === low ? once('Tiefster Punkt') || 'Mitte' : r.clock === 'gait' ? 'Durchschwingen' : 'Mitte');
  });
  const count = new Map<string, number>(); for (const n of names) count.set(n, (count.get(n) ?? 0) + 1); const seen = new Map<string, number>(); return names.map((n) => { if (count.get(n) === 1) return n; const k = (seen.get(n) ?? 0) + 1; seen.set(n, k); return `${n} ${k}`; });
}

/** Werkbank: stellt abgetastete Haltungen wieder her, legt einen Clip darauf und liest Orte ab */
export class Bench {
  readonly S: BoneState; readonly L: Local; constructor(rig: FigureModel['rig']) { this.S = new BoneState(rig); this.L = new Local(this.S); }
  /** Haltung der berechneten Bewegung im Bild `k` */ base(r: Reel, k: number) { const { L, S } = this; for (let i = 0; i < S.n; i++) { L.q[i]!.fromArray(r.q[k]!, i * 4); L.p[i]!.fromArray(r.p[k]!, i * 3); L.s[i] = r.s[k]![i]!; } L.hot.fill(1); L.write(); }
  /** Haltung zur Clipzeit `u`, mit `doc` darauf */ show(r: Reel, u: number, doc: ClipDoc | null) { let k = 0; while (k < r.u.length - 1 && Math.abs(r.u[k + 1]! - u) <= Math.abs(r.u[k]! - u)) k++; this.base(r, k); if (doc) pose(this.L, doc, u, 1); }
}
export const drain = <T>(g: Generator<void, T>): T => { for (;;) { const r = g.next(); if (r.done) return r.value; } };
