import { addressOf } from './address';
/** Merkt sich gescheiterte Dateien, damit im Kampf nicht jeder Treffer einen neuen Abruf auslöst. */
export class Retry {
  private map = new Map<string, { n: number; until: number }>();
  constructor(private baseMs = 4000) {}
  blocked(url: string) { return (this.map.get(url)?.until ?? 0) > performance.now(); }
  /** Endgültig: fehlt oder ist unbrauchbar */ gone(url: string) { return this.map.get(url)?.until === Infinity; }
  /** forever: Datei fehlt oder ist unbrauchbar. Sonst wächst die Wartezeit bis höchstens 5 Minuten. */
  fail(url: string, forever: boolean) { const n = (this.map.get(url)?.n ?? 0) + 1; this.map.set(url, { n, until: forever ? Infinity : performance.now() + Math.min(300_000, this.baseMs * 2 ** (n - 1)) }); }
  clear(url: string) { this.map.delete(url); }
  /** Eine andere Datei kam eben an, das Netz ist also wieder da: Wer nur darauf wartet, darf sofort. */
  wake() { for (const v of this.map.values()) if (v.until !== Infinity) v.until = 0; }
}

/**
 * Vorrat: geladene, aber noch nicht dekodierte Dateien. Der langsame Teil, das Netz, ist damit erledigt, bevor ein Klang gebraucht wird;
 * das Dekodieren aus dem Vorrat dauert je Datei wenige Millisekunden und liegt neben dem Hauptfaden.
 */
export class Larder {
  private held = new Map<string, ArrayBuffer>(); private running = new Map<string, Promise<ArrayBuffer | null>>(); private retry = new Retry(); /** belegter Speicher in Byte */ bytes = 0;
  constructor(private base: string) {}
  has(url: string) { return this.held.has(url); }
  /** Byte, 0 = nicht da */ size(url: string) { const b = this.held.get(url); return b ? b.byteLength || 1 : 0; }
  blocked(url: string) { return this.retry.blocked(url); } gone(url: string) { return this.retry.gone(url); }
  /** Holt eine Datei und legt sie ab. Nachrangig im Netz, damit Musik und Spiel zuerst kommen. */
  async stock(url: string): Promise<boolean> { if (this.held.has(url)) return true; const b = await this.get(url); if (b) this.put(url, b); return !!b; }
  put(url: string, b: ArrayBuffer) { if (!this.held.has(url)) { this.held.set(url, b); this.bytes += b.byteLength || 0; } }
  /** Nimmt eine Datei heraus oder holt sie; null = nicht verfügbar */
  async take(url: string): Promise<ArrayBuffer | null> {
    const b = this.held.get(url) ?? (await this.get(url)), kept = this.held.get(url); if (kept) { this.held.delete(url); this.bytes -= kept.byteLength || 0; } return b;
  }
  /** Gibt alles frei, was `keep` nicht nennt. */
  keep(keep: (url: string) => boolean) { for (const [k, b] of this.held) if (!keep(k)) { this.held.delete(k); this.bytes -= b.byteLength || 0; } }
  private get(url: string): Promise<ArrayBuffer | null> {
    // Dekodieren entwertet den Speicherblock: Wer auf denselben Abruf mitwartet, bekommt eine eigene Kopie, sonst läge im Vorrat ein leerer
    const running = this.running.get(url); if (running) return running.then((b) => b && b.slice(0)); if (this.retry.blocked(url)) return Promise.resolve(null);
    const p = this.fetch(url).finally(() => this.running.delete(url)); this.running.set(url, p); return p;
  }
  private async fetch(url: string): Promise<ArrayBuffer | null> {
    let forever = false;
    try { const r = await fetch(addressOf(this.base, url), { priority: 'low' }); if (!r.ok) { forever = r.status < 500 && r.status !== 408 && r.status !== 429; throw new Error(String(r.status)); } const raw = await r.arrayBuffer(); this.retry.clear(url); this.retry.wake(); return raw; }
    catch (e) { console.warn('Audio fehlt:', url, e); this.retry.fail(url, forever); return null; }
  }
}

/** Sperrbildschirm, Anruf, Hintergrund: Dann kann iOS das Dekodieren abbrechen, obwohl die Datei gut ist. */
export const interrupted = (ctx: BaseAudioContext) => !!globalThis.document?.hidden || (ctx.state as string) === 'interrupted';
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

/** Gekürzte Dateien enden mitten im leisen Rest (rund 55 dB unter der Spitze): die letzten ms weich ausblenden, damit in der Stille kein Knacks steht. Schleifen kehren mindestens 50 ms vor dem Dateiende um. */
const SOFT = 0.012, HUSHED = 2e-4;
export function soften(b: AudioBuffer) {
  if (!b.length || !b.getChannelData) return; const n = Math.min(b.length, Math.round(b.sampleRate * SOFT));
  for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c), from = d.length - n; let top = 0; for (let i = from; i < d.length; i++) top = Math.max(top, Math.abs(d[i]!)); if (top > HUSHED) for (let i = 0; i < n; i++) d[from + i]! *= (n - 1 - i) / n; }
}

