import { afterEach, describe, expect, it } from 'vitest';
import { world } from './helpers';
import story from '../src/pack/sim/story';
import scripts from '../src/pack/sim/scripts';
import { shape as scriptShape, checkScript } from '../src/pack/shape/scripts';
import { type Quest, type StoryData, type Talk, LIMITS, TEMPLATES, deed, gaps, shape, way } from '../src/pack/shape/story';
import { compile, flagVar, jump, questVar } from '../src/pack/scripting/story';
import { checkProject } from '../src/pack/scripting/links';
import { stateOf } from '../src/pack/scripting/run';
import { checkLinks } from '../src/pack/sim/scripts';
import * as registry from '../src/sim/registry';
import { kill as killActor } from '../src/sim/combat/damage';
import type { SimEvent } from '../src/contracts/sim';
import type { World } from '../src/sim/World';

const plain = scripts.mount({ registry }), applied = story.mount({ registry }); afterEach(() => { applied.set(shape.empty(), null); plain.set(scriptShape.empty(), null); });
const quest = (q: Partial<Quest>): Quest => ({ name: 'Probe', on: true, region: '', auto: true, steps: [], reward: [], ...q }), talk = (t: Partial<Talk>): Talk => ({ name: 'Alte', on: true, region: '', start: 'signal', at: 'reden', once: false, first: [], lines: [], ...t });
const start = (d: Partial<StoryData>) => { const data = shape.check({ ...shape.empty(), ...d }); applied.set(data, null); const { w, p } = world({ cls: 'guardian', region: 'woods', empty: true }); applied.world!(w); return { w, p, events: [] as SimEvent[] }; };
type Run = ReturnType<typeof start>;
const go = (r: Run, sec = 0.2) => { for (let i = 0; i < sec * 60; i++) { r.w.events = []; r.w.step(1 / 60); r.events.push(...r.w.events); } };
const at = (w: World, q: string) => stateOf(w).state.story_woods?.vars[questVar(q)], signal = (r: Run, name: string) => { stateOf(r.w).raised.push({ name, by: `a:${r.p.id}` }); go(r); };
const kill = (r: Run, id = 'lost') => { const f = r.w.spawnEnemy(id as never, r.p.x + 3, r.p.z + 3); go(r, 0.05); killActor(r.w, f, r.p); go(r); };
const dialogs = (r: Run) => r.events.filter((e): e is Extract<SimEvent, { type: 'dialog' }> => e.type === 'dialog').map((e) => e.dialog), last = (r: Run) => dialogs(r).at(-1)!, answer = (r: Run, option: string) => { r.w.command(r.p.id, { cmd: 'dialog', dialogId: last(r).id, option }); go(r); };

