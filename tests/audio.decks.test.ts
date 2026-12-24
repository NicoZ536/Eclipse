/** Zusammenspiel von Zustand, Stück und Kontextuhr: Schichten auf dem Schlag, Einsatz und Phasenwechsel des Bosses, Puls und Ton. */
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Bank } from '../src/audio/bank';
import { DeckBus, type Cueing } from '../src/audio/decks';
import { PIECES, SOUNDS } from '../src/audio/manifest';
import { gridOf } from '../src/audio/raster';
import { Under } from '../src/audio/under';
import { factories, node } from './audio.kit';

interface Call { what: string; v: number; t: number }
interface Started { at: number; offset: number; len: number; to: any; stop: number; first: number }
/** Kontext, der jede Planung an Reglern mitschreibt */
function lab() {
  const started: Started[] = [], traced = () => { const calls: Call[] = [], p: any = { value: 0, calls }; for (const what of ['setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime', 'setTargetAtTime']) p[what] = (v: number, t: number) => { calls.push({ what, v, t }); p.value = v; }; p.cancelScheduledValues = () => {}; return p; };
  const gains: any[] = [], ctx: any = { ...factories(), state: 'running', currentTime: 10, sampleRate: 48000, createGain: () => { const n = node({ gain: traced() }); n.gain.value = 1; gains.push(n); return n; }, createBiquadFilter: () => node({ frequency: traced() }),
    decodeAudioData: async (b: ArrayBuffer) => { const u = new Uint8Array(b); return { first: u[6]! * 256 + u[7]!, duration: 4 }; },
    createBufferSource: () => { const s: any = node(); s.start = (at: number, offset: number, len: number) => { started.push((s.rec = { at, offset, len, to: s.to[0], stop: Infinity, first: s.buffer.first ?? 0 })); }; s.stop = (t: number) => { s.rec.stop = t; }; return s; } };
  return { ctx, started, gains };
}
const settle = async () => { for (let i = 0; i < 6; i++) await new Promise((r) => setImmediate(r)); };
beforeEach(() => {
  vi.stubGlobal('window', { Audio: class { paused = true; ended = false; src = ''; addEventListener() {} async play() { this.paused = false; } pause() { this.paused = true; } } }); vi.stubGlobal('document', { hidden: false });
  const raw = new Uint8Array(6000 * 384); for (let i = 0; i < 6000; i++) raw.set([0xff, 0xfb, 0x94, 0, 0, 0, i >> 8, i & 255], i * 384); vi.stubGlobal('fetch', async () => new Response(raw, { status: 200 }));
});
afterEach(() => vi.unstubAllGlobals());
const open = (file: string) => {
  const x = lab(), bus = new DeckBus(x.ctx, node(), ''), run = async (s: number, cue?: Cueing, each?: () => void) => { for (const end = x.ctx.currentTime + s; x.ctx.currentTime < end; ) { x.ctx.currentTime += 0.05; bus.want(file, true, 1, 0.05, cue); each?.(); await settle(); } };
  return { ...x, bus, run, deck: () => (bus as any).current, /** Dateistelle in Abtastwerten */ pos: (s: Started) => Math.round(s.first * 1152 + s.offset * 48000) };
};

describe('Schichten eines Gebietsstücks', () => {
  it('Schlagwerk steht genau auf dem Schlag, das Bett kommt mit; Blech und Schlagwerk gehen erst nach dem Takt', async () => {
    const x = open('music/woods_bett.mp3'); await x.run(3); x.bus.voice({ level: 0, bed: -Infinity, at: 0 }); const [drums, brass] = x.deck().stems.map((g: any) => g.gain), bed = x.deck().bed.gain.gain; expect([drums.value, brass.value, bed.value]).toEqual([0, 0, 0]);
    const at = x.bus.mark('beat', 0.05)!; expect(at - x.ctx.currentTime).toBeLessThan(0.9); x.bus.voice({ level: 1, bed: 0, at }); expect(drums.calls.at(-1)).toMatchObject({ v: 1 }); expect(at - drums.calls.at(-1).t).toBeCloseTo(0.03, 2); expect(bed.calls.at(-1)).toMatchObject({ v: 1, t: drums.calls.at(-1).t }); expect(brass.calls).toHaveLength(1);
    const n = drums.calls.length; x.bus.voice({ level: 1, bed: 0, at }); expect(drums.calls).toHaveLength(n); // nichts Neues, nichts geplant
    const out = x.bus.mark('two', 0.05)!; x.bus.voice({ level: 0, bed: 0, at: out }); expect(drums.calls.at(-1)).toMatchObject({ v: 0, t: out });
  });
  it('fehlt die Kampfschicht, bleibt das Raster nutzbar', async () => { const x = open('music/woods_bett.mp3'); await x.run(1); expect(x.bus.layered).toBe(true); expect(x.bus.barTime).toBeCloseTo(3.04, 1); expect(x.bus.mark('bar', 0)).not.toBeNull(); });
});

