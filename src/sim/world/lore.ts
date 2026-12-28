/** Aufzeichnungen liegen für jeden Spieler einzeln da: Was er eingesteckt hat, ist für ihn weg, für die anderen noch nicht. */
import type { Interactable } from '../../contracts/sim';
import { loreOf } from '../../data/lore';
import { presentPlayers } from '../party';
import type { World } from '../World';
import { storyOf } from './api';

/**
 * Hält `data.gone` nach. Neben dem Eingesteckten bleibt auch leer, wofür es nichts Ungelesenes mehr gibt: Von den übrigen Fundstellen gelten so viele,
 * wie dem Spieler im Gebiet noch Aufzeichnungen fehlen, der Reihe nach. So verschwindet beim Einstecken nie eine zweite mit.
 */
export function clearLore(w: World): void {
  const spots = w.state.interactables.filter((i) => i.kind === 'lore'), players = presentPlayers(w), gone = new Map<Interactable, number[]>(spots.map((i) => [i, []]));
  for (const p of players) {
    const known = storyOf(w, p.id), left = new Map<string, number>();
    for (const i of spots) {
      const region = i.data.region as Parameters<typeof loreOf>[0], open = left.get(region) ?? loreOf(region).filter((l) => !known.has(`lore_${l.id}`)).length, read = !!w.mem.loreRead?.[i.id]?.includes(p.id);
      if (read || open <= 0) gone.get(i)!.push(p.id); left.set(region, read ? open : open - 1);
    }
  }
  for (const [i, ids] of gone) { const was = i.data.gone as number[] | undefined; if (!was || was.length !== ids.length || was.some((id) => !ids.includes(id))) i.data.gone = ids; if (players.length) i.state = ids.length >= players.length ? 2 : 0; }
}
