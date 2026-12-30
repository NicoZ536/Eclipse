/**
 * Haltungen als Ganzes: Eine Spalte der Zeitleiste ist eine Haltung aller Knochen. Hier stehen Körperteile, Sammelzeilen und alles, was eine Haltung
 * als Ganzes setzt, spiegelt, dehnt oder ihren Übergang formt. Alles auf Kopien, ohne Oberfläche und Spiel.
 */
import { retimeParts } from '../../../pack/shape/parts';
import type { ClipDoc, PoseMark, Track } from '../../../pack/shape/clips';
import { type Handle, type Key, handleAt, valuesAt } from '../../../pack/shape/keys';
import type { Ref } from '../../ui/timemath';
import { mirrorTracks } from './mirror';

export const rowId = (t: Pick<Track, 'bone' | 'prop'>) => `t/${t.bone}/${t.prop}`, groupId = (bone: string) => `b/${bone}`, partId = (part: string) => `g/${part}`, EVENTS = 'events', /** Zeile mit den ganzen Haltungen */ POSES = 'poses';
export const trackOf = (d: ClipDoc, row: string): Track | undefined => d.tracks.find((t) => rowId(t) === row);
/** kennzeichnet einen Schlüssel eindeutig: Zeiten sind es innerhalb einer Spur */ export const idOf = (k: { t: number }) => String(k.t);
/** So nahe beieinander sind zwei Zeiten dieselbe */ export const near = (d: Pick<ClipDoc, 'clock' | 'fps'>) => (d.clock === 'sec' ? 0.4 / d.fps : 0.004);
const round = (x: number) => Math.round(x * 1e4) / 1e4 + 0;

// ---- Körperteile
export type Part = 'head' | 'face' | 'trunk' | 'arms' | 'legs' | 'weapon' | 'more';
export const PARTS: readonly [Part, string][] = [['head', 'Kopf'], ['face', 'Gesicht'], ['trunk', 'Rumpf'], ['arms', 'Arme'], ['legs', 'Beine'], ['weapon', 'Waffe'], ['more', 'Weiteres']];
export const partOf = (b: string): Part => (/^x_(lid|low|gaze|eye|squint|mouth|jaw|teeth|brow)/.test(b) ? 'face' : /^(head|neck2?|jaw)$|^x_ear/.test(b) ? 'head' : /^(hips|spine|chest)$/.test(b) ? 'trunk' : /^(sh|arm|fore|hand)[LR]$/.test(b) ? 'arms' : /^((leg|shin|foot|toe)[LR]|(front|back)[LR][UMF]|x_toe.*)$/.test(b) ? 'legs' : /^wpn/.test(b) ? 'weapon' : 'more');

// ---- Sammelzeilen
export const isSum = (row: string) => row === POSES || row.startsWith('g/') || row.startsWith('b/');
/** Spuren, für die eine Zeile steht */
export function tracksIn(d: ClipDoc, row: string): Track[] { return row === POSES ? d.tracks : row.startsWith('g/') ? d.tracks.filter((t) => t.bone && partId(partOf(t.bone)) === row) : row.startsWith('b/') ? d.tracks.filter((t) => groupId(t.bone) === row) : d.tracks.filter((t) => rowId(t) === row); }
/** Schlüssel einer Spur zu einer Zeit, wie sie eine Sammelzeile nennt */ const keyNear = (d: ClipDoc, t: Track, at: number): Key | undefined => { let best: Key | undefined; for (const k of t.keys) if (Math.abs(k.t - at) <= near(d) && (!best || Math.abs(k.t - at) < Math.abs(best.t - at))) best = k; return best; };
/** Macht aus Einträgen in Sammelzeilen die einzelnen Schlüssel, für die sie stehen. */
export function spread(d: ClipDoc, refs: readonly Ref[]): Ref[] { const out = new Map<string, Ref>(), add = (r: Ref) => out.set(`${r.row}|${r.id}`, r); for (const r of refs) if (!isSum(r.row)) add(r); else for (const t of tracksIn(d, r.row)) { const k = keyNear(d, t, Number(r.id)); if (k) add({ row: rowId(t), id: idOf(k) }); } return [...out.values()]; }
/** alle Zeiten, zu denen in diesen Spuren etwas steht */ export const timesOf = (l: readonly Track[]): number[] => [...new Set(l.flatMap((t) => t.keys.map((k) => k.t)))].sort((a, b) => a - b);

