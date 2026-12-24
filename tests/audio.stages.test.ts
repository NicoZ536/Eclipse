import { describe, expect, it } from 'vitest';
import { PRIO, type Cue } from '../src/audio/desk';
import { Guests } from '../src/audio/guests';
import { MANIFEST, SOUNDS } from '../src/audio/manifest';
import { Quests } from '../src/audio/quests';
import { KETTLE, OAR, STAGE_AIR, STAGE_FX, STAGE_HIT, STAGE_LAID, STAGE_NEEDED, STAGE_ZONE, ownFx, ownHits, ownSteps, ownZones } from '../src/audio/stages';
import { UI_SOUND } from '../src/audio/worldCues';

const desk = () => { const heard: Cue[] = []; return { heard, names: () => heard.map((c) => c.name), desk: { play: (c: Cue) => { heard.push(c); return true; }, loop() {}, stop() {} } as any }; };

describe('Eigene Klänge der Etappen', () => {
  const own = [...Object.values(STAGE_FX), ...Object.values(STAGE_ZONE), ...Object.values(STAGE_LAID)].map((o) => o[0]).concat(Object.values(STAGE_HIT), KETTLE, OAR);
  it('jeder hat eine Datei und wird mit jemandem geladen', () => { for (const n of [...own, ...STAGE_NEEDED]) expect(MANIFEST.sfx[n]?.length, n).toBeGreaterThan(0); for (const n of own) expect(STAGE_NEEDED.has(n), n).toBe(true); });
  it('keiner ist lauter als die lautesten Schläge der Bosse, Beiwerk der Umgebung bleibt leise', () => {
    for (const [k, [n, db = 0]] of [...Object.entries(STAGE_FX), ...Object.entries(STAGE_ZONE), ...Object.entries(STAGE_LAID)]) expect(SOUNDS[n]!.level + db, k).toBeLessThanOrEqual(8);
    for (const [r, air] of Object.entries(STAGE_AIR)) { expect(MANIFEST.ambience[r], r).toBeTruthy(); for (const n of air) expect(SOUNDS[n]!.level, n).toBeLessThanOrEqual(-10); }
  });
  it('ersetzt nur, was eine Etappe mitbringt', () => {
    const fx: Record<string, [string, number, number, number?]> = { ebb_horn: ['sig_ravens', 4, 4, 0.55], slam: ['slam', -3, 0.1] }; ownFx(fx); expect(fx).toEqual({ ebb_horn: ['sea_horn_ebb', 0, 4, 1], slam: ['slam', -3, 0.1] });
    const zones = { crowd_run: { name: 'ab_hs_charge', every: 0.4, rate: 1.1 }, web: { name: 'x', every: 1 } }; ownZones(zones, STAGE_ZONE); expect(zones.crowd_run).toEqual({ name: 'un_crowd', every: 0.4, db: 0, rate: 1 }); expect(zones.web.name).toBe('x'); expect(Object.keys(zones)).toHaveLength(2);
    const hits: Record<string, [string, string]> = { os_gavel: ['fg_draw', 'slam'] }; ownHits(hits); expect(hits).toEqual({ os_gavel: ['fg_draw', 'un_gavel'] }); const steps = { 1: 'foot_dirt' }; ownSteps(steps); expect(steps).toEqual({ 1: 'foot_dirt' });
  });
});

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
