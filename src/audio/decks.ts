import { addressOf } from './address';
import type { Mark } from './accents';
import { TRACKS } from './music';
import { gridOf } from './raster';
import { Retry } from './sounds';
import { dbToGain } from './space';
import { OUTRO, SliceTrack, WHILE_LOADING } from './track';

/** 0,05 s Stille (8 Bit, mono, 8 kHz) als Data-URI: schaltet ein Audio-Element in der Geste frei. */
function silentWav(): string {
  const n = 400, b = new Uint8Array(44 + n), v = new DataView(b.buffer), s = (o: number, t: string) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); };
  s(0, 'RIFF'); v.setUint32(4, 36 + n, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); s(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44);
  return 'data:audio/wav;base64,' + btoa(String.fromCharCode(...b));
}

/** Vorlauf eines Abschnittswechsels in s: So lange braucht das Dekodieren höchstens. */ const LEAD = 0.5;
/** Schichten beginnen so viele s vor dem Schlag, damit sie auf ihm voll da sind; Gehen und Kommen des Betts */ const SWELL = 0.03, LEAVE = 0.6, RETURN = 0.35;
/** Unter dem Phasenakzent sinkt das alte Stück, statt zu verstummen: dB, Tiefpass in Hz, Dauer in s */ const DIP = -12, DIP_HZ = 700, DIP_IN = 0.6;
/** Einstellung einer Musik je Zustand. `at`: Kontextzeit, ab der sie gilt; 0 = gleich */
export interface Voicing { level: number; /** Bett in dB, -Infinity = stumm */ bed: number; at: number }
/** Einsatz und Phasenwechsel eines Bossstücks, siehe ScoreState */
export interface Cueing { section: number; /** 0 = gleich, Infinity = nur bereitlegen */ start: number; jump: number; dip: boolean }
const PLAIN: Cueing = { section: 0, start: 0, jump: 0, dip: false };
interface Deck { el: HTMLAudioElement; /** statt des Elements, wenn die Datei in TRACKS steht */ track: SliceTrack | null; /** Ausgang des Stücks: Pegel des Betts, beim Phasenwechsel dumpf */ bed: { gain: GainNode; air: BiquadFilterNode } | null; /** wartet auf seinen Einsatz */ held: boolean; /** zuletzt eingestellt */ set: string; gain: GainNode; /** Ausgänge früherer Abschnitte bis zu ihrem Verklingen */ old: { gain: GainNode; at: number }[]; /** Regler der Kampfschicht: Schlagwerk (links), Blech (rechts) */ stems: GainNode[]; /** Abschnitt des Stücks */ section: number; /** Pegel dieses Stücks; bleibt beim Ausblenden stehen */ trim: number; /** laufende Datei, leer = frei */ file: string; /** Blende 0..1 */ level: number; /** play() hat schon einmal geklappt */ ok: boolean; /** letztes play() wurde abgelehnt */ denied: boolean; /** Schleifenblende: 'in' beginnt gerade von vorn, 'out' läuft aus */ seam: '' | 'in' | 'out' }

/**
 * Musik- oder Ambientespur: zwei feste Audio-Elemente im Wechsel. iOS erlaubt play() je Element erst nach einer Geste;
 * darum werden die Elemente wiederverwendet und bei der ersten Berührung mit Stille gestartet (arm). Gestreamt statt
 * dekodiert, damit lange Stücke keinen Speicher belegen; Dateien aus TRACKS laufen stattdessen lückenlos über SliceTrack, bei Gebieten mit Kampfschicht; Lautstärke nur über GainNode, da el.volume auf iOS wirkungslos ist.
 * blend > 0: Schleifen überblenden so viele Sekunden vor dem Ende auf das zweite Element, statt über el.loop mit Lücke neu zu beginnen. Dateien aus TRACKS brauchen das nicht.
 */
