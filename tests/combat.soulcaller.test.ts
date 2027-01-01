import { describe, expect, it } from 'vitest';
import { BTN } from '../src/contracts/sim';
import type { Actor, SimEvent } from '../src/contracts/sim';
import type { World } from '../src/sim/World';
import { stagger } from '../src/sim/combat/damage';
import { cooldownOf } from '../src/sim/combat/actions';
import { fv } from '../src/sim/combat/effects';
import { callSpirit, spiritsOf } from '../src/sim/combat/kit';
import { Abilities, Classes, Effects, Specs, Talents } from '../src/sim/registry';
import { arena, buddy, cast, dealt, foe as rawFoe, has, input, run, script } from './combat.kit';

const TALENTS = Talents.all().filter((t) => t.classId === 'soulcaller');
const fx = (id: string, rank = Talents.get(id).maxRank) => Talents.get(id).effects(rank);
/** Gegner ohne Elementresistenzen, damit Koeffizienten direkt messbar sind. */
function foe(...a: Parameters<typeof rawFoe>): Actor {
  const e = rawFoe(...a);
  e.mem.awakened = true;
  e.mem.fx = [];
  return e;
}
/** Seelenrufer ohne Zufallskritische; `t` = Talente auf Höchstrang. */
function caller(...t: string[]) {
  const r = arena('soulcaller', { effects: t.flatMap((id) => fx(id)) });
  r.p.stats.critChance = 0;
  r.p.stats.healPower = 1;
  return r;
}
const fall = (w: World, a: Actor) => {
  w.damage(null, a, { amount: 1e6, flat: true, element: 'fire' });
  expect(a.downed).toBe(true);
  w.drain();
};
/** Direkter Schaden des Spielers an `e` als Vielfaches seiner Kraft. */
const coef = (ev: SimEvent[], p: Actor, e: Actor) =>
  ev.reduce((s, x) => (x.type === 'hit' && x.srcId === p.id && x.dstId === e.id && !x.dot ? s + x.amount : s), 0) / p.stats.power;
const hitsOn = (ev: SimEvent[], p: Actor, e: Actor) => ev.filter((x) => x.type === 'hit' && x.srcId === p.id && x.dstId === e.id && !x.dot).length;
const near = (v: number, want: number, tol = 0.09) => {
  expect(v).toBeGreaterThan(want * (1 - tol));
  expect(v).toBeLessThan(want * (1 + tol));
};
const statusOf = (e: Actor, id: string) => e.statuses.find((s) => s.id === id);
const flat = (w: World, a: Actor, e: Actor, amount = 100) => w.damage(a, e, { amount, flat: true, element: 'arcane' });

