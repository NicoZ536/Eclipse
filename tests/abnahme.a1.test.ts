/** Abnahme A1: Stellen, an denen ein Laie beim Bauen hängen blieb. */
import { afterEach, describe, expect, it } from 'vitest';
import '../src/sim/content';
import type { SimHost } from '../src/pack/section';
import * as registry from '../src/sim/registry';
import creatures from '../src/pack/sim/forge/creatures';
import objects from '../src/pack/sim/objects';
import { checkFlowLinks } from '../src/pack/sim/forge/links';
import { checkProject } from '../src/pack/scripting/links';
import { checkStory } from '../src/pack/sim/story/faults';
import { type CreatureCard, shape as creatureShape } from '../src/pack/shape/creatures';
import { costumeOf, isOwnFigure } from '../src/pack/motion/costume';
import { beforeArrival } from '../src/pack/motion/cues';
import { figureOf, setOver } from '../src/data/npcs/book';
import { withoutSpares } from '../src/editor/core/search';
import { Graph, type Thing, joinProject } from '../src/editor/modules/dependencies/graph';
import { Docs, memoryShelf } from '../src/editor/core/docs';
import { History } from '../src/editor/core/history';
import type { Ctx } from '../src/editor/core/module';
import { Project } from '../src/editor/core/project';
import { Desk, nameOfCard } from '../src/editor/modules/forge/model';
import { TEMPLATES } from '../src/editor/modules/forge/templates';
import { entryChanges } from '../src/editor/modules/release/collect';
import { mount } from './forge.kit';

const foe: CreatureCard = { name: 'Regenfürst', desc: '', family: 'boss', role: 'boss', figure: 'cursed_knight', coat: ['#4a7ab8', 0.5], hp: 100, power: 10, armor: 0, speed: 4, radius: 0.5, scale: 1.3, poise: 50, xp: 10, cost: 1, sense: 20, keep: 2, abilities: ['lost_claw'], mind: { k: 'first', kids: [] } } as unknown as CreatureCard;
const on = mount(creatures), put = (made: Record<string, CreatureCard>) => on.set(creatureShape.check({ made: structuredClone(made), changed: {} }), null);
afterEach(() => { put({}); setOver([]); });

