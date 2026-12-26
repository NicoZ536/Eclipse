/** Fallen, Aufrichten, Rückkehr, Verlassen und Niederlage mit drei und vier Helden mitten im Kampf. */
import { describe, expect, it } from 'vitest';
import { BTN, type Actor, type EffectRef } from '../src/contracts/sim';
import type { ClassId } from '../src/contracts/ids';
import type { World } from '../src/sim/World';
import { BLEEDOUT, FORSAKEN, REVIVE_TIME, knockDown, raiseFallen } from '../src/sim/combat/downed';
import { recomputeStats } from '../src/sim/combat/effects';
import { stagger } from '../src/sim/combat/damage';
import { spiritsOf } from '../src/sim/combat/kit';
import { solidAt } from '../src/sim/movement';
import { arena, cast, foe, has, input, run, setupFor, world } from './combat.kit';

const CLASSES: ClassId[] = ['guardian', 'arcanist', 'shade', 'soulcaller'];
type Four = [Actor, Actor, Actor, Actor];
/** Wächter, Arkanistin, Schattenläufer, Seelenruferin nebeneinander auf freier Fläche */
function group(n: 3 | 4 = 4, effects: Partial<Record<ClassId, EffectRef[]>> = {}): { w: World; all: Four } {
  const { w, p } = arena('guardian', { effects: effects.guardian }), all = [p];
  CLASSES.slice(1, n).forEach((c, k) => { const b = w.addPlayer(setupFor(c, { effects: effects[c] ?? [] })); put(b, p.x - 1.5 * (k + 1), p.z); all.push(b); });
  w.grid.rebuild(w.state.actors); return { w, all: all as Four };
}
const put = (a: Actor, x: number, z: number) => { a.x = a.px = x; a.z = a.pz = z; a.vx = a.vz = a.kx = a.kz = 0; };
const hold = (w: World, ...l: Actor[]) => { for (const a of l) input(w, a.id, { buttons: BTN.interact }); };
const bleed = (w: World, a: Actor) => { knockDown(w, a); a.bleedout = 0.01; run(w, 0.05); expect(a.dead).toBe(true); };
/** Sekunden, bis `a` wieder steht */
const until = (w: World, a: Actor, max = 8) => { let t = 0; while (a.downed && t < max * 60) { w.step(); w.drain(); t++; } return t / 60; };
/** Nichts in der Welt gehört mehr zu einem Gegangenen, alles ist endlich. */
function clean(w: World) {
  for (const a of w.state.actors) {
    for (const k of ['x', 'z', 'hp', 'shield', 'energy', 'ult', 'poise'] as const) expect(Number.isFinite(a[k]), `${a.defId} ${k}`).toBe(true);
    if (a.kind === 'summon' && !a.dead) expect(w.actor(a.ownerId), a.defId).toBeDefined();
    if (a.team === 'foes' && a.mem.target && !a.dead) expect(w.actor(a.mem.target)).toBeDefined();
  }
  for (const z of w.state.zones) if (z.followId) expect(w.actor(z.followId), z.look).toBeDefined();
}

