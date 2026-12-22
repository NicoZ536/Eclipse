/** Merkt sich gescheiterte Dateien, damit im Kampf nicht jeder Treffer einen neuen Abruf auslöst. */
export class Retry {
  private map = new Map<string, { n: number; until: number }>();
  constructor(private baseMs = 4000) {}
  blocked(url: string) { return (this.map.get(url)?.until ?? 0) > performance.now(); }
  /** forever: Datei fehlt oder ist unbrauchbar. Sonst wächst die Wartezeit bis höchstens 5 Minuten. */
  fail(url: string, forever: boolean) { const n = (this.map.get(url)?.n ?? 0) + 1; this.map.set(url, { n, until: forever ? Infinity : performance.now() + Math.min(300_000, this.baseMs * 2 ** (n - 1)) }); }
  clear(url: string) { this.map.delete(url); }
}

/** Lädt und dekodiert Klangdateien. Gleichzeitige Anfragen teilen sich einen Abruf; `limit` begrenzt den Speicher (zuletzt benutzte bleiben). */
export class SoundCache {
  private ready = new Map<string, AudioBuffer>(); private pending = new Map<string, Promise<AudioBuffer | null>>(); private retry = new Retry();
  constructor(private base: string, private ctx: BaseAudioContext, private limit = Infinity) {}
  get(url: string): AudioBuffer | null { const b = this.ready.get(url); if (!b) return null; this.ready.delete(url); this.ready.set(url, b); return b; }
  /** null = nicht verfügbar (fehlt, unbrauchbar oder Wartezeit nach Netzfehler) */
  load(url: string): Promise<AudioBuffer | null> {
    const running = this.pending.get(url); if (running) return running;
    const b = this.get(url); if (b || this.retry.blocked(url)) return Promise.resolve(b);
    const p = this.fetch(url).finally(() => this.pending.delete(url)); this.pending.set(url, p); return p;
  }
  private async fetch(url: string): Promise<AudioBuffer | null> {
    let forever = false;
    try {
      const r = await fetch(this.base + url); if (!r.ok) { forever = r.status < 500 && r.status !== 408 && r.status !== 429; throw new Error(String(r.status)); }
      const raw = await r.arrayBuffer(); forever = true; // ab hier liegt der Fehler an der Datei, nicht am Netz
      const b = await this.ctx.decodeAudioData(raw); this.retry.clear(url); this.ready.set(url, b);
      for (const k of this.ready.keys()) { if (this.ready.size <= this.limit) break; this.ready.delete(k); }
      return b;
    } catch (e) { console.warn('Audio fehlt:', url, e); this.retry.fail(url, forever); return null; }
  }
}
