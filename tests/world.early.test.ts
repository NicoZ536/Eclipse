/** Alte Gebiete am frühen Morgen: Tücher an erreichbaren Stellen, Level der Helden, Gegner aus dem Tal, Morgenaufgabe und Lohn. */
import type { LevelMap } from '../src/contracts/sim';
import { describe, expect, it } from 'vitest';
import './helpers';
import { hero, spec } from './early.kit';
import { STORY_REGIONS, type RegionId } from '../src/contracts/ids';
import { newProfile } from '../src/meta/profile';
import { earlyOpen } from '../src/meta/early';
import { generateLevel } from '../src/sim/world/generator';
import { flood, reached, walkMask } from '../src/sim/world/gen/validate';
import { EARLY_FOES, RACE, earlyLine, updateEarly } from '../src/sim/world/early';
import { areaLevel } from '../src/sim/loot';
import { playRun } from './world.bot';
import type { World } from '../src/sim/World';
import { compose } from '../src/sim/world/encounters';
import { covers, setCover } from '../src/sim/world/light';

/** öffnet mitten im Kampf: alle 6 s fällt ein Tuch im Raum der Gegner */
const inFight = (w: World) => { if (w.state.tick % 360) return; const e = w.state.actors.find((a) => a.team === 'foes' && !a.dead && a.mem.alert), c = e && covers(w).find((i) => i.state === 0 && i.roomId === e.mem.roomId); if (c) setCover(w, c, true); };

