import { describe, expect, it } from 'vitest';
import { runEffects } from '../src/sim/combat/effects';
import { BTN } from '../src/contracts/sim';
import type { Actor, EffectRef } from '../src/contracts/sim';
import type { ClassId } from '../src/contracts/ids';
import { CLASS_IDS } from '../src/contracts/ids';
import type { World } from '../src/sim/World';
import { grantBoon, rollBoons } from '../src/sim/combat/boons';
import { stagger } from '../src/sim/combat/damage';
import { spiritsOf } from '../src/sim/combat/kit';
import { stacksOf } from '../src/sim/combat/status';
import { cooldownOf } from '../src/sim/combat/actions';
import { Abilities, Boons, Classes, Effects, Enemies } from '../src/sim/registry';
import { arena, buddy, cast, dealt, foe as liveFoe, has, input, run, script } from './combat.kit';

/** Zielscheibe ohne Widerstände, die nicht angreift. */
function foe(w: World, p: Actor, dx?: number, dz?: number, hp?: number): Actor {
  const e = liveFoe(w, p, dx, dz, hp);
  e.mem.awakened = true;
  e.mem.fx = [];
  for (const id of Enemies.get(e.defId).abilities) e.cooldowns[id] = 1e9;
  return e;
}
/** Welt mit einem Segen auf dem angegebenen Rang (0 = ohne). */
function blessed(id: string, rank = 1, cls: ClassId = Boons.get(id).classId ?? 'guardian') {
  const o = arena(cls);
  for (let i = 0; i < rank; i++) grantBoon(o.w, o.p.id, id);
  if (id !== 'b_honed_dark') o.p.stats.critChance = 0;
  o.w.drain();
  return o;
}
const strike = (w: World, p: Actor, e: Actor, amount = 1, o: { heavy?: boolean; element?: 'physical' | 'fire' | 'arcane'; tags?: string[] } = {}) =>
  w.damage(p, e, { amount, element: 'physical', ...o }) / p.stats.power;
const about = (v: number, want: number, tol = 0.07) => {
  expect(v).toBeGreaterThan(want * (1 - tol));
  expect(v).toBeLessThan(want * (1 + tol));
};
const near = (v: number, want: number) => expect(v).toBeCloseTo(want, 4);
/** Betrag eines Segens beim Rang, wie er auch im Text steht. */
const val = (id: string, rank = 1, i = 0) => Math.abs(Boons.get(id).effects(rank)[i]!.value),
  pct = (id: string, rank = 1, i = 0) => val(id, rank, i) / 100;
const slay = (w: World, p: Actor, e: Actor) => {
  e.hp = 1;
  w.damage(p, e, { amount: 1, element: 'physical' });
};
const hurt = (w: World, p: Actor, amount = 40) => {
  const h = p.hp;
  w.damage(null, p, { amount, flat: true, element: 'fire' });
  return (h - p.hp) / amount;
};
const fx = (ev: ReturnType<typeof run>, id: string) => ev.filter((x) => x.type === 'fx' && x.fx === id).length;
/** Rolle nach links; `at` = Zeitpunkt eines Angriffs währenddessen. */
function roll(w: World, p: Actor, sec = 0.6, at?: number, by?: Actor) {
  p.stamina = 100;
  input(w, p.id, { mx: -1, buttons: BTN.dodge });
  const ev = run(w, at ?? 0.05);
  if (at !== undefined) w.damage(by ?? null, p, { amount: 20, flat: true, element: 'physical' });
  input(w, p.id, {});
  ev.push(...run(w, sec - (at ?? 0.05)));
  return ev;
}
function parry(w: World, p: Actor, e: Actor) {
  run(w, 0.5);
  input(w, p.id, { aimX: e.x, aimZ: e.z, buttons: BTN.guard });
  run(w, 0.05);
  w.damage(e, p, { amount: 20, flat: true, element: 'physical' });
  expect(w.events.some((x) => x.type === 'parry')).toBe(true);
}

