/** Wirkung auf Gefährten mit drei und vier Helden: Wen trifft sie, was stapelt sich, was fällt aus. */
import { describe, expect, it } from 'vitest';
import type { Actor, EffectRef } from '../src/contracts/sim';
import type { ClassId } from '../src/contracts/ids';
import type { World } from '../src/sim/World';
import { knockDown } from '../src/sim/combat/downed';
import { grantBoon, mulEffects, recomputeStats } from '../src/sim/combat/effects';
import { perHead, woundedMate } from '../src/sim/combat/kit';
import { arena, buddy, cast, foe, run } from './combat.kit';

/** Helden in einer Reihe, je 1,5 m auseinander; der erste steht in der Mitte der Fläche. */
function party(...classes: ClassId[]) {
  const { w, p } = arena(classes[0]!), all = [p, ...classes.slice(1).map((c, i) => buddy(w, c, -1.5 * (i + 1)))];
  for (const h of all) h.stats.hpRegen = h.stats.critChance = 0;
  return { w, all: all as [Actor, Actor, Actor, Actor] };
}
const place = (w: World, a: Actor, x: number, z: number) => { a.x = a.px = x; a.z = a.pz = z; w.grid.rebuild(w.state.actors); };
const wear = (w: World, a: Actor, ...effects: EffectRef[]) => { a.setup!.effects = effects; recomputeStats(w, a); };
const share = (a: Actor) => a.hp / a.stats.maxHp;
const hurt = (a: Actor, f: number) => { a.hp = a.stats.maxHp * f; };
const might = (w: World, a: Actor, t: Actor) => mulEffects(w, a, 'outgoing', { target: t, element: 'spirit', heavy: false, tags: [] });
const strike = (w: World, a: Actor, amount: number) => { const hp = a.hp; w.damage(null, a, { amount, flat: true, element: 'physical', dot: true }); return hp - a.hp; };
const TWIN = (value: number): EffectRef => ({ id: 'lg_twin_fates', value });

describe('Auren mehrerer Träger', () => {
  it('Zwillingsschicksal: von zwei Trägern zählt der stärkere, gleich in welcher Reihenfolge sie stehen', () => {
    for (const [first, second] of [[20, 10], [10, 20]] as const) {
      const { w, all: [a, b, c] } = party('guardian', 'arcanist', 'soulcaller'), t = foe(w, a, 6);
      place(w, c, a.x - 0.75, a.z + 1); wear(w, a, TWIN(first)); wear(w, b, TWIN(second)); run(w, 0.1);
      expect(might(w, c, t)).toBeCloseTo(1.2);
    }
  });
  it('Zwillingsschicksal stapelt sich in der Gruppe nicht; zu zweit bleibt es, wie es war', () => {
    const { w, all } = party('guardian', 'soulcaller', 'guardian', 'soulcaller'), t = foe(w, all[0], 6);
    for (const h of all) wear(w, h, TWIN(20)); run(w, 0.1); for (const h of all) expect(might(w, h, t)).toBeCloseTo(1.2);
    const duo = party('guardian', 'soulcaller'), e = foe(duo.w, duo.all[0], 6); for (const h of duo.all) wear(duo.w, h, TWIN(20)); run(duo.w, 0.1); for (const h of duo.all) expect(might(duo.w, h, e)).toBeCloseTo(1.44);
  });
  it('Zwillingsschicksal endet beim Weggehen, der schwächere Träger übernimmt', () => {
    const { w, all: [a, b, c] } = party('guardian', 'arcanist', 'soulcaller'), t = foe(w, a, 6);
    place(w, c, a.x - 0.75, a.z + 1); wear(w, a, TWIN(20)); wear(w, b, TWIN(10)); run(w, 0.1); place(w, a, a.x, a.z + 12); run(w, 0.1); expect(might(w, c, t)).toBeCloseTo(1.1);
    place(w, b, b.x, b.z - 12); run(w, 0.1); expect(might(w, c, t)).toBe(1);
  });
  it('zwei Banner: das stärkere zählt, nach seinem Ende nur noch das schwächere', () => {
    const { w, all: [a, b, c] } = party('guardian', 'guardian', 'soulcaller'); wear(w, a, { id: 'g_banner_ward', value: 10 });
    const inc = () => mulEffects(w, c, 'incoming', { source: null, element: 'physical' }), at = { x: c.x, z: c.z };
    cast(w, a, 'warding_banner', at, 4); cast(w, b, 'warding_banner', at, 1); expect(inc()).toBeCloseTo(0.7); run(w, 5); expect(w.state.zones.filter((z) => z.look === 'warding_banner')).toHaveLength(1); expect(inc()).toBeCloseTo(0.8); run(w, 3); expect(inc()).toBe(1);
  });
  it('Schulterschluss: ein Naher genügt, drei Nahe sind nicht mehr', () => {
    const { w, all: [a, b, c, d] } = party('guardian', 'arcanist', 'shade', 'soulcaller'), t = foe(w, a, 6); grantBoon(w, a.id, 'b_close_ranks'); const near = might(w, a, t); expect(near).toBeGreaterThan(1);
    for (const h of [b, c]) place(w, h, h.x, h.z + 14); expect(might(w, a, t)).toBeCloseTo(near); place(w, d, d.x, d.z + 14); expect(might(w, a, t)).toBe(1);
  });
});

