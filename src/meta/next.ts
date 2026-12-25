/** Die nächsten Schritte eines Wanderers: Gebiet, Fähigkeit, Ausbau. Für den Ausblick nach einer Expedition. */
import type { RegionId, ResourceId } from '../contracts/ids';
import { BUILDING_IDS, CAPTAIN_IDS, DIFFICULTY_IDS, EXPEDITION_REGIONS, SMITH_IDS } from '../contracts/ids';
import type { CharacterSave, ProfileSave } from '../contracts/meta';
import { findSpecial } from '../data/specials';
import { Regions } from '../sim/registry';
import { specialShown } from './aside';
import { chapterView } from './chapters';
import { LEG } from '../data/chain';
import { DOORS } from '../data/doors';
import { boardOpen, linksOf } from '../data/hunts/captains';
import { LAST_FLAG } from '../data/hunts/quests';
import { REGION_GATE } from '../data/regions';
import { DOORS_READY, EARLY_REGIONS, HUNTS_READY, LIGHT_READY, MORNING_READY, earlyFlag } from '../data/stages';
import { climbOf } from './climb';
import { costText, missing } from './common';
import { BUILDING_NAME, buildingCost } from './hub';
import { learnBlock, learnables } from './progress';
import { DIFFICULTY_NAME, entryHint, waitingHere } from './run';

export interface NextStep { kind: 'region' | 'difficulty' | 'ability' | 'building'; icon: string; title: string; text: string }

