import { describe, expect, it } from 'vitest';
import { MANIFEST } from '../src/audio/manifest';
import { BOSS_KEY, KEY, trimOf } from '../src/audio/music';
import { DEATH, Score, type ScoreInput } from '../src/audio/score';
import { questMood } from '../src/audio/senses';
import { BOSS_IDS, EXPEDITION_REGIONS, type RegionId } from '../src/contracts/ids';

const make = () => { const s = new Score(); let now = 0; const base: ScoreInput = { screen: 'game', region: 'woods', phase: 'active', boss: null, danger: 0, now: 0, ended: false }; return { s, run: (o: Partial<ScoreInput> = {}, sec = 0.1) => { let r = s.update({ ...base, ...o, now }); for (let t = 0; t < sec; t += 0.1) { now += 0.1; r = s.update({ ...base, ...o, now }); } return r; }, now: () => now }; };

describe('Zustände der Musik', () => {
  it('Titel, Lager, Gebiet', () => { const m = make(); expect(m.run({ screen: 'title', region: null }).piece).toBe('title'); expect(m.run({ region: 'hub', phase: 'hub', danger: 1 })).toMatchObject({ piece: 'hub', level: 0 }); expect(m.run()).toMatchObject({ piece: 'woods', level: 0 }); });
  it('Kampfschichten kommen sofort und gehen erst nach einer Ruhezeit', () => {
    const m = make(); m.run(); expect(m.run({ danger: 0.2 }).level).toBe(0); expect(m.run({ danger: 0.25 }).level).toBe(1); expect(m.run({ danger: 0.6 }).level).toBe(2); expect(m.run({ danger: 0.4 }, 10).level).toBe(2); m.run({ danger: 0.6 }); expect(m.run({ danger: 0.3 }, 1).level).toBeGreaterThan(0); expect(m.run({ danger: 0.05 }, 12).level).toBe(0);
    let flips = 0, last = 0; for (let i = 0; i < 100; i++) { const l = m.run({ danger: i % 2 ? 0.23 : 0.09 }).level; if (l !== last) flips++; last = l; } expect(flips).toBeLessThanOrEqual(5); // kein Flattern an der Schwelle
  });
  it('Boss: eigenes Stück, je Phase ein Abschnitt; danach Schnitt, Akkord, Stille, nur noch das Bett', () => {
    const m = make(); m.run(); for (const p of [1, 2, 3]) expect(m.run({ boss: { id: 'hollow_stag', phase: p }, danger: 1 })).toMatchObject({ piece: 'boss_hollow_stag', section: p - 1 });
    m.s.bossDown('hollow_stag', m.now()); expect(m.run({ danger: 0.8 }, 0)).toMatchObject({ piece: '', cut: true }); expect(m.s.due(m.now() + DEATH.chord - 0.1)).toBeNull(); expect(m.s.due(m.now() + DEATH.chord)).toBe('ak_boss_tod_hollow_stag'); expect(m.s.due(m.now() + 9)).toBeNull();
    const at = m.now(); expect(m.run({}, 7.8).piece).toBe(''); while (m.now() - at < 12) m.run(); expect(m.run({ danger: 0.9 })).toMatchObject({ piece: 'woods', level: 0 }); expect(m.now() - at).toBeLessThan(13);
  });
  it.each(['victory', 'failed'] as const)('%s spielt zu Ende, auch auf dem Ergebnisbild, dann das Lager', (phase) => {
    const m = make(), piece = phase === 'failed' ? 'defeat' : phase; m.run(); expect(m.run({ phase }).piece).toBe(piece); expect(m.run({ screen: 'result', region: null, phase: null }, 20).piece).toBe(piece); expect(m.run({ screen: 'result', region: null, phase: null, ended: true }).piece).toBe('hub'); expect(m.run({ screen: 'result', region: null, phase: null }).piece).toBe('hub');
  });
  it('Aufstieg: genau eine Fanfare in der Tonart des Ortes; nach dem Boss wartet sie die Stille ab', () => {
    const m = make(); m.s.levelUp('woods', 5); expect(m.s.due(5)).toBe('ak_aufstieg_e'); expect(m.s.due(6)).toBeNull(); m.s.bossDown('ash_tyrant', 10); m.s.levelUp('ashlands', 10.1); expect(m.s.due(12)).toBe('ak_boss_tod_ash_tyrant'); expect(m.s.due(19)).toBeNull(); expect(m.s.due(20)).toBe('ak_aufstieg_f');
  });
  it('jedes Stück und jeder Akzent, den die Musik verlangen kann, liegt vor und hat einen brauchbaren Pegel', () => {
    for (const p of ['title', 'hub', 'victory', 'defeat', ...EXPEDITION_REGIONS, ...BOSS_IDS.map((b) => `boss_${b}`)]) { expect(MANIFEST.music[p], p).toBeTruthy(); for (const l of [0, 1, 2]) { expect(trimOf(p, l), p).toBeGreaterThan(-20); expect(trimOf(p, l), p).toBeLessThan(3); } }
    for (const r of ['hub', ...EXPEDITION_REGIONS] as RegionId[]) expect(MANIFEST.sfx[`ak_aufstieg_${KEY[r]}`]).toHaveLength(1); for (const b of BOSS_IDS) { expect(MANIFEST.sfx[`ak_boss_tod_${b}`]).toHaveLength(1); expect(BOSS_KEY[b]).toBeTruthy(); }
  });
});