describe('Segen: Vertrag', () => {
  const all = Boons.all();
  it('32 Segen: 20 allgemeine, je Klasse drei, alle Seltenheiten', () => {
    expect(all.length).toBe(32);
    expect(all.filter((b) => !b.classId).length).toBe(20);
    for (const c of CLASS_IDS) expect(all.filter((b) => b.classId === c).length, c).toBe(3);
    for (const r of ['common', 'rare', 'epic']) expect(all.filter((b) => b.rarity === r).length).toBeGreaterThanOrEqual(5);
    expect(new Set(all.map((b) => b.name)).size).toBe(32);
  });
  it('Texte zeigen die Werte des Rangs, Effekte existieren, jeder Rang ist stärker', () => {
    for (const b of all) {
      expect(b.icon).toBe(b.id);
      expect(b.maxRank).toBeGreaterThanOrEqual(1);
      expect(b.maxRank).toBeLessThanOrEqual(3);
      expect(b.effects(0)).toEqual([]);
      for (let r = 1; r <= b.maxRank; r++) {
        const e = b.effects(r),
          d = b.desc(r);
        expect(d, b.id).not.toMatch(/[{}[\]]|undefined|NaN/);
        for (const x of e) {
          expect(Effects.find(x.id), x.id).toBeTruthy();
          expect(d, `${b.id} Rang ${r}`).toContain(String(Math.abs(x.value)).replace('.', ','));
        }
        if (r > 1) {
          expect(d).not.toBe(b.desc(r - 1));
          e.forEach((x, i) => expect(Math.abs(x.value), b.id).toBeGreaterThan(Math.abs(b.effects(r - 1)[i]!.value)));
        }
      }
    }
  });
  const fit: Record<string, ClassId> = { b_deep_winter: 'arcanist', b_woven_stars: 'arcanist', b_accord: 'arcanist' };
  /** Erstes Drehbuch, das der Held mit und ohne Effekt übersteht (die Gegner darin sind echt). */
  const differs = (cls: ClassId, effects: EffectRef[]) => {
    for (const seed of [7, 11, 19, 23, 31, 47])
      try {
        return script(cls, effects, { seed }) !== script(cls, [], { seed });
      } catch (e) {
        if (!String(e).includes('ließ sich nicht wirken')) throw e; /* Held gefallen: anderer Startwert */
      }
    throw new Error('kein Startwert übersteht das Drehbuch');
  };
  // Zwischen zwei Herzschlägen ändert nur Abklingzeiten, die das Drehbuch selbst löscht: eigener Test unter „Seltene Segen“.
  for (const b of all.filter((x) => x.id !== 'b_perfect_moment'))
    it(`${b.id} verändert den Kampfverlauf`, () => {
      expect(differs(b.classId ?? fit[b.id] ?? 'guardian', b.effects(b.maxRank))).toBe(true);
    }, 30000);
});

describe('Segen: Auswahl und Vergabe', () => {
  it('bietet weder Duplikate noch fremde Klassen noch ausgebaute Segen an', () => {
    for (const cls of CLASS_IDS) {
      const { w, p } = arena(cls),
        maxed = ['b_blood_price', 'b_ember_touch', 'b_moon_ward'];
      for (const id of maxed) for (let i = 0; i < 5; i++) grantBoon(w, p.id, id);
      const seen = new Set<string>();
      for (let i = 0; i < 300; i++) {
        const l = rollBoons(w, p.id, 3);
        expect(l.length).toBe(3);
        expect(new Set(l.map((b) => b.id)).size).toBe(3);
        for (const b of l) {
          seen.add(b.id);
          expect(b.classId ?? cls).toBe(cls);
          expect(maxed).not.toContain(b.id);
          expect(b.rank).toBeLessThanOrEqual(b.maxRank);
        }
      }
      expect(seen.size, cls).toBe(20); // 20 allgemeine + 3 eigene − 3 ausgebaute
    }
  });
  it('nennt den Rang nach der Wahl und liefert höchstens, was übrig ist', () => {
    const { w, p } = arena('shade');
    grantBoon(w, p.id, 'b_ember_touch');
    const all = rollBoons(w, p.id, 99);
    expect(all.length).toBe(23);
    expect(all.find((b) => b.id === 'b_ember_touch')!.rank).toBe(2);
    expect(all.find((b) => b.id === 'b_accord')!.rank).toBe(1);
    for (const b of all) for (let i = 0; i < 3; i++) grantBoon(w, p.id, b.id);
    expect(rollBoons(w, p.id)).toEqual([]);
  });
  it('ist bei gleichem Startwert deterministisch', () => {
    const go = (seed: number) => {
      const { w, p } = arena('arcanist', { seed });
      return Array.from({ length: 10 }, () =>
        rollBoons(w, p.id)
          .map((b) => b.id)
          .join(),
      ).join('|');
    };
    expect(go(5)).toBe(go(5));
    expect(go(5)).not.toBe(go(6));
  });
  it('grantBoon erhöht den Rang bis zum Höchstwert, wirkt sofort und meldet sich', () => {
    const { w, p } = arena('guardian'),
      c = p.stats.critChance;
    w.drain();
    const ranks: number[] = [];
    for (let i = 1; i <= 4; i++) {
      grantBoon(w, p.id, 'b_honed_dark');
      ranks.push(w.state.run.boons[p.id]!.find((b) => b.id === 'b_honed_dark')!.rank);
      near(p.stats.critChance, c + pct('b_honed_dark', Math.min(3, i)));
    }
    expect(ranks).toEqual([1, 2, 3, 3]);
    expect(w.drain().filter((x) => x.type === 'boon').length).toBe(4);
    expect(w.state.run.boons[p.id]!.length).toBe(1);
    p.hp = p.stats.maxHp / 2;
    grantBoon(w, p.id, 'b_blood_price');
    near(p.hp / p.stats.maxHp, 0.5);
  });
});

