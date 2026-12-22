import { describe, expect, it } from 'vitest';
import { arenaWorld, drive, fight, hero, type FightResult } from './ai.bot';
import { run } from './helpers';
import { Enemies } from '../src/sim/registry';
import { currentOrder } from '../src/sim/ai/orders';
import { solidAt } from '../src/sim/movement';
import { stagger } from '../src/sim/combat/damage';
import type { Actor } from '../src/contracts/sim';
import type { ClassId, DifficultyId } from '../src/contracts/ids';
import type { World } from '../src/sim/World';

const foeZones = (w: World) => w.state.zones.filter((z) => z.team === 'foes');
/** Arena mit Karhaz in der gewünschten Phase; Helden sind auf Wunsch praktisch unsterblich. */
function duel(phase: number, o: { companion?: boolean; hp?: number; seed?: number; cls?: ClassId; difficulty?: DifficultyId; carve?: (w: World) => void } = {}) {
  const w = arenaWorld({ region: 'ashlands', seed: o.seed, difficulty: o.difficulty }); o.carve?.(w); const p = hero(w, o.cls ?? 'guardian', 16), c = o.companion ? w.addCompanion(p.id, 'c_healer', 16) : null, b = w.spawnEnemy('ash_tyrant', 40, 31, { level: 16 });
  if (o.hp) for (const h of [p, c]) if (h) h.stats.maxHp = h.hp = o.hp;
  run(w, 3); if (phase > 1) { b.hp = b.stats.maxHp * 0.6; run(w, 3.4); } if (phase > 2) { b.hp = b.stats.maxHp * 0.3; run(w, 3.4); } return { w, p, c, b };
}
/** simuliert bis zur Bedingung, höchstens `max` Sekunden */
function until(w: World, max: number, ok: () => boolean, each?: () => void) { for (let i = 0; i < max * 60; i++) { if (ok()) return true; each?.(); w.step(); w.drain(); } return ok(); }
/** Räumt alles außer Karhaz und dem Helden ab. Ruft er kurz vor der Esse einen Glutteufel, zählten sonst dessen Hiebe und Brand als Lava. */
function alone(w: World, p: Actor, b: Actor) { w.state.actors = w.state.actors.filter((a) => a === p || a === b); w.state.zones = []; w.state.projectiles = []; p.statuses = []; }
const forging = (b: Actor) => b.action?.id === 'at_forge' && b.shield > 0;

