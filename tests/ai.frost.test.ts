import { describe, expect, it } from 'vitest';
import type { Actor, SimEvent } from '../src/contracts/sim';
import type { EnemyId } from '../src/contracts/ids';
import { BTN } from '../src/contracts/sim';
import type { World } from '../src/sim/World';
import { Enemies } from '../src/sim/registry';
import { WARM, WARMTH, addCold, setBowl, stageOf } from '../src/sim/world/cold';
import { arenaWorld, hero } from './ai.bot';
import { input, run } from './helpers';

const FOES: EnemyId[] = ['rime_walker', 'ice_hound', 'snow_lurker', 'crown_archer', 'frost_weaver', 'warmth_thief', 'glacier'];
const world = (seed = 3) => arenaWorld({ region: 'frostcrown', seed, r: 16 });
const bowl = (w: World, x: number, z: number, lit = false) => { const i = w.addInteractable({ kind: 'firebowl', x, z, rot: 0, radius: 0.9, state: 0, prompt: 'Feuer entzünden', hold: 1, roomId: 0, data: {} }); if (lit) setBowl(w, i, true); return i; };
const each = (w: World, sec: number, fn: (ev: SimEvent[]) => void) => { for (let i = 0; i < sec * 60; i++) { w.step(); fn(w.drain()); } };
const tough = (a: Actor) => { a.stats.maxHp = a.hp = 1e6; return a; };

describe('Frostkrone: Kälte', () => {
  it('steigt fern vom Feuer in Stufen, bremst und tötet nicht', () => {
    const w = world(), p = hero(w, 'guardian', 19), max = p.stats.maxHp; const seen = new Set<number>();
    for (let i = 0; i < 65; i++) { run(w, 1); seen.add(stageOf(p)); } expect([...seen]).toEqual([0, 1, 2, 3, 4, 5]);
    run(w, 200); expect(p.hp).toBeGreaterThan(max * 0.34); expect(p.hp).toBeLessThan(max * 0.6); expect(p.downed).toBe(false);
  });
  it('schmilzt am Feuer und hinterlässt Wärme, die eine Weile hält', () => {
    const w = world(), p = hero(w, 'guardian', 19), i = bowl(w, p.x + 2, p.z); addCold(w, p, 100); expect(stageOf(p)).toBe(5); setBowl(w, i, true);
    run(w, 3.5); expect(stageOf(p)).toBe(0); expect(w.has(p, 'warm')).toBe(true); setBowl(w, i, false); run(w, WARM - 2); expect(stageOf(p)).toBe(0); expect(w.has(p, 'warm')).toBe(true); run(w, 16); expect(stageOf(p)).toBe(1);
  });
  it('eine Schale brennt nach dem Halten der Aktionstaste und lässt sich danach nicht noch einmal benutzen', () => {
    const w = world(), p = hero(w, 'guardian', 19), i = bowl(w, p.x + 1, p.z); input(w, p.id, { buttons: BTN.interact }); run(w, 0.6); expect(i.state).toBe(0); expect(i.progress).toBeGreaterThan(0.4); run(w, 0.8); expect(i.state).toBe(1); expect(i.prompt).toBe('');
  });
  it('gilt nur in der Frostkrone', () => { const w = arenaWorld({ region: 'woods' }), p = hero(w, 'guardian', 1); run(w, 40); expect(stageOf(p)).toBe(0); });
  it('wirkt für jeden Spieler einzeln, Begleiter frieren nicht', () => {
    const w = world(), p = hero(w, 'guardian', 19), q = hero(w, 'shade', 19), c = w.addCompanion(p.id, 'c_healer', 19); bowl(w, p.x, p.z, true); q.x += WARMTH + 5; run(w, 30); expect(stageOf(p)).toBe(0); expect(stageOf(q)).toBeGreaterThan(1); expect(stageOf(c)).toBe(0);
  });
});

