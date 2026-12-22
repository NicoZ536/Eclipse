import { LOOPS } from './music';
import { Retry } from './sounds';
import { SliceTrack } from './track';

/** 0,05 s Stille (8 Bit, mono, 8 kHz) als Data-URI: schaltet ein Audio-Element in der Geste frei. */
function silentWav(): string {
  const n = 400, b = new Uint8Array(44 + n), v = new DataView(b.buffer), s = (o: number, t: string) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); };
  s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); s(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
  return 'data:audio/wav;base64,' + btoa(String.fromCharCode(...b));
}

interface Deck { el: HTMLAudioElement; /** statt des Elements, wenn die Datei in LOOPS steht */ track: SliceTrack | null; gain: GainNode; /** laufende Datei, leer = frei */ file: string; /** Blende 0..1 */ level: number; /** play() hat schon einmal geklappt */ ok: boolean; /** letztes play() wurde abgelehnt */ denied: boolean }

/**
 * Musik- oder Ambientespur: zwei feste Audio-Elemente im Wechsel. iOS erlaubt play() je Element erst nach einer Geste;
 * darum werden die Elemente wiederverwendet und bei der ersten Berührung mit Stille gestartet (arm). Gestreamt statt
 * dekodiert, damit lange Stücke keinen Speicher belegen; Dateien aus LOOPS laufen stattdessen lückenlos über SliceTrack; Lautstärke nur über GainNode, da el.volume auf iOS wirkungslos ist.
 */
export class DeckBus {
  private decks: Deck[]; private current: Deck | null = null; private retry = new Retry(15_000); private silence = silentWav();
  constructor(private ctx: AudioContext, out: AudioNode, private base: string) {
    this.decks = [0, 1].map(() => {
      const el = new window.Audio(this.silence), gain = ctx.createGain(); el.preload = 'auto'; gain.gain.value = 0; ctx.createMediaElementSource(el).connect(gain).connect(out);
      const d: Deck = { el, track: null, gain, file: '', level: 0, ok: false, denied: false };
      el.addEventListener('error', () => { if (!d.file || !el.error) return; this.failed(d, el.error.message, false); });
      return d;
    });
  }
  private failed(d: Deck, message: string, forever: boolean) { console.warn('Audio fehlt:', d.file, message); this.retry.fail(d.file, forever); this.free(d); }
  /** belegt, angehalten und noch nicht zu Ende */ private halted(d: Deck) { const p = d.track ?? d.el; return !!d.file && p.paused && !p.ended; }
  usable(file: string | undefined) { return !!file && !this.retry.blocked(file); }
  /** Synchron in einer Nutzergeste aufrufen: schaltet freie Elemente frei und setzt angehaltene Titel fort. */
  arm() { for (const d of this.decks) if (!d.file && !d.ok) this.start(d); this.resume(); }
  resume() { for (const d of this.decks) if (this.halted(d)) this.start(d); }
  /** Vom Zeitgeber: abgelehnte Titel erneut versuchen, etwa wenn iOS nach einem Anruf den Kontext vor den Elementen freigibt. Vom Nutzer Angehaltenes bleibt stehen. */
  retryDenied() { for (const d of this.decks) if (d.denied && this.halted(d)) this.start(d); }
  pause() { for (const d of this.decks) { d.el.pause(); d.track?.pause(); } }
  /** Je Bild: zum gewünschten Titel überblenden. duck senkt für Sprache ab. */
  want(file: string | undefined, loop: boolean, duck: number, dt: number) {
    let on = file ? this.decks.find((d) => d.file === file) ?? null : null;
    if (file && !on && this.usable(file) && this.ctx.state === 'running') {
      on = this.decks.find((d) => !d.file) ?? this.decks.reduce((a, b) => (b.level < a.level ? b : a)); // dritter Titel während der Blende: leiseres Element
      this.free(on); const d = on, cut = LOOPS[file]; d.file = file;
      if (cut !== undefined) d.track = new SliceTrack(this.ctx, d.gain, this.base + file, loop ? cut : null, (m, forever) => this.failed(d, m, forever)); else { d.el.src = this.base + file; d.el.loop = loop; }
      this.start(d);
    } else if (on && on !== this.current && (on.track ?? on.el).ended) { if (!on.track) on.el.currentTime = 0; this.start(on); }
    this.current = on;
    for (const d of this.decks) {
      if (!d.file) continue; d.track?.tick();
      // Einblenden erst, wenn wirklich etwas läuft; sonst platzt ein spät geladener Titel mit voller Lautstärke herein
      if (d !== on) d.level -= d.level * Math.min(1, dt * 1.8); else if (d.track ? d.track.ready && !d.track.paused : !d.el.paused && d.el.readyState >= 2) d.level += (1 - d.level) * Math.min(1, dt);
      d.gain.gain.value = d.level * duck; if (d !== on && d.level < 0.01) this.free(d);
    }
  }
  private free(d: Deck) { d.track?.dispose(); d.track = null; d.file = ''; d.level = 0; d.gain.gain.value = 0; d.el.pause(); d.el.loop = false; d.el.src = this.silence; }
  private start(d: Deck) {
    // Ablehnung (keine Geste, Anruf, Titelwechsel) ist erwartbar: ok bzw. paused bleiben stehen, die nächste Geste oder retryDenied() versucht es erneut
    const p = d.track ?? d.el; p.play().then(() => { if (p === d.el) d.ok = true; d.denied = false; if (document.hidden) p.pause(); }, () => { d.denied = true; });
  }
}