describe('Blutschwur in der Gruppe', () => {
  it('ein getrennter Wächter trägt nichts; der Gefährte erleidet wieder vollen Schaden', () => {
    const { w, all: [g, a, b] } = party('guardian', 'arcanist', 'soulcaller');
    hurt(a, 0.8); cast(w, g, 'oath_link', a, 0.3);
    const bound = [a, b].find((h) => h.mem.g_oath)!, before = strike(w, bound, 40), kept = g.hp;
    g.mem.absent = true; const alone = strike(w, bound, 40);
    expect(alone).toBeGreaterThan(before * 1.5); expect(g.hp).toBe(kept);
    g.mem.absent = false; expect(strike(w, bound, 40)).toBeCloseTo(before);
  });
  it('im Kreis A, B, C, A wird jeder Schaden genau einmal weitergereicht', () => {
    const { w, all: [a, b, c] } = party('guardian', 'guardian', 'guardian'); for (const h of [a, b, c]) h.stats.armor = 0;
    for (const [by, to] of [[a, b], [b, c], [c, a]] as const) { for (const h of [a, b, c]) hurt(h, h === to ? 0.5 : 1); cast(w, by, 'oath_link', by, 0.3); expect(to.mem.g_oath.by).toBe(by.id); }
    for (const h of [a, b, c]) { hurt(h, 0.6); h.statuses = []; }
    const hp = [a.hp, b.hp, c.hp]; expect(strike(w, b, 40)).toBeCloseTo(24); expect(hp[0]! - a.hp).toBeCloseTo(16); expect(c.hp).toBe(hp[2]!);
  });
  it('zwei Wächter für denselben: Er wird nur einmal entlastet, einer trägt den Teil', () => {
    const { w, all: [a, b, c] } = party('guardian', 'guardian', 'soulcaller'); for (const h of [a, b, c]) h.stats.armor = 0; hurt(c, 0.5);
    cast(w, a, 'oath_link', a, 0.3); cast(w, b, 'oath_link', b, 0.3); const hp = [a.hp, b.hp]; hurt(a, 0.8); hurt(b, 0.8); hp[0] = a.hp; hp[1] = b.hp;
    expect(strike(w, c, 40)).toBeCloseTo(24); expect(hp[0]! - a.hp + hp[1]! - b.hp).toBeCloseTo(16);
  });
  it('bindet keinen Getrennten, auch zu zweit', () => {
    const { w, all: [a, b, c] } = party('guardian', 'soulcaller', 'shade'); hurt(b, 0.2); hurt(c, 0.7); b.mem.absent = true; expect(woundedMate(w, a, 12)).toBe(c);
    cast(w, a, 'oath_link', a, 0.3); expect(b.mem.g_oath).toBeUndefined(); expect(c.mem.g_oath.by).toBe(a.id);
    const duo = party('guardian', 'soulcaller'); duo.all[1].mem.absent = true; expect(woundedMate(duo.w, duo.all[0], 12)).toBe(null); duo.all[1].mem.absent = false; expect(woundedMate(duo.w, duo.all[0], 12)).toBe(duo.all[1]);
  });
});

