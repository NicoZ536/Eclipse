/**
 * Kraftkette für die Bosse der Kette, der Unterstadt, des Turms, des Meeres und des Morgens. Eine Handlung besteht aus wenigen ganzen Haltungen in der Zählung von `strikeU`
 * (0,86 größte Spannung · 1,06 Berührung · 1,36 Ende des Durchschwungs); hier lösen sich die Glieder voneinander:
 * Der Fuß setzt auf, dann dreht die Hüfte, es folgen Bauch, Brust und Hand, die Waffe zuletzt. Bei der Berührung steht die geschriebene Haltung, darum bleiben Reichweite und Warnfläche.
 * Wer den Stand wechselt, macht Schritte: Ein Fuß, der am Boden den Ort wechselt, hebt ab. Danach setzt sich der Leib in abklingenden Stößen, Kopf und freie Hand später als die Hüfte.
 */
import type { V3 } from '../core/rig';
import { C, type ClipOpt, type Key } from '../anim/pose';
import { STANCE, type Own, type StyleId } from '../anim/clips';
import { CONTACT, LOAD, THROUGH } from '../anim/timing';
import type { Move } from '../anim/strikes';
import { seen } from './wardens_b_kit';

type Part = keyof Omit<Key, 'u'>; type Pose0 = Omit<Key, 'u'>;
export interface Force {
  /** Sekunden von der Spannung zum Ziel und bis ans Ende des Durchschwungs: Was groß und schwer ist, schwingt länger */ swing?: number; follow?: number;
  /** Wucht 0..1 */ heft?: number; /** wie weit sich die Glieder voneinander lösen */ lead?: number; /** Hand, die den Schlag führt; die andere schwingt nach */ main?: 'R' | 'L' | 'both';
  /** Stärke des Setzens danach */ settle?: number; /** Gegenbewegung vor dem Ausholen */ dip?: number; /** Höhe der Schritte */ step?: number; gaze?: number; blend?: number; sustain?: boolean; add?: ClipOpt['add']; /** Richtungen stehen schon im Brustsystem */ raw?: boolean;
}
/** Zeiten je Glied: Spannung, Ankunft, Anteil des Wegs bei der Ankunft (der Rest kommt bis zur Berührung nach), Ende des Durchschwungs */
const BEAT: Record<string, readonly [number, number, number, number]> = {
  foot: [0.78, 0.965, 1, 1.36], hipR: [0.785, 0.955, 0.82, 1.29], hip: [0.8, 0.975, 0.84, 1.3], spine: [0.8, 0.965, 0.88, 1.33], chest: [0.825, 0.995, 0.92, 1.37], head: [0.8, 1.03, 0.94, 1.44],
  hand: [0.868, CONTACT, 1, THROUGH], edge: [0.895, CONTACT, 1, 1.4], free: [0.885, 1.1, 1, 1.47],
}, /** So früh erreicht jedes Glied beim Ausholen fast seine Spannung; danach kriecht es weiter */ REACH: Record<string, number> = { foot: 0, hipR: 0.47, hip: 0.5, spine: 0.53, chest: 0.57, head: 0.5, hand: 0.61, edge: 0.64, free: 0.6 };
const PARTS: readonly Part[] = ['hip', 'hipR', 'spine', 'chest', 'head', 'R', 'dR', 'L', 'dL', 'fR', 'fL', 'two', 'root', 'jaw'], mix = (a: readonly number[], b: readonly number[], k: number) => a.map((x, i) => x + ((b[i] ?? 0) - x) * k), round = (u: number) => Math.round(u * 1e4) / 1e4;
/** Verzug je Glied in Szenen (s) */ const DRAG: Partial<Record<string, number>> = { head: -0.06, hipR: -0.03, hip: -0.02, chest: 0.03, R: 0.06, L: 0.07, dR: 0.08, dL: 0.09 };
type Knot = [u: number, v: readonly number[]];

