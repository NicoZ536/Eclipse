/** Mechthild und Albrecht: Kämpfe mit Bots, Lichtregel, keine Sackgassen. Die acht (vier) Plätze stellt der Test selbst auf. */
import { describe, expect, it } from 'vitest';
import type { Actor, Interactable } from '../src/contracts/sim';
import type { BossId, ClassId } from '../src/contracts/ids';
import type { World } from '../src/sim/World';
import { Enemies, Regions } from '../src/sim/registry';
import { covers, setCover } from '../src/sim/world/light';
import { damagePoise } from '../src/sim/combat/damage';
import { AGAIN, KNEEL } from '../src/sim/ai/bosses/house_steward';
import { CURFEW_N } from '../src/data/bosses/house_steward';
import { currentOrder } from '../src/sim/ai/orders';
import { arenaWorld, drive, hero } from './ai.bot';
import { run } from './helpers';

const ALL: ClassId[] = ['guardian', 'arcanist', 'shade', 'soulcaller'], LEVEL = () => Regions.get('morningland').level;
/** Mechthilds Raum: vier Tücher. Albrechts Wintergarten: vier Fenster im Kreuz am Rand, vier Tücher dazwischen. */
function place(w: World, id: BossId): Interactable[] {
  const c = w.map.arena!, arena = id === 'house_steward', add = (kind: 'sun_cloth' | 'sun_shutter', an: number, r: number) => w.addInteractable({ kind, x: c.x + Math.sin(an) * r, z: c.z + Math.cos(an) * r, rot: an + Math.PI, radius: 0.9, state: 0, prompt: 'auf', hold: kind === 'sun_cloth' ? 0.8 : 0.5, roomId: 0, data: arena ? { arena: true } : {} }); w.state.interactables = [];
  const l: Interactable[] = []; for (let k = 0; k < 4; k++) { if (arena) l.push(add('sun_shutter', (k * Math.PI) / 2, c.r - 1.6)); l.push(add('sun_cloth', Math.PI / 4 + (k * Math.PI) / 2, c.r * 0.62)); } return l;
}
const stage = (id: BossId, classes: ClassId[], seed: number, comp = classes.length === 1) => {
  const level = LEVEL(), w = arenaWorld({ region: 'morningland', seed, r: 17 }); place(w, id); const team = classes.map((c) => hero(w, c, level)); if (comp) w.addCompanion(team[0]!.id, 'c_healer', level);
  const b = w.spawnEnemy(id, 40, 31, { level, roomId: 0 }); if (id === 'house_steward') w.state.run.bossId = b.id; return { w, team, b };
};
function battle(id: BossId, classes: ClassId[], seed: number, o: { max?: number; light?: boolean } = {}) {
  const { w, team, b } = stage(id, classes, seed), casts = new Set<string>(), phases: number[] = [], looks = new Map<string, number>(), hard = new Map<string, number>(), zones = new Set<number>(); let t = 0, downs = 0, opened = 0, closed = 0, kneels = 0, most = 0;
  for (; t < (o.max ?? 480) && !b.dead && w.state.run.phase === 'active'; t += 1 / 60) {
    team.forEach((h, k) => { if (w.actor(h.id)) drive(w, h, { seed: seed + k * 50, orders: o.light !== false }); }); w.step(); most = Math.max(most, covers(w).filter((i) => i.state === 1).length);
    for (const z of w.state.zones) if (!zones.has(z.id)) { zones.add(z.id); if (z.team === 'foes' && z.mem.spec) { looks.set(z.look, Math.min(looks.get(z.look) ?? 9, z.arm)); if (z.mem.spec.heavy) hard.set(z.look, Math.min(hard.get(z.look) ?? 9, z.arm)); } }
    for (const e of w.drain()) { if (e.type === 'cast' && e.phase === 'active') casts.add(e.ability); if (e.type === 'bossPhase') phases.push(e.phase); if (e.type === 'downed') downs++; if (e.type === 'fx') { if (e.fx === 'cloth_torn' || e.fx === 'shutter_open') opened++; if (e.fx === 'cover_closed') closed++; if (e.fx === 'steward_kneels') kneels++; } }
  }
  return { w, b, t, won: b.dead, casts, phases, downs, opened, closed, kneels, most, team, looks, hard };
}
const tell = (f: ReturnType<typeof battle>) => `${f.won ? 'Sieg' : 'verloren'} ${f.t.toFixed(0)}s Stürze ${f.downs} auf ${f.opened} zu ${f.closed} hell ${f.most} kniet ${f.kneels}`;
const PARTIES: [string, ClassId[]][] = [...ALL.map((c) => [`${c} mit Begleiterin`, [c]] as [string, ClassId[]]), ['Gruppe zu 2', ALL.slice(0, 2)], ['Gruppe zu 3', ALL.slice(0, 3)], ['Gruppe zu 4', ALL]];
const toPhase = (w: World, b: Actor, phase: number) => { for (let k = b.boss!.phase + 1; k <= phase; k++) { b.hp = b.stats.maxHp * (k === 2 ? 0.6 : 0.3); run(w, 3.6); } };
const lit = (w: World) => covers(w).filter((i) => i.state === 1).length;

