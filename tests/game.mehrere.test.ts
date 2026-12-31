/** Zwei bis vier Personen an einem Gerät, Musik je Spielfeld, Wortlaut fürs Telefon, deutsche Namen im Verlauf und ein echtes animiertes Modell. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { maennchen } from '../e2e/glb.mjs';
import { Commands } from '../src/editor/core/commands';
import { Docs, memoryShelf } from '../src/editor/core/docs';
import { History } from '../src/editor/core/history';
import type { Ctx } from '../src/editor/core/module';
import { plain, wordFor } from '../src/editor/core/naming';
import { Project } from '../src/editor/core/project';
import { Desk } from '../src/editor/modules/game/model';
import { glbClips } from '../src/editor/modules/game/motions';
import { nameValues } from '../src/editor/modules/game/saying';
import { ownLines } from '../src/editor/modules/game/texts';
import { runGame } from '../src/pack/game/blueprints';
import { checkOwnGame } from '../src/pack/game/check';
import { OwnWorld } from '../src/pack/game/world';
import { neededFiles } from '../src/pack/shape/assets';
import { type GameData, musicOf, shape } from '../src/pack/shape/game';
import { Builder } from '../src/pack/shape/game/build';
import { newCard } from '../src/pack/shape/game/cards';
import { TEMPLATES, templateById } from '../src/pack/shape/game/templates';
import { type Block, blocksOf, shape as menus, startMenus } from '../src/pack/shape/menus';
import type { Script } from '../src/pack/shape/scripts';
import { translator } from '../src/pack/shape/texts';
import { FADE, OwnSound } from '../src/pack/view/game/sound';

function desk(template = 'leer') {
  const history = new History(), project = new Project(new Docs(memoryShelf(), null), history), ctx = { project, history, commands: new Commands(), dialogs: { toast: vi.fn() }, dock: { open: vi.fn() }, log: vi.fn() } as unknown as Ctx, d = new Desk(ctx), s = templateById(template)!.make('Probe') as unknown as Record<string, unknown>;
  project.baseline = () => ({ ...s }); project.create('Probe'); nameValues(d); return { d, history };
}
/** Zwei Felder mit je einem Ziel, dazu Münzen; `more` ändert das Spiel vor dem Start */
function duel(more: (g: GameData) => void = () => {}, players = 2, scripts: Script[] = []) {
  const g = structuredClone(templateById('sammeln')!.make('Duell').game), coin = g.things.find((t) => t.name === 'Münze')!; g.cards = []; g.players = 4; g.each = true; g.things.push({ ...structuredClone(coin), id: 'x_ziel', name: 'Ziel', cards: [newCard('goal', 'z1', { then: 'next', text: 'Da!' })] });
  g.levels = ['a', 'b'].map((id) => ({ ...structuredClone(g.levels[0]!), id, name: id, w: 40, d: 40, start: { x: 0, y: 0, z: 0, rot: 0 }, items: [{ id: 'm1', thing: coin.id, x: 8, y: 0, z: 0, rot: 0 }, { id: 'm2', thing: coin.id, x: 12, y: 0, z: 0, rot: 0 }, { id: 'z', thing: 'x_ziel', x: 0, y: 0, z: 14, rot: 0 }] })); more(g);
  const w = new OwnWorld(shape.check(g), players, 3); runGame(w, w.game, { scripts }); const go = (n = 3) => { for (let i = 0; i < n; i++) w.step(); }, put = (p: number, x: number, z: number) => { w.teleport(w.heroes[p]!, x, 0, z); /* Ein Versetzen zählt nicht als Berührung */ w.heroes[p]!.near = []; go(); }; go(); return { w, go, put, of: (n: string) => w.heroes.map((h) => w.get(n, h.id)) };
}