describe('Gewöhnliche Segen', () => {
  it('Glutfinger: leichte Treffer entzünden mit der genannten Chance 4 s lang', () => {
    const { w, p } = blessed('b_ember_touch', 2),
      e = foe(w, p);
    let n = 0;
    for (let i = 0; i < 600; i++) {
      strike(w, p, e, 0.01, { tags: ['light'] });
      if (has(e, 'burn')) {
        n++;
        near(e.statuses.find((s) => s.id === 'burn')!.dur, 4);
        w.clearStatus(e, 'burn');
      }
    }
    about(n / 600, pct('b_ember_touch', 2), 0.18);
    for (let i = 0; i < 50; i++) strike(w, p, e, 0.01, { tags: ['heavy'], heavy: true });
    expect(has(e, 'burn')).toBe(false);
  });
  it('Steinerne Ruhe: erst nach 1 s Stillstand, endet mit dem ersten Schritt', () => {
    const { w, p } = blessed('b_stone_calm', 3);
    const ratio = () => {
      p.hp = p.stats.maxHp;
      let s = 0;
      for (let i = 0; i < 40; i++) {
        p.hp = p.stats.maxHp;
        s += hurt(w, p);
      }
      return s / 40;
    };
    input(w, p.id, { mx: 0.5 });
    run(w, 0.3);
    const open = ratio();
    input(w, p.id, {});
    run(w, 0.8);
    about(ratio() / open, 1, 0.03);
    run(w, 0.4);
    about(ratio() / open, 1 - pct('b_stone_calm', 3), 0.03);
    expect(w.state.zones.some((z) => z.look === 'stone_calm')).toBe(true);
    input(w, p.id, { mx: 1 });
    run(w, 0.05);
    about(ratio() / open, 1, 0.03);
    expect(w.state.zones.length).toBe(0);
  });
  it('Gesammelte Wucht: nur der nächste schwere Angriff nach einer Fähigkeit', () => {
    const go = (rank: number, prep: boolean, wait = 0) => {
      const { w, p } = blessed('b_gathered_force', rank),
        e = foe(w, p, 1.8),
        o = foe(w, p, 0, 30);
      if (prep) cast(w, p, 'unyielding', o, 0.9);
      run(w, wait);
      const d: number[] = [];
      for (let i = 0; i < 2; i++) {
        const b = dealt(e);
        cast(w, p, 'sword_shield_h', e, 0.95);
        d.push(dealt(e) - b);
        e.x = e.px = p.x + 1.8;
      }
      return d;
    };
    const plain = go(0, true);
    about(go(2, true)[0]! / plain[0]!, 1 + pct('b_gathered_force', 2), 0.13);
    about(go(2, true)[1]! / plain[1]!, 1, 0.13);
    about(go(2, false)[0]! / plain[0]!, 1, 0.13);
    about(go(2, true, 6)[0]! / plain[0]!, 1, 0.13);
  });
  it('Langer Atem: billigere Rolle, mehr Tempo', () => {
    const cost = (r: number) => {
      const { w, p } = blessed('b_long_breath', r);
      p.stats.staminaRegen = 0;
      input(w, p.id, { mx: -1, buttons: BTN.dodge });
      w.step();
      return { c: 100 - p.stamina, v: p.stats.moveSpeed };
    };
    const a = cost(3),
      b = cost(0);
    near(a.c / b.c, 1 - pct('b_long_breath', 3));
    near(a.v / b.v, 1 + pct('b_long_breath', 3, 1));
  });
  it('Geschliffenes Dunkel: kritische Werte', () => {
    const a = blessed('b_honed_dark', 2).p.stats,
      b = arena('guardian').p.stats;
    near(a.critChance - b.critChance, pct('b_honed_dark', 2));
    near(a.critDamage - b.critDamage, pct('b_honed_dark', 2, 1));
  });
  it('Rote Neige: heilt nur unter 40 % Leben', () => {
    const { w, p } = blessed('b_crimson_ebb', 1),
      e = foe(w, p);
    p.hp = p.stats.maxHp * 0.5;
    let h = p.hp;
    strike(w, p, e);
    expect(p.hp).toBe(h);
    p.hp = h = p.stats.maxHp * 0.3;
    near(strike(w, p, e) * p.stats.power * pct('b_crimson_ebb'), p.hp - h);
  });
  it('Raureifspur: Wolke am Absprungort mit Schaden je Sekunde und Unterkühlung', () => {
    const { w, p } = blessed('b_frost_trail', 1),
      e = foe(w, p, 1),
      far = foe(w, p, 6);
    roll(w, p, 0.5);
    const v = pct('b_frost_trail');
    about(dealt(e) / p.stats.power, v);
    expect(has(e, 'chill')).toBe(true);
    expect(dealt(far)).toBe(0);
    run(w, 1);
    about(dealt(e) / p.stats.power, 2 * v);
    run(w, 3);
    about(dealt(e) / p.stats.power, 3 * v);
    expect(w.state.zones.length).toBe(0);
  });
  it('Schulter an Schulter: wirkt nur bis 8 m neben dem lebenden Partner', () => {
    const { w, p } = blessed('b_close_ranks', 2),
      b = buddy(w),
      e = foe(w, p);
    about(strike(w, p, e), 1.11);
    let s = 0;
    const avg = () => {
      s = 0;
      for (let i = 0; i < 40; i++) {
        p.hp = p.stats.maxHp;
        s += hurt(w, p);
      }
      return s / 40;
    };
    const close = avg();
    b.x = p.x - 9;
    about(strike(w, p, e), 1);
    about(close / avg(), 0.92, 0.03);
    b.x = p.x - 1;
    b.downed = true;
    about(strike(w, p, e), 1);
  });
  it('Abendernte: mehr Schaden unter 35 % Leben, Energie je Kill', () => {
    const { w, p } = blessed('b_dusk_harvest', 3),
      e = foe(w, p);
    about(strike(w, p, e), 1);
    e.hp = e.stats.maxHp * 0.34;
    about(strike(w, p, e), 1 + pct('b_dusk_harvest', 3));
    p.energy = 10;
    slay(w, p, e);
    near(p.energy, 10 + val('b_dusk_harvest', 3, 1));
  });
});

