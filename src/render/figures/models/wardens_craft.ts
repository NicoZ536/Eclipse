/**
 * Handwerk der Türwärter und der Frostkrone: macht aus Schlüsselbildern Arbeit mit Gewicht.
 * Geschrieben wird in Clipzeit nach anim/timing.ts (0,86 größte Spannung, 1,06 Berührung, 1,36 Ende des Durchschwungs), Waffenrichtungen so, wie man sie sieht (−Y = Boden). Dazu kommt hier von selbst:
 * - die Kraftkette: Hüfte, Rücken, Brust gehen nacheinander voraus, die Waffe hängt bis kurz vor dem Ziel nach
 * - Schritte: Wo ein Fuß umgesetzt wird, hebt er ab, einer nach dem anderen; der hintere zieht erst nach dem Treffer nach
 * - der Ausklang: Leib, Kopf und freie Hand schwingen nacheinander aus, die Haltung ist am Ende noch nicht ganz erreicht
 */
import { smoothstep } from '../../../core/math';
import type { V3 } from '../core/rig';
import { C, type ClipOpt, type Key } from '../anim/pose';
import { join, lay, type Move } from '../anim/strikes';
import { also, type Add } from './bosses_labour';
import { seen } from './wardens_a_kit';

type Part = keyof Omit<Key, 'u'>;
type Pose0 = Omit<Key, 'u'>;
/** Vorsprung vor der Berührung in Clipzeit. Die Füße stehen, ehe die Hüfte dreht. */
const LEAD: Partial<Record<Part, number>> = { fL: 0.05, fR: 0.04, hip: 0.07, hipR: 0.085, spine: 0.055, chest: 0.025, head: 0.035, L: 0.01, dL: 0 };
/** Verzug in Szenen (s) */
const DRAG: Partial<Record<Part, number>> = { spine: 0.03, chest: 0.06, head: 0.11, L: 0.08, dL: 0.1 };
const mix = (a: readonly number[], b: readonly number[], k: number) => a.map((x, i) => x + ((b[i] ?? 0) - x) * k);

