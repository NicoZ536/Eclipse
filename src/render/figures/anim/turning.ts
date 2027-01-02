import type { ExtraCtx } from '../model';

/**
 * Drehung oder Schwingung mit veränderlichem Tempo: liefert den zurückgelegten Winkel. Laufzeit mal Tempo täte es nur, solange das Tempo gleich bleibt. Ändert es sich, risse es den Winkel
 * um (Laufzeit mal Änderung) fort: nach fünf Minuten um hunderte Umdrehungen, sichtbar als Wirbeln oder Zittern. `key` unterscheidet mehrere Drehungen einer Figur; je Bild zählt nur der erste Aufruf.
 */
export function turning() {
  const all = new WeakMap<object, Map<string, { v: number; at: number }>>();
  return (c: Pick<ExtraCtx, 'S' | 't' | 'dt'>, key: string, rate: number): number => {
    let m = all.get(c.S); if (!m) all.set(c.S, (m = new Map())); let q = m.get(key); if (!q) m.set(key, (q = { v: c.t * rate, at: c.t })); else if (q.at !== c.t) { q.at = c.t; q.v += rate * c.dt; } return q.v;
  };
}

/** Anteil, der seinem Ziel folgt, aber höchstens mit `rate` je Sekunde: Bricht ein Clip mitten im Zauber ab und der nächste fängt an, springt ein daraus gerechneter Anteil sonst in einem Bild zurück */
export function gliding() {
  const all = new WeakMap<object, Map<string, { v: number; at: number }>>();
  return (c: Pick<ExtraCtx, 'S' | 't' | 'dt'>, key: string, to: number, rate: number): number => {
    let m = all.get(c.S); if (!m) all.set(c.S, (m = new Map())); let q = m.get(key); if (!q) m.set(key, (q = { v: to, at: c.t })); else if (q.at !== c.t) { q.at = c.t; const most = rate * c.dt; q.v += Math.max(-most, Math.min(most, to - q.v)); } return q.v;
  };
}