/** Haltungen eines Clips: benannte, dazu jede Zeit, zu der mindestens die Hälfte der Spuren einen Schlüssel hat */
export function posesOf(d: ClipDoc): PoseMark[] {
  const count = new Map<number, number>(); for (const t of d.tracks) for (const k of t.keys) count.set(k.t, (count.get(k.t) ?? 0) + 1); const eps = near(d), out: PoseMark[] = [], live = d.tracks.length;
  for (const p of d.poses ?? []) { const at = [...count.keys()].filter((t) => Math.abs(t - p.t) <= eps).sort((a, b) => Math.abs(a - p.t) - Math.abs(b - p.t))[0]; if (at !== undefined && !out.some((x) => x.t === at)) out.push({ t: at, name: p.name }); }
  for (const [t, n] of count) if (n * 2 >= live && !out.some((x) => Math.abs(x.t - t) <= eps)) out.push({ t, name: '' }); out.sort((a, b) => a.t - b.t); let n = 0; return out.map((p) => { n++; return p.name ? p : { t: p.t, name: `Haltung ${n}` }; });
}
export function namePose(d: ClipDoc, t: number, name: string): void { const l = (d.poses ?? []).filter((p) => Math.abs(p.t - t) > near(d)); if (name.trim()) l.push({ t: round(t), name: name.trim().slice(0, 60) }); l.sort((a, b) => a.t - b.t); if (l.length) d.poses = l; else delete d.poses; }
export function movePoseNames(d: ClipDoc, moved: readonly { from: number; to: number }[]): void { if (!d.poses) return; const eps = near(d), taken = moved.map((m) => m.to); d.poses = d.poses.flatMap((p) => { const m = moved.find((x) => Math.abs(x.from - p.t) <= eps); return m ? [{ ...p, t: m.to }] : taken.some((t) => Math.abs(t - p.t) <= eps * 0.5) ? [] : [p]; }).sort((a, b) => a.t - b.t); }

// ---- Griffe mitführen
/** Nach dem Verschieben von Schlüsseln: Griffe behalten ihren Anteil am Abschnitt, damit die Kurve ihre Form behält. `was`: vorige Zeit je Schlüssel */
export function regrip(keys: Key[], was: ReadonlyMap<Key, number>, before: readonly Key[]): void {
  const order = new Map(before.map((k, i) => [k.t, i])); for (let n = 0; n + 1 < keys.length; n++) { const a = keys[n]!, b = keys[n + 1]!, ta = was.get(a) ?? a.t, tb = was.get(b) ?? b.t, i = order.get(ta), j = order.get(tb); if (i === undefined || j !== i + 1 || tb <= ta) continue; const k = (b.t - a.t) / (tb - ta); if (Math.abs(k - 1) < 1e-9) continue; if (a.o) a.o = a.o.map((h): Handle => [round(h[0] * k), h[1]]); if (b.i) b.i = b.i.map((h): Handle => [round(h[0] * k), h[1]]); }
}
/** Schreibt den Übergang ab Schlüssel `n` mit Griffen fest, ohne ihn zu ändern (einfache Beschleunigungen genau, „weich“ sehr nahe) */
function freeze(t: Track, n: number): void {
  const a = t.keys[n], b = t.keys[n + 1]; if (!a || !b || a.e === 'step') return; const span = b.t - a.t, size = a.v.length, e = a.e ?? 'cubic', d = (c: number) => b.v[c]! - a.v[c]!, make = (f: (c: number) => Handle) => Array.from({ length: size }, (_, c) => { const h = f(c); return [round(h[0]), round(h[1])] as Handle; });
  const SHAPE: Partial<Record<string, [number, number, number, number]>> = { linear: [1 / 3, 1 / 3, 1 / 3, 1 / 3], in: [1 / 3, 0, 1 / 3, 1], out: [1 / 3, 1, 1 / 3, 0], inout: [0.65, 0, 0.65, 0] }, s = SHAPE[e]; const o = s ? make((c) => [span * s[0], d(c) * s[1]]) : make((c) => handleAt(t.keys, n, c, 'o')), i = s ? make((c) => [-span * s[2], -d(c) * s[3]]) : make((c) => handleAt(t.keys, n + 1, c, 'i')); a.o = o; b.i = i; a.e = 'bezier';
}
/** Setzt einen Schlüssel genau auf die Kurve, ohne sie zu verändern */
export function splitAt(t: Track, at: number, eps: number): void {
  if (t.lock || t.keys.some((k) => Math.abs(k.t - at) <= eps)) return; const n = t.keys.reduce((m, k, i) => (k.t < at ? i : m), -1), v = valuesAt(t.keys, at).map(round), a = t.keys[n], b = t.keys[n + 1]; if (!a || !b || a.e === 'step') { t.keys = [...t.keys, { t: round(at), v, ...(a?.e === 'step' ? { e: 'step' as const } : {}) }].sort((x, y) => x.t - y.t); return; }
  if (a.e === 'linear') { t.keys.splice(n + 1, 0, { t: round(at), v, e: 'linear' }); return; } for (const i of [n - 1, n, n + 1]) if (i === n || (i >= 0 && i + 1 < t.keys.length && (t.keys[i]!.e ?? 'cubic') === 'cubic')) freeze(t, i);
  const left: Handle[] = [], inn: Handle[] = [], out: Handle[] = [], right: Handle[] = []; for (let c = 0; c < v.length; c++) {
    const h = handleAt(t.keys, n, c, 'o'), g = handleAt(t.keys, n + 1, c, 'i'), X = [a.t, a.t + h[0], b.t + g[0], b.t], Y = [a.v[c]!, a.v[c]! + h[1], b.v[c]! + g[1], b.v[c]!], mix = (p: number[], s: number) => p.slice(1).map((x, i) => p[i]! + (x - p[i]!) * s), one = (p: number[], s: number) => { const q = mix(p, s), r = mix(q, s), z = mix(r, s); return { q, r, z: z[0]! }; };
    let lo = 0, hi = 1, s = 0.5; for (let i = 0; i < 50; i++) { s = (lo + hi) / 2; if (one(X, s).z < at) lo = s; else hi = s; } const x = one(X, s), y = one(Y, s); left.push([round(x.q[0]! - a.t), round(y.q[0]! - a.v[c]!)]); inn.push([round(x.r[0]! - x.z), round(y.r[0]! - y.z)]); out.push([round(x.r[1]! - x.z), round(y.r[1]! - y.z)]); right.push([round(x.q[2]! - b.t), round(y.q[2]! - b.v[c]!)]);
  } a.o = left; b.i = right; t.keys.splice(n + 1, 0, { t: round(at), v, e: 'bezier', i: inn, o: out });
}

