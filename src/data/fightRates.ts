/** Gemessene Kampfwerte für Vergleichszahlen (Bot mit Startfähigkeiten, tests/combat.balance.test.ts prüft sie nach). Keine Wirkung auf den Kampf selbst. */
import type { ClassId, WeaponType } from '../contracts/ids';

/** Schaden je Zeit einer Waffenart gegenüber dem Mittel ihrer Klasse, bei gleichen Werten: 60 % ein Ziel, 40 % vier Ziele */
export const WEAPON_RATE: Record<WeaponType, number> = {
  sword_shield: 0.89, hammer: 1.06, greatsword: 1.05, daggers: 1.02, shortsword: 0.96, shadowblades: 1.02, staff: 0.95, runefocus: 1, crystal: 1.05, soulstaff: 0.91, totem: 1.06, cursedbook: 1.03,
};
/** Wie viel vom Angriffstempo und von verkürzten Abklingzeiten als Schaden ankommt: Tempo gilt nur für leichte Angriffe, und Fähigkeiten verdrängen Schläge. */
export const PACE: Record<ClassId, { speed: number; cdr: number }> = {
  guardian: { speed: 0.8, cdr: 0.05 }, shade: { speed: 0.7, cdr: 0.15 }, arcanist: { speed: 0.85, cdr: 0.6 }, soulcaller: { speed: 0.75, cdr: 0.25 },
};
