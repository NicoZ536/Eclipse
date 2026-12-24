/**
 * Hinweise für die Zuflucht, abgeleitet aus dem Spielstand: Welcher erste Ausbau ist bezahlbar, was ist im Archiv neu? Nur `told_…` und `saw_…` werden gespeichert,
 * der Rest entsteht bei jedem `buildSetup` neu. Gezeigt wird beides in `sim/world/hub.ts`.
 */
import { BUILDING_IDS } from '../contracts/ids';
import type { CharacterSave, ProfileSave, WorldSave } from '../contracts/meta';
import { hashString } from '../core/rng';
import { buildFlag, learnFlag, sawFlag } from '../data/story/types';
import { canAfford } from './common';
import { buildingCost } from './hub';
import { abilityCost, learnBlock, learnables } from './progress';

export function hintFlags(p: WorldSave, c: CharacterSave): string[] {
  const world = p as ProfileSave, known = p.story.flags, out: string[] = [], /** In einer Welt leben mehrere Wanderer, jeder lernt für sich */ who = hashString(c.id).toString(36);
  for (const id of BUILDING_IDS) { const cost = p.hub.buildings[id] === 0 ? buildingCost(world, id) : null; if (cost && canAfford(world, cost)) out.push(buildFlag(id)); }
  for (const { id, level } of learnables(c)) { if (level > c.level || c.unlockedAbilities.includes(id)) continue; /* siebt billig vor: Werte werden bei jedem Vergleich neu gerechnet */ const key = `${who}_${id}`; if (known[sawFlag(key)] || learnBlock(world, c, id)) continue; const cost = abilityCost(world, c, id); if (cost && canAfford(world, cost)) out.push(learnFlag(key)); }
  return out;
}
