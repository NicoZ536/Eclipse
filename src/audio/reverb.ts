import type { LevelMap } from '../contracts/sim';
import type { Mixer } from './mixer';
import type { RoomClass, RoomMap } from './rooms';

/**
 * Nachhall je Raumklasse. Die Impulsantworten sind keine Dateien (6 MB unkomprimiert), sondern werden beim Laden der Karte im Hintergrund
 * gerechnet: Rauschen in sechs Bändern mit eigener Abklingzeit, davor die ersten Wandreflexionen. docs/SOUNDDESIGN.md, 6.
 */
export const BANDS = [250, 500, 1000, 2000, 4000, 8000];
type Tap = readonly [ms: number, db: number, pan: number, hz: number];
export interface RoomSound {
  /** bis zur ersten Reflexion */ pre: number; /** Nachhallzeit bei 250, 1000, 4000 Hz in s */ rt: readonly [number, number, number]; /** dB je Band */ color: readonly number[];
  /** Energie der Reflexionen gegen die Fahne in dB */ early: number; /** Anstieg der Fahne in ms */ rise: number; taps: readonly Tap[];
}
/** Feinabgleich je Band: Nachbarbänder und das feste Rauschen verschieben die gemessene Zeit um einige Prozent (e2e/audio.mjs hall). */
const TUNE: Partial<Record<RoomClass, readonly number[]>> = { kammer: [1, 0.92, 1, 1, 1, 1], lavakessel: [1.1, 0.93, 1, 0.95, 0.94, 1], leere: [1, 0.95, 1, 0.95, 0.86, 0.95], arena_ashlands: [0.97, 1, 1, 0.93, 0.95, 1], arena_citadel: [1, 0.91, 1, 0.94, 0.85, 0.95], /* gleicher Himmel, gleiche Werte */ arena_skychain: [1, 0.91, 1, 0.94, 0.85, 0.95] };
const T = (pre: number, rt: RoomSound['rt'], color: readonly number[], early: number, rise: number, taps: readonly Tap[]): RoomSound => ({ pre, rt, color, early, rise, taps });
export const ROOMS: Record<RoomClass, RoomSound> = {
  platz: T(18, [0.5, 0.45, 0.3], [0, 0, 0, -1, -3, -6], -1, 11, [[18, 0, 0.96, 5000], [23.72, 1.4, -0.98, 5000], [37.8, -3.7, 0.11, 5000]]),
  wald: T(25, [0.6, 0.9, 0.5], [-2, -1, 0, -1, -4, -9], -3, 52, [[25, 0, 0.53, 3800], [42.41, -5.6, -0.9, 3800], [47.65, -8.9, -0.59, 3800], [66.26, -9.8, -0.54, 3800], [76.93, -8.9, 0.61, 3800], [82.79, -12.8, 0.98, 3800], [92.38, -14.2, -0.92, 3800], [108.06, -12.5, -0.75, 3800]]),
  hof: T(14, [1, 1.3, 0.8], [0, 0, 0, 0, -2, -6], 0, 21, [[14, 0, 0.95, 7500], [20.26, -1.6, -0.97, 7500], [29.24, -5.7, 0.14, 7500], [30.91, -5.4, 0.13, 7500], [36.12, -9, 0.48, 6000], [36.33, -7.9, -0.99, 6000]]),
  schlucht: T(35, [1.3, 1.6, 0.9], [1, 0, 0, -1, -3, -8], 0, 51, [[35, 0, 0.99, 5500], [38.28, -0.1, -0.99, 5500], [75.97, -7.2, -1, 4400], [86.43, -8.2, 1, 4400], [124.29, -13, 1, 3667], [127.6, -12.7, -1, 3667], [140, -3, 0.6, 3300], [260, -8, -0.6, 3300]]),
  halle: T(22, [1.8, 2.2, 1.2], [0, 0, 0, 0, -2, -6], -3, 27, [[22, 0, 0.97, 8000], [27.16, -1.3, -0.98, 8000], [30.32, -3.8, 0.13, 8000], [40.18, -7.1, 0.61, 6400], [43.58, -7.7, -0.67, 6400], [45.41, -5.4, 0.1, 8000], [49.27, -6, 0.09, 8000], [51.56, -7.3, -0.99, 6400], [52.91, -8, 0.49, 6400], [55.64, -8.4, -0.55, 6400]]),
  kammer: T(4, [0.5, 0.6, 0.45], [1, 1, 0, 0, -1, -5], 2, 10, [[4, 0, 0.32, 8000], [4.99, -2.3, 0.29, 8000], [5.45, -0.2, 0.93, 8000], [7.78, -5.1, 0.75, 6400], [8.26, -2.9, 0.22, 8000], [8.49, -6.9, 0.71, 6400], [9.04, -2.8, -0.96, 8000], [10.15, -7.2, 0.19, 6400], [10.84, -7, -0.85, 6400], [11.04, -6.5, 0.6, 6400], [11.16, -4.6, 0.18, 8000], [13.5, -7.8, 0.51, 6400]]),
  wasserhalle: T(20, [1.6, 2.4, 1.9], [-3, -1, 0, 1, 1, -2], -2, 24, [[20, 0, 0.97, 12000], [25.45, -1.5, -0.98, 12000], [26.36, -2.4, 0.15, 12000], [35.77, -5.2, 0.63, 9600], [39.47, -5.9, -0.69, 9600], [42.12, -5.3, 0.1, 12000], [44.72, -5.8, 0.1, 12000], [47.77, -6.6, -0.99, 9600], [49.01, -7.2, 0.48, 9600]]),
  wasserflaeche: T(28, [0.8, 1.3, 1.1], [-2, 0, 0, 0, 0, -4], -3, 20, [[28, 0, -0.98, 9000], [57.7, -6.5, 0.08, 9000]]),
  lavakessel: T(10, [0.7, 0.6, 0.25], [2, 1, 0, -2, -6, -12], 0, 11, [[10, 0, 0.93, 3000], [14.56, -3.5, 0.23, 3000], [16.76, -2.7, -0.96, 3000], [20.24, -4.5, 0.18, 3000]]),
  leere: T(90, [1.4, 2.2, 0.7], [-3, -1, 0, -1, -3, -8], 0, 120, []),
  arena_woods: T(30, [0.87, 1.3, 0.72], [-2, -1, 0, -1, -4, -9], -3, 57, [[30, 0, 0.78, 3800], [42.95, -4.7, 0.91, 3800], [54.12, -4.1, -0.55, 3800], [63.99, -5.4, -1, 3800], [75.83, -10.2, 0.68, 3800], [87.97, -7.2, -0.96, 3800], [92.29, -7.9, -0.58, 3800], [103.72, -11.4, 0.65, 3800], [111.93, -13, 0.88, 3800], [121.61, -12.4, 0.02, 3800]]),
  arena_valtheris: T(20, [1.54, 2, 1.23], [0, 0, 0, 0, -2, -6], 0, 24, [[20, 0, 0.97, 7500], [25.45, -0.9, -0.98, 7500], [34.38, -4.8, 0.12, 7500], [34.64, -4.2, 0.12, 7500], [42.55, -8.1, 0.54, 6000], [45.59, -8.7, -0.62, 6000], [45.79, -8.1, -0.61, 6000], [47.77, -7.8, -0.99, 6000]]),
  arena_sanctum: T(24, [1.6, 2.4, 1.9], [-3, -1, 0, 1, 1, -2], -2, 18, [[24, 0, 0.98, 12000], [28.65, -1.8, 0.14, 12000], [28.88, -1.2, -0.98, 12000], [36.21, -3.1, 0.12, 12000], [36.55, -3.2, 0.12, 12000], [40.17, -4.9, 0.65, 9600], [43.57, -5.5, -0.71, 9600], [46.17, -5.6, 0.58, 9600], [46.45, -5.6, 0.58, 9600]]),
  arena_mistsea: T(24, [1.6, 2.4, 1.9], [-3, -1, 0, 1, 1, -2], -2, 18, [[24, 0, 0.98, 12000], [28.65, -1.8, 0.14, 12000], [28.88, -1.2, -0.98, 12000], [36.21, -3.1, 0.12, 12000], [36.55, -3.2, 0.12, 12000], [40.17, -4.9, 0.65, 9600], [43.57, -5.5, -0.71, 9600], [46.17, -5.6, 0.58, 9600], [46.45, -5.6, 0.58, 9600]]),
  arena_ashlands: T(16, [1.28, 1.1, 0.46], [2, 1, 0, -2, -6, -12], 0, 12, [[16, 0, 0.96, 3000], [22, -1.9, -0.97, 3000], [22.74, -3.7, 0.17, 3000], [26.2, -3.8, 0.15, 3000], [33.16, -9.8, 0.57, 2400]]),
  // Burghof im Schnee: wie der Hof von Valtheris, nur trockener
  // Wintergarten: heller Saal aus Glas und Stein
  arena_morningland: T(18, [1.2, 1.5, 0.8], [0, 0, 0, -1, -4, -8], 0, 24, [[18, 0, 0.97, 6000], [23.4, -0.9, -0.98, 6000], [31.4, -4.8, 0.12, 6000], [39, -8.1, 0.54, 5000], [44.2, -7.8, -0.99, 5000]]),
  // Gewölbe hinter der Kellertür: eng, lange Fahne
  arena_undercity: T(18, [1.7, 1.9, 0.9], [0, 0, 0, -1, -3, -7], 0, 26, [[14, 0, 0.9, 5000], [19.4, -0.8, -0.95, 5000], [27.2, -3.6, 0.2, 4500], [35.5, -6.2, 0.6, 4000], [44.1, -7.4, -0.9, 4000]]),
  arena_frostcrown: T(20, [1.1, 1.3, 0.7], [0, 0, 0, -1, -4, -9], 0, 24, [[20, 0, 0.97, 5500], [25.45, -0.9, -0.98, 5500], [34.38, -4.8, 0.12, 5500], [42.55, -8.1, 0.54, 4500], [47.77, -7.8, -0.99, 4500]]),
  // Sandiger Platz am Turmfuß: trocken, nur die Mauer im Rücken wirft etwas zurück
  arena_lightsands: T(26, [0.8, 0.9, 0.45], [0, 0, 0, -2, -5, -10], -2, 26, [[26, 0, -0.96, 4800], [38.2, -4.5, 0.2, 4800], [61.5, -9, 0.9, 4000]]),
  arena_citadel: T(110, [1.53, 2.4, 0.76], [-3, -1, 0, -1, -3, -8], 0, 150, []),
  arena_skychain: T(110, [1.53, 2.4, 0.76], [-3, -1, 0, -1, -3, -8], 0, 150, []),
};
/** Mittlere Bänder liegen geometrisch dazwischen, die Höhen klingen am kürzesten. */
export const decayOf = ({ rt: [low, mid, high] }: RoomSound): number[] => [low, Math.sqrt(low * mid), mid, Math.sqrt(mid * high), high, high * 0.72];