describe('Boss: Karhaz, der Aschefürst', () => {
  const fights: FightResult[] = ([['guardian', 'c_healer'], ['shade', 'c_healer'], ['arcanist', 'c_healer'], ['soulcaller', 'c_healer'], ['guardian', 'c_hunter'], ['shade', 'c_guardian']] as const).map(([cls, companion], i) => fight({ region: 'ashlands', boss: true, cls, companion, seed: 1 + i }));

  it('fällt mit Begleiter meist nach 2–4 Minuten und durchläuft alle Phasen', () => {
    const won = fights.filter((f) => f.won); expect(won.length).toBeGreaterThanOrEqual(4);
    for (const f of won) { expect(f.phases).toEqual([2, 3]); expect(f.time).toBeGreaterThan(95); expect(f.time).toBeLessThan(260); expect(f.events.filter((e) => e.type === 'bossIntro')).toHaveLength(1); }
    expect(fights.some((f) => f.w.players[0]!.potions < f.w.players[0]!.setup!.potions)).toBe(true);
  });
  it('räumt nach dem Tod Flächen, Befehle, Helfer und Stimmung auf', () => {
    for (const f of fights.filter((x) => x.won)) { f.w.step(); expect(foeZones(f.w)).toHaveLength(0); expect(f.w.state.mood.arena).toBe(0); expect(currentOrder(f.w)).toBeNull(); expect(f.w.state.actors.some((a) => a.team === 'foes' && !a.dead)).toBe(false); expect(f.w.state.actors.find((a) => a.boss)?.y ?? 0).toBe(0); }
  });
  it('setzt über mehrere Kämpfe jede seiner Fähigkeiten ein', () => {
    // Die Weißglut bricht meist vorher: Hier zählt der Beginn des Schmiedens.
    const used = new Set(fights.flatMap((f) => f.events.flatMap((e) => (e.type === 'cast' && (e.phase === 'active' || e.ability === 'at_forge') ? [e.ability] : [])))); for (const id of Enemies.get('ash_tyrant').abilities) expect([...used], id).toContain(id);
  });
  it('verläuft bei gleichem Startwert gleich', () => {
    const go = () => { const f = fight({ region: 'ashlands', boss: true, cls: 'shade', companion: 'c_healer', seed: 9, max: 130 }); return [f.time, ...f.w.state.actors.map((a) => [a.defId, a.x, a.z, a.hp]), ...f.casts]; }; expect(go()).toEqual(go());
  });
  it('hält nur JSON-fähigen Zustand', () => {
    const { w, p, b } = duel(3, { hp: 1e6 }); for (let i = 0; i < 40; i++) { run(w, 0.5); p.x = w.map.arena!.x + 6; const { fx: _fx, ...mem } = b.mem; expect(() => JSON.stringify(mem)).not.toThrow(); expect(() => JSON.stringify(w.state.zones)).not.toThrow(); }
  });

  for (const companion of [true, false]) it(`Weißglut: gebrochener Glutschild öffnet ein großes Zeitfenster (${companion ? 'zu zweit' : 'allein'})`, () => {
    const { w, p, b } = duel(2, { companion, hp: 1e6 }); expect(until(w, 15, () => forging(b))).toBe(true); expect(b.shield / b.stats.maxHp).toBeCloseTo(companion ? 0.07 : 0.047, 2); expect(Math.hypot(b.x - w.map.arena!.x, b.z - w.map.arena!.z)).toBeLessThan(1.6);
    const hp = b.hp; run(w, 2);
    // In kleinen Hieben: Ein einziger großer trüge den Überschuss (weiches Metall x1,5, dazu Boni des Begleiters) ins Leben, und der hängt am Zufall.
    for (let i = 0; i < 99 && b.shield > 0; i++) w.damage(p, b, { amount: b.stats.maxHp * 0.004, flat: true, element: 'spirit', canCrit: false }); expect(b.shield).toBe(0); run(w, 0.1);
    expect(b.action?.id).toBe('stagger'); expect(b.hp).toBeGreaterThan(hp - b.stats.maxHp * 0.03); run(w, 6); expect(b.action?.id).toBe('stagger'); expect(b.mem.taken).toBe(1.3); expect(w.has(b, 'enrage')).toBe(false); run(w, 2); expect(b.action?.id).not.toBe('stagger'); expect(b.shield).toBe(0);
  });
  it('Weißglut: Ein Bot bricht den Schild auch ganz allein', () => {
    let broken = 0; for (let seed = 1; seed <= 3; seed++) { const { w, p, b } = duel(2, { seed }), play = () => { drive(w, p, { seed }); p.hp = p.stats.maxHp; }; until(w, 15, () => forging(b), play); until(w, 11, () => b.action?.id !== 'at_forge', play); if (b.action?.id === 'stagger') broken++; } expect(broken).toBeGreaterThanOrEqual(2);
  });
  it('Weißglut: verfehlt trifft der Glutstoß alle, tötet aber nicht, und Karhaz rast', () => {
    const { w, p, b } = duel(2); const heal = () => { p.hp = p.stats.maxHp; }; expect(until(w, 15, () => forging(b), heal)).toBe(true); p.x = w.map.arena!.x + 9; p.z = w.map.arena!.z; let lost = 0;
    until(w, 11, () => w.has(b, 'enrage'), () => { heal(); w.step(); w.drain(); lost = p.stats.maxHp - p.hp; });
    expect(w.has(b, 'enrage')).toBe(true); expect(lost / p.stats.maxHp).toBeGreaterThan(0.3); expect(lost / p.stats.maxHp).toBeLessThan(0.55); expect(b.shield).toBe(0); expect(b.action?.id).not.toBe('stagger');
  });

  for (const kind of [0, 1]) it(`Esse (${kind ? 'Sektoren' : 'Mitte und Rand'}): sichere Bereiche schützen, Stehenbleiben kostet, tötet aber nicht`, () => {
    const lava = (obey: boolean) => {
      const { w, p, b } = duel(3); const heal = () => { p.hp = p.stats.maxHp; }; b.mem.floods = kind - 1; expect(until(w, 12, () => !!b.mem.flood, heal)).toBe(true); expect(b.mem.flood.kind).toBe(kind); alone(w, p, b); let lost = 0, waves = 0; const seen = new Set<number>();
      const start = w.state.time; while (b.mem.flood && w.state.time - start < 12) {
        for (const z of w.state.zones) if (z.tags.includes('flood') && !seen.has(z.id)) { seen.add(z.id); waves++; expect(z.arm).toBeGreaterThanOrEqual(0.8); }
        b.action = null; b.mem.next = 1e9; p.hp = p.stats.maxHp; // nur die Lava zählt
        if (obey) drive(w, p, { seed: 2, alert: 1 }); else { const o = w.state.zones.find((z) => z.tags.includes('flood')); if (o && o.t < 0.05 && o.shape.k !== 'ring') { p.x = o.x + Math.sin(o.rot) * 5; p.z = o.z + Math.cos(o.rot) * 5; } else if (o && o.t < 0.05) { p.x = o.x + 11; p.z = o.z; } /* ohne z landet er in der Wand, und die schirmt ab */ w.inputs.set(p.id, { seq: 0, mx: 0, mz: 0, aimX: p.x, aimZ: p.z, buttons: 0, targetId: 0 }); }
        w.step(); w.drain(); lost += p.stats.maxHp - p.hp;
      }
      expect(b.mem.flood).toBeNull(); expect(currentOrder(w)).toBeNull(); run(w, 0.1); expect(w.state.zones.some((z) => z.tags.includes('flood'))).toBe(false); expect(waves).toBe(kind ? 6 : 2); return lost / p.stats.maxHp;
    };
    const safe = lava(true), stood = lava(false); expect(safe).toBeLessThan(0.08); expect(stood).toBeGreaterThan(0.12); expect(stood).toBeLessThan(0.55);
  });

  it('landet beim Fürstensprung nie in Wänden und steht danach wieder auf dem Boden', () => {
    const { w, p, b } = duel(1, { hp: 1e6, carve: (x) => { for (const [cx, cz] of [[34, 35], [46, 38], [40, 26], [38, 43]] as const) for (let dz = 0; dz < 2; dz++) for (let dx = 0; dx < 2; dx++) x.map.solid[(cz + dz) * x.map.w + cx + dx] = 1; } });
    let leaps = 0, high = 0, air = false; for (let i = 0; i < 60 * 90; i++) {
      if (i % 240 === 0) { const an = (i / 240) * 1.3, at = w.freeSpot(40 + Math.sin(an) * 12.5, 35 + Math.cos(an) * 12.5, 0.5); p.x = at.x; p.z = at.z; } delete b.cooldowns.at_leap; w.step(); w.drain(); high = Math.max(high, b.y);
      if (b.y > 0) air = true; else if (air) { air = false; leaps++; expect(solidAt(w.map, b.x, b.z)).toBe(false); expect(Math.hypot(b.x - 40, b.z - 35)).toBeLessThan(13.5); expect(b.mem.leap).toBeUndefined(); }
    } expect(leaps).toBeGreaterThan(5); expect(high).toBeGreaterThan(3);
  });
  it('fällt sanft, wenn Phasenwechsel oder Tod den Sprung unterbrechen', () => {
    for (const hp of [0.6, 0]) { const { w, p, b } = duel(1, { hp: 1e6 }); expect(until(w, 60, () => b.y > 2, () => { p.x = b.x < 40 ? 50 : 30; p.z = 35; })).toBe(true); if (hp) b.hp = b.stats.maxHp * hp; else w.damage(p, b, { amount: 1e9, flat: true, element: 'physical' }); run(w, 0.05); expect(b.y).toBe(0); expect(foeZones(w)).toHaveLength(0); }
  });
  it('hängt nicht in der Luft, wenn er im Sprung taumelt und alle Helden längst geflohen sind', () => {
    const { w, p, b } = duel(1, { hp: 1e6 }); expect(until(w, 60, () => b.y > 2, () => { p.x = b.x < 40 ? 50 : 30; p.z = 35; })).toBe(true);
    p.x = 1; p.z = 1; b.mem.away = 10; stagger(w, b); run(w, 1.4); expect(b.mem.away).toBeGreaterThan(6); expect(b.y).toBe(0); expect(b.mem.leap).toBeUndefined(); expect(solidAt(w.map, b.x, b.z)).toBe(false);
  });
  it('zielt nicht auf Unsichtbare: Sprung, Lavaspalten, jagende Spalten und Regen gelten dem sichtbaren Helden', () => {
    for (const id of ['at_leap', 'at_fissures', 'at_hunt', 'at_ashrain']) {
      const { w, p, c, b } = duel(3, { companion: true, hp: 1e6 }); b.action = null; b.mem.next = b.mem.ev_flood = b.mem.ev_forge = 1e9; b.x = 40; b.z = 35; b.cooldowns = {}; w.state.zones = []; w.status(p, 'invisible', 30);
      // Der Unsichtbare steht am weitesten weg, der Begleiter wird seitlich festgehalten.
      const pin = () => { p.x = 40; p.z = 46; c!.x = 45; c!.z = 34; }; pin(); run(w, 0.5); b.mem.queue = [id]; const old = new Set(w.state.zones.map((z) => z.id)), dirs: number[] = []; let near = Infinity;
      for (let i = 0; i < 60 * 3.5; i++) { pin(); b.mem.next = 1e9; w.step(); w.drain(); if (!b.y) near = Math.min(near, Math.hypot(b.x - p.x, b.z - p.z)); for (const z of w.state.zones) if (!old.has(z.id)) { old.add(z.id); if (z.look === 'lava_fissure') dirs.push(z.rot - Math.atan2(p.x - b.x, p.z - b.z)); else if (z.look === 'hunting_fissure' || (z.look === 'ash_meteor' && z.shape.k === 'circle' && z.shape.r === 1.9)) near = Math.min(near, Math.hypot(z.x - p.x, z.z - p.z)); } }
      expect(b.mem.last, id).toBe(id); expect(near, id).toBeGreaterThan(3); for (const d of dirs) expect(Math.abs(Math.sin(d / 2)), id).toBeGreaterThan(0.005);
    }
  });
  it('Funkenflug lässt ab fünf Metern Lücken, in die ein Held passt', () => {
    const { w, p, b } = duel(1, { hp: 1e6 }); b.action = null; b.mem.next = 1e9; b.x = 40; b.z = 35; p.x = 40; p.z = 41; run(w, 0.6); b.mem.queue = ['at_sparks']; expect(until(w, 3, () => w.state.projectiles.length > 0)).toBe(true);
    const a = w.state.projectiles.filter((q) => q.look === 'forge_spark').map((q) => q.dir).sort((x, y) => x - y); expect(a.length).toBeGreaterThan(4); for (let i = 1; i < a.length; i++) expect((a[i]! - a[i - 1]!) * 5).toBeGreaterThan(2 * (0.3 + p.radius));
  });
  it('Esse: verschlingt gerufene Glutteufel, Brand und Lava zusammen bleiben überlebbar', () => {
    for (const seed of [5, 6, 7]) {
      const { w, p, b } = duel(3, { cls: 'arcanist', difficulty: 'eclipse', seed }); const heal = () => { p.hp = p.stats.maxHp; }; b.action = null; b.mem.ev_flood = 1e9; b.mem.queue = ['at_call'];
      const fiends = () => w.state.actors.filter((a) => a.ownerId === b.id && !a.dead); expect(until(w, 8, () => fiends().length > 0, heal)).toBe(true); until(w, 1.5, () => false, heal); b.mem.ev_flood = 0; b.mem.floods = -1;
      expect(until(w, 12, () => !!b.mem.flood, heal)).toBe(true); expect(fiends()).toHaveLength(0); const at = w.state.time; let lost = 0;
      while (w.state.time - at < 5.7) { b.action = null; b.mem.next = 1e9; const z = w.state.zones.find((q) => q.tags.includes('flood')); if (z) { p.x = z.x + (z.shape.k === 'ring' ? 10 : 4); p.z = z.z; } heal(); w.step(); w.drain(); lost += p.stats.maxHp - p.hp; }
      expect(lost / p.stats.maxHp, `Startwert ${seed}`).toBeLessThan(0.75);
    }
  });
  it('Karhaz ruft kurz vor der Esse keine Diener mehr', () => {
    for (let seed = 1; seed <= 12; seed++) { const { w, p, b } = duel(3, { seed }); until(w, 12, () => !!b.mem.flood, () => { p.hp = p.stats.maxHp; expect(b.action?.id).not.toBe('at_call'); }); }
  });
  it('Esse: Auch der zarteste Held übersteht auf höchster Schwierigkeit eine ganze Welle', () => {
    const { w, p, b } = duel(3, { cls: 'arcanist', difficulty: 'eclipse' }); b.mem.floods = -1; until(w, 12, () => !!b.mem.flood, () => { p.hp = p.stats.maxHp; }); alone(w, p, b); const at = w.state.time; let lost = 0, hits = 0;
    while (w.state.time - at < 5.7) { b.action = null; b.mem.next = 1e9; const z = w.state.zones.find((q) => q.tags.includes('flood')); if (z) { p.x = z.x + (z.shape.k === 'ring' ? 10 : 4); p.z = z.z; } w.state.zones = w.state.zones.filter((q) => q.tags.includes('flood')); p.hp = p.stats.maxHp; w.step(); hits += w.drain().filter((e) => e.type === 'hit' && e.dstId === p.id && !e.dot).length; lost += p.stats.maxHp - p.hp; }
    expect(hits).toBe(7); /* 3,2 s im Takt von 0,5 s: kein Impuls trifft doppelt */ expect(lost / p.stats.maxHp).toBeGreaterThan(0.2); expect(lost / p.stats.maxHp).toBeLessThan(0.55);
  });
});
