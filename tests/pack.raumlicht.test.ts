import { describe, expect, it } from 'vitest';
import type { LevelMap, MapSpec } from '../src/contracts/sim';
import { type EnvData, envOf, roomAt, roomOf, shape } from '../src/pack/shape/environment';
import environment, { originalTheme } from '../src/pack/view/environment';
import { themeOf } from '../src/render/environment/theme';

const SPEC = { regionId: 'woods', seed: 7 } as MapSpec, ROOMS = [{ x: 0, z: 0, r: 8, type: 'start' }, { x: 30, z: 0, r: 6, type: 'treasure' }, { x: 30, z: 2, r: 2, type: 'secret' }];
const data = (rooms: EnvData['rooms']): EnvData => ({ scenes: {}, ...(rooms ? { rooms } : {}) });

describe('Lichtstimmung je Raum', () => {
  it('findet den engsten Raum', () => { expect(roomAt(ROOMS, 1, 1)).toBe(0); expect(roomAt(ROOMS, 30, 2)).toBe(2); expect(roomAt(ROOMS, 34, 0)).toBe(1); expect(roomAt(ROOMS, 15, 0)).toBe(-1); });
  it('die Nummer auf der festen Karte geht vor der Art im Gebiet', () => { const d = data({ woods: { 'type:treasure': { moon: '#ff0000', moonI: 2 } }, 'woods#7': { r1: { moon: '#00ff00' } } }); expect(roomOf(d, SPEC, ROOMS, 1)).toEqual({ moon: '#00ff00', moonI: 2 }); expect(roomOf(d, { ...SPEC, seed: 8 }, ROOMS, 1)).toEqual({ moon: '#ff0000', moonI: 2 }); expect(roomOf(d, SPEC, ROOMS, 0)).toBeNull(); expect(envOf(d, SPEC)).toEqual({}); });
  it('Prüfung: begrenzt Zahlen, streicht Feststehendes, weist Fremdes ab', () => { const d = shape.check({ scenes: {}, rooms: { woods: { r1: { moonI: 900, weather: 'rain', grass: 2 }, r2: { weather: 'rain' } } } }); expect(d.rooms).toEqual({ woods: { r1: { moonI: 8 } } }); expect(shape.count(d)).toBe(1); expect(() => shape.check({ scenes: {}, rooms: { woods: { '../x': { moonI: 1 } } } })).toThrow(/gibt es nicht/); expect(() => shape.check({ scenes: {}, rooms: { woods: { r1: { moon: 'url(x)' } } } })).toThrow(); expect(shape.check({ scenes: {} }).rooms).toBeUndefined(); });
  it('blendet beim Betreten ein und beim Verlassen spurlos aus', () => {
    const map = { regionId: 'woods', rooms: ROOMS } as unknown as LevelMap, me = { id: 1, x: 0, z: 0 }, w = { map, state: { spec: SPEC, actors: [me] } }, ears: Record<string, (e: never) => void> = {}; let tints = 0; const host = { render: { env: { retint: () => { tints++; } } }, world: w, app: { session: { localId: 1 } }, on: (t: string, f: (e: never) => void) => { ears[t] = f; return () => {}; } };
    const a = environment.mount(host as never), frame = (n: number) => { for (let i = 0; i < n; i++) ears.frame!({ dt: 1 / 60 } as never); }, t = themeOf(map), was = originalTheme(map).moonI; a.map!(map, SPEC); a.set(data({ woods: { 'type:treasure': { moonI: 7, mist: 0.5 } } }), w as never);
    frame(30); expect(t.moonI).toBe(was); expect(tints).toBe(0); me.x = 34; frame(6); expect(t.moonI).toBeGreaterThan(was); expect(t.moonI).toBeLessThan(7); frame(400); expect(t.moonI).toBe(7); const full = tints; frame(60); expect(tints).toBe(full); me.x = 0; frame(500); expect(t.moonI).toBe(was); expect(t.mist).toBe(originalTheme(map).mist); const still = tints; frame(60); expect(tints).toBe(still);
  });
});
