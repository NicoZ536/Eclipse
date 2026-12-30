/**
 * Wartet auf `done`, solange sich etwas bewegt. Eine feste Frist hielte einen langsamen Rechner für einen Fehler: Gezählt wird deshalb nur Zeit, in der der Browser frei war und `sign` trotzdem
 * gleich blieb. Rechnet der Browser am Stück (Shader, große Netze), kommt die Uhr hier nicht dran, und diese Zeit zählt nicht als Stillstand.
 */
export function patiently(o: { done(): boolean; /** ändert sich mit jedem Fortschritt */ sign(): unknown; /** Meldung nach langem Stillstand */ why: string; /** Stillstand, der als Scheitern gilt (ms) */ still?: number; /** steht schon fest, dass es nichts wird? */ failed?(): Error | null; every?: number }): Promise<void> {
  const every = o.every ?? 50, most = o.still ?? 60_000;
  return new Promise((ok, no) => {
    let idle = 0, seen = o.sign(), last = performance.now();
    const t = setInterval(() => {
      const end = (f: () => void) => { clearInterval(t); f(); }, now = performance.now(), passed = Math.min(now - last, every * 4); last = now;
      try {
        if (o.done()) return end(ok); const e = o.failed?.(); if (e) return end(() => no(e));
        const s = o.sign(); if (s !== seen) { seen = s; idle = 0; } else if ((idle += passed) > most) end(() => no(new Error(o.why)));
      } catch (x) { end(() => no(x)); }
    }, every);
  });
}
