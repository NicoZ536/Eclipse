import { Retry } from './sounds';

/** 0,05 s Stille (8 Bit, mono, 8 kHz) als Data-URI: schaltet ein Audio-Element in der Geste frei. */
function silentWav(): string {
  const n = 400, b = new Uint8Array(44 + n), v = new DataView(b.buffer), s = (o: number, t: string) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); };
  s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); s(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
  return 'data:audio/wav;base64,' + btoa(String.fromCharCode(...b));
}

interface Deck { el: HTMLAudioElement; gain: GainNode; /** laufende Datei, leer = frei */ file: string; /** Blende 0..1 */ level: number; /** play() hat schon einmal geklappt */ ok: boolean; /** letztes play() wurde abgelehnt */ denied: boolean; /** Schleifenblende: 'in' beginnt gerade von vorn, 'out' läuft aus */ seam: '' | 'in' | 'out' }

/**
 * Musik- oder Ambientespur: zwei feste Audio-Elemente im Wechsel. iOS erlaubt play() je Element erst nach einer Geste;
 * darum werden die Elemente wiederverwendet und bei der ersten Berührung mit Stille gestartet (arm). Gestreamt statt
 * dekodiert, damit lange Stücke keinen Speicher belegen; Lautstärke nur über GainNode, da el.volume auf iOS wirkungslos ist.
 * blend > 0: Schleifen überblenden so viele Sekunden vor dem Ende auf das zweite Element, statt über el.loop mit Lücke neu zu beginnen.
 */
export class DeckBus {
  private decks: Deck[]; private current: Deck | null = null; private retry = new Retry(15_000); private silence = silentWav();
  constructor(private ctx: AudioContext, out: AudioNode, private base: string, private blend = 0) {
    this.decks = [0, 1].map(() => {
      const el = new window.Audio(this.silence), gain = ctx.createGain(); el.preload = 'auto'; gain.gain.value = 0; ctx.createMediaElementSource(el).connect(gain).connect(out);
      const d: Deck = { el, gain, file: '', level: 0, ok: false, denied: false, seam: '' };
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
    let on = file ? this.decks.find((d) => d.file === file && d.seam !== 'out') ?? null : null;
    if (file && !on && this.usable(file) && this.ctx.state === 'running') {
      on = this.decks.find((d) => !d.file) ?? this.decks.reduce((a, b) => (b.level < a.level ? b : a)); // dritter Titel während der Blende: leiseres Element
      on.file = file; on.level = 0; on.seam = ''; on.el.src = this.base + file; on.el.loop = loop; this.start(on);
    } else if (on && on !== this.current && on.el.ended) { on.el.currentTime = 0; this.start(on); }
    if (on && loop && this.blend) on = this.wrap(on);
    this.current = on;
    for (const d of this.decks) {
      if (!d.file) continue;
      if (d.seam && this.current && d.file === this.current.file && this.cross(d)) { d.gain.gain.value = d.level * duck; continue; }
      // Einblenden erst, wenn wirklich etwas läuft; sonst platzt ein spät geladener Titel mit voller Lautstärke herein
      if (d !== on) d.level -= d.level * Math.min(1, dt * 1.8); else if (!d.el.paused && d.el.readyState >= 2) d.level += (1 - d.level) * Math.min(1, dt);
      d.gain.gain.value = d.level * duck; if (d !== on && d.level < 0.01) this.free(d);
    }
  }
  /** Naht der Schleife: rechtzeitig vor dem Ende das andere Element von vorn starten. Ist es belegt oder die Datei zu kurz, übernimmt el.loop. */
  private wrap(d: Deck): Deck {
    const left = d.el.duration - d.el.currentTime, next = this.decks.find((x) => !x.file); if (d.seam || !next || !(d.el.duration > this.blend * 4) || left > this.blend || d.el.paused) return d;
    d.seam = 'out'; d.el.loop = false; next.file = d.file; next.level = 0; next.seam = 'in'; next.el.src = this.base + d.file; next.el.loop = true; this.start(next); return next;
  }
  /** Blende gleicher Leistung nach der Laufzeit; false, sobald das Element wieder normal geführt wird. */
  private cross(d: Deck): boolean {
    const k = d.seam === 'in' ? d.el.currentTime / this.blend : (d.el.duration - d.el.currentTime) / this.blend;
    if (d.seam === 'in') { if (k >= 1) { d.seam = ''; return false; } } else if (d.el.ended || !(k > 0.01)) { this.free(d); return true; }
    const v = Math.sin((Math.PI / 2) * Math.min(1, Math.max(0, k))); d.level = d.seam === 'in' ? v : Math.min(d.level, v); return true;
  }
  private free(d: Deck) { d.file = ''; d.seam = ''; d.level = 0; d.gain.gain.value = 0; d.el.pause(); d.el.loop = false; d.el.src = this.silence; }
  private start(d: Deck) {
    // Ablehnung (keine Geste, Anruf, Titelwechsel) ist erwartbar: ok bzw. paused bleiben stehen, die nächste Geste oder retryDenied() versucht es erneut
    d.el.play().then(() => { d.ok = true; d.denied = false; if (document.hidden) d.el.pause(); }, () => { d.denied = true; });
  }
}