/** Güte in dB der vier Stufen einer steilen Weiche (Butterworth, 48 dB je Oktave). Flachere ließen das längere Ausklingen der Mitten in die Höhen lecken. */ const STEEP = [-5.85, -4.43, -0.91, 8.17];
/** gemeinsames Rauschen aller Räume: zwei unabhängige Kanäle und ein gemeinsamer Anteil für die Tiefen */
const NOISE_S = 3.2, SHARED = [0.55, 0.5, 0.4, 0.3, 0.2, 0.1];
let noise: AudioBuffer | null = null;
function noiseFor(ctx: BaseAudioContext): AudioBuffer {
  if (noise?.sampleRate === ctx.sampleRate) return noise; const b = ctx.createBuffer(3, Math.ceil(NOISE_S * ctx.sampleRate), ctx.sampleRate); let s = 0x2f6e2b1;
  for (let c = 0; c < 3; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; d[i] = s * 4.656612873e-10; } } return (noise = b);
}

/** Die Fahne endet bei −42 dB unter ihrem Beginn; was danach käme, deckt jeder Kampf zu, kostet aber Speicher und Rechenzeit. */ const DEPTH = 0.7;
/** Auf dem Handy höchstens so lang, mit längerer Ausblendung */ const SHORT = 0.8;
/** Länge einer Impulsantwort in s */
export const lengthOf = (room: RoomClass, mono = false): number => { const r = ROOMS[room], s = r.pre / 1000 + r.rise / 1000 + DEPTH * Math.max(...decayOf(r)); return mono ? Math.min(SHORT, s) : s; };
/** Anteil der Länge, über den sie ausblendet */ export const fadeOf = (mono: boolean) => (mono ? 0.375 : 0.15);
/** Gibt dem Hauptfaden zwischen zwei Rechenschritten ein Bild frei */ const breathe = () => new Promise<void>((r) => setTimeout(r));