/** Ein Satz, der auf den nächsten Ort neugierig macht. Steht nur da, wenn seine Etappe eingeschaltet und der Weg offen ist. */
const LURE: Partial<Record<RegionId, string>> = {
  frostcrown: 'Dort oben hat es nie aufgehört zu schneien.', lightsands: 'Im Süden ist es noch immer Nacht.', skychain: 'Oben an der Kette hämmert nachts jemand.',
  mistsea: 'Draußen auf dem Meer brennen Lichter.', undercity: 'Der Schlüssel aus dem Nebelmeer passt zu einer Kellertür in Valtheris.', morningland: 'Reesa möchte dort einen ganzen Sonnenaufgang sehen.',
};
const advice = (c: CharacterSave, r: RegionId) => { const { level } = Regions.get(r); return `Empfohlen: Level ${level}${c.level < level ? `, du bist Level ${c.level}` : ''}.`; };
const place = (c: CharacterSave, r: RegionId, todo: string): NextStep => ({ kind: 'region', icon: 'map', title: Regions.get(r).name, text: `${LURE[r] ? `${LURE[r]} ` : ''}${todo} ${advice(c, r)}` });
/** Der nächste Schritt nach Kapitel 5, in der Reihenfolge der Etappen; steht auch ohne Kapitel im Ergebnisbild. Türen, Jagdbrett und Kette haben keinen Boss, an dem man sähe, wie es weitergeht. */
export function onward(p: ProfileSave, c: CharacterSave): NextStep | null {
  const { bosses, flags, unlockedRegions } = p.story, has = (f: string) => !!flags[f]; if (!bosses.eclipse_heart) return null;
  const shut = DOORS_READY && bosses.frost_nurse ? Object.values(DOORS).filter((d) => !has(`door_${d.id}`)) : [], links = linksOf(has);
  const book = shut.length ? chapterView(p, 'doors') : null; /** Mit Kapiteln führt Gunnars Buch der Reihe nach zu den Türen */
  const doors: NextStep | null = book?.step ? { kind: 'region', icon: book.step.due ? 'flag' : 'map', title: 'Vereiste Türen', text: book.step.due ? `${book.choice ? 'Mehrere Türen stehen' : `„${book.step.name}“ steht`} am Portal zur Wahl. Empfohlen: Level ${book.offers[0]!.spec.level}.` : `Noch ${book.need - book.free === 1 ? 'ein Auftrag' : `${book.need - book.free} Aufträge`}, dann geht die nächste Tür auf.` } : shut.length ? { kind: 'region', icon: 'map', title: 'Vereiste Türen', text: `Linns Laterne taut sie auf. ${shut.length === 1 ? 'Eine ist noch zu' : `Noch ${shut.length} sind zu`}, die nächste findest du hier: ${Regions.get(shut[0]!.region).name}.` } : null;
  if (doors && !(HUNTS_READY && has('door_lodge'))) return doors;
  if (HUNTS_READY && has('door_lodge')) {
    if (!boardOpen(has)) return { kind: 'region', icon: 'flag', title: 'Jorid, die Jägerin', text: 'Sie wohnt jetzt in der Zuflucht und hat gesehen, wer damals die Befehle gab. Sprich mit ihr.' };
    if (links < CAPTAIN_IDS.length) return { kind: 'region', icon: 'flag', title: 'Das Jagdbrett', text: `${links ? `Noch ${CAPTAIN_IDS.length - links}` : CAPTAIN_IDS.length} Hauptleute haben ein Glied der Kette.${LIGHT_READY ? ' Hast du alle, weiß Jorid, wohin der letzte geflohen ist.' : ''}` };
    if (!has(LAST_FLAG) && !has('talk_jorid_done')) return { kind: 'region', icon: 'flag', title: 'Der letzte Zettel', text: 'Jorid möchte noch einmal an den Waldrand, aber nicht allein. Sprich mit ihr.' };
    if (LIGHT_READY && !unlockedRegions.includes('lightsands')) return { kind: 'region', icon: 'flag', title: 'Jorid wartet auf dich', text: 'Du hast alle Glieder vom Jagdbrett. Jetzt weiß sie, wohin der letzte Hauptmann geflohen ist.' };
  }
  for (const r of EXPEDITION_REGIONS) {
    if (!REGION_GATE[r] || !unlockedRegions.includes(r)) continue; const boss = Regions.get(r).boss; if (boss && !bosses[boss]) return place(c, r, 'Besiege den Boss.');
    const chain = r === 'skychain' ? chapterView(p, r) : null; if (chain?.step) return { kind: 'region', icon: chain.step.due ? 'flag' : 'map', title: chain.step.name, text: chain.step.due ? `${LURE.skychain} Wartet am Portal unter „Die Kette hinauf“ auf dich. Empfohlen: Level ${chain.offers[0]!.spec.level}.` : `Noch ${chain.need - chain.free === 1 ? 'ein Auftrag' : `${chain.need - chain.free} Aufträge`} im Gebiet „Die Kette hinauf“, dann geht es damit weiter.` };
    if (r === 'skychain' && SMITH_IDS.some((s) => !has(`boss_${s}`))) return place(c, r, climbOf(p).best < LEG ? 'Steige bis zum ersten Rastplatz.' : 'Steige weiter, bis du beide Schmiede besiegt hast.');
  }
  if (doors) return doors; const early = MORNING_READY && bosses.house_steward ? EARLY_REGIONS.find((r) => !has(earlyFlag(r))) : undefined;
  return early ? { kind: 'region', icon: 'map', title: 'Am frühen Morgen', text: `Wähle das am Portal bei einem alten Gebiet. Eine Morgenaufgabe wartet hier: ${Regions.get(early).name}.` } : null;
}
function road(p: ProfileSave, c: CharacterSave): NextStep | null {
  const wait = waitingHere(p); if (wait) return { kind: 'region', icon: 'map', title: 'Ein neues Gebiet', text: `Öffnet sich ab Level ${wait.from}.` };
  const id = EXPEDITION_REGIONS.find((r) => p.story.unlockedRegions.includes(r) && !!Regions.get(r).boss && !p.story.bosses[Regions.get(r).boss!]);
  const v = id && chapterView(p, id); if (v?.step) return { kind: 'region', icon: v.step.due ? 'flag' : 'map', title: v.step.name, text: v.step.due ? `Wartet am Portal auf dich. Empfohlen: Level ${v.offers[0]!.spec.level}.` : `Noch ${v.need - v.free === 1 ? 'ein Auftrag' : `${v.need - v.free} Aufträge`}, dann geht es damit weiter.` };
  const on = onward(p, c); if (on) return on;
  if (id) { const r = Regions.get(id); return { kind: 'region', icon: 'map', title: r.name, text: `Besiege den Boss. Empfohlen: Level ${r.level}${c.level < r.level ? `, du bist Level ${c.level}` : ''}.` }; }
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
