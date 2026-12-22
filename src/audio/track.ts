/** Länge eines MP3-Rahmens in Abtastwerten */ const FRAME = 1152;
/** Vor- und Nachlauf je Abschnitt in Rahmen: der Decoder braucht Anlauf, die Blende etwas Überstand */ const PRE = 4, POST = 4;
/** Blende zwischen zwei Abschnitten in s. Beide Seiten tragen dasselbe Signal, darum linear. */ const BLEND = 0.01;
/** Länge eines Abschnitts und Mindestvorrat in s; dekodiert liegen höchstens drei je Datei im Speicher (rund 3,5 MB). */ const SLICE = 3;
const KBPS = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];

/** Schleife in Abtastwerten der Datei; null = einmal abspielen */
export type Loop = readonly [start: number, end: number] | null;

/** Rahmenlänge in Byte; 0 = nicht geeignet. Erwartet MPEG-1 Layer III mit 48 kHz, fester Bitrate, ohne ID3 (jeder Rahmen gleich lang). */
export function frameBytes(b: Uint8Array): number {
  const ok = b.length > 3 && b[0] === 0xff && (b[1]! & 0xfe) === 0xfa && (b[2]! & 0x0c) === 0x04; return ok ? 3 * (KBPS[b[2]! >> 4] ?? 0) : 0;
}