// ---- Ganze Haltungen
/** Neue Haltung zwischen zwei anderen; die Bewegung bleibt zunächst, wie sie ist. */
export function insertPose(d: ClipDoc, at: number, name: string): Ref { const t = round(Math.min(Math.max(0, at), d.dur)); for (const q of d.tracks) splitAt(q, t, near(d)); const hit = timesOf(d.tracks).filter((x) => Math.abs(x - t) <= near(d)).sort((a, b) => Math.abs(a - t) - Math.abs(b - t))[0] ?? t; namePose(d, hit, name); return { row: POSES, id: String(hit) }; }
/** Setzt eine Haltung auf gemessene Werte; Richtung und Schwung der Übergänge bleiben. */
export function exactPose(d: ClipDoc, at: number, value: (bone: string, prop: string, was: readonly number[]) => number[] | null): void { for (const t of d.tracks) { const k = t.bone && !t.lock ? keyNear(d, t, at) : null, v = k && value(t.bone, t.prop, k.v); if (k && v) k.v = v.map((x) => Math.round(x * 1e4) / 1e4); } }
/** Nach dem Löschen: Der übrige Abschnitt behält Richtung und Schwung seiner Enden. */
export function rejoin(before: readonly Key[], after: Key[]): void { const at = new Map(before.map((k, i) => [k.t, i])); for (let n = 0; n + 1 < after.length; n++) { const a = after[n]!, b = after[n + 1]!, i = at.get(a.t), j = at.get(b.t); if (i === undefined || j === undefined || j <= i + 1) continue; const k1 = (b.t - a.t) / (before[i + 1]!.t - a.t), k2 = (b.t - a.t) / (b.t - before[j - 1]!.t), most = (k: number, h: Handle): Handle => { const g = Math.min(k, Math.abs(h[0]) > 1e-9 ? ((b.t - a.t) * 0.6) / Math.abs(h[0]) : k); return [round(h[0] * g), round(h[1] * g)]; }; if (a.o) a.o = a.o.map((h) => most(k1, h)); if (b.i) b.i = b.i.map((h) => most(k2, h)); } }
/** Vertauscht links und rechts in diesen Haltungen (oder nur in den genannten Schlüsseln). */
export function mirrorPose(d: ClipDoc, refs: readonly Ref[]): void {
  const at = new Map<number, Track[]>(); for (const r of spread(d, refs)) { const t = trackOf(d, r.row), k = t?.keys.find((x) => idOf(x) === r.id); if (t && k && t.bone) at.set(k.t, [...(at.get(k.t) ?? []), { bone: t.bone, prop: t.prop, keys: [structuredClone(k)] }]); }
  for (const [time, l] of at) for (const m of mirrorTracks(l)) { const t = d.tracks.find((x) => x.bone === m.bone && x.prop === m.prop), k = t && keyNear(d, t, time); if (!t || !k || t.lock) continue; k.v = m.keys[0]!.v; delete k.i; delete k.o; }
}
/** Schreibt eine Haltung (örtliche Werte) an eine Stelle; nur Knochen, die der Clip führt oder die sie mitbringt */
export function smoothAt(d: ClipDoc, refs: readonly Ref[]): void { for (const r of spread(d, refs)) { const k = trackOf(d, r.row)?.keys.find((x) => idOf(x) === r.id); if (k) { delete k.i; delete k.o; } } }

