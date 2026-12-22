/** Läuft im Browser (siehe audio.mjs): spielt aufgezeichnete Kämpfe durch das echte Mischpult und misst, was herauskommt. */
import { SCENES, record } from '../tests/audio.scene';
import { Bank } from '../src/audio/bank';
import type { BusName } from '../src/audio/desk';
import { DUCKS, DUCK_BUSES, Ducking, type DuckName, type DuckRow } from '../src/audio/ducking';
import { MANIFEST, PIECES, SOUNDS } from '../src/audio/manifest';
import { REFERENCE, levelOf } from '../src/audio/mix';
import { CLOSE, LIMIT, Mixer, REST } from '../src/audio/mixer';
import { Loops } from '../src/audio/loops';
import { trimOf } from '../src/audio/music';
import { Player } from '../src/audio/player';
import { BANDS, ROOMS, decayOf, renderRoom } from '../src/audio/reverb';
import type { RoomClass } from '../src/audio/rooms';
import { SoundCache } from '../src/audio/sounds';
import { dbToGain } from '../src/audio/space';

const SR = 48000, BASE = '/audio/', db = (x: number) => 20 * Math.log10(Math.max(x, 1e-9)), round = (x: number, n = 2) => +x.toFixed(n);
const offline = (channels: number, seconds: number) => { const c = new OfflineAudioContext(channels, Math.ceil(seconds * SR), SR); Object.defineProperty(c, 'state', { get: () => 'running' }); return c; };

/** Spitze zwischen den Abtastwerten, vierfach überabgetastet; nur dort gerechnet, wo sie liegen kann */
const SINC = [0.25, 0.5, 0.75].map((f) => Array.from({ length: 24 }, (_, i) => { const x = i - 11 - f; return (Math.sin(Math.PI * x) / (Math.PI * x)) * (0.5 + 0.5 * Math.cos((Math.PI * x) / 12.5)); }));
function truePeak(ch: Float32Array[]): number {
  let top = 0; for (const d of ch) for (let i = 0; i < d.length; i++) top = Math.max(top, Math.abs(d[i]!)); const near = top * 0.6; let best = top;
  for (const d of ch) for (let i = 12; i < d.length - 13; i++) if (Math.abs(d[i]!) > near || Math.abs(d[i + 1]!) > near) for (const h of SINC) { let v = 0; for (let k = 0; k < 24; k++) v += d[i - 11 + k]! * h[k]!; best = Math.max(best, Math.abs(v)); } return db(best);
}
/** K-bewertete Leistung je Abtastwert, summiert über die Kanäle (ITU-R BS.1770, 48 kHz) */
function weighted(ch: Float32Array[]): Float64Array {
  const out = new Float64Array(ch[0]!.length), pass = (x: Float64Array, [b0, b1, b2, a1, a2]: number[]) => { let x1 = 0, x2 = 0, y1 = 0, y2 = 0; for (let i = 0; i < x.length; i++) { const v = x[i]!, y = b0! * v + b1! * x1 + b2! * x2 - a1! * y1 - a2! * y2; x2 = x1; x1 = v; y2 = y1; y1 = y; x[i] = y; } return x; };
  for (const c of ch) { const y = pass(pass(Float64Array.from(c), [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585]), [1, -2, 1, -1.99004745483398, 0.99007225036621]); for (let i = 0; i < y.length; i++) out[i]! += y[i]! ** 2; } return out;
}
const loudest = (ch: Float32Array[], s = 0.1) => { const p = weighted(ch), w = Math.round(s * SR); let sum = 0, best = 0; for (let i = 0; i < p.length; i++) { sum += p[i]!; if (i >= w) sum -= p[i - w]!; best = Math.max(best, sum); } return -0.691 + 10 * Math.log10(best / w + 1e-12); };

