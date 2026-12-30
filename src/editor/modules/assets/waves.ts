import { h } from '../../ui/dom';
import { type Measured, type Samples, fingerprint, measure, shapeOf } from '../audio/measure';

export interface Wave extends Measured { shape: Float32Array; channels: number; print: Float32Array }
const COLUMNS = 600, RATE = 48000, LANES = 3;
/** Liest Klangdateien im Editor selbst: für Wellenform und Messung, unabhängig von der Klangausgabe des Spiels. */
export class Waves {
  private have = new Map<string, Wave>(); private running = new Map<string, Promise<Wave>>(); private queue: { url: string; go(): void }[] = []; private busy = 0;
  get(url: string): Wave | undefined { return this.have.get(url); }
  load(url: string, first = false): Promise<Wave> {
    const w = this.have.get(url); if (w) return Promise.resolve(w); let p = this.running.get(url); if (p) { if (first) { const i = this.queue.findIndex((q) => q.url === url); if (i > 0) this.queue.unshift(...this.queue.splice(i, 1)); } return p; }
    p = new Promise<void>((go) => { const q = { url, go }; if (first) this.queue.unshift(q); else this.queue.push(q); this.pump(); }).then(async () => { try { const r = await fetch(url); if (!r.ok) throw new Error('Die Datei ließ sich nicht laden.'); const wave = waveOf(await decode(await r.arrayBuffer())); this.have.set(url, wave); return wave; } finally { this.busy--; this.running.delete(url); this.pump(); } }); this.running.set(url, p); return p;
  }
  /** Nicht mehr sichtbar: wartende Abrufe fallen weg, sobald niemand sie braucht */ get waiting() { return this.queue.length; }
  private pump() { while (this.busy < LANES && this.queue.length) { this.busy++; this.queue.shift()!.go(); } }
}
export async function decode(b: ArrayBuffer): Promise<Samples> { const a = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(b); return { rate: a.sampleRate, data: Array.from({ length: a.numberOfChannels }, (_, i) => a.getChannelData(i)) }; }
export const waveOf = (s: Samples): Wave => ({ ...measure(s), shape: shapeOf(s, COLUMNS), channels: s.data.length, print: fingerprint(s) });
export const waves = new Waves();

/** Zeichnet die Wellenform in voller Schärfe; `gain` zeigt die eingestellte Lautstärke */
export function drawWave(c: HTMLCanvasElement, w: Wave | undefined, o: { gain?: number; colour?: string; loop?: [number, number] | null; head?: number | null } = {}): void {
  const r = devicePixelRatio || 1, W = Math.max(1, Math.round(c.clientWidth * r)), H = Math.max(1, Math.round(c.clientHeight * r)); if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const g = c.getContext('2d')!; g.clearRect(0, 0, W, H); if (!w) return; const mid = H / 2, k = (o.gain ?? 1) * mid * 0.96;
  if (o.loop) { g.fillStyle = '#d9b36a22'; g.fillRect((o.loop[0] / w.dur) * W, 0, ((o.loop[1] - o.loop[0]) / w.dur) * W, H); }
  g.fillStyle = o.colour ?? '#d9b36a'; const n = w.shape.length / 2; for (let x = 0; x < W; x++) { const a = Math.floor((x * n) / W), b = Math.max(a + 1, Math.floor(((x + 1) * n) / W)); let lo = 0, hi = 0; for (let i = a; i < b; i++) { lo = Math.min(lo, w.shape[i * 2]!); hi = Math.max(hi, w.shape[i * 2 + 1]!); } const y = Math.max(0, mid - hi * k), e = Math.min(H, mid - lo * k); g.fillRect(x, y, 1, Math.max(r, e - y)); }
  if (o.loop) { g.fillStyle = '#e6e1d6'; for (const t of o.loop) g.fillRect(Math.min(W - 2 * r, (t / w.dur) * W), 0, 2 * r, H); } if (o.head !== null && o.head !== undefined) { g.fillStyle = '#fff'; g.fillRect(o.head * W, 0, 1.5 * r, H); }
}
/** Kleine Wellenform für Listen: lädt erst, wenn sie zu sehen ist */
export function miniWave(url: string, colour?: string): HTMLCanvasElement { const c = h<HTMLCanvasElement>('canvas.as-mini', { 'aria-hidden': 'true' }), paint = () => { if (c.isConnected) drawWave(c, waves.get(url), { colour, gain: gainFor(waves.get(url)) }); }; if (waves.get(url)) requestAnimationFrame(paint); else setTimeout(() => { if (c.isConnected) waves.load(url).then(paint, () => {}); }, 120); return c; }
/** Leises füllt die kleine Fläche auch */ const gainFor = (w: Wave | undefined) => (w ? Math.min(12, 1 / Math.max(0.02, 10 ** (w.peak / 20))) : 1);