describe.each(PARTIES)('Mechthild gegen %s', (_n, classes) => {
  it('fällt in vernünftiger Zeit, und beide Seiten spielen um das Licht', () => {
    const l = [1, 2, 3].map((s) => battle('cloth_weaver', classes, s)); console.log('Mechthild', classes.join('+'), l.map(tell).join(' | '));
    expect(l.filter((f) => f.won).length).toBeGreaterThanOrEqual(2); for (const f of l.filter((x) => x.won)) { expect(f.phases).toEqual([2]); expect(f.t).toBeGreaterThan(45); expect(f.t).toBeLessThan(150); expect(f.opened).toBeGreaterThan(0); }
  });
});
describe.each(PARTIES)('Albrecht gegen %s', (_n, classes) => {
  it('fällt in vernünftiger Zeit nach allen Phasen', () => {
    const l = [1, 2, 3].map((s) => battle('house_steward', classes, s)); console.log('Albrecht', classes.join('+'), l.map(tell).join(' | '));
    expect(l.filter((f) => f.won).length).toBeGreaterThanOrEqual(2); for (const f of l.filter((x) => x.won)) { expect(f.phases).toEqual([2, 3]); expect(f.t).toBeGreaterThan(90); expect(f.t).toBeLessThan(310); expect(f.opened).toBeGreaterThan(2); expect(f.closed).toBeGreaterThan(0); }
  });
});

