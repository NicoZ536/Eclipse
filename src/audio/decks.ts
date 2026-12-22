import { Retry } from './sounds';

/** 0,05 s Stille (8 Bit, mono, 8 kHz) als Data-URI: schaltet ein Audio-Element in der Geste frei. */
function silentWav(): string {
  const n = 400, b = new Uint8Array(44 + n), v = new DataView(b.buffer), s = (o: number, t: string) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); };
  s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); s(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
  return 'data:audio/wav;base64,' + btoa(String.fromCharCode(...b));
}

interface Deck { el: HTMLAudioElement; gain: GainNode; /** laufende Datei, leer = frei */ file: string; /** Blende 0..1 */ level: number; /** play() hat schon einmal geklappt */ ok: boolean; /** letztes play() wurde abgelehnt */ denied: boolean }

/**
 * Musik- oder Ambientespur: zwei feste Audio-Elemente im Wechsel. iOS erlaubt play() je Element erst nach einer Geste;
 * darum werden die Elemente wiederverwendet und bei der ersten Berührung mit Stille gestartet (arm). Gestreamt statt
 * dekodiert, damit lange Stücke keinen Speicher belegen; Lautstärke nur über GainNode, da el.volume auf iOS wirkungslos ist.
 */
export class DeckBus {
  private decks: Deck[]; private current: Deck | null = null; private retry = new Retry(15_000); private silence = silentWav();
  constructor(private ctx: AudioContext, out: AudioNode, private base: string) {
    this.decks = [0, 1].map(() => {
      const el = new window.Audio(this.silence), gain = ctx.createGain(); el.preload = 'auto'; gain.gain.value = 0; ctx.createMediaElementSource(el).connect(gain).connect(out);
      const d: Deck = { el, gain, file: '', level: 0, ok: false, denied: false };
      el.addEventListener('error', () => { if (!d.file || !el.error) return; console.warn('Audio fehlt:', d.file, el.error.message); this.retry.fail(d.file, false); this.free(d); });
      return d;
    });
  }
  usable(file: string | undefined) { return !!file && !this.retry.blocked(file); }
  /** Synchron in einer Nutzergeste aufrufen: schaltet freie Elemente frei und setzt angehaltene Titel fort. */
  arm() { for (const d of this.decks) if (!d.file && !d.ok) this.start(d); this.resume(); }
  resume() { for (const d of this.decks) if (d.file && d.el.paused && !d.el.ended) this.start(d); }
  /** Vom Zeitgeber: abgelehnte Titel erneut versuchen, etwa wenn iOS nach einem Anruf den Kontext vor den Elementen freigibt. Vom Nutzer Angehaltenes bleibt stehen. */
  retryDenied() { for (const d of this.decks) if (d.denied && d.file && d.el.paused && !d.el.ended) this.start(d); }
  pause() { for (const d of this.decks) d.el.pause(); }
  /** Je Bild: zum gewünschten Titel überblenden. duck senkt für Sprache ab. */
  want(file: string | undefined, loop: boolean, duck: number, dt: number) {
    let on = file ? this.decks.find((d) => d.file === file) ?? null : null;
    if (file && !on && this.usable(file) && this.ctx.state === 'running') {
      on = this.decks.find((d) => !d.file) ?? this.decks.reduce((a, b) => (b.level < a.level ? b : a)); // dritter Titel während der Blende: leiseres Element
      on.file = file; on.level = 0; on.el.src = this.base + file; on.el.loop = loop; this.start(on);
    } else if (on && on !== this.current && on.el.ended) { on.el.currentTime = 0; this.start(on); }
    this.current = on;
    for (const d of this.decks) {
      if (!d.file) continue;
      // Einblenden erst, wenn wirklich etwas läuft; sonst platzt ein spät geladener Titel mit voller Lautstärke herein
      if (d !== on) d.level -= d.level * Math.min(1, dt * 1.8); else if (!d.el.paused && d.el.readyState >= 2) d.level += (1 - d.level) * Math.min(1, dt);
      d.gain.gain.value = d.level * duck; if (d !== on && d.level < 0.01) this.free(d);
    }
  }
  private free(d: Deck) { d.file = ''; d.level = 0; d.gain.gain.value = 0; d.el.pause(); d.el.loop = false; d.el.src = this.silence; }
  private start(d: Deck) {
    // Ablehnung (keine Geste, Anruf, Titelwechsel) ist erwartbar: ok bzw. paused bleiben stehen, die nächste Geste oder retryDenied() versucht es erneut
    d.el.play().then(() => { d.ok = true; d.denied = false; if (document.hidden) d.el.pause(); }, () => { d.denied = true; });
  }
}