/** Dieselben Requisiten; nur in der Nähe eines Tuchs weicht etwas oder rückt eine Handbreit (gen/trim). Hängt ein Tuch dort, wo sonst etwas zum Benutzen stünde (eine Eistür), sucht sich das einen anderen Platz: Dann weicht am neuen Platz etwas, und am alten bleibt etwas stehen. */
function sameButTrimmed(a: LevelMap, b: LevelMap) {
  const key = (p: object) => JSON.stringify(p), was = new Set(a.props.map(key)), now = new Set(b.props.map(key)), had = new Set(a.interactables.map(key)), has = new Set(b.interactables.map(key)), gone = a.interactables.filter((i) => !has.has(key(i))), cloths = [...b.interactables.filter((i) => !had.has(key(i))), ...gone], odd = [...a.props.filter((p) => !now.has(key(p))), ...b.props.filter((p) => !was.has(key(p)))];
  expect(gone.length, 'höchstens ein Ding weicht').toBeLessThanOrEqual(1); if (!gone.length) expect(b.props.length).toBeLessThanOrEqual(a.props.length); expect(odd.length).toBeLessThan(a.props.length * 0.02); for (const p of odd) expect(Math.min(...cloths.map((c) => Math.hypot(c.x - p.x, c.z - p.z))), `${p.kind} ${p.x},${p.z}`).toBeLessThan(6);
}
describe('Am frühen Morgen', () => {
  it('steht erst nach Albrecht und nach dem Boss des Gebiets zur Wahl', () => { const p = newProfile(); expect(earlyOpen(p, 'woods')).toBe(false); p.story.bosses.hollow_stag = 'wanderer'; expect(earlyOpen(p, 'woods')).toBe(false); p.story.bosses.house_steward = 'wanderer'; expect(earlyOpen(p, 'woods')).toBe(false); /* als Gast, der eigene Weg ist noch nicht zu Ende */ p.story.bosses.eclipse_heart = 'wanderer'; expect(earlyOpen(p, 'woods')).toBe(true); expect(earlyOpen(p, 'valtheris')).toBe(false); expect(earlyOpen(p, 'morningland')).toBe(false); });
  it.each(STORY_REGIONS)('%s: Tücher hängen in jedem Kampfraum, sind zu erreichen, und die Karte darunter bleibt gleich', (region) => {
    for (const seed of [3, 17, 99, 1234]) {
      const a = generateLevel(spec(region, seed)), b = generateLevel(spec(region, seed, true)), cl = b.interactables.filter((i) => i.kind === 'sun_cloth'), seen = flood(walkMask(b, 0.55, b.gates.filter((g) => g.closed)), b.w, b.spawn.x, b.spawn.z), open = flood(walkMask(b, 0.55), b.w, b.spawn.x, b.spawn.z);
      sameButTrimmed(a, b); expect(Buffer.from(b.solid).equals(Buffer.from(a.solid))).toBe(true); for (const c of cl) expect(reached(open, b.w, c.x, c.z, 1.2), `${region} ${seed}`).toBe(true); expect(seen.length).toBeGreaterThan(0);
      for (const r of b.rooms.filter((o) => (o.type === 'combat' || o.type === 'elite') && !o.tags.includes('annex'))) expect(cl.filter((c) => c.roomId === r.id).length, `${region} ${seed} ${r.name}`).toBeGreaterThanOrEqual(1);
    }
  });
  it('folgt dem Level der Helden und mischt Gegner aus dem Tal darunter', () => {
    const { w } = hero('woods', 28), seen = new Set<string>(); updateEarly(w); expect(w.mem.level).toBe(26); expect(areaLevel(w)).toBe(26); for (let i = 0; i < 60; i++) for (const s of compose(w, 10, 0.5)) seen.add(s.id); expect(EARLY_FOES.some((f) => seen.has(f.id))).toBe(true); expect(seen.has('lost')).toBe(true); const low = hero('citadel', 5); updateEarly(low.w); expect(low.w.mem.level).toBe(21);
  });
  it('stellt eine Aufgabe und zahlt erst nach dem Boss', () => {
    const tasks = new Set<string>(); for (let seed = 1; seed < 40; seed++) {
      const { w, p } = hero('woods', 20, seed), run = w.state.run, tick = () => { w.state.tick = 0; updateEarly(w); }; tick(); const t = run.early!; if (tasks.has(t.task)) continue; tasks.add(t.task); expect(t.complete).toBe(false); expect(earlyLine(run)!.tone).toBe('open');
      if (t.task === 'rest') run.rested = 14; else if (t.task === 'open') for (const c of covers(w)) setCover(w, c, true); else run.bossId = 5; tick(); expect(t.complete, t.task).toBe(true); expect(earlyLine(run)!.tone).toBe('done');
      const gold = () => w.state.pickups.filter((k) => k.resource === 'gold' && k.ownerId === p.id).reduce((n, k) => n + k.amount, 0); expect(gold()).toBe(0); run.bossDown = true; tick(); const got = gold(); expect(got).toBeGreaterThan(600); tick(); expect(gold()).toBe(got);
    } expect([...tasks].sort()).toEqual(['open', 'race', 'rest']);
  });
  it('wer zu spät zum Boss kommt, bekommt keinen Morgenlohn', () => { for (let seed = 1; seed < 40; seed++) { const { w } = hero('woods', 20, seed), run = w.state.run; updateEarly(w); if (run.early!.task !== 'race') continue; run.time = RACE + 1; w.state.tick = 0; updateEarly(w); run.bossId = 5; updateEarly(w); expect(run.early!.complete).toBe(false); expect(earlyLine(run)!.tone).toBe('failed'); return; } throw new Error('keine Laufaufgabe gefunden'); });
  it.each(STORY_REGIONS)('%s lässt sich am frühen Morgen durchspielen, und es wird hell', (region: RegionId) => {
    const r = playRun({ region, seed: 11, cls: 'guardian', early: true, full: true, level: 28, boost: 1.8, watch: inFight }), run = r.w.state.run; expect(r.stuck).toBe(''); expect(r.phase).toBe('victory'); expect(covers(r.w).filter((c) => c.state === 1).length).toBeGreaterThan(3); expect(run.sun).toBeGreaterThan(0.5); expect(run.rested ?? 0).toBeGreaterThan(9); expect(run.early).toBeDefined();
  }, 90000);
});