describe('Punkte und Leben je Person', () => {
  it('jede sammelt für sich; ohne Angabe zählt es für alle zusammen wie früher', () => {
    const a = duel(); a.put(0, 8, 0); a.put(1, 12, 0); a.put(1, 8, 5); expect(a.of('punkte')).toEqual([1, 1]); a.w.change('punkte', 4, a.w.heroes[1]!.id); expect(a.of('punkte')).toEqual([1, 5]); expect(a.w.get('punkte')).toBe(5); a.w.set('punkte', 2); expect(a.of('punkte')).toEqual([2, 2]);
    const b = duel((g) => { delete g.each; }); b.put(0, 8, 0); b.put(1, 12, 0); expect(b.of('punkte')).toEqual([2, 2]); const solo = duel(undefined, 1); solo.put(0, 8, 0); expect(solo.w.people).toBeNull(); expect(solo.w.get('punkte')).toBe(1);
  });
  it('wer keine Leben mehr hat, scheidet aus, auch im nächsten Spielfeld; verloren ist erst ohne alle', () => {
    const { w, go, of } = duel((g) => { g.cards = [newCard('lives', 'l', { n: 1 })]; }); expect(of('leben')).toEqual([1, 1]); w.kill(w.heroes[0]!); go(200); expect(of('leben')).toEqual([0, 1]); expect(w.heroes[0]!.dead).toBe(true); expect(w.phase).toBe('play'); w.goTo('b'); go(); expect([w.level.id, w.heroes[0]!.dead, w.heroes[1]!.dead]).toEqual(['b', true, false]); w.kill(w.heroes[1]!); go(5); expect(w.phase).toBe('lost'); expect(w.winner).toBe(-1);
  });
  it('gemeinsame Leben: Alle stehen wieder auf', () => { const { w, go } = duel((g) => { delete g.each; g.cards = [newCard('lives', 'l', { n: 3 })]; }); w.kill(w.heroes[0]!); go(200); expect(w.heroes[0]!.dead).toBe(false); expect(w.get('leben')).toBe(2); });
  it('ein Laden nimmt von dem, der kauft', () => {
    const { put, of } = duel((g) => { g.cards = [newCard('lives', 'l', { n: 2 })]; g.things[0]!.cards = [newCard('collect', 'c', { value: 'punkte', n: 1 })]; g.things.push({ ...structuredClone(g.things[0]!), id: 'x_laden', name: 'Laden', cards: [newCard('locked', 's', { value: 'punkte', n: 1, spend: true })] }); g.levels[0]!.items.push({ id: 'l', thing: 'x_laden', x: -8, y: 0, z: 0, rot: 0 }); }); put(0, 8, 0); put(1, -8, 0); expect(of('punkte')).toEqual([1, 0]); put(1, -4, 6); put(0, -8, 0); expect(of('punkte')).toEqual([0, 0]);
  });
  it('gleiche Eingaben, gleiche Prüfsumme; der Unterschied je Person steckt darin', () => { const run = (who: number) => { const x = duel(); x.put(who, 8, 0); x.put(who, 0, 0); x.put(0, 1, 1); x.put(1, 3, 1); return x.w.digest(); }; expect(run(0)).toBe(run(0)); expect(run(0)).not.toBe(run(1)); });
});

