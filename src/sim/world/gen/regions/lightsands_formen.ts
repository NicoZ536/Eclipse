/** Raumfiguren der Aufträge der Wüste: Einbrüche, Dünenzungen und halb verschüttete Mauern. Licht geht über einen Abgrund hinweg; Düne, Mauer und Fels werfen selbst Schatten. Windsteine und Kurbeln suchen sich ihren Platz danach. Angaben in Bildachsen (orte_kit: `riss`), Zeichen wie im Grundriss. */
import { SOLID } from '../canvas';
import type { Figur } from './orte_kit';

export const FORMEN: Record<string, Record<string, Figur>> = {
  sands_trail: {
    A: { riss: [[SOLID.void, 0, 6.6, 5, 2, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.cliff, 3, -6, 3.4, 1.4, 0.35, 0, 'rund']] },
    C: { riss: [[SOLID.forest, -5.4, 5, 3.4, 1.6, 0.35, 0, 'rund']] },
    D: { riss: [[SOLID.void, 5.4, 3, 3, 3, 0.35, 0, 'rund']] },
    E: { riss: [[SOLID.ruin, -6.4, 5.4, 3, 1.2, 0.35, 0.3]] },
  },
  sands_lampers: {
    A: { riss: [[SOLID.forest, 4.6, 4.8, 3.4, 1.4, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.void, 1, 6.4, 3.6, 1.7, 0.35, 0, 'rund']] },
    C: { riss: [[SOLID.ruin, -4.8, 4.8, 3, 1.2, 0.35, -0.5]] },
    D: { riss: [[SOLID.void, 5.8, 0.4, 2.2, 3.8, 0.35, 0, 'rund']] },
    E: { riss: [[SOLID.forest, 2, 6, 3.6, 1.4, 0.35, 0, 'rund']] },
    X: { riss: [[SOLID.void, -6.4, 5.4, 4, 2.6, 0.35, 0, 'rund']] },
  },
  sands_mirrors: {
    A: { riss: [[SOLID.void, -6.4, 3.6, 3, 3.2, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.forest, -4.4, 3.4, 3, 1.5, 0.35, 0, 'rund']] },
    C: { riss: [[SOLID.cliff, 0.5, 6.6, 4, 1.4, 0.35, 0, 'rund']] },
    D: { riss: [[SOLID.void, 1, 6, 4.6, 2, 0.35, 0, 'rund']] },
  },
  sands_marshal: {
    A: { riss: [[SOLID.void, 0.4, 6.6, 4.8, 2, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.ruin, -4.6, 3.6, 2.8, 1.2, 0.35, 0.4]] },
    C: { riss: [[SOLID.void, -6.4, 2, 2.8, 4, 0.35, 0, 'rund']] },
    D: { riss: [[SOLID.cliff, -5.6, 0, 2, 3, 0.35, 0, 'rund']] },
    E: { riss: [[SOLID.void, 8.6, 7, 5, 3, 0.35, 0, 'rund'], [SOLID.void, -6, 8.4, 4, 2.4, 0.35, 0, 'rund']] },
  },
  sands_lamps: {
    A: { riss: [[SOLID.ruin, -1, 6.4, 3.6, 1.2, 0.35, 0.15]] },
    B: { riss: [[SOLID.void, -4.6, 4, 3.2, 2.2, 0.35, 0, 'rund']] },
    C: { riss: [[SOLID.forest, -3.6, 5.4, 3.4, 1.4, 0.35, 0, 'rund']] },
    E: { riss: [[SOLID.forest, -5.6, 4, 3.4, 1.8, 0.35, 0, 'rund']] },
    X: { riss: [[SOLID.void, 7.6, 4.6, 4, 3.2, 0.35, 0, 'rund']] },
  },
  sands_nesrin: {
    A: { riss: [[SOLID.void, 0, 6.6, 5, 2, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.cliff, 5.8, 3.6, 2.4, 3, 0.35, 0, 'rund']] },
    D: { riss: [[SOLID.void, 6, -1, 2.6, 4, 0.35, 0, 'rund']] },
  },
  sands_village: {
    A: { riss: [[SOLID.ruin, 5.8, 2.6, 1.3, 3, 0.35, 0]] },
    B: { riss: [[SOLID.forest, -4.6, 3.6, 3, 1.6, 0.35, 0, 'rund']] },
    C: { riss: [[SOLID.void, 0, 6.4, 4.6, 2, 0.35, 0, 'rund']] },
    E: { riss: [[SOLID.void, 7, 5.2, 4, 2.8, 0.35, 0, 'rund']] },
  },
  sands_polish: {
    A: { riss: [[SOLID.void, -6.2, 1.6, 2.8, 4, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.ruin, 2.5, 5.6, 3, 1.2, 0.35, 0]] },
    E: { riss: [[SOLID.forest, -5.6, 3, 3, 1.8, 0.35, 0, 'rund']] },
    X: { riss: [[SOLID.void, 5.6, 5.6, 4.4, 2.6, 0.35, 0, 'rund']] },
  },
  sands_well: {
    A: { riss: [[SOLID.forest, 0, 5.9, 3.4, 1.3, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.void, -4.6, 4.4, 3.2, 2, 0.35, 0, 'rund']] },
    C: { riss: [[SOLID.forest, -5.6, 3.6, 2.8, 2.1, 0.35, 0, 'rund']] },
    E: { riss: [[SOLID.void, 8, 7, 5, 2.8, 0.35, 0, 'rund']] },
  },
  sands_chains: {
    C: { riss: [[SOLID.void, -1, 6.4, 4.6, 2, 0.35, 0, 'rund']] },
    D: { riss: [[SOLID.ruin, -2, 5.8, 3, 1.2, 0.35, -0.2]] },
    E: { riss: [[SOLID.void, 6.4, 2.4, 2.8, 3.8, 0.35, 0, 'rund']] },
    X: { riss: [[SOLID.forest, -5.4, 4, 3.4, 1.8, 0.35, 0, 'rund']] },
  },
  sands_moth: {
    A: { riss: [[SOLID.void, 6, 2.6, 2.8, 3.6, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.forest, 4.4, 3.8, 3, 1.6, 0.35, 0, 'rund']] },
    C: { riss: [[SOLID.void, 0, 6.6, 5.4, 2.1, 0.35, 0, 'rund']] },
    D: { riss: [[SOLID.ruin, -5, 3.6, 1.2, 2.8, 0.35, 0]] },
    E: { riss: [[SOLID.void, 8.4, 5.6, 4, 3.2, 0.35, 0, 'rund'], [SOLID.void, -9, 6.6, 3.6, 2.6, 0.35, 0, 'rund']] },
  },
  sands_traders: {
    A: { riss: [[SOLID.forest, -1, 6.2, 4, 1.6, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.void, 0, 6.2, 3.4, 1.9, 0.35, 0, 'rund']] },
    C: { riss: [[SOLID.void, 6.2, 3.4, 3, 3, 0.35, 0, 'rund']] },
    E: { riss: [[SOLID.ruin, 1, 6.4, 4, 1.2, 0.35, 0]] },
    X: { riss: [[SOLID.forest, -5, 4.6, 3.6, 1.6, 0.35, 0, 'rund']] },
  },
  sands_dark: {
    A: { riss: [[SOLID.void, -5.8, 1, 2.6, 4, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.void, 2, 5.8, 2.8, 1.7, 0.35, 0, 'rund']] },
    C: { riss: [[SOLID.void, -3.4, 5.8, 3.6, 2, 0.35, 0, 'rund']] },
    D: { riss: [[SOLID.void, 5.4, 1, 2.4, 3.6, 0.35, 0, 'rund']] },
    E: { riss: [[SOLID.void, 2, 7.2, 5, 2.2, 0.35, 0, 'rund']] },
  },
  sands_colors: {
    A: { riss: [[SOLID.forest, -5.2, 4.4, 3.4, 1.6, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.forest, -5, 0, 2, 2.6, 0.35, 0, 'rund']] },
    C: { riss: [[SOLID.ruin, -6.4, 0, 1.2, 3, 0.35, 0]] },
    E: { riss: [[SOLID.forest, -4.4, 6, 3.4, 1.5, 0.35, 0, 'rund'], [SOLID.forest, 5.4, 5, 3.2, 1.5, 0.35, 0, 'rund']] },
  },
};
