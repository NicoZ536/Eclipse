/**
 * Gewicht für handgeschriebene Bewegungen: Bosse und Gegner mit eigenen Clips laufen damit auf derselben Zeitkarte wie alle Schläge (`strikeU`).
 * Geschrieben sind sie in der einfachen Zählung 0..1 Ausholen, 1..2 Wirkung, 2..3 Erholung. Hier wandern die Schlüssel auf Spannung, Berührung und Ende des Durchschwungs, und die Glieder lösen sich voneinander:
 * Beine und Hüfte gehen voraus, Bauch und Brust folgen, die Waffe kommt genau zur Berührung an, freier Arm und Kopf schwingen nach.
 */
import { lerp, smoothstep } from '../../../core/math';
import type { Key } from './pose';
import type { MoveSet, Own } from './clips';
import { mirrored } from './repertoire';
import { join, lay, type Move } from './strikes';
import { CONTACT, LOAD, THROUGH } from './timing';

export interface Weight {
  /** Wucht 0..1 */ heft?: number; /** Zeiten im Original: größte Spannung, Berührung, Ende des Durchschwungs. Ohne Angabe die Schlüssel, die dafür in Frage kommen */ load?: number; hit?: number; through?: number;
  /** Sekunden bis zum Ziel und danach bis ans Ende des Durchschwungs */ swing?: number; follow?: number; /** Gegenbewegung vor dem Ausholen */ dip?: number; /** Wie weit sich die Glieder voneinander lösen, 0 = gar nicht */ loose?: number;
  /** Wirkung hält an (Sprung, Sturm, Strahl): `hit` und `through` liegen dicht am Auslösen, danach gilt die Zeit des Originals bis 2 und 3; `follow` = (through − 1) mal Wirkdauer */ sustain?: boolean;
  /** Zeitkarte lassen, wie sie ist: für alles mit langer oder mehrfacher Wirkung */ even?: boolean; /** weitere Fassungen: Schlüssel, die über das Original gelegt werden, in dessen Zählung */ alts?: readonly Key[][]; /** jede Fassung auch spiegelverkehrt */ mirror?: boolean;
  /** eigener Vorsprung einzelner Glieder statt der Tafel `LEAD` */ lead?: Lead;
  /** Fußziele der Grundhaltung [rechts, links]: Wechselt ein Fuß seinen Platz, hebt er ab und tritt, statt zu gleiten */ feet?: readonly [readonly number[], readonly number[]];
}
type Part = keyof Omit<Key, 'u'>; export type Lead = Partial<Record<Part, [number, number]>>;
/** Vorsprung (+) oder Verzug (−) um die Berührung und danach, in Clipzeit. Kurz vor dem Ziel rast die Clipzeit: 0,1 sind dort rund 50 ms, so weit muss die Hüfte der Waffe vorausgehen, damit man die Kette sieht. */
const LEAD: Partial<Record<Part, [number, number]>> = { hip: [0.1, 0.03], hipR: [0.12, 0.03], fR: [0.09, 0], fL: [0.09, 0], root: [0.03, 0], spine: [0.07, 0], chest: [0.03, -0.03], head: [0.03, -0.07], L: [-0.02, -0.09], dL: [-0.02, -0.1] }, /** Vierbeiner stoßen mit dem ganzen Leib: Läuft die Hüfte voraus, fehlt dem Kopf die Wucht */ LEAD4: typeof LEAD = { ...LEAD, hip: [0.045, 0.02], hipR: [0.05, 0.02], fR: [0.045, 0], fL: [0.045, 0], spine: [0.03, 0], chest: [0.015, 0], head: [-0.01, -0.05], L: [0, 0], dL: [0.045, 0], dR: [0.045, 0] };
const knots = (x: number, a: readonly number[], b: readonly number[]) => { let i = 1; while (i < a.length - 1 && x > a[i]!) i++; return lerp(b[i - 1]!, b[i]!, (x - a[i - 1]!) / Math.max(1e-6, a[i]! - a[i - 1]!)); };

