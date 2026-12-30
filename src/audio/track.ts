import { firstFrom } from './raster';
import { interrupted } from './sounds';

/** Länge eines MP3-Rahmens in Abtastwerten */ const FRAME = 1152;
/** Vor- und Nachlauf je Abschnitt in Rahmen: der Decoder braucht Anlauf, die Blende etwas Überstand */ const PRE = 4, POST = 4;
/** Blende zwischen zwei Abschnitten in s. Beide Seiten tragen dasselbe Signal, darum linear. */ const BLEND = 0.01;
/** Einblenden nach einem Sprung: kürzer, damit der Anschlag auf der Eins stehen bleibt; so lange klingt das Alte aus */ const ENTER = 0.003, LEAVE = 0.02;
/** Länge eines Abschnitts und Mindestvorrat in s; dekodiert liegen höchstens drei je Datei im Speicher (rund 3,5 MB). */ const SLICE = 3;
/** Vorrat in s, solange das Stück ausblendet (knapp 3) und solange eine Welt lädt; darunter lädt es in jedem Fall weiter */ export const OUTRO = 4, WHILE_LOADING = 12; const LOW = 5;
const KBPS = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];

/** Schleife in Abtastwerten der Datei; null = einmal abspielen */
export type Loop = readonly [start: number, end: number] | null;

/** Rahmenlänge in Byte; 0 = nicht geeignet. Erwartet MPEG-1 Layer III mit 48 kHz, fester Bitrate, ohne ID3 (jeder Rahmen gleich lang). */
export function frameBytes(b: Uint8Array): number {
  const ok = b.length > 3 && b[0] === 0xff && (b[1]! & 0xfe) === 0xfa && (b[2]! & 0x0c) === 0x04; return ok ? 3 * (KBPS[b[2]! >> 4] ?? 0) : 0;
}

interface Layer { url: string; out: AudioNode; data: Uint8Array; have: number; done: boolean; bytes: number; /** ausgefallen */ lost: boolean; /** Abruf ausgesetzt, siehe `spare` */ off: boolean }

/**
 * Langes Musikstück ohne Lücke an der Schleifennaht. `loop` an Audio-Elementen setzt in Safari hörbar aus, ein ganz dekodiertes Stück belegt rund 50 MB.
 * Hier bleibt die Datei komprimiert im Speicher; Abschnitte werden einzeln dekodiert und auf den Abtastwert genau aneinandergereiht.
 * Die Verzögerung des Decoders ist für jeden Abschnitt gleich und hebt sich darum auf. Voraussetzung: MP3 ohne Bitreservoir, siehe docs/MUSIK.md.
 * Mehrere Dateien (Bett und Kampfschicht) laufen auf derselben Uhr und bleiben darum auf den Abtastwert beisammen. Fehlt eine Schicht, spielt das Bett allein.
 */
export class SliceTrack {
  paused = true; ended = false; /** etwas Hörbares ist eingeplant */ ready = false;
  private layers: Layer[]; private net = new AbortController();
  /** nächster Abschnitt: Stelle in der Datei und Zeit im Kontext (0 = sofort) */ private next = 0; private at = 0;
  /** `at` ist fest verabredet (Einsatz oder Sprung): Kommt das Dekodieren zu spät, wird der Anfang übersprungen statt verschoben. */ private fixed = false;
  /** vorgemerkter Sprung hinter dem Eingeplanten */ private leap: { loop: NonNullable<Loop>; at: number; out: AudioNode | undefined } | null = null;
  private busy = false; /** nach einer Unterbrechung: vorher nicht wieder dekodieren, performance.now() */ private again = 0; /** zählt hoch, sobald laufende Dekodierungen ungültig werden */ private gen = 0;
  private live = new Set<{ src: AudioBufferSourceNode; gain: GainNode; from: number; start: number; len: number; bytes: number }>();
  /** Je Datei ein Ausgang. `from`: Einstieg in Abtastwerten, etwa der Abschnitt einer späteren Bossphase. */
  constructor(private ctx: AudioContext, out: AudioNode | AudioNode[], url: string | string[], private loop: Loop, private onError: (message: string, forever: boolean) => void, from = 0) {
    const outs = [out].flat(); this.next = from; this.layers = [url].flat().map((u, i) => ({ url: u, out: outs[i]!, data: new Uint8Array(0), have: 0, done: false, bytes: 0, lost: false, off: false })); for (const l of this.layers) void this.fetch(l);
  }
  /** Grundschicht vollständig geladen */ get done() { return this.layers[0]!.done; }
  /** Belegter Speicher für dekodierte Abschnitte samt Vor- und Nachlauf in Byte (Stereo, 32 Bit) */
  get decoded() { let s = 0; for (const l of this.live) s += l.bytes; return s; }

