import type { Desk } from './desk';

/** Baut eine Karte in der Art der übrigen Karten: Titel, Symbol, Inhalt */ export type CardMaker = (title: string, sign: string, ...body: (HTMLElement | null)[]) => HTMLElement;
/**
 * Platz für Karten anderer Pakete unter „Verhalten“, etwa die Blaupause eines Gegenstands. `null` = für diesen Gegenstand keine Karte.
 * Der Gegenstand steht in `desk.target.key` (`prop:barrel/0`, `item:w_…`, `own:<kennung>`), sein Rezept in `desk.need`.
 */
export const extraCards = new Set<(desk: Desk, card: CardMaker) => HTMLElement | null>();
