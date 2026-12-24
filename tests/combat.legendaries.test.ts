import { describe, expect, it } from 'vitest';
import { BTN } from '../src/contracts/sim';
import type { Actor, EffectRef } from '../src/contracts/sim';
import type { ClassId, WeaponType } from '../src/contracts/ids';
import type { World } from '../src/sim/World';
import { LEGENDARIES } from '../src/data/legendaryIds';
import { Classes, Effects, Enemies, Synergies } from '../src/sim/registry';
import { stagger } from '../src/sim/combat/damage';
import { fv } from '../src/sim/combat/effects';
import { spiritsOf } from '../src/sim/combat/kit';
import { stacksOf } from '../src/sim/combat/status';
import { arena, buddy, cast, dealt, foe as liveFoe, has, input, run, script } from './combat.kit';

/** Zielscheibe ohne Widerstände, die nicht angreift. */
function foe(w: World, p: Actor, dx?: number, dz?: number, hp?: number): Actor {
  const e = liveFoe(w, p, dx, dz, hp);
  e.mem.awakened = true;
  e.mem.fx = [];
  for (const id of Enemies.get(e.defId).abilities) e.cooldowns[id] = 1e9;
  return e;
}
/** Erstes Drehbuch, das der Held mit und ohne Effekt übersteht (die Gegner darin sind echt). */
function differs(cls: ClassId, effects: EffectRef[]): boolean {
  for (const seed of [7, 11, 19, 23, 31, 47])
    try {
      return script(cls, effects, { seed }) !== script(cls, [], { seed });
    } catch (e) {
      if (!String(e).includes('ließ sich nicht wirken')) throw e; /* Held gefallen: anderer Startwert */
    }
  throw new Error('kein Startwert übersteht das Drehbuch');
}

const spec = (id: string) => LEGENDARIES.find((l) => l.id === id)!;
/** Welt mit dem Gegenstand (oder ohne), ohne Krits und Lebensraub des Zufalls. */
function gear(id: string | null, cls: ClassId = 'guardian', weapon?: WeaponType, value?: number) {
  const o = arena(cls, { effects: id ? [{ id, value: value ?? spec(id).value }] : [], weapon });
  o.p.stats.critChance = 0;
  return o;
}
/** Einzelner direkter Treffer; liefert den Schaden in Vielfachen der Kraft (±6 % Streuung). */
const strike = (w: World, p: Actor, e: Actor, amount = 1, o: { heavy?: boolean; element?: 'physical' | 'fire' | 'arcane'; tags?: string[] } = {}) =>
  w.damage(p, e, { amount, element: 'physical', ...o }) / p.stats.power;
const about = (v: number, want: number, tol = 0.07) => {
  expect(v).toBeGreaterThan(want * (1 - tol));
  expect(v).toBeLessThan(want * (1 + tol));
};
const slay = (w: World, p: Actor, e: Actor) => {
  e.hp = 1;
  w.damage(p, e, { amount: 1, element: 'physical' });
};
const roll = (w: World, p: Actor, sec = 0.6) => {
  p.stamina = 100;
  input(w, p.id, { mx: -1, buttons: BTN.dodge });
  const ev = run(w, 0.05);
  input(w, p.id, {});
  ev.push(...run(w, sec - 0.05));
  return ev;
};

