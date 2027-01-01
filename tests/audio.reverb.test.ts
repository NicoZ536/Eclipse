/** Nachhall: Hinter dem Ladebild entstehen die Räume samt Einsetzen vorab; was danach klingt, ist dasselbe wie ohne diese Vorarbeit. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import '../src/sim/content';
import type { LevelMap } from '../src/contracts/sim';
import type { Mixer } from '../src/audio/mixer';
import { pickHalls, Reverb } from '../src/audio/reverb';
import { RoomMap } from '../src/audio/rooms';
import { generateLevel } from '../src/sim/world/generator';
import { factories, node } from './audio.kit';

const level = (regionId: 'woods' | 'sanctum') => generateLevel({ regionId, seed: 7, difficulty: 'wanderer', buildings: { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 } }) as LevelMap, maps = { woods: level('woods'), sanctum: level('sanctum') };
const buffer = (c: number, n: number, rate: number) => { const d = Array.from({ length: c }, () => new Float32Array(n)); return { numberOfChannels: c, length: n, sampleRate: rate, getChannelData: (i: number) => d[i]! }; };
/** jedes `convolver.buffer = …` mit dem ersten Wert, den der Raum trägt */ let fitted: Float32Array[], now: { currentTime: number };
const convolver = () => { const n = node({}) as Record<string, unknown>; Object.defineProperty(n, 'buffer', { set(b: ReturnType<typeof buffer>) { fitted.push(b.getChannelData(0).slice()); } }); return n; };
function rig() { const ctx = Object.assign(now = { currentTime: 1 }, factories(), { sampleRate: 8000, createConvolver: convolver }); const mixer = { hall: node({}), hallReturn: node({}), setRoom() {} }; return new Reverb(ctx as unknown as BaseAudioContext, mixer as unknown as Mixer, true); }
const settle = async () => { for (let i = 0; i < 400; i++) await new Promise((r) => setImmediate(r)); }, rooms = (r: 'woods' | 'sanctum') => new RoomMap(maps[r]), want = (r: 'woods' | 'sanctum') => pickHalls(rooms(r).classes).length;

beforeEach(() => {
  fitted = []; vi.stubGlobal('setTimeout', (f: () => void) => setImmediate(f));
  vi.stubGlobal('OfflineAudioContext', class { destination = {}; constructor(private c: number, private n: number, private rate: number) { Object.assign(this, factories(), { sampleRate: rate, createBuffer: buffer, createBufferSource: () => node({ start() {} }) }); } async startRendering() { const b = buffer(this.c, this.n, this.rate); for (let c = 0; c < this.c; c++) b.getChannelData(c).forEach((_, i, d) => { d[i] = Math.sin(i * (c + 1)) / (1 + i); }); return b; } });
});
afterEach(() => vi.unstubAllGlobals());

describe('Nachhall', () => {
  it('setzt die Räume einer Karte hinter dem Ladebild ein; danach ist nichts mehr einzusetzen', async () => {
    const r = rig(), m = rooms('woods'); r.ahead(m); await settle(); expect(fitted.length).toBe(want('woods')); expect(r.room).toBeNull(); void r.load(m); await settle(); for (let i = 0; i < 5; i++) r.fit(m.current); r.enter(m.current); expect(fitted.length).toBe(want('woods')); expect(r.room).not.toBeNull();
  });
  it('ergibt dieselben Räume wie ohne Vorarbeit', async () => {
    const m = rooms('woods'), a = rig(); void a.load(m); await settle(); for (let i = 0; i < 5; i++) a.fit(m.current); const plain = fitted, room = a.room, bytes = a.bytes; fitted = [];
    const b = rig(); b.ahead(m); void b.load(m); await settle(); b.enter(m.current); expect(plain.length).toBe(want('woods')); const key = (l: Float32Array[]) => l.map((d) => d.join()).sort(); expect(key(fitted)).toEqual(key(plain)); expect(b.room).toBe(room); expect(b.bytes).toBe(bytes);
  });
  it('lässt den alten Hall bis zur neuen Karte klingen und behält nichts, was am Ende doch nicht betreten wird', async () => {
    const r = rig(), home = rooms('woods'); void r.load(home); await settle(); for (let i = 0; i < 5; i++) r.fit(home.current); r.enter(home.current); const was = r.room, bytes = r.bytes; r.ahead(rooms('sanctum')); await settle(); expect(r.room).toBe(was);
    const again = new RoomMap({ ...maps.woods }); void r.load(again); await settle(); for (let i = 0; i < 5; i++) r.fit(again.current); r.enter(again.current); expect(r.room).toBe(was); expect(r.bytes).toBe(bytes);
  });
});