describe('Seelenrufer: Fähigkeiten', () => {
  it('alle Fähigkeiten der Klasse sind registriert', () => {
    const c = Classes.get('soulcaller');
    for (const { id } of [...c.abilities, ...c.ultimates]) {
      const d = Abilities.get(id);
      expect(d.classId).toBe('soulcaller');
      expect(d.desc.length).toBeGreaterThan(30);
    }
    for (const [id, cd, en] of [
      ['soul_spark', 3, 0],
      ['spirit_guardian', 14, 35],
      ['soul_bind', 12, 20],
      ['life_return', 10, 35],
      ['lament', 9, 25],
      ['soul_well', 18, 35],
      ['grave_grasp', 12, 30],
      ['soul_exchange', 14, 0],
    ] as const) {
      expect(Abilities.get(id).cooldown).toBe(cd);
      expect(Abilities.get(id).energy).toBe(en);
    }
  });
  it('Seelenfunke sucht sein Ziel, 230 %, Energie für beide', () => {
    const { w, p } = caller(),
      e = foe(w, p, 7, 2.5),
      b = buddy(w);
    p.stats.energyRegen = b.stats.energyRegen = 0;
    b.energy = 10;
    p.energy = 0;
    p.action = null;
    const ev = cast(w, p, 'soul_spark', { x: p.x + 7, z: p.z + 1, id: e.id }, 0.1);
    p.energy = 20;
    ev.push(...run(w, 1.2));
    near(coef(ev, p, e), 2.3);
    expect(p.energy).toBe(34);
    expect(b.energy).toBe(16);
  });
  it('Geisterwächter: einer für 20 s, Schockwelle 160 % und Spott in 4 m', () => {
    const { w, p } = caller(),
      e = foe(w, p, 5),
      far = foe(w, p, 5, 6.5),
      ev = cast(w, p, 'spirit_guardian', { x: p.x + 3, z: p.z }, 0.35);
    const s = spiritsOf(w, p);
    expect(s.map((x) => x.defId)).toEqual(['spirit_guard']);
    near(coef(ev, p, e), 1.6);
    expect(dealt(far)).toBe(0);
    expect(statusOf(e, 'taunt')!.srcId).toBe(s[0]!.id);
    expect(statusOf(e, 'taunt')!.t).toBeLessThanOrEqual(2);
    expect(s[0]!.mem.life).toBeGreaterThan(19.5);
    expect(s[0]!.mem.life).toBeLessThanOrEqual(20);
    cast(w, p, 'spirit_guardian', { x: p.x + 3, z: p.z }, 0.6);
    expect(spiritsOf(w, p)).toHaveLength(1);
    const t = spiritsOf(w, p)[0]!;
    e.hp = 0;
    e.dead = far.dead = true;
    run(w, 19);
    expect(t.dead).toBe(false);
    run(w, 1);
    expect(t.dead).toBe(true);
  });
  it('Seelenbindung: 160 % an beide, 40 % geteilt, 8 s', () => {
    const { w, p } = caller(),
      a = foe(w, p, 5),
      b = foe(w, p, 7, 1),
      c = foe(w, p, 5, -5),
      ev = cast(w, p, 'soul_bind', a, 0.4);
    near(coef(ev, p, a), 1.6);
    near(coef(ev, p, b), 1.6);
    expect(dealt(c)).toBe(0);
    expect(statusOf(a, 'soulbind')!.linkId).toBe(b.id);
    expect(statusOf(b, 'soulbind')!.linkId).toBe(a.id);
    expect(has(a, 'vulnerable')).toBe(false);
    for (const [x, y] of [
      [a, b],
      [b, a],
    ] as const) {
      const h = y.hp,
        d = flat(w, p, x);
      expect(h - y.hp).toBeCloseTo(d * 0.4, 5);
    }
    run(w, 7.4);
    expect(has(a, 'soulbind')).toBe(true);
    run(w, 0.5);
    expect(has(a, 'soulbind')).toBe(false);
  });
  it('Seelenbindung: einzelner Gegner wird verwundbar, ohne Ziel gibt es die Kosten zurück', () => {
    const { w, p } = caller(),
      a = foe(w, p, 5),
      ev = cast(w, p, 'soul_bind', a, 0.4);
    near(coef(ev, p, a), 1.6);
    expect(has(a, 'soulbind')).toBe(false);
    expect(statusOf(a, 'vulnerable')!.dur).toBe(4);
    a.dead = true;
    p.stats.energyRegen = 0;
    cast(w, p, 'soul_bind', { x: p.x + 5, z: p.z }, 0.4);
    expect(p.energy).toBe(p.stats.maxEnergy);
    expect(p.cooldowns.soul_bind ?? 0).toBeLessThanOrEqual(1);
  });
  it('Lebensrückgabe heilt den am schwersten Verletzten um 22 % + 120 % Kraft', () => {
    const { w, p } = caller(),
      b = buddy(w);
    p.stats.hpRegen = b.stats.hpRegen = 0;
    p.hp = p.stats.maxHp * 0.5;
    b.hp = b.stats.maxHp * 0.2;
    const h = b.hp,
      ph = p.hp;
    cast(w, p, 'life_return', p, 0.6);
    expect(p.hp - ph).toBeCloseTo(p.stats.maxHp * 0.22 + p.stats.power * 1.2, 4);
    cast(w, p, 'life_return', { x: b.x, z: b.z }, 0.6);
    expect(b.hp - h).toBeCloseTo(b.stats.maxHp * 0.22 + p.stats.power * 1.2, 4);
  });
  it('Lebensrückgabe füllt die Wiederbelebung zur Hälfte, hält 12 s und belebt beim zweiten Mal', () => {
    const { w, p } = caller(),
      b = buddy(w, 'arcanist', -9);
    fall(w, b);
    cast(w, p, 'life_return', { x: b.x, z: b.z }, 0.6);
    expect(b.revive).toBeCloseTo(0.5, 1);
    run(w, 9);
    expect(b.downed).toBe(true);
    expect(b.revive).toBeCloseTo(0.5, 1);
    cast(w, p, 'life_return', { x: b.x, z: b.z }, 0.6);
    expect(b.downed).toBe(false);
    expect(b.hp).toBeGreaterThan(0);
    const o = caller(),
      c = buddy(o.w);
    fall(o.w, c);
    cast(o.w, o.p, 'life_return', c, 13.5);
    expect(c.revive).toBe(0);
    const f = caller(),
      d = buddy(f.w, 'arcanist', -9);
    fall(f.w, d);
    d.x = d.px = f.p.x - 16;
    cast(f.w, f.p, 'life_return', d, 0.6);
    expect(d.revive).toBe(0);
  });
  it('Klagelied: Kegel 6 m, 380 % Schatten, schwächt 5 s, verstummt 2 s, unterbricht', () => {
    const { w, p } = caller(),
      e = foe(w, p, 5.5),
      back = foe(w, p, -3),
      far = foe(w, p, 7.5),
      witch = w.spawnEnemy('mist_witch', p.x + 4, p.z + 1);
    witch.stats.maxHp = witch.hp = 1e5;
    witch.maxPoise = witch.poise = 1e6;
    const melee = Abilities.all().find((d) => d.slot === 'enemy' && d.windup > 0.4)!;
    p.action = null;
    e.action = { id: melee.id, phase: 'windup', t: 0, windup: 3, active: 0.1, recover: 0.1, aimX: p.x, aimZ: p.z, aim: 0, targetId: p.id, hit: 0 };
    const ev = cast(w, p, 'lament', e, 0.25);
    near(coef(ev, p, e), 3.8);
    expect(ev.some((x) => x.type === 'hit' && x.dstId === e.id && x.element === 'shadow')).toBe(true);
    expect(e.action?.id).toBe('stagger');
    expect(statusOf(e, 'weaken')!.dur).toBe(5);
    expect(statusOf(e, 'silence')!.dur).toBe(2);
    expect(dealt(back) + dealt(far)).toBe(0);
    w.drain();
    const quiet = run(w, 1.8);
    expect(quiet.some((x) => x.type === 'cast' && x.actorId === witch.id && Abilities.get(x.ability).element !== 'physical')).toBe(false);
  });
  it('Seelenbrunnen: 8 s Schutzfeld, 3 % Leben und 4 Energie je Sekunde, nur im Kreis', () => {
    const { w, p } = caller(),
      b = buddy(w, 'arcanist', -9);
    for (const h of [p, b]) {
      h.stats.hpRegen = h.stats.energyRegen = 0;
      h.hp = h.stats.maxHp * 0.3;
      h.energy = 0;
    }
    cast(w, p, 'soul_well', { x: p.x + 2, z: p.z }, 0);
    p.energy = 0;
    run(w, 0.4);
    const z = w.state.zones.find((s) => s.look === 'soul_well')!;
    expect(z.tags).toContain('protect');
    expect(z.shape).toMatchObject({ r: 4.5 });
    run(w, 9);
    expect(p.hp / p.stats.maxHp).toBeCloseTo(0.3 + 0.24, 4);
    expect(p.energy).toBeCloseTo(32, 4);
    expect(b.hp / b.stats.maxHp).toBeCloseTo(0.3, 5);
    expect(w.state.zones).toHaveLength(0);
  });
  it('Griff der Gräber: 200 % + viermal 60 %, setzt fest und verflucht', () => {
    const { w, p } = caller(),
      e = foe(w, p, 6),
      out = foe(w, p, 6, 4.5);
    const ev = cast(w, p, 'grave_grasp', { x: p.x + 6, z: p.z }, 0.35);
    near(coef(ev, p, e), 2);
    expect(statusOf(e, 'root')!.dur).toBeCloseTo(1.8);
    expect(statusOf(e, 'curse')!.dur).toBe(5);
    ev.push(...run(w, 3));
    expect(hitsOn(ev, p, e)).toBe(5);
    near(coef(ev, p, e), 4.4);
    expect(dealt(out)).toBe(0);
  });
  it('Eigene Treffer heilen 3 % des Schadens, und nur ihn selbst', () => {
    const { w, p } = caller(),
      b = buddy(w),
      e = foe(w, p, 4);
    p.stats.hpRegen = b.stats.hpRegen = 0;
    e.stats.power = 0;
    p.hp = b.hp = 20;
    w.drain();
    flat(w, p, e, 1000);
    expect(p.hp - 20).toBeCloseTo(dealt(e) * 0.03, 4);
    expect(p.hp).toBeGreaterThan(20);
    expect(b.hp).toBe(20);
  });
  it('Seelentausch: 15 % Leben, 480 %, Heilung bis 30 %', () => {
    const { w, p } = caller(),
      b = buddy(w),
      e = foe(w, p, 4),
      out = foe(w, p, 7);
    p.stats.hpRegen = b.stats.hpRegen = p.stats.lifesteal = 0;
    e.stats.power = out.stats.power = 0;
    p.hp = 100;
    b.hp = 20;
    b.stats.maxHp = 1000;
    const h = b.hp;
    const ev = cast(w, p, 'soul_exchange', e, 0.6);
    near(coef(ev, p, e), 4.8);
    expect(dealt(out)).toBe(0);
    expect(p.hp).toBeCloseTo(85, 5);
    expect(b.hp - h).toBeCloseTo(dealt(e) * 0.5, 4);
    b.stats.maxHp = 100;
    b.hp = 20;
    p.hp = 1;
    cast(w, p, 'soul_exchange', e, 0.6);
    expect(b.hp).toBeCloseTo(50, 4);
    expect(p.hp).toBe(1);
    expect(p.downed).toBe(false);
  });
  it('Armee der Verlorenen: sechs Seelen binnen 1 s für 12 s, 300 % in 5 m', () => {
    const { w, p } = caller(),
      e = foe(w, p, 4.5),
      out = foe(w, p, 8),
      ev = cast(w, p, 'army_of_lost', e, 0.5);
    near(coef(ev, p, e), 3);
    expect(hitsOn(ev, p, out)).toBe(0);
    expect(spiritsOf(w, p).length).toBeLessThan(3);
    run(w, 1);
    const s = spiritsOf(w, p);
    expect(s).toHaveLength(6);
    expect(s.every((x) => x.defId === 'lost_soul')).toBe(true);
    expect(p.ult).toBeLessThan(30);
    e.dead = out.dead = true;
    run(w, 9.5);
    expect(spiritsOf(w, p)).toHaveLength(6);
    run(w, 3);
    expect(spiritsOf(w, p)).toHaveLength(0);
  });
  it('Requiem: heilt 50 %, belebt mit 60 %, 800 % schwer und schwächt', () => {
    const { w, p } = caller(),
      b = buddy(w),
      e = foe(w, p, 10),
      out = foe(w, p, 14);
    p.stats.hpRegen = p.stats.lifesteal = 0;
    p.hp = p.stats.maxHp * 0.2;
    fall(w, b);
    const ev = cast(w, p, 'requiem', p, 1);
    expect(p.hp / p.stats.maxHp).toBeCloseTo(0.7, 4);
    expect(b.downed).toBe(false);
    near(b.hp / b.stats.maxHp, 0.6, 0.02);
    near(coef(ev, p, e), 8);
    expect(ev.some((x) => x.type === 'hit' && x.dstId === e.id && x.heavy)).toBe(true);
    expect(statusOf(e, 'weaken')!.dur).toBe(5);
    expect(dealt(out)).toBe(0);
  });
  it('area_-Boni vergrößern eigene Radien', () => {
    const go = (area: number) => {
      const { w, p } = arena('soulcaller', { effects: [{ id: 'area_soul_exchange', value: area }] }),
        e = foe(w, p, 6.5);
      cast(w, p, 'soul_exchange', e, 0.6);
      return dealt(e);
    };
    expect(go(0)).toBe(0);
    expect(go(40)).toBeGreaterThan(0);
  });
});