describe('Aufrichten in der Gruppe', () => {
  it('ein Helfer zwischen zwei Gefallenen richtet den näheren auf, nicht beide zugleich', () => {
    const { w, all: [a, b, c, d] } = group(); put(b, a.x + 2, a.z); put(c, a.x + 0.8, a.z); put(d, a.x + 15, a.z); knockDown(w, a); knockDown(w, b); hold(w, c);
    run(w, 1); expect(a.revive).toBeCloseTo(1 / REVIVE_TIME, 1); expect(b.revive).toBe(0); expect(b.bleedout).toBeCloseTo(BLEEDOUT - 1, 1);
    expect(until(w, a)).toBeCloseTo(REVIVE_TIME - 1, 1); expect(b.downed).toBe(true); expect(until(w, b)).toBeCloseTo(REVIVE_TIME, 1); // danach der andere, ohne loszulassen
  });
  it('der höchste Bonus auf Tempo und Leben gilt, gleich welchen Platz der Helfer hat', () => {
    for (const slot of [1, 3] as const) {
      const fx = [{ id: 'revive_speed', value: 60 }, { id: 'revive_hp', value: 20 }], { w, all } = group(4, { [CLASSES[slot]!]: fx, shade: [{ id: 'revive_speed', value: 20 }] }), a = all[0];
      for (const h of all) recomputeStats(w, h); put(all[1], a.x + 1, a.z); put(all[2], a.x - 1, a.z); put(all[3], a.x, a.z + 1); knockDown(w, a); hold(w, ...all.slice(1));
      expect(until(w, a)).toBeCloseTo(REVIVE_TIME / (1.8 * 1.6), 1); expect(a.hp / a.stats.maxHp, `Platz ${slot}`).toBeCloseTo(0.6, 2);
    }
  });
  it('wer taumelt, fällt, sich entfernt oder geht, zählt ab da nicht mehr; der Rest hilft weiter', () => {
    const { w, all: [a, b, c, d] } = group(); put(b, a.x + 1, a.z); put(c, a.x - 1, a.z); put(d, a.x, a.z + 1); knockDown(w, a); hold(w, b, c, d);
    const rate = (f: () => void) => { f(); const r = a.revive; run(w, 0.1); return ((a.revive - r) / 0.1) * REVIVE_TIME; };
    expect(rate(() => {})).toBeCloseTo(1.8, 1); expect(rate(() => stagger(w, b))).toBeCloseTo(1.5, 1); expect(rate(() => knockDown(w, d))).toBeCloseTo(1, 1);
    expect(rate(() => w.playerLeft(c.id))).toBeLessThan(0); run(w, 0.5); expect(a.revive).toBeGreaterThan(0); expect(a.downed).toBe(true); expect(until(w, a)).toBeLessThan(REVIVE_TIME); expect(w.state.run.phase).toBe('active'); clean(w);
  });
  it('Gefallene richten einander nicht auf', () => { const { w, all: [a, b] } = group(); knockDown(w, a); knockDown(w, b); hold(w, a, b); run(w, 4); expect([a.revive, b.revive]).toEqual([0, 0]); });
  it('Lebensrückgabe und Requiem heben den nächsten Gefallenen, der andere bleibt liegen', () => {
    const { w, all: [a, b, , d] } = group(); foe(w, a, 6); put(a, d.x + 3, d.z); put(b, d.x + 6, d.z); knockDown(w, a); knockDown(w, b);
    cast(w, d, 'life_return', d); expect(a.revive).toBeCloseTo(0.5, 1); expect(b.revive).toBe(0); cast(w, d, 'life_return', d); expect(w.isAlive(a)).toBe(true); expect(b.downed).toBe(true);
    knockDown(w, a); cast(w, d, 'requiem', d); expect(w.isAlive(a)).toBe(true); expect(b.downed).toBe(true); run(w, 1); expect(w.state.zones.some((z) => z.look === 'life_thread')).toBe(false);
  });
});

describe('Rückkehr der Verbluteten', () => {
  it('genau einmal, mit sauberen Werten und ohne Reste des alten Lebens', () => {
    for (const [slot, ult] of [[0, 'wrath_of_oath'], [1, 'absolute_zero'], [2, 'dance_of_darkness']] as const) {
      const { w, all } = group(), a = all[slot]; foe(w, all[0], 4); cast(w, a, ult, a, 0.6); for (const id of ['burn', 'root', 'haste'] as const) w.status(a, id, 30); a.shield = 50; a.mem.dash = { dir: 0, speed: 20, t: 0, dur: 5, h: 2 }; a.y = 1; input(w, a.id, { mx: 1, buttons: BTN.guard });
      bleed(w, a); run(w, 4); expect(w.actor(a.id)).toBe(a); raiseFallen(w, all[3]); raiseFallen(w, all[3]); expect(w.drain().filter((e) => e.type === 'revived')).toHaveLength(1);
      expect([a.dead, a.downed, a.action, a.shield, a.y, a.revive, a.mem.dash, a.mem.g_wrath]).toEqual([false, false, null, 0, 0, 0, undefined, undefined]); expect(a.hp).toBeCloseTo(a.stats.maxHp * 0.4, 5); expect(a.statuses.map((s) => s.id)).toEqual(['invulnerable']);
      expect(w.state.zones.filter((z) => z.followId === a.id)).toEqual([]); input(w, a.id, { mx: 1 }); const x = a.x; run(w, 2); expect(a.x - x).toBeGreaterThan(2); expect(has(a, 'invulnerable')).toBe(false); knockDown(w, a); expect(a.bleedout).toBe(BLEEDOUT);
    }
  });
  it('kommt auch zurück, wenn die Gruppe inzwischen auf zwei geschrumpft ist; auch ein Paar kehrt zurück', () => {
    const { w, all: [a, b, c] } = group(3); bleed(w, b); w.playerLeft(c.id); expect(w.players).toHaveLength(2); raiseFallen(w, a); expect(b.dead).toBe(false); expect(w.isAlive(b)).toBe(true);
    const duo = arena('guardian'), q = duo.w.addPlayer(setupFor('shade')); bleed(duo.w, q); raiseFallen(duo.w, duo.p); expect(q.dead).toBe(false); expect(duo.w.isAlive(q)).toBe(true); expect(q.hp).toBeCloseTo(q.stats.maxHp * 0.4, 5);
    const last = arena('guardian'); last.w.addPlayer(setupFor('shade')); for (const h of last.w.players) bleed(last.w, h); raiseFallen(last.w, last.p); expect(last.w.players.every((h) => h.dead)).toBe(true); // liegt niemand mehr auf den Beinen, ist es vorbei
  });
  it('steht auch dann frei, wenn der Helfer an der Wand lehnt', () => {
    const { w, p } = world({ seed: 5, empty: true }), all = [p, ...CLASSES.slice(1).map((c) => w.addPlayer(setupFor(c)))], m = w.map; for (const h of all.slice(1)) bleed(w, h);
    for (let i = 0; i < 40; i++) { const r = m.rooms[i % m.rooms.length]!, an = i * 1.7, at = w.freeSpot(r.x + Math.sin(an) * r.r, r.z + Math.cos(an) * r.r, p.radius); put(p, at.x, at.z); raiseFallen(w, p); for (const h of all.slice(1)) { expect(solidAt(m, h.x, h.z)).toBeFalsy(); expect(Math.hypot(h.x - p.x, h.z - p.z)).toBeLessThan(8); h.downed = false; h.dead = true; } }
  });
});

