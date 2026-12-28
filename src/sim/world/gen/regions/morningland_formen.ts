/** Raumfiguren der Aufträge im Land im Morgen: Teiche, Heckenstücke und Mauerreste. Tücher und Läden suchen sich ihren Platz danach, sie bleiben erreichbar. Angaben in Bildachsen (orte_kit: `riss`), Zeichen wie im Grundriss. */
import { SOLID } from '../canvas';
import type { Figur } from './orte_kit';

export const FORMEN: Record<string, Record<string, Figur>> = {
  morning_albrecht: {
    A: { riss: [[SOLID.water, -2, 6, 3.8, 2, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.water, 5.6, 4.4, 3, 1.9, 0.35, 0, 'rund']] },
  },
  morning_apples: {
    A: { riss: [[SOLID.water, 6.4, 1, 2.6, 3.2, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.forest, -4.6, 3.4, 3, 1, 0.35, 0]] },
    C: { riss: [[SOLID.water, 5.6, 3.6, 3.2, 2.2, 0.35, 0, 'rund']] },
    E: { riss: [[SOLID.water, 0, 0.6, 3.4, 2, 0.35, 0, 'rund']] },
    X: { riss: [[SOLID.forest, -5.4, 5.6, 3.6, 1, 0.35, 0]] },
  },
  morning_beacon: {
    A: { riss: [[SOLID.water, -5.6, 3.4, 3, 2.2, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.cliff, -2, 5.6, 3.6, 1.4, 0.35, 0, 'rund']] },
    C: { riss: [[SOLID.water, 1, 6.4, 5, 1.9, 0.35, 0, 'rund']] },
    D: { riss: [[SOLID.cliff, 5.6, 1, 1.6, 3.4, 0.35, 0, 'rund']] },
    E: { riss: [[SOLID.cliff, -8.6, 5.6, 3.6, 2.4, 0.35, 0, 'rund']] },
  },
  morning_bell: {
    A: { riss: [[SOLID.water, -5.6, 3.6, 3, 2.4, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.forest, 4.8, 3.4, 2.8, 1, 0.35, 0.5]] },
    C: { riss: [[SOLID.water, 0, 6.2, 4, 1.8, 0.35, 0, 'rund']] },
    D: { riss: [[SOLID.forest, -5.6, -0.5, 1, 3, 0.35, 0]] },
    E: { riss: [[SOLID.water, -7.4, 5.4, 3.6, 2.4, 0.35, 0, 'rund']] },
  },
  morning_bells: {
    A: { riss: [[SOLID.ruin, -4.4, 4.6, 3, 1, 0.35, -0.785]] },
    B: { riss: [[SOLID.water, 5, 2.6, 2.2, 2.2, 0.35, 0, 'rund']] },
    C: { riss: [[SOLID.water, 0, 6, 4, 1.8, 0.35, 0, 'rund']] },
    E: { riss: [[SOLID.ruin, 0, 5.8, 3.4, 1, 0.35, 0]] },
    X: { riss: [[SOLID.forest, -6, 4.6, 3, 1, 0.35, 0]] },
  },
  morning_dark: {
    A: { riss: [[SOLID.void, 0, 6.4, 4.4, 1.9, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.void, -5.6, -0.5, 2, 3, 0.35, 0, 'rund']] },
    C: { riss: [[SOLID.void, -5.4, 4.6, 3.6, 2.2, 0.35, 0, 'rund']] },
    E: { riss: [[SOLID.void, 3, 7, 4.6, 2.2, 0.35, 0, 'rund']] },
  },
  morning_lantern: {
    A: { riss: [[SOLID.forest, -5.4, 4.8, 3.4, 1, 0.35, 0.2]] },
    B: { riss: [[SOLID.water, -4.6, 3.8, 3, 2, 0.35, 0, 'rund']] },
    C: { riss: [[SOLID.water, -6, 1.6, 2.6, 3.6, 0.35, 0, 'rund']] },
    D: { riss: [[SOLID.forest, 3, 5.2, 2.8, 1, 0.35, 0]] },
    E: { riss: [[SOLID.water, -4.4, 5.6, 3.6, 2, 0.35, 0, 'rund']] },
    X: { riss: [[SOLID.water, 7, 5, 4, 2.6, 0.35, 0, 'rund']] },
  },
  morning_looms: {
    A: { riss: [[SOLID.ruin, -5.6, 1, 1, 3.2, 0.35, 0]] },
    B: { riss: [[SOLID.water, 3, 5.2, 3, 1.8, 0.35, 0, 'rund']] },
    C: { riss: [[SOLID.water, 0, 6.4, 4, 1.7, 0.35, 0, 'rund']] },
    D: { riss: [[SOLID.forest, 5.2, 1, 1, 3, 0.35, 0]] },
    E: { riss: [[SOLID.ruin, 7, 5.6, 3.4, 1, 0.35, 0.785]] },
    X: { riss: [[SOLID.water, -5, 4.6, 3.6, 2, 0.35, 0, 'rund']] },
  },
  morning_names: {
    A: { riss: [[SOLID.water, 0, 6, 4, 2, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.forest, 1, 5.4, 3.4, 1, 0.35, 0]] },
    C: { riss: [[SOLID.water, -5.6, 4, 3.2, 2.2, 0.35, 0, 'rund']] },
    D: { riss: [[SOLID.forest, -5.2, 1, 1, 3, 0.35, 0]] },
    E: { riss: [[SOLID.water, 6.8, 5.4, 4, 2.4, 0.35, 0, 'rund']] },
  },
  morning_nap: {
    A: { riss: [[SOLID.water, 0, 6.2, 4.4, 2, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.forest, 2, 6, 2.4, 1, 0.35, 0]] },
    C: { riss: [[SOLID.water, -3, 6, 4, 2, 0.35, 0, 'rund']] },
    E: { riss: [[SOLID.water, 5.4, 4.6, 3.6, 2.2, 0.35, 0, 'rund']] },
    X: { riss: [[SOLID.forest, -6, 3, 1, 3.4, 0.35, 0]] },
  },
  morning_scarecrow: {
    A: { riss: [[SOLID.water, 0, 6.4, 5, 1.4, 0.35, 0.1, 'rund']] },
    B: { riss: [[SOLID.forest, -5.2, 0, 1, 3, 0.35, 0]] },
    C: { riss: [[SOLID.water, -4.8, 5.2, 3.6, 1.9, 0.35, 0, 'rund']] },
    D: { riss: [[SOLID.forest, 5, 3, 1, 3, 0.35, 0]] },
    E: { riss: [[SOLID.water, -7, 6, 4, 2.2, 0.35, 0, 'rund']] },
  },
  morning_sleepless: {
    A: { riss: [[SOLID.forest, -5.6, 2, 1, 3.4, 0.35, 0]] },
    B: { riss: [[SOLID.water, -4.4, 4, 3, 1.9, 0.35, 0, 'rund']] },
    C: { riss: [[SOLID.water, 0, 0, 3.2, 1.9, 0.35, 0, 'rund']] },
    E: { riss: [[SOLID.water, 5.6, 3.6, 3.2, 2.4, 0.35, 0, 'rund']] },
    X: { riss: [[SOLID.forest, -2, 6.6, 4.4, 1, 0.35, 0]] },
  },
  morning_trail: {
    A: { riss: [[SOLID.water, -5.2, 4.4, 3.4, 2, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.forest, 1, 5.4, 3.4, 1, 0.35, 0]] },
    C: { riss: [[SOLID.forest, -6, -1, 1, 3, 0.35, 0]] },
    D: { riss: [[SOLID.water, 4.8, 3, 2.6, 2.4, 0.35, 0, 'rund']] },
    E: { riss: [[SOLID.water, -7.4, 5, 3.6, 2.4, 0.35, 0, 'rund']] },
  },
  morning_witness: {
    A: { riss: [[SOLID.water, 0, 0.4, 3, 1.8, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.forest, -3, 5, 3, 1, 0.35, 0]] },
    C: { riss: [[SOLID.ruin, 0, 6, 3.4, 1, 0.35, 0]] },
    D: { riss: [[SOLID.water, -4.4, 3.6, 2.8, 1.9, 0.35, 0, 'rund']] },
    E: { riss: [[SOLID.ruin, 4.4, 5, 2.8, 1, 0.35, 0.785]] },
    X: { riss: [[SOLID.water, 5, 5, 3.4, 1.8, 0.35, 0, 'rund']] },
  },
};
