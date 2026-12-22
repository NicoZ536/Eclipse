/**
 * Misst jede Effektdatei und jeden Ersatzklang und schreibt src/audio/levels.ts: npx tsx tools/audio/lautheit.ts (braucht ffmpeg im Pfad).
 * Nach jeder neuen oder geänderten Datei in public/audio/sfx ausführen. --check prüft nur, ob die Werte aktuell sind.
 * Gemessen werden die lautesten 100 ms mit der Ohrkurve K (ITU-R BS.1770), einmal voll und einmal ohne Tiefen, wie ein Telefonlautsprecher sie wiedergibt.
 * Verliert ein Klang dort viel, zählt höchstens 3 dB davon: So steht das Verhältnis am Telefon und mit Kopfhörern.
 */
import { execFile } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { RECIPES, renderRecipe } from '../../src/audio/synth';

const root = fileURLToPath(new URL('../..', import.meta.url)), dir = `${root}public/audio/sfx`, out = `${root}src/audio/levels.ts`;
const RATE = 48000, WINDOW = RATE / 10, PHONE_HZ = 300, PHONE_MAX = 3;
type Biquad = [b0: number, b1: number, b2: number, a1: number, a2: number];
const K: Biquad[] = [[1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585], [1, -2, 1, -1.99004745483398, 0.99007225036621]];
const highpass = (hz: number): Biquad => { const w = (2 * Math.PI * hz) / RATE, c = Math.cos(w), al = Math.sin(w) / Math.SQRT2, a0 = 1 + al; return [(1 + c) / 2 / a0, -(1 + c) / a0, (1 + c) / 2 / a0, (-2 * c) / a0, (1 - al) / a0]; };
function filter(x: Float64Array, [b0, b1, b2, a1, a2]: Biquad) {
  const y = new Float64Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = b0 * x[i]! + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]!; y2 = y1; y[i] = y1 = v; } return y;
}
function loudest(channels: Float64Array[], stages: Biquad[]) {
  const w = channels.map((c) => stages.reduce(filter, c)), n = channels[0]!.length, power = (i: number) => w.reduce((s, c) => s + c[i]! ** 2, 0); let sum = 0, max = 0;
  for (let i = 0; i < n; i++) { sum += power(i); if (i >= WINDOW) sum -= power(i - WINDOW); if (sum > max) max = sum; } return -0.691 + 10 * Math.log10(Math.max(1e-12, max / WINDOW));
}
export function measure(channels: Float64Array[]) { const full = loudest(channels, K), phone = loudest(channels, [...K, highpass(PHONE_HZ)]); return full - Math.min(PHONE_MAX, Math.max(0, full - phone) / 2); }
/** beidseitig 100 ms Stille, damit auch kürzere Klänge ein volles Fenster haben */
const padded = (n: number, at: (i: number) => number) => { const c = new Float64Array(n + 2 * WINDOW); for (let i = 0; i < n; i++) c[WINDOW + i] = at(i); return c; };
const decode = (f: string) => new Promise<Float64Array[]>((ok, fail) => execFile('ffmpeg', ['-nostdin', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '2', '-ar', String(RATE), '-'], { encoding: 'buffer', maxBuffer: 1 << 28 }, (e, raw) => {
  if (e) return fail(e); const d = new Float32Array(new Uint8Array(raw).buffer), n = d.length >> 1; ok([0, 1].map((c) => padded(n, (i) => d[i * 2 + c]!)));
}));

const files = readdirSync(dir).filter((f) => f.endsWith('.mp3')), loud: Record<string, number[]> = {}, queue = [...files];
await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 1) }, async () => {
  for (let f = queue.pop(); f; f = queue.pop()) { const [, name, no] = /^(.+)_(\d+)\.mp3$/.exec(f)!; (loud[name!] ??= [])[+no! - 1] = Math.round(measure(await decode(`${dir}/${f}`)) * 10) / 10; }
}));
/** Mono wird auf beide Seiten gelegt; Rauschen ist jedes Mal anders, darum das Mittel aus fünf */
const ctx = { sampleRate: RATE, createBuffer: (_: number, n: number) => { const d = new Float32Array(n); return { getChannelData: () => d }; } } as unknown as BaseAudioContext, synth: Record<string, number> = {};
for (const [n, r] of Object.entries(RECIPES)) { let s = 0; for (let i = 0; i < 5; i++) { const d = renderRecipe(ctx, r).getChannelData(0), c = padded(d.length, (k) => d[k]!); s += measure([c, c]); } synth[n] = Math.round(s / 5); }

const line = (o: Record<string, number | number[]>) => { const l: string[] = ['']; for (const k of Object.keys(o).sort()) { const t = `${k}: ${JSON.stringify(o[k]).replace(/,/g, ', ')}, `; if (l[l.length - 1]!.length + t.length > 200) l.push(''); l[l.length - 1] += t; } return l.map((x) => `  ${x.trimEnd()}`).join('\n'); };
const text = `/**
 * ERZEUGT von tools/audio/lautheit.ts aus public/audio/sfx und synth.ts – nicht von Hand ändern.
 * Gemessene Lautheit der lautesten 100 ms in LUFS. Wie laut ein Klang im Spiel sein soll, steht in mix.ts.
 */
/** je Name eine Zahl je Variante, in der Reihenfolge des Manifests */
export const FILE_LOUDNESS: Record<string, number[]> = {
${line(loud)}
};
/** prozedurale Ersatzklänge */
export const SYNTH_LOUDNESS: Record<string, number> = {
${line(synth)}
};
`;
if (!process.argv.includes('--check')) { writeFileSync(out, text); console.log(`${files.length} Dateien und ${Object.keys(synth).length} Ersatzklänge gemessen`); }
else if (!existsSync(out) || readFileSync(out, 'utf8') !== text) { console.error('src/audio/levels.ts ist veraltet: npx tsx tools/audio/lautheit.ts'); process.exitCode = 1; } else console.log('src/audio/levels.ts ist aktuell');
