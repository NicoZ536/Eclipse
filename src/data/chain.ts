/** Die Kette hinauf: Lasten, Kette des Tages und wer an welchem Amboss steht. Regeln: docs/KETTE.md, Ablauf: sim/world/climb. */
import type { SmithId } from '../contracts/ids';
import type { BurdenId } from '../contracts/sim';
import { Rng, hash2, hashString } from '../core/rng';
import { CHAIN, CHAIN_READY } from './stages';

export { CHAIN, CHAIN_READY };
export interface BurdenDef { id: BurdenId; name: string; /** was sich ändert, ein Satz */ text: string }
export const BURDENS: BurdenDef[] = [
  { id: 'taut', name: 'Straffe Kette', text: 'Die Kette zieht alle 10 Sekunden an.' },
  { id: 'crowd', name: 'Volle Schicht', text: 'Es kommen 25 % mehr Gegner.' },
  { id: 'chiefs', name: 'Vorarbeiter', text: 'In jedem Kampf ist ein Elitegegner mehr dabei.' },
  { id: 'thirst', name: 'Leere Flaschen', text: 'Am Rastplatz bekommt ihr keine neuen Tränke.' },
  { id: 'heavy', name: 'Schweres Eisen', text: 'Gegner haben 20 % mehr Leben.' },
  { id: 'sharp', name: 'Scharfe Kanten', text: 'Gegner verursachen 15 % mehr Schaden.' },
];
export const burdenOf = (id: BurdenId): BurdenDef => BURDENS.find((b) => b.id === id)!;
/** Eine Runde: Rastplatz, vier Glieder, Amboss, Rastplatz, vier Glieder, Amboss. Die Nummer ist zugleich die Raum-ID. */
export const RING = 12, HALF = RING / 2;
export type LinkKind = 'rest' | 'link' | 'forge';
export const kindAt = (room: number): LinkKind => (room % HALF === 0 ? 'rest' : room % HALF === HALF - 1 ? 'forge' : 'link');
/** Glieder zwischen zwei Rastplätzen */ export const LEG = HALF - 1;
/** Ab dieser Höhe arbeiten beide Schmiede an jedem Amboss */ export const TOGETHER = 20;
/** Wer am Amboss über dem n-ten Rastplatz steht (ab 0) */
export const smithAt = (leg: number): SmithId => (leg % 2 ? 'chain_father' : 'chain_daughter');

// ------------------------------------------------------------ Kette des Tages
/** Auftragskennung, mit der das Portal die Kette des Tages meint */ export const DAILY = 'day';
/** Verlangt dieser Aufbruch die Kette des Tages? Tag, Startwert und Lasten bestimmt dann der Server, nie der Browser. */
export const asksDay = (region: string, quest: unknown): boolean => CHAIN_READY && region === 'skychain' && quest === DAILY;
export const isDay = (s: unknown): s is string => typeof s === 'string' && /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(s);
/** Schneller als so viele Sekunden je Glied schafft es niemand; darunter stimmt etwas nicht */ export const FASTEST = 8;
/** Kalendertag in Weltzeit, damit er überall zugleich wechselt */
export const dayOf = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
export const daySeed = (day: string): number => hash2(hashString(`kette:${day}`), 0x51e7) % 2147483646 + 1;
/** Feste Lasten des Tages, in der Reihenfolge, in der sie dazukommen: die erste am dritten Rastplatz, die zweite am siebten */
export const dayBurdens = (day: string): BurdenId[] => new Rng(daySeed(day)).shuffle(BURDENS.map((b) => b.id)).slice(0, 2);
/** Rastplatz (gezählt ab 1), an dem die feste Last dazukommt */ export const DAY_BURDEN_AT = [3, 7];
/** Zeit bis zum nächsten Wechsel in ms */
export const dayLeft = (ms: number): number => 86_400_000 - (ms % 86_400_000);
