/** Regel im Land im Morgen: helle Plätze, Heilung, geschwächte und ruhende Verlorene, steigende Sonne. */
import { describe, expect, it } from 'vitest';
import './helpers';
import type { Actor, Interactable } from '../src/contracts/sim';
import { attachPassives } from '../src/sim/ai/passives';
import { InteractableHandlers } from '../src/sim/registry';
import { BEAM_W, HEAL, POOL, REST, covers, isLit, setCover, updateLight } from '../src/sim/world/light';
import { arenaWorld, hero } from './ai.bot';

function stage() {
  const w = arenaWorld({ region: 'morningland', seed: 4, r: 17 }), p = hero(w, 'guardian', 20); w.state.interactables = [];
  const add = (kind: 'sun_cloth' | 'sun_shutter', x: number, z: number, rot = 0) => w.addInteractable({ kind, x, z, rot, radius: 0.9, state: 0, prompt: 'auf', hold: 0.8, roomId: 0, data: {} });
  const foe = (x: number, z: number, o: Partial<Actor> = {}) => { const e = w.spawnEnemy('veil_walker', x, z, { level: 20, roomId: 0 }); e.mem.alert = true; Object.assign(e, o); attachPassives(w, e); return e; };
  /** Regel allein, ohne dass jemand läuft oder zuschlägt */ const rule = (sec: number) => { for (let i = 0; i < sec * 60; i++) { w.state.tick++; w.state.run.time += 1 / 60; updateLight(w, 1 / 60); } };
  return { w, p, add, foe, rule, use: (i: Interactable) => InteractableHandlers.get(i.kind).use(w, i, p) };
}
const at = (a: Actor, x: number, z: number) => { a.x = a.px = x; a.z = a.pz = z; };

describe('Licht und Schatten', () => {
  it('ein Tuch macht einen Kreis hell, ein Laden einen Streifen in seine Richtung', () => {
    const { w, add, use } = stage(), c = add('sun_cloth', 40, 40), s = add('sun_shutter', 30, 30, Math.PI / 2); expect(isLit(w, 40, 40)).toBe(false); use(c); use(s); expect(w.state.run.opened).toBe(2);
    expect(isLit(w, 40, 40 + POOL[0] - 0.1)).toBe(true); expect(isLit(w, 40, 40 + POOL[0] + 0.3)).toBe(false); expect(isLit(w, 40, 30)).toBe(true); expect(isLit(w, 25, 30)).toBe(false); expect(isLit(w, 36, 30 + BEAM_W / 2 + 0.3)).toBe(false); expect(InteractableHandlers.get('sun_cloth').canUse!(w, c, w.players[0]!)).toBe(false);
  });
  it('heilt Helden nur im Licht', () => {
    const { w, p, add, rule, use } = stage(); use(add('sun_cloth', 40, 40)); p.hp = p.stats.maxHp / 2; at(p, 60, 60); rule(1); expect(p.hp).toBe(p.stats.maxHp / 2); expect(w.has(p, 'daylit')).toBe(false); at(p, 40, 40); rule(1); expect(p.hp / p.stats.maxHp).toBeCloseTo(0.5 + HEAL, 3); expect(w.has(p, 'daylit')).toBe(true);
  });
  it('schwächt Verlorene im Licht und stärkt sie im Schatten desselben Raums', () => {
    const { w, p, add, foe, rule, use } = stage(), c = add('sun_cloth', 40, 40), a = foe(40, 40), b = foe(52, 40), strike = (e: Actor) => { let n = 0; for (let i = 0; i < 60; i++) { e.hp = e.stats.maxHp; const from = e.hp; w.damage(p, e, { amount: 1, element: 'physical', canCrit: false }); n += from - e.hp; } return n; };
    rule(0.2); expect(w.has(a, 'shaded')).toBe(true); use(c); rule(0.2); expect(w.has(a, 'sunstruck')).toBe(true); expect(w.has(a, 'shaded')).toBe(false); expect(w.has(b, 'shaded')).toBe(true); expect(strike(a) / strike(b)).toBeGreaterThan(1.3); expect(strike(a) / strike(b)).toBeLessThan(1.65);
  });
  it('gewöhnliche Verlorene legen sich im Licht zur Ruhe, Eliten, Verhüllte und Bosse nicht', () => {
    const { w, add, foe, rule, use } = stage(); use(add('sun_cloth', 40, 40)); const low = (e: Actor) => { e.hp = e.stats.maxHp * (REST - 0.02); return e; }, a = low(foe(40, 40)), elite = low(foe(41, 40, { elite: ['swift'] })), veiled = low(foe(39, 40)), boss = low(w.spawnEnemy('cloth_weaver', 40, 41, { level: 20, roomId: 0 })), dark = low(foe(55, 40)); veiled.mem.veiled = true;
    w.drain(); rule(0.2); expect([a, elite, veiled, boss, dark].map((e) => e.dead)).toEqual([true, false, false, false, false]); expect(w.state.run.rested).toBe(1); const ev = w.drain(); expect(ev.some((e) => e.type === 'fx' && e.fx === 'laid_to_rest')).toBe(true); expect(ev.some((e) => e.type === 'death' && e.actorId === a.id)).toBe(true);
  });
  it('die Sonne steigt mit der Zeit und mit jedem offenen Platz, helle Plätze wachsen und sie sinkt nie', () => {
    const { w, add, rule, use } = stage(), a = add('sun_cloth', 40, 40), b = add('sun_cloth', 50, 50); rule(1); const dawn = w.state.run.sun!; use(a); rule(1); const half = w.state.run.sun!; expect(half).toBeGreaterThan(dawn + 0.2); const r = (w.state.zones.find((z) => z.mem.cover === a.id)!.shape as { r: number }).r; expect(r).toBeGreaterThan(POOL[0] + 0.5);
    use(b); w.state.run.time = 700; rule(1); expect(w.state.run.sun).toBe(1); setCover(w, a, false); rule(1); expect(w.state.run.sun).toBe(1); expect(isLit(w, 40, 40)).toBe(false); expect(a.state).toBe(0); expect(a.prompt).toBe('Tuch herunterreißen');
  });
  it('ist im Netz sichtbar: heller Platz und Zustände stehen im Zustand der Welt', () => { const { w, p, add, rule, use } = stage(); use(add('sun_cloth', p.x, p.z)); rule(0.2); const s = JSON.parse(JSON.stringify(w.state)); expect(s.zones.some((z: { tags: string[] }) => z.tags.includes('daylight'))).toBe(true); expect(covers(w)).toHaveLength(1); });
  it('wer im Licht an einem Schlag fällt, zählt einmal als zur Ruhe gelegt; im Dunkeln nicht', () => {
    const { w, p, add, foe, rule, use } = stage(), slay = (e: Actor) => w.damage(p, e, { amount: 1e9, flat: true, element: 'physical' }); use(add('sun_cloth', 40, 40)); const a = foe(40, 40), b = foe(41, 40), dark = foe(56, 40), elite = foe(39, 40, { elite: ['swift'] });
    rule(0.2); for (const e of [a, b, dark, elite]) { e.shield = 0; slay(e); } rule(0.2); expect([a, b, dark, elite].every((e) => e.dead)).toBe(true); expect(w.state.run.rested).toBe(2);
  });
});
