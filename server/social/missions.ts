import type { Missions } from './ports';

/** Platzhalter, bis der Missionsteil eingesetzt ist: Freunde, Gruppe, Zuflucht und Chat gehen, gemeinsam aufbrechen noch nicht. */
export const noMissions: Missions = {
  create: () => ({ count: 0, max: 0, of: () => null, open: async () => 'Gemeinsame Missionen sind gerade nicht möglich.', adopt: async () => 'Gemeinsame Missionen sind gerade nicht möglich.', step: () => false, care: () => {}, halt: async () => {} }),
  routes: () => [],
};
