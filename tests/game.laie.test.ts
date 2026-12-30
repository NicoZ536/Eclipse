/** Abnahme aus Sicht eines Menschen, der nicht programmiert: jede Stelle, an der er hängen blieb, bleibt behoben. */
import { describe, expect, it, vi } from 'vitest';
import { Commands, type Command } from '../src/editor/core/commands';
import { Docs, memoryShelf } from '../src/editor/core/docs';
import { History } from '../src/editor/core/history';
import { Keys } from '../src/editor/core/keys';
import type { Ctx } from '../src/editor/core/module';
import { Project } from '../src/editor/core/project';
import { Desk, OWN_COMMANDS } from '../src/editor/modules/game/model';
import { addMotion, glbClips, putKey } from '../src/editor/modules/game/motions';
import { ownItems } from '../src/editor/modules/game/find';
import { ownLines } from '../src/editor/modules/game/texts';
import { runGame } from '../src/pack/game/blueprints';
import { OwnWorld } from '../src/pack/game/world';
import { clashes, presetActions } from '../src/pack/shape/controls';
import { shape } from '../src/pack/shape/game';
import { Builder } from '../src/pack/shape/game/build';
import { cardDef, newCard } from '../src/pack/shape/game/cards';
import { templateById } from '../src/pack/shape/game/templates';
import { blocksOf } from '../src/pack/shape/menus';
import { type Motion, checkMotion, checkMoves, poseAt } from '../src/pack/shape/motions';
import { Taps } from '../src/pack/view/game/taps';

/** Ein eigenes Spiel im Editor, ohne Fenster */
function desk(template = 'leer') {
  const history = new History(), project = new Project(new Docs(memoryShelf(), null), history), toast = vi.fn(), ctx = { project, history, commands: new Commands(), dialogs: { toast }, dock: { open: vi.fn() }, log: vi.fn() } as unknown as Ctx, d = new Desk(ctx), s = templateById(template)!.make('Probe') as unknown as Record<string, unknown>;
  project.baseline = () => ({ ...s }); project.create('Probe'); return { d, history, toast };
}

describe('Spielen', () => {
  it('ein Tastendruck, der kürzer ist als ein Bild, zählt genau einen Schritt lang', () => {
    const t = new Taps<string>(); t.press('KeyE'); t.release('KeyE'); expect(t.has('KeyE')).toBe(false); expect(t.counts('KeyE')).toBe(true); t.seen(); expect(t.counts('KeyE')).toBe(false);
    t.press('KeyE'); t.seen(); expect(t.counts('KeyE')).toBe(true); t.release('KeyE'); expect(t.counts('KeyE')).toBe(false); t.release('KeyX'); expect(t.counts('KeyX')).toBe(false); t.press('KeyA'); t.clear(); expect([...t]).toEqual([]);
  });
  it('ein Knopf im offenen Fenster wirkt sofort, obwohl die Welt steht', () => {
    const g = structuredClone(templateById('leer')!.make('Probe').game); g.values.push({ name: 'münzen', label: 'Münzen', type: 'number', value: 5, save: false }); const b = new Builder('s1', 'Kaufen', { kind: 'game' }); b.on('g_button', { name: 'laden.kauf' }).do('if', { cond: b.value('compare', { a: b.value('g_value', { name: 'münzen' }), op: 'ge', b: 5 }) }).port('yes').do('g_change', { name: 'münzen', by: -5 });
    const w = new OwnWorld(shape.check(g), 1, 7); runGame(w, w.game, { scripts: [b.script] }); for (let i = 0; i < 5; i++) w.step(); w.drain(); const { time, tick } = w.state; expect(w.react()).toBe(false);
    w.emit({ what: 'knopf', name: 'laden.kauf' }); expect(w.react()).toBe(true); expect(w.get('münzen')).toBe(0); expect([w.state.time, w.state.tick]).toEqual([time, tick]); w.drain(); /* danach nicht noch einmal */ for (let i = 0; i < 5; i++) w.step(); expect(w.get('münzen')).toBe(0);
  });
  it('allein ist K frei: Nur die Tasten möglicher Mitspieler zählen als doppelt', () => { const a = [...presetActions(['use']), { id: 'a_rauch', name: 'Rauch', keys: [['KeyK']], pad: [], touch: null }]; expect(clashes(a, 1)).toEqual([]); expect(clashes(a, 2)).toEqual([{ key: 'KeyK', names: ['Runter', 'Rauch'] }]); });
});