/** Setzt jeden Fuß mit einem Schritt um, statt ihn zu schieben */
function stepping(keys: Key[], stance: Pose0, struck = false): Key[] {
  const feet = (['fR', 'fL'] as const).map((n) => { const l = keys.filter((k) => k[n]).map((k) => ({ u: k.u, f: [...k[n]!, 0, 0, 0].slice(0, 5) })); if (l.length && l[0]!.u > 0) l.unshift({ u: 0, f: [...(stance[n] ?? [0, 0, 0]), 0, 0, 0].slice(0, 5) }); return { n, l }; });
  const far = (a: number[], b: number[]) => Math.hypot(a[0]! - b[0]!, a[2]! - b[2]!), out: Key[] = keys.map((k) => { const { fR: _r, fL: _l, ...o } = k; return o; });
  // Schlag: Der Fuß, der weiter ausgreift, tritt vor; der andere hält den Boden und zieht erst danach nach
  const span = (l: { u: number; f: number[] }[]) => { const i = l.findIndex((k) => k.u > 0.96 && k.u < 1.16); return i > 0 ? i : -1; }, [r, l] = feet as [typeof feet[0], typeof feet[0]], ir = span(r.l), il = span(l.l);
  if (struck && ir > 0 && il > 0) { const dr = far(r.l[ir]!.f, r.l[ir - 1]!.f), dl = far(l.l[il]!.f, l.l[il - 1]!.f); if (Math.min(dr, dl) > 0.05) { const [w, i] = dr < dl ? [r.l, ir] as const : [l.l, il] as const, at = w[i]!, was = w[i - 1]!; w.splice(i, 0, { u: at.u, f: [was.f[0]!, 0, was.f[2]!, at.f[3]!, was.f[4]!] }); at.u = Math.min(1.36, (w[i + 2]?.u ?? 3) - 0.05); w.sort((a, b) => a.u - b.u); if (w[i + 2] && w[i + 2]!.u - at.u < 0.06) w.splice(i + 1, 1); } }
  // zuletzt tritt jeder Fuß in den Stand zurück, sonst zöge ihn die Überblendung über den Boden
  if (struck) for (const { n, l } of feet) { const last = l[l.length - 1], home = [...(stance[n] ?? [0, 0, 0]), 0, 0, 0].slice(0, 5); if (last && last.u < 2.75 && last.f[1]! < 0.03 && far(last.f, home) > 0.05) { if (last.u < 2.35) l.push({ u: 2.35, f: last.f }); l.push({ u: 2.92, f: home }); } }
  for (const { n, l } of feet) l.forEach((b, i) => {
    out.push({ u: b.u, [n]: b.f }); const a = l[i - 1]; if (!a) return; const d = far(a.f, b.f);
    if (d > 0.05 && b.u - a.u > 0.05 && a.f[1]! > 0.03 !== b.f[1]! > 0.03) { const up = b.f[1]! > 0.03, f = mix(a.f, b.f, up ? 0.08 : 0.95); f[1] = Math.max(a.f[1]!, b.f[1]!) * 0.55; out.push({ u: a.u + (b.u - a.u) * (up ? 0.36 : 0.66), [n]: f }); return; } // hebt erst ab und fliegt dann; kommt über der Stelle herunter
    if (d < 0.05 || a.f[1]! > 0.03 || b.f[1]! > 0.03 || b.u - a.u < 0.05) return;
    // beide zugleich gäbe einen Hüpfer: rechts in der ersten, links in der zweiten Hälfte
    const other = (n === 'fR' ? feet[1]! : feet[0]!).l, both = (!struck || b.u < 0.95) && other.some((k, j) => j > 0 && Math.abs(k.u - b.u) < 0.05 && far(k.f, other[j - 1]!.f) >= 0.05), u0 = both && n === 'fL' ? a.u + (b.u - a.u) * 0.48 : a.u, u1 = both && n === 'fR' ? a.u + (b.u - a.u) * 0.52 : b.u, h = Math.min(0.15, 0.05 + 0.22 * d), put = (t: number, k: number, y: number, tip: number) => { const f = mix(a.f, b.f, k); f[1] = y; f[3] = f[3]! + tip; out.push({ u: u0 + (u1 - u0) * t, [n]: f }); };
    if (u0 > a.u) out.push({ u: u0, [n]: a.f }); put(0.24, 0.1, h * 0.7, 0.3); put(0.55, 0.6, h, 0.05); put(0.82, 0.96, h * 0.45, -0.12); if (u1 < b.u) out.push({ u: u1, [n]: b.f });
  });
  return join(out);
}
/** Hüfte und Drehung weiter von der Grundhaltung weg; Beugung und Hände bleiben, wo sie sind */
function bolder(q: Key, k: number, stance: Pose0): Key { const o: Key = { ...q }, far = (v: V3, n: 'hipR' | 'spine' | 'chest' | 'head'): V3 => { const s = stance[n] ?? [0, 0, 0]; return [v[0], s[1] + (v[1] - s[1]) * k, s[2] + (v[2] - s[2]) * k]; }; for (const n of ['hipR', 'spine', 'chest', 'head'] as const) if (q[n]) o[n] = far(q[n]!, n); if (q.hip) { const s = stance.hip ?? [0, 0, 0]; o.hip = q.hip.map((x, i) => s[i]! + (x - s[i]!) * (i === 1 && x > s[1] ? 1 : k)) as V3; } return o; }
/** Ausschwingen nach der Berührung: erst die Hüfte, dann Brust, Kopf, freie Hand; `k` Stärke, `side` neigt den Leib mit. Die festen Zahlenpaare sind Kosinus und Sinus des jeweiligen Verzugs */
export const ebb = (k: number, side = 0, free = true): Add => (p, _t, u) => {
  const x = u - 1.3; if (x <= 0 || x > 1.7) return; const e = Math.exp(-1.5 * x) * smoothstep(x / 0.22) * (1 - 0.4 * smoothstep((x - 1.3) / 0.4)) * k, w = 6.4 * x, s = Math.sin(w), c = Math.cos(w);
  p[C.hip + 1]! -= 0.035 * s * e; p[C.spine]! += 0.05 * (0.9211 * s - 0.3894 * c) * e; p[C.chest]! += 0.09 * (0.6967 * s - 0.7174 * c) * e; p[C.chest + 1]! += 0.1 * side * Math.sin(w * 0.8 - 0.6) * e; p[C.hipR + 1]! += 0.05 * side * Math.sin(w * 0.8) * e; p[C.head]! += 0.12 * (-0.0292 * s - 0.9996 * c) * e; p[C.head + 2]! += 0.07 * side * (-0.3233 * s - 0.9463 * c) * e;
  if (free) { p[C.L + 1]! += 0.11 * (0.0707 * s - 0.9975 * c) * e; p[C.L + 2]! += 0.08 * (-0.3233 * s - 0.9463 * c) * e; }
};

/** Anlauf: Der Leib arbeitet mit jedem Schritt mit und wird schwerer, je länger er rennt. `hz` Schritte je Sekunde, `roll` Wanken, `toss` Wurf von Kopf und Händen */
export const stride = (k: number, hz: number, roll = 1, toss = 1): Add => (p, t, u) => {
  if (u <= 0.98 || u >= 2.12) return; const e = smoothstep((u - 0.98) / 0.12) * (1 - smoothstep((u - 1.94) / 0.18)) * k * (0.75 + 0.45 * Math.min(1, u - 1)), w = t * hz * Math.PI, s = Math.sin(w), c = Math.cos(w), up = Math.abs(s), late = Math.abs((0.8525 * s - 0.5227 * c));
  p[C.hip]! += 0.03 * s * roll * e; p[C.hip + 1]! += (0.075 * up - 0.05) * e; p[C.hipR + 1]! += 0.13 * c * e; p[C.hipR + 2]! -= 0.07 * s * roll * e; p[C.spine + 1]! -= 0.07 * c * e; p[C.chest]! += (0.05 - 0.1 * late) * e; p[C.chest + 1]! -= 0.15 * c * e; p[C.chest + 2]! += 0.08 * (0.8776 * s - 0.4794 * c) * roll * e;
  p[C.head]! -= (0.04 - 0.09 * late) * toss * e; p[C.head + 1]! += 0.09 * c * e; p[C.head + 2]! -= 0.05 * (0.6216 * s - 0.7833 * c) * roll * e; p[C.R + 1]! += (0.06 - 0.12 * late) * toss * e; p[C.L + 1]! += (0.06 - 0.12 * Math.abs((0.6967 * s - 0.7174 * c))) * toss * e; p[C.dR + 1]! += 0.09 * Math.sin(2 * w - 1.4) * toss * e;
};