describe('Niederlage', () => {
  it('steht nur noch ein Getrennter, geht der Lauf weiter; ist sein Platz frei, endet er genau einmal', () => {
    for (const last of [undefined, 'c_healer'] as const) {
      const { w, all: [a, b, c] } = group(3); c.mem.absent = true; bleed(w, a); knockDown(w, b); run(w, 1); expect(w.state.run.phase).toBe('active');
      w.playerLeft(c.id, last); const ends = run(w, 1).filter((e) => e.type === 'runEnd'); expect(ends).toHaveLength(1); expect(w.state.run.phase).toBe('failed');
    }
  });
  it('sind alle Verbundenen verblutet, warten sie nur kurz auf den Getrennten; kehrt er zurück, geht es weiter', () => {
    const { w, all: [a, b, c] } = group(3); c.mem.absent = true; bleed(w, a); knockDown(w, b); run(w, FORSAKEN + 2); expect(w.state.run.phase, 'einer liegt noch').toBe('active'); b.bleedout = 0.01; run(w, FORSAKEN - 1); expect(w.state.run.phase).toBe('active');
    c.mem.absent = false; run(w, 5); expect(w.state.run.phase).toBe('active'); c.mem.absent = true; run(w, FORSAKEN - 1); expect(w.state.run.phase, 'zählt neu').toBe('active'); expect(run(w, 2).filter((e) => e.type === 'runEnd')).toHaveLength(1); expect(w.state.run.phase).toBe('failed');
  });
  it('fehlen alle, zählt die Frist nicht', () => { const { w, all } = group(3); for (const h of all) h.mem.absent = true; bleed(w, all[0]); run(w, FORSAKEN + 5); expect(w.state.run.phase).toBe('active'); });
  it('zwei gehen im selben Tick: Der Letzte bekommt einen Begleiter, der ihn aufrichtet, kämpft und folgt', () => {
    const { w, all: [a, b, c] } = group(3), e = foe(w, a, 5); w.damage(a, e, { amount: 1, element: 'physical' }); knockDown(w, a); w.playerLeft(b.id, 'c_healer'); w.playerLeft(c.id, 'c_healer');
    const mates = w.heroes.filter((h) => h.kind === 'companion'); expect(mates).toHaveLength(1); const m = mates[0]!; expect(m.ownerId).toBe(a.id); expect(until(w, a, 8)).toBeLessThan(6); expect(w.state.run.phase).toBe('active');
    const hp = e.hp; run(w, 4); expect(e.hp).toBeLessThan(hp); e.hp = 0.1; w.damage(a, e, { amount: 1e9, flat: true, element: 'physical' }); put(a, a.x - 14, a.z); run(w, 4); expect(Math.hypot(m.x - a.x, m.z - a.z)).toBeLessThan(6);
    knockDown(w, a); run(w, 0.1); expect(w.state.run.phase).toBe('active'); knockDown(w, m); run(w, 0.1); expect(w.state.run.phase).toBe('failed'); clean(w);
  });
});