  async play() { if (!this.paused) return; if (this.ended) this.next = 0; this.paused = this.ended = false; this.at = 0; this.fixed = false; this.tick(); }
  /** Wie play(), aber der erste Ton fällt genau auf die Zeit `at` der Kontextuhr. */
  async startAt(at: number) { if (!this.paused) return; this.paused = this.ended = false; this.at = at; this.fixed = true; this.tick(); }
  pause() {
    if (this.paused) return; this.paused = true; const now = this.ctx.currentTime;
    const l = [...this.live].filter((x) => now < x.start + x.len).sort((x, y) => x.start - y.start)[0]; // laufender oder nächster Abschnitt
    if (l) this.next = l.from + Math.round(Math.max(0, now - l.start) * 48000); if (this.leap) this.land(this.leap); this.silence();
  }
  /**
   * Die Leitung gehört gerade anderem: Mehr als `ahead` Sekunden Vorrat lädt das Stück dann nicht, 0 = wieder alles. Gebraucht wird das, während es ausblendet und während eine Welt lädt.
   * Weitergeladen wird ohne Lücke: rechtzeitig, bevor der Vorrat ausgeht, auch wenn es nötig bleibt.
   */
  spare(ahead: number) {
    if (ahead === this.sparing) return; this.sparing = ahead; this.short = false; if (ahead) this.enough(); else this.resume();
  }
  private sparing = 0; /** Der Vorrat ging aus: Bis auf Weiteres lädt es zu Ende */ private short = false;
  /** Vorrat hinter der nächsten Stelle, s */ private get stock() { const bed = this.layers[0]!; return bed.bytes ? ((bed.have / bed.bytes) * FRAME - this.next) / 48000 : 0; }
  private resume() { for (const l of this.layers) if (l.off) { l.off = false; void this.fetch(l); } }
  /** Setzt die Abrufe aus, sobald der Vorrat reicht */
  private enough() { if (!this.sparing || this.short || this.layers[0]!.done || this.stock < this.sparing || this.layers.some((l) => l.off)) return; for (const l of this.layers) if (!l.done && !l.lost) l.off = true; this.net.abort(); this.net = new AbortController(); }
  /** Gibt alles frei; danach nicht mehr benutzen. */
  dispose() { this.paused = true; this.net.abort(); this.silence(); for (const l of this.layers) l.data = new Uint8Array(0); }
  /** Stelle in der Datei zur Zeit t in Abtastwerten; null, wenn dann nichts eingeplant ist */
  position(t: number): number | null { for (const l of this.live) if (t >= l.start && t < l.start + l.len) return l.from + (t - l.start) * 48000; return null; }
  /** Zeit der nächsten Stelle aus `marks` (Abtastwerte, aufsteigend) frühestens `lead` s von jetzt. Hinter dem Eingeplanten wird entlang der Schleife weitergerechnet; null, solange nichts läuft. */
  nextMark(marks: readonly number[], lead: number): number | null {
    const from = this.ctx.currentTime + lead; let best: number | null = null;
    for (const l of this.live) { const m = marks[firstFrom(marks, l.from + Math.max(0, from - l.start) * 48000 - 1e-3)]; if (m === undefined || m >= l.from + l.len * 48000) continue; const t = l.start + (m - l.from) / 48000; if (best === null || t < best) best = t; }
    if (best !== null || !this.live.size) return best;
    let pos = this.next, t = this.at, loop = this.loop; const { leap } = this;
    if (leap) { if (from < leap.at) { const m = marks[firstFrom(marks, pos + Math.max(0, from - t) * 48000)]; if (m !== undefined && t + (m - pos) / 48000 < leap.at) return t + (m - pos) / 48000; } loop = leap.loop; pos = loop[0]; t = leap.at; }
    if (from > t) { const ahead = pos + (from - t) * 48000, n = loop && ahead >= loop[1] ? (ahead - loop[0]) % (loop[1] - loop[0]) + loop[0] : ahead; pos = n; t = from; }
    const m = marks[firstFrom(marks, pos)]; if (m !== undefined && (!loop || m < loop[1])) return t + (m - pos) / 48000;
    if (!loop) return null; const again = marks[firstFrom(marks, loop[0])]; return again === undefined || again >= loop[1] ? null : t + (loop[1] - pos + again - loop[0]) / 48000;
  }
  /** Springt zur Zeit `at` (Kontextuhr) an den Anfang einer anderen Schleife. Das Laufende klingt bis dahin weiter und verschwindet in 20 ms. `out`: eigener Ausgang für das Neue, damit das Alte bis dahin anders klingen darf. */
  jump(loop: NonNullable<Loop>, at: number, out?: AudioNode) {
    this.gen++; this.busy = false; this.leap = null; const now = this.ctx.currentTime, t = Math.max(at, now + 0.05), leap = { loop, at: this.live.size ? t : 0, out };
    if (this.live.size && t > this.at + 1e-6) this.leap = leap; else this.land(leap); // liegt der Sprung noch nicht im Eingeplanten, wird bis dorthin weitergespielt
    for (const l of this.live) if (l.start >= t) { l.src.onended = null; l.src.stop(); l.src.disconnect(); l.gain.disconnect(); this.live.delete(l); } else if (l.start + l.len > t) this.leave(l, t);
    this.tick();
  }
  private leave(l: { src: AudioBufferSourceNode; gain: GainNode; start: number; len: number }, t: number) { const g = l.gain.gain; g.cancelScheduledValues(t); g.setValueAtTime(1, t); g.linearRampToValueAtTime(0, t + LEAVE); l.src.stop(t + LEAVE + 0.005); l.len = t - l.start; }
  private land(l: { loop: NonNullable<Loop>; at: number; out: AudioNode | undefined }) { this.leap = null; this.loop = l.loop; this.next = l.loop[0]; this.at = l.at; this.fixed = l.at > 0; if (l.out) this.layers[0]!.out = l.out; }
  private silence() { this.gen++; this.busy = false; for (const l of this.live) { l.src.onended = null; l.src.stop(); l.src.disconnect(); l.gain.disconnect(); } this.live.clear(); }