describe('Eigene Bewegungen', () => {
  const m = (loop: boolean): Motion => ({ id: 'm1', name: 'Probe', dur: 1, loop, keys: [{ t: 0, turn: { armR: [0, 0, 0] }, lift: 0 }, { t: 0.5, turn: { armR: [90, 0, 0] }, lift: 1 }] });
  it('gleiten zwischen den Haltungen, Schleifen zurück zum Anfang', () => {
    expect(poseAt(m(true), 0.5).turn.armR).toEqual([90, 0, 0]); expect(poseAt(m(true), 0.25).turn.armR![0]).toBeCloseTo(45); expect(poseAt(m(true), 0.75).turn.armR![0]).toBeCloseTo(45); expect(poseAt(m(true), 1.25).lift).toBeCloseTo(0.5); expect(poseAt(m(false), 0.9).turn.armR).toEqual([90, 0, 0]); expect(poseAt(m(false), 9).lift).toBe(1);
    expect(poseAt({ ...m(true), keys: [] }, 0.3)).toEqual({ turn: {}, lift: 0 });
  });
  it('ein Schlüssel zwischen zweien ändert die Haltung dort zunächst nicht', () => { const x = m(true), was = poseAt(x, 0.25); putKey(x, 0.25, () => {}); expect(x.keys.map((k) => k.t)).toEqual([0, 0.25, 0.5]); expect(poseAt(x, 0.25)).toEqual(was); putKey(x, 0.26, (k) => { k.lift = 3; }); expect(x.keys).toHaveLength(3); expect(x.keys[1]!.lift).toBe(3); });
  it('fremde Angaben werden begrenzt oder fallen weg', () => {
    const r = checkMotion({ name: 7, dur: 1e9, keys: [{ t: 99, turn: { armR: [1e9, 'x', null], rumpf: [1, 1, 1] }, lift: -99 }, null] }, 'm1'); expect(r).toMatchObject({ name: 'Bewegung', dur: 20, loop: true }); expect(r.keys[1]).toEqual({ t: 20, turn: { armR: [720, 0, 0] }, lift: -5 });
    expect(checkMoves({ walk: 'm1', idle: 'clip:Idle', strike: '<b>', tanzen: 'm1' })).toEqual({ walk: 'm1', idle: 'clip:Idle' }); expect(checkMoves({})).toBeUndefined(); /* Projekte von früher kennen sie nicht */ const { moves: _, ...old } = structuredClone(templateById('lauf')!.make('Alt').game); expect(shape.check(old).moves).toEqual([]);
  });
  it('„Bewegung abspielen“ meldet sie dem Bild', () => { const g = structuredClone(templateById('leer')!.make('Probe').game); g.moves = [m(false)]; const b = new Builder('s1', 'Jubel', { kind: 'game' }); b.on('start').do('motion', { who: 'heroes', name: 'm1', how: 'once' }); const w = new OwnWorld(shape.check(g), 1, 7); runGame(w, w.game, { scripts: [b.script] }); w.step(); expect(w.drain()).toContainEqual(expect.objectContaining({ what: 'motion', name: 'm1', actorId: w.heroes[0]!.id, v: 0 })); });
  it('liest die Namen der Animationen aus einer GLB-Datei', () => { const j = new TextEncoder().encode('{"animations":[{"name":"Walk"},{"name":"Idle"},{}]}  '.padEnd(56)), b = new Uint8Array(20 + j.length), v = new DataView(b.buffer); v.setUint32(0, 0x46546c67, true); v.setUint32(4, 2, true); v.setUint32(8, b.length, true); v.setUint32(12, j.length, true); v.setUint32(16, 0x4e4f534a, true); b.set(j, 20); expect(glbClips(b)).toEqual(['Walk', 'Idle']); expect(glbClips(new Uint8Array(3))).toEqual([]); });
  it('anlegen, zweimal gleicher Name bekommt eine Nummer, Strg+Z nimmt es zurück', async () => { const { d, history } = desk(); addMotion(d, 'winken'); addMotion(d, 'winken'); expect(d.game.data.moves.map((x) => x.name)).toEqual(['Winken', 'Winken 2']); await history.undo(); expect(d.game.data.moves).toHaveLength(1); });
});

