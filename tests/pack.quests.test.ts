import { afterEach, describe, expect, it } from 'vitest';
import type { DialogSpec, QuestSpec } from '../src/contracts/sim';
import { CHAPTERS, questText } from '../src/data/chapters';
import { newCharacter, newProfile } from '../src/meta/profile';
import { chapterView, questAt, questFor } from '../src/meta/chapters';
import '../src/pack/scripting/nodes';
import { runScripts, stateOf } from '../src/pack/scripting/run';
import { checkScript } from '../src/pack/shape/scripts';
import { live as scripts } from '../src/pack/scripting/state';
import { questFaults } from '../src/pack/shape/quests';
import { checkStory } from '../src/pack/sim/story/faults';
import { jumpTo, questNow } from '../src/pack/sim/story/quest';
import { questOf } from '../src/sim/world/quests';
import * as registry from '../src/sim/registry';
import { use } from '../src/sim/world/interactables';
import { giveHandover, readHandover, takeHandover } from '../src/sim/world/handover';
import type { World } from '../src/sim/World';
import { payOf } from '../src/pack/sim/story/book';
import { SHAPES, clear, enter, pack, put, quest, run, spec, step, strip, to } from './pack.story.kit';

const p = pack(); afterEach(() => { clear(p); scripts.scripts = []; });
const qs = (id: string): QuestSpec => questAt(id)!.spec;
/** Startet einen eigenen Auftrag; der Held stirbt nicht, was er sieht und bekommt, wird mitgeschrieben */
function begin(steps: object[], o: object = {}, players = 1) {
  put(p, 'quests', { own: { x_bote: quest(steps, o) } }); const w = enter(p, spec('woods', 7, qs('x_bote')), players), log = { toasts: [] as string[], flags: [] as string[], dialogs: [] as { playerId: number; dialog: DialogSpec }[] };
  const go = (s: number) => run(w, s, () => { for (const h of w.players) { h.hp = h.stats.maxHp; h.downed = false; } for (const e of w.drain()) { if (e.type === 'toast') log.toasts.push(e.text); if (e.type === 'story') log.flags.push(e.flag); if (e.type === 'dialog') log.dialogs.push(e as never); } }); go(0.3); return { w, log, go };
}
const mark = (w: World) => questOf(w).marks[0]!, at = (w: World) => questNow(w)?.step ?? '';
const answer = (w: World, d: { playerId: number; dialog: DialogSpec }, n: number) => w.command(d.playerId, { cmd: 'dialog', dialogId: d.dialog.id, option: d.dialog.options[n]!.id } as never);