/** Ein Kampf samt Musik, Weltgrund, Hall und einer Sprechzeile; Kanäle 1–2 am Ausgang, 3–4 vor Begrenzer und Kappung */
export async function scene(name: string, seconds = SCENES[name]!.seconds) {
  const rec = record(name), region = 'valtheris', boss = name.startsWith('boss_'), ctx = offline(4, seconds), merge = ctx.createChannelMerger(4), tap = (from: number) => { const g = ctx.createGain(), s = ctx.createChannelSplitter(2); g.channelCount = 2; g.channelCountMode = 'explicit'; g.connect(s); s.connect(merge, 0, from); s.connect(merge, 1, from + 1); return g; }; merge.connect(ctx.destination);
  const mixer = new Mixer(ctx, tap(0)), bank = new Bank(BASE, ctx), player = new Player(ctx, mixer, bank, () => Math.PI * 1.25), loops = new Loops(ctx, mixer, bank, player.ear, () => Math.PI * 1.25); (mixer as any).sliders.master.connect(tap(2));
  const names = new Set(rec.wishes.flatMap((w) => ('cue' in w ? [w.cue.name, ...(w.cue.fallback ? [w.cue.fallback] : [])] : 'loop' in w ? [w.loopCue.name] : []))); for (const n of names) await bank.load(n);
  const conv = ctx.createConvolver(); conv.normalize = false; conv.buffer = await renderRoom(`arena_${region}`, SR); mixer.setRoom(`arena_${region}`); mixer.hall.connect(conv).connect(mixer.hallReturn);
  const raw = new SoundCache(BASE, ctx), piece = boss ? name : region, start = PIECES[piece]!.loops.at(-1)![0] / SR, trim = ctx.createGain(); trim.gain.value = dbToGain(trimOf(piece, boss ? 0 : 2)); trim.connect(mixer.music);
  for (const [i, f] of PIECES[piece]!.files.entries()) { const src = ctx.createBufferSource(); src.buffer = await raw.load(f); if (i) { const s = ctx.createChannelSplitter(2); src.connect(s); for (const c of [0, 1]) { const g = ctx.createGain(); s.connect(g, c); g.connect(trim); } } else src.connect(trim); src.start(0, start); }
  const line = ctx.createBufferSource(), say = ctx.createGain(); line.buffer = await raw.load(Object.values(MANIFEST.voice)[40]!); say.gain.value = dbToGain(-0.5) * Math.SQRT1_2; line.connect(say).connect(mixer.voice); line.start(6);
  let i = 0, spent = 0, worst = 0, frames = 0; const quantum = 128 / SR;
  for (let t = quantum; t < seconds - 0.02; t += 1 / 60) {
    const at = Math.round(t / quantum) * quantum; void ctx.suspend(at).then(() => {
      const from = performance.now(); if (Math.abs(at - 6) < 0.01) mixer.duck.hold('speech', true); if (Math.abs(at - 6 - (line.buffer?.duration ?? 0)) < 0.01) mixer.duck.hold('speech', false);
      for (; i < rec.wishes.length && rec.wishes[i]!.t <= at; i++) { const w = rec.wishes[i]!; Object.assign(player.ear, w.ear); if ('cue' in w) player.play(w.cue); else if ('stop' in w) player.stop(w.stop); else if ('retime' in w) player.retime(w.retime, w.end); else if ('loop' in w) loops.want(w.loop, w.loopCue); else if (w.held !== undefined) mixer.duck.hold(w.duck, w.held); else mixer.duck.trigger(w.duck, w.hold); } loops.update(true, false);
      const ms = performance.now() - from; spent += ms; worst = Math.max(worst, ms); frames++; void ctx.resume();
    });
  }
  const out = await ctx.startRendering(), ch = [0, 1, 2, 3].map((c) => out.getChannelData(c)), low = (c: Float32Array[]) => { const p = weighted(c); let s = 0; for (const v of p) s += v; return -0.691 + 10 * Math.log10(s / p.length); };
  return { peak: round(truePeak(ch.slice(0, 2))), before: round(truePeak(ch.slice(2))), loud: round(low(ch.slice(0, 2)), 1), wishes: rec.wishes.length, ms: round(spent / frames, 3), msMax: round(worst, 1), missing: [...names].filter((n) => !bank.has(n) && MANIFEST.sfx[n]) };
}