/**
 * Rechnet eine Impulsantwort mit Energie 1 je Kanal; die Arbeit macht der OfflineAudioContext neben dem Hauptfaden. `mono`: kurze Fassung fürs Handy.
 * Fahne und Reflexionen entstehen auf getrennten Kanälen, weil ihr Verhältnis erst nach dem Rechnen genau feststeht.
 */
export async function renderRoom(room: RoomClass, rate: number, mono = false, taps = true): Promise<AudioBuffer> {
  const r = taps ? ROOMS[room] : { ...ROOMS[room], taps: [] }, rt = decayOf(r).map((s, k) => s * (TUNE[room]?.[k] ?? 1)), t0 = r.pre / 1000, size = Math.ceil(lengthOf(room, mono) * rate), ctx = new OfflineAudioContext(4, size, rate), source = noiseFor(ctx); await breathe();
  const out = ctx.createChannelMerger(4), lane = [0, 1, 2, 3].map((c) => { const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 180; f.Q.value = -3; f.connect(out, 0, c); return f; }); out.connect(ctx.destination);
  // Fahne: Rauschen -> je Band Filter, Abklingen, Farbe
  const src = ctx.createBufferSource(), split = ctx.createChannelSplitter(3), rise = [0, 1].map((c) => { const g = ctx.createGain(); g.gain.setValueAtTime(0, 0); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(1, t0 + Math.max(0.006, r.rise / 1000)); g.connect(lane[c]!); return g; });
  src.buffer = source; src.connect(split);
  for (const [k, hz] of BANDS.entries()) {
    if (k === BANDS.length >> 1) await breathe(); // das Netz aus Filtern kostet am Stück mehrere Millisekunden
    const color = 10 ** (r.color[k]! / 20), band = (from: number, amount: number) => {
      const g = ctx.createGain(), v = color * amount; g.gain.setValueAtTime(v, 0); g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(v * 1e-6, t0 + 2 * rt[k]!);
      let n: AudioNode = split; const edge = (type: 'lowpass' | 'highpass', at: number) => { for (const q of STEEP) { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = at; f.Q.value = q; if (n === split) split.connect(f, from); else n.connect(f); n = f; } };
      if (k) edge('highpass', hz * Math.SQRT1_2); if (k < BANDS.length - 1) edge('lowpass', hz * Math.SQRT2); return n.connect(g);
    };
    band(0, 1).connect(rise[0]!); band(1, 1).connect(rise[1]!); const low = band(2, SHARED[k]!); low.connect(rise[0]!); low.connect(rise[1]!);
  }
  src.start(); await breathe();
  // Reflexionen: kurze Rauschstöße, je Seite 0,17 ms versetzt
  const burst = ctx.createBuffer(1, Math.ceil(0.0022 * rate), rate), d = burst.getChannelData(0), n = source.getChannelData(0); d[0] = 2.2; for (let i = 1; i < d.length; i++) d[i] = n[i * 7]! * 1.7 * Math.exp((-4 * i) / d.length);
  for (const [ms, db, pan, hz] of r.taps) for (const side of [0, 1]) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), a = ((pan * 0.8 + 1) * Math.PI) / 4; s.buffer = burst; f.type = 'lowpass'; f.frequency.value = hz; f.Q.value = -3;
    g.gain.value = 10 ** (db / 20) * (side ? Math.sin(a) : Math.cos(a)); s.connect(f).connect(g).connect(lane[2 + side]!); s.start(Math.max(0, ms / 1000 + (side ? 1 : -1) * -0.00017 * pan));
  }
  return combine(ctx, await ctx.startRendering(), r, mono);
}
/** Fügt Fahne und Reflexionen im richtigen Verhältnis zusammen; je Kanal ein eigener kurzer Schritt (unter 1 ms). */
async function combine(ctx: BaseAudioContext, raw: AudioBuffer, r: RoomSound, mono: boolean): Promise<AudioBuffer> {
  const n = raw.length, ch = [0, 1, 2, 3].map((c) => raw.getChannelData(c)), sum = [0, 0, 0, 0]; for (const [c, d] of ch.entries()) { let e = 0; for (let i = 0; i < n; i++) e += d[i]! * d[i]!; sum[c] = e; await breathe(); }
  const tail = sum[0]! + sum[1]!, early = r.taps.length ? sum[2]! + sum[3]! : 0, k = early ? Math.sqrt((tail / early) * 10 ** (r.early / 10)) : 0, fade = Math.floor(n * fadeOf(mono)), out = ctx.createBuffer(mono ? 1 : 2, n, raw.sampleRate);
  for (let c = 0; c < out.numberOfChannels; c++) {
    const d = out.getChannelData(c), a = ch[c]!, b = ch[c + 2]!, a2 = ch[1]!, b2 = ch[3]!, last = n - fade; let e = 0;
    if (mono) for (let i = 0; i < n; i++) d[i] = a[i]! + a2[i]! + k * (b[i]! + b2[i]!); else for (let i = 0; i < n; i++) d[i] = a[i]! + k * b[i]!; await breathe();
    for (let i = last; i < n; i++) d[i]! *= (n - i) / fade; for (let i = 0; i < n; i++) e += d[i]! * d[i]!; const g = 1 / Math.sqrt(e || 1); for (let i = 0; i < n; i++) d[i]! *= g; await breathe();
  }
  return out;
}

