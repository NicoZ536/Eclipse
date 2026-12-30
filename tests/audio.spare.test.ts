/** Solange eine Welt lädt oder ein Stück verklingt, nimmt die Musik nur, was sie braucht. Hören darf man davon nichts. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OUTRO, SliceTrack, WHILE_LOADING } from '../src/audio/track';

const FRAMES = 6000, SIZE = 384, RATE = (SIZE * 48000) / 1152 /* Byte je Sekunde */, breathe = () => new Promise((r) => setImmediate(r));
/** Leitung, die je Aufruf von `flow` ein Stück liefert */
function setup() {
  const raw = new Uint8Array(FRAMES * SIZE); for (let i = 0; i < FRAMES; i++) raw.set([0xff, 0xfb, 0x94, 0, 0, 0, i >> 8, i & 255], i * SIZE);
  const calls: { at: number; ctl: ReadableStreamDefaultController<Uint8Array>; off: boolean }[] = [];
  vi.stubGlobal('fetch', async (_u: string, o: { signal: AbortSignal }) => { let me!: (typeof calls)[number]; const body = new ReadableStream<Uint8Array>({ start(ctl) { me = { at: 0, ctl, off: false }; calls.push(me); } }); o.signal.addEventListener('abort', () => { me.off = true; me.ctl.error(new DOMException('', 'AbortError')); }); return new Response(body, { headers: { 'content-length': String(raw.length) } }); });
  const srcs: { at: number; len: number; from: number }[] = [], ctx: any = { currentTime: 0, decodeAudioData: async (b: ArrayBuffer) => { const u = new Uint8Array(b); return { first: u[6]! * 256 + u[7]! }; }, createGain: () => ({ gain: { setValueAtTime() {}, linearRampToValueAtTime() {} }, connect: (n: any) => n, disconnect() {} }), createBufferSource: () => { const s: any = { disconnect() {}, stop() {}, connect: (n: any) => n, start(at: number, offset: number, len: number) { srcs.push({ at, len, from: s.buffer.first * 1152 + offset * 48000 }); } }; return s; } };
  const errors: string[] = [], t = new SliceTrack(ctx, {} as any, 'x', null, (m) => errors.push(m)), sent = () => calls.reduce((n, c) => n + c.at, 0);
  const flow = async (seconds: number) => { const c = calls.at(-1)!; if (!c.off && c.at < raw.length) { const to = Math.min(raw.length, c.at + Math.round(seconds * RATE)); c.ctl.enqueue(raw.slice(c.at, to)); c.at = to; if (to === raw.length) c.ctl.close(); } for (let i = 0; i < 4; i++) await breathe(); };
  const run = async (s: number, net = 0) => { for (const end = ctx.currentTime + s; ctx.currentTime < end; ctx.currentTime += 0.1) { t.tick(); await flow(net * 0.1); } };
  /** Das Gespielte schließt lückenlos an und folgt der Datei */ const seamless = () => { let want = 0; for (const [i, s] of srcs.entries()) { expect(Math.round(s.from)).toBe(want); want += Math.round((s.len - 0.01) * 48000); if (srcs[i + 1]) expect(srcs[i + 1]!.at).toBeCloseTo(s.at + s.len - 0.01, 6); } };
  return { t, ctx, calls, srcs, errors, sent, flow, run, seamless };
}
describe('Sparsamer Musikabruf', () => {
  afterEach(() => { vi.unstubAllGlobals(); });
  it('hält beim Laden nur einen Vorrat, spielt weiter und holt danach den Rest, ohne Lücke', async () => {
    const x = setup(); await breathe(); x.t.spare(WHILE_LOADING); await x.flow(5); expect(x.calls[0]!.off).toBe(false); await x.flow(10); expect(x.calls[0]!.off).toBe(true); expect(x.sent() / RATE).toBeLessThan(WHILE_LOADING + 4);
    await x.t.play(); await x.run(5); expect(x.calls).toHaveLength(1); x.t.spare(0); await breathe(); expect(x.calls).toHaveLength(2); await x.run(10, 40); expect(x.t.done).toBe(true); await x.run(30); expect(x.errors).toEqual([]); x.seamless(); expect(x.srcs.reduce((n, s) => n + s.len, 0)).toBeGreaterThan(40);
  });
  it('dauert das Laden länger als der Vorrat, lädt es rechtzeitig weiter', async () => { const x = setup(); await breathe(); x.t.spare(WHILE_LOADING); await x.flow(14); expect(x.calls[0]!.off).toBe(true); await x.t.play(); await x.run(25, 8); expect(x.calls.length).toBe(2); x.seamless(); expect(x.srcs.at(-1)!.at).toBeGreaterThan(20); expect(x.errors).toEqual([]); });
  it('verklingt es, reicht der Rest für die Blende; gewünscht wird es danach wieder ganz', async () => { const x = setup(); await breathe(); await x.t.play(); await x.flow(3.5); await x.run(1); x.t.spare(OUTRO); expect(x.calls[0]!.off).toBe(false); await x.flow(6); expect(x.calls[0]!.off).toBe(true); await x.run(3); x.seamless(); x.t.spare(0); await breathe(); expect(x.calls).toHaveLength(2); await x.flow(200); expect(x.t.done).toBe(true); expect(x.errors).toEqual([]); });
  it('was schon ganz da ist, bleibt', async () => { const x = setup(); await breathe(); await x.flow(200); expect(x.t.done).toBe(true); x.t.spare(WHILE_LOADING); x.t.spare(0); expect(x.calls).toHaveLength(1); });
});