describe('Seelenrufer: Talentbäume', () => {
  it('drei Spezialisierungen mit je zehn sauber gesetzten Talenten', () => {
    const specs = Specs.all().filter((s) => s.classId === 'soulcaller');
    expect(specs.map((s) => s.id)).toEqual(['c_rufer', 'c_hueter', 'c_fluch']);
    for (const s of specs) {
      const l = TALENTS.filter((t) => t.spec === s.id),
        n = (k: string) => l.filter((t) => t.kind === k).length;
      expect(l).toHaveLength(10);
      expect(new Set(l.map((t) => `${t.row}:${t.col}`)).size).toBe(10);
      expect(n('passive')).toBeGreaterThanOrEqual(3);
      expect(n('passive')).toBeLessThanOrEqual(4);
      expect(n('upgrade')).toBeGreaterThanOrEqual(2);
      expect(n('upgrade')).toBeLessThanOrEqual(3);
      expect(n('alternate')).toBeGreaterThanOrEqual(1);
      expect(n('synergy')).toBeGreaterThanOrEqual(1);
      expect(l.filter((t) => t.row === 6).map((t) => t.kind)).toEqual(['keystone']);
      expect(n('keystone')).toBe(1);
      for (const t of l) {
        expect(t.row).toBeGreaterThanOrEqual(0);
        expect(t.row).toBeLessThanOrEqual(6);
        expect(t.col).toBeLessThanOrEqual(2);
        expect(t.requires.length > 0).toBe(t.row > 0);
        for (const r of t.requires) {
          const q = l.find((x) => x.id === r)!;
          expect(q, `${t.id} -> ${r}`).toBeTruthy();
          expect(q.row).toBeLessThan(t.row);
        }
        expect(t.maxRank).toBeGreaterThanOrEqual(t.kind === 'passive' || t.kind === 'upgrade' ? 2 : 1);
        expect(t.maxRank).toBeLessThanOrEqual(t.kind === 'passive' || t.kind === 'upgrade' ? 3 : 1);
        for (const e of t.effects(1)) expect(Effects.find(e.id), `${t.id}: ${e.id}`).toBeTruthy();
        expect(t.desc(1)).not.toMatch(/[{}]|undefined|NaN/);
        expect(t.effects(0)).toEqual([]);
      }
    }
  });
  // Im Drehbuch nicht sichtbar, daher unten einzeln mit und ohne Talent geprüft: niemand wird wiederbelebt,
  // die Energie beider ist beim Seelenfunken voll, und beim Tod eines Verfluchten sind die übrigen schon verflucht.
  const TARGETED = ['c_hueter_return', 'c_hueter_gift', 'c_fluch_spread'],
    base = script('soulcaller', []);
  it.each(TALENTS.filter((t) => !TARGETED.includes(t.id)).map((t) => t.id))('%s verändert den Kampf', (id) => {
    expect(script('soulcaller', fx(id))).not.toBe(base);
  });
  it('das Drehbuch ist deterministisch', () => {
    expect(script('soulcaller', [])).toBe(base);
  });
});