describe('Legendäre: Vertrag', () => {
  it('jede ID hat genau ein Effektmodul mit Verhalten', () => {
    for (const l of LEGENDARIES) expect(Object.keys(Effects.get(l.id)).length, l.id).toBeGreaterThan(1);
  });
  // Klasse, deren Drehbuch die Bedingung des Gegenstands enthält
  const fit: Record<string, ClassId> = {
    lg_soul_anchor: 'soulcaller',
    lg_eclipse_eye: 'arcanist',
    lg_ember_oath: 'arcanist',
    lg_winters_grip: 'arcanist',
    lg_plague_thread: 'shade',
    lg_unbroken_sun: 'arcanist',
    lg_first_shadow: 'shade',
  };
  // Sprint, Trank, Doppelrolle, acht Kills, Schläge aus der Ferne oder Geschosse kommen im Drehbuch nicht vor: Diese Stücke beweist combat.relics.test.ts
  const elsewhere = ['lg_unwritten_name', 'lg_half_gate', 'lg_borrowed_hour', 'lg_white_antlers', 'lg_flood_crown', 'lg_ashen_wreath', 'lg_ember_apron', 'lg_hare_leap', 'lg_star_steps', 'lg_kings_promise', 'lg_snuffer', 'lg_cast_net'];
  for (const l of LEGENDARIES.filter((x) => !elsewhere.includes(x.id)))
    it(`${l.id} verändert den Kampfverlauf`, () => {
      expect(differs(fit[l.id] ?? l.classes?.[0] ?? 'guardian', [{ id: l.id, value: l.value }])).toBe(true);
    }, 30000);
  it('alle zusammen bleiben deterministisch und stabil', () => {
    const all = LEGENDARIES.map(({ id, value }) => ({ id, value }));
    expect(script('shade', all)).toBe(script('shade', all));
  }, 60000);
});