interface Layer { url: string; out: AudioNode; data: Uint8Array; have: number; done: boolean; bytes: number; /** ausgefallen */ lost: boolean }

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
  private busy = false; /** zählt hoch, sobald laufende Dekodierungen ungültig werden */ private gen = 0;
  private live = new Set<{ src: AudioBufferSourceNode; gain: GainNode; from: number; start: number; len: number }>();
  /** Je Datei ein Ausgang. `from`: Einstieg in Abtastwerten, etwa der Abschnitt einer späteren Bossphase. */
  constructor(private ctx: AudioContext, out: AudioNode | AudioNode[], url: string | string[], private loop: Loop, private onError: (message: string, forever: boolean) => void, from = 0) {
    const outs = [out].flat(); this.next = from; this.layers = [url].flat().map((u, i) => ({ url: u, out: outs[i]!, data: new Uint8Array(0), have: 0, done: false, bytes: 0, lost: false })); for (const l of this.layers) void this.fetch(l);
  }
  /** Grundschicht vollständig geladen */ get done() { return this.layers[0]!.done; }
  /** Belegter Speicher für dekodierte Abschnitte, geschätzt aus ihrer Länge (Stereo, 32 Bit) */
  get decoded() { let s = 0; for (const l of this.live) s += l.len; return Math.round(s * this.ctx.sampleRate * 8); }

  async play() { if (!this.paused) return; if (this.ended) this.next = 0; this.paused = this.ended = false; this.at = 0; this.tick(); }
  pause() {
    if (this.paused) return; this.paused = true; const now = this.ctx.currentTime;
    const l = [...this.live].filter((x) => now < x.start + x.len).sort((x, y) => x.start - y.start)[0]; // laufender oder nächster Abschnitt
    if (l) this.next = l.from + Math.round(Math.max(0, now - l.start) * 48000); this.silence();
  }
  /** Gibt alles frei; danach nicht mehr benutzen. */
  dispose() { this.paused = true; this.net.abort(); this.silence(); for (const l of this.layers) l.data = new Uint8Array(0); }
  /** Stelle in der Datei zur Zeit t in Abtastwerten; null, wenn dann nichts eingeplant ist */
  position(t: number): number | null { for (const l of this.live) if (t >= l.start && t < l.start + l.len) return l.from + (t - l.start) * 48000; return null; }
  /** Zeit der nächsten Stelle aus `marks` (Abtastwerte, aufsteigend) frühestens `lead` s von jetzt; null, wenn innerhalb des Eingeplanten keine liegt */
  nextMark(marks: readonly number[], lead: number): number | null {
    const from = this.ctx.currentTime + lead; let best: number | null = null;
    for (const l of this.live) for (const m of marks) { if (m < l.from || m >= l.from + l.len * 48000) continue; const t = l.start + (m - l.from) / 48000; if (t >= from && (best === null || t < best)) best = t; } return best;
  }
  /** Springt zur Zeit `at` (Kontextuhr) an den Anfang einer anderen Schleife. Das Laufende klingt bis dahin weiter und verschwindet in 20 ms. */
  jump(loop: NonNullable<Loop>, at: number) {
    this.gen++; this.busy = false; this.loop = loop; this.next = loop[0]; const now = this.ctx.currentTime, t = Math.max(at, now + 0.05); this.at = this.live.size ? t : 0;
    for (const l of this.live) if (l.start >= t) { l.src.onended = null; l.src.stop(); l.gain.disconnect(); this.live.delete(l); } else if (l.start + l.len > t) { const g = l.gain.gain; g.cancelScheduledValues(t); g.setValueAtTime(1, t); g.linearRampToValueAtTime(0, t + 0.02); l.src.stop(t + 0.025); l.len = t - l.start; }
    this.tick();
  }
  private silence() { this.gen++; this.busy = false; for (const l of this.live) { l.src.onended = null; l.src.stop(); l.gain.disconnect(); } this.live.clear(); }

  private async fetch(l: Layer) {
    let forever = false;
    try {
      const r = await fetch(l.url, { signal: this.net.signal }); if (!r.ok) { forever = r.status < 500 && r.status !== 408 && r.status !== 429; throw new Error(String(r.status)); }
      const total = Number(r.headers?.get?.('content-length')) || 1 << 20, add = (b: Uint8Array) => { if (l.have + b.length > l.data.length) { const d = new Uint8Array(Math.max(l.have + b.length, l.data.length * 2, total)); d.set(l.data.subarray(0, l.have)); l.data = d; } l.data.set(b, l.have); l.have += b.length; if (!l.bytes && l.have > 3 && !(l.bytes = frameBytes(l.data))) { forever = true; throw new Error('kein passendes MP3'); } };
      const from = r.body?.getReader(); if (from) for (let c = await from.read(); !c.done; c = await from.read()) add(c.value); else add(new Uint8Array(await r.arrayBuffer()));
      if (!l.bytes) { forever = true; throw new Error('leer'); } l.done = true;
    } catch (e) { if (this.net.signal.aborted) return; if (l === this.layers[0]) this.onError(String(e), forever); else { l.lost = true; console.warn('Musikschicht fehlt:', l.url, e); } }
  }

  /** In jedem Bild aufrufen: hält mindestens einen Abschnitt Vorrat. */
  tick() {
    const bed = this.layers[0]!; if (this.paused || this.busy || !bed.bytes || this.at - this.ctx.currentTime > SLICE) return;
    const frames = Math.floor(bed.have / bed.bytes), end = this.loop ? this.loop[1] : bed.done ? frames * FRAME : Infinity, from = this.next;
    if (from >= end) { if (this.ctx.currentTime >= this.at) this.paused = this.ended = true; return; }
    let to = from + SLICE * 48000; if (end - to < 48000) to = end; // kein kurzer Rest
    const a = Math.max(0, Math.floor(from / FRAME) - PRE), b = Math.ceil(to / FRAME) + POST; if (b > frames && !bed.done) return; // noch nicht geladen
    const gen = this.gen; this.busy = true;
    // Eine Schicht, die noch nicht so weit geladen ist, setzt für diesen Abschnitt aus
    const ready = this.layers.filter((l) => l === bed || (!l.lost && l.bytes && (l.done || b * l.bytes <= l.have)));
    Promise.all(ready.map((l) => { const d = this.ctx.decodeAudioData(l.data.slice(a * l.bytes, Math.min(b * l.bytes, l.have)).buffer); return l === bed ? d : d.catch(() => { l.lost = true; return null; }); })).then((bufs) => {
      if (gen !== this.gen) return; this.busy = false; const len = (to - from) / 48000;
      const soon = this.ctx.currentTime + 0.03, start = this.at > soon ? this.at : soon, stop = start + len; // nach einem Aussetzer sofort weiter
      for (const [i, buf] of bufs.entries()) {
        if (!buf) continue; const src = this.ctx.createBufferSource(), gain = this.ctx.createGain(), g = gain.gain;
        src.buffer = buf; g.setValueAtTime(0, start); g.linearRampToValueAtTime(1, start + BLEND); g.setValueAtTime(1, stop); g.linearRampToValueAtTime(0, stop + BLEND); src.connect(gain).connect(ready[i]!.out); src.start(start, from / 48000 - (a * FRAME) / 48000, len + BLEND);
        const l = { src, gain, from, start, len }; this.live.add(l); src.onended = () => { gain.disconnect(); this.live.delete(l); };
      }
      this.at = stop; this.next = this.loop && to >= end ? this.loop[0] : to; this.ready = true;
    }, (e) => { if (gen === this.gen) this.onError(String(e), true); });
  }
}