describe('Wer gewinnt', () => {
  const race = (how: string) => (g: GameData) => { delete g.each; g.cards = [newCard('race', 'r', { how })]; };
  it('zuerst am letzten Ziel', () => { const { w, put } = duel(race('last')); put(0, 0, 14); expect(w.level.id).toBe('b'); expect(w.phase).toBe('play'); put(1, 0, 14); expect([w.phase, w.winner, w.verdict]).toEqual(['won', 1, 'Da!']); });
  it('schon am ersten Ziel ist Schluss', () => { const { w, put } = duel(race('now')); put(1, 0, 14); expect([w.level.id, w.phase, w.winner]).toEqual(['a', 'won', 1]); });
  it('die meisten Spielfelder; bei Gleichstand niemand', () => { const a = duel(race('legs')); a.put(0, 0, 14); a.put(1, 0, 14); expect(a.w.legs).toEqual([1, 1]); expect(a.w.winner).toBe(-2); const b = duel(race('legs')); b.put(1, 0, 14); b.put(1, 0, 14); expect(b.w.winner).toBe(1); });
  it('ohne Wettlauf je Person die meisten Punkte, gemeinsam niemand allein', () => { const a = duel(); a.put(1, 8, 0); a.put(0, 0, 14); a.put(0, 0, 14); expect([a.w.phase, a.w.winner]).toEqual(['won', 1]); const b = duel((g) => { delete g.each; }); b.put(0, 0, 14); b.put(0, 0, 14); expect([b.w.phase, b.w.winner]).toEqual(['won', -1]); const c = duel(race('now'), 1); c.put(0, 0, 14); expect(c.w.level.id).toBe('b'); expect(c.w.winner).toBe(-1); });
  it('„Noch einmal“ beginnt für alle bei null', () => { const { w, go, put, of } = duel((g) => { g.cards = [newCard('race', 'r', { how: 'legs' })]; }); put(0, 8, 0); put(1, 0, 14); w.restart('game'); go(1); expect(of('punkte')).toEqual([0, 0]); expect(w.legs).toEqual([0, 0]); });
  it('die Regel ist auch als Baustein da und besteht die Prüfung', () => { const s = templateById('sammeln')!.make('P'), b = new Builder('s', 'Sieger', { kind: 'game' }); b.on('start').do('g_judge', { how: 'points' }); s.game.cards.push(newCard('race', 'r')); expect(checkOwnGame({ ...s, scripts: { scripts: [b.script] } } as never)).toEqual([]); const { w } = duel(undefined, 2, [b.script]); expect(w.judge).toBe('points'); });
});

describe('Mehrere im Editor', () => {
  const hud = (d: Desk) => d.menus.data.menus.find((m) => m.role === 'hud')!.root.kids!, won = (d: Desk): Block[] => [...blocksOf(d.menus.data.menus.find((m) => m.role === 'won')!.root)].map((x) => x.block);
  it('„je Person“ gibt jeder ein Feld, „gemeinsam“ räumt sie weg; Strg+Z nimmt alles zurück', async () => {
    const { d, history } = desk('sammeln'), before = structuredClone(d.menus.data); d.setPlayers(3); d.setEach(true); expect(d.game.data.each).toBe(true); const mine = hud(d).filter((b) => b.id.startsWith('person')); expect(mine.map((b) => b.text)).toEqual([1, 2, 3].map((n) => `{name${n}}: Punkte {punkte${n}} · Leben {leben${n}}`)); expect(mine[2]!.show).toEqual({ value: 'spieler', op: 'ge', than: '3' }); expect(hud(d).find((b) => b.text?.includes('{punkte}'))!.show).toEqual({ value: 'spieler', op: 'le', than: '1' });
    d.setPlayers(2); expect(hud(d).filter((b) => b.id.startsWith('person'))).toHaveLength(2); d.setEach(false); expect(hud(d).filter((b) => b.id.startsWith('person') || b.show)).toEqual([]); expect(hud(d)).toEqual(before.menus.find((m) => m.role === 'hud')!.root.kids); for (let i = 0; i < 4; i++) await history.undo(); expect(d.menus.data).toEqual(before); expect(d.game.data.players).toBe(1);
  });
  it('das Sieg-Fenster nennt die Person, auch in Vorlagen für mehrere', () => { const { d } = desk('lauf'); d.setPlayers(2); d.setPlayers(4); expect(won(d).filter((b) => b.text === '{sieger} gewinnt!')).toHaveLength(1); expect(won(d).find((b) => b.text === 'Gewonnen!')!.show).toEqual({ value: 'sieger', op: 'eq', than: '' }); const { d: a } = desk('action'); expect(won(a).some((b) => b.text === '{sieger} gewinnt!')).toBe(true); });
  it('zeigt man „Leben“ erst später, kommt es in die Felder der Personen', () => { const { d } = desk(); d.setPlayers(2); d.setEach(true); expect(d.onScreen('leben')).toBe(false); d.showValue('leben'); expect(d.onScreen('leben')).toBe(true); expect(hud(d)[0]!.text).toBe('{name1}: Punkte {punkte1} · Leben {leben1}'); });
  it('Namen: leer heißt „Spieler 1“, eigene bleiben und stehen zum Übersetzen bereit', () => { const { d } = desk('action'); expect(ownLines(d).map((l) => l.t)).toEqual(expect.arrayContaining(['Spieler {1}', 'Niemand', '{sieger} gewinnt!'])); expect(translator({ langs: [], start: '', rows: { 'Spieler {1}': { en: 'Player {1}' } } }, 'en')('Spieler 2')).toBe('Player 2'); d.game.edit('x', (g) => { g.hero.names = ['Mia', '', '', '']; }); expect(shape.check(d.game.data).hero.names).toEqual(['Mia', '', '', '']); expect(ownLines(d).map((l) => l.t)).toContain('Mia'); expect(shape.check({ ...d.game.data, hero: { ...d.game.data.hero, names: ['', ''] } }).hero).not.toHaveProperty('names'); expect(ownLines(desk('lauf').d).map((l) => l.t)).not.toContain('Spieler {1}'); });
});

