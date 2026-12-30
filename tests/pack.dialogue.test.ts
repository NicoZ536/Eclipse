import { afterEach, describe, expect, it } from 'vitest';
import type { DialogSpec } from '../src/contracts/sim';
import { CHAPTERS } from '../src/data/chapters';
import { landFlag } from '../src/data/lands';
import { allNpcs, figureOf, npcById } from '../src/data/npcs/book';
import { LORE } from '../src/data/lore';
import { SHOPS } from '../src/data/shops';
import { chapterRuns, chapterView } from '../src/meta/chapters';
import { newCharacter, newProfile } from '../src/meta/profile';
import { buyWare, shopRows } from '../src/meta/shops';
import { talkFaults } from '../src/pack/shape/dialogue';
import { checkStory } from '../src/pack/sim/story/faults';
import { opened } from '../src/pack/sim/story/people';
import * as registry from '../src/sim/registry';
import { use } from '../src/sim/world/interactables';
import { openTalk } from '../src/sim/world/talk';
import type { World } from '../src/sim/World';
import { SHAPES, clear, enter, pack, put, quest, region, run, spec, step, to } from './pack.story.kit';

const p = pack(); afterEach(() => clear(p));
const say = (text: string, options: object[] = [], o: object = {}) => ({ text, options, ...o });
const talk = { title: 'Am Feuer', start: 'a', steps: { a: say('Wer da?', [{ label: 'Ein Freund', to: 'b', mark: 'x_freund', do: [{ k: 'give', what: 'potion', n: 2 }] }, { label: 'Niemand', to: 'close' }, { label: 'Nur für Magier', to: 'b', if: [{ k: 'class', cls: 'gibtsnicht' }] }]), b: say('Setz dich.', [{ label: 'Danke', to: '' }], { tone: 'happy' }) } };
const TALK = { ...talk, steps: { ...talk.steps, a: { ...talk.steps.a, options: talk.steps.a.options.map((o) => ('if' in o ? { ...o, if: [{ k: 'level', min: 90 }] } : o)) } } };
const person = (o: object = {}) => ({ name: 'Uli', role: 'Köhler', figure: 'woodcutter', talks: ['x_t'], idle: [{ text: 'Mach es gut.' }], spots: [{ region: 'hub', place: 'start' }], ...o });
const talks = (w: World) => { const out: { playerId: number; dialog: DialogSpec }[] = []; for (const e of w.drain()) if (e.type === 'dialog') out.push(e as never); return out; };
const answer = (w: World, d: { playerId: number; dialog: DialogSpec }, id: string) => w.command(d.playerId, { cmd: 'dialog', dialogId: d.dialog.id, option: id } as never);