/** Setzt zwischen zwei Standplätze eines Fußes einen Schritt. Müssen beide zugleich weiter, geht erst der mit dem längeren Weg */
function tread(m: Move, feet: NonNullable<Weight['feet']>): Move {
  const ways = (['fR', 'fL'] as const).map((n, i) => { const l = m.k.filter((k) => k[n]).sort((a, b) => a.u - b.u).map((k) => ({ u: k.u, f: k[n]! })), all = [...(l[0]?.u ? [{ u: 0, f: [...feet[i]!] }] : []), ...l, ...(l.length && l[l.length - 1]!.u < 3 ? [{ u: 3, f: [...feet[i]!] }] : [])]; return { n, w: all.slice(1).map((b, j) => { const a = all[j]!, d = Math.hypot(b.f[0]! - a.f[0]!, b.f[2]! - a.f[2]!); return { a, b, d: d < 0.06 || a.f[1]! > 0.03 || b.f[1]! > 0.03 ? 0 : d }; }) }; }), more: Key[] = [];
  ways.forEach(({ n, w }, i) => { for (const { a, b, d } of w) { if (!d) continue; const rival = ways[1 - i]!.w.find((o) => o.d && o.a.u < b.u - 0.02 && o.b.u > a.u + 0.02), first = !rival || d > rival.d || (d === rival.d && i === 0), [s, e] = !rival ? [0.1, 0.92] : first ? [0, 0.55] : [0.45, 1], at = (q: number) => Math.round((a.u + (b.u - a.u) * q) * 1e4) / 1e4, mid = (j: number) => ((a.f[j] ?? 0) + (b.f[j] ?? 0)) / 2;
    if (s) more.push({ u: at(s), [n]: a.f }); more.push({ u: at((s + e) / 2), [n]: [mid(0), Math.min(0.13, 0.045 + d * 0.22), mid(2), mid(3) + 0.12, mid(4)] }); if (e < 1) more.push({ u: at(e), [n]: b.f }); } });
  return more.length ? { ...m, k: join(more, m.k) } : m;
}
export function heavy(m: Move, w: Weight = {}, paws = false): Move {
  const us = [...new Set(m.k.map((k) => k.u))].sort((a, b) => a - b), load = w.load ?? us.find((u) => u >= 0.82 && u <= 0.97) ?? 0.93, hit = w.hit ?? [...us].reverse().find((u) => u >= 1 && u <= 1.11) ?? 1.05, through = w.through ?? us.find((u) => u > hit + 0.1 && u <= 1.75) ?? Math.max(1.4, hit + 0.2), loose = w.loose ?? 1;
  const own = [0, load, hit, through, Math.max(2, through + 0.1), 3], beat = [0, LOAD, CONTACT, THROUGH, w.sustain ? 2 : 1.5, 3], table = w.lead ? { ...(paws ? LEAD4 : LEAD), ...w.lead } : paws ? LEAD4 : LEAD, k: Key[] = [];
  for (const key of m.k) {
    const u = knots(key.u, own, beat), near = u < CONTACT ? smoothstep((u - 0.6) / 0.26) : 1 - smoothstep((u - CONTACT) / 0.2), late = smoothstep((u - CONTACT) / 0.3) * (1 - smoothstep((u - 1.7) / 0.7));
    for (const [n, v] of Object.entries(key) as [Part | 'u', never][]) { if (n === 'u') continue; const d = table[n] ?? [0, 0], at = u <= 0 || u >= 3 ? u : Math.min(3, Math.max(0, u - loose * (d[0] * near + d[1] * late))); k.push({ u: Math.round(at * 1e4) / 1e4, [n]: v }); }
  }
  return { k: join(k), o: { ...m.o, strike: true, heft: w.heft ?? 0.7, swing: w.swing ?? 0.11, follow: w.follow ?? 0.16, dip: w.dip ?? 0.16, ...(w.sustain ? { sustain: true } : {}), back: (u) => knots(u, beat, own) } };
}
/** Vierbeiner spiegelverkehrt: Beine tauschen die Seite, Drehung und Neigung das Vorzeichen */
export function mirrored4(m: Move): Move { const f = <T extends number[]>(v: T | undefined) => v && ([v[0], -v[1]!, -v[2]!] as unknown as T), g = <T extends number[]>(v: T | undefined) => v && ([-v[0]!, ...v.slice(1)] as unknown as T); return { ...m, k: m.k.map((k) => { const o: Key = { ...k }; for (const [n, v] of [['hip', g(k.hip)], ['hipR', f(k.hipR)], ['spine', f(k.spine)], ['chest', f(k.chest)], ['head', f(k.head)], ['fR', g(k.fL)], ['fL', g(k.fR)], ['dR', g(k.dL)], ['dL', g(k.dR)]] as [Part, never][]) if (v) o[n] = v; else delete o[n]; return o; }) }; }
/** Eine Bewegung samt ihren weiteren Fassungen */
export function versions(m: Move, w: Weight, paws = false): Own { const l = [m, ...(w.alts ?? []).map((a) => ({ ...m, k: lay(m.k, a) }))], all = w.mirror ? [...l, ...l.map(paws ? mirrored4 : mirrored)] : l; const seen = new Set<string>(); return family((w.even ? all : all.map((v) => heavy(w.feet ? tread(v, w.feet) : v, w, paws))).filter((v) => { const id = JSON.stringify(v.k); return !seen.has(id) && !!seen.add(id); })); } // ebenmäßige Bewegungen gleichen ihrem Spiegelbild
export const family = ([first, ...more]: readonly Move[]): Own => ({ ...first!, ...(more.length ? { more } : {}) });
/** Wendet Gewicht und Fassungen auf einen Satz eigener Bewegungen an; was nicht in der Tafel steht, bleibt unverändert */
export function weighted(own: Record<string, Move>, by: Record<string, Weight>, paws = false): MoveSet { const o: MoveSet = { ...own }; for (const [id, w] of Object.entries(by)) o[id] = versions(own[id]!, w, paws); return o; }
