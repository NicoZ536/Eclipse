import { describe, expect, it } from 'vitest';
import type { Actor, EffectRef, SimEvent } from '../src/contracts/sim';
import type { World } from '../src/sim/World';
import { BTN } from '../src/contracts/sim';
import { Abilities, Classes, Effects, Enemies, Specs, Synergies, Talents } from '../src/sim/registry';
import { bolt, field } from '../src/sim/combat/kit';
import { damagePoise, stagger } from '../src/sim/combat/damage';
import { reviveActor } from '../src/sim/combat/downed';
import { energyOf } from '../src/sim/combat/actions';
import { dist } from '../src/core/math';
import { furyOf } from '../src/data/effects/guardian';
import { arena, buddy, cast, dealt, foe, has, input, run, script } from './combat.kit';

const T = Talents.all().filter((t) => t.classId === 'guardian'),
  SPECS = ['g_bollwerk', 'g_zorn', 'g_beben'];
const fx = (...ids: string[]): EffectRef[] =>
  ids.flatMap((id) => {
    const t = Talents.get(id);
    return t.effects(t.maxRank);
  });
/** Arena ohne Zufall durch kritische Treffer und ohne eigene Lebensregeneration. */
function pit(effects: EffectRef[] = [], weapon?: 'hammer' | 'greatsword') {
  const o = arena('guardian', { effects, weapon });
  o.p.stats.critChance = 0;
  o.p.stats.hpRegen = 0;
  return o;
}
/** Schaden als Vielfaches der Kraft. */
const coef = (p: Actor, e: Actor) => dealt(e) / p.stats.power;
/** ±6 % Streuung je Treffer */
const near = (v: number, want: number, tol = 0.065) => {
  expect(v).toBeGreaterThan(want * (1 - tol));
  expect(v).toBeLessThan(want * (1 + tol));
};
const dur = (e: Actor, id: string) => e.statuses.find((s) => s.id === id)?.dur ?? 0;
const synergies = (ev: SimEvent[], id: string) => ev.filter((x) => x.type === 'synergy' && x.id === id).length;
const hits = (ev: SimEvent[], e: Actor) => ev.filter((x) => x.type === 'hit' && x.dstId === e.id).length;
/** Fester Treffer ohne Kritik, Rüstung oder Streuung. */
const hurt = (w: World, src: Actor | null, t: Actor, amount: number) =>
  w.damage(src, t, { amount, flat: true, element: 'physical', dot: true, canCrit: false });

