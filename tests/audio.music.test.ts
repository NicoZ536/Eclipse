import { existsSync, readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '../src/sim/content';
import { MANIFEST } from '../src/audio/manifest';
import { TRACKS } from '../src/audio/music';
import { SliceTrack, frameBytes, type Loop } from '../src/audio/track';
import { Regions } from '../src/sim/registry';

const root = new URL('../public/audio/', import.meta.url), files = Object.values(TRACKS).flatMap((p) => p.files.map((f): [string, string] => [f, p.files[0]!]));

describe('Musikdateien', () => {
  it('jede angeforderte Musik hat einen Eintrag', () => {
    for (const n of ['title', 'hub', 'victory', 'defeat', 'boss', ...Regions.all().map((r) => r.id), ...Regions.all().flatMap((r) => (r.boss ? [`boss_${r.boss}`] : []))]) expect(MANIFEST.music[n], n).toBeTruthy();
  });
  it('alle Dateien des Verzeichnisses liegen vor', () => { for (const f of [...Object.values(MANIFEST.sfx).flat(), ...files.map((x) => x[0]), ...Object.values(MANIFEST.ambience), ...Object.values(MANIFEST.voice)]) expect(existsSync(new URL(f, root)), f).toBe(true); });
  it.each(files)('%s: gleich lange Rahmen, Schleife innerhalb der Datei', (f, first) => {
    const b = readFileSync(new URL(f, root)), n = frameBytes(b); expect(n).toBeGreaterThan(0); expect(b.length % n).toBe(0); expect(b.length).toBeLessThan(2.5e6);
    for (let i = 0; i < b.length; i += n) if (frameBytes(b.subarray(i, i + 4)) !== n || (b[i + 4]! | (b[i + 5]! & 0x80)) !== 0) throw new Error(`Rahmen bei ${i}: andere Länge oder Bitreservoir`); // main_data_begin = 0
    const { loops, beats, bars } = TRACKS[first]!, end = (b.length / n) * 1152; if (!loops.length) return expect(end / 48000).toBeLessThan(25);
    for (const l of loops) { expect(l[0]).toBeGreaterThanOrEqual(0); expect(l[1] - l[0]).toBeGreaterThan(12 * 48000); expect(l[1] + 5 * 1152).toBeLessThanOrEqual(end); expect(bars.some((i) => beats[i]! >= l[0] - 2000 && beats[i]! < l[1])).toBe(true); }
    expect(loops.reduce((s, l) => s + l[1] - l[0], 0)).toBeGreaterThan(60 * 48000); // Bosse: drei Abschnitte, einer je Phase
  });
});

describe('Abschnittsweise Wiedergabe', () => {
  type Src = { at: number; offset: number; len: number; stopped: boolean; onended: (() => void) | null; buffer: any };
  /** Rahmen tragen ihre Nummer, so ist an jedem Abschnitt ablesbar, welche Stelle der Datei er spielt. */
  const make = async (seconds: number, loop: Loop, body?: Uint8Array<ArrayBuffer>, status = 200) => {
    const frames = Math.ceil((seconds * 48000) / 1152), raw = body ?? new Uint8Array(frames * 384); if (!body) for (let i = 0; i < frames; i++) raw.set([0xff, 0xfb, 0x94, 0, 0, 0, i >> 8, i & 255], i * 384);
    const srcs: Src[] = [], ctx: any = { currentTime: 0, decodeAudioData: async (b: ArrayBuffer) => { const u = new Uint8Array(b); return { first: u[6]! * 256 + u[7]!, frames: u.length / 384 }; },
      createGain: () => ({ gain: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect: (n: any) => n, disconnect() {} }),
      createBufferSource: () => { const s: any = { stopped: false, onended: null, connect: (n: any) => n, start(at: number, offset: number, len: number) { Object.assign(s, { at, offset, len }); srcs.push(s); }, stop() { s.stopped = true; } }; return s; } };
    vi.stubGlobal('fetch', async () => new Response(status === 200 ? raw : null, { status })); const errors: [string, boolean][] = [], t = new SliceTrack(ctx, {} as any, 'x', loop, (m, f) => errors.push([m, f]));
    const run = async (s: number) => { for (const end = ctx.currentTime + s; ctx.currentTime < end; ctx.currentTime += 0.1) { t.tick(); await new Promise((r) => setImmediate(r)); } };
    await vi.waitFor(() => expect((t as any).done || errors.length).toBeTruthy()); return { t, ctx, srcs, errors, run, /** Dateistelle in Abtastwerten */ pos: (s: Src) => Math.round(s.buffer.first * 1152 + s.offset * 48000), max: () => srcs.filter((s) => !s.stopped && s.at + s.len > ctx.currentTime).length };
  };
  afterEach(() => vi.unstubAllGlobals());

  it('reiht Abschnitte lückenlos und springt genau vom Ende zum Anfang der Schleife', async () => {
    const loop = [100_003, 1_000_001] as const, x = await make(30, loop); await x.t.play(); let most = 0; for (let i = 0; i < 60; i++) { await x.run(1); most = Math.max(most, x.max()); }
    expect(most).toBeLessThanOrEqual(3); let want = 0, jumps = 0;
    for (const [i, s] of x.srcs.entries()) {
      expect(x.pos(s)).toBe(want); const n = Math.round((s.len - 0.01) * 48000), next = x.srcs[i + 1]; want += n; if (want === loop[1]) { want = loop[0]; jumps++; } expect(want).toBeLessThan(loop[1]);
      expect(s.offset + s.len).toBeLessThan((s.buffer.frames * 1152) / 48000); if (next) expect(next.at).toBeCloseTo(s.at + n / 48000, 9);
    }
    expect(jumps).toBeGreaterThanOrEqual(2);
  });
  it('setzt nach einer Pause an derselben Stelle fort', async () => {
    const x = await make(30, [0, 1_200_000]); await x.t.play(); await x.run(11); const now = x.ctx.currentTime, start = x.srcs[0]!.at; x.t.pause(); expect(x.srcs.every((s) => s.stopped)).toBe(true); const n = x.srcs.length; await x.run(5); expect(x.srcs).toHaveLength(n);
    await x.t.play(); await x.run(1); expect(x.pos(x.srcs[n]!) / 48000).toBeCloseTo(now - start, 3);
  });
  it('endet ohne Schleife von selbst und beginnt danach wieder vorn', async () => {
    const x = await make(12, null); await x.t.play(); await x.run(14); expect(x.t.ended).toBe(true); expect(x.t.paused).toBe(true); const n = x.srcs.length; await x.t.play(); await x.run(1); expect(x.t.ended).toBe(false); expect(x.pos(x.srcs[n]!)).toBe(0);
  });
  it('meldet fehlende und unpassende Dateien als endgültig, Serverfehler als vorübergehend', async () => {
    expect((await make(1, null, undefined, 404)).errors).toEqual([['Error: 404', true]]); expect((await make(1, null, undefined, 503)).errors).toEqual([['Error: 503', false]]);
    expect((await make(1, null, new TextEncoder().encode('<!doctype html>'))).errors[0]![1]).toBe(true);
  });
  it('gibt beim Verwerfen alles frei und meldet keinen Fehler', async () => { const x = await make(30, [0, 1_200_000]); await x.t.play(); await x.run(3); x.t.dispose(); expect(x.srcs.every((s) => s.stopped)).toBe(true); expect(x.errors).toEqual([]); });
});

describe('Schichten und Bossabschnitte', () => {
  afterEach(() => vi.unstubAllGlobals());
  /** Zwei Dateien; `lost`: die zweite fehlt */
  const make = async (lost = false) => {
    const raw = new Uint8Array(1250 * 384); for (let i = 0; i < 1250; i++) raw.set([0xff, 0xfb, 0x94, 0, 0, 0, i >> 8, i & 255], i * 384); vi.spyOn(console, 'warn').mockImplementation(() => {});
    const srcs: { at: number; pos: number; out: string; stop: number }[] = [], ctx: any = { currentTime: 0, sampleRate: 48000, decodeAudioData: async (b: ArrayBuffer) => { const u = new Uint8Array(b); return { first: u[6]! * 256 + u[7]! }; },
      createGain: () => { const g: any = { gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} }, connect: (n: any) => (g.to = n), disconnect() {} }; return g; },
      createBufferSource: () => { const s: any = { connect: (n: any) => (s.to = n), start(at: number, offset: number) { srcs.push((s.rec = { at, pos: Math.round(s.buffer.first * 1152 + offset * 48000), out: s.to.to, stop: Infinity })); }, stop(t = 0) { s.rec.stop = t; } }; return s; } };
    vi.stubGlobal('fetch', async (u: string) => new Response(lost && u === 'b' ? null : raw, { status: lost && u === 'b' ? 404 : 200 })); const errors: string[] = [], t = new SliceTrack(ctx, ['A', 'B'] as any, ['a', 'b'], [0, 600_000], (m) => errors.push(m)); await vi.waitFor(() => expect(t.done).toBe(true)); await new Promise((r) => setTimeout(r, 5));
    const run = async (s: number) => { for (const end = ctx.currentTime + s; ctx.currentTime < end; ctx.currentTime += 0.1) { t.tick(); await new Promise((r) => setImmediate(r)); } }; return { t, ctx, srcs, errors, run };
  };
  it('beide Schichten beginnen jeden Abschnitt auf denselben Abtastwert, auch nach zehn Minuten', async () => {
    const x = await make(); await x.t.play(); await x.run(600); const a = x.srcs.filter((s) => s.out === 'A'), b = x.srcs.filter((s) => s.out === 'B'); expect(a.length).toBeGreaterThan(180); expect(b.map((s) => [s.at, s.pos])).toEqual(a.map((s) => [s.at, s.pos]));
  });
  it('fehlt die Kampfschicht, spielt das Bett weiter', async () => { const x = await make(true); await x.t.play(); await x.run(10); expect(x.errors).toEqual([]); expect(x.srcs.length).toBeGreaterThan(2); expect(x.srcs.every((s) => s.out === 'A')).toBe(true); });
  it('springt genau auf die nächste Eins in den neuen Abschnitt', async () => {
    const x = await make(); await x.t.play(); await x.run(4); const bars = [48_000, 144_000, 240_000, 336_000], at = x.t.nextMark(bars, 0.5)!; expect(x.t.position(at)! / 48000).toBeCloseTo(at - 0.03, 2); expect(bars.some((b) => Math.abs(x.t.position(at)! - b) < 1)).toBe(true);
    x.t.jump([800_000, 1_200_000], at); await x.run(3); const next = x.srcs.filter((s) => s.pos >= 799_000); expect(next[0]!.at).toBeCloseTo(at, 6); expect(next[0]!.pos).toBe(800_000); for (const s of x.srcs) if (s.pos < 799_000 && s.at < at) expect(s.stop === Infinity || s.stop <= at + 0.03).toBe(true);
    await x.run(12); expect(x.srcs.filter((s) => s.pos === 800_000).length).toBeGreaterThan(2); // wiederholt den neuen Abschnitt
  });
});
