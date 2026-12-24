import { describe, expect, it } from 'vitest';
import { PRIO, type Cue } from '../src/audio/desk';
import { Guests } from '../src/audio/guests';
import { MANIFEST, SOUNDS } from '../src/audio/manifest';
import { UI_SOUND } from '../src/audio/worldCues';

const desk = () => { const heard: Cue[] = []; return { heard, names: () => heard.map((c) => c.name), desk: { play: (c: Cue) => { heard.push(c); return true; }, loop() {}, stop() {} } as any }; };

describe('Zusammenspiel', () => {
  it('Einladung, Nachricht, Gruß, Freundschaft und Ziele haben eigene Klänge', () => { const l = (['ui_invite', 'ui_message', 'ui_quick', 'ui_friend', 'ui_goal', 'ui_chapter', 'ui_join', 'ui_ready'] as const).map((n) => UI_SOUND[n][0]); expect(new Set(l).size).toBe(l.length); for (const n of l) expect(MANIFEST.sfx[n]?.length, n).toBeGreaterThan(0); });
  it('was oft kommt, ist leiser als was selten kommt', () => { const at = (n: string) => SOUNDS[n]!.level; expect(at('soc_quick')).toBeLessThanOrEqual(at('soc_message')); expect(at('soc_message')).toBeLessThan(at('soc_invite')); expect(at('vi_leave')).toBeLessThan(at('vi_arrive')); });
  const world = (visitors: { id: number; x: number; z: number }[], now: number, phase = 'hub') => ({ now, dt: 0.1, me: { id: 1, x: 0, z: 0 }, g: { visitors, localId: 1, state: { run: { phase }, actors: [] }, map: undefined } }) as any;
  it('wer kommt und geht, klingt an seinem Ort; wer schon da ist, nicht', () => {
    const { heard, desk: d } = desk(), g = new Guests(); g.update(world([], 0), d); g.update(world([{ id: -1, x: 3, z: 0 }], 1), d); expect(heard).toEqual([]);
    g.update(world([{ id: -1, x: 3, z: 0 }], 4), d); g.update(world([{ id: -1, x: 3, z: 0 }, { id: -2, x: 0, z: 7 }], 5), d); expect(heard.map((c) => [c.name, c.at])).toEqual([['vi_arrive', { x: 0, z: 7 }]]);
    g.update(world([{ id: -1, x: 3, z: 0 }], 6), d); expect(heard.at(-1)).toMatchObject({ name: 'vi_leave', at: { x: 0, z: 7 }, prio: PRIO.back });
  });
  it('nahe Schritte hört man, ferne und Sprünge nicht', () => {
    const { names, desk: d } = desk(), g = new Guests(); for (let i = 0; i < 40; i++) g.update(world([{ id: -1, x: 2 + i * 0.3, z: 0 }, { id: -2, x: 40 + i * 0.3, z: 0 }], i * 0.1), d);
    const n = names().filter((x) => x.startsWith('foot_')).length; expect(n).toBeGreaterThan(4); expect(n).toBeLessThan(9); g.update(world([{ id: -1, x: 5, z: 0 }], 4.1), d); expect(names().filter((x) => x.startsWith('foot_')).length).toBe(n);
  });
});