describe('Seltene Segen', () => {
  it('Giftiger Abschied: jede Sekunde 10 % Schaden und Giftstapel', () => {
    const { w, p } = blessed('b_venom_wake', 2),
      e = foe(w, p, 1),
      ev = roll(w, p, 0.4);
    expect(stacksOf(e, 'poison')).toBe(val('b_venom_wake', 2));
    about(ev.flatMap((x) => (x.type === 'hit' && !x.dot ? [x.amount] : [])).reduce((a, x) => a + x, 0) / p.stats.power, 0.1, 0.25);
    run(w, 1);
    expect(stacksOf(e, 'poison')).toBe(2 * val('b_venom_wake', 2));
    run(w, 2);
    expect(stacksOf(e, 'poison')).toBe(Math.min(8, 4 * val('b_venom_wake', 2)));
    run(w, 0.8);
    expect(w.state.zones.length).toBe(0);
  });
  it('Mondschild: nur bei nahen Gegnern, alle 12 s', () => {
    const { w, p } = blessed('b_moon_ward', 2);
    run(w, 1);
    expect(p.shield).toBe(0);
    foe(w, p, 5);
    run(w, 0.05);
    near(p.shield / p.stats.maxHp, pct('b_moon_ward', 2));
    p.shield = 0;
    run(w, 11.5);
    expect(p.shield).toBe(0);
    run(w, 0.6);
    near(p.shield / p.stats.maxHp, pct('b_moon_ward', 2));
    p.shield = 0;
    foe(w, p, 5);
    const q = blessed('b_moon_ward', 1);
    foe(q.w, q.p, 14);
    run(q.w, 0.2);
    expect(q.p.shield).toBe(0);
  });
  it('Zorn der Sechs: genau der sechste Treffer, Ziel plus zwei weitere, höchstens alle 1,5 s', () => {
    const { w, p } = blessed('b_storm_tally', 1),
      e = foe(w, p),
      o = [3.5, 5, 6.5].map((x) => foe(w, p, x)),
      v = pct('b_storm_tally'),
      hit = (n: number, amount = 0.001) => {
        for (let i = 0; i < n; i++) {
          strike(w, p, e, amount);
          w.step();
        }
      };
    hit(5);
    expect(dealt(o[0]!)).toBe(0);
    const d = dealt(e);
    hit(1);
    about((dealt(e) - d) / p.stats.power, v);
    for (const x of o.slice(0, 2)) about(dealt(x) / p.stats.power, v);
    expect(dealt(o[2]!)).toBe(0);
    const n = dealt(o[0]!);
    hit(12);
    expect(dealt(o[0]!)).toBe(n);
    run(w, 1.4);
    hit(1);
    expect(dealt(o[0]!)).toBeGreaterThan(n); // Zähler läuft weiter, die Sperre hält
    const q = blessed('b_storm_tally', 1),
      t = foe(q.w, q.p);
    for (let i = 0; i < 20; i++) strike(q.w, q.p, t, 0.001);
    q.w.step();
    expect(fx(q.w.drain(), 'chain_lightning')).toBe(0); // ein Schwung durch viele zählt einmal
  });
  it('Berstende Hüllen: Kill verletzt 3 m, Kettenreaktion bleibt endlich', () => {
    const { w, p } = blessed('b_bursting_husks', 1),
      e = foe(w, p, 3),
      n = foe(w, p, 5),
      far = foe(w, p, 8);
    slay(w, p, e);
    about(dealt(n) / p.stats.power, 0.8);
    expect(dealt(far)).toBe(0);
    for (let i = 0; i < 20; i++) foe(w, p, 3 + (i % 5) * 0.5, -1 + Math.floor(i / 5) * 0.5, 1);
    slay(w, p, foe(w, p, 3));
    expect(w.state.actors.filter((a) => a.team === 'foes' && a.dead).length).toBeGreaterThan(5);
  });
  it('Zwischen zwei Herzschlägen: perfekte Rolle und Parade, nicht die späte Rolle', () => {
    const v = val('b_perfect_moment'),
      go = (at: number) => {
        const { w, p } = blessed('b_perfect_moment', 1);
        p.cooldowns.probe = 9;
        roll(w, p, at, at);
        return p.cooldowns.probe!;
      };
    expect(go(0.05)).toBeCloseTo(9 - 0.05 - v, 1);
    expect(go(0.25)).toBeCloseTo(8.75, 1);
    const { w, p } = blessed('b_perfect_moment', 2),
      e = foe(w, p);
    p.cooldowns.probe = 9;
    parry(w, p, e);
    expect(p.cooldowns.probe).toBeCloseTo(9 - 0.55 - val('b_perfect_moment', 2), 1);
    // Sperrzeit 4 s
    const left = p.cooldowns.probe!;
    runEffects(w, p, 'onParry', { source: e });
    expect(p.cooldowns.probe).toBe(left);
    run(w, 4);
    runEffects(w, p, 'onParry', { source: e });
    expect(p.cooldowns.probe).toBeCloseTo(left - 4 - val('b_perfect_moment', 2), 1);
  });
  const shatter = (w: World, p: Actor, e: Actor) => {
    w.status(e, 'freeze', 5, { src: p });
    strike(w, p, e, 0.001, { heavy: true });
  };
  it('Verwobene Sterne: Synergien stärker, auch als Vorbereiter', () => {
    const go = (r: number) => {
      const { w, p } = blessed('b_woven_stars', r),
        e = foe(w, p);
      shatter(w, p, e);
      return dealt(e);
    };
    about(go(3) / go(0), 1 + pct('b_woven_stars', 3), 0.13);
    const duo = (r: number) => {
      const { w, p } = blessed('b_woven_stars', r),
        b = buddy(w),
        e = foe(w, p);
      b.stats.critChance = 0;
      w.status(e, 'freeze', 5, { src: p });
      strike(w, b, e, 0.001, { heavy: true });
      return dealt(e);
    };
    about(duo(3) / duo(0), 1 + pct('b_woven_stars', 3), 0.13);
  });
  it('Einklang: heilt beide, höchstens einmal je Sekunde', () => {
    const { w, p } = blessed('b_accord', 1),
      b = buddy(w),
      e = foe(w, p),
      o = foe(w, p, 2, 2);
    p.stats.hpRegen = b.stats.hpRegen = 0;
    p.hp = b.hp = 50;
    shatter(w, p, e);
    shatter(w, p, o);
    const v = pct('b_accord');
    near(p.hp, 50 + p.stats.maxHp * v);
    near(b.hp, 50 + b.stats.maxHp * v);
    run(w, 1.1);
    shatter(w, p, foe(w, p, 2, -2));
    near(p.hp, 50 + p.stats.maxHp * v * 2);
  });
  it('Schwarze Sonne: schnellere Ladung, Ermächtigung nur nach ausgeführter Ultimate', () => {
    const gain = (r: number) => {
      const { w, p } = blessed('b_black_sun', r),
        e = foe(w, p);
      for (let i = 0; i < 20; i++) strike(w, p, e);
      return p.ult;
    };
    about(gain(2) / gain(0), 1 + val('b_black_sun', 2) / 100, 0.05);
    const { w, p } = blessed('b_black_sun', 1),
      id = Classes.get('guardian').ultimate;
    cast(w, p, id, { x: p.x + 1, z: p.z }, 0.05);
    expect(has(p, 'empower')).toBe(false);
    run(w, 1);
    near(p.statuses.find((s) => s.id === 'empower')!.dur, val('b_black_sun', 1, 1));
    const c = blessed('b_black_sun', 1);
    cast(c.w, c.p, id, { x: c.p.x + 1, z: c.p.z }, 0.05);
    roll(c.w, c.p, 1);
    expect(has(c.p, 'empower')).toBe(false);
    expect(c.p.ult).toBe(100);
  });
});