export class DeckBus {
  private decks: Deck[]; private current: Deck | null = null; private retry = new Retry(15_000); private silence = silentWav();
  constructor(private ctx: AudioContext, out: AudioNode, private base: string, private blend = 0) {
    this.decks = [0, 1].map(() => {
      const el = new window.Audio(this.silence), gain = ctx.createGain(); el.preload = 'auto'; gain.gain.value = 0; ctx.createMediaElementSource(el).connect(gain).connect(out);
      const d: Deck = { el, track: null, bed: null, old: [], held: false, set: '', gain, stems: [], section: 0, trim: 1, file: '', level: 0, ok: false, denied: false, seam: '' };
      el.addEventListener('error', () => { if (!d.file || !el.error) return; this.failed(d, el.error.message, false); });
      return d;
    });
  }
  private failed(d: Deck, message: string, forever: boolean) { console.warn('Audio fehlt:', d.file, message); this.retry.fail(d.file, forever); this.free(d); }
  /** belegt, angehalten und noch nicht zu Ende */ private halted(d: Deck) { const p = d.track ?? d.el; return !!d.file && !d.held && p.paused && !p.ended; }
  /** Eine Welt lädt: Die Musik nimmt nur, was sie bis dahin braucht */ lent = false;
  usable(file: string | undefined) { return !!file && !this.retry.blocked(file); }
  /** Synchron in einer Nutzergeste aufrufen: schaltet freie Elemente frei und setzt angehaltene Titel fort. */
  arm() { for (const d of this.decks) if (!d.file && !d.ok) this.start(d); this.resume(); }
  resume() { for (const d of this.decks) if (this.halted(d)) this.start(d); }
  /** Vom Zeitgeber: abgelehnte Titel erneut versuchen, etwa wenn iOS nach einem Anruf den Kontext vor den Elementen freigibt. Vom Nutzer Angehaltenes bleibt stehen. */
  retryDenied() { for (const d of this.decks) if (d.denied && this.halted(d)) this.start(d); }
  pause() { for (const d of this.decks) { d.el.pause(); d.track?.pause(); } }
  /** Der laufende Titel ist verklungen (nur ohne Schleife) */ get ended() { const d = this.current; return !!d && (d.track ?? d.el).ended; }
  /** Kontextzeit der nächsten Marke im Raster des laufenden Stücks, frühestens `lead` s von jetzt; null ohne Raster */
  mark: Mark = (unit, lead) => { const d = this.current, p = d ? TRACKS[d.file] : undefined; return p?.beats.length && d!.track?.ready ? d!.track.nextMark(gridOf(p)[unit], lead) : null; };
  /** Das laufende Stück hat eigene Spuren für Schlagwerk und Blech */ get layered() { return !!this.current?.stems.length; }
  /** Dauer eines Takts des laufenden Stücks in s */ get barTime() { const p = this.current ? TRACKS[this.current.file] : undefined; return p?.beats.length ? gridOf(p).barTime : undefined; }
  /** dekodierter Speicher in Byte */ get bytes() { return this.decks.reduce((s, d) => s + (d.track?.decoded ?? 0), 0); }
  /**
   * Je Bild: zum gewünschten Titel überblenden. trim ist der Pegel des Stücks, `cue` Abschnitt und Einsatz (Boss), `fall` das Tempo des Ausblendens je Sekunde.
   */
  want(file: string | undefined, loop: boolean, trim: number, dt: number, cue: Cueing = PLAIN, fall = 1.8) {
    const { section } = cue;
    let on = file ? this.decks.find((d) => d.file === file && d.seam !== 'out') ?? null : null;
    if (file && !on && this.usable(file) && this.ctx.state === 'running') {
      on = this.decks.find((d) => !d.file) ?? this.decks.reduce((a, b) => (b.level < a.level ? b : a)); // dritter Titel während der Blende: leiseres Element
      this.free(on); const d = on, piece = TRACKS[file]; d.file = file; d.trim = trim; d.section = section;
      if (piece) { const part = loop ? piece.loops[section] ?? piece.loops[0] ?? null : null; d.bed = this.bedOf(d); d.track = new SliceTrack(this.ctx, [d.bed.air, ...(piece.files.length > 1 ? [this.stems(d)] : [])], piece.files.map((f) => addressOf(this.base, f)), part, (m, forever) => this.failed(d, m, forever), section && part ? part[0] : 0); } else { d.el.src = addressOf(this.base, file); d.el.loop = loop; }
      d.held = !!piece && cue.start === Infinity; if (piece && cue.start && !d.held) this.enter(d, cue.start); else if (!d.held) this.start(d);
    } else if (on?.held && cue.start !== Infinity) { on.held = false; if (cue.start) this.enter(on, cue.start); else this.start(on);
    } else if (on && on !== this.current && (on.track ?? on.el).ended) { if (!on.track) on.el.currentTime = 0; this.start(on); }
    if (on && loop && this.blend && !on.track) on = this.wrap(on);
    this.current = on; if (on) { on.trim += (trim - on.trim) * Math.min(1, dt * 2); if (on.track && on.section !== section) this.move(on, section, cue); }
    for (const d of this.decks) {
      if (!d.file) continue; d.track?.spare(d !== on ? OUTRO : this.lent ? WHILE_LOADING : 0); d.track?.tick(); while (d.old[0] && d.old[0].at < this.ctx.currentTime) d.old.shift()!.gain.disconnect();
      if (d.seam && this.current && d.file === this.current.file && this.cross(d)) { d.gain.gain.value = d.level * d.trim; continue; }
      // Einblenden erst, wenn wirklich etwas läuft; sonst platzt ein spät geladener Titel mit voller Lautstärke herein
      if (d !== on) d.level -= d.level * Math.min(1, dt * fall); else if (d.track ? d.track.ready && !d.track.paused : !d.el.paused && d.el.readyState >= 2) d.level += (1 - d.level) * Math.min(1, dt);
      d.gain.gain.value = d.level * d.trim; if (d !== on && d.level < 0.01) this.free(d);
    }
  }
  /** Kampfschicht: links Schlagwerk, rechts Blech, beide in die Mitte; anfangs stumm */
  private stems(d: Deck): AudioNode {
    const split = this.ctx.createChannelSplitter(2); d.stems = [0, 1].map((c) => { const g = this.ctx.createGain(); g.gain.value = 0; split.connect(g, c); g.connect(d.gain); return g; }); return split;
  }
  private bedOf(d: Deck) { const gain = this.ctx.createGain(), air = this.ctx.createBiquadFilter(); air.type = 'lowpass'; air.Q.value = -3; air.frequency.value = 20000; air.connect(gain).connect(d.gain); return { gain, air }; }
  /** Schlagwerk, Blech und Bett nach Zustand. Alles ist auf der Uhr des Kontexts geplant, darum auf den Schlag genau. */
  voice(v: Voicing) {
    const d = this.current; if (!d?.track || !d.bed) return; const key = `${v.level}/${v.bed}/${v.at}`; if (key === d.set) return; const fresh = !d.set; d.set = key;
    const now = this.ctx.currentTime, at = Math.max(now, v.at);
    /* Was auf dem Schlag einsetzt (`beat`), schwillt kurz davor an und steht dann voll da; alles andere kommt und geht ab dem Schlag. */
    const move = (p: AudioParam, to: number, beat: boolean) => { if (fresh) { p.value = to; return; } const up = to > p.value + 1e-3, from = up && beat ? Math.max(now, at - SWELL) : at; p.cancelScheduledValues(from); p.setTargetAtTime(to, from, up ? (beat ? Math.max(0.006, (at - from) / 3) : RETURN) : LEAVE); };
    for (const [i, g] of d.stems.entries()) move(g.gain, v.level > i ? 1 : 0, true); move(d.bed.gain.gain, v.bed === -Infinity ? 0 : dbToGain(v.bed), v.level > 0);
  }
  /** Der erste Ton fällt auf die Zeit `at`; dafür gibt es keine Einblendung. */
  private enter(d: Deck, at: number) { d.level = 1; void d.track!.startAt(at); if (document.hidden) d.track!.pause(); }
  /** Neuer Abschnitt: auf die verabredete Zeit des Akzents, sonst auf der nächsten Eins. Liegt keine im Eingeplanten, wird es im nächsten Bild erneut versucht. */
  private move(d: Deck, section: number, cue: Cueing) {
    const p = TRACKS[d.file], to = p?.loops[section], old = d.bed; if (!p || !to || !old) { d.section = section; return; } const now = this.ctx.currentTime, at = cue.jump || (d.track!.ready ? d.track!.nextMark(gridOf(p).bar, LEAD) : now); if (at === null) return;
    d.section = section; if (!cue.dip) return d.track!.jump(to, at);
    const g = old.gain.gain, f = old.air.frequency, end = Math.min(at, now + DIP_IN); g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(dbToGain(DIP), end); f.setValueAtTime(20000, now); f.exponentialRampToValueAtTime(DIP_HZ, end);
    d.bed = this.bedOf(d); d.track!.jump(to, at, d.bed.air); d.old.push({ ...old, at: at + 0.5 });
  }
  /** Naht der Schleife: rechtzeitig vor dem Ende das andere Element von vorn starten. Ist es belegt oder die Datei zu kurz, übernimmt el.loop. */
  private wrap(d: Deck): Deck {
    const left = d.el.duration - d.el.currentTime, next = this.decks.find((x) => !x.file); if (d.seam || !next || !(d.el.duration > this.blend * 4) || left > this.blend || d.el.paused) return d;
    d.seam = 'out'; d.el.loop = false; next.file = d.file; next.trim = d.trim; next.level = 0; next.seam = 'in'; next.el.src = addressOf(this.base, d.file); next.el.loop = true; this.start(next); return next;
  }
  /** Blende gleicher Leistung nach der Laufzeit; false, sobald das Element wieder normal geführt wird. */
  private cross(d: Deck): boolean {
    const k = d.seam === 'in' ? d.el.currentTime / this.blend : (d.el.duration - d.el.currentTime) / this.blend;
    if (d.seam === 'in') { if (k >= 1) { d.seam = ''; return false; } } else if (d.el.ended || !(k > 0.01)) { this.free(d); return true; }
    const v = Math.sin((Math.PI / 2) * Math.min(1, Math.max(0, k))); d.level = d.seam === 'in' ? v : Math.min(d.level, v); return true;
  }
  private free(d: Deck) { d.track?.dispose(); d.track = null; for (const g of d.stems) g.disconnect(); d.stems = []; d.bed?.gain.disconnect(); d.bed = null; for (const o of d.old) o.gain.disconnect(); d.old = []; d.held = false; d.set = ''; d.file = ''; d.seam = ''; d.level = 0; d.gain.gain.value = 0; d.el.pause(); d.el.loop = false; d.el.src = this.silence; }
  private start(d: Deck) {
    // Ablehnung (keine Geste, Anruf, Titelwechsel) ist erwartbar: ok bzw. paused bleiben stehen, die nächste Geste oder retryDenied() versucht es erneut
    const p = d.track ?? d.el; p.play().then(() => { if (p === d.el) d.ok = true; d.denied = false; if (document.hidden) p.pause(); }, () => { d.denied = true; });
  }
}
