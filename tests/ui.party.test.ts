import { describe, expect, it } from 'vitest';
import type { Actor } from '../src/contracts/sim';
import type { LobbyPlayer } from '../src/contracts/app';
import { ALLY_COLORS, AbsenceClock, awaySeats, freeClasses, names, nearestFallen, readParty, roughly, watchedActor } from '../src/ui/core/party';
import { viewActor, watchActor } from '../src/render/stage';
import type { GameSession } from '../src/contracts/app';

const a = (id: number, kind: Actor['kind'], defId: string, o: Partial<Actor> = {}) => ({ id, kind, defId, x: id, z: 0, downed: false, dead: false, ...o }) as Actor;
const p = (classId: string, slot: number, o: Partial<LobbyPlayer> = {}) => ({ name: classId, classId, level: 1, ready: true, host: slot === 0, local: false, connected: true, slot, ...o }) as LobbyPlayer;

describe('Gruppe', () => {
  it('zeigt allein den Begleiter in Türkis', () => { const g = readParty([a(1, 'player', 'guardian'), a(2, 'companion', 'c_healer'), a(3, 'enemy', 'lost')], 1, null); expect(g.map((m) => [m.glyph, m.human, m.color])).toEqual([['c_healer', false, ALLY_COLORS[0]]]); });
  it('hält den einzigen Mitspieler türkis, gleich auf welchem Platz', () => { const l = { players: [p('guardian', 0), p('shade', 1, { local: true })] }; expect(readParty([a(1, 'player', 'guardian'), a(2, 'player', 'shade')], 2, l)[0]).toMatchObject({ glyph: 'guardian', color: ALLY_COLORS[0] }); });
  it('ordnet drei Mitspieler nach Platz und unterscheidet sie', () => {
    const l = { players: [p('guardian', 0, { local: true }), p('shade', 3), p('arcanist', 1, { connected: false }), p('soulcaller', 2)] }, g = readParty([a(1, 'player', 'guardian'), a(2, 'player', 'shade'), a(3, 'player', 'arcanist'), a(4, 'player', 'soulcaller'), a(5, 'companion', 'c_healer')], 1, l);
    expect(g.map((m) => m.glyph)).toEqual(['arcanist', 'soulcaller', 'shade']); expect(new Set(g.map((m) => m.color)).size).toBe(3); expect(g[0]!.connected).toBe(false);
  });
  it('verwendet das Feld wieder und kürzt es', () => { const out = readParty([a(1, 'player', 'guardian'), a(2, 'player', 'shade'), a(3, 'player', 'arcanist')], 1, null); expect(readParty([a(1, 'player', 'guardian'), a(3, 'player', 'arcanist')], 1, null, out)).toBe(out); expect(out).toHaveLength(1); });
  it('findet den nächsten Gefallenen, nicht den Toten', () => { const g = readParty([a(1, 'player', 'guardian'), a(2, 'player', 'shade', { downed: true, dead: true }), a(9, 'player', 'arcanist', { downed: true })], 1, null); expect(nearestFallen(g, 0, 0)?.glyph).toBe('arcanist'); expect(nearestFallen(g, 0, 0, 3)).toBeNull(); });
  it('zählt Namen und freie Klassen auf', () => { expect(names(['Nyx'])).toBe('Nyx'); expect(names(['Nyx', 'Elowen', 'Morwen'])).toBe('Nyx, Elowen und Morwen'); expect(freeClasses(['guardian', 'shade'], ['shade'])).toEqual(['guardian']); });
  it('behält die Farben der Lobby, auch wenn einer noch nicht in der Welt steht', () => {
    const l = { players: [p('guardian', 0, { local: true }), p('shade', 1, { inWorld: false }), p('arcanist', 2)] }, g = readParty([a(1, 'player', 'guardian'), a(3, 'player', 'arcanist')], 1, l);
    expect(g).toHaveLength(1); expect(g[0]!.color).toBe(ALLY_COLORS[1]); expect(awaySeats(l, g).map((x) => x.classId)).toEqual(['shade']); expect(awaySeats({ players: [p('shade', 1)] }, [])).toEqual([]);
  });
  it('sieht nach dem Tod, wen auch die Kamera zeigt', () => {
    const own = a(1, 'player', 'guardian', { dead: true }), list = [a(5, 'enemy', 'lost'), own, a(2, 'player', 'shade', { dead: true }), a(4, 'player', 'soulcaller'), a(3, 'player', 'arcanist')], same = () => expect(watchedActor(list, 1)).toBe(viewActor({ localId: 1, state: { actors: list } } as unknown as GameSession));
    same(); expect(watchedActor(list, 1)?.id).toBe(4); expect(watchedActor(list, 1, 3)?.id).toBe(3); expect(watchedActor(list, 1, 2)?.id).toBe(4); own.dead = false; same(); expect(watchedActor(list, 1, 3)?.id).toBe(1); own.dead = true; for (const x of list) x.dead = true; same();
  });
  it('Kamera folgt der Wahl der Oberfläche und fällt von selbst zurück', () => {
    const own = a(1, 'player', 'guardian', { dead: true }), list = [own, a(2, 'player', 'shade'), a(3, 'player', 'arcanist')], view = () => viewActor({ localId: 1, state: { actors: list } } as unknown as GameSession)?.id;
    try { for (const pick of [null, 3, 2, 99]) { watchActor(pick); expect(view()).toBe(watchedActor(list, 1, pick)?.id); } watchActor(3); expect(view()).toBe(3); list[2]!.dead = true; expect(view()).toBe(2); own.dead = false; expect(view()).toBe(1); } finally { watchActor(null); }
  });
  it('misst die Restzeit ab dem beobachteten Abbruch und nur mit bekannter Raumphase', () => {
    const c = new AbsenceClock(), gone = { code: 'A', players: [p('shade', 1, { connected: false })] }, back = { code: 'A', players: [p('shade', 1)] }; c.watch(back, 5); c.watch(gone, 10); c.watch(gone, 40);
    expect(c.left({ phase: 'run' }, 'shade', 40)).toBe(150); expect(c.left({ phase: 'hub' }, 'shade', 40)).toBe(90); expect(c.left({}, 'shade', 40)).toBe(0); expect(c.left({ phase: 'run' }, 'arcanist', 40)).toBe(0); expect(c.left({ phase: 'run' }, 'shade', 400)).toBe(0);
    c.watch(back, 50); expect(c.left({ phase: 'run' }, 'shade', 50)).toBe(0); c.watch(gone, 60); expect(c.left({ phase: 'run' }, 'shade', 60)).toBe(180); c.watch({ ...gone, code: 'B' }, 100); expect(c.left({ phase: 'run' }, 'shade', 100)).toBe(0);
  });
  it('verspricht keine Zeit, wenn der Abbruch nicht miterlebt wurde', () => {
    const c = new AbsenceClock(), gone = { code: 'A', players: [p('shade', 1, { connected: false })] }, back = { code: 'A', players: [p('shade', 1)] }, left = (t: number) => c.left({ phase: 'run' }, 'shade', t);
    c.watch(gone, 10); c.watch(gone, 20); expect(left(20)).toBe(0); c.watch(back, 30); c.watch(gone, 40); expect(left(50)).toBe(170);
    c.watch({ ...gone, status: 'reconnecting' }, 60); c.watch({ ...gone, status: 'connected' }, 90); expect(left(90)).toBe(130); // seine Uhr lief schon vor unserer eigenen Lücke
    c.watch(back, 100); c.watch({ ...back, status: 'reconnecting' }, 110); c.watch({ ...gone, status: 'connected' }, 160); expect(left(160)).toBe(0); // er ging, während wir selbst fort waren
  });
  it('nennt Restzeiten grob', () => { expect(roughly(171)).toBe('3\u00a0min'); expect(roughly(88)).toBe('90\u00a0s'); expect(roughly(3)).toBe('10\u00a0s'); });
});