/** Ein Fuß, der am Boden den Ort wechselt, hebt ab, schwingt durch und setzt auf. `late`: Der andere geht zuerst */
function tread(l: Knot[], late: (a: number, b: number) => boolean, high: number, strike = true): Knot[] {
  const out: Knot[] = []; l.forEach(([u, v], i) => {
    const q = l[i - 1]; if (q) {
      const [u0, a] = q, d = Math.hypot(v[0]! - a[0]!, v[2]! - a[2]!), turn = Math.abs((v[4] ?? 0) - (a[4] ?? 0));
      if ((d > 0.045 || turn > 0.3) && (a[1] ?? 0) < 0.03 && (v[1] ?? 0) < 0.03) { // schnell hoch, spät hinunter: Am Boden steht er
        const w = u - u0, fast = strike && u > LOAD && u <= 1.1, go = fast ? u0 + 0.02 : u0 + w * (late(u0, u) ? 0.5 : 0.08), end = fast ? u : late(u0, u) ? u : u0 + w * 0.56, s = end - go, h = Math.min(0.17, 0.05 + 0.24 * d + 0.03 * turn) * high, at = (k: number, up: number, tip: number): Knot => { const m = mix([...a, 0, 0, 0].slice(0, 5), [...v, 0, 0, 0].slice(0, 5), k); m[1] = up * h; m[3] = m[3]! + tip; return [go + s * (k === 0.06 ? 0.16 : k === 0.94 ? 0.84 : k), m]; };
        out.push([go, a], at(0.06, 0.55, 0.3), at(0.5, 1, 0.1), at(0.94, 0.5, -0.14)); if (end < u - 0.01) out.push([end, v]);
      }
    } out.push([u, v]);
  }); return out;
}
/** Sekunden seit der Berührung, geschätzt aus der Clipzeit */ const since = (u: number) => (u < THROUGH ? (u - CONTACT) * 0.6 : 0.18 + (u - THROUGH) * 0.43);
/** Eine abklingende Schwingung, `q` Sekunden nach ihrem Beginn */ const ebb = (q: number, f: number, slow: number) => (q <= 0 ? 0 : Math.sin(q * f) * Math.exp(-q * slow) * Math.min(1, q * 14));
/** Setzen nach dem Schlag: Hüfte, Brust, Kopf und freie Hand schwingen nacheinander aus */
export const settling = (k: number, main: 'R' | 'L' | 'both' = 'R'): NonNullable<ClipOpt['add']> => (p, _t, u) => {
  if (u < 1.1 || u > 2.9) return; const s = since(u);
  const a = ebb(s - 0.02, 15, 4.6) * k, b = ebb(s - 0.08, 13, 4) * k, c = ebb(s - 0.15, 12, 3.6) * k, d = ebb(s - 0.2, 10.5, 3.2) * k; p[C.hip + 1]! -= 0.06 * a; p[C.spine]! += 0.055 * b; p[C.chest]! += 0.075 * b; p[C.head]! += 0.13 * c; p[C.head + 2]! += 0.05 * d; if (main !== 'both') { const o = main === 'R' ? C.L : C.R; p[o + 1]! += 0.15 * d; p[o + 2]! += 0.08 * c; }
};