/** Jede Fassung einzeln (nach 0,5 s, weil sich die Verdichter erst einpendeln) durch Player und Mischpult: Abweichung vom Zielpegel in dB */
export async function levels(part = 0, parts = 1) {
  const random = Math.random; Math.random = () => 0.5; const rows: { name: string; take: number; level: number; /** Spitze vor dem Mischpult */ raw: number; off: number; peak: number }[] = [];
  const busOf = (n: string): BusName => { const p = SOUNDS[n]!.pack; return n.startsWith('ak_') ? 'score' : /^boss/.test(p) ? 'boss' : /^fam/.test(p) ? 'foe' : /^(kern|klasse|waffe)/.test(p) ? 'own' : /^(start|basis)/.test(p) ? 'ui' : 'world'; };
  try {
    const names = Object.keys(SOUNDS).filter((n, i) => !SOUNDS[n]!.loop && SOUNDS[n]!.load !== 'stream' && i % parts === part), cache = new SoundCache(BASE, new OfflineAudioContext(1, 1, SR));
    for (const n of names) for (const [take, f] of MANIFEST.sfx[n]!.entries()) {
      const buffer = await cache.load(f, SOUNDS[n]!.rate); if (!buffer) { rows.push({ name: n, take, level: 0, raw: 0, off: -99, peak: -99 }); continue; } const ctx = offline(2, buffer.duration + 0.8), mixer = new Mixer(ctx, ctx.destination), bus = busOf(n);
      const player = new Player(ctx, mixer, { pick: () => ({ buffer, take }) } as unknown as Bank, () => 0); player.play({ name: n, bus, prio: 3, send: 0, when: 0.5 }); const r = await ctx.startRendering(), ch = [r.getChannelData(0), r.getChannelData(1)]; cache.keep(() => false);
      rows.push({ name: n, take, level: SOUNDS[n]!.level, raw: round(truePeak([buffer.getChannelData(0)]) + levelOf(n, take), 1), off: round(loudest(ch) - (REFERENCE + SOUNDS[n]!.level + (bus === 'boss' ? -2 : 0))), peak: round(truePeak(ch)) });
    } return rows;
  } finally { Math.random = random; }
}

/** Absenktabelle an echten AudioParams: größte Abweichung vom Tabellenwert, Zeitpunkte aus der Aufnahme */
export async function ducks() {
  const rows: { name: string; bus: string; want: number; got: number; reach: number; back: number }[] = [];
  for (const name of Object.keys(DUCKS) as DuckName[]) {
    const row: DuckRow = DUCKS[name], hold = row.hold ?? 0.6, ctx = offline(DUCK_BUSES.length, 0.2 + row.in + hold + row.out + 0.3), merge = ctx.createChannelMerger(DUCK_BUSES.length), one = ctx.createConstantSource(), params: any = {}; merge.connect(ctx.destination); one.start();
    DUCK_BUSES.forEach((b, i) => { const g = ctx.createGain(); one.connect(g).connect(merge, 0, i); params[b] = g.gain; }); const d = new Ducking(params, null, () => ctx.currentTime), q = 128 / SR, t0 = Math.round(0.2 / q) * q;
    void ctx.suspend(t0).then(() => { const h = d.trigger(name); if (row.hold === null) d.release(h, row.in + hold); void ctx.resume(); }); const out = await ctx.startRendering();
    for (const [i, b] of DUCK_BUSES.entries()) { const want = row.db[b]; if (!want) continue; const c = out.getChannelData(i), at = (t: number) => db(c[Math.min(c.length - 1, Math.round((t0 + t) * SR))]!), first = (ok: (v: number) => boolean, from: number) => { for (let k = Math.round((t0 + from) * SR); k < c.length; k++) if (ok(db(c[k]!))) return k / SR - t0; return 99; };
      rows.push({ name, bus: b, want, got: round(at(row.in + hold / 2)), reach: round((first((v) => v <= want + 0.01, 0) - row.in) * 1000, 1), back: round((first((v) => v >= -0.01, row.in + hold) - row.in - hold - row.out) * 1000, 1) }); }
  } return rows;
}

