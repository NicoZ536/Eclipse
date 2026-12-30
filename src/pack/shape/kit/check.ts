/** Kleine Prüfungen für fremde Daten: weisen Unbrauchbares mit verständlichem Text ab. */
export type Limits = Record<string, readonly [min: number, max: number]>;
const BAD = new Set(['__proto__', 'constructor', 'prototype']);
export function plain(raw: unknown, at: string): Record<string, unknown> { if (raw === undefined || raw === null) return {}; if (typeof raw !== 'object' || Array.isArray(raw)) throw new Error(`${at}: Hier wird ein Objekt erwartet.`); return raw as Record<string, unknown>; }
/** Nimmt nur die genannten Zahlen und hält sie in ihren Grenzen. */
export function numbers<L extends Limits>(raw: unknown, limits: L, at: string): { [K in keyof L]?: number } {
  const o = plain(raw, at), out: Record<string, number> = {}; for (const [k, [lo, hi]] of Object.entries(limits)) { const v = o[k]; if (v === undefined || v === null) continue; if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`${at}: „${k}“ muss eine Zahl sein.`); out[k] = Math.min(hi, Math.max(lo, v)); } return out as { [K in keyof L]?: number };
}
/** Einträge ohne Inhalt fallen weg: Der Abschnitt nennt nur Abweichungen. */
export function record<T extends object>(raw: unknown, at: string, one: (v: unknown, key: string) => T): Record<string, T> { const out: Record<string, T> = {}; for (const [k, v] of Object.entries(plain(raw, at))) { if (BAD.has(k)) throw new Error(`${at}: unzulässiger Name.`); const t = one(v, k); if (Object.keys(t).length) out[k] = t; } return out; }
export const text = (v: unknown, max: number): string | undefined => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined);
/** Zahl der gesetzten Angaben */ export const count = (o: object): number => Object.keys(o).length;