/** So viele Räume liegen je Karte bereit; mehr kosten Speicher (rund 0,6 MB je Raum). */ export const HALLS = 3;
/** Klassen, die eine Karte vertreten: Arena und die häufigsten. Übrige nehmen die ähnlichste. */
export function pickHalls(classes: readonly RoomClass[], max = HALLS): RoomClass[] {
  const n = new Map<RoomClass, number>(); for (const c of classes) n.set(c, (n.get(c) ?? 0) + (c.startsWith('arena_') ? 100 : 1)); return [...n].sort((a, b) => b[1] - a[1]).slice(0, max).map((x) => x[0]);
}
export function nearest(c: RoomClass, have: readonly RoomClass[]): RoomClass | null {
  const far = (o: RoomClass) => (o === c ? -1 : Math.abs(Math.log(ROOMS[o].rt[1] / ROOMS[c].rt[1])) + Math.abs(ROOMS[o].pre - ROOMS[c].pre) / 60 + (o.startsWith('arena_') ? 0.4 : 0)); return have.reduce<RoomClass | null>((m, o) => (m === null || far(o) < far(m) ? o : m), null);
}

interface Hall { room: RoomClass; send: GainNode; conv: ConvolverNode; out: GainNode; bytes: number; /** ab hier ist die Fahne verklungen */ idle: number }
/** Blende zwischen zwei Räumen in s */ const BLEND = 1.5;
/**
 * Hält die Räume einer Karte bereit. Gerechnet wird neben dem Hauptfaden; nur `convolver.buffer = …` blockiert ihn (je Raum 5 bis 15 ms am Rechner, 2 bis 5 am Handy, siehe SOUNDDESIGN 14).
 * Darum entstehen sie samt Einsetzen schon hinter dem Ladebild (`ahead`). Wo keines steht, setzt `fit` je Aufruf höchstens einen Raum ein und im Kampf keinen; im Lauf wechseln nur die Zubringer.
 * Was nicht klingt, wird abgehängt und kostet dann auch den Tonfaden nichts.
 */
