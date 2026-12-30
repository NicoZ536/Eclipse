import type { Actor } from '../../../contracts/sim';
import { MADE, type Value } from '../../shape/scene';

/** Eigene Werte eines Spawnpunkts. Leer heißt: wie die Art, samt Level, Schwierigkeit und Gruppengröße. */
export const WORTH = { hp: 'maxHp', power: 'power', speed: 'moveSpeed', armor: 'armor' } as const;
export type WorthKey = keyof typeof WORTH;
export type Worth = Partial<Record<WorthKey, number>>;
interface Worn { set: Worth; /** was ohne sie gälte */ was: Worth }
const KEYS = Object.keys(WORTH) as WorthKey[], RANGE = new Map(MADE.spawn.params.map((p) => [p.key, p]));

/** Liest die Werte aus den Angaben. Nur Zahlen zählen, und nur in ihren Grenzen, auch aus fremden Dateien. */
export function worthOf(p: Readonly<Record<string, Value>>): Worth { const out: Worth = {}; for (const k of KEYS) { const v = p[k], r = RANGE.get(k)!; if (typeof v === 'number' && Number.isFinite(v)) out[k] = Math.min(r.max!, Math.max(r.min!, v)); } return out; }
export const sameWorth = (a: Worth, b: Worth) => KEYS.every((k) => a[k] === b[k]);

function put(a: Actor, v: Worth) { for (const k of KEYS) { const n = v[k]; if (n === undefined) continue; /* Der Lebensanteil bleibt */ const share = k === 'hp' && a.stats.maxHp > 0 ? a.hp / a.stats.maxHp : 0; a.stats[WORTH[k]] = n; if (k === 'hp' && a.hp > 0) a.hp = n * share; } }
/** Gibt einem Gegner diese Werte; ohne Angaben bekommt er seine eigenen zurück. */
export function dress(a: Actor, v: Worth): void {
  const worn = a.mem.packWorn as Worn | undefined; if (worn) { put(a, worn.was); delete a.mem.packWorn; } const set = KEYS.filter((k) => v[k] !== undefined); if (!set.length) return;
  a.mem.packWorn = { set: { ...v }, was: Object.fromEntries(set.map((k) => [k, a.stats[WORTH[k]]])) } satisfies Worn; put(a, v);
}
/** Ändern sich die Werte der ganzen Art, gilt das für die üblichen Werte darunter: ablegen, rechnen lassen, wieder anlegen. */
export function under(a: Actor, work: () => void): void { const worn = a.mem.packWorn as Worn | undefined; if (!worn) { work(); return; } dress(a, {}); work(); dress(a, worn.set); }