describe('Musik je Spielfeld', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });
  it('ohne Angabe wie im ganzen Spiel, auch Stille ist eine Angabe; Unbekanntes fällt weg', () => { const g = structuredClone(templateById('lauf')!.make('L').game), [a, b] = g.levels; expect(musicOf(g, a!.id)).toBe('flott'); b!.music = ''; expect(musicOf(shape.check(g), b!.id)).toBe(''); b!.music = 'asset:eigenes'; const c = shape.check(g); expect(musicOf(c, b!.id)).toBe('asset:eigenes'); expect(c.levels[0]).not.toHaveProperty('music'); b!.music = 'https://fremd'; expect(musicOf(shape.check(g), b!.id)).toBe(''); });
  it('eine eigene Datei kommt mit ins Paket', () => { const g = structuredClone(templateById('lauf')!.make('L').game); g.levels[1]!.music = 'asset:eigenes'; const files = { eigenes: { name: 'Lied', file: 'x', mime: 'audio/wav', size: 1, kind: 'sound', hash: 'x', parts: [] } }; expect(neededFiles({ game: g, assets: { files, swaps: {} } } as never).files.map((f) => f.id)).toEqual(['eigenes']); });
  it('blendet weich über, dasselbe Stück läuft weiter', async () => {
    vi.useFakeTimers(); let now = 0; const gains: { log: [string, number, number][]; off: boolean }[] = [], srcs: { stop: number | null; loop: boolean }[] = [];
    const gain = () => { const g = { log: [] as [string, number, number][], off: false }; gains.push(g); const p = { value: 1, setValueAtTime: (v: number, t: number) => { p.value = v; g.log.push(['set', v, t]); }, linearRampToValueAtTime: (v: number, t: number) => g.log.push(['ramp', v, t]), exponentialRampToValueAtTime() {}, cancelScheduledValues() {} }; return { gain: p, connect: (x: unknown) => x, disconnect: () => { g.off = true; } }; }, node = () => ({ connect: (x: unknown) => x, start() {}, stop() {}, frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} } });
    vi.stubGlobal('AudioContext', class { state = 'running'; sampleRate = 100; destination = {}; get currentTime() { return now; } createGain = gain; createOscillator = node; createBiquadFilter = node; createBuffer = () => ({ getChannelData: () => new Float32Array(100) }); createBufferSource = () => { const s = { stop: null as number | null, loop: false }; srcs.push(s); return { set buffer(_: unknown) {}, set loop(v: boolean) { s.loop = v; }, connect: (x: unknown) => x, start() {}, stop: (t: number) => { s.stop = t; } }; }; decodeAudioData = () => Promise.resolve({}); close() {} });
    const s = new OwnSound(() => Promise.resolve(new ArrayBuffer(1))); s.music('ruhig'); s.unlock(); const base = gains.length; expect(gains[base - 1]!.log).toEqual([['set', 1, 0]]); s.music('ruhig'); expect(gains).toHaveLength(base); now = 5; s.music('asset:lied'); await vi.advanceTimersByTimeAsync(10); expect(gains[base - 1]!.log.at(-1)).toEqual(['ramp', 0, 5 + FADE]); expect(gains[base]!.log).toEqual([['set', 0, 5], ['ramp', 1, 5 + FADE]]); expect(srcs[0]!.loop).toBe(true); expect(gains[base - 1]!.off).toBe(false); await vi.advanceTimersByTimeAsync(3000); expect(gains[base - 1]!.off).toBe(true);
    now = 9; s.music(''); expect(srcs[0]!.stop).toBe(9 + FADE); expect(s.playing).toBe(''); /* Zwei Wechsel, bevor die Datei da ist: Die erste kommt nicht mehr dazu */ s.music('asset:spaet'); s.music('flott'); await vi.advanceTimersByTimeAsync(10); expect(srcs).toHaveLength(1);
  });
});

