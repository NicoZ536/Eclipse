import { existsSync, readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '../src/sim/content';
import { MANIFEST } from '../src/audio/manifest';
import { TRACKS } from '../src/audio/music';
import { firstFrom, gridOf, lastUpTo } from '../src/audio/raster';
import { SliceTrack, frameBytes, type Loop } from '../src/audio/track';
import { Regions } from '../src/sim/registry';

const root = new URL('../public/audio/', import.meta.url), files = Object.values(TRACKS).flatMap((p) => p.files.map((f): [string, string] => [f, p.files[0]!]));

describe('Musikdateien', () => {
  it('jede angeforderte Musik hat einen Eintrag', () => {
    for (const n of ['title', 'hub', 'victory', 'defeat', 'boss', ...Regions.all().map((r) => r.id), ...Regions.all().flatMap((r) => (r.boss ? [`boss_${r.boss}`] : []))]) expect(MANIFEST.music[n], n).toBeTruthy();
  });
  it('alle Dateien des Verzeichnisses liegen vor', () => { for (const f of [...Object.values(MANIFEST.sfx).flat(), ...files.map((x) => x[0]), ...Object.values(MANIFEST.ambience), ...Object.values(MANIFEST.voice).flatMap((p) => Object.values(p).flat())]) expect(existsSync(new URL(f, root)), f).toBe(true); });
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
      createBufferSource: () => { const s: any = { disconnect() {}, stopped: false, onended: null, connect: (n: any) => n, start(at: number, offset: number, len: number) { Object.assign(s, { at, offset, len }); srcs.push(s); }, stop() { s.stopped = true; } }; return s; } };
    vi.stubGlobal('fetch', async () => new Response(status === 200 ? raw : null, { status })); const errors: [string, boolean][] = [], t = new SliceTrack(ctx, {} as any, 'x', loop, (m, f) => errors.push([m, f]));
    const run = async (s: number) => { for (const end = ctx.currentTime + s; ctx.currentTime < end; ctx.currentTime += 0.1) { t.tick(); await new Promise((r) => setImmediate(r)); } };
    await vi.waitFor(() => expect((t as any).done || errors.length).toBeTruthy()); return { t, ctx, srcs, errors, run, /** Dateistelle in Abtastwerten */ pos: (s: Src) => Math.round(s.buffer.first * 1152 + s.offset * 48000), max: () => srcs.filter((s) => !s.stopped && s.at + s.len > ctx.currentTime).length };
  };
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it('reiht Abschnitte lückenlos und springt genau vom Ende zum Anfang der Schleife', async () => {
    const loop = [100_003, 1_000_001] as const, x = await make(30, loop); await x.t.play(); let most = 0; for (let i = 0; i < 60; i++) { await x.run(1); most = Math.max(most, x.max()); }
    expect(most).toBeLessThanOrEqual(3); let want = 0, jumps = 0;
    for (const [i, s] of x.srcs.entries()) {
      expect(x.pos(s)).toBe(want); const n = Math.round((s.len - 0.01) * 48000), next = x.srcs[i + 1]; want += n; if (want === loop[1]) { want = loop[0]; jumps++; } expect(want).toBeLessThan(loop[1]);
      expect(s.offset + s.len).toBeLessThan((s.buffer.frames * 1152) / 48000); if (next) expect(next.at).toBeCloseTo(s.at + n / 48000, 9);
    }
    expect(jumps).toBeGreaterThanOrEqual(2);
  });
  it('Rückkehr aus dem Hintergrund meldet sich bis zu dreimal: Das Stück läuft trotzdem nur einmal', async () => {
    const x = await make(30, [0, 1_200_000]); await x.t.play(); await x.run(4); for (let k = 0; k < 3; k++) { x.t.pause(); void x.t.play(); void x.t.play(); await x.run(0.3); void x.t.play(); await x.run(4); expect(x.srcs.filter((s) => !s.stopped && s.at <= x.ctx.currentTime && s.at + s.len - 0.02 > x.ctx.currentTime)).toHaveLength(1); }
  });
  it('bricht ein Anruf das Dekodieren ab, geht das Stück danach an derselben Stelle weiter; eine kaputte Datei wird gemeldet', async () => {
    let ms = 1000; vi.spyOn(performance, 'now').mockImplementation(() => ms); const x = await make(30, [0, 1_200_000]), good = x.ctx.decodeAudioData, bad = async () => { throw new Error('EncodingError'); }; await x.t.play(); await x.run(4); const n = x.srcs.length, next = x.pos(x.srcs.at(-1)!) + Math.round((x.srcs.at(-1)!.len - 0.01) * 48000);
    x.ctx.state = 'interrupted'; x.ctx.decodeAudioData = bad; await x.run(4); expect([x.srcs.length, x.errors]).toEqual([n, []]); x.ctx.state = 'running'; x.ctx.decodeAudioData = good; ms += 600; await x.run(1); expect(x.pos(x.srcs[n]!)).toBe(next);
    x.ctx.decodeAudioData = bad; await x.run(6); expect(x.errors.length).toBeGreaterThan(0); expect(x.errors[0]![1]).toBe(true);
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
      createBufferSource: () => { const s: any = { disconnect() {}, connect: (n: any) => (s.to = n), start(at: number, offset: number) { srcs.push((s.rec = { at, pos: Math.round(s.buffer.first * 1152 + offset * 48000), out: s.to.to, stop: Infinity })); }, stop(t = 0) { s.rec.stop = t; } }; return s; } };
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
  it('nennt die nächste Eins auch jenseits des Eingeplanten, über die Naht hinweg, auf den Abtastwert', async () => {
    const x = await make(), bars = [48_000, 144_000, 240_000, 336_000, 432_000, 528_000]; expect(x.t.nextMark(bars, 0)).toBeNull(); await x.t.play(); await x.run(4);
    const start = x.srcs[0]!.at, at = (n: number) => start + n / 48000; // Stelle in durchgezählten Abtastwerten
    for (let k = 0; k < 400; k++) { const lead = 0.05 + k * 0.11, from = (x.ctx.currentTime + lead - start) * 48000, turn = Math.floor(from / 600_000); let want = Infinity; for (const n of [turn, turn + 1]) for (const b of bars) if (n * 600_000 + b >= from - 1e-3) want = Math.min(want, n * 600_000 + b); expect(x.t.nextMark(bars, lead)!).toBeCloseTo(at(want), 7); }
    const far = x.t.nextMark(bars, 9)!; await x.run(9.5); expect(bars.some((b) => Math.abs(x.t.position(far)! - b) < 0.01)).toBe(true);
  });
  it('startAt: der erste Ton fällt genau auf die verabredete Zeit; kommt er zu spät, stimmt trotzdem die Stelle', async () => {
    const x = await make(); await x.t.startAt(2.345); await x.run(1); expect(x.srcs[0]).toMatchObject({ at: 2.345, pos: 0 }); await x.run(4); expect(x.srcs[2]!.at).toBeCloseTo(5.345, 9);
    const y = await make(); y.ctx.currentTime = 1; await y.t.startAt(0.5); await y.run(0.1); const s = y.srcs[0]!; expect(s.at).toBeGreaterThan(1); expect(s.pos).toBe(Math.round((s.at - 0.5) * 48000));
  });
  it('Sprung hinter das Eingeplante: das Alte spielt lückenlos bis genau dorthin, dann beginnt das Neue auf eigenem Ausgang', async () => {
    const x = await make(); await x.t.play(); await x.run(1); const at = x.srcs[0]!.at + 10.4321; x.t.jump([800_000, 1_200_000], at, 'C' as any); await x.run(12); const a = x.srcs.filter((s) => s.out === 'A'), c = x.srcs.filter((s) => s.out === 'C'); expect(c[0]!.at).toBeCloseTo(at, 9); expect(c[0]!.pos).toBe(800_000);
    let end = a[0]!.at, pos = 0; for (const s of a) { expect(s.at).toBeCloseTo(end, 6); expect(s.pos).toBe(pos); const n = Math.min(144_000, Math.round((at - s.at) * 48000)); end = s.at + n / 48000; pos += n; } expect(end).toBeCloseTo(at, 4);
  });
  it('nie mehr als neun Sekunden je Datei dekodiert, kein Abruf länger als vier: auch das längste Stück liegt nie am Stück im Speicher', async () => {
    const x = await make(); let most = 0, longest = 0; const decode = x.ctx.decodeAudioData; x.ctx.decodeAudioData = (b: ArrayBuffer) => { longest = Math.max(longest, (b.byteLength / 384) * 1152 / 48000); return decode(b); }; await x.t.play();
    for (let i = 0; i < 600; i++) { x.ctx.currentTime += 0.1; for (const l of (x.t as any).live) if (l.start + l.len < x.ctx.currentTime) l.src.onended(); x.t.tick(); await new Promise((r) => setImmediate(r)); most = Math.max(most, x.t.decoded); }
    expect(longest).toBeLessThan(4.3); expect(most / 2).toBeLessThan(9.6 * 48000 * 8); expect(most).toBeGreaterThan(1e6);
  });
});