describe('Legendäre: Angriff', () => {
  it('Herz des gefallenen Königs: eine Schockwelle mit 80 % je schwerem Angriff', () => {
    const go = (id: string | null, ability: string, weapon?: WeaponType) => {
      const { w, p } = gear(id, weapon === 'daggers' ? 'shade' : 'guardian', weapon),
        e = foe(w, p, 2),
        far = foe(w, p, 4.6);
      const ev = cast(w, p, ability, e, 1);
      return { far: dealt(far) / p.stats.power, waves: ev.filter((x) => x.type === 'fx' && x.fx === 'king_shockwave').length };
    };
    expect(go(null, 'sword_shield_h').far).toBe(0);
    const h = go('lg_fallen_king', 'sword_shield_h');
    about(h.far, 0.8);
    expect(h.waves).toBe(1);
    expect(go('lg_fallen_king', 'daggers_h', 'daggers').waves).toBe(1); // zwei schwere Treffer, eine Welle
    expect(go('lg_fallen_king', 'sword_shield_l1').waves).toBe(0);
  });
  it('Auge der Eclipse: nur magische Treffer, 120 % Schatten im Umkreis', () => {
    const count = (element: 'physical' | 'fire') => {
      const { w, p } = gear('lg_eclipse_eye'),
        e = foe(w, p),
        o = foe(w, p, 4);
      let n = 0;
      for (let i = 0; i < 60; i++) {
        strike(w, p, e, 1, { element });
        n += run(w, 0.2).filter((x) => x.type === 'fx' && x.fx === 'eclipse_eye').length;
      }
      if (n) about(dealt(o) / p.stats.power / n, 1.2, 0.03);
      return n;
    };
    expect(count('physical')).toBe(0);
    const n = count('fire');
    expect(n).toBeGreaterThan(4);
    expect(n).toBeLessThanOrEqual(15);
  });
  it('Sturmkrone: genau der fünfte Treffer ruft einen Kettenblitz mit 70 %, je Sprung halb so stark', () => {
    const { w, p } = gear('lg_storm_crown'),
      e = foe(w, p),
      o = [foe(w, p, 4), foe(w, p, 6), foe(w, p, 8)],
      hit = (n: number) => {
        for (let i = 0; i < n; i++) {
          strike(w, p, e, 0.001);
          w.step();
        }
      };
    hit(4);
    expect(dealt(o[0]!)).toBe(0);
    const before = dealt(e);
    hit(1);
    about((dealt(e) - before) / p.stats.power, 0.7);
    about(dealt(o[0]!) / p.stats.power, 0.35);
    about(dealt(o[1]!) / p.stats.power, 0.175);
    expect(dealt(o[2]!)).toBe(0);
    const mid = dealt(o[0]!);
    hit(4);
    expect(dealt(o[0]!)).toBe(mid);
    hit(1);
    expect(dealt(o[0]!)).toBeGreaterThan(mid);
    const q = gear('lg_storm_crown'),
      t = foe(q.w, q.p);
    for (let i = 0; i < 20; i++) strike(q.w, q.p, t, 0.001);
    expect(q.w.drain().some((x) => x.type === 'fx' && x.fx === 'chain_lightning')).toBe(false); // ein Schwung durch viele zählt einmal
  });
  it('Königsbrecher: +35 % gegen Taumelnde und Bosse, sonst nichts', () => {
    const { w, p } = gear('lg_kingbreaker'),
      e = foe(w, p);
    about(strike(w, p, e), 1);
    stagger(w, e);
    about(strike(w, p, e), 1.35);
    const b = w.spawnEnemy('hollow_stag', p.x + 4, p.z);
    b.stats.armor = 0;
    b.stats.resist = 0;
    b.hp = b.stats.maxHp = 1e5;
    about(strike(w, p, b), 1.35);
  });
  it('Der Hunger: +6 % je Kill, höchstens fünf, jeder läuft nach 10 s ab', () => {
    const { w, p } = gear('lg_hunger', 'guardian', undefined, 50),
      e = foe(w, p);
    about(strike(w, p, e), 1);
    slay(w, p, foe(w, p, 3));
    about(strike(w, p, e), 1.5);
    run(w, 5);
    for (let i = 0; i < 6; i++) slay(w, p, foe(w, p, 3));
    about(strike(w, p, e), 3.5);
    run(w, 5.2);
    about(strike(w, p, e), 3.5);
    run(w, 5);
    about(strike(w, p, e), 1);
    const one = gear('lg_hunger');
    expect(Effects.get('lg_hunger').outgoing!({ w: one.w, a: one.p, value: 6, target: one.p, element: 'fire', heavy: false, tags: [] })).toBe(1);
    slay(one.w, one.p, foe(one.w, one.p));
    expect(Effects.get('lg_hunger').outgoing!({ w: one.w, a: one.p, value: 6, target: one.p, element: 'fire', heavy: false, tags: [] })).toBeCloseTo(
      1.06,
    );
  });
  it('Echoklinge: Der letzte Schlag der Kette kommt nach 0,25 s mit 50 % wieder', () => {
    for (const [cls, weapon] of [
      ['guardian', 'sword_shield'],
      ['shade', 'daggers'],
    ] as const) {
      const { w, p } = gear('lg_echo_blade', cls, weapon),
        e = foe(w, p, 1.6);
      e.stats.armor = 80;
      w.status(e, 'vulnerable', 20);
      const last = weapon === 'daggers' ? 'daggers_l4' : 'sword_shield_l3',
        hits = cast(w, p, last, e, 0.9).flatMap((x) => (x.type === 'hit' && !x.dot ? [x.amount] : []));
      expect(hits.length).toBe(2);
      about(hits[1]! / hits[0]!, 1, 0.12);
      expect(cast(w, p, `${weapon}_l1`, e, 0.9).filter((x) => x.type === 'hit' && !x.dot).length).toBe(1);
    }
    const { w, p } = gear('lg_echo_blade'),
      e = foe(w, p);
    strike(w, p, e, 1, { tags: ['finisher'] });
    const d = dealt(e);
    run(w, 0.22);
    expect(dealt(e)).toBe(d);
    run(w, 0.05);
    expect(dealt(e)).toBeGreaterThan(d);
  });
  it('Blutmondsiegel: unter halbem Leben +35 % Schaden und Lebensraub', () => {
    const { w, p } = gear('lg_blood_moon'),
      e = foe(w, p);
    p.hp = p.stats.maxHp * 0.6;
    const h = p.hp;
    about(strike(w, p, e), 1);
    expect(p.hp).toBe(h);
    p.hp = p.stats.maxHp * 0.4;
    const l = p.hp,
      d = strike(w, p, e);
    about(d, 1.35);
    expect(p.hp - l).toBeCloseTo(d * p.stats.power * 0.05, 3);
  });
  it('Zwillingsschicksal: beide Helden +20 %, nur in der Nähe, auch mit Begleiter', () => {
    const { w, p } = gear('lg_twin_fates'),
      b = buddy(w),
      e = foe(w, p);
    b.stats.critChance = 0;
    b.stats.elem.arcane = 0;
    run(w, 0.05);
    about(strike(w, p, e), 1.2);
    about(strike(w, b, e), 1.2);
    b.x = b.px = p.x - 9;
    w.grid.rebuild(w.state.actors);
    run(w, 0.05);
    about(strike(w, p, e), 1);
    about(strike(w, b, e), 1);
    b.x = b.px = p.x - 1.5;
    run(w, 0.05);
    w.updateSetup(p.id, { ...p.setup!, effects: [] });
    run(w, 0.05);
    about(strike(w, b, e), 1);
    const c = gear('lg_twin_fates'),
      k = c.w.addCompanion(c.p.id, 'c_guardian', 1),
      f = foe(c.w, c.p);
    k.stats.critChance = 0;
    run(c.w, 0.05);
    about(strike(c.w, k, f), 1.2);
  });
});