/** Schneidet ein Band um `hz` weich aus (Fourier hin und zurück). Tiefe Bänder brauchen mehr Breite, sonst klingt das Filter länger als der Raum. */
function band(x: Float32Array, hz: number, width = hz > 1000 ? 0.35 : 0.7): Float64Array {
  const n = 2 ** Math.ceil(Math.log2(x.length * 1.2)), re = new Float64Array(n), im = new Float64Array(n); re.set(x);
  const fft = (sign: number) => { for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j]!, re[i]!]; [im[i], im[j]] = [im[j]!, im[i]!]; } }
    for (let len = 2; len <= n; len <<= 1) { const a = (sign * 2 * Math.PI) / len, half = len / 2, wr = Float64Array.from({ length: half }, (_, k) => Math.cos(a * k)), wi = Float64Array.from({ length: half }, (_, k) => Math.sin(a * k)); for (let i = 0; i < n; i += len) for (let k = 0; k < half; k++) { const p = i + k, q = p + half, r = re[q]! * wr[k]! - im[q]! * wi[k]!, s = re[q]! * wi[k]! + im[q]! * wr[k]!; re[q] = re[p]! - r; im[q] = im[p]! - s; re[p]! += r; im[p]! += s; } } };
  fft(-1); for (let i = 0; i < n; i++) { const f = (Math.min(i, n - i) * SR) / n; const o = Math.abs(Math.log2(Math.max(f, 1) / hz)) / width, g = o >= 1 ? 0 : Math.cos((o * Math.PI) / 2); re[i]! *= g; im[i]! *= g; } fft(1); for (let i = 0; i < n; i++) re[i]! /= n; return re;
}
/** Nachhallzeit je Band aus der rückwärts summierten Energie (−5 bis −25 dB nach dem Einsatz) und Ähnlichkeit der Kanäle */
export async function halls() {
  const rows: { room: string; mono: boolean; ms: number; mb: number; off: number[]; corr: number }[] = [];
  for (const mono of [false, true]) for (const [room, r] of Object.entries(ROOMS)) {
    const from = performance.now(), b = await renderRoom(room as RoomClass, SR, mono, false), ms = performance.now() - from, want = decayOf(r), off: number[] = [];
    for (const [k, hz] of BANDS.entries()) {
      const e = new Float64Array(b.length + 1), parts = Array.from({ length: b.numberOfChannels }, (_, c) => band(b.getChannelData(c), hz)); for (let i = b.length - 1; i >= 0; i--) { e[i] = e[i + 1]!; for (const d of parts) e[i]! += d[i]! ** 2; } const t0 = Math.round((r.pre + r.rise) / 1000 * SR), top = e[t0]!; let n0 = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
      for (let i = t0; i < b.length; i += 48) { const v = 10 * Math.log10(e[i]! / top + 1e-20); if (v > -5 || v < -25) continue; const x = i / SR; n0++; sx += x; sy += v; sxx += x * x; sxy += x * v; } off.push(round((-60 / ((n0 * sxy - sx * sy) / (n0 * sxx - sx * sx)) / want[k]! - 1) * 100, 1));
    }
    let corr = 0; if (!mono) { const f = await renderRoom(room as RoomClass, SR), a = f.getChannelData(0), c = f.getChannelData(1); let ab = 0, aa = 0, cc = 0; for (let i = 0; i < a.length; i++) { ab += a[i]! * c[i]!; aa += a[i]! ** 2; cc += c[i]! ** 2; } corr = ab / Math.sqrt(aa * cc); }
    rows.push({ room: room as RoomClass, mono, ms: round(ms, 0), mb: round((b.length * b.numberOfChannels * 4) / 2 ** 20), off, corr: round(corr) });
  } return rows;
}

/** Eigenverstärkung der Browser-Verdichter bei −60 dB gegen die Werte im Mischpult */
export async function makeup() {
  const out: Record<string, [number, number]> = {};
  for (const [n, s] of Object.entries({ CLOSE, REST, LIMIT })) { const c = new OfflineAudioContext(1, SR, SR), o = c.createOscillator(), g = c.createGain(), d = c.createDynamicsCompressor(); g.gain.value = 0.001; o.frequency.value = 1000; for (const k of ['threshold', 'ratio', 'knee', 'attack', 'release'] as const) d[k].value = s[k]; o.connect(g).connect(d).connect(c.destination); o.start(); const r = (await c.startRendering()).getChannelData(0).slice(SR / 2); out[n] = [round(db(Math.max(...r)) + 60), s.makeup]; } return out;
}
export const targets = { levelOf };
