/** Startseite einer Station: welche Karten dort liegen und welche davon empfohlen wird. Reine Logik ohne DOM. */
/** Karte auf der Startseite. `good`: Hier geht gerade etwas, das sich lohnt; `note` sagt, was. `shut`: noch nicht möglich, steht gesammelt in einer Zeile darunter. */
export interface Choice { label: string; /** ein Satz: was es bringt */ text: string; note?: string | null; good?: boolean; shut?: string | null; /** Nachschlagen statt Handeln: kleine Karte am Ende */ minor?: boolean }
/** Karten der Reihe nach, wie die Station sie nennt: Sie bleiben immer am selben Platz. Empfohlen wird höchstens eine, ein bezahlbarer Ausbau zuerst, denn er bleibt für immer. */
export function arrange<T extends Choice & { id: string }>(all: readonly T[]): { big: T[]; small: T[]; shut: T[]; best: T | null } {
  const open = all.filter((c) => !c.shut), big = open.filter((c) => !c.minor); return { big, small: open.filter((c) => c.minor), shut: all.filter((c) => c.shut), best: big.find((c) => c.id === 'works' && c.good) ?? big.find((c) => c.good) ?? null };
}
