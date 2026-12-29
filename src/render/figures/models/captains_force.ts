/**
 * Kraft der Hauptleute: macht aus geschriebenen Haltungen einen Schlag mit Masse. Zeiten der Schlüssel wie überall: 0,86 Spannung, 1,06 Berührung, 1,36 Ende des Durchschwungs.
 * - Kette: Füße und Hüfte sind vor der Waffe da, danach Bauch und Brust; freie Hand und Kopf kommen zuletzt.
 * - Spannung: Bis zuletzt zieht sich der Leib weiter vom Ziel weg, statt in der größten Haltung zu warten.
 * - Schritte: Wechselt ein Fuß den Platz, hebt er ab und setzt vor der Hüfte wieder auf. Kleine Verschiebungen am Boden gibt es nicht.
 * - Ausklang: Der Schwung läuft in der Richtung des Schlags über, federt zurück und ebbt in zwei bis drei Wellen ab, jedes Glied später als das vor ihm.
 * Alles wird einmal gebacken und kostet im Spiel nichts.
 */
import { clamp, smoothstep } from '../../../core/math';
import type { Key } from '../anim/pose';
import { bakeClip, C, type ClipOpt } from '../anim/pose';
import { join, lay, type Move } from '../anim/strikes';
import { act, blow } from './captains_a_kit';

export interface Force {
  /** Clipzeiten der Treffer; ohne Angabe einer bei 1,06 */ hits?: readonly number[]; /** Vorsprung der Hüfte vor der Waffe, 1 = üblich */ chain?: number;
  /** Anteil des Wegs, um den sich der Leib zuletzt noch weiter spannt */ creep?: number;
  /** Stärke des Ausklangs */ ring?: number; /** Beginn des Ausklangs (Clipzeit) */ rest?: number; /** Wellen je Clipzeit: schwer ≈ 0,8, leicht ≈ 1,4 */ waves?: number;
  /** Welche Hand trägt, was trifft: 'L' etwa ein Schild. 'foot' = Tritt oder Stampfen: Der Fuß kommt genau zum Treffer. Ohne Angabe die rechte Hand */ main?: 'L' | 'both' | 'foot';
  /** Gegenbewegung vor dem Ausholen */ dip?: number; /** Füße übernehmen, wie sie geschrieben sind (Sprung, Rutschen, Tritt) */ feet?: 'raw';
}
type Part = keyof Omit<Key, 'u'>;
/** Vorsprung vor dem Treffer in Clipzeit. Dort rast die Clipzeit: 0,1 sind rund 60 ms */
const LEAD: Partial<Record<Part, number>> = { fR: 0.1, fL: 0.1, hipR: 0.13, hip: 0.1, root: 0, spine: 0.075, chest: 0.035, L: -0.025, dL: -0.03, head: 0.03 };
/** Verzug nach dem Treffer */ const LAG: Partial<Record<Part, number>> = { head: 0.07, L: 0.1, dL: 0.12, chest: 0.02 };

/** Kanäle, die ausschwingen: erster Kanal, Anzahl, Verzug, Anteil, Grenze */
const RING: readonly (readonly [number, number, number, number, number])[] = [[C.hip, 3, 0, 0.5, 0.05], [C.hipR, 3, 0, 0.8, 0.13], [C.spine, 3, 0.05, 0.9, 0.1], [C.chest, 3, 0.1, 1, 0.14], [C.R, 3, 0.13, 0.75, 0.16], [C.head, 3, 0.22, 0.8, 0.14], [C.L, 3, 0.3, 1.1, 0.2]];
/** Kanäle, die sich bis zuletzt weiter spannen */ const TENSE: readonly (readonly [number, number, number])[] = [[C.hip, 3, 0.04], [C.hipR, 3, 0.12], [C.spine, 3, 0.08], [C.chest, 3, 0.12], [C.R, 3, 0.1], [C.L, 3, 0.08]];