describe('Rufer', () => {
  it('Grabesstimme und Festes Band stärken Geister', () => {
    const plain = caller(),
      a = callSpirit(plain.w, plain.p, 'lost_soul', plain.p.x + 1, plain.p.z),
      o = caller('c_rufer_call', 'c_rufer_bond'),
      b = callSpirit(o.w, o.p, 'lost_soul', o.p.x + 1, o.p.z);
    expect(b.stats.power / a.stats.power).toBeCloseTo(1.15);
    expect(b.stats.maxHp / a.stats.maxHp).toBeCloseTo(1.36);
    expect(b.mem.life / a.mem.life).toBeCloseTo(1.24);
  });
  it('Wuchtige Ankunft: 80 % mehr Schaden, 30 % weiter', () => {
    const { w, p } = caller('c_rufer_arrival'),
      e = foe(w, p, 3),
      edge = foe(w, p, 3, 5.4),
      ev = cast(w, p, 'spirit_guardian', { x: p.x + 3, z: p.z }, 0.35);
    near(coef(ev, p, e), 1.6 * 1.8);
    expect(dealt(edge)).toBeGreaterThan(0);
  });
  it('Kein Ende ruft Seelen am Ort des Todes, höchstens bis 8 Geister', () => {
    const { w, p } = caller('c_rufer_reap');
    let n = 0;
    for (let i = 0; i < 300; i++) {
      const e = foe(w, p, 3, 0, 1);
      w.damage(p, e, { amount: 5, element: 'spirit' });
      const s = spiritsOf(w, p);
      if (s.length) {
        n++;
        expect(s[0]!.defId).toBe('lost_soul');
        expect(s[0]!.mem.life).toBe(10);
        for (const x of s) x.dead = true;
      }
    }
    near(n / 300, 0.3, 0.25);
    for (let i = 0; i < 8; i++) callSpirit(w, p, 'lost_soul', p.x, p.z);
    for (let i = 0; i < 40; i++) w.damage(p, foe(w, p, 3, 0, 1), { amount: 5, element: 'spirit' });
    expect(spiritsOf(w, p)).toHaveLength(8);
  });
  it('Doppelte Wache: drei Wächter, kürzere Abklingzeit, größere Schar', () => {
    const { w, p } = caller('c_rufer_twin');
    for (let i = 0; i < 4; i++) cast(w, p, 'spirit_guardian', { x: p.x + 2, z: p.z }, 0.6);
    expect(spiritsOf(w, p)).toHaveLength(3);
    expect(cooldownOf(p, Abilities.get('spirit_guardian'))).toBeCloseTo(14 * 0.8);
    const o = caller('c_rufer_twin', 'c_rufer_swarm');
    cast(o.w, o.p, 'spirit_guardian', { x: o.p.x + 2, z: o.p.z }, 0.5);
    expect(spiritsOf(o.w, o.p)).toHaveLength(5);
  });
  it('Letzter Atem: vergehende Geister zerbersten einmal mit 60 % in 3 m', () => {
    const { w, p } = caller('c_rufer_breath'),
      e = foe(w, p, 5),
      out = foe(w, p, 5, 6),
      s = callSpirit(w, p, 'lost_soul', e.x + 1, e.z, { life: 0.01 });
    s.action = null;
    const ev = run(w, 2);
    expect(s.dead).toBe(true);
    near(coef(ev, p, e), 0.6);
    expect(hitsOn(ev, p, e)).toBe(1);
    expect(dealt(out)).toBe(0);
  });
  it('Ruf der Vielen: drei Seelen für 12 s, kein Wächter, kein Spott', () => {
    const { w, p } = caller('c_rufer_swarm'),
      e = foe(w, p, 3),
      ev = cast(w, p, 'spirit_guardian', { x: p.x + 3, z: p.z }, 0.35),
      s = spiritsOf(w, p);
    expect(s.map((x) => x.defId)).toEqual(['lost_soul', 'lost_soul', 'lost_soul']);
    expect(s[0]!.mem.life).toBeGreaterThan(11.5);
    expect(s[0]!.mem.life).toBeLessThanOrEqual(12);
    near(coef(ev, p, e), 1.6);
    expect(has(e, 'taunt')).toBe(false);
  });
  it('Schnitter im Gefolge: stärkere Seelenernte und eine Seele für 8 s', () => {
    const go = (...t: string[]) => {
      const { w, p } = caller(...t),
        b = buddy(w),
        e = foe(w, p, 3);
      w.status(e, 'weaken', 5, { src: b });
      w.drain();
      w.damage(p, e, { amount: 0.01, element: 'spirit' });
      const ev = w.drain();
      expect(ev.some((x) => x.type === 'synergy' && x.id === 'soul_harvest')).toBe(true);
      return { d: dealt(e) / p.stats.power, s: spiritsOf(w, p) };
    };
    const a = go(),
      b = go('c_rufer_harvest');
    near(b.d / a.d, 1.4, 0.15);
    expect(a.s).toHaveLength(0);
    expect(b.s).toHaveLength(1);
    expect(b.s[0]!.mem.life).toBe(8);
  });
  it('Chor der Verlorenen: ab drei Geistern 15 % mehr, Geister erben Element und heilen', () => {
    const { w, p } = caller('c_rufer_choir'),
      e = foe(w, p, 6);
    p.stats.hpRegen = 0;
    const avg = () => {
      let s = 0;
      for (let i = 0; i < 60; i++) s += flat(w, p, e);
      return s / 60;
    };
    const s = [0, 1].map(() => callSpirit(w, p, 'lost_soul', p.x - 3, p.z));
    near(avg(), 100, 0.03);
    s.push(callSpirit(w, p, 'lost_soul', p.x - 3, p.z));
    near(avg(), 115, 0.03);
    run(w, 0.02);
    w.damage(p, e, { amount: 0.1, element: 'shadow' });
    for (const x of s) x.stats.critChance = 0;
    p.hp = 50;
    w.drain();
    const d = w.damage(s[0]!, e, { amount: 100, flat: true, element: 'physical' }),
      ev = w.drain();
    const extra = ev.filter((x) => x.type === 'hit' && x.element === 'shadow');
    expect(extra).toHaveLength(1);
    near((extra[0] as { amount: number }).amount, d * 0.15, 0.1);
    expect(p.hp - 50).toBeCloseTo(p.stats.maxHp * 0.005, 5);
    s[0]!.dead = true;
    w.damage(s[1]!, e, { amount: 100, flat: true, element: 'physical' });
    expect(w.drain().filter((x) => x.type === 'hit')).toHaveLength(1);
  });
});