describe('Mechthild', () => {
  it('verliert im Licht doppelt so schnell Haltung', () => {
    const { w, b } = stage('cloth_weaver', ['guardian'], 3, false), p = w.players[0]!; p.stats.maxHp = p.hp = 1e7; run(w, 4); const drop = () => { b.mem.armored = false; b.poise = b.maxPoise; damagePoise(w, b, 20); return b.maxPoise - b.poise; };
    const dark = drop(); for (const i of covers(w)) setCover(w, i, true); b.x = b.px = covers(w)[0]!.x; b.z = b.pz = covers(w)[0]!.z; run(w, 0.3); expect(w.has(b, 'sunstruck')).toBe(true); expect(drop() / dark).toBeCloseTo(2, 5);
  });
  it('hängt Tücher sichtbar wieder auf; wer sie ins Taumeln bringt, behält das Licht', () => {
    for (const save of [false, true]) {
      const { w, b } = stage('cloth_weaver', ['guardian'], 4, false), p = w.players[0]!; p.stats.maxHp = p.hp = 1e7; b.stats.maxHp = b.hp = 1e7; run(w, 3); for (const i of covers(w)) setCover(w, i, true); let seen = 0, tries = 0, was = false;
      for (let i = 0; i < 40 * 60 && lit(w) === 4 && tries < 3; i++) { w.step(); w.drain(); const on = b.action?.id === 'me_mend'; if (on && !was) tries++; was = on; if (on && b.action!.phase === 'windup') { if (w.state.zones.some((z) => z.look === 'shade_falling')) seen++; if (save && b.action!.t > 1.2) { damagePoise(w, b, 1e5); run(w, 0.1); expect(w.state.zones.some((z) => z.look === 'shade_falling')).toBe(false); was = false; } } }
      expect(seen).toBeGreaterThan(save ? 60 : 100); expect(lit(w)).toBe(save ? 4 : 3); if (!save) { const i = covers(w).find((q) => q.state === 0)!; expect(i.prompt).toBe('Tuch herunterreißen'); expect(w.state.zones.filter((z) => z.look === 'shade_cloth')).toHaveLength(1); setCover(w, i, true); run(w, 0.1); expect(w.state.zones.some((z) => z.look === 'shade_cloth')).toBe(false); }
    }
  });
  it('setzt alles ein und lässt am Ende das Licht herein', () => {
    const l = [battle('cloth_weaver', ALL.slice(0, 2), 5), battle('cloth_weaver', ['guardian'], 6), battle('cloth_weaver', ALL.slice(0, 2), 7)], used = new Set(l.flatMap((f) => [...f.casts])); for (const a of Enemies.get('cloth_weaver').abilities) expect([...used], a).toContain(a);
    for (const f of l) { for (const [k, v] of f.looks) expect(v, k).toBeGreaterThanOrEqual(0.45); for (const [k, v] of f.hard) expect(v, k).toBeGreaterThanOrEqual(0.8); if (!f.won) continue; run(f.w, 0.1); expect(f.w.state.zones.filter((z) => z.team === 'foes')).toHaveLength(0); expect(lit(f.w)).toBe(4); }
  });
});