describe('Legendäre: Elemente', () => {
  it('Glutschwur: +50 % Brandschaden, springt beim Tod einmal über – auch wenn der Partner tötet', () => {
    const burn = (id: string | null) => {
      const { w, p } = gear(id),
        e = foe(w, p, 4);
      w.status(e, 'burn', 4, { src: p, stacks: 2 });
      run(w, 4.1);
      return dealt(e);
    };
    about(burn('lg_ember_oath') / burn(null), 1.5, 0.02);
    for (const partner of [false, true]) {
      const { w, p } = gear('lg_ember_oath'),
        b = buddy(w),
        e = foe(w, p, 3),
        near = foe(w, p, 6),
        far = foe(w, p, 10);
      w.status(e, 'burn', 6, { src: p, stacks: 3 });
      run(w, 0.1);
      slay(w, partner ? b : p, e);
      w.step();
      expect(stacksOf(near, 'burn')).toBe(3);
      expect(has(far, 'burn')).toBe(false);
      w.clearStatus(near, 'burn');
      run(w, 0.2);
      expect(has(near, 'burn')).toBe(false);
    }
    const { w, p } = gear('lg_ember_oath'),
      cold = foe(w, p, 3),
      near = foe(w, p, 5);
    slay(w, p, cold);
    run(w, 0.1);
    expect(has(near, 'burn')).toBe(false);
  });
  it('Griff des letzten Winters: Krits unterkühlen, Gefrorene erleiden 25 % mehr', () => {
    const { w, p } = gear('lg_winters_grip'),
      e = foe(w, p);
    about(strike(w, p, e), 1);
    expect(has(e, 'chill')).toBe(false);
    p.stats.critChance = 1;
    strike(w, p, e);
    expect(has(e, 'chill')).toBe(true);
    p.stats.critChance = 0;
    w.status(e, 'freeze', 5, { src: p });
    about(strike(w, p, e), 1.25);
  });
  it('Pestfaden: ein Stapel mehr je Anwendung, 70 % stärker, bleibt nach Neuberechnung', () => {
    const { w, p } = gear('lg_plague_thread'),
      { w: w0, p: p0 } = gear(null),
      e = foe(w, p, 4),
      e0 = foe(w0, p0, 4);
    w.status(e, 'poison', 5, { src: p });
    w0.status(e0, 'poison', 5, { src: p0 });
    expect(stacksOf(e, 'poison')).toBe(2);
    expect(stacksOf(e0, 'poison')).toBe(1);
    run(w, 4);
    run(w0, 4);
    about(dealt(e) / dealt(e0), 3.4, 0.02);
    w.updateSetup(p.id, { ...p.setup! });
    run(w, 0.1);
    expect([fv(p, 'pow_poison'), fv(p, 'add_poison')]).toEqual([70, 1]);
    w.updateSetup(p.id, { ...p.setup!, effects: [] });
    run(w, 0.1);
    expect(fv(p, 'pow_poison')).toBe(0);
  });
});

