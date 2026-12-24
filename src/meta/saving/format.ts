/** Formatfassung eines Spielstands: immer die niedrigste, mit der nichts verloren geht. Alte Fenster und die vorige Fassung des Dienstes lesen ihn dann weiter oder lehnen ihn ab, statt Unbekanntes zu streichen. */
import { PLAIN_SAVE, SAVE_VERSION, WORLDS_SAVE, type ItemInstance, type ProfileSave } from '../../contracts/meta';
import { shelve } from './shelf';
import { SETS } from '../../data/legendaries';
import { LEGENDARIES } from '../../data/legendaryIds';

/** Einzelstücke und Sets mit eigenem Fundort: Vor Fassung 35 gab es sie nicht, ihre Wirkung ginge dort beim Laden verloren. */
const RELICS: ReadonlySet<string> = new Set([...LEGENDARIES, ...SETS].filter((s) => s.from).map((s) => s.id));
const isRelic = (i: ItemInstance | null | undefined) => !!i && (RELICS.has(i.legendary?.id ?? '') || RELICS.has(i.setId ?? ''));

export function saveFormat(p: Pick<ProfileSave, 'openRun' | 'characters' | 'worlds'>): number {
  if (p.openRun?.loot?.items?.some(isRelic) || p.characters.some((c) => c.inventory.some(isRelic) || Object.values(c.equipment).some(isRelic))) return SAVE_VERSION;
  return p.worlds ? WORLDS_SAVE : PLAIN_SAVE;
}
/** Vor jedem Schreiben: Funde ändern die nötige Fassung, und was ältere Fassungen nicht kennen, kommt in die Ablage. */
export function stampFormat(p: ProfileSave): ProfileSave { p.version = saveFormat(p); shelve(p); return p; }
