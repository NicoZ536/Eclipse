import { beforeAll, describe, expect, it } from 'vitest';
import type { Actor } from '../src/contracts/sim';
import type { World } from '../src/sim/World';
import { arenaWorld, fight, hero, type FightResult } from './ai.bot';
import { input, run } from './helpers';
import { currentOrder } from '../src/sim/ai/orders';
import { stagger } from '../src/sim/combat/damage';
import { crossTide, drown, gapFor, mirrors, surge, tide } from '../src/sim/ai/bosses/drowned_oracle';
import { dist } from '../src/core/math';

const MOVES = ['do_tears', 'do_lash', 'do_geysers', 'do_tide', 'do_crosstide', 'do_undertow', 'do_fade', 'do_mirrors', 'do_drown', 'do_gaze', 'do_echo'];
/** Zähe Helden, ruhendes Orakel: Zufallsangriffe sind gesperrt, nur Mechaniken laufen. */
function duel(phase = 1, companion = true, seed = 5) {
  const w = arenaWorld({ region: 'sanctum', seed }), p = hero(w, 'guardian', 11), c = companion ? w.addCompanion(p.id, 'c_healer', 11) : null, b = w.spawnEnemy('drowned_oracle', 40, 31, { level: 11 });
  for (const h of c ? [p, c] : [p]) h.stats.maxHp = h.hp = 1e5; b.stats.maxHp = b.hp = 1e6; run(w, 3); b.mem.next = 1e9;
  for (let k = 2; k <= phase; k++) { b.hp = b.stats.maxHp * (k === 2 ? 0.6 : 0.3); run(w, 3.4); b.mem.next = 1e9; }
  return { w, p, c, b };
}
/** Läuft wie ein aufmerksamer Spieler zum nächsten sicheren Punkt und zählt eigene Treffer. */
function walk(w: World, p: Actor, sec: number, stay = false): number {
  let hits = 0;
  for (let i = 0; i < sec * 60; i++) {
    const q = [...(currentOrder(w)?.points ?? [])].sort((x, y) => dist(x.x, x.z, p.x, p.z) - dist(y.x, y.z, p.x, p.z))[0], d = q ? dist(q.x, q.z, p.x, p.z) : 0;
    input(w, p.id, !stay && q && d > 0.3 ? { mx: (q.x - p.x) / d, mz: (q.z - p.z) / d } : {}); for (const b of w.state.actors) if (b.boss) b.mem.next = 1e9;
    w.step(); for (const e of w.drain()) if (e.type === 'hit' && e.dstId === p.id && !e.dot) hits++;
  }
  return hits;
}
const until = (w: World, sec: number, ok: () => boolean) => { for (let t = 0; t < sec && !ok(); t += 0.05) run(w, 0.05); return ok(); };