describe('Verlassen mitten im Kampf', () => {
  it('Geister des Gegangenen vergehen, auch noch entstehende; die der anderen bleiben', () => {
    const { w, all: [a, , c, d] } = group(); foe(w, a, 4); cast(w, d, 'spirit_guardian', a); cast(w, c, 'night_of_knives', c, 0.8); cast(w, d, 'army_of_lost', d, 0.75); expect(spiritsOf(w, d).length).toBeGreaterThan(1); const shades = spiritsOf(w, c).length; expect(shades).toBe(3);
    w.playerLeft(d.id); run(w, 1.2); clean(w); expect(spiritsOf(w, d)).toEqual([]); expect(spiritsOf(w, c)).toHaveLength(shades);
  });
  it('Blutschwur: Geht der Geber, verschwindet der Ring und der Schaden trifft voll; geht der Nehmer, trägt der Wächter nichts mehr', () => {
    const hurt = (w: World, t: Actor) => { const hp = t.hp; w.damage(null, t, { amount: 20, flat: true, element: 'physical', dot: true }); return hp - t.hp; };
    const one = group(), [a, b] = one.all; const full = hurt(one.w, b); b.hp *= 0.5; cast(one.w, a, 'oath_link', b, 0.5); b.statuses = []; expect(hurt(one.w, b)).toBeCloseTo(full * 0.6, 1); one.w.playerLeft(a.id); expect(one.w.state.zones.some((z) => z.look === 'oath_ring')).toBe(false); expect(hurt(one.w, b)).toBeCloseTo(full, 1); run(one.w, 1); clean(one.w);
    const two = group(), [g, m] = two.all; m.hp *= 0.5; cast(two.w, g, 'oath_link', m, 0.5); two.w.playerLeft(m.id); run(two.w, 0.1); clean(two.w); const hp = g.hp; run(two.w, 1); expect(g.hp).toBeGreaterThanOrEqual(hp); expect(two.w.state.zones.some((z) => z.look === 'oath_ring')).toBe(false);
  });
  it.each([['guardian', 'bulwark'], ['guardian', 'challenge'], ['guardian', 'wrath_of_oath'], ['arcanist', 'absolute_zero'], ['shade', 'dance_of_darkness'], ['shade', 'markprey'], ['shade', 'venom_fan'], ['shade', 'shadow_snare'], ['soulcaller', 'soul_bind'], ['soulcaller', 'soul_well'], ['soulcaller', 'requiem']] as const)('%s geht während „%s“', (cls, id) => {
    for (const sec of [0.1, 0.6]) {
      const { w, all } = group(), a = all[CLASSES.indexOf(cls)]!, wolf = w.spawnEnemy('lost', all[0].x + 3, all[0].z + 1), e = foe(w, all[0], 3); wolf.hp = wolf.stats.maxHp = 1e6; foe(w, all[0], 4, 2); wolf.mem.alert = true; cast(w, a, id, e, sec); expect(w.isAlive(a)).toBe(true);
      w.playerLeft(a.id); run(w, 1); clean(w); run(w, 11); clean(w); const left = new Set(w.players.map((h) => h.id)); expect(w.state.zones.filter((z) => !w.actor(z.ownerId))).toEqual([]); expect(w.state.projectiles).toEqual([]);
      for (const f of w.state.actors) for (const s of f.statuses) expect(s.t, `${f.defId} ${s.id}`).toBeLessThan(9); expect(left.size).toBe(3); expect(w.players.some((h) => h.id === wolf.mem.target) || !w.isAlive(wolf)).toBe(true);
    }
  });
});

describe('Zuflucht', () => {
  it('keiner fällt, ein Vierter stößt mitten in der Übung dazu und steht frei; geht ein Rufer, gehen seine Geister', () => {
    const { w, p } = world({ region: 'hub' }), d = w.addPlayer(setupFor('soulcaller')); w.addPlayer(setupFor('shade')); run(w, 0.5); cast(w, d, 'spirit_guardian', d); knockDown(w, p); expect([p.downed, p.hp]).toEqual([false, p.stats.maxHp]);
    const last = w.addPlayer(setupFor('arcanist')); run(w, 0.5); expect(solidAt(w.map, last.x, last.z)).toBeFalsy(); expect(w.isAlive(last)).toBe(true); expect(w.players).toHaveLength(4); expect(spiritsOf(w, d)).toHaveLength(1);
    expect(w.playerLeft(d.id, 'c_healer')).toBeNull(); run(w, 0.1); clean(w); expect(w.state.run.phase).toBe('hub');
  });
});