describe('Legendäre: Verteidigung und Bewegung', () => {
  it('Schleier der tausend Schatten: Der Schatten greift nach der Rolle dreimal mit 60 % an und jagt nur bis 5 m weit', () => {
    const { w, p } = gear('lg_thousand_shadows'),
      e = foe(w, p, 3),
      n = () => Math.round(dealt(e) / p.stats.power / 0.6);
    roll(w, p, 0.3);
    expect(dealt(e)).toBe(0);
    run(w, 0.3);
    about(dealt(e) / p.stats.power, 0.6);
    run(w, 1);
    expect(n()).toBe(2);
    run(w, 1);
    expect(n()).toBe(3);
    run(w, 2);
    expect(n()).toBe(3);
    expect(w.state.zones.length).toBe(0);
    const far = gear('lg_thousand_shadows'),
      f = foe(far.w, far.p, 8);
    roll(far.w, far.p, 3);
    expect(dealt(f)).toBe(0);
    const swap = gear('lg_thousand_shadows'),
      a = foe(swap.w, swap.p, 2, 0, 1),
      b = foe(swap.w, swap.p, 6);
    roll(swap.w, swap.p, 0.6);
    expect(a.dead).toBe(true);
    run(swap.w, 1);
    expect(dealt(b)).toBeGreaterThan(0); // Ziel tot: springt weiter
  });
  it('Spiegelbollwerk: Parade schleudert 250 % als Strahl zurück', () => {
    const { w, p } = gear('lg_mirror_bulwark'),
      e = foe(w, p, 2),
      behind = foe(w, p, 7),
      side = foe(w, p, 0, 5);
    run(w, 0.5);
    input(w, p.id, { aimX: e.x, aimZ: e.z, buttons: BTN.guard });
    run(w, 0.05);
    w.damage(e, p, { amount: 20, flat: true, element: 'physical' });
    about(dealt(e) / p.stats.power, 2.5);
    about(dealt(behind) / p.stats.power, 2.5);
    expect(dealt(side)).toBe(0);
  });
  it('Stiefel der namenlosen Straße: nur der nächste Angriff nach der Rolle ist 100 % stärker', () => {
    const hit = (id: string | null) => {
      const { w, p } = gear(id),
        out: number[] = [];
      for (const dodge of [false, true, false]) {
        const e = foe(w, p, 1.8);
        if (dodge) {
          roll(w, p);
          e.x = e.px = p.x + 1.8;
          e.z = e.pz = p.z;
          w.grid.rebuild(w.state.actors);
        }
        cast(w, p, 'sword_shield_l1', e, 0.7);
        out.push(dealt(e));
        e.dead = true;
      }
      return out;
    };
    const a = hit('lg_wanderer_boots'),
      b = hit(null);
    about(a[0]! / b[0]!, 1, 0.13);
    about(a[1]! / b[1]!, 2, 0.13);
    about(a[2]! / b[2]!, 1, 0.13);
    // Aufladung gilt für jeden Treffer desselben Angriffs, Fernkampf inklusive
    for (const [cls, weapon, id] of [
      ['shade', 'daggers', 'daggers_l3'],
      ['arcanist', 'staff', 'staff_l1'],
    ] as const) {
      const { w, p } = gear('lg_wanderer_boots', cls, weapon, 900),
        e = foe(w, p, 1.8);
      roll(w, p);
      e.x = e.px = p.x + 1.8;
      e.z = e.pz = p.z;
      cast(w, p, id, e, 0.8);
      const d = dealt(e);
      cast(w, p, id, e, 0.8);
      about(d / (dealt(e) - d), 10, 0.13);
    }
    // Durchdringendes Geschoss: alle Ziele desselben Angriffs, aber nicht der nächste
    const { w, p } = gear('lg_wanderer_boots', 'arcanist', 'staff', 900),
      row = [3, 5, 7].map((x) => foe(w, p, x));
    roll(w, p);
    cast(w, p, 'staff_l3', row[2]!, 1);
    const first = row.map(dealt);
    for (const d of first) about(d / first[0]!, 1, 0.13);
    cast(w, p, 'staff_l3', row[2]!, 1);
    expect(dealt(row[1]!) - first[1]!).toBeLessThan(first[1]! / 5);
  });
  it('Die Letzte Wache: heilt auf 30 %, danach 90 s gesperrt', () => {
    const { w, p } = gear('lg_last_watch'),
      die = () => w.damage(null, p, { amount: 1e6, flat: true, element: 'fire' });
    die();
    expect(p.downed).toBe(false);
    expect(p.hp).toBeCloseTo(p.stats.maxHp * 0.3);
    w.state.time += 89;
    die();
    expect(p.downed).toBe(true);
    const n = gear('lg_last_watch');
    n.w.damage(null, n.p, { amount: 1e6, flat: true, element: 'fire' });
    n.w.state.time += 90.1;
    n.w.damage(null, n.p, { amount: 1e6, flat: true, element: 'fire' });
    expect(n.p.downed).toBe(false);
  });
  it('Seelenanker: +40 % Heilung nur auf den Partner', () => {
    const { w, p } = gear('lg_soul_anchor', 'soulcaller'),
      b = buddy(w);
    p.hp = b.hp = 20;
    const h = p.stats.healPower;
    expect(w.heal(p, b, 10)).toBeCloseTo(14 * h);
    expect(w.heal(p, p, 10)).toBeCloseTo(10 * h);
  });
  it('Chor der Gräber: höchstens sechs Seelen mit 45 % Stärke, fremde Geister bleiben', () => {
    const { w, p } = gear('lg_grave_choir'),
      base = gear(null);
    const n0 = base.w.spawnSummon('lost_soul', base.p, base.p.x, base.p.z).stats.power;
    const own = w.spawnSummon('lost_soul', p, p.x, p.z);
    own.mem.life = 99;
    for (let i = 0; i < 8; i++) {
      slay(w, p, foe(w, p, 3));
      w.step();
    }
    const l = spiritsOf(w, p);
    expect(l.length).toBe(7);
    expect(l).toContain(own);
    expect(l.find((s) => s !== own)!.stats.power).toBeCloseTo(n0 * 0.45);
    run(w, 10.2);
    expect(spiritsOf(w, p)).toEqual([own]);
  });
});

