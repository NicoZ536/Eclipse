/** Raumfiguren der Aschelande-Aufträge, deren Räume noch der Bausatz einrichtet: Gräben, Gruben, Lavakanten und Teiche in Bildachsen (orte_kit: `riss`). Zeichen wie im Grundriss. */
import { SOLID } from '../canvas';
import type { Figur } from './orte_kit';

export const FORMEN: Record<string, Record<string, Figur>> = {
  ash_hammer: {
    A: { riss: [[SOLID.water, -4.5, 4.5, 3, 1.5, 0.35, 0.785, 'rund']] },
    B: { riss: [[SOLID.ruin, 0, 5.4, 3.6, 1.6, 0.35, 0]] },
    C: { riss: [[SOLID.lava, 3, 6.4, 3, 1.4, 0.35, 0, 'rund']] },
    D: { riss: [[SOLID.void, -5.4, 3, 2.2, 3, 0.35, 0, 'rund']] },
    E: { riss: [[SOLID.lava, 6.4, 5.4, 3.6, 1.5, 0.35, 0.785, 'rund']] },
  },
  ash_bandages: {
    A: { riss: [[SOLID.void, 6, 5, 3.4, 2.2, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.ruin, -4.6, 5, 3.4, 1.5, 0.35, -0.3]] },
    C: { riss: [[SOLID.water, -1.5, 6.4, 4, 1.9, 0.35, 0, 'rund']] },
    D: { riss: [[SOLID.void, -1, 6.6, 5, 2, 0.35, 0, 'rund']] },
    E: { riss: [[SOLID.void, 7.4, 5.8, 4, 2.6, 0.35, 0, 'rund']] },
  },
  ash_jester: {
    A: { riss: [[SOLID.void, 5.4, 3.6, 3.4, 2.2, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.void, -5.6, -0.5, 2.6, 3.6, 0.35, 0, 'rund']] },
    C: { riss: [[SOLID.ruin, 2.6, 6.6, 4.6, 1.5, 0.35, 0.15]] },
    D: { riss: [[SOLID.void, 6, 3.4, 3, 2.6, 0.35, 0, 'rund']] },
    E: { riss: [[SOLID.void, -9.5, 5.6, 4, 3, 0.35, 0, 'rund'], [SOLID.void, 9.5, 5.6, 4, 3, 0.35, 0, 'rund']] },
  },
  ash_cellar: {
    A: { riss: [[SOLID.water, -4.6, 5, 3.6, 1.8, 0.35, 0, 'rund']] },
    C: { riss: [[SOLID.ruin, -5.4, 4.6, 3, 1.3, 0.35, 0.4]] },
    D: { riss: [[SOLID.void, 6.4, 4.8, 3.2, 2.2, 0.35, 0, 'rund']] },
    X: { riss: [[SOLID.ruin, -4.4, 3.4, 2.8, 1.1, 0.35, 0], [SOLID.ruin, 4.4, 3.4, 2.8, 1.1, 0.35, 0]] },
  },
  ash_treasure: {
    A: { riss: [[SOLID.water, -3.5, -4.6, 3.4, 1.5, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.water, 0, -0.5, 3.6, 2.2, 0.35, 0, 'rund']] },
    C: { riss: [[SOLID.water, -4, 4.6, 3, 1.6, 0.35, 0, 'rund']] },
  },
  ash_telescope: {
    A: { riss: [[SOLID.void, -5.6, 5.8, 4.4, 2.6, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.void, 5.4, 4.6, 4.4, 3.2, 0.35, 0, 'rund']] },
    C: { riss: [[SOLID.void, -6.6, 2.6, 3, 3.8, 0.35, 0, 'rund']] },
    E: { riss: [[SOLID.void, -8, 7, 5, 3.2, 0.35, 0, 'rund'], [SOLID.void, 9, 6.6, 4.4, 3.4, 0.35, 0, 'rund']] },
  },
  ash_salt: {
    A: { riss: [[SOLID.water, -4.8, 4.8, 4, 2.2, 0.35, 0, 'rund']] },
    D: { riss: [[SOLID.water, 3, 5.4, 4.4, 1.8, 0.35, 0, 'rund']] },
  },
  ash_bricks: {
    A: { riss: [[SOLID.void, 6, 4.6, 3.4, 2.2, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.water, -7, 1, 2.2, 3.4, 0.35, 0, 'rund']] },
    C: { riss: [[SOLID.lava, -1.5, 6.2, 4.6, 1.5, 0.35, 0, 'rund']] },
    D: { riss: [[SOLID.lava, 0, 6.4, 3.6, 1.5, 0.35, 0, 'rund']] },
    X: { riss: [[SOLID.void, -2, 7.4, 5, 2.2, 0.35, 0, 'rund']] },
  },
  ash_caravan: {
    A: { riss: [[SOLID.water, -5.4, 3.4, 2.8, 1.8, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.void, 0, 6.6, 3, 1.8, 0.35, 0, 'rund']] },
    C: { riss: [[SOLID.ruin, 0, 6.2, 3.4, 1.3, 0.35, 0]] },
    E: { riss: [[SOLID.void, -6, 5, 3.4, 2.4, 0.35, 0, 'rund']] },
    X: { riss: [[SOLID.water, -5.4, 4.4, 3.6, 2, 0.35, 0, 'rund']] },
  },
  cit_beast: {
    A: { riss: [[SOLID.void, 6.4, -5, 2.6, 2, 0.35, 0, 'rund']] },
    D: { riss: [[SOLID.cliff, -9, 4.6, 2.4, 1.8, 0.35, 0, 'rund'], [SOLID.void, 10.6, 8, 5, 3.2, 0.35, 0, 'rund']] },
  },
  cit_coal: {
    A: { riss: [[SOLID.void, -6, 3.4, 3, 3.4, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.lava, -4.4, 6, 4, 1.6, 0.35, 0, 'rund']] },
    C: { core: 2.6, riss: [[SOLID.cliff, 0, 1, 2.8, 1.8, 0.35, 0, 'rund']] },
    D: { riss: [[SOLID.void, 6, 3.6, 3.4, 3, 0.35, 0, 'rund']] },
    E: { riss: [[SOLID.lava, -7.6, 5.6, 4, 2.4, 0.35, 0, 'rund']] },
  },
  frost_stones: {
    A: { riss: [[SOLID.lava, 5.6, 3.6, 3, 2.2, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.water, 5, 3.8, 3, 1.8, 0.35, 0, 'rund']] },
    C: { riss: [[SOLID.void, -5.6, 5, 3.8, 2.6, 0.35, 0, 'rund']] },
    E: { riss: [[SOLID.lava, 0, 7, 6, 1.8, 0.35, 0, 'rund']] },
    X: { riss: [[SOLID.void, 6.4, 6.4, 4.4, 2.6, 0.35, 0, 'rund']] },
  },
  morning_glass: {
    A: { riss: [[SOLID.lava, -6.4, 4.4, 2.6, 2.6, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.void, -5.4, 3.4, 2.6, 3, 0.35, 0, 'rund']] },
    C: { riss: [[SOLID.lava, -1, 7, 5, 1.8, 0.35, 0, 'rund']] },
    E: { riss: [[SOLID.ruin, 6, 3.4, 1.6, 3, 0.35, 0]] },
    X: { riss: [[SOLID.void, -8, 6, 4.4, 3, 0.35, 0, 'rund']] },
  },
  doors_chainforge: {
    A: { riss: [[SOLID.lava, 6, 4, 3, 2, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.void, 4.4, 4.6, 3.4, 2, 0.35, 0, 'rund']] },
    C: { riss: [[SOLID.lava, -6.4, 3.6, 2.4, 3, 0.35, 0, 'rund']] },
    D: { riss: [[SOLID.void, -5, 3, 2.6, 2.8, 0.35, 0, 'rund']] },
    E: { riss: [[SOLID.lava, 0, 6.4, 5.4, 1.8, 0.35, 0, 'rund']] },
    X: { riss: [[SOLID.lava, 6.4, 4, 1.6, 4, 0.35, 0, 'rund']] },
  },
  doors_kiln: {
    A: { riss: [[SOLID.water, -6.4, 3.6, 2.8, 2, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.void, -5.4, 1, 2.4, 3.6, 0.35, 0, 'rund']] },
    D: { riss: [[SOLID.water, -3.4, 5.6, 3.4, 1.8, 0.35, 0, 'rund']] },
    E: { riss: [[SOLID.void, 0, 7.6, 5.4, 2, 0.35, 0, 'rund']] },
    X: { riss: [[SOLID.void, 7.4, 5.6, 4.4, 3, 0.35, 0, 'rund']] },
  },
  doors_links: {
    A: { riss: [[SOLID.lava, 6.4, 3, 3, 4, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.lava, -1, 6.4, 4.6, 1.7, 0.35, 0, 'rund']] },
    C: { riss: [[SOLID.lava, -6.2, 3.6, 3, 3, 0.35, 0, 'rund']] },
    E: { riss: [[SOLID.lava, -0.5, 7, 5.4, 1.9, 0.35, 0, 'rund']] },
    X: { riss: [[SOLID.lava, 5.6, 5, 3.6, 2.6, 0.35, 0, 'rund']] },
  },
  doors_toys: {
    A: { riss: [[SOLID.water, -3, 5.6, 3.4, 1.8, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.cliff, 0.5, 6, 2.6, 1.4, 0.35, 0, 'rund']] },
    D: { riss: [[SOLID.water, -5, 1, 2.2, 3, 0.35, 0, 'rund']] },
    E: { riss: [[SOLID.water, 0, 1, 4, 2.4, 0.35, 0, 'rund']] },
  },
  hunt_powder: {
    A: { riss: [[SOLID.void, -6.4, 4.6, 3.6, 2.8, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.void, -4.6, 4.4, 3.4, 2.6, 0.35, 0, 'rund']] },
    D: { riss: [[SOLID.void, 6.4, 3, 3, 3.6, 0.35, 0, 'rund']] },
    E: { riss: [[SOLID.void, -9, 5.6, 4.4, 3.4, 0.35, 0, 'rund']] },
  },
  hunt_chainer: {
    A: { riss: [[SOLID.lava, -6.6, 3, 3, 3.4, 0.35, 0, 'rund']] },
    B: { riss: [[SOLID.void, -6, -1, 2.4, 3.4, 0.35, 0, 'rund']] },
    C: { riss: [[SOLID.lava, -4, 6.6, 4.6, 1.8, 0.35, 0, 'rund']] },
    D: { riss: [[SOLID.void, -4.8, 4.8, 3.6, 1.7, 0.35, 0.78, 'rund']] },
    E: { riss: [[SOLID.lava, 9.4, 5.6, 3.6, 3.6, 0.35, 0, 'rund']] },
  },
};
