/**
 * Farben der Mitspieler, in der Welt (Bodenringe) wie in der Anzeige. Der eigene Held bleibt immer Koronagold; einer allein trägt Seelentürkis,
 * dann folgen Saphir und Rosenlicht. Alle vier unterscheiden sich in Ton und Helligkeit auch bei Rot-, Grün- und Blauschwäche (tests/ui.party.test.ts),
 * und keine liegt nahe am Gefahrenrot.
 */
export const OWN_COLOR = '#ffd58a';
export const MATE_COLORS = ['#44e6cf', '#5c92ff', '#f06ab8'] as const;