describe('Eigene Figuren in Film und Animation', () => {
  it('ein eigener Boss trägt Modell, Farbe und Größe seiner Karte', () => { put({ x_ulmar: foe }); expect(costumeOf('x_ulmar')).toEqual({ model: 'cursed_knight', kind: 'x_ulmar', scale: 1.3 }); expect(isOwnFigure('x_ulmar')).toBe(true); });
  it('ein eigener Bewohner trägt die gewählte Gestalt', () => { setOver([{ id: 'x_ida', name: 'Ida', figure: 'swantje' } as never]); expect(costumeOf('npc_x_ida').model).toBe(`npc_${figureOf('x_ida')}`); expect(costumeOf('npc_x_ida').model).toBe('npc_swantje'); });
  it('Figuren des Spiels bleiben, wie sie sind', () => { for (const id of ['cursed_knight', 'npc_maera', 'guardian']) expect(costumeOf(id)).toEqual({ model: id, scale: 1 }); });
});
describe('Eigener Film vor der Ankunft einer Gruppe', () => {
  const l = [['x_a', { use: { on: 'win', region: 'x_moor', once: true } }], ['x_b', { use: { on: 'enter', region: 'x_moor', once: true } }], ['x_c', { use: { on: 'enter', region: 'woods', once: false } }]] as never;
  it('läuft beim Betreten seines Gebiets, einmalige nur ein Mal', () => { expect(beforeArrival(l, 'x_moor', () => false)).toBe('x_b'); expect(beforeArrival(l, 'x_moor', (id) => id === 'x_b')).toBeNull(); expect(beforeArrival(l, 'woods', () => true)).toBe('x_c'); expect(beforeArrival(l, 'valtheris', () => false)).toBeNull(); });
});
describe('Prüfung meldet nur, was wirklich fehlt', () => {
  const flow = { nodes: [{ id: 'a', type: 'k_act', x: 0, y: 0 }, { id: 'b', type: 'k_strike', x: 200, y: 0 }], wires: [{ a: 'a', ap: 'out', b: 'b', bp: 'in' }], vars: [] } as never;
  it('Kampfereignisse in einer Fähigkeit sind dort richtig', () => { expect(checkFlowLinks(flow, 'Fähigkeit „Hieb“', registry).filter((f) => /andere Art von Blaupause/.test(f.text))).toEqual([]); });
  it('ein geformtes eigenes Fundstück ersetzt nichts aus dem Spiel', () => {
    const doc = (of: string) => ({ objects: { s: { name: 'Sturmsense', of, region: 'woods', order: [], parts: {} } } }) as never, say = (of: string) => (objects.verify as (d: never, h: SimHost) => { text: string }[])(doc(of), { registry } as unknown as SimHost); expect(say('item:x_sense')).toEqual([]); expect(say('item:gibt_es_nicht')).toHaveLength(1);
    const gear = { gear: { items: { x_sense: { name: 'Sturmsense' } } } }, lost = (s: object) => checkProject(s as never).filter((f) => /Werkstatt/.test(f.text)); expect(lost({ ...gear, objects: doc('item:x_sense') as object })).toEqual([]); expect(lost({ objects: doc('item:x_sense') as object })).toHaveLength(1);
  });
  it('ein Auftrag mit eigener Belohnung ist in Ordnung, solange es sie gibt', () => {
    const quests = { own: { x_q: { name: 'Q', why: '', by: '', region: 'woods', level: 0, free: true, hunt: false, repeat: 'once', needs: [], won: '', reward: [{ k: 'item', rarity: 'rare', base: 'x_sense' }], steps: [] } }, changed: {} }, faults = (s: object) => checkStory({ quests, ...s }, registry).filter((f) => /Gegenstand/.test(f.text)); expect(faults({ gear: { items: { x_sense: {} } } })).toEqual([]); expect(faults({})).toHaveLength(1);
  });
});
describe('Suche und Abhängigkeiten im Projekt', () => {
  it('eine Übersicht weicht dem Eintrag, der sich bearbeiten lässt', () => { const l = [{ label: 'Moor', spare: true }, { label: 'Moor' }, { label: 'Wald', spare: true }]; expect(withoutSpares(l)).toEqual([{ label: 'Moor' }, { label: 'Wald', spare: true }]); });
  it('Verweise auf Eigenes sind heil, auch wenn das Ziel selbst nichts benutzt; Fehlendes bleibt kaputt', () => {
    const thing = (key: string): Thing => ({ key, kind: 'project', id: key, name: key }), things = [thing('project/quests/x_q'), thing('project/regions/x_moor')], edges = ['regions/x_moor', 'dialogue/x_ida', 'dialogue/x_weg'].map((to) => ({ from: 'project/quests/x_q', to, what: '' }));
    joinProject(things, edges, new Map([['project/dialogue/x_ida', thing('project/dialogue/x_ida')], ['project/dialogue/x_still', thing('project/dialogue/x_still')]])); const g = new Graph(things, edges);
    expect(g.broken.map((b) => b.to)).toEqual(['dialogue/x_weg']); expect(g.users('project/dialogue/x_ida')).toHaveLength(1); expect(g.things.has('project/dialogue/x_still')).toBe(false);
  });
});