describe('Raster', () => {
  it.each(Object.values(TRACKS).filter((p) => p.loops.length).map((p) => [p.files[0]!, p] as const))('%s: Marken aufsteigend, Mehrtakter sitzen auf Einsen und auf dem Schleifenanfang', (_f, p) => {
    const g = gridOf(p); for (const u of ['beat', 'bar', 'two', 'eight'] as const) { expect(g[u].length, u).toBeGreaterThan(0); expect(g[u].every((x, i) => !i || x > g[u][i - 1]!)).toBe(true); } expect(g.two.every((x) => g.bar.includes(x))).toBe(true); expect(g.eight.every((x) => g.two.includes(x))).toBe(true);
    for (const [from, to] of p.loops) { expect(g.eight.some((x) => Math.abs(x - from) < 2000 || (x >= from && x < to))).toBe(true); expect(g.two.filter((x) => x >= from - 2000 && x < to).length).toBeGreaterThanOrEqual(3); } expect(g.barTime).toBeGreaterThan(1.4); expect(g.barTime).toBeLessThan(3.6);
  });
  it('Suche in der Liste', () => { const l = [10, 20, 30]; expect([0, 10, 11, 31].map((x) => firstFrom(l, x))).toEqual([0, 0, 1, 3]); expect([5, 10, 29, 99].map((x) => lastUpTo(l, x))).toEqual([null, 10, 20, 30]); });
});