describe('Mythische', () => {
  it('Leerenherz: zieht heran, Sogzone, dann Implosion mit 500 % – nicht bei Abbruch im Ausholen', () => {
    for (const cls of ['guardian', 'arcanist', 'shade', 'soulcaller'] as const) {
      const { w, p } = gear('lg_void_heart', cls),
        id = Classes.get(cls).ultimate,
        ev = cast(w, p, id, { x: p.x + 1, z: p.z }, 0.01);
      let pull = false;
      for (let i = 0; i < 300; i++) {
        ev.push(...run(w, 1 / 60));
        pull ||= w.state.zones.some((z) => z.look === 'void_heart' && z.tags.includes('pull'));
      }
      expect(pull, cls).toBe(true);
      expect(ev.filter((x) => x.type === 'fx' && x.fx === 'void_implosion').length, cls).toBe(1);
    }
    const { w, p } = gear('lg_void_heart'),
      e = foe(w, p, 6);
    e.maxPoise = e.poise = 100;
    p.action = null;
    p.mem.lgVoid = 'x';
    p.action = { id: 'x', phase: 'active', t: 0, windup: 0, active: 0.6, recover: 0, aimX: 0, aimZ: 0, aim: 0, targetId: 0, hit: 0 };
    w.step();
    run(w, 1.3);
    const d = Math.hypot(e.x - p.x, e.z - p.z);
    expect(d).toBeLessThan(3.5);
    expect(dealt(e)).toBe(0);
    run(w, 0.3);
    about(dealt(e) / p.stats.power, 5);
    const c = gear('lg_void_heart');
    cast(c.w, c.p, Classes.get('guardian').ultimate, { x: c.p.x + 1, z: c.p.z }, 0.05);
    input(c.w, c.p.id, { mx: -1, buttons: BTN.dodge });
    run(c.w, 0.1);
    expect(c.p.action?.id).toBe('dodge');
    expect(run(c.w, 2.5).some((x) => x.type === 'fx' && x.fx === 'void_implosion')).toBe(false);
  });
  it('Die Ungebrochene Sonne: Synergien +60 %, Abklingzeiten −1 s je Auslösung', () => {
    const go = (id: string | null) => {
      const { w, p } = gear(id),
        e = foe(w, p);
      p.cooldowns.probe = 5;
      w.status(e, 'freeze', 5, { src: p });
      strike(w, p, e, 0.001, { heavy: true });
      return { d: dealt(e) / p.stats.power, cd: p.cooldowns.probe! };
    };
    expect(Synergies.get('shatter').coop).toBe(false);
    const a = go('lg_unbroken_sun'),
      b = go(null);
    about(a.d / b.d, 1.6, 0.13);
    expect(a.cd).toBeCloseTo(4);
    expect(b.cd).toBe(5);
    const { w, p } = gear('lg_unbroken_sun');
    p.cooldowns.probe = 5;
    for (const dz of [0, 1, 2]) {
      const e = foe(w, p, 2, dz);
      w.status(e, 'freeze', 5, { src: p });
      strike(w, p, e, 1, { heavy: true });
    }
    expect(p.cooldowns.probe).toBeCloseTo(4); // Gruppentreffer zählt einmal
  });
  it('Der Erste Schatten: perfektes Ausweichen verlangsamt 5 m und garantiert 3 s Krits', () => {
    const go = (wait: number) => {
      const { w, p } = gear('lg_first_shadow', 'shade'),
        e = foe(w, p),
        far = foe(w, p, 9);
      input(w, p.id, { mx: -1, buttons: BTN.dodge });
      run(w, wait);
      w.damage(e, p, { amount: 20, flat: true, element: 'physical' });
      input(w, p.id, {});
      w.drain();
      for (let i = 0; i < 20; i++) strike(w, p, e);
      const c = w.drain().filter((x) => x.type === 'hit' && x.crit).length;
      return { w, p, e, far, c };
    };
    const g = go(0.05);
    expect(has(g.e, 'slow')).toBe(true);
    expect(has(g.far, 'slow')).toBe(false);
    expect(g.c).toBe(20);
    run(g.w, 3.1);
    g.w.drain();
    g.p.stats.critChance = 0;
    for (let i = 0; i < 20; i++) strike(g.w, g.p, g.e);
    expect(g.w.drain().filter((x) => x.type === 'hit' && x.crit).length).toBe(0);
    const low = arena('shade', { effects: [{ id: 'lg_first_shadow', value: 90 }] });
    low.p.mem.lgFirst = 1e9;
    expect(Effects.get('lg_first_shadow').crit!({ w: low.w, a: low.p, value: 90, target: low.p, element: 'fire' })).toBe(1); // schwach gewürfelter Fund: trotzdem garantiert
    const late = go(0.25);
    expect(has(late.e, 'slow')).toBe(false);
    expect(late.c).toBe(0);
  });
});
