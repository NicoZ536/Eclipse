/**
 * Merkt sich Tastendrücke, bis die Simulation sie sicher gesehen hat. Je Bild kann kein, ein oder mehrere Ticks laufen;
 * deshalb bleibt jeder Druck eine Mindestzeit bestehen und zwei schnelle Drücke erhalten eine sichtbare Lücke.
 */
export const HOLD_MS = 50, GAP_MS = 25;

interface Slot { holders: Set<string>; /** noch nicht ausgelieferter Druck */ queued: boolean; on: boolean; /** Zeitpunkt des letzten Wechsels */ since: number; /** ausgelieferte Bilder seit dem Wechsel */ frames: number }

export class ButtonLatch {
  private slots = new Map<number, Slot>();
  private slot(bit: number) { let s = this.slots.get(bit); if (!s) this.slots.set(bit, (s = { holders: new Set(), queued: false, on: false, since: -1e9, frames: 0 })); return s; }

  press(bit: number, source: string) { const s = this.slot(bit); if (s.holders.has(source)) return; s.holders.add(source); s.queued = true; }
  release(bit: number, source: string) { this.slots.get(bit)?.holders.delete(source); }
  /** Kurzer Druck ohne Halten. */
  pulse(bit: number) { this.slot(bit).queued = true; }
  /** Löst alle Tasten, deren Quelle mit `prefix` beginnt. Bereits getippte Drücke werden noch ausgeliefert. */
  releaseFrom(prefix: string) { for (const s of this.slots.values()) for (const h of s.holders) if (h.startsWith(prefix)) s.holders.delete(h); }
  /** Alles sofort vergessen (Menü geöffnet, Fenster verlassen). */
  clear() { for (const s of this.slots.values()) { s.holders.clear(); s.queued = false; s.on = false; } }
  held(bit: number) { return (this.slots.get(bit)?.holders.size ?? 0) > 0; }

  /** Bitmaske für dieses Bild; `now` in Millisekunden. */
  sample(now: number): number {
    let bits = 0;
    for (const [bit, s] of this.slots) {
      if (s.on) { if ((!s.holders.size || s.queued) && s.frames >= 2 && now - s.since >= HOLD_MS) { s.on = false; s.since = now; s.frames = 0; } }
      else if (s.queued && now - s.since >= GAP_MS) { s.on = true; s.queued = false; s.since = now; s.frames = 0; }
      s.frames++; if (s.on) bits |= bit;
    }
    return bits;
  }
}
