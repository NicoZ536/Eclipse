/** Merkt sich gescheiterte Dateien, damit im Kampf nicht jeder Treffer einen neuen Abruf auslöst. */
export class Retry {
  private map = new Map<string, { n: number; until: number }>();
  constructor(private baseMs = 4000) {}
  blocked(url: string) { return (this.map.get(url)?.until ?? 0) > performance.now(); }
  /** forever: Datei fehlt oder ist unbrauchbar. Sonst wächst die Wartezeit bis höchstens 5 Minuten. */
  fail(url: string, forever: boolean) { const n = (this.map.get(url)?.n ?? 0) + 1; this.map.set(url, { n, until: forever ? Infinity : performance.now() + Math.min(300_000, this.baseMs * 2 ** (n - 1)) }); }
  clear(url: string) { this.map.delete(url); }
}

/** Dekodierte Größe: 32-Bit-Werte je Kanal */
const bytesOf = (b: AudioBuffer) => (b.length || 0) * (b.numberOfChannels || 1) * 4;
const starts = new WeakMap<AudioBuffer, number>();
/** Sekunden Stille am Anfang. MP3 bringt rund 25 ms Vorlauf mit, den nicht jeder Browser entfernt; Treffer kämen sonst hörbar zu spät. */
export const onset = (b: AudioBuffer) => starts.get(b) ?? 0;
function findOnset(b: AudioBuffer): number {
  if (!b.length || !b.getChannelData) return 0; const d = b.getChannelData(0), n = Math.min(d.length, Math.floor(b.sampleRate * 0.08));
  for (let i = 0; i < n; i++) if (Math.abs(d[i]!) > 0.004) return Math.max(0, i / b.sampleRate - 0.002); return 0;
}

/** Hörbares Ende in s: ab hier bleibt alles 20 dB unter der Spitze. Nur für kurze Klänge, die auf einen Zeitpunkt zulaufen. */
export function tail(b: AudioBuffer): number {
  let t = ends.get(b); if (t !== undefined) return t; if (!b.length || !b.getChannelData) return b.duration || 0; const d = b.getChannelData(0); let peak = 0, i = d.length - 1;
  for (let k = 0; k < d.length; k++) peak = Math.max(peak, Math.abs(d[k]!)); while (i > 0 && Math.abs(d[i]!) < peak * 0.1) i--; ends.set(b, (t = i / b.sampleRate)); return t;
}
const ends = new WeakMap<AudioBuffer, number>();

/** Dekodiert mit einer eigenen Abtastrate: 24 statt 48 kHz halbiert den Speicher. Kann der Browser das nicht, gilt die Rate des Kontexts. */
const decoders = new Map<number, BaseAudioContext | null>();
function decoder(ctx: BaseAudioContext, rate: number | undefined): BaseAudioContext {
  if (!rate || rate === ctx.sampleRate || typeof OfflineAudioContext === 'undefined') return ctx;
  if (!decoders.has(rate)) { try { decoders.set(rate, new OfflineAudioContext(1, 1, rate)); } catch { decoders.set(rate, null); } } return decoders.get(rate) ?? ctx;
}

/** Lädt und dekodiert Klangdateien. Gleichzeitige Anfragen teilen sich einen Abruf; `limit` (Anzahl) und `maxBytes` begrenzen den Speicher (zuletzt benutzte bleiben). */
export class SoundCache {
  private ready = new Map<string, AudioBuffer>(); private pending = new Map<string, Promise<AudioBuffer | null>>(); private retry = new Retry();
  /** belegter Speicher in Byte */ bytes = 0;
  constructor(private base: string, private ctx: BaseAudioContext, private limit = Infinity, private maxBytes = Infinity) {}
  has(url: string) { return this.ready.has(url); }
  get(url: string): AudioBuffer | null { const b = this.ready.get(url); if (!b) return null; this.ready.delete(url); this.ready.set(url, b); return b; }
  /** null = nicht verfügbar (fehlt, unbrauchbar oder Wartezeit nach Netzfehler) */
  load(url: string, rate?: number): Promise<AudioBuffer | null> {
    const running = this.pending.get(url); if (running) return running;
    const b = this.get(url); if (b || this.retry.blocked(url)) return Promise.resolve(b);
    const p = this.fetch(url, rate).finally(() => this.pending.delete(url)); this.pending.set(url, p); return p;
  }
  private async fetch(url: string, rate?: number): Promise<AudioBuffer | null> {
    let forever = false;
    try {
      const r = await fetch(this.base + url); if (!r.ok) { forever = r.status < 500 && r.status !== 408 && r.status !== 429; throw new Error(String(r.status)); }
      const raw = await r.arrayBuffer(); forever = true; // ab hier liegt der Fehler an der Datei, nicht am Netz
      const b = await decoder(this.ctx, rate).decodeAudioData(raw); this.retry.clear(url); starts.set(b, findOnset(b)); if (b.duration < 3) tail(b); /* jetzt, nicht erst im Kampf */ this.ready.set(url, b); this.bytes += bytesOf(b); this.trim();
      return b;
    } catch (e) { console.warn('Audio fehlt:', url, e); this.retry.fail(url, forever); return null; }
  }
  /** Gibt alles frei, was `keep` nicht nennt. */
  keep(keep: (url: string) => boolean) { for (const [k, b] of this.ready) if (!keep(k)) { this.ready.delete(k); this.bytes -= bytesOf(b); } }
  /** Gibt mindestens `bytes` frei, Ältestes zuerst. */
  shrink(bytes: number) { for (const [k, b] of this.ready) { if (bytes <= 0) return; this.ready.delete(k); this.bytes -= bytesOf(b); bytes -= bytesOf(b); } }
  /** Ältestes zuerst; die eben geladene Datei bleibt auch dann, wenn sie allein das Maß sprengt. */
  private trim() { for (const [k, b] of this.ready) { if (this.ready.size < 2 || (this.ready.size <= this.limit && this.bytes <= this.maxBytes)) break; this.ready.delete(k); this.bytes -= bytesOf(b); } }
}