  private async fetch(l: Layer) {
    let forever = false; const { signal } = this.net, had = l.have; let passed = 0; // nach einer Pause kommt die Datei von vorn: Was schon da ist, wird übergangen
    try {
      const r = await fetch(l.url, { signal }); if (!r.ok) { forever = r.status < 500 && r.status !== 408 && r.status !== 429; throw new Error(String(r.status)); }
      const total = Number(r.headers?.get?.('content-length')) || 1 << 20, add = (all: Uint8Array) => { const skip = Math.min(all.length, Math.max(0, had - passed)); passed += all.length; if (signal.aborted) return; const b = skip ? all.subarray(skip) : all; if (!b.length) return; if (l.have + b.length > l.data.length) { const d = new Uint8Array(Math.max(l.have + b.length, l.data.length * 2, total)); d.set(l.data.subarray(0, l.have)); l.data = d; } l.data.set(b, l.have); l.have += b.length; if (!l.bytes && l.have > 3 && !(l.bytes = frameBytes(l.data))) { forever = true; throw new Error('kein passendes MP3'); } this.enough(); };
      const from = r.body?.getReader(); if (from) for (let c = await from.read(); !c.done; c = await from.read()) add(c.value); else add(new Uint8Array(await r.arrayBuffer()));
      if (signal.aborted) return; if (!l.bytes) { forever = true; throw new Error('leer'); } l.done = true;
    } catch (e) { if (signal.aborted) return; if (l === this.layers[0]) this.onError(String(e), forever); else { l.lost = true; console.warn('Musikschicht fehlt:', l.url, e); } }
  }