export class Reverb {
  private halls: Hall[] = []; private now: Hall | null = null; private map: LevelMap | null = null; private job = 0; /** fertig gerechnet, noch nicht eingesetzt */ private done: { room: RoomClass; buffer: AudioBuffer }[] = [];
  /** für die nächste Karte fertig eingesetzt, noch ohne Zubringer */ private spare: Hall[] = []; private coming: { map: LevelMap; done: Promise<void> } | null = null;
  constructor(private ctx: BaseAudioContext, private mixer: Mixer, private mono = false) {}
  /** Diese Karte entsteht gerade hinter dem Ladebild: ihre Räume rechnen und einsetzen, während es niemanden aufhält. Was noch klingt, bleibt bis zu `load` unberührt. */
  ahead(rooms: RoomMap): void {
    if (this.coming?.map === rooms.map || this.map === rooms.map || typeof OfflineAudioContext === 'undefined') return; const want = pickHalls(rooms.classes), map = rooms.map; for (const h of this.spare) if (!want.includes(h.room)) h.out.disconnect(); this.spare = this.spare.filter((h) => want.includes(h.room)); const build = async () => {
      for (const room of want) { await breathe(); if (this.coming?.map !== map) return; if ([...this.halls, ...this.spare].some((h) => h.room === room)) continue; const buffer = await renderRoom(room, this.ctx.sampleRate, this.mono).catch(() => null); if (this.coming?.map !== map) return; if (buffer) this.spare.push(this.make(room, buffer)); }
    }; this.coming = { map, done: Promise.resolve() }; this.coming.done = build();
  }
  get bytes() { return [...this.halls, ...this.spare].reduce((s, h) => s + h.bytes, 0) + this.done.reduce((s, d) => s + d.buffer.length * d.buffer.numberOfChannels * 4, 0); }
  get room() { return this.now?.room ?? null; }
  /** Neue Karte: rechnet ihre Räume nacheinander, den ersten zuerst. Was die alte Karte schon hatte, bleibt. */
  async load(rooms: RoomMap): Promise<void> {
    if (this.map === rooms.map) return; this.map = rooms.map; const job = ++this.job; this.done = []; await breathe(); /* nicht im ersten Bild der Karte */ if (this.coming?.map === rooms.map) await this.coming.done; if (job !== this.job) return; this.coming = null; const early = this.spare; this.spare = []; if (typeof OfflineAudioContext === 'undefined') return;
    const want = pickHalls(rooms.classes), first = nearest(rooms.current, want); want.sort((a, b) => +(b === first) - +(a === first)); for (const h of this.halls) if (!want.includes(h.room)) { this.free(h); if (this.now === h) this.now = null; } this.halls = [...this.halls.filter((h) => want.includes(h.room)), ...early.filter((h) => want.includes(h.room))]; for (const h of early) if (!want.includes(h.room)) h.out.disconnect();
    for (const room of want) { if (this.halls.some((h) => h.room === room)) continue; const buffer = await renderRoom(room, this.ctx.sampleRate, this.mono).catch(() => null); if (job !== this.job) return; if (buffer) this.done.push({ room, buffer }); }
    noise = null;
  }
  /** Setzt einen fertigen Raum ein. Nur außerhalb des Kampfes aufrufen. */
  fit(current: RoomClass) {
    const d = this.done.shift(); if (d) { this.halls.push(this.make(d.room, d.buffer)); this.enter(current); }
  }
  private make(room: RoomClass, buffer: AudioBuffer): Hall {
    const send = this.ctx.createGain(), conv = this.ctx.createConvolver(), out = this.ctx.createGain(); send.gain.value = 0; conv.normalize = false; if (this.mono) { conv.channelCount = 1; conv.channelCountMode = 'explicit'; } // sonst rechnet der einkanalige Hall doppelt
    conv.buffer = buffer; send.connect(conv).connect(out).connect(this.mixer.hallReturn); return { room, send, conv, out, bytes: buffer.length * buffer.numberOfChannels * 4, idle: 0 };
  }
  private free(h: Hall) { try { this.mixer.hall.disconnect(h.send); } catch { /* war schon abgehängt */ } h.out.disconnect(); }
  /** Raumwechsel; ohne passenden Hall klingt der ähnlichste. */
  enter(room: RoomClass) {
    this.mixer.setRoom(room); const to = nearest(room, this.halls.map((h) => h.room)), next = this.halls.find((h) => h.room === to) ?? null; if (!next || next === this.now) return;
    const t = this.ctx.currentTime, fade = (h: Hall, v: number) => { h.send.gain.cancelScheduledValues(t); h.send.gain.setTargetAtTime(v, t, BLEND / 4); };
    if (this.now) { fade(this.now, 0); this.now.idle = t + BLEND; } if (!next.idle) this.mixer.hall.connect(next.send); next.idle = Infinity; fade(next, 1); this.now = next;
  }
  /** Selten aufrufen: hängt ausgeblendete Räume ab. */
  tidy() { const t = this.ctx.currentTime; for (const h of this.halls) if (h !== this.now && h.idle && h.idle < t) { h.idle = 0; this.mixer.hall.disconnect(h.send); } }
}