describe('Wächter: Fähigkeiten', () => {
  it('sind vollständig registriert und wirkbar', () => {
    const c = Classes.get('guardian');
    for (const { id } of [...c.abilities, ...c.ultimates]) {
      const d = Abilities.get(id);
      expect(d.desc.length, id).toBeGreaterThan(40);
      expect(d.desc).not.toMatch(/undefined|NaN/);
      if (d.slot === 'active') expect(d.energy, id).toBeGreaterThanOrEqual(15);
    }
  });

  it('Schildstoß: 250 %, 2 m Rückstoß, 0,6 s Betäubung, Ausfall, 55 Haltung', () => {
    const { w, p } = pit(),
      e = foe(w, p, 3.5),
      side = foe(w, p, -2.5),
      x = e.x,
      px = p.x,
      po = e.poise;
    e.maxPoise = 300;
    e.poise = 300;
    expect(po).toBe(1e6);
    cast(w, p, 'shield_bash', e, 0.27);
    near(coef(p, e), 2.5);
    expect(dur(e, 'stun')).toBeCloseTo(0.6);
    expect(300 - e.poise).toBeCloseTo(55, 0);
    expect(dealt(side)).toBe(0);
    run(w, 1);
    near(e.x - x, 2, 0.12);
    expect(p.x - px).toBeGreaterThan(1.2);
    expect(has(e, 'stun')).toBe(false);
  });

  it('Erdspalter: 500 % schwer auf 7,5 m Länge, verlangsamt 2 s', () => {
    const { w, p } = pit(),
      a = foe(w, p, 3),
      b = foe(w, p, 7.4),
      far = foe(w, p, 9),
      side = foe(w, p, 3, 3);
    const ev = cast(w, p, 'earthsplitter', a, 0.6);
    for (const e of [a, b]) {
      near(coef(p, e), 5);
      expect(dur(e, 'slow')).toBe(2);
    }
    expect(dealt(far) + dealt(side)).toBe(0);
    expect(ev.some((x) => x.type === 'hit' && x.dstId === a.id && x.heavy)).toBe(true);
    run(w, 2);
    expect(has(a, 'slow')).toBe(false);
    expect(hits(ev, a)).toBe(1);
  });

  it('Unerschütterlich: 4 s halber Schaden, 15 % Schild, löst Kontrolle', () => {
    const { w, p } = pit();
    for (const s of ['slow', 'chill', 'root'] as const) w.status(p, s, 9);
    cast(w, p, 'unyielding', p, 0.05);
    for (const s of ['slow', 'chill', 'root']) expect(has(p, s)).toBe(false);
    expect(p.shield).toBeCloseTo(p.stats.maxHp * 0.15, 3);
    expect(dur(p, 'fortify')).toBe(4);
    p.shield = 0;
    const h = p.hp;
    w.damage(null, p, { amount: 40, flat: true, element: 'fire', dot: true });
    near(h - p.hp, 20 * (1 - p.stats.resist), 0.01);
    run(w, 4);
    expect(has(p, 'fortify')).toBe(false);
  });
  it('Unerschütterlich: Schild zerfällt nach Ablauf', () => {
    const { w, p } = pit();
    cast(w, p, 'unyielding', p, 3.8);
    expect(p.shield).toBeGreaterThan(p.stats.maxHp * 0.14);
    run(w, 1.2);
    expect(p.shield).toBe(0);
  });

  it('Herausforderung: Spott 4 s in 8 m, Schild 6 % je Gegner bis 30 %', () => {
    const go = (n: number) => {
      const { w, p } = pit();
      const l = Array.from({ length: n }, (_, i) => foe(w, p, Math.sin(i) * 5, Math.cos(i) * 5));
      const far = foe(w, p, 9.5);
      cast(w, p, 'challenge', p, 0.4);
      for (const e of l) {
        expect(dur(e, 'taunt')).toBe(4);
        expect(e.statuses[0]!.srcId).toBe(p.id);
      }
      expect(has(far, 'taunt')).toBe(false);
      return p.shield / p.stats.maxHp;
    };
    expect(go(0)).toBe(0);
    expect(go(1)).toBeCloseTo(0.06);
    expect(go(3)).toBeCloseTo(0.18);
    expect(go(7)).toBeCloseTo(0.3);
  });

  it('Eiserner Ansturm: 7 m, 420 % je Gegner genau einmal, stößt weg', () => {
    const { w, p } = pit(),
      a = foe(w, p, 2.5, 0.5),
      b = foe(w, p, 5, -0.5),
      side = foe(w, p, 4, 4),
      x = p.x,
      ax = a.x,
      az = a.z;
    a.maxPoise = a.poise = 300;
    const ev = cast(w, p, 'iron_charge', { x: p.x + 7, z: p.z }, 1);
    near(p.x - x, 7, 0.03);
    for (const e of [a, b]) {
      near(coef(p, e), 4.2);
      expect(hits(ev, e)).toBe(1);
    }
    expect(dealt(side)).toBe(0);
    expect(a.x - ax).toBeGreaterThan(0.5);
    expect(a.z - az).toBeGreaterThan(0.3);
    expect(Abilities.get('iron_charge').armored).toBe(true);
  });
  it('Eiserner Ansturm läuft auch unter Eile und Kälte voll aus', () => {
    for (const s of ['haste', 'chill'] as const) {
      const { w, p } = pit(),
        x = p.x;
      w.status(p, s, 5);
      cast(w, p, 'iron_charge', { x: p.x + 7, z: p.z }, 1);
      near(p.x - x, 7, 0.04);
    }
  });

  it('Banner der Wacht: 20 % weniger Schaden und Ausdauer, für Spieler wie Begleiter, 8 s', () => {
    const { w, p } = pit(),
      b = buddy(w),
      c = w.addCompanion(p.id, 'c_healer', 1);
    b.stats.hpRegen = c.stats.hpRegen = 0;
    b.stats.staminaRegen = 0;
    b.stamina = 0;
    c.stats.moveSpeed = 0;
    const loss = (t: Actor) => {
      const h = t.hp;
      w.damage(null, t, { amount: 50, flat: true, element: 'arcane', dot: true });
      return h - t.hp;
    };
    const before = [p, b, c].map(loss);
    cast(w, p, 'warding_banner', { x: p.x + 1, z: p.z }, 1.3);
    [p, b, c].forEach((t, i) => expect(loss(t) / before[i]!).toBeCloseTo(0.8, 3));
    near(b.stamina, 15 * 1.14, 0.03);
    const z = w.state.zones.find((q) => q.tags.includes('protect'))!;
    expect(z.shape).toEqual({ k: 'circle', r: 4.5 });
    b.x = b.px = p.x - 8;
    run(w, 0.2);
    expect(loss(b) / before[1]!).toBeCloseTo(1, 3);
    run(w, 6.8);
    expect(w.state.zones.some((q) => q.tags.includes('protect'))).toBe(false);
    run(w, 0.1);
    expect(loss(p) / before[0]!).toBeCloseTo(1, 3);
  });

  for (const kind of ['Spieler', 'Begleiter'] as const)
    it(`Blutschwur: trägt 40 % des Schadens (${kind}), beide regenerieren, endet nach 8 s`, () => {
      const { w, p } = pit(),
        b = kind === 'Spieler' ? buddy(w) : w.addCompanion(p.id, 'c_hunter', 1);
      b.stats.hpRegen = 0;
      p.stats.armor = 0;
      b.stats.moveSpeed = 0;
      b.stats.armor = 0;
      p.hp = p.stats.maxHp * 0.5;
      b.hp = b.stats.maxHp * 0.7;
      cast(w, p, 'oath_link', p, 0.3);
      const h = [p.hp, b.hp];
      hurt(w, null, b, 40);
      expect(h[1]! - b.hp).toBeCloseTo(24);
      expect(h[0]! - p.hp).toBeCloseTo(16);
      const g = [p.hp, b.hp];
      hurt(w, null, p, 10);
      expect(b.hp).toBe(g[1]);
      expect(g[0]! - p.hp).toBeCloseTo(10);
      p.hp = g[0]!;
      run(w, 6);
      near((p.hp - g[0]!) / p.stats.maxHp, 0.09, 0.1);
      near((b.hp - g[1]!) / b.stats.maxHp, 0.09, 0.1);
      run(w, 2);
      const e = p.hp,
        f = b.hp;
      hurt(w, null, b, 20);
      expect(p.hp).toBe(e);
      expect(f - b.hp).toBeCloseTo(20);
    });
  it('Blutschwur: Rüstung mildert, tötet nicht, zwei Wächter schaukeln sich nicht auf', () => {
    const { w, p } = pit(),
      b = buddy(w, 'guardian');
    b.stats.hpRegen = 0;
    b.stats.armor = 0;
    cast(w, p, 'oath_link', p, 0.3);
    let h = p.hp;
    hurt(w, null, b, 40);
    expect(h - p.hp).toBeGreaterThan(5);
    expect(h - p.hp).toBeLessThan(15);
    p.stats.armor = 0;
    w.status(p, 'vulnerable', 5);
    w.status(p, 'mark', 5);
    p.hp = 5;
    hurt(w, null, b, 200);
    expect(p.downed).toBe(false);
    expect(p.hp).toBeGreaterThan(0);
    w.clearStatus(p, 'vulnerable');
    w.clearStatus(p, 'mark');
    p.hp = p.stats.maxHp;
    b.hp = b.stats.maxHp;
    cast(w, b, 'oath_link', b, 0.3);
    h = p.hp;
    const bh = b.hp;
    hurt(w, null, b, 50);
    expect(bh - b.hp).toBeCloseTo(30);
    expect(h - p.hp).toBeCloseTo(20);
    p.hp = p.stats.maxHp;
    hurt(w, null, b, 1e6);
    expect(b.downed).toBe(true);
    expect(p.downed).toBe(false);
  });
  it('Blutschwur: getragener Schaden lässt immer 1 LP und verbraucht „Letzter Stand“ nicht; was ein Schild abfängt, kostet nichts', () => {
    const { w, p } = pit([...fx('g_bw_stand'), { id: 'dmg_taken', value: -200 }]),
      b = buddy(w);
    b.stats.armor = p.stats.armor = 0;
    cast(w, p, 'oath_link', p, 0.3);
    b.shield = 100;
    let h = p.hp;
    hurt(w, null, b, 100);
    expect(b.shield).toBeCloseTo(40);
    expect(p.hp).toBe(h);
    b.shield = 0;
    p.hp = 5;
    hurt(w, null, b, 100);
    expect(p.hp).toBe(1);
    expect(p.downed).toBe(false);
    expect(has(p, 'invulnerable')).toBe(false);
    h = b.hp;
    hurt(w, null, b, 10);
    expect(h - b.hp).toBeCloseTo(6);
    expect(p.hp).toBe(1);
    w.damage(null, p, { amount: 1e6, flat: true, element: 'fire' });
    expect(p.hp).toBe(1);
    expect(has(p, 'invulnerable')).toBe(true);
  });
  it('Blutschwur ohne Partner in Reichweite ermächtigt 5 s', () => {
    const { w, p } = pit();
    cast(w, p, 'oath_link', p, 0.25);
    expect(dur(p, 'empower')).toBe(5);
    expect(has(p, 'regen')).toBe(false);
    const q = pit(),
      b = buddy(q.w, 'shade', -14);
    cast(q.w, q.p, 'oath_link', q.p, 0.25);
    expect(has(q.p, 'empower')).toBe(true);
    expect(b.mem.g_oath).toBeUndefined();
  });

  it('Urteilssprung: landet am Zielpunkt, 620 % in 3,5 m, 1 s Betäubung', () => {
    const { w, p } = pit(),
      a = foe(w, p, 6),
      b = foe(w, p, 6, 3),
      out = foe(w, p, 1.5),
      x = p.x;
    let top = 0;
    const ev = cast(w, p, 'judgement_leap', { x: p.x + 6, z: p.z }, 0);
    for (let i = 0; i < 40; i++) {
      ev.push(...run(w, 1 / 60));
      top = Math.max(top, p.y);
    }
    expect(top).toBeGreaterThan(2);
    expect(p.y).toBe(0);
    near(p.x - x, 6, 0.1);
    for (const e of [a, b]) {
      near(coef(p, e), 6.2);
      expect(dur(e, 'stun')).toBe(1);
    }
    expect(dealt(out)).toBe(0);
    expect(ev.some((q) => q.type === 'hit' && q.heavy)).toBe(true);
  });
  it('Urteilssprung reicht höchstens 9 m und hinterlässt nach Abbruch niemanden in der Luft', () => {
    const { w, p } = pit(),
      x = p.x,
      z = p.z;
    cast(w, p, 'judgement_leap', { x: p.x - 30, z: p.z }, 1);
    expect(dist(x, z, p.x, p.z)).toBeLessThan(9.2);
    cast(w, p, 'judgement_leap', { x, z }, 0.35);
    expect(p.y).toBeGreaterThan(1);
    stagger(w, p);
    run(w, 0.1);
    expect(p.y).toBe(0);
  });

  it('Urteilssprung: Landemarke liegt auch vor einer Wand und unter Fesseln am wirklichen Aufschlag', () => {
    for (const stop of ['wand', 'fessel', 'frei']) {
      const { w, p } = pit(fx('g_be_well'));
      if (stop === 'wand') for (let z = Math.floor(p.z) - 3; z < p.z + 3; z++) w.map.solid[z * w.map.w + Math.floor(p.x + 4)] = 1;
      if (stop === 'fessel') w.status(p, 'root', 5);
      const x = p.x;
      cast(w, p, 'judgement_leap', { x: p.x + 8, z: p.z }, 0.3);
      const at = w.state.zones.filter((q) => q.look.startsWith('judgement')).map((q) => [q.x, q.z]);
      expect(at.length).toBe(2);
      run(w, 0.4);
      for (const [mx, mz] of at) {
        expect(mx).toBeCloseTo(p.x, 1);
        expect(mz).toBeCloseTo(p.z, 1);
      }
      expect(p.x - x).toBeLessThan({ wand: 4, fessel: 0.1, frei: 8.2 }[stop]!);
      if (stop === 'frei') expect(p.x - x).toBeGreaterThan(7.8);
    }
  });

  it('Bollwerk der Ewigkeit: Schlag, Rückstoß, Kuppel mit Schutz, Heilung, Geschossfang', () => {
    const { w, p } = pit(),
      b = buddy(w),
      e = foe(w, p, 3),
      far = foe(w, p, 9.5);
    e.maxPoise = e.poise = 399;
    b.stats.hpRegen = 0;
    const x = e.x;
    b.hp = b.stats.maxHp * 0.3;
    const ev = cast(w, p, 'bulwark', p, 0.6);
    near(coef(p, e), 6);
    expect(dealt(far)).toBe(0);
    expect(ev.some((q) => q.type === 'hit' && q.heavy)).toBe(true);
    run(w, 0.9);
    expect(e.x - x).toBeGreaterThan(2.5);
    expect(has(e, 'slow')).toBe(true);
    expect(has(p, 'fortify') && has(b, 'fortify')).toBe(true);
    const h = b.hp,
      evs = run(w, 3);
    near((b.hp - h) / b.stats.maxHp, 0.06, 0.04);
    expect(evs.filter((q) => q.type === 'heal').length).toBeLessThan(12);
    const hp = p.hp;
    bolt(w, far, { look: 'x', element: 'fire', amount: 1, dir: -Math.PI / 2, x: p.x + 8.2, z: p.z });
    run(w, 1);
    expect(p.hp).toBeGreaterThanOrEqual(hp);
    expect(w.state.projectiles.length).toBe(0);
    expect(w.state.zones.some((q) => q.look === 'bulwark')).toBe(true);
    run(w, 5.4);
    expect(w.state.zones.some((q) => q.look === 'bulwark')).toBe(false);
    run(w, 0.4);
    expect(has(p, 'fortify') || has(e, 'slow')).toBe(false);
  });

  it('Zorn des Eides: Schrei, 8 s Raserei, feste Haltung, Schockwellen höchstens alle 0,4 s', () => {
    const { w, p } = pit(),
      a = foe(w, p, 2),
      b = foe(w, p, 4, 0.5),
      far = foe(w, p, -6);
    cast(w, p, 'wrath_of_oath', p, 0.8);
    expect(dur(p, 'enrage')).toBe(8);
    for (const e of [a, b]) {
      near(coef(p, e), 1);
      expect(1e6 - e.poise).toBeCloseTo(90);
    }
    expect(dealt(far)).toBe(0);
    const d = [dealt(a), dealt(b)];
    cast(w, p, 'sword_shield_l1', a, 0.3);
    near((dealt(a) - d[0]!) / p.stats.power, (Abilities.get('sword_shield_l1').hits![0]!.damage + 0.6) * 1.25);
    near((dealt(b) - d[1]!) / p.stats.power, 0.25 * 1.25);
    const waves = () => w.drain().filter((q) => q.type === 'fx' && q.fx === 'wrath_wave').length;
    run(w, 0.4);
    w.drain();
    for (let i = 0; i < 5; i++) w.damage(p, a, { amount: 1, element: 'physical', tags: ['melee'] });
    expect(waves()).toBe(1);
    run(w, 0.35);
    w.damage(p, a, { amount: 1, element: 'physical', tags: ['melee'] });
    expect(waves()).toBe(0);
    w.step();
    run(w, 0.05);
    w.damage(p, a, { amount: 1, element: 'physical', tags: ['ranged'] });
    expect(waves()).toBe(0);
    w.damage(p, a, { amount: 1, element: 'physical', tags: ['melee'] });
    expect(waves()).toBe(1);
    p.action = null;
    damagePoise(w, p, 90);
    run(w, 0.05);
    damagePoise(w, p, 90);
    expect(p.action).toBeNull();
    expect(p.poise).toBeGreaterThan(0);
    run(w, 7);
    expect(has(p, 'enrage')).toBe(false);
    w.damage(p, a, { amount: 1, element: 'physical', tags: ['melee'] });
    expect(waves()).toBe(0);
    expect(p.mem.armored && p.action).toBeFalsy();
  });
  it('Zorn des Eides endet mit dem Sturz des Wächters', () => {
    const { w, p } = pit(),
      a = foe(w, p, 2);
    buddy(w);
    cast(w, p, 'wrath_of_oath', p, 0.8);
    w.damage(null, p, { amount: 1e6, flat: true, element: 'fire' });
    expect(p.downed).toBe(true);
    run(w, 0.1);
    expect(w.state.zones.some((q) => q.look === 'wrath_aura')).toBe(false);
    reviveActor(w, p, 0);
    w.drain();
    w.damage(p, a, { amount: 1, element: 'physical', tags: ['melee'] });
    expect(w.drain().some((q) => q.type === 'fx' && q.fx === 'wrath_wave')).toBe(false);
  });
  it('Zorn des Eides übersteht eine Neuberechnung der Werte (Segen mitten im Kampf)', () => {
    const { w, p } = pit(),
      a = foe(w, p, 2);
    cast(w, p, 'wrath_of_oath', p, 0.8);
    w.updateSetup(p.id, p.setup!);
    w.step();
    w.drain();
    w.damage(p, a, { amount: 1, element: 'physical', tags: ['melee'] });
    expect(w.drain().some((q) => q.type === 'fx' && q.fx === 'wrath_wave')).toBe(true);
  });
});

