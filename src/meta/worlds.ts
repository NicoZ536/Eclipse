/**
 * Welten: Jedes neue Spiel hat eigene Vorräte, Zuflucht und Geschichte. `resources`, `hub` und `story` des Profils sind immer die Welt des
 * aktiven Charakters; die übrigen liegen in `worlds`. So steht jede Welt genau einmal im Stand, und alles, was mit dem aktiven Charakter
 * arbeitet, bleibt, wie es war. Mit nur einer Welt gleicht der Stand Zeichen für Zeichen dem früheren Aufbau.
 * Lesen: `worldOf`, `worldFor` und `housemates` in common.ts.
 */
import type { CharacterSave, ProfileSave, WorldSave } from '../contracts/meta';
import { FILM_SEEN } from '../contracts/film';
import { newId, worldOf } from './common';
import { GIFT, newWorld } from './profile';
import { PROLOG_OPEN, PROLOG_REST } from './prolog';
import { saveFormat } from './saving/format';

const pick = ({ resources, hub, story }: WorldSave): WorldSave => ({ resources, hub, story });
/** alle Welten, die offene zuerst */
export const allWorlds = (p: ProfileSave): WorldSave[] => [p, ...Object.values(p.worlds ?? {})];

/** Steht in dieser Welt noch nichts, was jemand vermissen könnte? */
function blank({ resources, hub, story }: WorldSave): boolean {
  const early: string[] = [PROLOG_OPEN, PROLOG_REST, FILM_SEEN], some = (l: object) => Object.values(l).some((n) => n > 0);
  return !some(resources) && !some(hub.buildings) && !some(hub.sanctuary) && !Object.keys(story.bosses).length && !story.lore.length && !story.goals.length && !Object.keys(story.chapters ?? {}).length && Object.keys(story.flags).every((f) => early.includes(f));
}
/**
 * Räumt leere Welten ohne Bewohner weg und setzt die Formatfassung. Bleibt nur eine Welt, gilt wieder der frühere Aufbau, den auch die vorige
 * Fassung des Spiels lesen kann. Verlassene Welten mit Inhalt bleiben: Früher überlebte die Zuflucht das Löschen des letzten Charakters.
 */
export function tidyWorlds(p: ProfileSave) {
  const used = new Set(p.characters.map(worldOf)), rest = Object.entries(p.worlds ?? {}).filter(([id, w]) => used.has(id) || !blank(w));
  if (rest.length) { p.worlds = Object.fromEntries(rest); p.version = saveFormat(p); return; }
  delete p.worlds; delete p.world; for (const c of p.characters) delete c.world; p.version = saveFormat(p);
}
/** Tauscht die offene Welt. Eine unbekannte ändert nichts. */
function openWorld(p: ProfileSave, id: string) {
  const next = p.worlds?.[id], was = worldOf(p); if (!next || id === was) return;
  const { [id]: _, ...rest } = p.worlds!; p.worlds = { ...rest, [was]: pick(p) }; Object.assign(p, pick(next)); p.world = id;
}
/** Einziger Weg, den aktiven Charakter zu wechseln: Seine Welt kommt mit. */
export function activate(p: ProfileSave, id: string | null) {
  const c = p.characters.find((x) => x.id === id); p.activeCharacter = c?.id ?? null; if (c) openWorld(p, worldOf(c)); tidyWorlds(p);
}
/** Rechnet in der Welt eines Charakters, der gerade nicht der aktive sein muss (Abrechnungen). */
export function inWorldOf<T>(p: ProfileSave, c: CharacterSave, work: () => T): T { const was = worldOf(p); openWorld(p, worldOf(c)); try { return work(); } finally { openWorld(p, was); } }

/** Neues Spiel: Der Charakter bekommt eine eigene, frische Welt. Aktiv wird er erst mit `activate`. */
export function startWorld(p: ProfileSave, c: CharacterSave) {
  const w = newWorld(); w.story.flags[PROLOG_OPEN] = 1; // wer zuerst im Raum spielt, bekommt den Anfang danach angeboten
  GIFT.world?.(w); c.world = newId(); p.worlds = { ...p.worlds, [c.world]: w }; p.characters.push(c); tidyWorlds(p);
}
/** Entfernt einen Charakter. Seine Welt geht erst mit dem letzten, der in ihr lebt. War er der aktive, folgt möglichst einer aus derselben Welt. */
export function removeCharacter(p: ProfileSave, id: string) {
  const c = p.characters.find((x) => x.id === id); if (!c) return; const home = worldOf(c); p.characters = p.characters.filter((x) => x !== c);
  const heir = p.characters.find((x) => worldOf(x) === home); if (p.activeCharacter === id) activate(p, (heir ?? p.characters[0])?.id ?? null);
  if (!heir) { if (worldOf(p) === home) Object.assign(p, newWorld()); else if (p.worlds) { const { [home]: _, ...rest } = p.worlds; p.worlds = rest; } }
  tidyWorlds(p);
}
/** Andere Charaktere, die sich Vorräte, Zuflucht und Geschichte mit diesem teilen; nur in Ständen aus älteren Fassungen */
export const sharers = (p: ProfileSave, c: CharacterSave): CharacterSave[] => p.characters.filter((x) => x !== c && worldOf(x) === worldOf(c));
