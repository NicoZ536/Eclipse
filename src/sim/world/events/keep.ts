/**
 * Was ein Ereignis behält, wenn seine Mission auf den Server umzieht (world/handover). Jedes Ereignis nennt seine Merker neben seiner Definition;
 * was hier nicht steht, beginnt drüben neu. Dieselben Prüfungen gelten beim Abgeben und beim Übernehmen, denn der Browser ist nicht vertrauenswürdig.
 */
import type { Actor, Interactable } from '../../../contracts/sim';
import type { World } from '../../World';

/** Liefert den bereinigten Wert, undefined = verwerfen */
export type Check = (v: unknown) => unknown;
export type Shape = Record<string, Check>;
export interface Keep {
  /** Verbraucht zählt es als gefundenes Geheimnis */ secret?: true; /** gemeinsame Merker */ all?: Shape; /** Merker des Spielers */ own?: Shape; /** Felder aus `data`, die sich im Lauf ändern */ data?: Shape;
  /** Setzt ein begonnenes Ereignis (state 1) fort und richtet Aufschrift und Haltezeit; false = beginnt neu. Fehlt es, beginnt es immer neu. */
  live?(w: World, i: Interactable, all: Record<string, any>, owner: Actor): boolean;
}
export const num = (lo: number, hi: number): Check => (v) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : undefined);
export const int = (lo: number, hi: number): Check => (v) => (Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi ? v : undefined);
export const flag: Check = (v) => (v === true ? true : undefined);
export const oneOf = (l: readonly string[]): Check => (v) => (l.includes(v as string) ? v : undefined);
/** verschiedene bekannte Kennungen */
export const some = (l: readonly string[], max = l.length): Check => (v) => (Array.isArray(v) && v.length <= max && new Set(v).size === v.length && v.every((x) => l.includes(x)) ? [...v] : undefined);
/** Reihenfolge der Zahlen 0 bis n−1 */
export const order = (n: number): Check => (v) => (Array.isArray(v) && v.length === n && new Set(v).size === n && v.every((x) => Number.isInteger(x) && x >= 0 && x < n) ? [...v] : undefined);
export function sift(raw: unknown, shape: Shape | undefined): Record<string, unknown> | undefined {
  if (!shape || !raw || typeof raw !== 'object') return undefined; const out: Record<string, unknown> = {}; let n = 0;
  for (const k in shape) { if (!Object.hasOwn(raw, k)) continue; const v = shape[k]!((raw as Record<string, unknown>)[k]); if (v !== undefined) { out[k] = v; n++; } } return n ? out : undefined;
}
/** Ganze Zahl von 0 bis `max`, alles andere ist 0 */
export const whole = (v: unknown, max: number): number => (typeof v === 'number' && Number.isInteger(v) && v > 0 ? Math.min(max, v) : 0);
/** Zahl von 0 bis `max`, alles andere ist 0 */
export const upTo = (v: unknown, max: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, v)) : 0);
