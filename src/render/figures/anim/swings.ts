/**
 * Schläge aus ausgeschriebenen Haltungen: Der Verfasser nennt Spannung, Berührung und Ende des Durchschwungs als ganze Körperhaltung, hier entsteht daraus die Kraftkette.
 * Der Fuß setzt auf, die Hüfte reißt los, Bauch, Brust und Hand folgen, die Waffe trifft genau bei der Auslösung; danach läuft der Leib über, federt zurück und kommt von innen nach außen zur Ruhe.
 * `strike` (strikes.ts) rechnet den Leib aus wenigen Zahlen und bleibt für alle anderen Figuren, wie es ist.
 */
import type { V3 } from '../core/rig';
import type { ClipOpt, Key } from './pose';
import { join, type Move } from './strikes';
import { CONTACT, LOAD, THROUGH } from './timing';

/** Haltung: alle Kanäle wie im Schlüsselbild, ohne Zeit */ export type Form = Omit<Key, 'u'>;
type Part = keyof Form;
export interface Hew {
  /** größte Spannung, Berührung, Ende des Durchschwungs */ load: Form; hit: Form; end: Form;
  /** Zwischenlage auf dem Weg zur Spannung: führt die Waffe um den Leib herum */ rise?: Form; /** Lage kurz vor der Berührung, legt den Bogen fest */ via?: Form; /** worin der Schlag ausklingt; ohne Angabe die halb zurückgenommene Endhaltung mit sinkender Waffe */ rest?: Form;
  /** Wucht 0..1 */ heft?: number; /** Vorsprung der Hüfte vor der Waffe, 1 = üblich */ lead?: number; /** Nachfedern des Leibs, 1 = üblich */ sway?: number; /** Verzug der linken Hand hinter der rechten in Clipzeit: zwei Klingen schlagen nacheinander */ lag?: number; /** weitere Schlüssel obenauf */ more?: Key[]; o?: ClipOpt;
}
/** Vorsprung (+) und Verzug (−) um die Berührung in Clipzeit; 0,1 sind dort 25 bis 50 ms */
const LEAD: Partial<Record<Part, number>> = { fR: 0.1, fL: 0.1, hip: 0.11, hipR: 0.135, spine: 0.085, chest: 0.04, head: 0.03, L: -0.02, dL: -0.03, root: 0.03 };
/** Verzug, mit dem ein Glied zur Ruhe kommt: der Leib zuerst, Kopf und freie Hand zuletzt */
const LATE: Partial<Record<Part, number>> = { spine: 0.03, chest: 0.06, R: 0.08, dR: 0.1, head: 0.13, L: 0.15, dL: 0.16 };
const TRUNK: readonly Part[] = ['hip', 'hipR', 'spine', 'chest', 'head'], FEET: readonly Part[] = ['fR', 'fL'], HANDS: readonly Part[] = ['R', 'L'];
type Num = number | number[]; const at = (v: Num, i: number) => (typeof v === 'number' ? v : (v[i] ?? 0));
const blend = (a: Num, b: Num, k: number): Num => (typeof a === 'number' ? a + (at(b, 0) - a) * k : Array.from({ length: Math.max(a.length, (b as number[]).length) }, (_, i) => a[i] ?? 0).map((x, i) => x + (at(b, i) - x) * k)), scale = (a: Num, k: number): Num => (typeof a === 'number' ? a * k : a.map((x) => x * k));

