/** Die erste Mission im Spielstand: wer sie noch vor sich hat und was sie einbringt. */
import type { CharacterSave, ProfileSave } from '../contracts/meta';
import { PROLOG_DONE } from '../contracts/film';
import { PROLOG_LEVEL, PROLOG_RESOURCES, foundId, foundWeapon } from '../data/prolog/reward';
import { housemates } from './common';
import { gainXp, xpForLevel } from './progress';

/** Letzter Rastpunkt der angefangenen Mission */ export const PROLOG_REST = 'prolog_rest';
/** Der Anfang stand schon einmal bevor. Bis dahin Gespieltes (Räume) macht ihn nicht hinfällig, er wird dann nur noch angeboten. */ export const PROLOG_OPEN = 'prolog_open';

export const prologDone = (p: ProfileSave) => !!p.story.flags[PROLOG_DONE];
/** Hat dieser Stand schon Expeditionen gesehen? */
export function seasoned(p: ProfileSave): boolean {
  const own = housemates(p, p); return own.some((c) => c.id === p.openRun?.characterId) || own.some((c) => c.stats.runs > 0 || c.level > 1 || c.xp > 0) || Object.keys(p.story.bosses).length > 0 || p.story.lore.length > 0 || Object.values(p.hub.buildings).some((n) => n > 0);
}
/** new: gleich los · offer: erst fragen · none: schon erlebt. Bestehende Stände mit Fortschritt gelten still als fertig. */
export function prologState(p: ProfileSave): 'new' | 'offer' | 'none' {
  const f = p.story.flags; if (f[PROLOG_DONE]) return 'none'; if (!seasoned(p)) { f[PROLOG_OPEN] = 1; return 'new'; } if (f[PROLOG_OPEN]) return 'offer'; f[PROLOG_DONE] = 1; return 'none';
}
const owns = (c: CharacterSave, uid: string) => c.inventory.some((i) => i.uid === uid) || Object.values(c.equipment).some((i) => i?.uid === uid);
export const ownsFound = (c: CharacterSave) => owns(c, foundId(c.classId));
/** Lohn und Abschluss, gleich ob gespielt oder übersprungen. Nur beim ersten Mal; false = gab es schon. */
export function completeProlog(p: ProfileSave, c: CharacterSave): boolean {
  const f = p.story.flags; if (f[PROLOG_DONE]) return false; f[PROLOG_DONE] = 1; delete f[PROLOG_REST]; delete f[PROLOG_OPEN];
  while (c.level < PROLOG_LEVEL) gainXp(p, c, xpForLevel(c.level) - c.xp);
  for (const [k, n] of Object.entries(PROLOG_RESOURCES)) p.resources[k as keyof typeof p.resources] += n!;
  if (!ownsFound(c)) c.inventory.push(foundWeapon(c.classId)); return true;
}
