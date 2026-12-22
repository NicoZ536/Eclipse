import { describe, expect, it } from 'vitest';
import type { Actor } from '../src/contracts/sim';
import type { LobbyPlayer } from '../src/contracts/app';
import { ALLY_COLORS, freeClasses, names, nearestFallen, readParty } from '../src/ui/core/party';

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
});
