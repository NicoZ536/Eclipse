/**
 * Farbsätze der Helden: Spielen mehrere dieselbe Klasse, trägt jeder einen anderen (`Actor.tint` 0–3). Satz 0 ist das gewohnte Aussehen und steht hier nicht.
 * Je Klasse liegen die vier Sätze in Helligkeit und Buntton auseinander (dunkel, mittel, warm, hell), damit sie auch im Dämmerlicht und bei Farbfehlsichtigkeit zu trennen sind.
 * Kein Rot (gegnerische Angriffe), kein Koronagold am Ring (eigener Held). Ausrüstung bestimmt weiter Form, Metall und Leuchten.
 */
import { classKin } from '../contracts/ids';
import type { ClassId } from '../contracts/ids';

export type TintIndex = 0 | 1 | 2 | 3;
/** Umfärbung einer Farbfamilie: Zielton und Helligkeit gegen das Vorbild (1 = gleich hell) */
export interface Dye { c: string; k: number }
export interface HeroTint {
  /** Name fürs Ansagen und für Listen */ name: string; /** Umhang, Kapuze, Kappen */ cloak: string; /** Robe oder Leder der Klasse */ garb?: Dye; /** helles Futter, sonst wie `garb` */ lining?: Dye; /** goldener Zierrat */ trim?: Dye;
  /** Ring, Zeichen und Karte in der Anzeige und am Boden */ badge: string;
}
export const HERO_TINTS: Record<ClassId, readonly [HeroTint, HeroTint, HeroTint]> = {
  guardian: [
    { name: 'Bernstein', cloak: '#d99a3c', trim: { c: '#9aa4b4', k: 0.8 }, badge: '#f59a48' },
    { name: 'Tannengrün', cloak: '#2a4a26', trim: { c: '#c9b490', k: 0.95 }, badge: '#5cb884' },
    { name: 'Schneeweiß', cloak: '#e9e5d8', trim: { c: '#6f7890', k: 0.6 }, badge: '#f3efe4' },
  ],
  shade: [
    { name: 'Bernstein', cloak: '#d99a3c', garb: { c: '#8a6a48', k: 0.9 }, trim: { c: '#c9c2b4', k: 0.9 }, badge: '#f59a48' },
    { name: 'Tannengrün', cloak: '#2a4a26', garb: { c: '#64745c', k: 0.55 }, trim: { c: '#c9b490', k: 0.95 }, badge: '#5cb884' },
    { name: 'Schneeweiß', cloak: '#e9e5d8', garb: { c: '#b4bcc6', k: 1.3 }, trim: { c: '#6f7890', k: 0.7 }, badge: '#f3efe4' },
  ],
  arcanist: [
    { name: 'Bernstein', cloak: '#d99a3c', garb: { c: '#9a6638', k: 1 }, lining: { c: '#dcb888', k: 0.95 }, trim: { c: '#d8d4c8', k: 1 }, badge: '#f59a48' },
    { name: 'Tannengrün', cloak: '#2a4a26', garb: { c: '#4a6a4c', k: 0.62 }, lining: { c: '#8fa07e', k: 0.6 }, trim: { c: '#c9b490', k: 0.95 }, badge: '#5cb884' },
    { name: 'Schneeweiß', cloak: '#e9e5d8', garb: { c: '#d6dae2', k: 2.7 }, lining: { c: '#e8e4da', k: 1.3 }, trim: { c: '#6f7890', k: 0.7 }, badge: '#f3efe4' },
  ],
  soulcaller: [
    { name: 'Bernstein', cloak: '#d99a3c', garb: { c: '#8a6038', k: 1 }, badge: '#f59a48' },
    { name: 'Brombeere', cloak: '#5a1f4a', garb: { c: '#5a3c5c', k: 0.7 }, badge: '#b68cff' },
    { name: 'Nachtblau', cloak: '#3d60bc', garb: { c: '#44588c', k: 0.85 }, badge: '#cfe0ff' },
  ],
};
/** Farbsatz eines Akteurs; null bei Satz 0, fremden Werten und allen, die keine Klasse spielen */
export function tintOf(defId: string, tint: number | undefined): HeroTint | null { return tint ? (HERO_TINTS as Partial<Record<string, readonly HeroTint[]>>)[classKin(defId)]?.[tint - 1] ?? null : null; }