describe('Gespräche', () => {
  it('verzweigt, blendet Unpassendes aus, wirkt und merkt sich', () => {
    put(p, 'dialogue', { talks: { x_t: TALK }, people: { x_uli: person() } }); const w = enter(p, spec('hub')); run(w, 1); w.drain(); const uli = w.state.interactables.find((i) => i.data.npc === 'x_uli')!, hero = w.players[0]!, had = hero.potions; to(w, uli.x, uli.z + 1); use(w, uli, hero);
    const a = talks(w)[0]!; expect(a.dialog).toMatchObject({ speaker: 'Uli', text: 'Wer da?' }); expect(a.dialog.options.map((o) => o.label)).toEqual(['Ein Freund', 'Niemand']); answer(w, a, 'o0'); expect(hero.potions).toBe(had + 2); const b = talks(w)[0]!; expect(b.dialog).toMatchObject({ text: 'Setz dich.', tone: 'happy' }); answer(w, b, 'o0'); expect(w.drain().flatMap((e) => (e.type === 'story' ? [e.flag] : []))).toEqual(expect.arrayContaining(['x_freund', 'x_t'])); use(w, uli, hero); expect(talks(w)[0]!.dialog.text).toBe('Mach es gut.');
  });
  it('jedes Gespräch des Spiels lässt sich öffnen und kommt unverändert zurück', () => { let n = 0; for (const npc of allNpcs()) for (const t of npc.talks) { const o = opened(t); expect(() => SHAPES.dialogue.check({ changed: { [t.id]: o } }), t.id).not.toThrow(); n++; } expect(n).toBeGreaterThan(50); });
  it('geändertes Gespräch des Spiels gilt sofort und lässt sich zurücknehmen', () => { const n = allNpcs().find((x) => x.talks.length)!, t = n.talks[0]!, o = opened(t); o.steps[o.start]!.text = 'Ganz anders!'; put(p, 'dialogue', { changed: { [t.id]: o } }); expect(npcById(n.id)!.talks.find((x) => x.id === t.id)!.steps[t.start]!.text).toBe('Ganz anders!'); clear(p); expect(npcById(n.id)).toBe(n); });
  it('Mängel: Kreis ohne Ausgang, nie erreicht, leer', () => { const f = (steps: object) => talkFaults(SHAPES.dialogue.check({ talks: { x_t: { start: 'a', steps } } }).talks.x_t!).map((x) => x.text).join('\n'); expect(f({ a: say('Hm', [{ label: 'Nochmal', to: 'a' }]) })).toMatch(/Kein Weg/); expect(f({ a: say(''), b: say('Allein') })).toMatch(/fehlt noch der Text[\s\S]*nie erreicht/); });
});
describe('Bewohner und Läden', () => {
  it('erscheint, geht seinen Tagesablauf und bleibt stehen, wenn man kommt', () => { put(p, 'dialogue', { people: { x_uli: person({ talks: [], spots: [{ region: 'woods', place: 'start', day: [{ place: 'near', stay: 5 }] }] }) } }); const w = enter(p, spec('woods')); run(w, 1); const uli = () => w.state.interactables.find((i) => i.data.npc === 'x_uli')!, a = { x: uli().x, z: uli().z }; for (const r of w.map.rooms) w.mem.spawned[r.id] = true; to(w, w.map.rooms.at(-1)!.x, w.map.rooms.at(-1)!.z); run(w, 20, () => { w.players[0]!.hp = 1e6; }); expect(Math.hypot(uli().x - a.x, uli().z - a.z)).toBeGreaterThan(2); expect(figureOf('x_uli')).toBe('woodcutter'); });
  it('kommt erst, wenn die Bedingung gilt', () => { put(p, 'dialogue', { people: { x_uli: person({ needs: [{ k: 'flag', flag: 'x_da' }] }) } }); const w = enter(p, spec('hub')); run(w, 1); expect(w.state.interactables.some((i) => i.data.npc === 'x_uli')).toBe(false); w.players[0]!.setup!.story = [...(w.players[0]!.setup!.story ?? []), 'x_da']; const v = enter(p, spec('hub')); v.players[0]!.setup!.story = ['x_da']; run(v, 1); });
  it('Laden unterwegs: zahlt mit dem Gefundenen, Vorrat endet', () => {
    put(p, 'dialogue', { shops: { x_kram: { name: 'Kram', hello: 'Na?', wares: [{ kind: 'potion', name: 'Trank', n: 1, price: { gold: 30 }, stock: 1 }] } }, people: { x_uli: person({ talks: [], shop: 'x_kram', spots: [{ region: 'woods', place: 'start' }] }) } }); const w = enter(p, spec('woods')); run(w, 1); w.drain(); const hero = w.players[0]!, r = w.lootOf(hero.id).resources; r.gold = 50; const had = hero.potions;
    openTalk(w, hero.id, 'x_uli'); const d = talks(w)[0]!; expect(d.dialog.title).toBe('Kram'); answer(w, d, 'w0'); expect(r.gold).toBe(20); expect(hero.potions).toBe(had + 1); const again = talks(w)[0]!; expect(again.dialog.options[0]).toMatchObject({ disabled: true }); answer(w, again, 'w0'); expect(hero.potions).toBe(had + 1);
  });
  it('Laden in der Zuflucht: eigene Vorräte, begrenzte Ware, falsche Kennung', () => {
    put(p, 'dialogue', { shops: { x_kram: { name: 'Kram', hello: '', wares: [{ kind: 'item', name: 'Klinge', n: 1, price: { gold: 100 }, stock: 1 }, { kind: 'resource', name: 'Holz', what: 'moonwood', n: 5, price: { gold: 10 }, stock: 0 }, { kind: 'heal', name: 'Heilung', n: 1, price: {}, stock: 0 }] } } }); const s = newProfile(), c = newCharacter('Test', 'guardian'); s.characters = [c]; s.activeCharacter = c.id; s.resources.gold = 150; expect(shopRows(s, SHOPS.get('x_kram')!).map((x) => x.ware.name)).toEqual(['Klinge', 'Holz']);
    const n = c.inventory.length; expect(buyWare('x_kram', 0)(s, c)).toMatchObject({ ok: true }); expect(c.inventory).toHaveLength(n + 1); expect(s.resources.gold).toBe(50); expect(buyWare('x_kram', 0)(s, c)).toMatchObject({ ok: false }); expect(buyWare('x_kram', 1)(s, c)).toMatchObject({ ok: true }); expect(s.resources.moonwood).toBeGreaterThanOrEqual(5); for (const bad of [2, 99, NaN]) expect(buyWare('x_kram', bad)(s, c)).toMatchObject({ ok: false }); expect(buyWare('weg', 0)(s, c)).toMatchObject({ ok: false });
  });
  it('Kater und Holzschild sind gesperrt, fremde Daten fallen auf', () => { for (const g of ['kuschel', 'gizmo', 'keepsake_sign']) { expect(() => SHAPES.dialogue.check({ people: { x_a: person({ figure: g }) } }), g).toThrow(/gesperrt/); expect(() => SHAPES.dialogue.check({ folk: { [g]: { name: 'X' } } }), g).toThrow(/gesperrt/); } expect(() => SHAPES.dialogue.check({ talks: { x_t: { start: 'a', steps: { a: say('x', [{ label: 'y', to: 'weg' }]) } } } })).toThrow(/nicht gibt/); expect(() => SHAPES.dialogue.check({ talks: { x_t: { start: 'a', steps: { a: say('x', [{ label: 'y', to: '', mark: 'prolog_done' }]) } } } })).toThrow(/gehört dem Spiel/); });
  it('Schriftstücke liegen im Archiv', () => { const n = LORE.length; put(p, 'dialogue', { papers: { x_brief: { title: 'Brief', text: 'Lieber …', region: 'woods' } } }); expect(LORE.find((l) => l.id === 'x_brief')?.title).toBe('Brief'); clear(p); expect(LORE).toHaveLength(n); });
});
describe('Kapitel', () => {
  const fill = () => { put(p, 'regions', { own: { x_hain: region({ boss: 'hollow_stag' }) } }); put(p, 'quests', { own: { x_a: quest([step('a', 'goto')], { region: 'x_hain', free: false }), x_b: quest([step('a', 'goto')], { region: 'x_hain', free: false, name: 'Zweiter' }) } }); put(p, 'campaign', { chapters: { x_hain: { stages: [{ name: 'Ankunft', level: 2, story: 'x_a', free: 1 }], pool: ['x_b'], boss: '', bossLevel: 4 } } }); };
  it('eigenes Kapitel führt Schritt für Schritt bis zum Boss', () => { fill(); const s = newProfile(); s.characters = [newCharacter('Test', 'guardian')]; s.story.chapters = {}; s.story.unlockedRegions.push('x_hain' as 'woods'); const v = chapterView(s, 'x_hain' as 'woods')!; expect(v.stages.map((g) => g.name)).toEqual(['Ankunft']); expect(v.need).toBe(1); expect(v.offers.map((o) => o.spec.id)).toContain('x_b'); expect(chapterRuns('x_hain' as 'woods')).toBeGreaterThanOrEqual(3); s.story.flags[landFlag('x_hain')] = 1 as never; expect(chapterView(s, 'x_hain' as 'woods')!.done).toBe(true); clear(p); expect(CHAPTERS['x_hain' as 'woods']).toBeUndefined(); });
  it('Kapitel des Spiels ändern und zurücknehmen', () => { const was = JSON.stringify(CHAPTERS.woods); put(p, 'quests', { own: { x_a: quest([step('a', 'goto')]) } }); put(p, 'campaign', { changed: { woods: { names: ['Neu'], add: ['x_a'], bossLevel: 12 } }, pace: { xp: 2 } }); expect(CHAPTERS.woods!.stages[0]!.name).toBe('Neu'); expect(CHAPTERS.woods!.pool.at(-1)!.id).toBe('x_a'); const w = enter(p, spec('woods')); expect(w.mem.xpRate).toBeGreaterThanOrEqual(2); clear(p); expect(JSON.stringify(CHAPTERS.woods)).toBe(was); });
  it('Film beim ersten Aufbruch, einmal je Spielstand', () => { put(p, 'campaign', { films: { woods: { first: 'intro' } } }); const w = enter(p, spec('woods')), seen: string[] = []; run(w, 3, () => { for (const e of w.drain()) { if (e.type === 'script' && e.what === 'film') seen.push(e.name); if (e.type === 'story') w.players[0]!.setup!.story!.push(e.flag); } }); expect(seen).toEqual(['intro']); });
  it('die Prüfung nennt Lücken', () => { const t = (c: object) => checkStory({ campaign: SHAPES.campaign.check(c) }, registry).map((f) => f.text).join('\n'); expect(t({ chapters: { x_weg: { stages: [{ name: 'A', level: 1, story: '', free: 2 }], pool: [], boss: '', bossLevel: 3 } } })).toMatch(/Gebiet dazu[\s\S]*Abschluss[\s\S]*noch keinen Auftrag/); expect(t({ films: { woods: { first: 'x_film' } } })).toMatch(/x_film/); });
});