/** Dekodiert mit einer eigenen Abtastrate: 24 statt 48 kHz halbiert den Speicher. Kann der Browser das nicht, gilt die Rate des Kontexts. */
const decoders = new Map<number, BaseAudioContext | null>();
function decoder(ctx: BaseAudioContext, rate: number | undefined): BaseAudioContext {
  if (!rate || rate === ctx.sampleRate || typeof OfflineAudioContext === 'undefined') return ctx;
  if (!decoders.has(rate)) { try { decoders.set(rate, new OfflineAudioContext(1, 1, rate)); } catch { decoders.set(rate, null); } } return decoders.get(rate) ?? ctx;
}

/** Dekodiert Klangdateien und hält sie bereit. Gleichzeitige Anfragen teilen sich einen Abruf; `limit` (Anzahl) und `maxBytes` begrenzen den Speicher (zuletzt benutzte bleiben). */
export class SoundCache {
  private ready = new Map<string, AudioBuffer>(); private pending = new Map<string, Promise<AudioBuffer | null>>(); private retry = new Retry(); private larder: Larder;
  /** belegter Speicher in Byte */ bytes = 0; /** Was die Lage verlangt, weicht nie. */ wanted: (url: string) => boolean = () => false; /** Im Kampf wird nur auf ausdrücklichen Wunsch dekodiert. */ held: () => boolean = () => false; /** Die kleine Rohdatei bleibt nach dem Dekodieren im Vorrat, statt später neu zu laden. */ lasting = false;
  constructor(base: string, private ctx: BaseAudioContext, private limit = Infinity, private maxBytes = Infinity, larder?: Larder) { this.larder = larder ?? new Larder(base); }
  has(url: string) { return this.ready.has(url); }
  get(url: string): AudioBuffer | null { const b = this.ready.get(url); if (!b) return null; this.ready.delete(url); this.ready.set(url, b); return b; }
  /** null = nicht verfügbar (fehlt, unbrauchbar oder Wartezeit nach Netzfehler) */
  load(url: string, rate?: number, now = false): Promise<AudioBuffer | null> {
    const running = this.pending.get(url); if (running) return running;
    const b = this.get(url); if (b || this.retry.blocked(url) || (this.larder.blocked(url) && !this.larder.has(url))) return Promise.resolve(b);
    const p = this.decode(url, rate, now).finally(() => this.pending.delete(url)); this.pending.set(url, p); return p;
  }
  private async decode(url: string, rate?: number, now = false): Promise<AudioBuffer | null> {
    const raw = await this.larder.take(url); if (!raw) return null; if (!now && this.held()) { this.larder.put(url, raw); return null; } // der Kampf begann, während das Netz noch lieferte
    if (this.lasting) this.larder.put(url, raw.slice(0));
    const cut = interrupted(this.ctx);
    try {
      const b = await decoder(this.ctx, rate).decodeAudioData(raw); this.retry.clear(url); soften(b); starts.set(b, findOnset(b)); if (b.duration < 3) tail(b); /* jetzt, nicht erst im Kampf */ this.ready.set(url, b); this.bytes += bytesOf(b); this.trim(url); return b;
    } catch (e) { console.warn('Audio fehlt:', url, e); this.retry.fail(url, !cut && !interrupted(this.ctx)); return null; } // sonst liegt der Fehler an der Datei, nicht am Netz
  }
  private drop(url: string, b: AudioBuffer) { this.ready.delete(url); this.bytes -= bytesOf(b); }
  /** Belegt von dem, was nicht weicht, in Byte */
  get fixed() { let s = 0; for (const [k, b] of this.ready) if (this.wanted(k)) s += bytesOf(b); return s; }
  /** Gibt alles frei, was `keep` nicht nennt. */
  keep(keep: (url: string) => boolean) { for (const [k, b] of this.ready) if (!keep(k)) this.drop(k, b); }
  /** Gibt möglichst `bytes` frei, Ältestes zuerst, Verlangtes nur mit `all`. Liefert, was noch fehlt. */
  shrink(bytes: number, all = false): number { for (const [k, b] of this.ready) { if (bytes <= 0) break; if (!all && this.wanted(k)) continue; this.drop(k, b); bytes -= bytesOf(b); } return bytes; }
  /** Ältestes zuerst, Verlangtes nie; die eben geladene Datei bleibt auch dann, wenn sie allein das Maß sprengt. */
  private trim(fresh: string) { for (const [k, b] of this.ready) { if (this.ready.size <= this.limit && this.bytes <= this.maxBytes) break; if (k !== fresh && !this.wanted(k)) this.drop(k, b); } }
}