describe('Eigene Aufträge', () => {
  it('Kette aus Hingehen, Sammeln, Benutzen und Besiegen bis zum Lohn', () => {
    const { w, log, go } = begin([step('hin', 'goto', { place: 'near' }), step('pilze', 'collect', { place: 'mid', n: 2, done: 'Alle Pilze!' }), step('altar', 'use', { place: 'mid' }), step('kampf', 'defeat', { place: 'far', foe: 'lost', n: 2, name: 'Der Müller' })], { reward: [{ k: 'give', what: 'gold', n: 50 }] });
    expect(at(w)).toBe('hin'); to(w, mark(w).x, mark(w).z); go(0.2); expect(at(w)).toBe('pilze'); const hero = w.players[0]!; let things = w.state.interactables.filter((i) => i.data.step === 'pilze'); expect(things).toHaveLength(2); for (const t of things) use(w, t, hero); expect(at(w)).toBe('altar'); expect(w.state.interactables.some((i) => i.data.step === 'pilze')).toBe(false);
    go(0.1); things = w.state.interactables.filter((i) => i.data.step === 'altar'); use(w, things[0]!, hero); go(0.1); expect(at(w)).toBe('kampf'); to(w, mark(w).x, mark(w).z); go(0.5); const foes = w.state.actors.filter((a) => a.mem.visitor); expect(foes.map((a) => a.defId)).toEqual(['lost', 'lost']); expect(foes[0]!.name).toBe('Der Müller'); strip(w); go(0.5);
    expect(questOf(w).complete).toBe(true); expect(log.toasts).toContain('Alle Pilze!'); expect(log.flags).toContain('won_x_bote'); expect(w.lootOf(hero.id).resources.gold).toBeGreaterThanOrEqual(50);
  });
  it('Entscheidung verzweigt, zu zweit gilt die erste Antwort für alle', () => {
    const { w, log, go } = begin([step('wahl', 'decide', { place: 'hero', options: [{ label: 'Links', next: 'links' }, { label: 'Rechts', next: 'rechts', do: [{ k: 'flag', flag: 'x_rechts' }] }] }), step('links', 'goto', { place: 'far', next: 'end' }), step('rechts', 'wait', { place: 'hero', seconds: 1 })], {}, 2);
    expect(log.dialogs.filter((d) => d.dialog.kind === 'choice').map((d) => d.playerId)).toEqual(w.players.map((h) => h.id)); answer(w, log.dialogs[1]!, 1); go(0.2); expect(at(w)).toBe('rechts'); expect(log.flags.filter((f) => f === 'x_rechts')).toHaveLength(2); answer(w, log.dialogs[0]!, 0); go(1.5); expect(questOf(w).complete).toBe(true);
  });
  it('Gespräch als Schritt, Bedingung überspringt, Zeitlimit führt weiter', () => {
    put(p, 'dialogue', { talks: { x_t: { start: 'a', steps: { a: { text: 'Hallo', options: [{ label: 'Gut', to: '' }] } } } }, people: { x_uli: { name: 'Uli', figure: 'woodcutter', talks: ['x_t'], spots: [] } } });
    const { w, log, go } = begin([step('nie', 'goto', { if: [{ k: 'party', min: 3 }] }), step('rede', 'talk', { npc: 'x_uli', talk: 'x_t', place: 'near' }), step('eile', 'goto', { place: 'end', limit: 1, fail: 'ruhe' }), step('ruhe', 'wait', { place: 'hero', seconds: 0.5 + 0.5 })]);
    expect(at(w)).toBe('rede'); const uli = w.state.interactables.find((i) => i.data.npc === 'x_uli')!; expect(uli).toBeTruthy(); to(w, uli.x, uli.z + 1); use(w, uli, w.players[0]!); go(0.1); const d = log.dialogs.at(-1)!; expect(d.dialog).toMatchObject({ speaker: 'Uli', text: 'Hallo' }); answer(w, d, 0); go(0.1); expect(at(w)).toBe('eile'); go(1.2); expect(at(w)).toBe('ruhe'); go(1.3); expect(questOf(w).complete).toBe(true);
  });
  it('Beschützen: Gegner kommen, nach der Zeit ist es geschafft', () => { const { w, go } = begin([step('hut', 'protect', { place: 'near', foe: 'lost', n: 1, seconds: 14, name: 'Mia' })]); to(w, mark(w).x, mark(w).z); go(0.3); expect(w.state.actors.some((a) => a.name === 'Mia')).toBe(true); let foes = 0; for (let i = 0; i < 40 && !questOf(w).complete; i++) { go(0.5); foes = Math.max(foes, w.state.actors.filter((a) => a.mem.visitor).length); for (const a of w.state.actors) if (a.team === 'foes') a.dead = true; const m = w.state.actors.find((a) => a.name === 'Mia'); if (m) { m.hp = m.stats.maxHp; to(w, m.x, m.z); } } expect(foes).toBeGreaterThan(0); expect(questOf(w).complete).toBe(true); });
  it('Umzug auf den Spielserver: Der laufende Schritt geht weiter, statt von vorn zu beginnen', () => {
    const over = (w: World) => { const raw = JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 0, openRun: 'r', ...giveHandover(w, w.players[0]!.id) })), n = enter(p, w.state.spec as never); takeHandover(n, n.players[0]!, readHandover(raw)!, { repair: () => null, known: new Set() }); run(n, 0.2); return n; };
    const one = begin([step('pilze', 'collect', { place: 'near', n: 3, say: 'Such!', signal: 'los' }), step('jagd', 'defeat', { foe: 'lost', n: 4, bring: false })]), things = one.w.state.interactables.filter((i) => i.data.step === 'pilze'); use(one.w, things[1]!, one.w.players[0]!); one.go(0.1);
    const n = over(one.w), left = n.state.interactables.filter((i) => i.data.step === 'pilze'); expect(at(n)).toBe('pilze'); expect(left.map((i) => i.data.n)).toEqual([0, 2]); expect(n.drain().some((e) => e.type === 'toast' && e.text === 'Such!')).toBe(false); expect(stateOf(n).raised).toEqual([]); for (const t of left) use(n, t, n.players[0]!); expect(at(n)).toBe('jagd');
    for (let i = 0; i < 3; i++) n.emit({ type: 'death', actorId: 900 + i, killerId: 0, kind: 'enemy', defId: 'lost', x: 0, z: 0 } as never); run(n, 0.05); expect(at(n)).toBe('jagd'); const m = over(n); expect(at(m)).toBe('jagd'); m.emit({ type: 'death', actorId: 999, killerId: 0, kind: 'enemy', defId: 'lost', x: 0, z: 0 } as never); run(m, 0.05); expect(questOf(m).complete).toBe(true);
  });
  it('Blaupause übernimmt einen Schritt', () => {
    scripts.scripts = [checkScript({ id: 's1', name: 'Helfer', on: true, scope: {}, nodes: [{ id: 'a', type: 'story_step', x: 0, y: 0, values: { step: 'frei' } }, { id: 'b', type: 'story_mark', x: 0, y: 0, values: { flag: 'x_frei', who: 'players' } }, { id: 'c', type: 'story_done', x: 0, y: 0 }], wires: [{ a: 'a', ap: 'out', b: 'b', bp: 'in' }, { a: 'b', ap: 'out', b: 'c', bp: 'in' }], frames: [], vars: [], places: [] } as never)];
    put(p, 'quests', { own: { x_bote: quest([step('frei', 'script', { signal: 'los' })]) } }); const w = enter(p, spec('woods', 7, qs('x_bote'))), flags: string[] = []; for (let i = 0; i < 60; i++) { w.step(1 / 60); runScripts(w, scripts.scripts, 1 / 60); for (const e of w.drain()) if (e.type === 'story') flags.push(e.flag); } expect(flags).toEqual(expect.arrayContaining(['x_frei', 'won_x_bote'])); expect(Object.keys(stateOf(w).faults ?? {})).toEqual([]);
  });
  it('Editor springt zu einem Schritt', () => { const { w, go } = begin([step('a', 'goto', { place: 'end' }), step('b', 'collect', { place: 'mid', n: 3 }), step('c', 'goto')]); go(0.2); jumpTo(w, 'b'); go(0.2); expect(at(w)).toBe('b'); expect(w.state.interactables.filter((i) => i.data.step === 'b')).toHaveLength(3); jumpTo(w, 'a'); go(0.1); expect(w.state.interactables.some((i) => i.data.step === 'b')).toBe(false); });
  it('Kopie eines Auftrags des Spiels läuft mit dessen Ablauf', () => { const id = CHAPTERS.woods!.pool[0]!.id; put(p, 'quests', { own: { x_neu: { ...quest([]), name: 'Zweiter Nebel', copy: { from: id, patch: { goal: 'Seht euch um' } } } } }); const q = qs('x_neu'); expect(q.kind).toBe(questAt(id)!.spec.kind); const w = enter(p, spec('woods', 3, q)); run(w, 1); expect(questOf(w).kind).toBe(q.kind); expect(questText('x_neu')).toMatchObject({ name: 'Zweiter Nebel', goal: 'Seht euch um' }); });
});