describe('Bauen', () => {
  it('wählt man ein anderes Ding in der Liste, gilt das gesetzte Exemplar nicht mehr', () => {
    const { d } = desk('sammeln'), [a, b] = d.game.data.things, item = d.lv!.items.find((i) => i.thing === a!.id)!; d.pick([item.id]); d.choose(a!.id); expect(d.picked).toEqual([item.id]); d.choose(b!.id); expect(d.picked).toEqual([]); expect(d.thing).toBe(b!.id);
  });
  it('Spielerzahl zwei: Auf dem Titelbild steht gleich der Knopf dafür, ein Schritt im Verlauf', async () => {
    const { d, history } = desk('lauf'), title = () => [...blocksOf(d.menus.data.menus.find((m) => m.role === 'title')!.root)].map((x) => x.block), n = title().length; d.setPlayers(2); const l = title(), i = l.findIndex((x) => x.task === 'players'); expect(l).toHaveLength(n + 1); expect(l[i]).toMatchObject({ with: '2', text: 'Zu zweit spielen' }); expect(l[i - 1]!.task).toBe('start'); d.setPlayers(3); expect(title().map((x) => x.text)).toEqual(expect.arrayContaining(['Zu zweit spielen', 'Zu dritt spielen'])); expect(title()).toHaveLength(n + 2); await history.undo(); await history.undo(); expect(title()).toHaveLength(n); expect(d.game.data.players).toBe(1);
  });
  it('ein Wert ohne Anzeige lässt sich mit einem Klick zeigen, jeder an einer freien Ecke', () => { const { d } = desk(); expect(d.onScreen('leben')).toBe(false); d.showValue('leben'); d.showValue('punkte'); expect(d.onScreen('leben')).toBe(true); const kids = d.menus.data.menus.find((m) => m.role === 'hud')!.root.kids!; expect(kids.map((k) => k.style.anchor)).toEqual(['top-left', 'top-right']); expect(kids[0]!.text).toBe('Leben: {leben}'); });
  it('ein neuer Wert entsteht aus der Auswahl heraus; was nicht geht, sagt eine Meldung', () => { const { d, toast } = desk(); expect(d.newValue('Münzen')).toBe('münzen'); expect(d.game.data.values[0]).toMatchObject({ name: 'münzen', label: 'Münzen', type: 'number' }); for (const no of ['Münzen', 'Leben', '9x', '']) expect(d.newValue(no)).toBeNull(); expect(toast).toHaveBeenCalledTimes(4); expect(d.game.data.values).toHaveLength(1); });
  it('„Lässt zurück“ darf leer bleiben', () => { expect(cardDef('reward')!.fields.find((f) => f.key === 'drop')!.none).toBe('nichts'); });
  it('der Name am benutzbaren Ding steht zum Übersetzen bereit, der einer Wand nicht', () => { const { d } = desk(); d.game.edit('x', (g) => { g.things.push({ ...structuredClone(g.things[0]!), id: 'x_laden', name: 'Honigladen', cards: [newCard('trade', 'c1')] }); }); const l = ownLines(d).map((x) => x.t); expect(l).toContain('Honigladen'); expect(l).not.toContain('Wand'); });
});

describe('Suche und Kürzel im eigenen Spiel', () => {
  const press = (k: Keys, key: string, more: Partial<KeyboardEvent> = {}) => k.handle({ key, code: '', ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, target: null, preventDefault() {}, stopPropagation() {}, ...more } as KeyboardEvent), cmd = (id: string, key: string): Command => ({ id, title: id, group: 'x', key, run: vi.fn() });
  it('Kürzel von Eclipse schweigen, Strg+Y wiederholt', () => { const c = new Commands(), ai = cmd('ai.open', 'N'), redo = cmd('edit.redo', 'Ctrl+Shift+Z'); c.add(ai, redo); const k = new Keys(c, () => {}); press(k, 'n'); expect(ai.run).toHaveBeenCalledTimes(1); c.only = (x) => OWN_COMMANDS.test(x.id); press(k, 'n'); expect(ai.run).toHaveBeenCalledTimes(1); expect(c.listed).toEqual([redo]); press(k, 'y', { ctrlKey: true }); expect(redo.run).toHaveBeenCalledTimes(1); });
  it('eine eigene Belegung von Strg+Y geht vor', () => { const c = new Commands(), redo = cmd('edit.redo', 'Ctrl+Shift+Z'), own = cmd('edit.other', 'Ctrl+Y'); c.add(redo, own); press(new Keys(c, () => {}), 'y', { ctrlKey: true }); expect(own.run).toHaveBeenCalledTimes(1); expect(redo.run).not.toHaveBeenCalled(); });
  it('findet Dinge, Spielfelder, Regeln, Fenster und Aktionen des Spiels', () => { const { d } = desk('action'), l = ownItems(d), note = (n: string) => l.filter((x) => x.note.startsWith(n)).length; expect(note('Ding')).toBe(d.game.data.things.length); expect(note('Spielfeld')).toBe(d.game.data.levels.length); expect(note('Regel')).toBe(d.game.data.cards.length); expect(note('Fenster')).toBe(d.menus.data.menus.length); expect(note('Aktion')).toBe(d.controls.data.actions.length); });
});