describe('Hüter', () => {
  it('Geteilter Funke gibt 6 und 10 Energie zusätzlich', () => {
    const { w, p } = caller('c_hueter_gift'),
      e = foe(w, p, 4),
      b = buddy(w);
    p.stats.energyRegen = b.stats.energyRegen = 0;
    b.energy = 0;
    cast(w, p, 'soul_spark', e, 0.05);
    p.energy = 0;
    run(w, 1);
    expect(p.energy).toBe(20);
    expect(b.energy).toBe(16);
  });
  it('Noch nicht: 60 % schneller beleben, 24 % mehr Leben', () => {
    const { w, p } = caller('c_hueter_return'),
      b = buddy(w);
    fall(w, b);
    input(w, p.id, { buttons: BTN.interact });
    run(w, 1.7);
    expect(b.downed).toBe(true);
    run(w, 0.25);
    expect(b.downed).toBe(false);
    near(b.hp / b.stats.maxHp, 0.64, 0.02);
    const o = caller(),
      c = buddy(o.w);
    fall(o.w, c);
    input(o.w, o.p.id, { buttons: BTN.interact });
    run(o.w, 1.95);
    expect(c.downed).toBe(true);
  });
  it('Überfließendes Licht: 70 % des Überschusses als Schild', () => {
    const { w, p } = caller('c_hueter_overflow'),
      b = buddy(w);
    p.stats.hpRegen = b.stats.hpRegen = 0;
    b.hp = b.stats.maxHp - 10;
    const full = b.stats.maxHp * 0.22 + p.stats.power * 1.2;
    cast(w, p, 'life_return', b, 0.4);
    expect(b.hp).toBe(b.stats.maxHp);
    expect(b.shield).toBeCloseTo((full - 10) * 0.7, 3);
    run(w, 5);
    expect(b.shield).toBeGreaterThan(0);
    run(w, 4);
    expect(b.shield).toBe(0);
  });
  it('Zweites Leben springt mit 80 % auf den nächsten Verletzten', () => {
    const { w, p } = caller('c_hueter_leap'),
      b = buddy(w);
    p.stats.hpRegen = b.stats.hpRegen = 0;
    p.hp = p.stats.maxHp * 0.5;
    b.hp = b.stats.maxHp * 0.2;
    const ph = p.hp;
    cast(w, p, 'life_return', b, 0.5);
    expect(p.hp - ph).toBeCloseTo((p.stats.maxHp * 0.22 + p.stats.power * 1.2) * 0.8, 4);
  });
  it('Quell des Mutes ermächtigt im Brunnen und 3 s danach', () => {
    const { w, p } = caller('c_hueter_well'),
      b = buddy(w);
    cast(w, p, 'soul_well', p, 1);
    expect(has(p, 'empower') && has(b, 'empower')).toBe(true);
    b.x = b.px = p.x - 9;
    run(w, 2.9);
    expect(has(b, 'empower')).toBe(true);
    run(w, 0.2);
    expect(has(b, 'empower')).toBe(false);
    expect(has(p, 'empower')).toBe(true);
  });
  it('Heimkehrender Funke: 190 % Schaden, heilt den Schwächsten um 5 %', () => {
    const { w, p } = caller('c_hueter_mend'),
      e = foe(w, p, 5),
      b = buddy(w);
    p.stats.hpRegen = b.stats.hpRegen = 0;
    b.hp = 40;
    const ev = cast(w, p, 'soul_spark', e, 1);
    near(coef(ev, p, e), 1.9);
    expect(b.hp - 40).toBeCloseTo(b.stats.maxHp * 0.05, 5);
  });
  it('Bund der Lebenden: Aufladung und Blutritus stärker, Abklingzeiten sinken um 1 s', () => {
    const go = (kind: 'bulwark' | 'blood', ...t: string[]) => {
      const { w, p } = caller(...t),
        b = buddy(w),
        e = foe(w, p, 3);
      b.stats.critChance = 0;
      p.cooldowns = { lament: 5 };
      if (kind === 'bulwark') {
        cast(w, p, 'soul_well', e, 0.5);
        p.cooldowns = { lament: 5 };
        w.drain();
        w.damage(b, e, { amount: 0.01, element: 'fire' });
      } else {
        w.status(e, 'bleed', 5, { src: b, value: 0.001 });
        w.damage(p, e, { amount: 0.01, element: 'spirit' });
      }
      expect(w.drain().some((x) => x.type === 'synergy' && x.id === (kind === 'bulwark' ? 'charged_bulwark' : 'blood_rite'))).toBe(true);
      return { d: dealt(e), cd: p.cooldowns.lament };
    };
    for (const k of ['bulwark', 'blood'] as const) {
      const a = go(k),
        b = go(k, 'c_hueter_covenant');
      near(b.d / a.d, 1.35, 0.15);
      expect(a.cd).toBeCloseTo(5);
      expect(b.cd).toBeCloseTo(4);
    }
  });
  it('Segen der Heimkehr: ab 10 % Heilung ermächtigt und eilig, je Ziel alle 8 s', () => {
    const { w, p } = caller('c_hueter_blessing'),
      b = buddy(w),
      hurt = () => {
        b.hp = b.stats.maxHp * 0.3;
      };
    hurt();
    w.heal(p, b, b.stats.maxHp * 0.09);
    expect(has(b, 'empower')).toBe(false);
    w.heal(p, b, b.stats.maxHp * 0.12);
    expect(statusOf(b, 'empower')!.dur).toBe(4);
    expect(statusOf(b, 'haste')!.dur).toBe(4);
    run(w, 4.2);
    hurt();
    w.heal(p, b, b.stats.maxHp * 0.3);
    expect(has(b, 'empower')).toBe(false);
    p.hp = 10;
    w.heal(p, p, p.stats.maxHp * 0.3);
    expect(has(p, 'empower')).toBe(true);
    run(w, 4);
    hurt();
    w.heal(p, b, b.stats.maxHp * 0.3);
    expect(has(b, 'empower')).toBe(true);
  });
});

