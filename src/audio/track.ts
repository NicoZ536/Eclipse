/** Länge eines MP3-Rahmens in Abtastwerten */ const FRAME = 1152;
/** Vor- und Nachlauf je Abschnitt in Rahmen: der Decoder braucht Anlauf, die Blende etwas Überstand */ const PRE = 4, POST = 4;
/** Blende zwischen zwei Abschnitten in s. Beide Seiten tragen dasselbe Signal, darum linear. */ const BLEND = 0.01;
/** Länge eines Abschnitts und Mindestvorrat in s; dekodiert liegen höchstens drei im Speicher (rund 9 MB). */ const SLICE = 8;
const KBPS = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];

/** Schleife in Abtastwerten der Datei; null = einmal abspielen */
export type Loop = readonly [start: number, end: number] | null;

/** Rahmenlänge in Byte; 0 = nicht geeignet. Erwartet MPEG-1 Layer III mit 48 kHz, fester Bitrate, ohne ID3 (jeder Rahmen gleich lang). */
export function frameBytes(b: Uint8Array): number {
  const ok = b.length > 3 && b[0] === 0xff && (b[1]! & 0xfe) === 0xfa && (b[2]! & 0x0c) === 0x04; return ok ? 3 * (KBPS[b[2]! >> 4] ?? 0) : 0;
}

/**
 * Langes Musikstück ohne Lücke an der Schleifennaht. `loop` an Audio-Elementen setzt in Safari hörbar aus, ein ganz dekodiertes Stück belegt rund 50 MB.
 * Hier bleibt die Datei komprimiert im Speicher; Abschnitte werden einzeln dekodiert und auf den Abtastwert genau aneinandergereiht.
 * Die Verzögerung des Decoders ist für jeden Abschnitt gleich und hebt sich darum auf. Voraussetzung: MP3 ohne Bitreservoir, siehe docs/MUSIK.md.
 */
export class SliceTrack {
  paused = true; ended = false; /** etwas Hörbares ist eingeplant */ ready = false;
  private data = new Uint8Array(0); private have = 0; private done = false; private bytes = 0; private net = new AbortController();
  /** nächster Abschnitt: Stelle in der Datei und Zeit im Kontext (0 = sofort) */ private next = 0; private at = 0;
  private busy = false; /** zählt hoch, sobald laufende Dekodierungen ungültig werden */ private gen = 0;
  private live = new Set<{ src: AudioBufferSourceNode; gain: GainNode; from: number; start: number; len: number }>();
  constructor(private ctx: AudioContext, private out: AudioNode, url: string, private loop: Loop, private onError: (message: string, forever: boolean) => void) { void this.fetch(url); }

  async play() { if (!this.paused) return; if (this.ended) this.next = 0; this.paused = this.ended = false; this.at = 0; this.tick(); }
  pause() {
    if (this.paused) return; this.paused = true; const now = this.ctx.currentTime;
    const l = [...this.live].filter((x) => now < x.start + x.len).sort((x, y) => x.start - y.start)[0]; // laufender oder nächster Abschnitt
    if (l) this.next = l.from + Math.round(Math.max(0, now - l.start) * 48000); this.silence();
  }
  /** Gibt alles frei; danach nicht mehr benutzen. */
  dispose() { this.paused = true; this.net.abort(); this.silence(); this.data = new Uint8Array(0); }
  private silence() { this.gen++; this.busy = false; for (const l of this.live) { l.src.onended = null; l.src.stop(); l.gain.disconnect(); } this.live.clear(); }

  private async fetch(url: string) {
    let forever = false;
    try {
      const r = await fetch(url, { signal: this.net.signal }); if (!r.ok) { forever = r.status < 500 && r.status !== 408 && r.status !== 429; throw new Error(String(r.status)); }
      const add = (b: Uint8Array) => { if (this.have + b.length > this.data.length) { const d = new Uint8Array(Math.max(this.have + b.length, this.data.length * 2, 1 << 20)); d.set(this.data.subarray(0, this.have)); this.data = d; } this.data.set(b, this.have); this.have += b.length; if (!this.bytes && this.have > 3 && !(this.bytes = frameBytes(this.data))) { forever = true; throw new Error('kein passendes MP3'); } };
      const from = r.body?.getReader(); if (from) for (let c = await from.read(); !c.done; c = await from.read()) add(c.value); else add(new Uint8Array(await r.arrayBuffer()));
      if (!this.bytes) { forever = true; throw new Error('leer'); } this.data = this.data.slice(0, this.have); this.done = true;
    } catch (e) { if (!this.net.signal.aborted) this.onError(String(e), forever); }
  }

  /** In jedem Bild aufrufen: hält mindestens einen Abschnitt Vorrat. */
  tick() {
    if (this.paused || this.busy || !this.bytes || this.at - this.ctx.currentTime > SLICE) return;
    const frames = Math.floor(this.have / this.bytes), end = this.loop ? this.loop[1] : this.done ? frames * FRAME : Infinity, from = this.next;
    if (from >= end) { if (this.ctx.currentTime >= this.at) this.paused = this.ended = true; return; }
    let to = from + SLICE * 48000; if (end - to < 48000) to = end; // kein kurzer Rest
    const a = Math.max(0, Math.floor(from / FRAME) - PRE), b = Math.ceil(to / FRAME) + POST; if (b > frames && !this.done) return; // noch nicht geladen
    const gen = this.gen; this.busy = true;
    this.ctx.decodeAudioData(this.data.slice(a * this.bytes, b * this.bytes).buffer).then((buf) => {
      if (gen !== this.gen) return; this.busy = false; const src = this.ctx.createBufferSource(), gain = this.ctx.createGain(), g = gain.gain, len = (to - from) / 48000;
      const soon = this.ctx.currentTime + 0.03, start = this.at > soon ? this.at : soon, stop = start + len; // nach einem Aussetzer sofort weiter
      src.buffer = buf; g.setValueAtTime(0, start); g.linearRampToValueAtTime(1, start + BLEND); g.setValueAtTime(1, stop); g.linearRampToValueAtTime(0, stop + BLEND); src.connect(gain).connect(this.out); src.start(start, from / 48000 - (a * FRAME) / 48000, len + BLEND);
      const l = { src, gain, from, start, len }; this.live.add(l); src.onended = () => { gain.disconnect(); this.live.delete(l); };
      this.at = stop; this.next = this.loop && to >= end ? this.loop[0] : to; this.ready = true;
    }, (e) => { if (gen === this.gen) this.onError(String(e), true); });
  }
}