describe('Bossstück', () => {
  const file = 'music/boss_hollow_stag.mp3', p = PIECES.boss_hollow_stag!, cue = (o: Partial<Cueing>): Cueing => ({ section: 0, start: 0, jump: 0, dip: false, ...o });
  it('liegt still bereit und setzt mit dem ersten Ton auf der verabredeten Zeit ein, sofort in voller Stärke', async () => {
    const x = open(file); await x.run(1, cue({ start: Infinity })); expect(x.started).toHaveLength(0); const start = x.ctx.currentTime + 1.234; await x.run(2, cue({ start })); expect(x.started[0]!.at).toBeCloseTo(start, 9); expect(x.deck().gain.gain.value).toBeGreaterThan(0.99);
  });
  it('D3: Phasenwechsel fällt auf die Eins des Akzents; bis dahin sinkt das Alte auf −12 dB und 700 Hz, ohne zu verstummen', async () => {
    const x = open(file); await x.run(4, cue({ start: 10.5 })); const old = x.deck().bed, now = x.ctx.currentTime, jump = now + SOUNDS.ak_boss_phase_hollow_stag_2!.one! + 0.03; await x.run(5, cue({ section: 1, start: 10.5, jump, dip: true }));
    const first = x.started.find((s) => x.pos(s) >= p.loops[1]![0] - 1 && s.at >= jump - 0.01)!; expect(Math.abs(first.at - jump)).toBeLessThan(0.02); expect(x.pos(first)).toBe(p.loops[1]![0]); expect(x.deck().bed).not.toBe(old);
    const g = old.gain.gain.calls.filter((c: Call) => c.what === 'linearRampToValueAtTime').at(-1)!, f = old.air.frequency.calls.at(-1)!; expect(20 * Math.log10(g.v)).toBeCloseTo(-12, 5); expect(g.t - now).toBeCloseTo(0.65, 1); expect(f.v).toBe(700);
    const before = x.started.filter((s) => s.at < jump - 0.01); let end = before[0]!.at; for (const s of before) { expect(s.at).toBeCloseTo(end, 4); end = s.at + Math.min(s.len - 0.01, jump - s.at); } expect(end).toBeCloseTo(jump, 2); // lückenlos bis zur Eins
  });
  it('ohne verabredete Zeit wechselt er auf der nächsten Eins', async () => { const x = open(file); await x.run(4, cue({})); await x.run(6, cue({ section: 1 })); const first = x.started.find((s) => x.pos(s) === p.loops[1]![0])!; expect(first).toBeTruthy(); expect(x.deck().section).toBe(1); });
});

describe('Puls und Ton unter der Musik', () => {
  const bank = (name: string) => ({ has: (n: string) => n === name, load: vi.fn(), pick: () => ({ buffer: { duration: 8 }, take: 0 }) }) as unknown as Bank;
  it('der Puls setzt auf jedem zweiten Takt neu an und driftet auch über fünf Minuten nicht', () => {
    const x = lab(), u = new Under(x.ctx, node(), bank('ak_puls_e')), g = gridOf(PIECES.woods!), two = g.two.map((m) => m / 48000), t0 = 9.3, loop = SOUNDS.ak_puls_e!.loop![0]!, len = 6.076;
    const ones = Array.from({ length: 60 }, (_, i) => t0 + i * len), mark = (lead: number) => ones.find((o) => o >= x.ctx.currentTime + lead)! - x.ctx.currentTime; expect(two.length).toBeGreaterThan(10);
    for (; x.ctx.currentTime < 300; x.ctx.currentTime += 0.05) u.want('ak_puls_e', mark, true); expect(x.started.length).toBeGreaterThan(44);
    for (const s of x.started) { const one = s.at + (loop[0] - s.offset); expect(Math.min(...ones.map((o) => Math.abs(o - one)))).toBeLessThan(1e-6); }
    u.want('', null, true); expect(u.playing).toBe(''); for (const s of x.started.slice(-1)) expect(s.stop).toBeLessThan(x.ctx.currentTime + 1);
  });
  it('stand die Seite lange still, setzt der Ton jetzt ein und nicht in der Vergangenheit', () => { const x = lab(), u = new Under(x.ctx, node(), bank('ak_ton_g')), long: number[] = [], make = x.ctx.createBufferSource.bind(x.ctx); x.ctx.createBufferSource = () => { const s = make(), start = s.start.bind(s); s.start = (at = 0, from = 0, dur = 0) => { long.push(dur); expect(at).toBeGreaterThanOrEqual(x.ctx.currentTime); start(at, from, dur); }; return s; }; u.want('ak_ton_g', null, true); x.ctx.currentTime += 60; u.want('ak_ton_g', null, true); expect(long.length).toBeGreaterThan(1); for (const d of long) expect(d).toBeGreaterThan(0); });
  it('fehlt er im Kampf, bleibt es still, statt zu dekodieren', () => { const x = lab(), b = bank('nichts'), u = new Under(x.ctx, node(), b); u.want('ak_ton_g', null, true); expect(b.load).not.toHaveBeenCalled(); expect(x.started).toHaveLength(0); u.want('ak_ton_g', null, false); expect(b.load).toHaveBeenCalledOnce(); });
});