describe('Albrecht', () => {
  const calm = (phase: number, seed = 3) => { const s = stage('house_steward', ['guardian'], seed, false); for (const h of s.team) h.stats.maxHp = h.hp = 1e7; run(s.w, 3); toPhase(s.w, s.b, phase); s.b.stats.maxHp = s.b.hp = 1e7; s.b.hp *= [1, 0.6, 0.3][phase - 1]!; return s; };
  it('ist umso schwächer, je mehr hell ist, und sein Leuchter zeigt es an', () => {
    const { w, b } = calm(1); run(w, 0.2); const dark = b.stats.power, candle = () => w.state.zones.find((z) => z.look === 'black_candles')!.progress; expect(candle()).toBe(1); const l = covers(w); for (const i of l.slice(0, 4)) setCover(w, i, true); run(w, 0.05); const half = b.stats.power; expect(candle()).toBeCloseTo(1 - lit(w) / 8); expect(half).toBeLessThan(dark * 0.95); expect(b.mem.taken).toBeGreaterThan(1.05);
  });
  it.each([1, 2])('Phase %i: kniet, sobald alle acht Plätze hell sind, und schließt danach vier wieder', (phase) => {
    const { w, b } = calm(phase); for (const i of covers(w)) setCover(w, i, true); run(w, 0.1); expect(b.action?.id).toBe('stagger'); expect(b.action!.recover).toBe(KNEEL); run(w, KNEEL - 0.3); expect(b.action?.id).toBe('stagger'); expect(lit(w)).toBe(8);
    for (let i = 0; i < 6 * 60 && lit(w) === 8; i++) w.step(); expect(lit(w)).toBe(8 - CURFEW_N); expect(covers(w).filter((i) => i.state === 0).every((i) => !!i.prompt)).toBe(true);
    for (const i of covers(w)) setCover(w, i, true); run(w, 3); expect(b.mem.exposed).toBeGreaterThan(w.state.time - 3); // Es geht immer wieder.
  });
  it('Phase 3: kann nichts mehr schließen und sinkt auch später noch einmal auf die Knie', () => {
    const { w, b } = calm(3); for (const i of covers(w)) setCover(w, i, true); run(w, 0.1); expect(b.action?.id).toBe('stagger'); let kneels = 0; for (let i = 0; i < (KNEEL + AGAIN + 12) * 60; i++) { w.step(); for (const e of w.drain()) if (e.type === 'fx' && e.fx === 'steward_kneels') kneels++; expect(b.action?.id === 'al_close' || b.action?.id === 'al_curfew').toBe(false); } expect(lit(w)).toBe(8); expect(kneels).toBeGreaterThanOrEqual(1);
  });
  it('gestört beim Schließen bleibt das Fenster offen', () => {
    const { w, b } = calm(1); setCover(w, covers(w)[0]!, true); let hit = false; for (let i = 0; i < 60 * 60 && !hit; i++) { w.step(); if (b.action?.id === 'al_close' && b.action.t > 1) { damagePoise(w, b, 1e5); hit = true; } } expect(hit).toBe(true); run(w, 1); expect(lit(w)).toBe(1); expect(w.state.zones.some((z) => z.look === 'shade_falling')).toBe(false);
  });
  it('ist auch zu besiegen, wenn niemand etwas öffnet oder es gar nichts zu öffnen gibt', () => {
    const { w, b, team } = stage('house_steward', ALL.slice(0, 2), 4); w.state.interactables = []; let t = 0; for (; t < 420 && !b.dead && w.state.run.phase === 'active'; t += 1 / 60) { team.forEach((h, k) => { if (w.actor(h.id)) drive(w, h, { seed: 4 + k * 50 }); }); w.step(); } expect(b.dead).toBe(true);
    const l = [1, 2, 3].map((s) => battle('house_steward', ALL.slice(0, 2), s, { light: false })); console.log('Albrecht im Dunkeln', l.map(tell).join(' | ')); expect(l.filter((f) => f.won).length).toBeGreaterThanOrEqual(2);
  });
  it('sagt Begleitern, was zu öffnen ist, und die Begleiterin öffnet selbst', () => { const { w } = stage('house_steward', ['guardian'], 5, true); for (const h of w.heroes) h.stats.maxHp = h.hp = 1e7; let told = false; for (let i = 0; i < 40 * 60 && !lit(w); i++) { w.step(); told ||= currentOrder(w)?.kind === 'hold'; } expect(told).toBe(true); expect(lit(w)).toBeGreaterThan(0); });
  it('setzt alles ein, kündigt alles an, räumt auf und lässt die Fenster offen', () => {
    const l = [battle('house_steward', ALL.slice(0, 2), 5), battle('house_steward', ALL, 6), battle('house_steward', ['guardian'], 7)], used = new Set(l.flatMap((f) => [...f.casts])); if (l.every((f) => !f.kneels)) used.add('al_curfew'); for (const a of Enemies.get('house_steward').abilities) expect([...used], a).toContain(a);
    for (const f of l) { for (const [k, v] of f.looks) expect(v, k).toBeGreaterThanOrEqual(0.45); for (const [k, v] of f.hard) expect(v, k).toBeGreaterThanOrEqual(0.8); if (!f.won) continue; run(f.w, 0.1); expect(f.w.state.zones.filter((z) => z.team === 'foes')).toHaveLength(0); expect(lit(f.w)).toBe(8); }
  });
});
describe('Beide Bosse', () => {
  it.each(['cloth_weaver', 'house_steward'] as const)('%s verläuft bei gleichem Startwert gleich und hält nur JSON-fähigen Zustand', (id) => {
    const go = () => battle(id, ['guardian'], 9, { max: 90 }), snap = (f: ReturnType<typeof battle>) => [f.w.state.actors.map((a) => [a.defId, a.x, a.z, a.hp]), covers(f.w).map((i) => i.state)], f = go(); expect(snap(f)).toEqual(snap(go())); const { fx: _fx, ...mem } = f.b.mem; expect(() => JSON.stringify(mem)).not.toThrow();
  });
});