describe('Fluch', () => {
  it('Salz in die Wunde: 12 % gegen Verfluchte oder Geschwächte', () => {
    const { w, p } = caller('c_fluch_torment'),
      e = foe(w, p, 4),
      avg = () => {
        let s = 0;
        for (let i = 0; i < 60; i++) s += flat(w, p, e);
        return s / 60;
      };
    near(avg(), 100, 0.03);
    w.status(e, 'curse', 5);
    near(avg(), 112, 0.02);
    w.status(e, 'weaken', 5);
    near(avg(), 112, 0.02);
  });
  it('Langer Nachhall und Tiefe Bindung', () => {
    const a = caller('c_fluch_dirge'),
      e = foe(a.w, a.p, 4),
      ev = cast(a.w, a.p, 'lament', e, 0.3);
    near(coef(ev, a.p, e), 3.8 * 1.4);
    expect(statusOf(e, 'weaken')!.dur).toBeCloseTo(7);
    const b = caller('c_fluch_depth'),
      x = foe(b.w, b.p, 4),
      y = foe(b.w, b.p, 6),
      e2 = cast(b.w, b.p, 'soul_bind', x, 0.35);
    near(coef(e2, b.p, x), 1.6 * 1.6);
    const h = y.hp,
      d = flat(b.w, b.p, x);
    expect(h - y.hp).toBeCloseTo(d * 0.6, 5);
  });
  it('Wandernder Fluch springt auf zwei Unverfluchte, 120 % Schaden', () => {
    const { w, p } = caller('c_fluch_spread'),
      v = foe(w, p, 4, 0, 10),
      l = [foe(w, p, 5, 1), foe(w, p, 5, -1), foe(w, p, 4, 2)],
      far = foe(w, p, 12);
    w.status(v, 'curse', 5);
    w.drain();
    w.damage(p, v, { amount: 10, element: 'spirit' });
    const ev = w.drain();
    const hit = l.filter((e) => dealt(e) > 0);
    expect(hit).toHaveLength(2);
    for (const e of hit) {
      near(coef(ev, p, e), 1.2);
      expect(statusOf(e, 'curse')!.dur).toBe(5);
    }
    expect(dealt(far)).toBe(0);
    const o = caller('c_fluch_spread'),
      u = foe(o.w, o.p, 4, 0, 10),
      n = foe(o.w, o.p, 5);
    o.w.damage(o.p, u, { amount: 10, element: 'spirit' });
    expect(dealt(n)).toBe(0);
    const q = caller(),
      x = foe(q.w, q.p, 4, 0, 10),
      y = foe(q.w, q.p, 5);
    q.w.status(x, 'curse', 5);
    q.w.damage(q.p, x, { amount: 10, element: 'spirit' });
    expect(x.dead).toBe(true);
    expect(has(y, 'curse')).toBe(false);
  });
  it('Hungrige Erde: 30 % mehr Schaden, sechs Nachschläge', () => {
    const { w, p } = caller('c_fluch_graves'),
      e = foe(w, p, 5),
      ev = cast(w, p, 'grave_grasp', e, 4);
    expect(hitsOn(ev, p, e)).toBe(7);
    near(coef(ev, p, e), (2 + 6 * 0.6) * 1.3);
  });
  it('Seelenkette verkettet drei Gegner zum Ring', () => {
    const { w, p } = caller('c_fluch_chain'),
      l = [foe(w, p, 4), foe(w, p, 5, 1.5), foe(w, p, 5, -2), foe(w, p, 8, 5)];
    cast(w, p, 'soul_bind', l[0]!, 0.35);
    const ring = l.slice(0, 3);
    expect(l.map((e) => has(e, 'soulbind'))).toEqual([true, true, true, false]);
    let at = ring[0]!;
    const seen = new Set<number>();
    for (let i = 0; i < 3; i++) {
      seen.add(at.id);
      const next = w.actor(statusOf(at, 'soulbind')!.linkId!)!,
        h = next.hp,
        d = flat(w, p, at);
      expect(h - next.hp).toBeCloseTo(d * 0.4, 5);
      at = next;
    }
    expect(seen.size).toBe(3);
    expect(at).toBe(ring[0]);
  });
  it('Chor ringsum: 5 m Umkreis, Fluch statt Verstummen', () => {
    const { w, p } = caller('c_fluch_round'),
      l = [foe(w, p, 3), foe(w, p, -4), foe(w, p, 0, 4)],
      out = foe(w, p, 6.5),
      ev = cast(w, p, 'lament', l[0]!, 0.3);
    for (const e of l) {
      near(coef(ev, p, e), 3.8);
      expect(statusOf(e, 'curse')!.dur).toBe(5);
      expect(has(e, 'weaken')).toBe(true);
      expect(has(e, 'silence')).toBe(false);
    }
    expect(dealt(out)).toBe(0);
  });
  it('Gewitter der Seelen: Synergien 35 % stärker, Bindung elektrisiert', () => {
    const go = (id: 'soulstorm' | 'soul_harvest', ...t: string[]) => {
      const { w, p } = caller(...t),
        b = buddy(w),
        e = foe(w, p, 3),
        o = foe(w, p, 9);
      b.stats.critChance = 0;
      if (id === 'soulstorm') {
        w.status(e, 'soulbind', 8, { src: p, linkId: o.id, value: 0.0001 });
        w.status(o, 'soulbind', 8, { src: p, linkId: e.id, value: 0.0001 });
        w.damage(b, e, { amount: 0.01, element: 'lightning' });
      } else {
        w.status(e, 'curse', 5, { src: b });
        w.damage(p, e, { amount: 0.01, element: 'spirit' });
      }
      expect(w.drain().some((x) => x.type === 'synergy' && x.id === id)).toBe(true);
      return dealt(e);
    };
    for (const id of ['soulstorm', 'soul_harvest'] as const) near(go(id, 'c_fluch_storm') / go(id), 1.35, 0.15);
    const { w, p } = caller('c_fluch_storm'),
      e = foe(w, p, 3),
      o = foe(w, p, 5);
    cast(w, p, 'soul_bind', e, 0.35);
    expect(statusOf(e, 'shock')!.dur).toBe(5);
    expect(has(o, 'shock')).toBe(true);
  });
  it('Urteil der Vergessenen: 25 % mehr für dich, Partner und Geister, nur bei beiden Flüchen', () => {
    const { w, p } = caller('c_fluch_verdict'),
      b = buddy(w, 'guardian'),
      e = foe(w, p, 4),
      s = callSpirit(w, p, 'lost_soul', p.x - 3, p.z);
    b.stats.critChance = s.stats.critChance = 0;
    const avg = (src: Actor) => {
      let sum = 0;
      for (let i = 0; i < 60; i++) sum += w.damage(src, e, { amount: 100, flat: true, element: 'arcane', secondary: true });
      return sum / 60;
    };
    w.status(e, 'curse', 20);
    run(w, 0.05);
    near(avg(p), 100, 0.03);
    w.status(e, 'weaken', 20);
    run(w, 0.05);
    for (const src of [p, b, s]) near(avg(src), 125, 0.03);
    run(w, 1);
    near(avg(p), 125, 0.03);
    w.clearStatus(e, 'curse');
    near(avg(p), 100, 0.03);
    expect(fv(p, 'c_verdict')).toBe(25);
  });
  it('Taumelnde und tote Ziele stören die Fähigkeiten nicht', () => {
    const { w, p } = caller('c_fluch_chain', 'c_fluch_verdict', 'c_rufer_choir'),
      e = foe(w, p, 3, 0, 1),
      o = foe(w, p, 4, 1);
    stagger(w, o);
    cast(w, p, 'soul_bind', e, 0.5);
    expect(e.dead).toBe(true);
    expect(has(o, 'vulnerable')).toBe(true);
  });
});

