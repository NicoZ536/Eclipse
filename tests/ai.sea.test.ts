/** Die sieben Gegner des Nebelmeers: was jeder besonders macht. */
import { describe, expect, it } from 'vitest';
import type { Actor } from '../src/contracts/sim';
import type { EnemyId } from '../src/contracts/ids';
import type { World } from '../src/sim/World';
import { SHELL_ARC, STUCK } from '../src/data/enemies/mistsea';
import { Enemies } from '../src/sim/registry';
import { dist } from '../src/core/math';
import { arenaWorld, drive, hero } from './ai.bot';
import { run } from './helpers';

const FOES: EnemyId[] = ['wreck_sailor', 'shell_crab', 'storm_gull', 'anchor_hauler', 'fog_singer', 'lure_fisher', 'creek_eel'];
const world = (seed = 3) => arenaWorld({ region: 'mistsea', seed, r: 16 });
const tough = (a: Actor) => { a.stats.maxHp = a.hp = 1e6; return a; };
const put = (a: Actor, x: number, z: number) => { a.x = a.px = x; a.z = a.pz = z; a.vx = a.vz = a.kx = a.kz = 0; };
const foe = (w: World, id: EnemyId, x: number, z: number) => { const a = tough(w.spawnEnemy(id, x, z, { level: 28 })); a.mem.alert = true; return a; };

describe('Gegner im Nebelmeer', () => {
  it.each(FOES)('%s benutzt alle seine Angriffe und trifft', (id) => {
    const used = new Set<string>(); let hurt = 0; for (let s = 1; s <= 4 && (used.size < Enemies.get(id).abilities.length || !hurt); s++) {
      const w = world(s), p = tough(hero(w, 'guardian', 28)); put(p, 40, 40); for (let k = 0; k < (id === 'anchor_hauler' || id === 'shell_crab' ? 1 : 3); k++) foe(w, id, 36 + k * 4, 28); if (id === 'fog_singer') { const m = foe(w, 'wreck_sailor', 38, 30); m.hp *= 0.4; }
      for (let i = 0; i < 60 * 70; i++) { if (i % 300 < 170) drive(w, p, { seed: s, alert: 0.4 }); else w.inputs.delete(p.id); w.step(); for (const e of w.drain()) { if (e.type === 'cast' && Enemies.get(id).abilities.includes(e.ability)) used.add(e.ability); if (e.type === 'hit' && e.dstId === p.id) hurt++; } }
    }
    expect([...used].sort()).toEqual([...Enemies.get(id).abilities].sort()); expect(hurt).toBeGreaterThan(0);
  });
  it('Panzerkrabbe: von vorn prallt das meiste ab, von hinten nicht', () => {
    const w = world(), p = tough(hero(w, 'guardian', 28)), c = foe(w, 'shell_crab', 40, 30); put(p, 40, 37); run(w, 0.5); const hit = (dir: number) => { c.action = null; c.facing = 0; put(p, 40 + Math.sin(dir) * 3, 30 + Math.cos(dir) * 3); const hp = c.hp; w.damage(p, c, { amount: 500, flat: true, element: 'physical', dot: true }); return hp - c.hp; };
    expect(hit(0)).toBeLessThan(hit(Math.PI) * 0.5); expect(hit(SHELL_ARC + 0.2)).toBe(hit(Math.PI));
  });
  it('Ankerträger: Der Anker steckt fest, solange ist er verwundbar, dann reißt er ihn zurück', () => {
    const w = world(), p = tough(hero(w, 'guardian', 28)), a = foe(w, 'anchor_hauler', 40, 26); let threw = 0, drag = 0; for (let i = 0; i < 60 * 25 && !drag; i++) { put(p, 40, 33.5); w.step(); for (const e of w.drain()) if (e.type === 'cast' && e.phase === 'active') { if (e.ability === 'ah_throw') { threw = w.state.time; expect(w.has(a, 'vulnerable')).toBe(true); } if (e.ability === 'ah_drag') drag = w.state.time; } }
    expect(threw).toBeGreaterThan(0); expect(drag - threw).toBeGreaterThan(STUCK * 0.9); expect(drag - threw).toBeLessThan(STUCK + 2.5); expect(a.mem.anchor).toBeFalsy();
  });
  it('Nebelsängerin: Das Lied zieht heran und endet, wenn sie taumelt', () => {
    const w = world(), p = tough(hero(w, 'guardian', 28)), a = foe(w, 'fog_singer', 40, 27); put(p, 40, 34); let i = 0; for (; i < 900 && !(a.action?.id === 'fs_song' && a.action.phase === 'active'); i++) { put(p, 40, 34); w.step(); } expect(a.action?.id).toBe('fs_song'); const d = dist(p.x, p.z, a.x, a.z); run(w, 2); expect(dist(p.x, p.z, a.x, a.z)).toBeLessThan(d - 1); expect(w.state.zones.some((z) => z.look === 'fog_song')).toBe(true);
    a.action = null; run(w, 0.1); expect(w.state.zones.some((z) => z.look === 'fog_song')).toBe(false);
  });
  it('Prielaal: taucht nur bei Flut und bleibt nie im Boden stecken', () => {
    const w = world(), p = tough(hero(w, 'guardian', 28)), a = foe(w, 'creek_eel', 40, 30); let under = 0, dry = 0; for (let i = 0; i < 60 * 98; i++) { w.step(); if (a.mem.under) { if (w.state.time < 50) under++; else if (w.state.time > 51) dry++; } } expect(under).toBeGreaterThan(60); expect(dry).toBe(0); expect(a.y).toBeGreaterThan(-0.2); expect(w.has(a, 'invulnerable')).toBe(false); expect(p.hp).toBeLessThan(1e6);
  });
});
