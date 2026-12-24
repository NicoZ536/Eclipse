/** Ein Spielstand in Worten: wie weit die Geschichte ist, wann zuletzt gespielt wurde, was beim Löschen geschieht. Geprüft in tests/ui.menu.test.ts */
import { BOSS_IDS, EXPEDITION_REGIONS } from '../../contracts/ids';
import type { CharacterSave, ProfileSave } from '../../contracts/meta';
import { worldFor } from '../../meta/common';
import { sharers } from '../../meta/worlds';
import { ago } from '../account/logic';

/** Fortschritt der Geschichte, kurz genug für eine Zeile der Liste */
export function storyLine(p: ProfileSave, c: CharacterSave): string {
  const { bosses } = worldFor(p, c).story, n = BOSS_IDS.filter((b) => bosses[b]).length;
  return bosses.eclipse_heart ? 'Geschichte geschafft' : n ? `${n}\u00a0von\u00a0${EXPEDITION_REGIONS.filter((r) => r !== 'skychain').length /* auf der Kette gibt es keinen */}\u00a0Bossen` : 'Am Anfang';
}
/** null = Stand von vor dieser Angabe */
export const lastPlayed = (c: CharacterSave, now: number): string | null => (c.playedAt ? ago(c.playedAt, now) : c.playTime < 1 ? 'noch nie' : null);
const names = (l: CharacterSave[]) => (l.length < 2 ? l[0]?.name ?? '' : `${l.slice(0, -1).map((c) => c.name).join(', ')} und ${l.at(-1)!.name}`);
/** Nur Wanderer aus älteren Ständen teilen sich etwas. */
export function shareLine(p: ProfileSave, c: CharacterSave): string | null { const l = sharers(p, c); return l.length ? `Teilt Zuflucht, Vorräte und Geschichte mit ${names(l)}.` : null; }
export function deleteText(p: ProfileSave, c: CharacterSave): string {
  const l = sharers(p, c), others = p.characters.length > 1 + l.length;
  if (l.length) return `${c.name} wird mit Level und Ausrüstung endgültig gelöscht. Zuflucht, Vorräte und Geschichte bleiben, weil ${names(l)} sie auch ${l.length > 1 ? 'nutzen' : 'nutzt'}.`;
  return `Dieser Spielstand wird endgültig gelöscht: ${c.name} mit Level und Ausrüstung, dazu Zuflucht, Vorräte und Geschichte.${others ? ' Deine anderen Spielstände bleiben.' : ''}`;
}
