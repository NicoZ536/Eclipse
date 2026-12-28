import type { Interactable } from '../../contracts/sim';

/** Liegt hier für diesen Spieler nichts mehr? Auch von Bild und Anzeige verwendet (nur `state`-Daten nötig). */
export const takenBy = (i: Interactable, playerId: number): boolean => i.kind === 'lore' && !!(i.data.gone as number[] | undefined)?.includes(playerId);
