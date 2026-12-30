import type { RegionDef } from '../../../contracts/defs';
import type { RegionId } from '../../../contracts/ids';
import { Enemies, Regions } from '../../../sim/registry';

/**
 * Wer in einem Gebiet lebt, kommt aus zwei Richtungen: Das Gebiet nennt seine Gegner, und ein eigener Gegner nennt die Gebiete, in denen er vorkommt.
 * Beides gilt zusammen, gleich welcher Abschnitt zuerst gesetzt wird. Eigene Gebiete gibt es dabei vielleicht noch gar nicht: Darum steht ihre Liste hier und nicht am Gebiet.
 */
type Foes = RegionDef['enemies'];
const guests = new Map<string, Foes>(), /** Liste des Spiels unter einer im Projekt geänderten */ under = new Map<string, Foes>();
const guestsOf = (id: string): Foes => { let l = guests.get(id); if (!l) guests.set(id, (l = [])); return l; };
/** Liste, an die ein eigener Gegner sich hängt; null = dieses Gebiet gibt es nicht */
export const foesAt = (id: string): Foes | null => (id.startsWith('x_') ? guestsOf(id) : under.get(id) ?? Regions.find(id)?.enemies ?? null);
const alive = (l: Foes): Foes => l.filter((f) => Enemies.find(f.id)), join = (chosen: Foes, more: Foes): Foes => [...chosen, ...more.filter((f) => !chosen.some((c) => c.id === f.id))];
/** Gegner, die sich selbst hier eingetragen haben */ export const visitors = (id: string): string[] => alive(foesAt(id) ?? []).filter((f) => f.id.startsWith('x_')).map((f) => f.id);
/** Gegner eines eigenen Gebiets; ohne einen einzigen kommen die des Vorbilds */
export function foesOf(id: string, chosen: Foes, base: RegionId): Foes { const l = join(alive(chosen), alive(guestsOf(id))); return l.length ? l : [...Regions.get(base).enemies]; }
/** Legt eine Auswahl über die Liste eines Gebiets des Spiels; die Rückgabe nimmt sie wieder weg */
export function coverFoes(d: RegionDef, chosen: Foes): () => void {
  const was = d.enemies; under.set(d.id, was);
  Object.defineProperty(d, 'enemies', { configurable: true, enumerable: true, get: () => { const l = join(alive(chosen), alive(was).filter((f) => f.id.startsWith('x_'))); return l.length ? l : was; } });
  return () => { under.delete(d.id); Object.defineProperty(d, 'enemies', { configurable: true, enumerable: true, writable: true, value: was }); };
}