describe('Wortlaut fürs Telefon', () => {
  it('jede Vorlage erklärt die Steuerung für Finger, ohne Tasten zu nennen', () => { for (const t of TEMPLATES) { const s = t.make('P'), title = s.menus.menus.find((m) => m.role === 'title')!, help = [...blocksOf(title.root)].map((x) => x.block).find((b) => b.phoneText)!; expect(help.text, t.id).toMatch(/WASD|Pfeiltasten|A und D/); expect(help.phoneText, t.id).toMatch(/links ziehen/); expect(help.phoneText, t.id).not.toMatch(/WASD|Pfeiltasten|Maustaste|\b[EF]\b|Leertaste/); } });
  it('bleibt beim Laden erhalten und steht zum Übersetzen bereit', () => { const m = startMenus('P', 'Laufen: WASD', [], { phone: 'Laufen: links ziehen' }); expect(JSON.stringify(menus.check({ menus: m, images: {} }).menus)).toContain('"phoneText":"Laufen: links ziehen"'); const { d } = desk(); expect(ownLines(d).map((l) => l.t)).toEqual(expect.arrayContaining(['Laufen: links ziehen', 'Laufen: WASD oder Pfeiltasten'])); });
});

describe('Der Verlauf spricht Deutsch', () => {
  const said = (h: History) => { const v = h.entries.at(-1)!.values; return v && [v.from, v.to]; };
  it('nennt Namen statt Kennungen, in jedem Abschnitt eigener Spiele', () => {
    const { d, history: h } = desk('action'), t = d.game.data.things[0]!, title = d.menus.data.menus.find((m) => m.role === 'title')!, inTitle = (fn: (b: Block) => void) => (x: { menus: { id: string; root: Block }[] }) => { fn([...blocksOf(x.menus.find((m) => m.id === title.id)!.root)].map((q) => q.block).find((b) => b.task === 'start' || b.task === 'open')!); };
    d.game.edit('a', (g) => { g.things[0]!.look.form = 'gem'; }); expect(said(h)).toEqual(['Kugel', 'Edelstein']); d.game.edit('b', (g) => { g.things[0]!.move.kind = 'flee'; }); expect(said(h)).toEqual(['Verfolgt', 'Läuft weg']); d.game.edit('c', (g) => { g.info.music = 'ruhig'; }); expect(said(h)).toEqual(['Spannung', 'Ruhig']); d.game.edit('d', (g) => { g.things[0]!.team = 'none'; }); expect(said(h)).toEqual(['den Gegnern', 'niemandem']);
    const c = t.cards.findIndex((x) => x.card === 'reward'); d.game.edit('e', (g) => { g.things[0]!.cards[c]!.values.value = 'bestwert'; }); expect(said(h)).toEqual(['Punkte', 'Bestwert']); d.game.edit('f', (g) => { g.things[0]!.cards[c]!.values.drop = 'x_herz'; }); expect(said(h)).toEqual(['Münze', 'Herz']); d.game.edit('g', (g) => { g.things[0]!.name = 'Glibber'; }); expect(said(h)).toEqual(['Schleim', 'Glibber']);
    d.menus.edit('h', inTitle((b) => { b.task = 'players'; })); expect(said(h)).toEqual(['Spiel beginnen', 'Zahl der Spieler']); d.menus.edit('i', (x) => { x.menus[0]!.in = 'pop'; }); expect(said(h)).toEqual(['Einblenden', 'Federnd']); d.menus.edit('j', inTitle((b) => { b.tone = 'win'; })); expect(said(h)).toEqual(['Klick', 'Gewonnen']); d.controls.edit('k', (x) => { x.camera!.kind = 'chase'; }); expect(said(h)).toEqual(['Schräg von oben', 'Hinter der Figur']); d.controls.edit('l', (x) => { x.actions[0]!.keys[0]![0] = 'Space'; }); expect(said(h)).toEqual(['W', 'Leertaste']);
  });
  it('was keinen Namen hat, bleibt weg, statt eine Kennung zu zeigen', () => { const { d, history: h } = desk('action'); d.game.edit('a', (g) => { g.levels[0]!.items[0]!.thing = g.things[1]!.id; }); expect(said(h)).toBeUndefined(); expect(wordFor('fremd', ['x', 'kind'], 'lost_knight', {})).toBeNull(); expect(wordFor('fremd', ['x', 'name'], 'Kiste', {})).toBe('Kiste'); expect(wordFor('fremd', ['x'], 12, {})).toBe(12); expect(plain('#ffaa00')).toBe(true); expect(plain('zwei Worte')).toBe(true); expect(plain('x_muenze')).toBe(false); });
  it('jede Auswahl jeder Karte ergibt ein Wort, keine einzige Kennung', () => {
    for (const { id } of TEMPLATES) { const { d } = desk(id), g = d.game.data, ids = new Set([...g.things.map((x) => x.id), ...g.levels.map((x) => x.id), ...g.values.map((x) => x.name), 'punkte', 'leben', 'zeit', 'runde', 'win', 'next', 'lose', 'coin', 'heroes', 'use', 'attack']); for (const [at, l] of [['cards', g.cards], ...g.things.map((t, i) => [`things.${i}.cards`, t.cards])] as [string, typeof g.cards][]) for (const [i, c] of l.entries()) for (const [k, v] of Object.entries(c.values)) { const p = [...at.split('.').map((x) => (/^\d+$/.test(x) ? Number(x) : x)), i, 'values', k], w = wordFor('game', p, v, g); if (typeof v === 'string' && v) expect(ids.has(String(w)), `${id}: ${c.card}.${k} = ${String(w)}`).toBe(false); } }
  });
  it('verschmolzene Schritte zeigen Anfang und Ende derselben Angabe', () => { let now = 0; const h = new History(500, () => now), p = new Project(new Docs(memoryShelf(), null), h), s = p.section({ id: 'z', title: 'Z', empty: () => ({ a: 1, b: 1 }) }); s.edit('x', (d) => { d.a = 2; }, 'm'); now += 10; s.edit('x', (d) => { d.a = 5; }, 'm'); expect(h.entries).toHaveLength(1); expect(h.entries[0]!.values).toMatchObject({ from: 1, to: 5 }); now += 10; s.edit('x', (d) => { d.b = 7; }, 'm'); expect(h.entries).toHaveLength(1); expect(h.entries[0]!.values).toBeUndefined(); });
});

describe('Echtes animiertes Modell', () => {
  it('die Datei ist gültig, ihre Animationen bewegen die Teile', async () => {
    const b = maennchen(), bytes = new Uint8Array(b); expect(glbClips(bytes)).toEqual(['Idle', 'Walk', 'Jubel']); const { scene, animations } = await new GLTFLoader().parseAsync(bytes.buffer as ArrayBuffer, ''); expect(animations.map((a) => a.name)).toEqual(['Idle', 'Walk', 'Jubel']); const m = new THREE.AnimationMixer(scene), leg = scene.getObjectByName('Huefte')!, was = leg.quaternion.clone(); m.clipAction(animations[1]!).play(); m.update(0.25); expect(leg.quaternion.angleTo(was)).toBeGreaterThan(0.5); const size = new THREE.Box3().setFromObject(scene).getSize(new THREE.Vector3()); expect(size.y).toBeGreaterThan(1.2);
  });
});