describe('Epische Segen', () => {
  it('Die letzte Glut: rettet genau einmal je Lauf und entfesselt Feuer', () => {
    const { w, p } = blessed('b_last_ember'),
      e = foe(w, p, 4),
      far = foe(w, p, 7),
      die = () => w.damage(null, p, { amount: 1e6, flat: true, element: 'fire' });
    die();
    near(p.hp / p.stats.maxHp, 0.35);
    expect(p.downed).toBe(false);
    near(p.statuses.find((s) => s.id === 'invulnerable')!.dur, 1.5);
    about(dealt(e) / p.stats.power, 2);
    expect(dealt(far)).toBe(0);
    run(w, 1.6);
    w.state.time += 1000;
    die();
    expect(p.downed).toBe(true);
  });
  it('Blutpreis: mehr Schaden, weniger Leben', () => {
    const a = blessed('b_blood_price'),
      b = arena('guardian');
    near(a.p.stats.power / b.p.stats.power, 1 + pct('b_blood_price'));
    near(a.p.stats.maxHp / b.p.stats.maxHp, 1 - pct('b_blood_price', 1, 1));
    expect(a.p.hp).toBeCloseTo(a.p.stats.maxHp, 0);
  });
  it('Hohler Pakt: kürzere Abklingzeiten, mehr erlittener Schaden', () => {
    const a = blessed('b_hollow_pact'),
      b = blessed('b_hollow_pact', 0),
      d = Abilities.get('shield_bash');
    near(cooldownOf(a.p, d) / cooldownOf(b.p, d), 1 - pct('b_hollow_pact'));
    const avg = (o: typeof a) => {
      let s = 0;
      for (let i = 0; i < 60; i++) {
        o.p.hp = o.p.stats.maxHp;
        s += hurt(o.w, o.p);
      }
      return s;
    };
    about(avg(a) / avg(b), 1 + pct('b_hollow_pact', 1, 1), 0.03);
  });
});

