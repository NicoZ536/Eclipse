/** Gänge: zwei Gebiete in einem Lauf, allein und in der gemeinsamen Mission. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../src/data/stages', async (load) => ({ ...(await load<object>()), UNDERCITY_READY: true }));
import '../src/sim/content';
import type { RegionId } from '../src/contracts/ids';
import { tunnelsFrom } from '../src/data/tunnels';
import { Boons } from '../src/sim/registry';
import { World } from '../src/sim/World';
import { giveCarry, mayPass, onward, openTunnel, takeCarry } from '../src/sim/world/tunnel';
import { runEffect } from '../src/sim/world/effects';
import { eventDef } from '../src/sim/world/events/registry';
import { usePace } from '../src/data/pace';
import { setupFor, spec } from './helpers';
import { serve, settle } from './expeditions.rig';
import { repairItem } from '../src/meta/saving/repair';
import type { Handover } from '../src/contracts/social';
import { giveHandover, readHandover, takeHandover } from '../src/sim/world/handover';
import { ringChime } from '../src/sim/world/noise';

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
  it('wählt einer den Gang, erfahren es die anderen', () => {
    const w = world('woods', [ALL, ALL]), [a, b] = w.players, i = openTunnel(w, w.map.spawn.x + 3, w.map.spawn.z, 0)!; w.drain(); eventDef('tunnel')!.choose!(w, a!.id, 'valtheris', i); const said = w.drain().filter((e) => e.type === 'toast' && /durch den Gang/.test(e.text)); expect(said.map((e) => (e as { playerId: number }).playerId)).toEqual([b!.id]);
  });
  it('drüben sind die Gegner mindestens so stark wie hier und ein Level darüber', () => { const a = world('valtheris'), b = world('valtheris', [ALL], { tunnel: { from: 'woods' } }), c = world('woods', [ALL], { tunnel: { from: 'valtheris' } }); expect(b.mem.level).toBe(a.mem.level + 1); expect(c.mem.level).toBe(a.mem.level + 1); expect(c.state.run.through).toBe(true); expect(a.state.run.through).toBeUndefined(); });
});
it('Segen, Tränke, Leben und Laufwirkungen kommen mit', () => {
  const w = world('woods'), a = w.players[0]!, id = Boons.all()[0]!.id; w.state.run.boons[a.id] = [{ id, rank: 2 }]; runEffect(w, a, 'w_vigor', 0.1); const life = a.stats.maxHp; a.hp = life * 0.7; a.potions = 6; a.mem.softSoles = 0.5; const c = JSON.parse(JSON.stringify(takeCarry(w, a)));
  const n = world('valtheris', [ALL], { tunnel: { from: 'woods' } }), b = n.players[0]!; giveCarry(n, b, c); expect(n.state.run.boons[b.id]).toEqual([{ id, rank: 2 }]); expect(b.stats.maxHp).toBeCloseTo(life, 0); expect(b.hp / b.stats.maxHp).toBeCloseTo(0.7, 2); expect(b.potions).toBe(6); expect(b.mem.softSoles).toBe(0.5);
  a.downed = true; expect(takeCarry(w, a).hp).toBe(0.4);
});
describe('in der gemeinsamen Mission', () => {
  beforeEach(() => usePace(false)); afterEach(() => usePace());
  it('verbucht den ersten Lauf für alle und beginnt sofort den zweiten mit denselben Leuten', async () => {
    const s = serve(), { l, w, m } = await s.party('guardian', 'shade'); for (const p of w.players) { w.lootOf(p.id).xp = 150; w.state.run.boons[p.id] = [{ id: Boons.all()[0]!.id, rank: 1 }]; p.potions = 5; }
    w.state.run.bossDown = true; w.state.run.onward = 'valtheris'; w.endRun(true); await s.run(8); const n = l[0]!.mission!, v = n.world.world; expect(n).not.toBe(m); expect(s.list.count).toBe(1); expect(s.ended).toEqual([m]); expect(v.state.spec).toMatchObject({ regionId: 'valtheris', tunnel: { from: 'woods' } }); expect(v.players).toHaveLength(2);
    for (const p of l) { expect(p.mission).toBe(n); expect(v.state.run.boons[p.actor.id]).toHaveLength(1); expect(p.actor.potions).toBe(5); expect(p.all('booked')[0]!.receipt.summary.xpGained).toBeGreaterThan(0); expect(p.last('start')!.spec.tunnel).toEqual({ from: 'woods' }); expect(p.last('stay')).toBeUndefined(); }
    v.endRun(true); await s.run(8); expect(s.list.count).toBe(0); for (const p of l) { expect(p.all('booked')).toHaveLength(2); expect(p.profile.characters[0]!.stats.runs).toBe(2); } expect([s.open, s.errors]).toEqual([0, []]);
  });
  it('wer gerade getrennt ist, reist mit und findet drüben seinen Platz; wer vorher ging, bleibt daheim', async () => {
    const s = serve(), { l: [a, b, c], w } = await s.party('guardian', 'shade', 'arcanist'); w.state.run.bossDown = true; w.state.run.onward = 'valtheris'; w.endRun(true); b!.drop(); c!.send({ t: 'leave' }); await s.run(8);
    expect(a!.mission!.members).toEqual([a!.account.id, b!.account.id]); expect(c!.mission).toBeNull(); b!.back(); await s.run(0.5); expect(b!.last('start')!.spec.regionId).toBe('valtheris'); expect(s.errors).toEqual([]);
  });
  it('geht es nicht weiter, sagt der Server es, und alle zeigen ihre Auswertung', async () => {
    for (const block of ['voll', 'Erneuerung', 'Karte'] as const) {
      const s = serve(), { l, w } = await s.party('guardian', 'shade'); w.state.run.bossDown = true; w.state.run.onward = 'valtheris'; w.endRun(true);
      if (block === 'voll') { const { hero } = s.backend; s.backend.hero = async (...x: Parameters<typeof hero>) => { const h = await hero.apply(s.backend, x); return typeof h === 'string' || x[0] !== l[1]!.account.id ? h : { ...h, gear: { ...h.gear, all: Array.from({ length: 500 }, (_, i) => `g${i}:x`) } }; }; } else if (block === 'Erneuerung') s.state.draining = true; else s.backend.map = async () => { throw new Error('kaputt'); };
      await s.run(8); expect(s.list.count, block).toBe(0); for (const p of l) { expect(p.last('stay'), block).toBeTruthy(); expect(p.all('booked'), block).toHaveLength(1); } expect(s.open, block).toBe(0);
    }
  });
  it('wer geht und wiederkommt, zählt nur Glocken, die seitdem läuteten', async () => {
    const s = serve(), { l: [a], m, w } = await s.party('guardian'), b = await s.player('shade'), bells = () => b.profile.story.flags.n_bells ?? 0; w.state.run.bells = 5;
    for (let i = 0; i < 2; i++) { m.join(b.who(), a!.account.id); await s.run(1); b.send({ t: 'leave' }); await settle(); } expect(bells()).toBe(0); m.join(b.who(), a!.account.id); await s.run(1); w.state.run.bells = 7; b.send({ t: 'leave' }); await settle(); expect(bells()).toBe(2);
  });
  it('nach einer Niederlage geht es immer heim', async () => { const s = serve(), { l, w } = await s.party('guardian', 'shade'); w.state.run.onward = 'valtheris'; w.endRun(false); await s.run(8); expect(s.list.count).toBe(0); expect(l[0]!.last('stay')).toBeUndefined(); });
});
describe('Jemand kommt dazu, während einer allein durch die Unterstadt geht', () => {
  const move = (w: World, forge?: (h: any) => void) => { const a = w.players[0]!, raw = JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 1, openRun: 'r', ...giveHandover(w, a.id) })); forge?.(raw); const h = readHandover(raw) as Handover, n = new World({ ...w.state.spec }, w.map), b = n.addPlayer(structuredClone(a.setup!)); takeHandover(n, b, h, { repair: repairItem, known: new Set() }); for (let k = 0; k < 5; k++) n.step(); return { h, n, b }; };
  it('Glocken und Filzsohlen ziehen mit um, Erfundenes nicht', () => {
    const w = world('undercity'); w.state.time = w.state.run.time = 200; w.step(); ringChime(w, w.state.interactables.find((i) => i.kind === 'chime')!); expect(move(w).n.state.run.bells).toBe(1); expect(move(w, (h) => { h.world.mem.stages = { noise: { bells: 9999, soles: true } }; })).toMatchObject({ n: { state: { run: { bells: 69 } } }, b: { mem: {} } }); expect(move(w, (h) => { h.world.mem.stages = { noise: { soles: true } }; }).b.mem.softSoles).toBeUndefined();
  });
  it('das zweite Gebiet bleibt das zweite: Level, Segen und Tränke gelten weiter', () => {
    const w = world('valtheris', [ALL], { tunnel: { from: 'woods' } }), a = w.players[0]!, l = Boons.all().filter((b) => !b.classId).slice(0, 12); w.state.run.boons[a.id] = l.map((b) => ({ id: b.id, rank: 1 })); a.potions = 8; a.mem.softSoles = 0.5; const { h, n, b } = move(w);
    expect(h.spec.tunnel).toBe('woods'); expect(n.state.run.boons[b.id]).toHaveLength(12); expect(b.potions).toBe(8); expect(b.mem.softSoles).toBe(0.5); expect(n.mem.level).toBe(w.mem.level); expect(onward(n)).toEqual([]);
  });
  it('der Server glaubt den Gang nur, wenn beide Bosse und Osric besiegt sind und die Gebiete verbunden sind', () => {
    expect(mayPass(ALL, 'woods', 'valtheris')).toBe(true); expect(mayPass(ALL, 'woods', 'citadel')).toBe(false); for (const f of ['boss_councilman', 'boss_hollow_stag', 'boss_fallen_guardian']) expect(mayPass(ALL.filter((x) => x !== f), 'woods', 'valtheris'), f).toBe(false);
  });
});
