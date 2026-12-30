/** Schlüsselbilder und Kurven: gemeinsame Rechnung für Editor, Animationen und Filme. Reine Zahlen, ohne Bild und ohne Spiel. */

/** Wie der Wert von diesem Schlüssel zum nächsten läuft. `cubic` = von selbst weich, `bezier` = mit Griffen */
export const EASES = ['linear', 'in', 'out', 'inout', 'cubic', 'bezier', 'step'] as const;
export type Ease = (typeof EASES)[number];
export const EASE_NAMES: Record<Ease, string> = { linear: 'Linear', in: 'Langsam los (Ease In)', out: 'Langsam an (Ease Out)', inout: 'Weich (Ease In Out)', cubic: 'Kubisch (von selbst weich)', bezier: 'Bézier (mit Griffen)', step: 'Stufe (springt)' };

/** Griff eines Bézier-Schlüssels: Abstand in Zeit und Wert, je Teilwert */ export type Handle = [dt: number, dv: number];
export interface Key { t: number; /** ein Wert je Teil, etwa x, y, z */ v: number[]; /** ohne Angabe `cubic` */ e?: Ease; /** Griffe davor und danach, je Teilwert; fehlen sie, liegen sie von selbst weich */ i?: Handle[]; o?: Handle[] }

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
/** Verlauf 0..1 der einfachen Übergänge */
export function easeAt(e: Ease, k: number): number { switch (e) { case 'in': return k * k * k; case 'out': return 1 - (1 - k) ** 3; case 'inout': return k < 0.5 ? 4 * k * k * k : 1 - (2 - 2 * k) ** 3 / 2; case 'step': return k >= 1 ? 1 : 0; default: return k; } }

/** Steigung am Schlüssel `n` für weiche Übergänge: an Umkehrpunkten null und nie so steil, dass die Kurve überschießt */
export function slopeAt(keys: readonly Key[], n: number, c: number): number {
  const a = keys[n - 1], b = keys[n]!, d = keys[n + 1]; if (!a || !d) return 0; const l = ((b.v[c] ?? 0) - (a.v[c] ?? 0)) / Math.max(1e-6, b.t - a.t), r = ((d.v[c] ?? 0) - (b.v[c] ?? 0)) / Math.max(1e-6, d.t - b.t); if (l * r <= 0) return 0;
  const m = (l + r) / 2; return Math.sign(m) * Math.min(Math.abs(m), 3 * Math.min(Math.abs(l), Math.abs(r)));
}
/** Griff, wie er wirkt: der gesetzte, sonst ein Drittel des Abschnitts in Richtung der Steigung. Er reicht nie über den Nachbarn hinaus, sonst liefe die Zeit rückwärts. */
export function handleAt(keys: readonly Key[], n: number, c: number, side: 'i' | 'o'): Handle {
  const k = keys[n]!, next = keys[n + (side === 'o' ? 1 : -1)]; if (!next) return [0, 0]; const span = next.t - k.t, own = k[side]?.[c]; if (!own) return [span / 3, (slopeAt(keys, n, c) * span) / 3];
  const dt = side === 'o' ? clamp(own[0], 0, span) : clamp(own[0], span, 0); return [dt, Math.abs(own[0]) > Math.abs(dt) && own[0] ? (own[1] * dt) / own[0] : own[1]];
}
const cube = (a: number, b: number, c: number, d: number, s: number) => { const q = 1 - s; return q * q * q * a + 3 * q * q * s * b + 3 * q * s * s * c + s * s * s * d; };
function bezier(x0: number, y0: number, h: Handle, x3: number, y3: number, g: Handle, x: number): number {
  const x1 = x0 + h[0], x2 = x3 + g[0]; let lo = 0, hi = 1, s = (x - x0) / Math.max(1e-9, x3 - x0); for (let n = 0; n < 40; n++) { const at = cube(x0, x1, x2, x3, s); if (Math.abs(at - x) < 1e-7) break; if (at < x) lo = s; else hi = s; s = (lo + hi) / 2; } return cube(y0, y0 + h[1], y3 + g[1], y3, s);
}
/** Index des letzten Schlüssels bei oder vor `t`; −1 = davor */
export function indexAt(keys: readonly { t: number }[], t: number): number { let lo = 0, hi = keys.length - 1, at = -1; while (lo <= hi) { const m = (lo + hi) >> 1; if (keys[m]!.t <= t) { at = m; lo = m + 1; } else hi = m - 1; } return at; }
/** Teilwert `c` zur Zeit `t`. Vor dem ersten und nach dem letzten Schlüssel bleibt der Wert stehen. */
export function valueAt(keys: readonly Key[], t: number, c = 0): number {
  if (!keys.length) return 0; const i = indexAt(keys, t); if (i < 0) return keys[0]!.v[c] ?? 0; const a = keys[i]!, b = keys[i + 1], y0 = a.v[c] ?? 0; if (!b || t === a.t) return y0; const y3 = b.v[c] ?? 0, e = a.e ?? 'cubic';
  if (e === 'bezier') return bezier(a.t, y0, handleAt(keys, i, c, 'o'), b.t, y3, handleAt(keys, i + 1, c, 'i'), t);
  const h = b.t - a.t, k = (t - a.t) / Math.max(1e-9, h); if (e !== 'cubic') return y0 + (y3 - y0) * easeAt(e, k);
  const k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * y0 + (k3 - 2 * k2 + k) * h * slopeAt(keys, i, c) + (3 * k2 - 2 * k3) * y3 + (k3 - k2) * h * slopeAt(keys, i + 1, c);
}
export function valuesAt(keys: readonly Key[], t: number, n = keys[0]?.v.length ?? 0, out: number[] = []): number[] { for (let c = 0; c < n; c++) out[c] = valueAt(keys, t, c); out.length = n; return out; }

