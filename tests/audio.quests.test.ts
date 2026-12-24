import { describe, expect, it } from 'vitest';
import type { Cue } from '../src/audio/desk';
import { Quests } from '../src/audio/quests';

const desk = () => { const heard: Cue[] = []; return { heard, names: () => heard.map((c) => c.name), desk: { play: (c: Cue) => { heard.push(c); return true; }, loop() {}, stop() {} } as any }; };

describe('Fortschritt der Aufträge', () => {
  const at = (kind: string, done: number, need = 3, complete = false) => ({ now: 1, dt: 0.1, me: { id: 1, x: 0, z: 0 }, g: { localId: 1, state: { actors: [], interactables: [], run: { quest: { id: `woods.${kind}`, kind, done, need, complete, marks: [] } } } } }) as any;
  it('jede Art meldet den Teilerfolg, mit jedem Teil höher; das Ende überlässt sie der Musik', () => {
    for (const kind of ['traces', 'free', 'seals', 'hunt', 'escort', 'hold', 'salvage', 'dark']) {
      const { heard, desk: d } = desk(), q = new Quests(); q.update(at(kind, 0), d); q.update(at(kind, 1), d); q.update(at(kind, 2), d); q.update(at(kind, 3, 3, true), d);
      const l = heard.filter((c) => c.name === 'qu_step'); expect(l.length, kind).toBe(2); expect(l[1]!.rate!, kind).toBeGreaterThan(l[0]!.rate!);
    }
  });
  it('wer dazukommt, hört Vergangenes nicht; Bossaufträge haben keine Teile', () => { const a = desk(), q = new Quests(); q.update(at('seals', 2), a.desk); expect(a.names()).not.toContain('qu_step'); const b = desk(), r = new Quests(); r.update(at('boss', 0), b.desk); r.update(at('boss', 1), b.desk); expect(b.names()).not.toContain('qu_step'); });
});