  /** In jedem Bild aufrufen: hält mindestens einen Abschnitt Vorrat. */
  tick() {
    const bed = this.layers[0]!; if (this.paused || this.busy || !bed.bytes || (this.again && performance.now() < this.again) || this.at - this.ctx.currentTime > SLICE) return;
    if (this.sparing > LOW && this.layers[0]!.off && this.stock < LOW) { this.short = true; this.resume(); }
    const { leap } = this, room = leap ? Math.round((leap.at - this.at) * 48000) : Infinity; if (leap && room < BLEND * 48000) this.land(leap);
    const frames = Math.floor(bed.have / bed.bytes), end = this.loop ? this.loop[1] : bed.done ? frames * FRAME : Infinity, from = this.next;
    if (from >= end) { if (this.ctx.currentTime >= this.at) this.paused = this.ended = true; return; }
    let to = from + SLICE * 48000; if (end - to < 48000) to = end; /* kein kurzer Rest */ if (this.leap && from + room < to) to = from + room;
    const a = Math.max(0, Math.floor(from / FRAME) - PRE), b = Math.ceil(to / FRAME) + POST; if (b > frames && !bed.done) return; // noch nicht geladen
    const gen = this.gen, cut = interrupted(this.ctx), bytes = Math.round((b - a) * FRAME * 8 * ((this.ctx.sampleRate || 48000) / 48000)); this.busy = true;
    // Eine Schicht, die noch nicht so weit geladen ist, setzt für diesen Abschnitt aus
    const ready = this.layers.filter((l) => l === bed || (!l.lost && l.bytes && (l.done || b * l.bytes <= l.have)));
    Promise.all(ready.map((l) => { const d = this.ctx.decodeAudioData(l.data.slice(a * l.bytes, Math.min(b * l.bytes, l.have)).buffer); return l === bed ? d : d.catch(() => { l.lost = !cut && !interrupted(this.ctx); return null; }); })).then((bufs) => {
      if (gen !== this.gen) return; this.busy = false;
      const soon = this.ctx.currentTime + 0.03, start = this.at > soon ? this.at : soon, skip = this.fixed && this.at > 0 ? Math.min(start - this.at, (to - from) / 48000 - BLEND * 2) : 0, len = Math.max(BLEND * 2, Math.min((to - from) / 48000 - skip, (this.leap?.at ?? Infinity) - start)), stop = start + len, enter = this.fixed && !skip ? ENTER : BLEND; // nach einem Aussetzer sofort weiter
      for (const [i, buf] of bufs.entries()) {
        if (!buf) continue; const src = this.ctx.createBufferSource(), gain = this.ctx.createGain(), g = gain.gain;
        src.buffer = buf; g.setValueAtTime(0, start); g.linearRampToValueAtTime(1, start + enter); g.setValueAtTime(1, stop); g.linearRampToValueAtTime(0, stop + BLEND); src.connect(gain).connect(ready[i]!.out); src.start(start, from / 48000 - (a * FRAME) / 48000 + skip, len + BLEND);
        const l = { src, gain, from: from + skip * 48000, start, len, bytes }; this.live.add(l); src.onended = () => { src.disconnect(); gain.disconnect(); this.live.delete(l); };
      }
      this.at = stop; this.fixed = false; this.next = this.loop && to >= end ? this.loop[0] : to; this.ready = true;
    }, (e) => { if (gen !== this.gen) return; if (!cut && !interrupted(this.ctx)) return this.onError(String(e), true); this.busy = false; this.again = performance.now() + 500; }); // Anruf oder Sperre: Die Datei ist gut, gleich noch einmal
  }
}
