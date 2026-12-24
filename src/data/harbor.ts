/** Hafen der Zuflucht: Swantje baut das Boot aus, Onno kocht vor der Abfahrt. Preise: ./stages */
import type { ResourceId } from '../contracts/ids';
import { SEA, SEA_READY } from './stages';

type Has = (flag: string) => boolean;
/** Der Hafen öffnet, sobald Runa besiegt ist: Dann ziehen Swantje und Onno in die Zuflucht. */
export const harborOpen = (has: Has): boolean => SEA_READY && has('boss_fleet_captain');

export interface BoatStep { name: string; desc: string }
/** drei Ausbauten, der Reihe nach; Flag `boat_1` bis `boat_3` */
export const BOAT_STEPS: BoatStep[] = [
  { name: 'Neue Ruder', desc: 'Euer Boot fährt 10 % schneller.' },
  { name: 'Doppelte Planken', desc: 'Felsen, Strudel und Meerestiere beschädigen euer Boot 30 % weniger.' },
  { name: 'Größerer Laderaum', desc: 'Treibgut bringt euch die doppelte Menge.' },
];
export const boatFlag = (n: number) => `boat_${n}`;
export const boatLevel = (has: Has): number => (SEA_READY ? [1, 2, 3].filter((n) => has(boatFlag(n))).length : 0);

export interface Meal { id: string; name: string; desc: string; icon: string }
/** Eine Mahlzeit gilt für die nächste Expedition, in jedes Gebiet. Es gilt immer nur die letzte. */
export const MEALS: Meal[] = [
  { id: 'soup', name: 'Fischsuppe', desc: '+8 % maximales Leben auf der nächsten Expedition.', icon: 'heart' },
  { id: 'herring', name: 'Salzhering', desc: '+6 % Schaden auf der nächsten Expedition.', icon: 'sword' },
  { id: 'bread', name: 'Seemannsbrot', desc: '2 zusätzliche Tränke auf der nächsten Expedition.', icon: 'potion' },
];
export const mealFlag = (id: string) => `meal_${id}`;
export const mealOf = (has: Has): Meal | undefined => (SEA_READY ? MEALS.find((m) => has(mealFlag(m.id))) : undefined);
export const mealPrice = (): Partial<Record<ResourceId, number>> => SEA.meal;