describe('Seelenrufer: Randfälle', () => {
  const ALL = [...Classes.get('soulcaller').abilities, ...Classes.get('soulcaller').ultimates].map((x) => x.id);
  /** Zustand bleibt endlich, nichts läuft endlos weiter. */
  const sane = (w: World) => {
    for (const a of w.state.actors)
      for (const v of [a.hp, a.shield, a.energy, a.ult, a.x, a.z]) {
        expect(Number.isFinite(v)).toBe(true);
        expect(v).toBeGreaterThanOrEqual(0);
      }
  };
  it.each(ALL)('%s: ohne Ziel, ohne Partner, mit gefallenem Partner und an Bossen', (id) => {
    const every = TALENTS.map((t) => t.id);
    const solo = caller(...every);
    cast(solo.w, solo.p, id, { x: solo.p.x + 3, z: solo.p.z }, 14);
    sane(solo.w);
    expect(solo.w.state.zones).toHaveLength(0);
    expect(solo.p.action).toBeNull();
    const duo = caller(...every),
      b = buddy(duo.w);
    fall(duo.w, b);
    cast(duo.w, duo.p, id, foe(duo.w, duo.p, 3), 2);
    sane(duo.w);
    expect(b.downed).toBe(id !== 'requiem');
    const last = caller(...every),
      boss = last.w.spawnEnemy('fallen_guardian', last.p.x + 4, last.p.z);
    boss.stats.power = 0;
    boss.stats.maxHp = boss.hp = 1e5;
    cast(last.w, last.p, id, boss, 2);
    sane(last.w);
    for (const s of ['taunt', 'root', 'silence', 'stun']) expect(has(boss, s)).toBe(false);
  });
  it.each(ALL)('%s: Rufer fällt sofort nach dem Wirken', (id) => {
    const { w, p } = caller(...TALENTS.map((t) => t.id));
    buddy(w);
    foe(w, p, 3);
    foe(w, p, 4, 1);
    cast(w, p, id, { x: p.x + 3, z: p.z }, 0.6);
    fall(w, p);
    run(w, 14);
    sane(w);
    expect(w.state.zones).toHaveLength(0);
  });
  it('Armee: Betäubung nach dem Ausholen verschluckt keine Seelen', () => {
    const { w, p } = caller(),
      e = foe(w, p, 4);
    cast(w, p, 'army_of_lost', e, 0.5);
    w.status(p, 'stun', 3);
    run(w, 1.1);
    expect(spiritsOf(w, p)).toHaveLength(6);
  });
  it('Armee und Requiem: Abbruch im Ausholen erstattet die Ladung', () => {
    for (const id of ['army_of_lost', 'requiem']) {
      const { w, p } = caller();
      cast(w, p, id, p, 0.2);
      w.status(p, 'stun', 1);
      run(w, 0.05);
      expect(p.ult).toBe(100);
      expect(spiritsOf(w, p)).toHaveLength(0);
    }
  });
  it('Bund der Lebenden: Aufladung an drei Gruppen zugleich senkt Abklingzeiten nur einmal je 2 s', () => {
    const { w, p } = caller('c_hueter_covenant'),
      b = buddy(w),
      l = [0, 7, -7].map((z) => foe(w, p, 2, z));
    cast(w, p, 'soul_well', p, 0.5);
    w.drain();
    p.cooldowns = { lament: 9 };
    for (const e of l) w.damage(b, e, { amount: 0.01, element: 'fire' });
    expect(w.drain().filter((x) => x.type === 'synergy').length).toBe(3);
    expect(p.cooldowns.lament).toBeCloseTo(8);
  });
  it('Seelentausch heilt auch mit Heilboni höchstens 30 %', () => {
    const { w, p } = arena('soulcaller', { effects: [{ id: 'lg_soul_anchor', value: 50 }] }),
      b = buddy(w),
      e = foe(w, p, 3);
    b.stats.hpRegen = 0;
    b.stats.maxHp = 100;
    b.hp = 20;
    cast(w, p, 'soul_exchange', e, 0.6);
    expect(b.hp).toBeCloseTo(50, 4);
  });
  it('Ruf der Vielen: ein neuer Ruf löst die alte Schar ab, die Armee bleibt', () => {
    const { w, p } = caller('c_rufer_swarm');
    cast(w, p, 'army_of_lost', p, 1.6);
    for (let i = 0; i < 3; i++) {
      cast(w, p, 'spirit_guardian', { x: p.x + 2, z: p.z }, 0.6);
      expect(spiritsOf(w, p)).toHaveLength(9);
    }
  });
  it('zwei Seelenrufer: Geister getrennt, Urteil nicht doppelt', () => {
    const { w, p } = caller('c_fluch_verdict', 'c_rufer_choir', 'c_rufer_breath'),
      b = buddy(w, 'soulcaller');
    b.setup!.effects = p.setup!.effects;
    w.updateSetup(b.id, b.setup!);
    b.stats.critChance = 0;
    const e = foe(w, p, 4);
    cast(w, p, 'army_of_lost', p, 1.6);
    cast(w, b, 'spirit_guardian', { x: p.x + 2, z: p.z + 2 }, 0.6);
    expect(spiritsOf(w, p)).toHaveLength(6);
    expect(spiritsOf(w, b)).toHaveLength(1);
    w.status(e, 'curse', 9);
    w.status(e, 'weaken', 9);
    run(w, 0.05);
    let sum = 0;
    for (let i = 0; i < 60; i++) sum += w.damage(b, e, { amount: 100, flat: true, element: 'arcane', secondary: true });
    near(sum / 60, 125, 0.03);
  });
});