describe('Am Portal und in den Daten', () => {
  it('nennt auf der Karte den Lohn, den es wirklich gibt', () => { expect(payOf([{ k: 'give', what: 'gold', n: 120 }, { k: 'flag', flag: 'x_a' }, { k: 'item', rarity: 'epic' }])).toMatch(/^120 \S+, ein Fundstück \(\S+\)$/); expect(payOf([{ k: 'give', what: 'potion', n: 1 }])).toBe('Ein Trank'); expect(payOf([{ k: 'flag', flag: 'x_a' }])).toBe(''); });
  it('steht zur Wahl, wenn die Bedingung gilt; einmalige nur einmal', () => { put(p, 'quests', { own: { x_a: quest([step('a', 'goto')], { needs: [{ k: 'flag', flag: 'x_ja' }] }) } }); const s = newProfile(); s.characters = [newCharacter('Test', 'guardian')]; s.story.chapters = {}; const has = () => !!chapterView(s, 'woods')?.offers.some((o) => o.spec.id === 'x_a'); expect(has()).toBe(false); s.story.flags.x_ja = 1 as never; expect(has()).toBe(true); expect(questFor(s, 'woods', 'wanderer', 'x_a')?.id).toBe('x_a'); s.story.flags.won_x_a = 1 as never; expect(has()).toBe(false); });
  it('geänderte Aufträge kommen beim Entfernen zurück', () => { const t = CHAPTERS.woods!.pool.find((q) => q.acts) ?? CHAPTERS.woods!.pool[0]!, was = JSON.stringify(t); put(p, 'quests', { changed: { [t.id]: { name: 'Anders', acts: [{ count: 9 }] } } }); expect(questText(t.id)!.name).toBe('Anders'); clear(p); expect(JSON.stringify(questText(t.id))).toBe(was); expect(questText('x_a')).toBeUndefined(); });
  it('findet Sackgassen, Kreise und fehlende Angaben', () => { const f = (steps: object[]) => questFaults(SHAPES.quests.check({ own: { x_a: quest(steps) } }).own.x_a!).map((x) => x.text).join('\n'); expect(f([])).toMatch(/keinen Schritt/); expect(f([step('a', 'goto', { next: 'a' })])).toMatch(/im Kreis/); expect(f([step('a', 'goto', { next: 'zzz' })])).toMatch(/nicht gibt/); expect(f([step('a', 'goto', { next: 'end' }), step('b', 'goto')])).toMatch(/nie erreicht/); expect(f([step('a', 'decide')])).toMatch(/zwei Antworten/); expect(f([step('a', 'talk')])).toMatch(/mit wem/); expect(f([step('a', 'goto'), step('b', 'goto')])).toBe(''); });
  it('weist fremde Daten zurück', () => { const bad = (s: object, why: RegExp, o = {}) => expect(() => SHAPES.quests.check({ own: { x_a: quest([s], o) } })).toThrow(why); bad(step('a', 'bombe'), /Schrittart/); bad(step('a', 'goto', { place: '../etc' }), /Ort/); bad(step('a', 'goto', { do: [{ k: 'eval' }] }), /Wirkung/); bad(step('a', 'goto', { do: [{ k: 'flag', flag: 'boss_eclipse_heart' }] }), /gehört dem Spiel/); bad(step('a', 'goto', { text: 'x'.repeat(500) }), /länger/); bad(step('__proto__', 'goto'), /Kennung/); expect(() => SHAPES.quests.check({ own: { bote: quest([]) } })).toThrow(/Kennung/); const ok = SHAPES.quests.check({ own: { x_a: quest([step('a', 'defeat', { foe: 'lost' })]) } }); expect(SHAPES.quests.check(structuredClone(ok))).toEqual(ok); });
  it('nennt Verweise, die ins Leere gehen', () => { const text = checkStory({ quests: SHAPES.quests.check({ own: { x_a: quest([step('a', 'defeat', { foe: 'niemand' })], { region: 'x_weg', by: 'x_wer', reward: [{ k: 'shop', shop: 'x_zu' }] }) } }) }, registry).map((f) => f.text).join('\n'); for (const t of ['niemand', 'x_weg', 'x_wer', 'x_zu']) expect(text).toContain(t); });
});