describe('Akzente auf dem Schlag', () => {
  const beats = (now: number) => (_u: unknown, lead: number) => Math.ceil((now + lead) / 0.5 - 1e-9) * 0.5;
  it('liegt die Datei noch undekodiert im Vorrat, kommt der Akzent auf dem nächsten Schlag, der zu schaffen ist, statt daneben; fehlt sie ganz, wartet er nur einmal', () => {
    for (const [ready, at] of [[true, 1], [false, 1.5]] as const) { const s = new Score(() => 0); s.cleared('geraeumt', 0.95); let got = null; for (let now = 0.95; now < 3 && !got; now += 1 / 60) got = s.take(now, beats(now), undefined, () => ready); expect(got?.at).toBeCloseTo(at, 6); }
  });
});

describe('Musik der Aufträge', () => {
  it('Geleit: ruhiges Bett ohne lange Stille; steht es schlecht um den Schützling, bleibt Spannung', () => {
    const m = make(); for (let i = 0; i < 40; i++) { const r = m.run({ quest: 'calm' }, 10); expect(r).toMatchObject({ state: 'roam', level: 0, bed: -4 }); } expect(m.run({ quest: 'chase' }, 6).state).toBe('tense'); expect(m.run({ quest: 'calm', danger: 0.4 }, 1).level).toBe(1);
  });
  it('Halten: zwischen den Wellen lässt der Kampf nicht los, ab der vierten kommt das Blech, danach ist es vorbei', () => {
    const m = make(), g: any = { localId: 1, map: { rooms: [{ id: 1, type: 'combat', tags: [] }] }, state: { actors: [], run: { cleared: [] } } }, wave = () => m.s.handle({ type: 'room', roomId: 1, what: 'wave' }, g, m.now()); m.run(); expect(m.run({ quest: 'press' }, 1).level).toBeGreaterThan(0); wave(); m.run({ quest: 'press' }, 9); expect(m.run({ quest: 'press' }, 20)).toMatchObject({ state: 'fight', level: 1 });
    for (let i = 0; i < 3; i++) { wave(); m.run({ quest: 'press' }, 8); } expect(m.run({ quest: 'press' }, 20)).toMatchObject({ state: 'high', level: 2 }); m.s.handle({ type: 'room', roomId: 1, what: 'cleared' }, g, m.now()); expect(m.run({ quest: '', won: true }, 12).level).toBe(0);
  });
  it('Dunkle Stunde: kein Stück beim Erkunden, nur der Grundton; Spannung lässt einen Rest unter dem Puls, der Kampf ist voll da', () => {
    const m = make(); expect(m.run({ quest: 'dark' }, 5)).toMatchObject({ state: 'gate', bed: -Infinity }); expect(m.run({ quest: 'dark', foe: 10 }, 5)).toMatchObject({ state: 'tense', bed: -10 }); expect(m.run({ quest: 'dark', danger: 0.4, foe: 5 }, 1)).toMatchObject({ level: 1, bed: 0 });
  });
  it('erfüllt: genau ein Schlussakkord in der Tonart des Gebiets, nicht beim Dazukommen', () => {
    const m = make(); m.run({ quest: 'calm', won: false }); m.run({ won: true }, 0); expect(m.s.due(m.now() + 2)).toBe('ak_letztes_siegel_e'); m.run({ won: true }, 20); expect(m.s.due(m.now())).toBeNull(); const late = make(); late.run({ won: true }); expect(late.s.due(late.now() + 2)).toBeNull();
  });
  it('gejagt ohne eigenes Stück: Kampfmusik des Gebiets mit Blech statt des Stücks eines fremden Bosses', () => { const m = make(); m.run(); expect(m.run({ hunted: true, danger: 0.3, foe: 5 }, 6)).toMatchObject({ piece: 'woods', level: 2 }); });
  it('Stimmung aus dem Auftrag', () => {
    const q = (o: object): any => ({ id: 'x', kind: 'hold', done: 0, need: 3, complete: false, marks: [], what: '', ...o }), guard = (share: number) => ({ name: '', share, spare: 2 });
    expect([q({}), q({ guard: guard(1) }), q({ guard: guard(1), complete: true }), q({ kind: 'escort', guard: guard(1) }), q({ kind: 'escort', guard: guard(0.2) }), q({ kind: 'salvage' }), q({ kind: 'salvage', carrier: 3 }), q({ kind: 'dark', done: 1, complete: true }), q({ kind: 'dark', done: 3, complete: true }), undefined].map(questMood)).toEqual(['', 'press', '', 'calm', 'chase', '', 'chase', 'dark', '', '']);
  });
});