describe('Boss: Das Ertrunkene Orakel', () => {
  const fights: FightResult[] = [], ORDER = ['guardian', 'shade', 'arcanist', 'soulcaller'] as const; // je Klasse zwei Kämpfe: i und i + 4
  beforeAll(() => {
    const o = { region: 'sanctum', boss: true } as const;
    fights.push(fight({ ...o, cls: 'guardian', companion: 'c_arcanist', seed: 1 }), fight({ ...o, cls: 'shade', companion: 'c_hunter', seed: 2 }), fight({ ...o, cls: 'arcanist', companion: 'c_guardian', seed: 2 }), fight({ ...o, cls: 'soulcaller', companion: 'c_hunter', seed: 3 }));
    for (const [i, companion] of (['c_healer', 'c_guardian', 'c_healer', 'c_healer'] as const).entries()) fights.push(fight({ ...o, cls: ORDER[i]!, companion, seed: 11 + i }));
  }, 120000);

  it('fällt gegen alle Klassen in 2–4 Minuten, durchläuft alle Phasen und kostet Tränke', () => {
    // Ein einzelner Kampf darf verloren gehen, keine Klasse aber beide
    expect(fights.filter((f) => f.won).length).toBeGreaterThanOrEqual(7); ORDER.forEach((cls, i) => expect(fights[i]!.won || fights[i + 4]!.won, cls).toBe(true));
    for (const f of fights.filter((x) => x.won)) { expect(f.phases).toEqual([2, 3]); expect(f.time).toBeGreaterThan(90); expect(f.time).toBeLessThan(280); expect(f.events.some((e) => e.type === 'bossIntro' && e.bossId === 'drowned_oracle')).toBe(true); }
    // Tränke verteilen sich ungleich (Wächter und Schatten oft alle drei, Beschwörer selten einen): Es zählt die Summe über acht Kämpfe
    expect(fights.reduce((n, f) => n + f.w.players[0]!.setup!.potions - f.w.players[0]!.potions, 0)).toBeGreaterThanOrEqual(6);
  });
  it('setzt jede Fähigkeit wirklich ein', () => { for (const id of MOVES) expect(fights.reduce((s, f) => s + (f.casts.get(id) ?? 0), 0), id).toBeGreaterThan(0); });
  it('hinterlässt nach dem Tod keine Zonen, Abbilder oder Finsternis', () => {
    for (const { w } of fights.filter((f) => f.won)) { run(w, 1 / 60); const id = w.state.actors.find((a) => a.boss)!.id; expect(w.state.zones.filter((z) => z.ownerId === id)).toHaveLength(0); expect(w.state.actors.some((a) => a.defId === 'mirror_image' && !a.dead)).toBe(false); expect(w.state.mood.arena).toBe(0); expect(w.state.mood.eclipse).toBe(0); expect(currentOrder(w)).toBeNull(); }
  });
  it('räumt auch auf, wenn es mitten in den Spiegelbildern stirbt', () => {
    const { w, p, b } = duel(2); expect(until(w, 8, () => b.mem.images?.length > 0)).toBe(true); w.damage(p, b, { amount: 1e8, flat: true, element: 'physical' }); expect(b.dead).toBe(true); run(w, 0.05);
    expect(w.state.actors.some((a) => a.defId === 'mirror_image' && !a.dead)).toBe(false); expect(w.state.zones.some((z) => z.ownerId === b.id)).toBe(false); expect(w.state.mood.arena).toBe(0);
  });
  it('läuft bei gleichen Startwerten gleich ab', () => { const f = fight({ region: 'sanctum', boss: true, cls: 'shade', companion: 'c_hunter', seed: 2 }), g = fights[1]!; expect(f.time).toBe(g.time); expect([...f.casts]).toEqual([...g.casts]); expect(JSON.stringify(f.events)).toBe(JSON.stringify(g.events)); });
  it('ist auch ganz allein zu schlagen, wenn die Ausrüstung stimmt', () => { const f = fight({ region: 'sanctum', boss: true, cls: 'guardian', companion: null, seed: 2, boost: 1.5 }); expect(f.won).toBe(true); expect(f.phases).toEqual([2, 3]); });

  it('Flutwelle: trifft außerhalb der Lücke genau einmal, stößt fort und durchnässt', () => {
    const { w, p, b } = duel(1, false); p.x = 40; p.z = 41; p.kx = p.kz = 0; tide(w, b, { d: 0, g: 5 }); const from = w.state.time, x = p.x; const ev = run(w, 1.15); expect(ev.some((e) => e.type === 'hit' && e.dstId === p.id)).toBe(false);
    const z = p.z; let hits = 0; for (let i = 0; i < 60 * 5; i++) { w.step(); hits += w.drain().filter((e) => e.type === 'hit' && e.dstId === p.id && !e.dot).length; if (hits === 1 && w.state.time - from < 9) expect(w.has(p, 'wet')).toBe(true); }
    expect(hits).toBe(1); expect(p.z).toBeGreaterThan(z + 1); expect(Math.abs(p.x - x)).toBeLessThan(1); expect(w.state.zones.some((q) => q.tags.includes('tide'))).toBe(false);
  });
  it('Flutwellen: die Lücken sind zu Fuß erreichbar, einzeln und gegenläufig, auch allein', () => {
    let tides = 0, idle = 0;
    for (let seed = 1; seed <= 6; seed++) { const { w, p, b } = duel(1, seed % 2 === 0, seed); for (let k = 0; k < 2; k++) { const d = w.rng.range(0, 6.28); if (k) crossTide(w, b, d); else tide(w, b, { d, g: gapFor(w, b, d, 5) }); expect(Math.min(...w.state.zones.filter((z) => z.look === 'tidal_wave').map((z) => z.arm))).toBeGreaterThanOrEqual(1.2); tides += walk(w, p, 9); const e = d + 2; crossTide(w, b, e); idle += walk(w, p, 9, true); } }
    expect(tides).toBe(0); expect(idle).toBeGreaterThan(5);
  });
  it('hält seinen Zustand JSON-fähig', () => { const { w, b } = duel(3); expect(until(w, 8, () => (b.mem.tides?.length ?? 0) > 1)).toBe(true); const { fx: _fx, ...m } = b.mem; expect(JSON.parse(JSON.stringify(m)).tides).toEqual(m.tides); });
  it('Spiegelbilder schützen das Orakel; sind alle zerschlagen, steht es offen', () => {
    const { w, p, b } = duel(2), hit = () => w.damage(p, b, { amount: 100, flat: true, element: 'arcane', canCrit: false }); expect(until(w, 8, () => b.mem.images?.length > 0)).toBe(true); run(w, 0.1);
    const im = w.state.actors.filter((a) => a.defId === 'mirror_image'); expect(im).toHaveLength(3); expect(hit()).toBeLessThan(40);
    for (const a of im) w.damage(p, a, { amount: 1e5, flat: true, element: 'physical' }); run(w, 0.1); expect(w.state.zones.filter((z) => z.look === 'mirror_burst')).toHaveLength(3); expect(b.action?.id).toBe('stagger'); expect(b.shield).toBe(0); expect(hit()).toBeGreaterThan(115);
  });
  it('verschonte Spiegelbilder kehren als Schild zurück', () => {
    const { w, b } = duel(2, false); expect(until(w, 8, () => b.mem.images?.length > 0)).toBe(true); expect(b.mem.images).toHaveLength(2); for (const a of w.state.actors) if (a.defId === 'mirror_image') a.mem.life = 0.5;
    run(w, 0.7); expect(b.mem.images).toHaveLength(0); expect(b.shield).toBeGreaterThan(b.stats.maxHp * 0.05); expect(b.action?.id).not.toBe('stagger');
  });
  it('Ertränkte Stille: wer eine Luftblase erreicht, bleibt trocken und bricht den Zauber', () => {
    for (const companion of [true, false]) { const { w, p, b } = duel(1, companion); drown(w, b); expect(w.state.zones.filter((z) => z.look === 'safe_bubble').length).toBe(companion ? 3 : 2); expect(walk(w, p, 3.8)).toBe(0); expect(p.hp).toBeGreaterThan(p.stats.maxHp * 0.95); expect(b.action?.id).toBe('stagger'); run(w, 1.5); expect(w.state.zones.some((z) => z.ownerId === b.id)).toBe(false); }
  });
  it('Ertränkte Stille: wer draußen bleibt, verliert viel, aber nie alles', () => {
    const { w, p, b } = duel(1, false); drown(w, b); p.x = 40; p.z = 35; const hp = p.hp; expect(walk(w, p, 3.8, true)).toBe(1); const lost = (hp - p.hp) / p.stats.maxHp; expect(lost).toBeGreaterThan(0.3); expect(lost).toBeLessThan(0.55); expect(b.action?.id).not.toBe('stagger'); expect(w.has(p, 'silence')).toBe(true);
  });
  it('Blick: Mitlaufen zwischen den Strahlen schützt, Stehenbleiben nicht', () => {
    let near = 0, still = 0;
    for (let seed = 1; seed <= 4; seed++) for (const stay of [false, true]) {
      const { w, p, b } = duel(3, false, seed); expect(until(w, 4, () => b.action?.id === 'do_gaze')).toBe(true); const beams = w.state.zones.filter((z) => z.look === 'gaze_beam'), r0 = beams[0]!.rot; expect(beams).toHaveLength(2); expect(beams[0]!.arm).toBeGreaterThanOrEqual(1.2);
      const h = walk(w, p, 13, stay); if (stay) still += h; else near += h; expect(Math.abs(beams[0]!.rot - r0)).toBeGreaterThan(3); expect(w.state.zones.some((z) => z.look === 'gaze_beam' || z.tags.includes('tide'))).toBe(false); expect(b.mem.beams).toBeUndefined();
    }
    expect(near).toBeLessThanOrEqual(1); expect(still).toBeGreaterThan(near + 6);
  });

  it('Flutwelle: auch wer weit vom Partner entfernt steht, erreicht die Gasse in jeder Arenagröße', () => {
    for (const r of [11, 17]) for (let seed = 1; seed <= 4; seed++) {
      const w = arenaWorld({ region: 'sanctum', seed, r }), hs = [hero(w, 'guardian', 11), hero(w, 'arcanist', 11)], b = w.spawnEnemy('drowned_oracle', 40, 31, { level: 11 }), d = w.rng.range(0, 6.28); for (const h of hs) { h.stats.maxHp = h.hp = 1e5; h.stats.moveSpeed = 5; } run(w, 3); b.mem.next = 1e9;
      hs.forEach((h, i) => { h.x = 40 + Math.cos(d) * (i ? 1 : -1) * (r - 0.8); h.z = 35 - Math.sin(d) * (i ? 1 : -1) * (r - 0.8); }); if (seed % 2) surge(w, b, d); else crossTide(w, b, d); let hits = 0;
      for (let t = 0; t < 60 * 10; t++) { for (const h of hs) { const q = [...(currentOrder(w)?.points ?? [])].sort((x, y) => dist(x.x, x.z, h.x, h.z) - dist(y.x, y.z, h.x, h.z))[0], k = q ? dist(q.x, q.z, h.x, h.z) : 0; input(w, h.id, t > 20 && q && k > 0.3 ? { mx: (q.x - h.x) / k, mz: (q.z - h.z) / k } : {}); } w.step(); hits += w.drain().filter((e) => e.type === 'hit' && !e.dot && hs.some((h) => h.id === e.dstId)).length; }
      expect(hits, `r ${r}, Startwert ${seed}`).toBe(0);
    }
  });
  it('Unterströmung: Aus dem Nahkampf entkommt man auch ohne Rolle', () => {
    const { w, p, b } = duel(2, false); expect(until(w, 12, () => b.mem.images?.length > 0)).toBe(true); for (const a of w.state.actors) if (a.defId === 'mirror_image') a.dead = true; run(w, 7); b.mem.ev_omen = 1e9; expect(until(w, 5, () => !b.action)).toBe(true); w.state.zones = []; w.state.projectiles = []; p.stats.moveSpeed = 5; p.hp = p.stats.maxHp; b.x = 40; b.z = 35; p.x = 40; p.z = 37; b.mem.queue = ['do_undertow']; run(w, 0.05); expect(b.action?.id).toBe('do_undertow');
    let hits = 0; for (let i = 0; i < 110; i++) { input(w, p.id, i > 20 ? { mz: 1 } : {}); w.step(); hits += w.drain().filter((e) => e.type === 'hit' && e.dstId === p.id && !e.dot).length; } expect(hits).toBe(0);
  });
  it('Taumeln schiebt die Spiegelbilder nur auf', () => {
    const { w, b } = duel(2, false); expect(until(w, 8, () => b.action?.id === 'do_mirrors')).toBe(true); stagger(w, b); run(w, 0.5); expect(b.mem.images ?? []).toHaveLength(0); expect(until(w, 5, () => b.mem.images?.length === 2)).toBe(true);
  });
  it('Taumeln beendet den Blick und löscht die Strahlen', () => { const { w, b } = duel(3, false); expect(until(w, 4, () => b.action?.id === 'do_gaze')).toBe(true); run(w, 3); stagger(w, b); run(w, 0.05); expect(w.state.zones.some((z) => z.look === 'gaze_beam')).toBe(false); expect(b.mem.beams).toBeUndefined(); });
  it('Ertränkte Stille belohnt nur, wer wirklich in einer Blase steht, und trifft niemanden vor der Arena', () => {
    const a = duel(1, false); drown(a.w, a.b); a.w.damage(a.b, a.p, { amount: 1e9, flat: true, element: 'ice' }); a.w.state.run.phase = 'active'; run(a.w, 4); expect(a.b.action?.id).not.toBe('stagger');
    const { w, p, b } = duel(1, false), hp = p.hp; drown(w, b); for (let i = 0; i < 230; i++) { p.x = 40; p.z = 35 + 14 + 8; w.step(); } expect(p.hp).toBeGreaterThan(hp * 0.99); expect(b.action?.id).not.toBe('stagger');
  });
  it('Unsichtbare werden nicht verfolgt', () => {
    const { w, p, b } = duel(2, false); expect(until(w, 8, () => b.mem.images?.length > 0)).toBe(true); run(w, 0.5); w.state.projectiles = []; w.status(p, 'invisible', 8); const ev = run(w, 6); expect(ev.some((e) => e.type === 'cast' && e.ability === 'do_echo' && e.phase === 'windup')).toBe(false); expect(w.state.projectiles.some((q) => q.targetId === p.id)).toBe(false);
  });
  it('Abbilder sind auf jedem Schwierigkeitsgrad gleich zerbrechlich', () => {
    for (const difficulty of ['wanderer', 'eclipse'] as const) { const w = arenaWorld({ region: 'sanctum', difficulty }); hero(w, 'guardian', 11); const b = w.spawnEnemy('drowned_oracle', 40, 31, { level: 11 }); mirrors(w, b); const im = w.state.actors.filter((a) => a.defId === 'mirror_image'); expect(im).toHaveLength(2); for (const a of im) expect(a.stats.maxHp / b.stats.maxHp).toBeCloseTo(0.011, 3); }
  });
});