// ---- Übergänge
export const FEELS = ['soft', 'hard', 'swing', 'spring', 'hold'] as const; export type Feel = (typeof FEELS)[number];
export const FEEL_NAMES: Record<Feel, [name: string, hint: string]> = { soft: ['Weich', 'Langsam los, langsam an'], hard: ['Hart', 'Gleich schnell von Anfang bis Ende, ohne Abbremsen'], swing: ['Schwung', 'Holt kurz in die Gegenrichtung aus und schießt dann los'], spring: ['Nachfedern', 'Schwingt ein Stück über das Ziel hinaus und kommt zurück'], hold: ['Halten', 'Bleibt stehen und springt am Ende um'] };
/** Vorlagen als Bézier-Kurven: Anteile an Zeit und Weg der beiden Griffe */ const CURVE: Record<'soft' | 'swing' | 'spring', readonly [number, number, number, number]> = { soft: [0.45, 0, 0.45, 0], swing: [0.36, 0, 0.34, 1.56], spring: [0.34, 1.56, 0.36, 0] };
/** Formt den Weg von diesen Schlüsseln zum jeweils nächsten. Bei ganzen Haltungen reicht er bis zur nächsten Haltung; Zwischenschlüssel einzelner Knochen fallen weg, sonst wäre die Vorlage nicht zu sehen. */
export function setFeel(d: ClipDoc, refs: readonly Ref[], feel: Feel): void {
  const poses = posesOf(d).map((p) => p.t); for (const r of refs) if (isSum(r.row)) { const at = Number(r.id), next = poses.find((t) => t > at + near(d)); if (next === undefined) continue; for (const t of tracksIn(d, r.row)) if (!t.lock && keyNear(d, t, at)) t.keys = t.keys.filter((k) => k.t <= at + near(d) || k.t >= next - near(d)); }
  for (const r of spread(d, refs)) {
    const t = trackOf(d, r.row), n = t?.keys.findIndex((k) => idOf(k) === r.id) ?? -1; if (!t || t.lock || n < 0) continue; const a = t.keys[n]!, b = t.keys[n + 1]; if (!b) continue; if (feel === 'hard' || feel === 'hold') { a.e = feel === 'hard' ? 'linear' : 'step'; delete a.o; delete b.i; continue; }
    const c = CURVE[feel], span = b.t - a.t; a.e = 'bezier'; a.o = a.v.map((x, i): Handle => [round(span * c[0]), round((b.v[i]! - x) * c[1])]); b.i = a.v.map((x, i): Handle => [round(-span * c[2]), round(-(b.v[i]! - x) * c[3])]);
  }
}

// ---- Tempo
/** Verschiebt alle Zeiten nach `f` (steigend); Griffe dehnen sich mit ihrem Abschnitt. Ebenen, Ereignisse und Namen gehen mit. */
export function warp(d: ClipDoc, f: (t: number) => number): void {
  for (const t of [...d.tracks, ...(d.layers ?? []).flatMap((l) => l.tracks)]) { const was = new Map<Key, number>(), before = t.keys.map((k) => ({ ...k })); t.keys = t.keys.map((k) => { const n = { ...k, t: round(f(k.t)) }; was.set(n, k.t); return n; }).filter((k, i, l) => !i || k.t > l[i - 1]!.t); regrip(t.keys, was, before); }
  for (const e of d.events) e.t = round(f(e.t)); if (d.poses) d.poses = d.poses.map((p) => ({ ...p, t: round(f(p.t)) })); retimeParts(d.parts, f);
}
/** Neue Dauer des Abschnitts zwischen zwei Haltungen. Zählt der Clip in Sekunden, rückt alles dahinter nach und er wird länger; sonst teilt sich der Rest die übrige Zeit, denn die Länge gibt das Spiel vor. */
export function stretchSpan(d: ClipDoc, a: number, b: number, len: number): void {
  if (b <= a) return; const free = d.clock === 'sec', last = timesOf(d.tracks).pop() ?? d.dur, /* Nach der letzten Haltung steht die Figur nur noch: Ihr Platz bleibt */ end = free || b >= last - 1e-6 ? d.dur : last, to = a + (free ? Math.max(0.02, len) : Math.min(Math.max(near(d) * 2, len), (b >= end - 1e-6 ? b : end - near(d) * 2) - a)), by = to - b; warp(d, (t) => (t <= a || (!free && t > end) ? t : t <= b ? a + ((t - a) / (b - a)) * (to - a) : free ? t + by : to + ((t - b) / Math.max(1e-6, end - b)) * (end - to))); if (free) d.dur = round(end + by);
}
