type Span = { top: number; bottom: number };
/** So weit muss der Lesebereich rollen, damit die aufgeschlagene Karte ganz dasteht; ist sie zu hoch, zählt ihr Anfang. Folgt noch eine, bleibt ein Saum als Hinweis darauf. */
export const unfoldBy = (read: Span, card: Span, more: boolean): number => { const down = card.bottom + (more ? 28 : 0) - read.bottom, up = card.top - read.top; return up < 0 ? up : down > 0 ? Math.min(down, up) : 0; };