describe('Frostkrone: Gegner', () => {
  it.each(FOES)('%s nutzt sein Arsenal und trifft einen reglosen Helden', (id) => {
    const seen = new Set<string>(); let hurt = 0;
    for (const n of [1, 3]) for (const seed of [3, 4]) {
      const w = world(seed), p = tough(hero(w, 'guardian', 19)), i = bowl(w, 40, 33, true), foes = Array.from({ length: n }, (_, k) => tough(w.spawnEnemy(id, 38 + k * 2, 36, { level: 19 }))); for (const f of foes) f.mem.alert = true; if (id === 'frost_weaver') tough(w.spawnEnemy('ice_hound', 42, 38, { level: 19 }));
      each(w, 45, (ev) => { for (const e of ev) { if (e.type === 'cast' && e.phase === 'active') seen.add(e.ability); if (e.type === 'hit' && e.dstId === p.id) hurt += e.amount; }
        if (w.state.tick % 600 === 0) setBowl(w, i, true); if (id === 'crown_archer' && w.state.tick % 400 === 0) { const s = w.freeSpot(foes[0]!.x + 1, foes[0]!.z, 0.45); p.x = s.x; p.z = s.z; } });
    }
    expect(hurt).toBeGreaterThan(0); for (const a of Enemies.get(id).abilities) expect([...seen], `${id} nutzt ${a}`).toContain(a);
  });
  it('Eispanzer: hält Treffer ab, schmilzt am Feuer und lässt den Träger verwundbar zurück', () => {
    const w = world(), p = tough(hero(w, 'guardian', 19)); p.x = 52; const a = w.spawnEnemy('rime_walker', 40, 30, { level: 19 }); run(w, 0.5); expect(a.shield).toBeGreaterThan(0); const hp = a.hp; w.damage(p, a, { amount: 5, flat: true, element: 'physical' }); expect(a.hp).toBe(hp);
    a.mem.next = 1e9; bowl(w, a.x, a.z, true); let open = false; each(w, 6, () => { a.x = a.px = 40; a.z = a.pz = 30; open ||= w.has(a, 'vulnerable'); }); expect(a.shield).toBe(0); expect(open).toBe(true);
  });
  it('Schneegräber: ist unter dem Schnee unverwundbar, kündigt sich an und bleibt nie stecken', () => {
    const w = world(), p = tough(hero(w, 'guardian', 19)), a = tough(w.spawnEnemy('snow_lurker', 40, 36, { level: 19 })); a.mem.alert = true; let under = 0, dives = 0, was = false;
    each(w, 60, () => { const down = a.y < -1.9; if (down) { under++; if (!was) dives++; if (a.mem.under) { expect(w.has(a, 'invulnerable')).toBe(true); expect(w.state.zones.some((z) => z.tags.includes('mound') && z.followId === a.id)).toBe(true); } } was = down; });
    expect(dives).toBeGreaterThan(2); expect(under / 60).toBeLessThan(30); void p;
    // Held verschwindet, während er gräbt
    each(w, 30, () => { if (a.mem.under) { p.x = p.px = 40; p.z = p.pz = 49; w.status(p, 'invisible', 12); } }); w.status(p, 'invisible', 12); run(w, 9); expect(a.y).toBe(0); expect(w.has(a, 'invulnerable')).toBe(false);
  });
  it('Frostweberin: löscht Feuer; wer sie ins Taumeln bringt, rettet es', () => {
    for (const save of [false, true]) { const w = world(), p = tough(hero(w, 'guardian', 19)); p.x = 50; const i = bowl(w, 40, 34, true), a = tough(w.spawnEnemy('frost_weaver', 40, 27, { level: 19 })); a.mem.alert = true; let out = false;
      each(w, 12, () => { if (save && a.action?.id === 'we_snuff' && a.action.t > 1) { w.damage(p, a, { amount: 1, flat: true, element: 'physical', poise: 500 }); } out ||= i.state === 0; }); expect(out).toBe(!save); }
  });
  it('Wärmedieb: treibt die Kälte hoch, sein Tod gibt die Wärme zurück', () => {
    const w = world(), p = tough(hero(w, 'guardian', 19)), a = w.spawnEnemy('warmth_thief', 40, 38, { level: 19 }); let most = 0; each(w, 14, () => { a.hp = a.stats.maxHp; most = Math.max(most, stageOf(p)); }); expect(most).toBeGreaterThanOrEqual(2);
    a.x = p.x + 1; a.z = p.z; w.damage(p, a, { amount: 1e7, flat: true, element: 'physical' }); run(w, 0.2); expect(stageOf(p)).toBe(0); expect(w.has(p, 'warm')).toBe(true);
  });
});