export interface Work extends Omit<ClipOpt, 'phased'> {
  /** Ausschwingen 0..1 */ ebb?: number; /** Seite, zu der der Schlag zieht: + = links */ side?: number; /** Vorsprung der Hüfte, 1 = üblich, 0 = gar nicht */ lead?: number; /** So weit ist die Haltung am Ende der Handlung erst wieder erreicht */ back?: never; done?: number; /** Waffenrichtungen stehen schon im Brustsystem */ raw?: boolean; /** Drehung und Gewicht des Leibs so viel weiter als geschrieben */ bold?: number;
}
export interface Shop {
  /** ein Schlag, Stoß oder Wurf */ blow(k: Key[], o?: Work): Move;
  /** eine Szene ohne Treffer (Auftritt, Wandlung, Taumeln, Tod) von `dur` Sekunden, Schlüssel 0..1: Rücken, Brust, Kopf und freie Hand kommen der Hüfte nach */ scene(dur: number, k: Key[], o?: ClipOpt): Move;
  /** Dasselbe mit anderen Schlüsseln darüber: spätere Phase, zweite Fassung */ over(k: Key[], more: Key[], o?: Work): Move;
}
/** Werkstatt einer Figur: kennt ihre Grundhaltung */
export function shop(stance: Pose0): Shop {
  const blow = (keys: Key[], o: Work = {}): Move => {
    const { ebb: k = 1, side = 0, lead = 1, done = 0.45, add, back: _b, raw = false, bold = 1, ...opt } = o, stepped = stepping(join(bold === 1 ? keys : keys.map((q) => bolder(q, bold, stance))), stance, true), seenKeys = raw ? stepped : seen(stepped), out: Key[] = [], two = keys.some((q) => q.two);
    for (const key of seenKeys) { const near = key.u < 1.06 ? smoothstep((key.u - 0.62) / 0.24) : key.u < 1.12 ? 1 : 1 - smoothstep((key.u - 1.12) / 0.2); for (const [n, v] of Object.entries(key) as [Part | 'u', never][]) if (n !== 'u') out.push({ u: Math.round((key.u - lead * near * (LEAD[n] ?? 0)) * 1e4) / 1e4, [n]: v }); }
    // Waffe und Hand hängen nach: Auf halbem Weg ist erst ein Drittel geschafft
    for (const [n, part] of [['R', 0.4], ['dR', 0.3]] as const) { const l = seenKeys.filter((q) => q[n]), i = l.findIndex((q) => q.u >= 1 && q.u <= 1.12); if (i > 0 && l[i - 1]!.u >= 0.7 && l[i - 1]!.u < 0.9) out.push({ u: 0.965, [n]: mix(l[i - 1]![n]!, l[i]![n]!, part) as V3 }); }
    // zuletzt fehlt noch ein Rest zur Haltung, den trägt die Überblendung
    if (done < 1) for (const n of ['hip', 'hipR', 'spine', 'chest', 'head', 'R', 'dR', 'L'] as const) { const l = seenKeys.filter((q) => q[n]), last = l[l.length - 1], s = stance[n] ?? [0, 0, 0]; if (last && last.u < 2.95) out.push({ u: 3, [n]: mix(last[n]!, s, done) as V3 }); }
    return { k: join(out), o: { strike: true, fullBody: true, gaze: 0.7, blend: 0.2, heft: 0.7, swing: 0.17, follow: 0.16, dip: 0.1, ...opt, ...(k || add ? { add: add && k ? also(add, ebb(k, side, !two)) : (add ?? ebb(k, side, !two)) } : {}) } };
  };
  const scene = (dur: number, keys: Key[], o: ClipOpt = {}): Move => {
    const out: Key[] = []; for (const key of seen(stepping(join(keys), stance))) for (const [n, v] of Object.entries(key) as [Part | 'u', never][]) if (n !== 'u') out.push({ u: key.u <= 0 || key.u >= 1 ? key.u : Math.min(0.999, Math.round((key.u + (DRAG[n] ?? 0) / dur) * 1e4) / 1e4), [n]: v });
    return { k: join(out), o: { phased: false, dur, fullBody: true, blend: 0.16, ...o } };
  };
  return { blow, scene, over: (k, more, o) => blow(lay(k, more), o) };
}
/** Grenzen, ab denen eine spätere Phase ihre eigenen Bewegungen hat: `x@2` gilt ab Phase 2 */
export const later = (phase: number, l: Record<string, Move>): Record<string, Move> => Object.fromEntries(Object.entries(l).map(([id, m]) => [`${id}@${phase}`, m]));