describe('Form', () => {
  it('jede Vorlage besteht Prüfung und Verweise', () => { for (const t of TEMPLATES) { const k = JSON.parse(JSON.stringify(t.make()).replaceAll('$q', 'q').replaceAll('$t', 't').replaceAll('$f0', 'f')) as ReturnType<typeof t.make>, d = shape.check({ talks: k.talk ? { t: { ...k.talk, region: '', at: 'arena' } } : {}, quests: k.quest ? { q: { ...k.quest, region: '' } } : {}, flags: k.flags ? { f: k.flags[0] } : {} }); expect(gaps(d).filter((g) => g.level === 'error'), t.id).toEqual([]); const s = compile(d, 'woods')!; expect(checkScript(JSON.parse(JSON.stringify({ ...s, vars: s.vars })))).toBeTruthy(); expect(checkLinks(s, registry).filter((f) => f.level === 'error'), t.id).toEqual([]); } });
  it.each([['fremde Folge', { quests: { q: { reward: [{ kind: 'eval' }] } } }], ['gefährliche Kennung', { talks: JSON.parse('{"__proto__":{}}') }], ['zu viele Zeilen', { talks: { t: { lines: Array.from({ length: LIMITS.lines + 1 }, (_, i) => ({ id: `z${i}`, text: '' })) } } }], ['vier Antworten', { talks: { t: { lines: [{ id: 'a', text: '', answers: [{}, {}, {}, {}].map(() => ({ text: 'x' })) }] } } }], ['Zahl als Text', { quests: { q: { steps: [{ id: 's', text: '', ways: [{ kind: 'kill', n: '5' }] }] } } }], ['doppelte Kennung', { quests: { q: { steps: [{ id: 's', text: '' }, { id: 's', text: '' }] } } }]])('weist ab: %s', (_n, raw) => { expect(() => shape.check(raw)).toThrow(); });
  it('begrenzt Mengen', () => { const d = shape.check({ quests: { q: { name: 'Q', reward: [{ kind: 'give', p: { what: 'gold', n: 1e12 } }], steps: [{ id: 's', text: '', ways: [{ kind: 'kill', n: 1e9 }] }] } } }); expect(d.quests.q!.reward[0]!.p.n).toBe(100000); expect(d.quests.q!.steps[0]!.ways[0]!.n).toBe(999); });
  it('findet tote Enden', () => { const d = shape.check({ talks: { t: talk({ at: '', start: 'use', lines: [{ id: 'a', text: 'Hallo', answers: [{ text: 'ja', to: 'weg', deeds: [], when: { of: 'flag', id: 'f', is: 'on' } }] }, { id: 'b', text: 'nie', answers: [] }] }) }, quests: { q: quest({ auto: false, steps: [{ id: 's', text: 'x', ways: [] }] }) } }), t = gaps(d).map((g) => g.text).join(' '); for (const x of ['anspricht', 'nicht mehr gibt', 'Bedingung zeigt auf nichts', 'Jede Antwort', 'führt kein Weg', 'niemand erfüllen', 'Nichts beginnt']) expect(t).toContain(x); expect(story.verify!(d, { registry }).some((f) => f.level === 'error')).toBe(true); });
  it('Prüfbericht kennt fremde Verweise und falsche Gegner', () => { const d = shape.check({ quests: { q: quest({ steps: [{ id: 's', text: 'x', ways: [way('use', 'scene:made:fort')] }], reward: [deed('film', { film: 'x_fort' })] }) } }); expect(checkProject({ story: d }).length).toBe(2); expect(story.verify!(shape.check({ quests: { q: quest({ steps: [{ id: 's', text: 'x', ways: [way('kill', 'gibtesnicht')] }] }) } }), { registry }).map((f) => f.text).join()).toContain('gibtesnicht'); });
});
describe('Aufträge', () => {
  it('zählt, zeigt den Stand, geht weiter und belohnt einmal', () => {
    const r = start({ quests: { q: quest({ steps: [{ id: 's1', text: 'Drei', ways: [way('kill', 'lost', 3, 's2')] }, { id: 's2', text: 'Noch einer', ways: [way('kill')] }], reward: [deed('give', { n: 77 })] }) } }); go(r); expect(at(r.w, 'q')).toBe('s1');
    kill(r); kill(r); expect(at(r.w, 'q')).toBe('s1'); const lines = r.events.flatMap((e) => (e.type === 'script' && e.what === 'task' ? [JSON.parse(e.name)] : [])); expect(lines.at(-1)).toMatchObject({ have: 2, need: 3, state: 'open' }); kill(r); expect(at(r.w, 'q')).toBe('s2'); kill(r); expect(at(r.w, 'q')).toBe('done'); kill(r); expect(at(r.w, 'q')).toBe('done');
    expect(r.events.filter((e) => e.type === 'toast' && e.text.includes('erfüllt')).length).toBe(1);
  });
  it('andere Gegner zählen nicht, ein zweiter Weg führt woandershin', () => { const d = { quests: { q: quest({ steps: [{ id: 's1', text: 'Wähle', ways: [way('kill', 'lost', 1, 'done'), way('signal', 'verrat', 1, 'failed')] }] }) } }; let r = start(d); go(r); kill(r, 'training_dummy'); expect(at(r.w, 'q')).toBe('s1'); signal(r, 'verrat'); expect(at(r.w, 'q')).toBe('failed'); r = start(d); go(r); kill(r); expect(at(r.w, 'q')).toBe('done'); });
  it('Ort erreichen gilt auch, wenn man schon dort steht', () => { const r = start({ quests: { q: quest({ steps: [{ id: 's1', text: 'Hin', ways: [way('reach', 'start')] }] }) } }); r.p.x = r.w.map.spawn.x; r.p.z = r.w.map.spawn.z; go(r, 0.6); expect(at(r.w, 'q')).toBe('done'); });
  it('beginnt nur durch Auslöser, springt und endet endgültig', () => { const r = start({ quests: { q: quest({ auto: false, steps: [{ id: 's1', text: 'a', ways: [way('signal', 'x')] }, { id: 's2', text: 'b', ways: [way('signal', 'x')] }] }) } }); go(r); expect(at(r.w, 'q')).toBe(''); signal(r, jump('q', 's2')); expect(at(r.w, 'q')).toBe('s2'); signal(r, jump('q', 'start')); expect(at(r.w, 'q')).toBe('s2'); signal(r, 'x'); expect(at(r.w, 'q')).toBe('done'); signal(r, jump('q', 's1')); expect(at(r.w, 'q')).toBe('done'); });
  it('gilt nur in seinem Gebiet', () => { const r = start({ quests: { q: quest({ region: 'ashlands', steps: [{ id: 's1', text: 'a', ways: [way('signal', 'x')] }] }) } }); go(r); expect(stateOf(r.w).state.story_woods).toBeUndefined(); });
});
describe('Gespräche', () => {
  const d = { flags: { f: 'Geschont' }, quests: { q: quest({ auto: false, steps: [{ id: 's1', text: 'Kämpfe', ways: [way('kill', '', 1, 's2')] }, { id: 's2', text: 'Kehre zurück', ways: [way('talk', 't')] }] }) }, talks: { t: talk({ first: [{ when: { of: 'quest', id: 'q', is: 'done' }, to: 'z3' }, { when: { of: 'quest', id: 'q', is: 'active' }, to: 'z2' }], lines: [
    { id: 'z1', text: 'Hilfst du?', answers: [{ text: 'Ja', to: 'z2', deeds: [deed('quest', { id: 'q', to: 'start' })] }, { text: 'Gnade', to: '', deeds: [deed('flag', { id: 'f' })] }, { text: 'Wie versprochen', to: '', deeds: [], when: { of: 'flag', id: 'f', is: 'on' } }] }, { id: 'z2', speaker: 'Ich', text: 'Bleib dran.', answers: [] }, { id: 'z3', text: 'Danke!', answers: [] }] }) } } satisfies Partial<StoryData>;
  it('führt durch Antworten, gibt den Auftrag und kennt danach den neuen Stand', () => {
    const r = start(d); go(r); signal(r, 'reden'); expect(last(r)).toMatchObject({ title: 'Alte', text: 'Hilfst du?' }); expect(last(r).options.map((o) => o.label)).toEqual(['Ja', 'Gnade']);
    answer(r, 'a'); expect(at(r.w, 'q')).toBe('s1'); expect(last(r)).toMatchObject({ title: 'Ich', text: 'Bleib dran.' }); expect(last(r).options.map((o) => o.label)).toEqual(['Weiter']); answer(r, 'a'); const n = dialogs(r).length; go(r); expect(dialogs(r).length).toBe(n);
    kill(r); expect(at(r.w, 'q')).toBe('s2'); go(r, 2.5); signal(r, 'reden'); expect(at(r.w, 'q')).toBe('done'); expect(last(r).text).toBe('Danke!');
  });
  it('Merker schalten Antworten frei', () => { const r = start(d); go(r); signal(r, 'reden'); answer(r, 'b'); expect(stateOf(r.w).state.story_woods!.vars[flagVar('f')]).toBe(true); signal(r, 'reden'); expect(last(r).options.map((o) => o.label)).toEqual(['Ja', 'Gnade', 'Wie versprochen']); });
  it('einmalige beginnen kein zweites Mal', () => { const r = start({ talks: { t: talk({ once: true, lines: [{ id: 'a', text: 'Hallo', answers: [] }] }) } }); go(r); signal(r, 'reden'); answer(r, 'a'); signal(r, 'reden'); expect(dialogs(r).length).toBe(1); });
  it('ein Objekt, das es hier nicht gibt, beginnt nichts', () => { const r = start({ talks: { t: talk({ start: 'use', at: 'scene:made:fort', lines: [{ id: 'a', text: 'Hallo', answers: [] }] }) } }); go(r); const step = r.w.step; r.w.emit({ type: 'interact', actorId: r.p.id, interactableId: 9999, kind: 'chest' } as never); step(1 / 60); r.events.push(...r.w.events); go(r); expect(dialogs(r).length).toBe(0); });
  it('eigene Skripte und Gespräche hören einander, zurückgenommen ist alles fort', () => { const r = start(d); go(r); expect(stateOf(r.w).state.story_woods).toBeTruthy(); applied.set(shape.empty(), r.w); expect(stateOf(r.w).state.story_woods).toBeUndefined(); signal(r, 'reden'); expect(dialogs(r).length).toBe(0); });
});