describe('Umbenennen in der Werkbank', () => {
  const desk = () => { const history = new History(); return new Desk({ project: new Project(new Docs(memoryShelf(), null), history), history } as unknown as Ctx); };
  const make = (d: Desk, id: string) => TEMPLATES.find((t) => t.id === id)!.make({ card: () => null, put: (k, c, had) => { if (!had) return d.create(k, structuredClone(c) as never); d.put(k, had, structuredClone(c) as never, ''); return had; } });
  const names = (d: Desk) => [...d.own('ability'), ...d.own('item')].map(([, c]) => nameOfCard(c)), rename = (d: Desk, kind: 'weapon' | 'boss', id: string, now: string) => { const was = nameOfCard(d.get(kind, id)!); d.edit(kind, id, 'Name', (c) => { c.name = now; }); d.renamed(id, was, now); };
  it('Schläge und Fundstück heißen mit, auch bei der zweiten Waffe aus derselben Vorlage, und nur bei ihr', () => {
    const d = desk(), first = make(d, 'weapon.axe'), second = make(d, 'weapon.axe'), all = names(d).length; rename(d, 'weapon', second, 'Nebelaxt');
    expect(names(d).filter((n) => n.startsWith('Nebelaxt'))).toHaveLength(all / 2); expect(names(d).filter((n) => n.startsWith('Glutaxt'))).toHaveLength(all / 2); rename(d, 'weapon', first, 'Sturmsense'); expect(names(d).some((n) => n.startsWith('Glutaxt'))).toBe(false);
  });
  it('eine neue Bewegung bekommt das Skelett dessen, der die Fähigkeit benutzt', () => { const d = desk(), id = make(d, 'weapon.fast'), chain = d.get('weapon', id)!.chain as string[]; expect(d.figureFor(chain[0]!)).toBe('shade'); const foe = d.create('creature', { name: 'Knecht', abilities: ['x_hieb'] }); expect(d.figureFor('x_hieb')).toBe(foe); expect(d.figureFor('x_frei')).toBe('guardian'); });
  it('was ein anderer Eintrag mitbenutzt, behält seinen Namen', () => {
    const d = desk(), id = make(d, 'weapon.axe'), copy = d.create('weapon', structuredClone(d.get('weapon', id)!)); rename(d, 'weapon', copy, 'Nebelaxt'); expect(names(d).some((n) => n.startsWith('Nebelaxt'))).toBe(false);
  });
  it('Löschen nimmt Fundstück und Schläge mit, lässt Mitbenutztes stehen und ist ein einziger Schritt', () => {
    const d = desk(), id = make(d, 'weapon.axe'), shared = d.belongings(id).find((e) => e.kind === 'ability')!, all = names(d).length; expect(d.belongings(id)).toHaveLength(all); const copy = d.create('weapon', { ...structuredClone(d.get('weapon', id)!), chain: [shared.id], heavy: shared.id });
    const steps = d.ctx.history.entries.length; d.remove('weapon', id, 'weg'); expect(d.own('ability').map(([x]) => x)).toEqual([shared.id]); expect(d.own('item')).toEqual([]); expect(d.get('weapon', copy)).not.toBeNull(); expect(d.ctx.history.entries.length).toBe(steps + 1);
  });
});

describe('Vergleichen vor dem Veröffentlichen', () => {
  const nameOf = (id: string) => ({ x_hieb: 'Gewitterhieb' })[id];
  it('nennt jeden Eintrag ein Mal beim Namen statt jedes Feld mit Kennung', () => {
    const card = { name: 'Gewitterhieb', windup: 0.2, nodes: [{ id: 'a' }] }, l = entryChanges({ made: {}, changed: {} }, { made: { x_hieb: card }, changed: {} }, nameOf); expect(l).toEqual([{ way: ['made', 'x_hieb'], what: 'neu', label: 'Gewitterhieb', text: 'kommt dazu' }]);
    expect(entryChanges({}, { abilities: { x_hieb: { hit: 'x_e' } } }, nameOf)[0]!.label).toBe('Gewitterhieb'); expect(entryChanges({ made: { x_hieb: card } }, { made: {} }, nameOf)[0]).toMatchObject({ what: 'fehlt', label: 'Gewitterhieb' });
  });
  it('sagt bei Geändertem in Worten, was anders ist', () => {
    const at = (o: object) => ({ made: { x_hieb: { name: 'Hieb', windup: 0.2, nodes: [], ...o } } }); expect(entryChanges(at({}), at({ windup: 0.5 }), nameOf)[0]!.text).toBe('Ausholen 0,2 → 0,5'); expect(entryChanges(at({}), at({ nodes: [1], name: 'Neu' }), nameOf)[0]).toMatchObject({ label: 'Neu', text: 'Name, Ablauf' }); expect(entryChanges(at({}), at({}), nameOf)).toEqual([]);
  });
  it('einzelne Angaben und Listen bleiben lesbar', () => { expect(entryChanges({ players: 1, menus: [] }, { players: 2, menus: [{ id: 'm', name: 'Wetterbericht' }] }, nameOf).map((i) => [i.what, i.label])).toEqual([['geändert', 'players'], ['neu', 'Wetterbericht']]); });
});