/** Wer mit dem hinteren Fuß durchgetreten ist, nimmt ihn im Ausklang ein Stück zurück: Bis in den Stand wäre es sonst weiter als ein Schritt, und der Fuß schliffe */
const near = (f: number[]) => (f[2]! > 0.2 ? [f[0]!, f[1]!, 0.14, 0.1, f[4] ?? 0] : f);
/** Ausklang ohne eigene Angabe: Der Leib richtet sich halb auf, die Waffe sinkt durch ihr Gewicht */
function calm(e: Form): Form {
  const o: Form = {}, half = (v: V3 | undefined, k: number) => v && (v.map((x) => x * k) as V3); if (e.hip) o.hip = [e.hip[0] * 0.6, e.hip[1] * 0.72, e.hip[2] * 0.55]; o.hipR = half(e.hipR, 0.55); o.spine = half(e.spine, 0.5); o.chest = half(e.chest, 0.5); o.head = half(e.head, 0.4);
  if (e.R) o.R = [e.R[0] * 0.85, Math.max(-0.86, e.R[1] * 0.7 - 0.22), e.R[2] * 0.8 + 0.14]; if (e.dR) o.dR = [e.dR[0] * 0.8, e.dR[1] * 0.6 - 0.2, e.dR[2] * 0.6 + 0.4]; if (e.L) o.L = e.L; if (e.dL) o.dL = e.dL; if (e.fR) o.fR = near(e.fR); if (e.fL) o.fL = e.fL; if (e.two !== undefined) o.two = e.two;
  for (const n of Object.keys(o) as Part[]) if (o[n] === undefined) delete o[n]; return o;
}
/** Ein Fuß, der seinen Ort wechselt, geht durch die Luft */
function stride(k: Key[], n: 'fR' | 'fL'): Key[] {
  const l = k.filter((q) => q[n]).sort((a, b) => a.u - b.u), out: Key[] = [];
  for (let i = 1; i < l.length; i++) { const a = l[i - 1]![n]!, b = l[i]![n]!, d = Math.hypot(b[0]! - a[0]!, b[2]! - a[2]!), gap = l[i]!.u - l[i - 1]!.u; if (d < 0.07 || gap < 0.05 || a[1]! + b[1]! > 0.06) continue; const m = [0, 1, 2, 3, 4].map((j) => ((a[j] ?? 0) + (b[j] ?? 0)) / 2); m[1] = 0.03 + Math.min(0.11, d * 0.2); m[3] = b[2]! > a[2]! ? 0.3 : 0.15; out.push({ u: l[i - 1]!.u + gap * 0.5, [n]: m } as Key); }
  return [...k, ...out];
}
export function hew(h: Hew): Move {
  const { load, hit, end } = h, rest = { ...calm(end), ...h.rest }, lead = h.lead ?? 1, sway = h.sway ?? 1, k: Key[] = [], put = (u: number, n: Part, v: Num) => k.push({ u: Math.round(u * 1e4) / 1e4, [n]: v } as unknown as Key);
  for (const n of Object.keys({ ...load, ...hit, ...end }) as Part[]) {
    const a = (load[n] ?? hit[n] ?? end[n]) as Num, b = (hit[n] ?? a) as Num, c = (end[n] ?? b) as Num, r = (rest[n] ?? c) as Num, d = h.lag && (n === 'L' || n === 'dL') ? -h.lag : (LEAD[n] ?? 0) * lead, late = LATE[n] ?? 0, trunk = TRUNK.includes(n);
    if (n === 'two') { put(0.4, n, a); put(LOAD, n, a); put(CONTACT, n, b); put(THROUGH, n, c); put(2.4, n, r); continue; }
    if (n === 'root') { put(0.5, n, scale(a, 0.5)); put(LOAD - d, n, a); if (h.via?.root) put(0.97, n, h.via.root); put(CONTACT - d, n, b); put(THROUGH, n, c); put(3, n, r); continue; }
    if (h.rise?.[n] !== undefined) put(0.36, n, h.rise[n] as Num);
    // Ausholen: rasch in die Haltung, dann kriecht es bis zur größten Spannung weiter
    if (FEET.includes(n)) put(0.56, n, a); else if (trunk) { put(0.5, n, scale(a, 0.8)); } else put(0.6, n, HANDS.includes(n) ? scale(a, 0.95) : a);
    put(FEET.includes(n) ? 0.76 : LOAD - d * 0.7, n, trunk ? scale(a, 1.04) : HANDS.includes(n) ? scale(a, 1.05) : a);
    if (h.via?.[n] !== undefined) put(0.97 - d * 0.6, n, h.via[n] as Num);
    put(CONTACT - d, n, b);
    // Durchschwung: Die Hüfte steht schon, wenn Hand und freier Arm noch laufen
    put(THROUGH - Math.max(0, d) * 0.7 + Math.max(0, -d) * 2, n, c);
    if (FEET.includes(n)) { put(1.9, n, c); put(2.4, n, r); put(3, n, r); continue; } // Zurück in den Stand tritt er erst nach dem Schlag, mit einem richtigen Schritt
    if (trunk) { const s = 0.16 * sway; put(1.58 + late, n, blend(c, r, 0.62)); put(1.8 + late, n, blend(c, r, 1 + s)); put(2.04 + late, n, blend(c, r, 1 - s * 0.5)); put(2.34 + late, n, r); }
    else { put(1.6 + late, n, HANDS.includes(n) ? scale(c, 0.98) : blend(c, r, 0.08)); put(2.02 + late, n, blend(c, r, 1.06)); put(2.36 + late, n, r); }
  }
  return { k: join(stride(stride(k, 'fR'), 'fL'), h.more ?? []), o: { strike: true, gaze: 0.85, heft: h.heft ?? 0.5, blend: 0.14, settle: 0.45, ...h.o } };
}
