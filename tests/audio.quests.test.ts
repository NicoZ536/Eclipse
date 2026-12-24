import { describe, expect, it } from 'vitest';
import type { Cue } from '../src/audio/desk';
import { REFERENCE, infoOf } from '../src/audio/mix';
import { LOUDNESS } from '../src/audio/music';
import { CHAPTERS } from '../src/data/chapters';
import { movesOn } from '../src/ui/panels/chapters/run';
import { Foes } from '../src/audio/foes';
import { Quests, questSounds } from '../src/audio/quests';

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
describe('Jagd', () => {
  it('der Gejagte verschwindet nicht lautlos: ein weit tragender Laut an seinem Ort, vorgeladen', () => {
    const a = desk(), me: any = { id: 1, x: 0, z: 0 }; new Foes().handle({ type: 'fx', fx: 'mist_step', x: 20, z: 3, r: 2, element: 'shadow' }, me, () => undefined, a.desk);
    expect(a.heard).toMatchObject([{ name: 'foe_blink', at: { x: 20, z: 3 }, far: true }]); expect(questSounds({ id: 'woods_hunter', kind: 'hunt' })).toContain('foe_blink');
  });
});
describe('Ergebnisbild', () => {
  it('die geschaffte Etappe steht vor der Siegesmusik und über den Bestätigungen daneben', () => {
    const level = infoOf('qu_chapter').level; expect(level).toBeGreaterThanOrEqual(infoOf('ui_talent').level + 3); expect(REFERENCE + level).toBeGreaterThanOrEqual(LOUDNESS.end - 3);
  });
  it('Kapitelende: Der Sieg über den Boss klingt wie eine geschaffte Etappe, in jedem Kapitel; ein freier Auftrag und eine Niederlage nicht', () => {
    for (const c of Object.values(CHAPTERS)) { expect(movesOn({ id: c.boss.id, complete: true, next: '' }), c.boss.id).toBe(true); expect(movesOn({ id: c.boss.id, complete: false, next: '' })).toBe(false); expect(movesOn({ id: c.pool[0]!.id, complete: true, next: '' })).toBe(false); expect(movesOn({ id: c.stages[0]!.story.id, complete: true, stageUp: true, next: '' })).toBe(true); }
    expect(movesOn(undefined)).toBe(false); expect(movesOn({ id: CHAPTERS.woods!.boss.id, complete: true, next: '' }, false), 'nur mitgereist').toBe(false);
  });
});
