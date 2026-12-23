import { afterEach, describe, expect, it, vi } from 'vitest';
import { Larder, SoundCache } from '../src/audio/sounds';

afterEach(() => vi.unstubAllGlobals());
/** Wie im Browser: Dekodieren nimmt dem Aufrufer den Speicherblock weg. */
const decode = async (b: ArrayBuffer) => { if (!b.byteLength) throw new Error('entwertet'); structuredClone(b, { transfer: [b] }); return { length: 1000, numberOfChannels: 1, sampleRate: 1000, duration: 5, getChannelData: () => new Float32Array(1000) }; };

describe('Klangdateien: zwei wollen dieselbe zugleich', () => {
  it.each(['Vorrat zuerst', 'Dekodieren zuerst'])('%s: beide bekommen eine brauchbare Datei', async (order) => {
    let calls = 0; vi.stubGlobal('fetch', async () => { calls++; return { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(64) }; });
    const larder = new Larder(''), cache = () => { const c = new SoundCache('', { sampleRate: 1000, decodeAudioData: decode } as never, Infinity, Infinity, larder); c.lasting = true; return c; }, a = cache(), b = cache();
    const jobs = order === 'Vorrat zuerst' ? [larder.stock('x.mp3'), a.load('x.mp3'), b.load('x.mp3')] : [a.load('x.mp3'), larder.stock('x.mp3'), b.load('x.mp3')]; for (const r of await Promise.all(jobs)) expect(r).toBeTruthy();
    expect(calls).toBe(1); const later = await larder.take('x.mp3'); expect(later!.byteLength).toBe(64); // früher lag hier der entwertete Block
  });
});