/** Baut aus ganzen Haltungen eine Handlung mit Kraftkette. `rest`: Grundhaltung der Figur */
export const forge = (style: StyleId, rest: Pose0) => {
  const base = { ...STANCE[style], ...rest }, start = (n: Part): readonly number[] => { const v = base[n]; return v === undefined ? [0, 0, 0, 0, 0] : typeof v === 'number' ? [v] : v; };
  /** Beide Füße zugleich in der Luft wäre ein Sprung: Der mit dem weiteren Weg geht zuerst */
  const steps = (feet: Record<string, Knot[]>, high: number, strike: boolean): Key[] => {
    const far = (n: string, a: number, b: number) => { const l = feet[n]; if (!l) return 0; const v = (u: number) => { let r = l[0]![1]; for (const [t, w] of l) if (t <= u + 1e-6) r = w; return r; }, p = v(a), q = v(b); return Math.hypot(q[0]! - p[0]!, q[2]! - p[2]!); }, out: Key[] = [];
    for (const n of ['fR', 'fL'] as const) if (feet[n]) { const o = n === 'fR' ? 'fL' : 'fR'; for (const [u, v] of tread(feet[n]!, (a, b) => { const mine = far(n, a, b), other = far(o, a, b); return other > 0.045 && (mine < other || (mine === other && n === 'fL')); }, high, strike)) out.push({ u: round(u), [n]: [...v] } as Key); }
    return out;
  };
  const merge = (k: Key[]): Key[] => { const m = new Map<number, Key>(); for (const q of k) m.set(q.u, { ...(m.get(q.u) ?? { u: q.u }), ...q }); return [...m.values()].sort((a, b) => a.u - b.u); };
  /** Szene mit eigener Dauer (Auftritt, Wandlung, Taumeln, Tod): Der Blick geht voraus, Hüfte, Brust und Hände folgen; Standwechsel sind Schritte */
  const act = (dur: number, keys: Key[], o: ClipOpt & { step?: number } = {}): Move => {
    const { step, ...rest } = o; return timed(dur, seen(keys), rest, step ?? 1);
  };
  /** Fertige Szene (Richtungen stehen schon im Brustsystem) mit Schritten und Verzug der Glieder */
  const revise = (m: Move, step = 1): Move => timed(m.o?.dur ?? 1, m.k, m.o ?? {}, step);
  const timed = (dur: number, src: Key[], o: ClipOpt, step: number): Move => {
    const k: Key[] = [], feet: Record<string, Knot[]> = {}, first = Math.min(...src.map((q) => q.u));
    for (const q of src) for (const [n, v] of Object.entries(q) as [Part | 'u', never][]) { if (n === 'u') continue; if (n === 'fR' || n === 'fL') { (feet[n] ??= q.u > 0 ? [[0, start(n)]] : []).push([q.u, v]); continue; } const at = q.u <= first || q.u >= 1 ? q.u : Math.min(0.995, Math.max(first + 0.004, q.u + (DRAG[n] ?? 0) / dur)); k.push({ u: round(at), [n]: v } as Key); }
    return { k: merge([...k, ...steps(feet, step, false)]), o: { phased: false, dur, fullBody: true, blend: 0.16, ...o } };
  };
  const blow = (keys: Key[], f: Force = {}): Move => {
    const src = f.raw ? keys : seen(keys), main = f.main ?? 'R', lead = f.lead ?? 1, k: Key[] = [], role = (n: Part): string => (n === 'fR' || n === 'fL' ? 'foot' : n === 'R' || n === 'L' ? (main === 'both' || n === main ? 'hand' : 'free') : n === 'dR' || n === 'dL' ? (main === 'both' || n[1] === main ? 'edge' : 'free') : n), feet: Record<string, Knot[]> = {};
    for (const n of PARTS) {
      let l: Knot[] = src.filter((q) => q[n] !== undefined).sort((a, b) => a.u - b.u).map((q) => { const v = q[n]!; return [q.u, typeof v === 'number' ? [v] : v]; }); if (!l.length) continue;
      const b = BEAT[role(n)]; if (b) {
        const [load, hit, share, through] = b.map((x, i) => (i === 2 ? x : [LOAD, CONTACT, 0, THROUGH][i]! + (x - [LOAD, CONTACT, 0, THROUGH][i]!) * lead)) as [number, number, number, number], warp = (u: number) => (u <= LOAD ? (u > 0.6 ? 0.6 + ((u - 0.6) / (LOAD - 0.6)) * (load - 0.6) : u) : u <= CONTACT ? load + ((u - LOAD) / (CONTACT - LOAD)) * (hit - load) : u <= THROUGH ? hit + ((u - CONTACT) / (THROUGH - CONTACT)) * (through - hit) : through + ((u - THROUGH) / (3 - THROUGH)) * (3 - through));
        const at = l.findIndex(([u]) => Math.abs(u - CONTACT) < 0.03), before = l[at - 1], early = l.findIndex(([u]) => u > 0.8 && u <= 0.94), first = l[early], prior = l[early - 1] ?? [0, start(n)], knots: Knot[] = [], creep = REACH[role(n)]!;
        l.forEach(([u, v], i) => {
          if (i === early && creep && first && prior[0] < creep - 0.16) knots.push([creep, mix(prior[1], v, 0.84)]); // zieht sich bis zuletzt weiter auf
          if (i === at && before && hit < CONTACT - 0.02) { knots.push([hit, mix(before[1], v, share)], [CONTACT, v]); return; } knots.push([warp(u), v]);
        }); l = knots;
      }
      if (n === 'fR' || n === 'fL') { feet[n] = [[0, start(n)], ...l, ...(l[l.length - 1]![0] < 2.7 ? [[2.8, start(n)] as Knot] : [])]; continue; }
      if (n !== 'two' && n !== 'jaw' && n !== 'root' && l[l.length - 1]![0] < 2.95) l.push([3, mix(start(n), l[l.length - 1]![1], n === 'dR' || n === 'dL' ? 0.25 : 0.4)]); // am Ende ist er noch nicht ganz in der Ruhe: Den Rest trägt die Überblendung aus
      for (const [u, v] of l) k.push({ u: round(u), [n]: n === 'two' || n === 'jaw' ? v[0]! : [...v] } as Key);
    }
    k.push(...steps(feet, f.step ?? 1, true));
    const swing = f.swing ?? 0.17, set = settling(f.settle ?? f.heft ?? 0.7, main), own = f.add;
    return { k: merge(k), o: { strike: true, fullBody: true, gaze: f.gaze ?? 0.7, blend: f.blend ?? 0.2, heft: f.heft ?? 0.7, swing, follow: f.follow ?? 0.2, dip: f.dip ?? 0.14, ...(f.sustain ? { sustain: true } : {}), add: own ? (p, t, u) => { set(p, t, u); own(p, t, u); } : set } };
  };
  return { blow, act, revise };
};
/** Haltung, auf die nur Abweichungen gelegt werden */ export const on = (p: Pose0, u: number, o: Pose0 = {}): Key => ({ u, ...p, ...o });
/** Seiten tauschen */
export const flip = (k: Key): Key => { const x = (v: V3 | undefined): V3 | undefined => v && [-v[0], v[1], v[2]], y = (v: V3 | undefined): V3 | undefined => v && [v[0], -v[1], -v[2]], o: Key = { ...k }, put = (n: Part, v: unknown) => { if (v) (o as unknown as Record<string, unknown>)[n] = v; else delete o[n]; }; put('hip', x(k.hip)); for (const n of ['hipR', 'spine', 'chest', 'head'] as const) put(n, y(k[n])); const f = (v: number[] | undefined) => v && [-v[0]!, v[1] ?? 0, v[2] ?? 0, v[3] ?? 0, -(v[4] ?? 0)]; put('fR', f(k.fL)); put('fL', f(k.fR)); return o; };
/** Spätere Kampfphase: dieselbe Handlung tiefer, schiefer und mit weiterem Leib, der Mund offen */
export const harder = (l: Key[], low = 0.05, roll = 0.09, jaw = 0.7): Key[] => l.map((k) => {
  const w = Math.min(1, k.u / 0.5) * (k.u > 2 ? Math.max(0, (3 - k.u) * 0.8) : 1), q: Key = { ...k };
  if (k.hip) q.hip = [k.hip[0] * 1.15, k.hip[1] - low * w, k.hip[2] * 1.2]; if (k.hipR) q.hipR = [k.hipR[0] + 0.05 * w, k.hipR[1] * 1.12, k.hipR[2] + roll * 0.4 * w];
  if (k.chest) q.chest = [k.chest[0] + 0.05 * w, k.chest[1] * 1.12, k.chest[2] + roll * w]; if (k.head) q.head = [k.head[0] - 0.08 * w, k.head[1], k.head[2] - roll * w]; if (jaw && k.u > 0.5 && k.u < 1.5) q.jaw = Math.max(jaw, k.jaw ?? 0); return q;
});
/** Dieselben Haltungen weiter ausgespielt: Hüfte, Drehung, Neigung und Schritte um `k` größer, die Beugung um `bend` */
export const bolder = (l: Key[], k: number, bend = k): Key[] => l.map((q) => { const o: Key = { ...q }, m = (v: V3, n: string): V3 => [v[0] * (n === 'hip' ? k : bend), v[1] * k, v[2] * k], f = (v: number[]) => v.map((x, i) => (i === 2 ? x * k : x)); for (const n of ['hip', 'hipR', 'spine', 'chest'] as const) if (q[n]) o[n] = m(q[n]!, n); if (q.fR) o.fR = f(q.fR); if (q.fL) o.fL = f(q.fL); return o; });
/**
 * Lange Röcke hängen an den Beinen: Dreht sich nur die Hüfte, steht der Rock still und der Leib wirkt in der Mitte abgeschraubt. Hier dreht sich der Teil `share` der Hüftdrehung
 * als ganze Figur, Rock und Füße gehen mit. Leib, Hände und Waffe bleiben, wo sie waren.
 */
export function gowned<T extends Partial<Record<string, Own>>>(set: T, share = 1): T {
  const with_ = (o: ClipOpt | undefined): ClipOpt => { const own = o?.add; return { ...o, add: (p, t, u) => { own?.(p, t, u); const y = p[C.hipR + 1]! * share; p[C.hipR + 1]! -= y; p[C.root]! += y; } }; };
  return Object.fromEntries(Object.entries(set).map(([id, m]) => [id, m && { ...m, o: with_(m.o), ...(m.more ? { more: m.more.map((v) => ({ ...v, o: with_(v.o) })) } : {}) }])) as T;
}