describe('Klassensegen', () => {
  it('Eidbrecher: mehr Haltungsschaden, mehr Schaden an Taumelnden', () => {
    const go = (r: number) => {
      const { w, p } = blessed('b_oathbreaker', r),
        e = foe(w, p),
        h = e.poise;
      strike(w, p, e);
      const poise = h - e.poise;
      stagger(w, e);
      return { poise, d: strike(w, p, e) };
    };
    const a = go(2),
      b = go(0);
    near(a.poise / b.poise, 1 + pct('b_oathbreaker', 2));
    about(a.d / b.d, 1 + pct('b_oathbreaker', 2, 1), 0.13);
  });
  it('Eiserne Antwort: Parade trifft alle im Umkreis von 3,5 m', () => {
    const { w, p } = blessed('b_iron_answer', 1),
      e = foe(w, p),
      back = foe(w, p, -3),
      far = foe(w, p, 0, 5);
    parry(w, p, e);
    for (const x of [e, back]) about(dealt(x) / p.stats.power, pct('b_iron_answer'));
    expect(dealt(far)).toBe(0);
  });
  it('Ungebeugt: zusätzlicher Schild und kürzere Abklingzeit, nicht bei Abbruch', () => {
    for (const id of ['unyielding', 'challenge']) {
      const go = (r: number) => {
        const { w, p } = blessed('b_unbowed', r);
        cast(w, p, id, { x: p.x + 1, z: p.z }, 1);
        return { s: p.shield / p.stats.maxHp, cd: cooldownOf(p, Abilities.get(id)) };
      };
      const a = go(1),
        b = go(0);
      expect(a.s - b.s, id).toBeCloseTo(pct('b_unbowed'), 3);
      near(a.cd / b.cd, 1 - pct('b_unbowed', 1, 1));
    }
    const { w, p } = blessed('b_unbowed', 2);
    cast(w, p, 'shield_bash', { x: p.x + 1, z: p.z }, 1);
    expect(p.shield).toBe(0);
    cast(w, p, 'challenge', { x: p.x + 1, z: p.z }, 0.02);
    roll(w, p);
    expect(p.shield).toBe(0);
  });
  it('Nachtgift: vergiftet nur in den Rücken', () => {
    const { w, p } = blessed('b_night_venom', 1),
      e = foe(w, p);
    for (let i = 0; i < 60; i++) strike(w, p, e, 0.01);
    expect(has(e, 'poison')).toBe(false);
    e.facing += Math.PI;
    let n = 0;
    for (let i = 0; i < 500; i++) {
      strike(w, p, e, 0.01);
      if (has(e, 'poison')) {
        n++;
        w.clearStatus(e, 'poison');
      }
    }
    about(n / 500, pct('b_night_venom'), 0.2);
  });
  it('Nebeltänzer: perfekte Rolle macht unsichtbar und erneuert den Nebelschritt', () => {
    const { w, p } = blessed('b_mist_dancer', 2);
    p.cooldowns.miststep = 9;
    p.cooldowns.probe = 9;
    roll(w, p, 0.05, 0.05);
    near(p.statuses.find((s) => s.id === 'invisible')!.dur, 2.5);
    expect(p.cooldowns.miststep).toBeUndefined();
    expect(p.cooldowns.probe).toBeGreaterThan(8);
    const l = blessed('b_mist_dancer', 1);
    roll(l.w, l.p, 0.25, 0.25);
    expect(has(l.p, 'invisible')).toBe(false);
  });
  it('Geborgte Schatten: höchstens zwei Bilder für 6 s, fremde bleiben', () => {
    const { w, p } = blessed('b_twin_shades', 1),
      own = w.spawnSummon('shadow_clone', p, p.x, p.z),
      base = own.stats.power;
    own.mem.life = 99;
    for (let i = 0; i < 4; i++) {
      slay(w, p, foe(w, p, 3));
      w.step();
    }
    const l = spiritsOf(w, p);
    expect(l.length).toBe(3);
    expect(l).toContain(own);
    near(l.find((s) => s !== own)!.stats.power / base, pct('b_twin_shades'));
    run(w, 6.1);
    expect(spiritsOf(w, p)).toEqual([own]);
  });
  it('Langer Frost: Gefrorene erleiden mehr, Frost hält länger', () => {
    const go = (r: number) => {
      const { w, p } = blessed('b_deep_winter', r),
        e = foe(w, p);
      w.status(e, 'freeze', 2, { src: p });
      return { t: e.statuses[0]!.dur, d: strike(w, p, e) };
    };
    const a = go(2),
      b = go(0);
    near(a.t / b.t, 1 + pct('b_deep_winter', 2, 1));
    about(a.d / b.d, 1 + pct('b_deep_winter', 2), 0.13);
    const { w, p } = blessed('b_deep_winter', 2),
      boss = w.spawnEnemy('hollow_stag', p.x + 4, p.z);
    boss.stats.armor = 0;
    boss.hp = boss.stats.maxHp = 1e5;
    const plain = strike(w, p, boss);
    w.status(boss, 'freeze', 2, { src: p });
    about(strike(w, p, boss) / plain, 1 + pct('b_deep_winter', 2), 0.13);
    const q = blessed('b_deep_winter', 2),
      e = foe(q.w, q.p),
      k = 1 + pct('b_deep_winter', 2);
    q.w.status(e, 'freeze', 0.2, { src: q.p });
    run(q.w, 0.4);
    expect(has(e, 'freeze')).toBe(false);
    about(strike(q.w, q.p, e), k);
    run(q.w, 3);
    about(strike(q.w, q.p, e), 1); // wirkt 3 s nach
  });
  it('Prismenriss: nur bei Elementwechsel, höchstens alle 0,7 s', () => {
    const { w, p } = blessed('b_prism_tear', 1),
      e = foe(w, p),
      o = foe(w, p, 3.5);
    strike(w, p, e, 1, { element: 'fire' });
    strike(w, p, e, 1, { element: 'fire' });
    expect(dealt(o)).toBe(0);
    strike(w, p, e, 1, { element: 'arcane' });
    about(dealt(o) / p.stats.power, pct('b_prism_tear'));
    const d = dealt(o);
    strike(w, p, e, 1, { element: 'fire' });
    expect(dealt(o)).toBe(d);
    run(w, 0.75);
    strike(w, p, e, 1, { element: 'arcane' });
    expect(dealt(o)).toBeGreaterThan(d);
  });
  it('Der dritte Vers: jede dritte Fähigkeit schickt drei Sterne los', () => {
    const { w, p } = blessed('b_third_verse', 1),
      stars: number[] = [];
    const e = foe(w, p, 7);
    for (let i = 0; i < 6; i++) {
      p.mem.bVerse = undefined;
      let n = 0;
      cast(w, p, 'phase_step', { x: p.x, z: p.z + (i % 2 ? 3 : -3) }, 0.01);
      for (let k = 0; k < 40; k++) {
        run(w, 1 / 60);
        n = Math.max(n, w.state.projectiles.filter((x) => x.look === 'verse_star').length);
      }
      stars.push(n);
    }
    expect(stars).toEqual([0, 0, 3, 0, 0, 3]);
    const q = blessed('b_third_verse', 1),
      t = foe(q.w, q.p, 5);
    q.p.mem.bVerseN = 3;
    run(q.w, 1.2);
    about(dealt(t) / q.p.stats.power, 3 * pct('b_third_verse'));
    expect(fx(run(q.w, 1), 'impact_verse_star')).toBe(0);
    expect(e.dead).toBe(false);
  });
  it('Geistermahl: stärkere, zähere Geister und schnellerer Wächterruf', () => {
    const go = (r: number) => {
      const { w, p } = blessed('b_spirit_feast', r);
      cast(w, p, 'spirit_guardian', { x: p.x + 1, z: p.z }, 1);
      const s = spiritsOf(w, p)[0]!;
      return { p: s.stats.power, h: s.stats.maxHp, cd: cooldownOf(p, Abilities.get('spirit_guardian')) };
    };
    const a = go(1),
      b = go(0);
    near(a.p / b.p, 1 + pct('b_spirit_feast'));
    near(a.h / b.h, 1 + pct('b_spirit_feast', 1, 1));
    near(a.cd / b.cd, 1 - pct('b_spirit_feast', 1, 2));
  });
  it('Offene Pforte: Chance je Kill, höchstens fünf Seelen für 12 s', () => {
    let n = 0;
    const kills = 200,
      a = blessed('b_open_gate', 1);
    for (let i = 0; i < kills; i++) {
      const e = foe(a.w, a.p, 3),
        k = a.w.state.actors.length;
      slay(a.w, a.p, e);
      n += a.w.state.actors.length - k;
      a.w.state.actors = a.w.state.actors.filter((x) => x === a.p);
    }
    about(n / kills, pct('b_open_gate'), 0.25);
    const { w, p } = blessed('b_open_gate', 2);
    for (let i = 0; i < 25; i++) {
      slay(w, p, foe(w, p, 3));
      w.step();
    }
    expect(spiritsOf(w, p).length).toBe(5);
    run(w, 12.2);
    expect(spiritsOf(w, p).length).toBe(0);
  });
  it('Überfließende Seele: Schild in Höhe des Anteils der echten Heilung', () => {
    const { w, p } = blessed('b_soul_tide', 1),
      b = buddy(w);
    b.hp = 50;
    const v = w.heal(p, b, 30);
    near(b.shield, v * pct('b_soul_tide'));
    b.hp = b.stats.maxHp;
    b.shield = 0;
    w.heal(p, b, 30);
    expect(b.shield).toBe(0);
  });
});