/** Setzt einen Schlüssel; liegt dort schon einer (näher als `near`), bekommt er den neuen Wert und behält seinen Übergang. */
export function putKey(keys: readonly Key[], k: Key, near = 1e-3): Key[] { const i = keys.findIndex((x) => Math.abs(x.t - k.t) <= near); if (i >= 0) { const l = [...keys]; l[i] = { ...l[i]!, ...k, t: l[i]!.t, e: k.e ?? l[i]!.e }; return l; } return [...keys, k].sort((a, b) => a.t - b.t); }

/** Entfernt Schlüssel, ohne die ein Verlauf nirgends weiter als `tol` abweicht (je Teilwert). Für abgetastete Bewegungen: aus sechzig Bildern werden wenige Schlüssel. */
export function thin(keys: readonly Key[], tol: number): Key[] {
  if (keys.length <= 2) { const [a, b] = keys; return a && b && a.v.every((x, i) => Math.abs(x - b.v[i]!) <= tol * 0.25) ? [a] : [...keys]; } const keep = new Set([0, keys.length - 1]), list = () => [...keep].sort((a, b) => a - b);
  // Immer dort einen Schlüssel dazu, wo die Kurve am weitesten danebenliegt; weiche Übergänge hängen vom Nachbarn ab, darum wird jedes Mal ganz geprüft.
  for (let round = 0; round < keys.length; round++) {
    const l = list(), cur = l.map((i) => keys[i]!), add: number[] = []; for (let s = 0; s < l.length - 1; s++) { let worst = tol, at = -1; for (let i = l[s]! + 1; i < l[s + 1]!; i++) { const k = keys[i]!; for (let c = 0; c < k.v.length; c++) { const d = Math.abs(valueAt(cur, k.t, c) - k.v[c]!); if (d > worst) { worst = d; at = i; } } } if (at >= 0) add.push(at); } if (!add.length) break; for (const i of add) keep.add(i);
  }
  const out = list().map((i) => keys[i]!); return out.length === 2 && out[0]!.v.every((x, i) => Math.abs(x - out[1]!.v[i]!) <= tol * 0.25) ? [out[0]!] : out;
}

/** Prüft fremde Schlüssel. `n` = Zahl der Teilwerte */
export function checkKeys(raw: unknown, n: number, where: string): Key[] {
  if (!Array.isArray(raw)) throw new Error(`${where}: Schlüssel fehlen.`); const num = (x: unknown) => { if (typeof x !== 'number' || !Number.isFinite(x)) throw new Error(`${where}: Hier steht keine Zahl.`); return x; };
  const grip = (h: unknown): Handle[] | undefined => (Array.isArray(h) ? h.map((p) => { const q = p as unknown[]; return [num(q?.[0]), num(q?.[1])]; }) : undefined);
  return raw.map((r): Key => { const k = r as Partial<Key>; if (!k || !Array.isArray(k.v) || k.v.length !== n) throw new Error(`${where}: Ein Schlüssel braucht ${n} ${n === 1 ? 'Wert' : 'Werte'}.`); if (k.e !== undefined && !EASES.includes(k.e)) throw new Error(`${where}: Den Übergang „${k.e}“ gibt es nicht.`); const i = grip(k.i), o = grip(k.o); return { t: num(k.t), v: k.v.map(num), ...(k.e ? { e: k.e } : {}), ...(i ? { i } : {}), ...(o ? { o } : {}) }; }).sort((a, b) => a.t - b.t);
}
