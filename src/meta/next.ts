/** Die nächsten Schritte eines Wanderers: Gebiet, Fähigkeit, Ausbau. Für den Ausblick nach einer Expedition. */
import type { ResourceId } from '../contracts/ids';
import { BUILDING_IDS, DIFFICULTY_IDS, EXPEDITION_REGIONS } from '../contracts/ids';
import type { CharacterSave, ProfileSave } from '../contracts/meta';
import { findSpecial } from '../data/specials';
import { Regions } from '../sim/registry';
import { specialShown } from './aside';
import { chapterView } from './chapters';
import { CHAIN_READY, LEG } from '../data/chain';
import { climbOf } from './climb';
import { costText, missing } from './common';
import { BUILDING_NAME, buildingCost } from './hub';
import { learnBlock, learnables } from './progress';
import { DIFFICULTY_NAME, entryHint, waitingHere } from './run';

export interface NextStep { kind: 'region' | 'difficulty' | 'ability' | 'building'; icon: string; title: string; text: string }

function road(p: ProfileSave, c: CharacterSave): NextStep | null {
  const wait = waitingHere(p); if (wait) return { kind: 'region', icon: 'map', title: 'Ein neues Gebiet', text: `Öffnet sich ab Level ${wait.from}.` };
  const id = EXPEDITION_REGIONS.find((r) => p.story.unlockedRegions.includes(r) && !!Regions.get(r).boss && !p.story.bosses[Regions.get(r).boss!]);
  const v = id && chapterView(p, id); if (v?.step) return { kind: 'region', icon: v.step.due ? 'flag' : 'map', title: v.step.name, text: v.step.due ? `Wartet am Portal auf dich. Empfohlen: Level ${v.offers[0]!.spec.level}.` : `Noch ${v.need - v.free === 1 ? 'ein Auftrag' : `${v.need - v.free} Aufträge`}, dann geht es damit weiter.` };
  if (id) { const r = Regions.get(id); return { kind: 'region', icon: 'map', title: r.name, text: `Besiege den Boss. Empfohlen: Level ${r.level}${c.level < r.level ? `, du bist Level ${c.level}` : ''}.` }; }
  if (CHAIN_READY && p.story.unlockedRegions.includes('skychain') && climbOf(p).best < LEG) { const r = Regions.get('skychain'); return { kind: 'region', icon: 'map', title: r.name, text: `Steige bis zum ersten Rastplatz. Empfohlen: Level ${r.level}${c.level < r.level ? `, du bist Level ${c.level}` : ''}.` }; }
  const d = DIFFICULTY_IDS.find((x) => !p.story.unlockedDifficulties.includes(x)); return d ? { kind: 'difficulty', icon: 'skull', title: `Schwierigkeit ${DIFFICULTY_NAME[d]}`, text: `${entryHint(p, 'woods', d)}.` } : null;
}
function skill(p: ProfileSave, c: CharacterSave): NextStep | null {
  const open = learnables(c).filter((l) => !c.unlockedAbilities.includes(l.id) && specialShown(p, c, l.id)).sort((a, b) => a.level - b.level), l = open.find((x) => x.level > c.level) ?? open[0]; if (!l) return null;
  return { kind: 'ability', icon: l.def?.icon || findSpecial(l.id)?.icon || l.id, title: l.name, text: l.level > c.level ? `Neu ab Level ${l.level}.` : `${learnBlock(p, c, l.id) ?? 'Im Archiv erlernbar'}.` };
}
/** Der Ausbau, dem am wenigsten fehlt; gleichauf der mit der niedrigsten Stufe. */
function work(p: ProfileSave): NextStep | null {
  const list = BUILDING_IDS.flatMap((id) => { const cost = buildingCost(p, id); if (!cost) return []; const have = Math.min(1, ...Object.entries(cost).map(([r, need]) => p.resources[r as ResourceId] / need)); return [{ id, have, cost, to: p.hub.buildings[id] + 1 }]; }).sort((a, b) => b.have - a.have || a.to - b.to), n = list[0];
  return n ? { kind: 'building', icon: n.id, title: `${BUILDING_NAME[n.id]} Stufe ${n.to}`, text: n.have >= 1 ? 'Du hast alles für den Ausbau.' : `Es fehlt noch: ${costText(missing(p, n.cost))}.` } : null;
}
export const nextSteps = (p: ProfileSave, c: CharacterSave): NextStep[] => [road(p, c), skill(p, c), work(p)].filter((s) => s !== null);
