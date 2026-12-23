/** Zwischengegner: gleicher Verlauf bei gleichem Start, ehrliche Warnungen, Wendung, Schaffbarkeit für alle Klassen, Gruppen, Lohn und Aufstellen durch einen Auftrag. */
import { describe, expect, it } from 'vitest';
import { CLASS_IDS, MIDBOSS_IDS, type ClassId, type MidbossId } from '../src/contracts/ids';
import type { SimEvent } from '../src/contracts/sim';
import { MIDBOSS_LINES } from '../src/data/story/midbossLines';
import { stageMidboss } from '../src/app/midbossPreview';
import { newCharacter, newProfile } from '../src/meta/profile';
import { buildSetup } from '../src/meta/setup';
import { Abilities, Enemies, Regions } from '../src/sim/registry';
import { World } from '../src/sim/World';
import { midbossOf } from '../src/sim/world/midboss';
import { arenaWorld, drive, fight, hero } from './ai.bot';

const regionOf = (id: MidbossId) => Enemies.get(id).midboss!.region;
const solo = (id: MidbossId, cls: ClassId, seed: number) => fight({ region: regionOf(id), cls, foes: [id], companion: null, seed, max: 200, r: 13 });

describe.each(MIDBOSS_IDS)('Zwischengegner %s', (id) => {
  const def = Enemies.get(id), region = regionOf(id);
  it('gehört in sein Gebiet, hat mindestens drei Angriffe und spricht bei Auftritt, Wendung und Tod', () => {
    expect(midbossOf(region)).toBe(id); expect(def.abilities.length).toBeGreaterThanOrEqual(3); expect(def.midboss!.turn).toBeCloseTo(0.5, 1); for (const k of ['intro', 'turn', 'death'] as const) expect(MIDBOSS_LINES[id][k].text.length).toBeGreaterThan(10);
    const others = new Set(Enemies.all().filter((e) => e.id !== id).flatMap((e) => e.abilities)); expect(def.abilities.filter((a) => !others.has(a)).length).toBeGreaterThanOrEqual(2);
  });
  it('kündigt jeden Angriff und jede Fläche rechtzeitig an', () => {
    for (const a of def.abilities) { const d = Abilities.get(a), hard = d.unblockable || d.hits?.some((h) => h.heavy); expect(d.windup, a).toBeGreaterThanOrEqual(hard ? 0.8 : 0.45); }
    const w = arenaWorld({ region, seed: 5, r: 13 }), level = Regions.get(region).level, p = hero(w, 'guardian', level), e = w.spawnEnemy(id, 38, 30, { level, roomId: 0 }), seen = new Set<number>(), used = new Set<string>(); p.stats.maxHp = p.hp = 1e7;
    for (let i = 0; i < 75 * 60; i++) {
      drive(w, p); w.step(); for (const ev of w.drain()) if (ev.type === 'cast' && ev.actorId === e.id) used.add(ev.ability); if (i === 30 * 60) e.hp = e.stats.maxHp * 0.49; e.hp = Math.max(e.hp, e.stats.maxHp * (i < 30 * 60 ? 0.6 : 0.2));
      for (const z of w.state.zones) if (!seen.has(z.id)) { seen.add(z.id); if (z.ownerId === e.id) expect(z.arm, z.look).toBeGreaterThanOrEqual(z.mem.spec?.heavy ? 0.79 : 0.45); }
    }
    expect(e.midboss!.phase).toBe(2); expect(used.size).toBeGreaterThanOrEqual(5);
  });
  it('verläuft bei gleichem Start gleich', () => { const run = () => { const r = solo(id, 'shade', 7); return JSON.stringify([r.time, r.heroes[0]!.hp, r.heroes[0]!.x, [...r.casts]]); }; expect(run()).toBe(run()); });
  it.each(CLASS_IDS)('allein auf Gebietslevel in 45 bis 90 Sekunden zu schaffen: %s', (cls) => {
    const runs = [1, 2, 3, 4, 5].map((seed) => solo(id, cls, seed)), won = runs.filter((r) => r.won), mean = won.reduce((s, r) => s + r.time, 0) / won.length; expect(won.length).toBeGreaterThanOrEqual(4); expect(mean).toBeGreaterThanOrEqual(45); expect(mean).toBeLessThanOrEqual(90);
    for (const r of won) expect(r.events.filter((e): e is Extract<SimEvent, { type: 'midboss' }> => e.type === 'midboss').map((e) => e.what).slice(0, 2)).toEqual(['intro', 'turn']);
  });
  it('setzt nach einer Flucht dort fort, wo er war: Phase nach Lebensanteil, kein zweiter Auftritt, keine Heilung', () => {
    for (const [share, phase] of [[0.8, 1], [0.3, 2]] as const) {
      const w = arenaWorld({ region, seed: 4, r: 13 }), level = Regions.get(region).level, p = hero(w, 'guardian', level); p.stats.maxHp = p.hp = 1e7; const a = w.spawnEnemy(id, p.x, p.z - 5, { level, roomId: 0 }); a.hp = a.stats.maxHp * share; const events: SimEvent[] = []; for (let i = 0; i < 240; i++) { w.step(); events.push(...w.drain()); }
      expect(events.some((e) => e.type === 'midboss')).toBe(false); expect(a.midboss!.phase).toBe(phase); expect(a.hp / a.stats.maxHp).toBeLessThanOrEqual(share + 0.001); expect(events.some((e) => e.type === 'cast' && e.actorId === a.id)).toBe(true);
    }
    expect(def.boss).toBeUndefined();
  });
  it('wächst mit der Gruppe und bleibt für zwei bis vier schaffbar', () => {
    let hp = 0; for (const party of [['guardian'], ['guardian', 'arcanist'], ['guardian', 'shade', 'arcanist'], [...CLASS_IDS]] as ClassId[][]) {
      const r = fight({ region, party, foes: [id], companion: null, seed: 2, max: 240, r: 13 }), a = r.w.state.actors.find((x) => x.defId === id)!; expect(a.stats.maxHp).toBeGreaterThan(hp); hp = a.stats.maxHp; if (party.length > 1) { expect(r.won, `${party.length} Helden`).toBe(true); expect(r.time).toBeLessThan(110); }
    }
  });
  it('steht mit einem Aufruf in einer echten Karte, lohnt sich für jeden und meldet sein Ende', () => {
    for (const seed of [3, 11]) {
      const w = new World({ regionId: region, seed, difficulty: 'wanderer', buildings: { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 } }), ps = (['guardian', 'shade'] as ClassId[]).map((c) => w.addPlayer(buildSetup(newProfile(), newCharacter('Bot', c)))); let done = 0; stageMidboss(w, id, false, () => { done++; });
      const events: SimEvent[] = []; const run = (sec: number) => { for (let i = 0; i < sec * 60; i++) { for (const p of ps) p.hp = p.stats.maxHp; w.step(); events.push(...w.drain()); } }; run(6);
      const a = w.state.actors.find((x) => x.defId === id)!; expect(a, `Karte ${seed}`).toBeDefined(); expect(events.some((e) => e.type === 'midboss' && e.what === 'intro')).toBe(true);
      w.clearStatus(a, 'invulnerable'); w.damage(ps[0]!, a, { amount: 1e9, flat: true, element: 'arcane' }); if (!a.dead) { run(3); w.clearStatus(a, 'invulnerable'); w.damage(ps[0]!, a, { amount: 1e9, flat: true, element: 'arcane' }); } run(3);
      expect(a.dead).toBe(true); expect(done).toBe(1); for (const p of ps) expect(events.some((e) => e.type === 'reward' && e.playerId === p.id)).toBe(true); expect(w.state.pickups.length + events.filter((e) => e.type === 'pickup').length).toBeGreaterThanOrEqual(2); expect(w.state.zones.some((z) => z.ownerId === a.id)).toBe(false);
    }
  });
});

it('verschwindet der Rabenjäger auf der Jagd, sind auch seine Fangeisen fort', () => {
  const w = arenaWorld({ region: 'woods', seed: 3 }), at = w.map.arena!, h = hero(w, 'guardian', 6), a = w.spawnEnemy('raven_hunter', at.x, at.z - 7, { level: 6, roomId: 0 }); h.x = h.px = at.x; h.z = h.pz = at.z; let laid = false;
  for (let i = 0; i < 60 * 40 && !laid; i++) { h.hp = h.stats.maxHp; w.step(1 / 60); laid = w.state.zones.some((z) => z.look === 'iron_snare'); }
  expect(laid).toBe(true); w.removeActor(a.id); for (let i = 0; i < 120; i++) w.step(1 / 60); expect(w.state.zones.some((z) => z.look === 'iron_snare')).toBe(false);
});
