/** Gänge: zwei Gebiete in einem Lauf, allein und im Raum. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../src/data/stages', async (load) => ({ ...(await load<object>()), UNDERCITY_READY: true }));
import '../src/sim/content';
import type { RegionId } from '../src/contracts/ids';
import { tunnelsFrom } from '../src/data/tunnels';
import { Boons } from '../src/sim/registry';
import { World } from '../src/sim/World';
import { giveCarry, onward, openTunnel, takeCarry } from '../src/sim/world/tunnel';
import { runEffect } from '../src/sim/world/effects';
import { eventDef } from '../src/sim/world/events/registry';
import { usePace } from '../src/data/pace';
import { setupFor, spec } from './helpers';
import { depart, party, serve } from './rooms.rig';

const ALL = ['boss_hollow_stag', 'boss_fallen_guardian', 'boss_drowned_oracle', 'boss_ash_tyrant', 'boss_eclipse_heart', 'boss_councilman'];
const world = (region: RegionId, story: string[][] = [ALL], more = {}) => { const w = new World({ ...spec(region, 3), ...more }); for (const s of story) w.addPlayer(setupFor('guardian', { story: s })); return w; };

describe('Wohin ein Gang führt', () => {
  it('nur mit Osrics Wissen, nur wo alle den Boss kennen, nie bei Aufträgen und nie ein drittes Mal', () => {
    expect(onward(world('woods'))).toEqual(['valtheris', 'undercity']); expect(onward(world('woods', [ALL.filter((f) => f !== 'boss_councilman')]))).toEqual([]);
    expect(onward(world('woods', [ALL, ALL.filter((f) => f !== 'boss_fallen_guardian')]))).toEqual(['undercity']); expect(onward(world('valtheris', [ALL], { tunnel: { from: 'woods' } }))).toEqual([]);
    expect(onward(world('woods', [ALL], { quest: { id: 'x', kind: 'seals', step: 'free', stage: 0, level: 3, site: 'w_hoefe' } }))).toEqual([]);
  });
  it('Verbindungen gehen in beide Richtungen auf, außer aus den Rändern', () => { for (const r of ['woods', 'valtheris', 'sanctum', 'ashlands'] as const) for (const t of tunnelsFrom(r)) expect(tunnelsFrom(t).length, t).toBeGreaterThan(0); });
  it('die Wahl beendet den Lauf als Sieg und nennt das nächste Gebiet; Unbekanntes wird abgelehnt', () => {
    const w = world('woods'), i = openTunnel(w, w.map.spawn.x + 3, w.map.spawn.z, 0)!, def = eventDef('tunnel')!; expect(i.kind).toBe('tunnel'); def.choose!(w, w.players[0]!.id, 'citadel', i); def.choose!(w, w.players[0]!.id, 'close', i); expect(w.state.run.phase).toBe('active');
    def.choose!(w, w.players[0]!.id, 'undercity', i); expect(w.state.run).toMatchObject({ phase: 'victory', onward: 'undercity' }); def.choose!(w, w.players[0]!.id, 'valtheris', i); expect(w.state.run.onward).toBe('undercity');
  });
  it('drüben sind die Gegner mindestens so stark wie hier und ein Level darüber', () => { const a = world('valtheris'), b = world('valtheris', [ALL], { tunnel: { from: 'woods' } }), c = world('woods', [ALL], { tunnel: { from: 'valtheris' } }); expect(b.mem.level).toBe(a.mem.level + 1); expect(c.mem.level).toBe(a.mem.level + 1); expect(c.state.run.through).toBe(true); expect(a.state.run.through).toBeUndefined(); });
});
it('Segen, Tränke, Leben und Laufwirkungen kommen mit', () => {
  const w = world('woods'), a = w.players[0]!, id = Boons.all()[0]!.id; w.state.run.boons[a.id] = [{ id, rank: 2 }]; runEffect(w, a, 'w_vigor', 0.1); const life = a.stats.maxHp; a.hp = life * 0.7; a.potions = 6; a.mem.softSoles = 0.5; const c = JSON.parse(JSON.stringify(takeCarry(w, a)));
  const n = world('valtheris', [ALL], { tunnel: { from: 'woods' } }), b = n.players[0]!; giveCarry(n, b, c); expect(n.state.run.boons[b.id]).toEqual([{ id, rank: 2 }]); expect(b.stats.maxHp).toBeCloseTo(life, 0); expect(b.hp / b.stats.maxHp).toBeCloseTo(0.7, 2); expect(b.potions).toBe(6); expect(b.mem.softSoles).toBe(0.5);
  a.downed = true; expect(takeCarry(w, a).hp).toBe(0.4);
});
describe('im Raum', () => {
  beforeEach(() => usePace(false)); afterEach(() => usePace());
  it('verbucht den ersten Lauf für alle und beginnt sofort den zweiten mit derselben Gruppe', async () => {
    const s = serve(), l = await party(s, 'guardian', 'shade'), w = await depart(s, l[0]!); for (const p of w.players) { w.lootOf(p.id).xp = 150; w.state.run.boons[p.id] = [{ id: Boons.all()[0]!.id, rank: 1 }]; p.potions = 5; }
    w.state.run.bossDown = true; w.state.run.onward = 'woods'; w.endRun(true); await s.run(8); const n = s.world(); expect(n).not.toBe(w); expect(s.room().phase).toBe('run'); expect(n.state.spec).toMatchObject({ regionId: 'woods', tunnel: { from: w.state.spec.regionId } }); expect(n.players).toHaveLength(2);
    for (const p of n.players) { expect(n.state.run.boons[p.id]).toHaveLength(1); expect(p.potions).toBe(5); } for (const p of l) expect(s.backend.unseen(p.account.id)[0]!.summary.xpGained).toBeGreaterThan(0); expect(s.errors).toEqual([]);
    n.endRun(true); await s.run(8); expect(s.room().phase).toBe('hub'); for (const p of l) expect(s.backend.unseen(p.account.id)).toHaveLength(2);
  });
  it('nach einer Niederlage geht es immer heim', async () => { const s = serve(), l = await party(s, 'guardian', 'shade'), w = await depart(s, l[0]!); w.state.run.onward = 'woods'; w.endRun(false); await s.run(8); expect(s.room().phase).toBe('hub'); });
});