type Raster = Parameters<NonNullable<ClipOpt['post']>>[0];
/** Fuß versetzen heißt gehen: `us` = Zeiten der Fußschlüssel */
function walk({ data, frames, end, stance }: Raster, ch: number, us: readonly number[]) {
  const f = (u: number) => clamp(Math.round((u / end) * frames), 0, frames) * C.N + ch, times = [0, ...us.filter((u) => u > 0 && u < end), end]; let x = stance[ch]!, z = stance[ch + 2]!;
  if (us[0] === 0) { x = data[f(0)]!; z = data[f(0) + 2]!; }
  for (let i = 0; i < times.length - 1; i++) {
    const a = f(times[i]!), b = f(times[i + 1]!), n = (b - a) / C.N; if (n <= 0) continue; const X = data[b]!, Z = data[b + 2]!, way = Math.hypot(X - x, Z - z), ya = data[a + 1]!, yb = data[b + 1]!, last = b >= frames * C.N;
    if (way < 0.075 && ya < 0.02 && yb < 0.02 && !last) { for (let o = a; o <= b; o += C.N) { data[o] = x; data[o + 2] = z; } continue; } // zu wenig für einen Schritt: bleibt stehen
    if (way < 0.03) { for (let k = 0; k <= n; k++) { data[a + k * C.N] = x + ((X - x) * k) / n; data[a + k * C.N + 2] = z + ((Z - z) * k) / n; } x = X; z = Z; continue; }
    const lift = clamp(0.035 + 0.2 * way, 0.05, 0.13), lands = yb < 0.02, starts = ya < 0.02;
    for (let k = 0; k <= n; k++) {
      const o = a + k * C.N, t = k / n, s = smoothstep((t - (starts ? 0.12 : 0)) / (lands ? 0.62 : 0.88)); data[o] = x + (X - x) * s; data[o + 2] = z + (Z - z) * s; const up = smoothstep(t / 0.3) * (lands ? 1 - smoothstep((t - 0.55) / 0.33) : 1);
      data[o + 1] = Math.max(starts && lands ? 0 : lands ? data[o + 1]! * (1 - smoothstep((t - 0.55) / 0.33)) : data[o + 1]!, (starts || lands ? lift : 0) * up);
    }
    x = X; z = Z;
  }
}
/** Gibt einer geschriebenen Bewegung Masse. Bewegungen ohne Schlag bekommen nur Schritte und Ausklang */
export function force(m: Move, w: Force = {}): Move {
  const hits = w.hits ?? [1.06], ch = w.chain ?? 1, rest = w.rest ?? hits[hits.length - 1]! + 0.28, ring = w.ring ?? 0.2, creep = w.creep ?? 1, om = (w.waves ?? 1.1) * Math.PI * 2, k: Key[] = [], strike = !!m.o?.strike;
  for (const key of m.k) {
    const u = key.u; let near = 0; if (strike) for (const h of hits) near = Math.max(near, u <= h ? smoothstep((u - h + 0.36) / 0.16) : 1 - smoothstep((u - h) / 0.22)); const late = strike ? smoothstep((u - rest + 0.24) / 0.16) * (1 - smoothstep((u - rest - 0.3) / 0.6)) : 0;
    for (const [n, v] of Object.entries(key) as [Part | 'u', never][]) { if (n === 'u') continue; const like = !w.main ? n : w.main === 'foot' ? (n === 'fR' || n === 'fL' ? 'R' : n) : n === 'L' || n === 'dL' ? 'R' : w.main === 'L' && n === 'R' ? 'L' : w.main === 'L' && n === 'dR' ? 'dL' : n, by = ch * ((LEAD[like] ?? 0) * near - (LAG[like] ?? 0) * late), at = u <= 0 || u >= 3 ? u : clamp(u - by, 0.02, 2.98); k.push({ u: Math.round(at * 1e4) / 1e4, [n]: v }); }
  }
  const keys = join(k), feet = (['fR', 'fL'] as const).map((n) => [C[n], keys.filter((q) => q[n]).map((q) => q.u)] as const);
  const post = (r: Raster) => {
    const { data, frames, end } = r, N = C.N, at = (u: number) => clamp(Math.round((u / end) * frames), 0, frames) * N;
    if (strike && ch) { // Der Rumpf beugt sich früher als geschrieben; ohne Ausgleich tauchte jede Spitze kurz vor dem Stoß in den Boden
      const own = bakeClip(r.stance, m.k, { ...m.o, phased: true }).data, bow = (d: Float32Array, b: number) => d[b + C.hipR]! + d[b + C.spine]! + d[b + C.chest]!;
      for (let f = 0; f <= frames; f++) { const b = f * N, p = bow(data, b) - bow(own, b); if (Math.abs(p) < 1e-4) continue; const co = Math.cos(p), si = Math.sin(p); for (const o of [C.dR, C.dL]) { const y = data[b + o + 1]!, z = data[b + o + 2]!; data[b + o + 1] = y * co + z * si; data[b + o + 2] = z * co - y * si; } }
    }
    if (w.feet !== 'raw') for (const [c, us] of feet) if (us.length) walk(r, c, us);
    if (strike && creep) { const a = at(0.84), b = at(hits[0]!); for (const [c, n, q] of TENSE) for (let i = c; i < c + n; i++) { const d = clamp(data[a + i]! - data[b + i]!, -1.2, 1.2) * q * creep; if (Math.abs(d) < 1e-4) continue; for (let f = 0; f <= frames; f++) { const u = (f / frames) * end, e = smoothstep((u - 0.45) / 0.42) * (1 - smoothstep((u - 0.86) / 0.13)); if (e > 0) data[f * N + i]! += d * e; } } }
    if (ring > 0) { const a = at(rest - 0.26), b = at(rest); for (const [c, n, lag, q, top] of RING) for (let i = c; i < c + n; i++) { const d = clamp((data[b + i]! - data[a + i]!) * q * ring * 2.2, -top, top); if (Math.abs(d) < 1e-4) continue; for (let f = 0; f <= frames; f++) { const u = (f / frames) * end, t = u - rest + 0.12 - lag; if (t > 0) data[f * N + i]! += d * Math.exp(-2.1 * t) * Math.sin(om * t) * (1 - smoothstep((u - 2.55) / 0.42)); } } }
  };
  return { k: keys, o: { ...(strike ? { dip: w.dip ?? 0.14 } : {}), ...m.o, post } };
}
/** Wilder: dieselbe Haltung mit mehr Weg. `k` je Glied; für die zweite Phase */
export const wilder = (keys: readonly Key[], k: { hip?: number; twist?: number; bend?: number; arms?: number } = {}): Key[] => { const h = k.hip ?? 1.15, t = k.twist ?? 1.15, b = k.bend ?? 1.1, a = k.arms ?? 1.04; return keys.map((q) => ({ ...q, ...(q.hip ? { hip: [q.hip[0] * h, clamp(q.hip[1] * h, -0.68, 0.2), q.hip[2] * h] as const } : {}), ...(q.hipR ? { hipR: [q.hipR[0] * b, q.hipR[1] * t, q.hipR[2] * t] as const } : {}), ...(q.spine ? { spine: [q.spine[0] * b, q.spine[1] * t, q.spine[2] * t] as const } : {}), ...(q.chest ? { chest: [q.chest[0] * b, q.chest[1] * t, q.chest[2] * t] as const } : {}), ...(q.L ? { L: [q.L[0] * a, q.L[1] * a, q.L[2] * a] as const } : {}) }) as Key); };
/** Schlag mit Wucht `heft` und Kraftkette; `o.swing` und `o.follow` in Sekunden: Schweres braucht länger bis zum Ziel und danach bis zum Stehen */
export const hit = (k: Key[], heft: number, w: Force = {}, o: ClipOpt = {}): Move => force(blow(k, heft, { swing: 0.12 + 0.05 * heft, follow: 0.16 + 0.06 * heft, ...o }), w);
/** Bewegung ohne Schlag mit denselben Schritten und demselben Ausklang */
export const deed = (k: Key[], w: Force = {}, o: ClipOpt = {}): Move => force(act(k, o), { rest: 1.3, ...w });
/** Zeitgleiche Schlüssel übernehmen nur die genannten Glieder, dicht benachbarte treten ganz zurück (`lay`) */ export const over = (base: Key[], ...more: Key[][]): Key[] => more.reduce((k, m) => lay(k, m), base);
/** So viele Sekunden nach dem Rumpf kommen die Glieder einer Szene an; die Waffenhand bleibt, wo Geräusche und Teile sie erwarten */
const TRAIL: Partial<Record<Part, number>> = { fR: -0.05, fL: -0.05, hip: -0.05, hipR: -0.06, spine: -0.02, chest: 0.02, head: 0.07, L: 0.04, dL: 0.07 };
/** Szene (Auftritt, Phasenwechsel, Taumeln): Die Hüfte beginnt, Kopf und freie Hand kommen zuletzt; wer den Platz wechselt, hebt die Füße. `main` wie bei `force` */
export function flow<T extends Move>(m: T, k = 1, main?: 'L' | 'both'): T {
  const dur = m.o?.dur ?? 1, l: Key[] = []; for (const key of m.k) for (const [n, v] of Object.entries(key) as [Part | 'u', never][]) { if (n === 'u') continue; const held = main && (n === 'L' || n === 'dL'), at = key.u <= 0 || key.u >= 1 ? key.u : clamp(key.u + ((held ? 0 : TRAIL[n] ?? 0) * k) / dur, 0.004, 0.996); l.push({ u: Math.round(at * 1e4) / 1e4, [n]: v }); }
  const keys = join(l), feet = (['fR', 'fL'] as const).map((n) => [C[n], keys.filter((q) => q[n]).map((q) => q.u)] as const);
  return { ...m, k: keys, o: { ...m.o, post: (r: Raster) => { for (const [c, us] of feet) if (us.length) walk(r, c, us); } } };
}