describe('Wächter: Talentbäume', () => {
  it('drei Spezialisierungen mit je zehn Talenten in gültiger Anordnung', () => {
    expect(
      Specs.all()
        .filter((s) => s.classId === 'guardian')
        .map((s) => s.id),
    ).toEqual(SPECS);
    expect(T.length).toBe(30);
    for (const s of SPECS) {
      const l = T.filter((t) => t.spec === s),
        n = (k: string) => l.filter((t) => t.kind === k).length;
      expect(l.length).toBe(10);
      expect(new Set(l.map((t) => `${t.row}:${t.col}`)).size).toBe(10);
      expect(n('passive')).toBeGreaterThanOrEqual(3);
      expect(n('passive')).toBeLessThanOrEqual(4);
      expect(n('upgrade')).toBeGreaterThanOrEqual(2);
      expect(n('upgrade')).toBeLessThanOrEqual(3);
      expect(n('alternate')).toBeGreaterThanOrEqual(1);
      expect(n('synergy')).toBeGreaterThanOrEqual(1);
      expect(n('keystone')).toBe(1);
      for (const t of l) {
        expect(t.row).toBeGreaterThanOrEqual(0);
        expect(t.row).toBeLessThanOrEqual(6);
        expect(t.col).toBeGreaterThanOrEqual(0);
        expect(t.col).toBeLessThanOrEqual(2);
        expect(t.requires.length > 0, t.id).toBe(t.row > 0);
        for (const r of t.requires) {
          const q = l.find((x) => x.id === r);
          expect(q, `${t.id} → ${r}`).toBeDefined();
          expect(q!.row).toBeLessThan(t.row);
        }
        expect(t.kind === 'keystone').toBe(t.row === 6);
        expect(t.maxRank).toBeLessThanOrEqual(t.kind === 'passive' || t.kind === 'upgrade' ? 3 : 1);
        if (t.kind === 'passive' || t.kind === 'upgrade') expect(t.maxRank).toBeGreaterThanOrEqual(2);
        for (const e of t.effects(1)) expect(Effects.find(e.id), `${t.id}: ${e.id}`).toBeDefined();
        for (let r = 1; r <= t.maxRank; r++) expect(t.desc(r)).not.toMatch(/\{|undefined|NaN/);
        expect(t.effects(0)).toEqual([]);
      }
    }
  });
  const plain = script('guardian', []);
  it('das Drehbuch ist reproduzierbar', () => expect(script('guardian', [])).toBe(plain));
  it('Schlüsseltalente wirken auch mit Hammer und Großschwert', () => {
    for (const weapon of ['hammer', 'greatsword'] as const) {
      const base = script('guardian', [], { weapon });
      for (const t of T.filter((x) => x.kind === 'keystone'))
        expect(script('guardian', t.effects(1), { weapon }), `${weapon}: ${t.id}`).not.toBe(base);
    }
  });
  for (const t of T) it(`${t.id} (${t.name}) verändert den Kampf`, () => expect(script('guardian', t.effects(t.maxRank))).not.toBe(plain));
});

describe('Wächter: Talente im Einzelnen', () => {
  it('Werte: Rüstung, Leben, Kraft, kritische Treffer, Haltung', () => {
    const a = arena('guardian').p,
      b = arena('guardian', { effects: fx('g_bw_plate', 'g_bw_vigor', 'g_zo_grudge', 'g_zo_verdict', 'g_be_stance') }).p;
    expect(b.stats.armor / a.stats.armor).toBeCloseTo(1.18);
    expect(b.stats.maxHp / a.stats.maxHp).toBeCloseTo(1 + 0.12 + 0.09);
    expect(b.stats.power / a.stats.power).toBeCloseTo(1.09);
    expect(b.stats.critChance - a.stats.critChance).toBeCloseTo(0.06);
    expect(b.stats.critDamage - a.stats.critDamage).toBeCloseTo(0.15);
    expect(b.maxPoise / a.maxPoise).toBeCloseTo(1.3);
  });
  it('Wacher Blick verlängert das Parierfenster und verbilligt das Blocken', () => {
    const go = (e: EffectRef[], hold: number) => {
      const { w, p } = pit(e),
        f = foe(w, p, 2);
      run(w, 0.5);
      p.stats.staminaRegen = 0;
      input(w, p.id, { aimX: f.x, aimZ: f.z, buttons: BTN.guard });
      run(w, hold);
      w.damage(f, p, { amount: 40, flat: true, element: 'fire', canCrit: false });
      return { parry: w.drain().some((x) => x.type === 'parry'), cost: p.stats.maxStamina - p.stamina };
    };
    expect(go([], 0.3).parry).toBe(false);
    expect(go(fx('g_bw_parry'), 0.3).parry).toBe(true);
    near(go(fx('g_bw_parry'), 0.6).cost / go([], 0.6).cost, 0.85, 0.02);
    const heal = (e: EffectRef[]) => {
      const { w, p } = pit(e),
        f = foe(w, p, 2);
      run(w, 0.5);
      p.hp = 100;
      input(w, p.id, { aimX: f.x, aimZ: f.z, buttons: BTN.guard });
      run(w, 0.05);
      w.damage(f, p, { amount: 40, flat: true, element: 'fire' });
      return (p.hp - 100) / p.stats.maxHp;
    };
    expect(heal([])).toBeCloseTo(0.04, 3);
    expect(heal(fx('g_bw_parry'))).toBeCloseTo(0.07, 3);
  });
  it('Eherner Wille und Geteilter Schutz', () => {
    const { w, p } = pit(fx('g_bw_will', 'g_bw_share')),
      b = buddy(w),
      c = pit(fx('g_bw_share')),
      far = buddy(c.w, 'shade', -13);
    cast(w, p, 'unyielding', p, 0.05);
    expect(dur(p, 'fortify')).toBe(5);
    expect(p.shield).toBeCloseTo(p.stats.maxHp * 0.23, 3);
    expect(b.shield).toBeCloseTo(p.shield * 0.7, 3);
    cast(c.w, c.p, 'unyielding', c.p, 0.05);
    expect(far.shield).toBe(0);
  });
  it('Eherner Wille: +20 % Schaden, solange der Wächter unerschütterlich ist', () => {
    const { w, p } = pit(fx('g_bw_will')),
      e = foe(w, p, 2);
    w.damage(p, e, { amount: 1, element: 'physical' });
    near(coef(p, e), 1);
    cast(w, p, 'unyielding', p, 0.1);
    w.damage(p, e, { amount: 1, element: 'physical' });
    near(coef(p, e), 2.2);
  });
  it('Weite Wacht: Radius +24 %, 30 % weniger Schaden', () => {
    const { w, p } = pit(fx('g_bw_banner'));
    cast(w, p, 'warding_banner', p, 0.5);
    expect((w.state.zones[0]!.shape as { r: number }).r).toBeCloseTo(4.5 * 1.24);
    p.stats.armor = 0;
    const h = p.hp;
    hurt(w, null, p, 50);
    expect(h - p.hp).toBeCloseTo(35);
  });
  it('Dornenwall: 60 % zurück, nur in Reichweite, höchstens alle 0,5 s', () => {
    const { w, p } = pit(fx('g_bw_thorns')),
      e = foe(w, p, 3),
      far = foe(w, p, 7);
    hurt(w, e, p, 5);
    near(coef(p, e), 0.6);
    const d = dealt(e);
    hurt(w, e, p, 5);
    expect(dealt(e)).toBe(d);
    run(w, 0.55);
    hurt(w, far, p, 5);
    expect(dealt(far)).toBe(0);
    hurt(w, e, p, 5);
    expect(dealt(e)).toBeGreaterThan(d);
  });
  it('Getragene Standarte: Feld folgt dem Wächter und ist 25 % kleiner', () => {
    const { w, p } = pit(fx('g_bw_standard'));
    cast(w, p, 'warding_banner', { x: p.x + 6, z: p.z }, 0.5);
    const z = w.state.zones.find((q) => q.look === 'warding_banner')!;
    expect((z.shape as { r: number }).r).toBeCloseTo(4.5 * 0.75);
    expect(z.x).toBeCloseTo(p.x);
    p.x += 3;
    run(w, 0.1);
    expect(z.x).toBeCloseTo(p.x);
    p.hp = 100;
    p.stamina = 0;
    p.stats.staminaRegen = 0;
    run(w, 2);
    near((p.hp - 100) / p.stats.maxHp, 0.02, 0.02);
    expect(p.stamina).toBe(0);
  });
  it('Schildwelle: 8 % Schild beim Errichten, Bollwerk-Aufladung +50 %', () => {
    for (const id of ['warding_banner', 'bulwark']) {
      const { w, p } = pit(fx('g_bw_wave')),
        b = buddy(w);
      cast(w, p, id, p, 0.7);
      for (const h of [p, b]) expect(h.shield, id).toBeCloseTo(h.stats.maxHp * 0.08, 3);
    }
    const go = (e: EffectRef[]) => {
      const { w, p } = pit(e),
        b = buddy(w),
        f = foe(w, p, 2),
        o = foe(w, p, 3, 1);
      b.stats.critChance = 0;
      cast(w, p, 'warding_banner', f, 0.5);
      w.drain();
      w.damage(b, f, { amount: 1, element: 'arcane' });
      expect(synergies(w.drain(), 'charged_bulwark')).toBe(1);
      return dealt(o);
    };
    near(go(fx('g_bw_wave')) / go([]), 1.5, 0.13);
  });
  it('Letzter Stand: 1 LP, 3 s unverwundbar, 120 s Sperre', () => {
    const { w, p } = pit(fx('g_bw_stand')),
      kill = () => w.damage(null, p, { amount: 1e6, flat: true, element: 'fire' });
    buddy(w);
    kill();
    expect(p.downed).toBe(false);
    expect(p.hp).toBe(1);
    expect(dur(p, 'invulnerable')).toBe(3);
    kill();
    expect(p.hp).toBe(1);
    run(w, 3.1);
    w.state.time += 116;
    kill();
    expect(p.downed).toBe(true);
    const q = pit(fx('g_bw_stand'));
    buddy(q.w);
    q.w.damage(null, q.p, { amount: 1e6, flat: true, element: 'fire' });
    run(q.w, 3.1);
    q.w.state.time += 118;
    q.w.damage(null, q.p, { amount: 1e6, flat: true, element: 'fire' });
    expect(q.p.hp).toBe(1);
  });

  it('Wucht des Eides und Tiefe Narbe', () => {
    const { w, p } = pit(fx('g_zo_weight', 'g_zo_scar')),
      e = foe(w, p, 3);
    cast(w, p, 'earthsplitter', e, 0.6);
    near(coef(p, e), 5 * 1.12 * 1.24);
    expect(p.cooldowns.earthsplitter! + 0.6 - 0).toBeCloseTo(8 * 0.84, 1);
  });
  it('Blutzoll: +20 % unter 35 % Leben, Sieg heilt 3 %', () => {
    const { w, p } = pit(fx('g_zo_toll')),
      e = foe(w, p, 2, 0, 1e4);
    w.damage(p, e, { amount: 1, element: 'physical' });
    near(coef(p, e), 1);
    e.hp = 3000;
    w.damage(p, e, { amount: 1, element: 'physical' });
    near((3000 - e.hp) / p.stats.power, 1.2);
    e.hp = 1;
    p.hp = 50;
    w.damage(p, e, { amount: 1, element: 'physical' });
    expect(p.hp - 50).toBeCloseTo(p.stats.maxHp * 0.03);
  });
  it('Zermalmender Stoß: 375 %, kein Rückstoß', () => {
    const { w, p } = pit(fx('g_zo_crush')),
      e = foe(w, p, 2),
      x = e.x;
    e.maxPoise = e.poise = 300;
    cast(w, p, 'shield_bash', e, 0.6);
    near(coef(p, e), 3.75);
    expect(e.x).toBeCloseTo(x, 1);
    expect(dur(e, 'stun')).toBeGreaterThanOrEqual(0);
  });
  it('Glutspur: 3 s Feuer entlang der Bahn, 30 % alle 0,5 s', () => {
    const { w, p } = pit(fx('g_zo_trail')),
      x = p.x,
      z = p.z,
      off = foe(w, p, 4, 3);
    cast(w, p, 'iron_charge', { x: x + 7, z }, 0.7);
    const q = w.state.zones.find((f) => f.tags.includes('fire'))!;
    near((q.shape as { l: number }).l, 8, 0.05);
    const e = foe(w, p, -3);
    run(w, 1);
    near(coef(p, e), 0.6, 0.08);
    expect(dealt(off)).toBe(0);
    run(w, 2.2);
    expect(w.state.zones.length).toBe(0);
  });
  it('Endloser Zorn: 10 s, Wellen 80 %', () => {
    const { w, p } = pit(fx('g_zo_endless')),
      a = foe(w, p, 2),
      b = foe(w, p, 4);
    cast(w, p, 'wrath_of_oath', p, 0.8);
    expect(dur(p, 'enrage')).toBe(10);
    const d = [dealt(a), dealt(b)];
    w.damage(p, a, { amount: 1, element: 'physical', tags: ['melee'] });
    near((dealt(a) - d[0]!) / p.stats.power, 1.8 * 1.25);
    near((dealt(b) - d[1]!) / p.stats.power, 0.25 * 1.25);
  });
  it('Sollbruchstelle: Zerschmettern und Erdrutsch +40 %, +12 % gegen Wehrlose', () => {
    for (const s of ['stun', 'root', 'freeze'] as const) {
      const { w, p } = pit(fx('g_zo_fracture')),
        e = foe(w, p, 2);
      w.status(e, s, 2);
      w.damage(p, e, { amount: 1, element: 'physical' });
      near(coef(p, e), 1.12);
    }
    const go = (e: EffectRef[], st: 'freeze' | 'stun', id: string) => {
      const { w, p } = pit(e),
        b = buddy(w),
        f = foe(w, p, 2),
        o = foe(w, p, 3, 1);
      w.status(f, st, 2, { src: b });
      w.drain();
      w.damage(p, f, { amount: 1, element: 'physical', heavy: true });
      expect(synergies(w.drain(), id)).toBe(1);
      return dealt(o);
    };
    near(go(fx('g_zo_fracture'), 'freeze', 'shatter') / go([], 'freeze', 'shatter'), 1.4, 0.13);
    near(go(fx('g_zo_fracture'), 'stun', 'landslide') / go([], 'stun', 'landslide'), 1.4, 0.13);
  });
  it('Eid der Raserei: +5 % je schwerem Schlag bis 5x für 6 s, −20 % Rüstung', () => {
    const { w, p } = pit(fx('g_zo_fury')),
      e = foe(w, p, 2),
      o = foe(w, p, 2.5, 1);
    expect(p.stats.armor / arena('guardian').p.stats.armor).toBeCloseTo(0.8);
    const swing = () => {
      for (const t of [e, o]) w.damage(p, t, { amount: 0.1, element: 'physical', heavy: true });
      w.step();
    };
    w.damage(p, e, { amount: 1, element: 'physical' });
    expect(furyOf(w, p)).toBe(0);
    w.drain();
    swing();
    expect(furyOf(w, p)).toBe(1);
    expect(w.drain().filter((x) => x.type === 'fx' && x.fx === 'oath_fury').length).toBe(1);
    for (let i = 0; i < 6; i++) swing();
    expect(furyOf(w, p)).toBe(5);
    const d = dealt(e);
    w.damage(p, e, { amount: 1, element: 'physical' });
    near((dealt(e) - d) / p.stats.power, 1.25);
    run(w, 5.8);
    expect(furyOf(w, p)).toBe(5);
    run(w, 0.3);
    expect(furyOf(w, p)).toBe(0);
  });

  it('Schwere Hand: +24 % Haltungsschaden, +15 % gegen Taumelnde', () => {
    const { w, p } = pit(fx('g_be_hand')),
      e = foe(w, p, 2);
    w.damage(p, e, { amount: 1, element: 'physical', poise: 100 });
    expect(1e6 - e.poise).toBeCloseTo(124);
    near(coef(p, e), 1);
    const f = foe(w, p, 2);
    stagger(w, f);
    w.damage(p, f, { amount: 1, element: 'physical' });
    near(coef(p, f), 1.15);
  });
  it('Dröhnender Schädel und Schildkante', () => {
    const { w, p } = pit(fx('g_be_echo', 'g_be_edge')),
      e = foe(w, p, 2);
    cast(w, p, 'shield_bash', e, 0.27);
    near(coef(p, e), 2.5 * 1.4);
    expect(dur(e, 'stun')).toBeCloseTo(1 * 1.24);
    const d = dealt(e);
    w.damage(p, e, { amount: 1, element: 'physical' });
    near((dealt(e) - d) / p.stats.power, 1.12);
  });
  it('Nachbeben: 320 % sofort, dann zweimal 200 % entlang der Spalte', () => {
    const { w, p } = pit(fx('g_be_after')),
      e = foe(w, p, 6),
      side = foe(w, p, 3, 3);
    cast(w, p, 'earthsplitter', e, 0.6);
    near(coef(p, e), 3.2);
    p.x -= 2;
    run(w, 0.6);
    near(coef(p, e), 5.2);
    run(w, 0.8);
    near(coef(p, e), 7.2);
    run(w, 2);
    near(coef(p, e), 7.2);
    expect(dealt(side)).toBe(0);
  });
  it('Donnerruf: 150 % Schaden und 40 Haltungsschaden', () => {
    const { w, p } = pit(fx('g_be_roar')),
      e = foe(w, p, 6),
      far = foe(w, p, 10);
    cast(w, p, 'challenge', p, 0.4);
    near(coef(p, e), 1.5);
    expect(1e6 - e.poise).toBeCloseTo(40);
    expect(dealt(far)).toBe(0);
    expect(has(e, 'taunt')).toBe(true);
  });
  it('Himmelssturz: +30 % Schaden, +20 % Radius', () => {
    const { w, p } = pit(fx('g_be_fall')),
      e = foe(w, p, 5),
      rim = foe(w, p, 5, 4.5);
    cast(w, p, 'judgement_leap', { x: p.x + 5, z: p.z }, 1);
    near(coef(p, e), 6.2 * 1.3);
    expect(dealt(rim)).toBeGreaterThan(0);
  });
  it('Schwerkraft der Schuld: zieht im Flug heran, Aufschlag 500 %, löst Kollaps aus', () => {
    const at = (w: World, p: Actor) => {
      const e = foe(w, p, 5, 5);
      e.maxPoise = e.poise = 390;
      return e;
    };
    const { w, p } = pit(fx('g_be_well')),
      e = at(w, p),
      ev = cast(w, p, 'judgement_leap', { x: p.x + 5, z: p.z }, 0.6);
    expect(e.z - p.z).toBeLessThan(3.9);
    ev.push(...run(w, 0.3));
    expect(synergies(ev, 'collapse')).toBe(1);
    const first = ev.find((x) => x.type === 'hit' && x.dstId === e.id && x.heavy) as { amount: number };
    near(first.amount / p.stats.power, 5, 0.08);
    const q = pit(),
      f = at(q.w, q.p);
    cast(q.w, q.p, 'judgement_leap', { x: q.p.x + 5, z: q.p.z }, 0.6);
    expect(f.z - q.p.z).toBeGreaterThan(4.4);
    expect(dealt(f)).toBe(0);
  });
  it('Hungrige Spalte: Sog für 2 s, Kollaps +40 %', () => {
    const { w, p } = pit(fx('g_be_maw')),
      e = foe(w, p, 4, 2.5),
      z0 = e.z - p.z;
    e.maxPoise = e.poise = 390;
    cast(w, p, 'earthsplitter', { x: p.x + 4, z: p.z }, 0.35);
    const q = w.state.zones.find((f) => f.tags.includes('pull'))!;
    expect(q.shape).toEqual({ k: 'circle', r: 3 });
    expect(q.life).toBe(2);
    expect(q.x - p.x).toBeCloseTo(4, 1);
    run(w, 0.6);
    expect(e.z - p.z).toBeLessThan(z0 - 1);
    const ev = cast(w, p, 'hammer_h', { x: p.x + 3, z: p.z }, 0.8);
    expect(synergies(ev, 'collapse')).toBe(1);
    const go = (ef: EffectRef[]) => {
      const { w: v, p: a } = pit(ef),
        t = foe(v, a, 2),
        o = foe(v, a, 3, 1);
      field(v, a, { look: 't', element: 'arcane', x: t.x, z: t.z, r: 2, life: 3, tags: ['pull'] });
      v.step();
      v.damage(a, t, { amount: 1, element: 'physical', heavy: true, tags: ['heavy'] });
      return dealt(o);
    };
    near(go(fx('g_be_maw')) / go([]), 1.4, 0.13);
  });
  it('Epizentrum: Taumeln löst 150 % in 4 m aus, je Taumeln einmal, höchstens alle 1,5 s', () => {
    const { w, p } = pit(fx('g_be_center')),
      e = foe(w, p, 5),
      n = foe(w, p, 8),
      out = foe(w, p, 10.5);
    stagger(w, e);
    run(w, 0.5);
    for (const t of [e, n]) near(coef(p, t), 1.5);
    expect(dealt(out)).toBe(0);
    stagger(w, n);
    run(w, 1.05);
    near(coef(p, n), 1.5);
    stagger(w, n);
    run(w, 0.2);
    near(coef(p, n), 3);
    const far = foe(w, p, -14);
    stagger(w, far);
    run(w, 0.2);
    expect(dealt(far)).toBe(0);
  });
  it('Epizentrum: zwei Wächter lösen beide aus', () => {
    const { w, p } = pit(fx('g_be_center')),
      b = w.addPlayer({ ...p.setup! }),
      e = foe(w, p, 5);
    b.x = b.px = p.x - 1.5;
    b.z = b.pz = p.z;
    b.stats.critChance = 0;
    w.step();
    w.drain();
    stagger(w, e);
    const ev = run(w, 0.3);
    expect(ev.filter((x) => x.type === 'fx' && x.fx === 'epicenter').length).toBe(2);
    near(coef(p, e), 3);
  });
  it('Jede verstärkte Synergie existiert', () => {
    for (const t of T) for (const e of t.effects(1)) if (e.id.startsWith('syn_')) expect(Synergies.find(e.id.slice(4)), e.id).toBeDefined();
    expect(energyOf(arena('guardian').p, Abilities.get('earthsplitter'))).toBe(30);
  });
});