describe('Heilung sucht den Richtigen', () => {
  it('Lebensrückgabe geht an Anwesende, auch wenn das Autoziel den Getrennten nennt, ebenso zu zweit', () => {
    for (const aimed of [false, true]) {
      const { w, all: [a, b, c] } = party('soulcaller', 'guardian', 'shade'); hurt(b, 0.2); hurt(c, 0.5); b.mem.absent = true;
      cast(w, a, 'life_return', aimed ? b : { x: a.x, z: a.z }, 0.6); expect(share(b)).toBeCloseTo(0.2); expect(share(c)).toBeGreaterThan(0.7);
    }
    const { w, all: [a, b] } = party('soulcaller', 'guardian'); hurt(a, 0.5); hurt(b, 0.2); b.mem.absent = true; cast(w, a, 'life_return', b, 0.6); expect(share(b)).toBeCloseTo(0.2); expect(share(a)).toBeGreaterThan(0.6);
  });
  it('der zweite Sprung der Lebensrückgabe überspringt Getrennte', () => {
    const { w, all: [a, b, c, d] } = party('soulcaller', 'guardian', 'shade', 'arcanist'); wear(w, a, { id: 'c_return_leap', value: 50 }); hurt(b, 0.2); hurt(c, 0.3); hurt(d, 0.6); b.mem.absent = true;
    cast(w, a, 'life_return', { x: a.x, z: a.z }, 0.6); expect(share(b)).toBeCloseTo(0.2); expect(share(c)).toBeGreaterThan(0.5); expect(share(d)).toBeGreaterThan(0.7);
  });
  it('Requiem und Lebensrückgabe richten den Anwesenden vor dem Getrennten auf', () => {
    for (const id of ['requiem', 'life_return'] as const) {
      const { w, all: [a, b, c] } = party('soulcaller', 'guardian', 'shade'); knockDown(w, b); knockDown(w, c); b.mem.absent = true;
      cast(w, a, id, { x: a.x, z: a.z }, 0.9); if (id === 'requiem') expect([b.downed, c.downed]).toEqual([true, false]); else { expect(b.revive).toBe(0); expect(c.revive).toBeGreaterThan(0.4); }
    }
  });
  it('Seelentausch und Seelenfunke erreichen den Lebenden, wenn der Nächste am Boden liegt', () => {
    const { w, all: [a, b, c] } = party('soulcaller', 'guardian', 'shade'), e = foe(w, a, 2); knockDown(w, b); hurt(c, 0.5); c.stats.energyRegen = 0; c.energy = 0;
    cast(w, a, 'soul_exchange', e, 0.8); expect(share(c)).toBeGreaterThan(0.6); cast(w, a, 'soul_spark', e, 0.6); expect(c.energy).toBeGreaterThanOrEqual(6);
  });
});

describe('Synergien in der Gruppe', () => {
  /** Gemessen wird nur die Synergie, nicht die eigene Heilung je Treffer */
  const overload = (w: World, by: Actor, from: Actor, e: Actor) => { by.stats.lifesteal = 0; w.status(e, 'shock', 5, { src: from }); w.damage(by, e, { amount: 5, element: 'arcane' }); return w.drain().filter((x) => x.type === 'synergy'); };
  it('Einklang heilt Auslöser und Vorbereiter, nicht den Dritten', () => {
    const { w, all: [a, b, c] } = party('arcanist', 'guardian', 'shade'), e = foe(w, a, 3); grantBoon(w, a.id, 'b_accord'); place(w, b, a.x - 1, a.z); for (const h of [a, b, c]) hurt(h, 0.5);
    expect(overload(w, a, c, e)).toHaveLength(1); expect(share(a)).toBeCloseTo(0.55); expect(share(c)).toBeCloseTo(0.55); expect(share(b)).toBeCloseTo(0.5);
  });
  it('Einklang geht an den nächsten Lebenden, wenn der Vorbereiter gefallen oder tot ist', () => {
    for (const gone of ['downed', 'dead'] as const) {
      const { w, all: [a, b, c] } = party('arcanist', 'guardian', 'shade'), e = foe(w, a, 3); grantBoon(w, a.id, 'b_accord'); for (const h of [a, b]) hurt(h, 0.5);
      knockDown(w, c); if (gone === 'dead') { c.downed = false; c.dead = true; } expect(overload(w, a, c, e)).toHaveLength(1); expect(share(a)).toBeCloseTo(0.55); expect(share(b)).toBeCloseTo(0.55);
    }
  });
  it('ein Getrennter schmälert den Anteil der Anwesenden nicht', () => {
    const { all: [a, b, c, d] } = party('guardian', 'arcanist', 'shade', 'soulcaller'); expect(perHead([a, b, c])).toBeCloseTo(2 / 3); c.mem.absent = true; expect(perHead([a, b, c])).toBe(1); expect(perHead([a, b, c, d])).toBeCloseTo(2 / 3);
  });
  it('die Vorbereitung eines Gefährten geht der eigenen vor, auch wenn drei beteiligt sind', () => {
    const { w, all: [a, b, c] } = party('soulcaller', 'shade', 'arcanist'), e = foe(w, a, 3); w.status(e, 'curse', 5, { src: a }); w.status(e, 'weaken', 5, { src: c }); w.status(e, 'bleed', 5, { src: b }); w.damage(a, e, { amount: 5, element: 'spirit' });
    const ev = w.drain().filter((x) => x.type === 'synergy'); expect(ev.map((x) => [x.id, x.withId]).sort()).toEqual([['blood_rite', b.id], ['soul_harvest', c.id]]);
  });
});
