import { describe, expect, it } from 'vitest';
import type { Actor, EffectRef, SimEvent } from '../src/contracts/sim';
import type { World } from '../src/sim/World';
import { tryCast } from '../src/sim/combat/actions';
import { field } from '../src/sim/combat/kit';
import { stacksOf } from '../src/sim/combat/status';
import { Abilities, Classes, Specs, Talents } from '../src/sim/registry';
import { arena, buddy, cast, dealt, foe as rawFoe, has, input, run, script } from './combat.kit';

/** Zielpuppe ohne Elementwiderstand und ohne eigene Angriffe. */
function foe(w: World, p: Actor, dx = 2, dz = 0, hp?: number): Actor {
  const e = rawFoe(w, p, dx, dz, hp);
  e.mem.awakened = true;
  e.mem.fx = [];
  e.cooldowns.lost_claw = e.cooldowns.lost_lunge = 1e9;
  return e;
}
const talent = (id: string, rank?: number): EffectRef[] => {
  const t = Talents.get(id);
  return t.effects(rank ?? t.maxRank);
};
/** Arena ohne kritische Treffer; `el` verhindert den Bonus der Resonanz beim ersten Treffer. */
function lab(el: string, effects: EffectRef[] = [], seed = 7) {
  const s = arena('arcanist', { effects, seed });
  s.p.stats.critChance = 0;
  s.p.mem.lastElement = el;
  return s;
}
const hits = (ev: SimEvent[], dst?: Actor, el?: string) =>
  ev.flatMap((x) => (x.type === 'hit' && !x.dot && (!dst || x.dstId === dst.id) && (!el || x.element === el) ? [x] : []));
/** Summe direkter Treffer in Vielfachen der Kraft. */
const sum = (p: Actor, ev: SimEvent[], dst?: Actor, el?: string) => hits(ev, dst, el).reduce((s, x) => s + x.amount, 0) / p.stats.power;
const near = (v: number, want: number, tol = 0.075) => {
  expect(v).toBeGreaterThan(want * (1 - tol));
  expect(v).toBeLessThan(want * (1 + tol));
};
const gap = (a: Actor, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
const fxs = (ev: SimEvent[], fx: string) => ev.filter((x) => x.type === 'fx' && x.fx === fx).length;
const syns = (ev: SimEvent[], id: string) => ev.filter((x) => x.type === 'synergy' && x.id === id).length;
/** Treffer ohne Synergien messen: Sperrzeit weit in die Zukunft setzen. */
const noSyn = (e: Actor, ...ids: string[]) => {
  e.mem.syn = Object.fromEntries(ids.map((i) => [i, 1e9]));
};

describe('Arkanist: Fähigkeiten', () => {
  it('Arkane Geschosse: fünf zu je 75 %, alle auf ein einzelnes Ziel, auch aus nächster Nähe', () => {
    for (const d of [1.2, 4, 7]) {
      const { w, p } = lab('arcane'),
        e = foe(w, p, d),
        h = hits(cast(w, p, 'arcane_missiles', e, 2), e);
      expect(h.length, `Abstand ${d}`).toBe(5);
      for (const x of h) near(x.amount / p.stats.power, 0.75, 0.1);
    }
  });
  it('Arkane Geschosse verteilen sich auf mehrere Gegner und erlauben Ausweichen', () => {
    const { w, p } = lab('arcane'),
      l = [foe(w, p, 5), foe(w, p, 5, 2.5), foe(w, p, 5, -2.5)],
      ev = cast(w, p, 'arcane_missiles', l[0]!, 2);
    for (const e of l) expect(hits(ev, e).length).toBeGreaterThan(0);
    expect(hits(ev).length).toBe(5);
    expect(Abilities.get('arcane_missiles').dodgeCancel).toBe(true);
  });
  it('Frostnova: 240 % im Umkreis von 4,5 m und 1,6 s Frost, außerhalb nichts', () => {
    const { w, p } = lab('ice'),
      a = foe(w, p, 3),
      b = foe(w, p, -4),
      far = foe(w, p, 5.6),
      ev = cast(w, p, 'frost_nova', a, 0.4);
    near(sum(p, ev, a), 2.4);
    near(sum(p, ev, b), 2.4);
    expect(dealt(far)).toBe(0);
    expect(has(far, 'freeze')).toBe(false);
    expect(a.statuses.find((s) => s.id === 'freeze')!.dur).toBeCloseTo(1.6);
    run(w, 1.6);
    expect(has(a, 'freeze')).toBe(false);
  });
  it('Riss der Leere: fünf Impulse zu 35 %, Einsturz mit 140 %, kein Selbst-Kollaps', () => {
    const { w, p } = lab('shadow'),
      e = foe(w, p, 4),
      ev = cast(w, p, 'void_rift', e, 3.5),
      h = hits(ev, e);
    expect(h.length).toBe(6);
    near(h.slice(0, 5).reduce((s, x) => s + x.amount, 0) / p.stats.power, 1.75);
    near(h[5]!.amount / p.stats.power, 1.4, 0.08);
    expect(syns(ev, 'collapse')).toBe(0);
    expect(fxs(ev, 'void_implosion')).toBe(1);
  });
  it('Riss der Leere zieht auch laufende Gegner in 1,5 s ins Zentrum und bereitet Kollaps vor', () => {
    const { w, p } = lab('shadow'),
      at = { x: p.x + 5, z: p.z },
      l = [w.spawnEnemy('lost', at.x + 3.5, at.z), w.spawnEnemy('lost', at.x, at.z + 3.5), w.spawnEnemy('lost', at.x - 2, at.z - 3)];
    for (const e of l) {
      e.stats.maxHp = e.hp = 1e5;
      e.mem.alert = true;
    }
    cast(w, p, 'void_rift', at, 0.3);
    const near0 = l.map(() => 99);
    for (let i = 0; i < 90; i++) {
      run(w, 1 / 60);
      l.forEach((e, k) => {
        near0[k] = Math.min(near0[k]!, gap(e, at));
      });
    }
    for (const d of near0) expect(d).toBeLessThan(1); // danach darf ein Ausfallschritt kurz hinausführen
    p.action = null;
    expect(syns(cast(w, p, 'starfall', at, 0), 'collapse')).toBe(0);
    expect(syns(cast(w, p, 'phase_step', l[0]!, 0.2), 'collapse')).toBeLessThanOrEqual(1);
    const s = lab('shadow'),
      f = foe(s.w, s.p, 2);
    cast(s.w, s.p, 'void_rift', f, 0.6);
    expect(syns(cast(s.w, s.p, 'frost_nova', f, 0.4), 'collapse')).toBe(1);
  });
  it('Flammenkreis: zehn Impulse zu 25 % über 5 s, jede Sekunde ein Stapel Verbrennung, Umkreis 3,2 m', () => {
    const { w, p } = lab('fire'),
      e = foe(w, p, 4),
      out = foe(w, p, 4, 4.2),
      ev = cast(w, p, 'flame_circle', e, 0.5);
    expect(stacksOf(e, 'burn')).toBe(1);
    for (const n of [2, 3, 4, 5]) {
      ev.push(...run(w, 1));
      expect(stacksOf(e, 'burn')).toBe(n);
    }
    ev.push(...run(w, 1.2));
    const h = hits(ev, e);
    expect(h.length).toBe(10);
    near(sum(p, ev, e), 2.5);
    expect(has(e, 'burn')).toBe(true);
    run(w, 1);
    expect(has(e, 'burn')).toBe(false);
    expect(dealt(out)).toBe(0);
    const s = lab('fire');
    cast(s.w, s.p, 'flame_circle', { x: s.p.x + 4, z: s.p.z }, 1);
    expect(s.w.state.zones.some((z) => z.tags.includes('fire'))).toBe(true);
    run(s.w, 5);
    expect(s.w.state.zones.length).toBe(0);
  });
  it('Kettenblitz: 220 % und bis zu vier Sprünge, je 15 % schwächer, elektrisiert 5 s', () => {
    const { w, p } = lab('lightning'),
      l = [2, 3.5, 5, 6.5, 8, 9.5].map((x, i) => foe(w, p, x, i % 2 ? 0.8 : -0.8)),
      ev = cast(w, p, 'chain_lightning', l[0]!, 0.4);
    [2.2, 1.87, 1.59, 1.351, 1.148].forEach((v, i) => near(sum(p, ev, l[i]), v));
    expect(dealt(l[5]!)).toBe(0);
    expect(has(l[4]!, 'shock')).toBe(true);
    expect(l[0]!.statuses[0]!.dur).toBe(5);
    const s = lab('lightning'),
      e = foe(s.w, s.p, 4);
    near(sum(s.p, cast(s.w, s.p, 'chain_lightning', e, 0.4), e), 2.2);
  });
  it('Phasenschritt: 6,5 m in Bewegungsrichtung, sonst zum Ziel; 180 % am Startpunkt; 0,3 s unverwundbar', () => {
    const { w, p } = lab('arcane'),
      e = foe(w, p, 1.5),
      far = foe(w, p, 6),
      x0 = p.x;
    const ev = cast(w, p, 'phase_step', e, 0.15);
    expect(p.x - x0).toBeGreaterThan(5);
    expect(p.x - x0).toBeLessThan(7.2);
    near(sum(p, ev, e), 1.8);
    expect(dealt(far)).toBe(0);
    expect(has(p, 'invulnerable')).toBe(true);
    const hp = p.hp;
    w.damage(e, p, { amount: 50, flat: true, element: 'fire' });
    expect(p.hp).toBe(hp);
    run(w, 0.35);
    expect(has(p, 'invulnerable')).toBe(false);
    const s = lab('arcane'),
      x1 = s.p.x,
      z1 = s.p.z;
    input(s.w, s.p.id, { mx: -1, aimX: s.p.x + 5, aimZ: s.p.z });
    cast(s.w, s.p, 'phase_step', { x: x1 + 5, z: z1 }, 0.12);
    expect(s.p.x - x1).toBeLessThan(-4.5);
  });
  it('Himmelsriss: durchnässt, acht Blitze zu 70 % (+25 % durch Nässe) auf Gegner darin, löst Gewitterregen aus', () => {
    const { w, p } = lab('lightning'),
      e = foe(w, p, 4),
      out = foe(w, p, 4, 11.5);
    noSyn(e, 'thunderstorm');
    const ev = cast(w, p, 'sky_tear', e, 6),
      h = hits(ev, e);
    expect(h.length).toBe(8);
    near(sum(p, ev, e), 8 * 0.7 * 1.25);
    expect(dealt(out)).toBe(0);
    expect(fxs(ev, 'lightning_strike')).toBe(8);
    const s = lab('lightning'),
      f = foe(s.w, s.p, 4),
      g = foe(s.w, s.p, 5, 2),
      ev2 = cast(s.w, s.p, 'sky_tear', f, 6);
    expect(syns(ev2, 'thunderstorm')).toBeGreaterThan(0);
    expect(dealt(f)).toBeGreaterThan(0);
    expect(dealt(g)).toBeGreaterThan(0);
    const wet = lab('lightning'),
      v = foe(wet.w, wet.p, 4);
    cast(wet.w, wet.p, 'sky_tear', v, 0.5);
    expect(has(v, 'wet')).toBe(true);
    expect(dealt(v)).toBe(0);
  });
  it('Sternenfall: nach 1,1 s 450 % schwer mit drei Stapeln Verbrennung, danach glüht der Boden 3 s', () => {
    const { w, p } = lab('fire'),
      e = foe(w, p, 5);
    expect(hits(cast(w, p, 'starfall', e, 1.3)).length).toBe(0);
    const ev = run(w, 0.15),
      h = hits(ev, e);
    expect(h[0]!.heavy).toBe(true);
    near(h[0]!.amount / p.stats.power, 4.5);
    expect(stacksOf(e, 'burn')).toBe(3);
    const rest = [...h.slice(1), ...hits(run(w, 4), e)];
    expect(rest.length).toBe(6);
    near(rest.reduce((s, x) => s + x.amount, 0) / p.stats.power, 0.9, 0.1);
    expect(w.state.zones.length).toBe(0);
  });
  it('Eclipse: zieht aus 9 m heran, dann 1700 % schwer im Umkreis von 7,5 m und 5 s Schwächung', () => {
    const { w, p } = lab('arcane'),
      a = foe(w, p, 0, 3),
      b = foe(w, p, 8.8),
      g0 = gap(b, p);
    b.maxPoise = 300;
    const early = cast(w, p, 'eclipse_nova', a, 1.3);
    expect(hits(early).length).toBe(0);
    expect(gap(b, p)).toBeLessThan(g0 - 3);
    const ev = run(w, 0.3);
    for (const e of [a, b]) {
      near(sum(p, ev, e), 17);
      expect(hits(ev, e)[0]!.heavy).toBe(true);
      expect(e.statuses.find((s) => s.id === 'weaken')!.dur).toBe(5);
    }
    expect(p.ult).toBeLessThan(20);
  });
  it('Stillstand: Sturm folgt 6 s, zwölf Impulse zu 90 %, am Ende 600 % und volles Einfrieren', () => {
    const { w, p } = lab('ice'),
      e = foe(w, p, 4);
    const ev = cast(w, p, 'absolute_zero', e, 6.3),
      h = hits(ev, e);
    expect(h.length).toBe(12);
    near(sum(p, ev, e), 10.8);
    expect(has(e, 'chill')).toBe(true);
    expect(has(e, 'freeze')).toBe(false);
    const end = run(w, 0.3);
    near(sum(p, end, e), 6);
    expect(e.statuses.find((s) => s.id === 'freeze')!.dur).toBeCloseTo(2.5);
    const s = lab('ice'),
      far = foe(s.w, s.p, 11);
    cast(s.w, s.p, 'absolute_zero', far, 0.6);
    expect(dealt(far)).toBe(0);
    s.p.x = far.x - 3;
    run(s.w, 1);
    expect(dealt(far)).toBeGreaterThan(0);
  });
  it('Kettenblitz elektrisiert auch Gegner, deren Schild den Treffer ganz schluckt', () => {
    const { w, p } = lab('lightning'),
      e = foe(w, p, 4);
    e.shield = 1e6;
    cast(w, p, 'chain_lightning', e, 0.4);
    expect(dealt(e)).toBe(0);
    expect(has(e, 'shock')).toBe(true);
  });
  it('Stillstand friert auch Durchnässte erst am Ende ein, dann voll', () => {
    const { w, p } = lab('ice'),
      e = foe(w, p, 3);
    w.status(e, 'wet', 60, { src: p });
    const ev = cast(w, p, 'absolute_zero', e, 6.2);
    expect(hits(ev, e).length).toBe(12);
    expect(has(e, 'chill')).toBe(true);
    expect(has(e, 'freeze')).toBe(false);
    run(w, 0.4);
    expect(e.statuses.find((s) => s.id === 'freeze')!.dur).toBeCloseTo(2.5);
  });
  it('Zonen am Träger enden mit seinem Tod, feste Zonen wirken zu Ende', () => {
    for (const [id, fx, left] of [
      ['flame_circle', talent('a_glut_mantle'), 0],
      ['flame_circle', [], 1],
      ['void_rift', [], 1],
    ] as [string, EffectRef[], number][]) {
      const { w, p } = lab('fire', fx),
        e = foe(w, p, 2);
      buddy(w);
      cast(w, p, id, e, 0.5);
      p.dead = true;
      run(w, 0.1);
      expect(w.state.zones.length, id).toBe(left);
      const h = dealt(e);
      run(w, 6);
      if (left) expect(dealt(e)).toBeGreaterThan(h);
      expect(w.state.zones.length).toBe(0);
    }
  });
  it('Stirbt das Ziel mitten in der Salve, suchen sich die übrigen Geschosse ein neues', () => {
    const { w, p } = lab('arcane'),
      a = foe(w, p, 3, 0, 1),
      b = foe(w, p, 4, 2.5),
      ev = cast(w, p, 'arcane_missiles', a, 2);
    expect(a.dead).toBe(true);
    expect(hits(ev, b).length).toBeGreaterThan(2);
    expect(w.state.projectiles.length).toBe(0);
  });
  it('Betäubung im Ausholen gibt die Ultimate zurück, danach bleibt nichts hängen', () => {
    for (const id of ['eclipse_nova', 'absolute_zero']) {
      const { w, p } = lab('ice'),
        e = foe(w, p, 3);
      cast(w, p, id, e, 0.2);
      w.status(p, 'stun', 1, { src: e });
      run(w, 1);
      expect(p.ult).toBe(100);
      expect(p.action).toBeNull();
      expect(w.state.zones.length).toBe(0);
      expect(dealt(e)).toBe(0);
    }
  });
  it('alle zehn sind registriert, gehören dem Arkanisten und kosten höchstens das Übliche', () => {
    const c = Classes.get('arcanist');
    for (const { id } of [...c.abilities, ...c.ultimates]) {
      const d = Abilities.get(id);
      expect(d.classId).toBe('arcanist');
      expect(d.desc.length).toBeGreaterThan(40);
      expect(d.energy!).toBeLessThanOrEqual(45);
    }
  });
});

describe('Arkanist: Talentbäume', () => {
  const specs = () => Specs.all().filter((s) => s.classId === 'arcanist');
  it('drei Spezialisierungen mit gültigem Aufbau', () => {
    expect(specs().map((s) => s.id)).toEqual(['a_glut', 'a_frost', 'a_leere']);
    for (const s of specs()) {
      const l = Talents.all().filter((t) => t.spec === s.id),
        by = new Map(l.map((t) => [t.id, t])),
        n = (k: string) => l.filter((t) => t.kind === k).length;
      expect(l.length).toBe(10);
      expect(new Set(l.map((t) => `${t.row}/${t.col}`)).size).toBe(10);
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
        for (const r of t.requires) expect(by.get(r)!.row, `${t.id} braucht ${r}`).toBeLessThan(t.row);
        if (t.kind === 'keystone') expect(t.row).toBe(6);
        if (t.kind === 'passive' || t.kind === 'upgrade') {
          expect(t.maxRank).toBeGreaterThanOrEqual(2);
          expect(t.maxRank).toBeLessThanOrEqual(3);
        } else expect(t.maxRank).toBe(1);
        for (let r = 1; r <= t.maxRank; r++) expect(t.desc(r)).not.toMatch(/[{}]|NaN/);
      }
    }
  });
  const base = script('arcanist', []);
  for (const t of Talents.all().filter((x) => x.classId === 'arcanist'))
    it(`${t.id} wirkt messbar`, () => {
      expect(script('arcanist', t.effects(t.maxRank))).not.toBe(base);
    });
});

describe('Arkanist: Glut', () => {
  it('Flammenmantel folgt dem Arkanisten', () => {
    const { w, p } = lab('fire', talent('a_glut_mantle')),
      e = foe(w, p, 9);
    cast(w, p, 'flame_circle', e, 0.5);
    expect(dealt(e)).toBe(0);
    const z = w.state.zones[0]!;
    expect(gap(p, z)).toBeLessThan(0.1);
    p.x += 7;
    run(w, 1);
    expect(dealt(e)).toBeGreaterThan(0);
    expect(gap(p, z)).toBeLessThan(0.1);
  });
  it('Sternschauer: drei Einschläge zu je 180 %, verteilt auf Gegner, ohne Krater', () => {
    const { w, p } = lab('fire', talent('a_glut_split')),
      e = foe(w, p, 5),
      ev = cast(w, p, 'starfall', e, 2.2);
    expect(hits(ev, e).length).toBe(3);
    near(sum(p, ev, e), 5.4);
    expect(stacksOf(e, 'burn')).toBe(3);
    expect(w.state.zones.length).toBe(0);
    const s = lab('fire', talent('a_glut_split')),
      l = [foe(s.w, s.p, 3), foe(s.w, s.p, 3, 3.8), foe(s.w, s.p, 3, -3.8)],
      ev2 = cast(s.w, s.p, 'starfall', l[0]!, 2.2);
    for (const x of l) near(sum(s.p, ev2, x), 1.8);
  });
  it('Letzter Funke: Brennende zerbersten, andere nicht', () => {
    const go = (burning: boolean) => {
      const { w, p } = lab('physical', talent('a_glut_death')),
        a = foe(w, p, 3, 0, 5),
        b = foe(w, p, 4.5);
      if (burning) w.status(a, 'burn', 5, { src: p });
      w.damage(p, a, { amount: 2, element: 'physical' });
      expect(a.dead).toBe(true);
      return { v: dealt(b) / p.stats.power, burn: has(b, 'burn') };
    };
    const y = go(true);
    near(y.v, 1.2);
    expect(y.burn).toBe(true);
    expect(go(false).v).toBe(0);
  });
  it('Heißes Blut verstärkt Treffer jeder Art, aber nur gegen Brennende', () => {
    const go = (burning: boolean) => {
      const { w, p } = lab('arcane', talent('a_glut_blood')),
        e = foe(w, p, 3);
      if (burning) w.status(e, 'burn', 60, { src: p });
      for (let i = 0; i < 200; i++) w.damage(p, e, { amount: 1, element: 'arcane' });
      return dealt(e) / 200 / p.stats.power;
    };
    near(go(true), 1.15, 0.02);
    near(go(false), 1, 0.02);
  });
  it('Funkenflug fügt je Rang einen Stapel hinzu', () => {
    for (const r of [1, 2]) {
      const { w, p } = lab('fire', talent('a_glut_sparks', r)),
        e = foe(w, p, 4);
      w.status(e, 'burn', 3, { src: p });
      expect(stacksOf(e, 'burn')).toBe(1 + r);
    }
  });
  it('Schwarze Flamme verstärkt genau ihre drei Synergien um 40 %', () => {
    const go = (id: string, fx: EffectRef[]) => {
      const { w, p } = lab('fire', fx),
        b = buddy(w, 'soulcaller'),
        e = foe(w, p, 3),
        o = foe(w, p, 3, 1.8);
      if (id === 'firestorm') {
        field(w, b, { look: 't', element: 'fire', x: e.x, z: e.z, r: 1, life: 5, tags: ['fire'] });
        w.step();
      } else w.status(e, id === 'toxic_blast' ? 'poison' : 'mark', 5, { src: b });
      w.damage(p, e, { amount: 1, element: 'fire', heavy: id === 'firestorm' });
      expect(syns(w.drain(), id)).toBe(1);
      return dealt(o);
    };
    for (const id of ['shadowburn', 'toxic_blast', 'firestorm']) near(go(id, talent('a_glut_syn')) / go(id, []), 1.4, 0.02);
  });
  it('Weltenbrand zündet bei fünf Stapeln: 320 % im Umkreis von 3 m, je Gegner höchstens alle 2 s', () => {
    const { w, p } = lab('fire', talent('a_glut_key')),
      e = foe(w, p, 3),
      o = foe(w, p, 5),
      far = foe(w, p, 8),
      hitE = (el: 'fire' | 'ice') => {
        const h = dealt(o);
        w.damage(p, e, { amount: 0.1, element: el });
        return (dealt(o) - h) / p.stats.power;
      };
    w.status(e, 'burn', 30, { src: p, stacks: 4 });
    expect(hitE('fire')).toBe(0);
    w.status(e, 'burn', 30, { src: p });
    expect(hitE('ice')).toBe(0);
    near(hitE('fire'), 3.2);
    expect(dealt(far)).toBe(0);
    expect(hitE('fire')).toBe(0);
    run(w, 1.9);
    expect(hitE('fire')).toBe(0);
    run(w, 0.2);
    near(hitE('fire'), 3.2);
    // Auch das Nachbarziel mit vollen Stapeln trifft niemanden doppelt.
    w.status(o, 'burn', 30, { src: p, stacks: 5 });
    const h = dealt(e);
    w.damage(p, o, { amount: 0.1, element: 'fire' });
    expect(dealt(e)).toBe(h);
  });
});

describe('Arkanist: Frost', () => {
  it('Ferner Frost bricht am Zielpunkt aus, höchstens 9 m weit', () => {
    const { w, p } = lab('ice', talent('a_frost_far')),
      by = foe(w, p, -1.5),
      e = foe(w, p, 7),
      ev = cast(w, p, 'frost_nova', e, 0.4);
    near(sum(p, ev, e), 2.4);
    expect(has(e, 'freeze')).toBe(true);
    expect(dealt(by)).toBe(0);
    const s = lab('ice', talent('a_frost_far')),
      nova = cast(s.w, s.p, 'frost_nova', { x: s.p.x + 30, z: s.p.z }, 0.4).find((x) => x.type === 'fx' && x.fx === 'frost_nova')!;
    if (nova.type !== 'fx') throw new Error();
    expect(nova.x - s.p.x).toBeCloseTo(9);
  });
  it('Nachhall: zweite Nova nach 2 s mit 80 % und zwei Stapeln Unterkühlung', () => {
    const { w, p } = lab('ice', talent('a_frost_echo')),
      e = foe(w, p, 3);
    cast(w, p, 'frost_nova', e, 2.1);
    const d = dealt(e);
    near(d / p.stats.power, 2.4);
    run(w, 0.2);
    near((dealt(e) - d) / p.stats.power, 1.92);
    expect(stacksOf(e, 'chill')).toBe(2);
  });
  it('Haarrisse und Spröde wirken nur auf Gefrorene bzw. Unterkühlte', () => {
    const go = (fx: EffectRef[], st: 'freeze' | 'chill' | null) => {
      const { w, p } = arena('arcanist', { effects: fx });
      p.stats.critChance = 0;
      const e = foe(w, p, 3);
      let n = 0,
        crit = 0,
        sumD = 0;
      for (let i = 0; i < 400; i++) {
        e.statuses = [];
        e.mem.cc = undefined;
        if (st) w.status(e, st, 5);
        const h = dealt(e);
        w.damage(p, e, { amount: 1, element: 'arcane' });
        sumD += dealt(e) - h;
      }
      for (const x of w.drain())
        if (x.type === 'hit') {
          n++;
          crit += +x.crit;
        }
      return { crit: crit / n, d: sumD / n / p.stats.power };
    };
    const c = go(talent('a_frost_crack'), 'freeze').crit;
    expect(c).toBeGreaterThan(0.13);
    expect(c).toBeLessThan(0.27);
    expect(go(talent('a_frost_crack'), 'chill').crit).toBe(0);
    near(go(talent('a_frost_brittle'), 'chill').d, 1.12, 0.02);
    near(go(talent('a_frost_brittle'), 'freeze').d, 1.12, 0.02);
    near(go(talent('a_frost_brittle'), null).d, 1, 0.02);
  });
  it('Tiefer Winter verlängert das Einfrieren um 24 %', () => {
    const { w, p } = lab('ice', talent('a_frost_deep')),
      e = foe(w, p, 3);
    cast(w, p, 'frost_nova', e, 0.3);
    expect(e.statuses.find((s) => s.id === 'freeze')!.dur).toBeCloseTo(1.6 * 1.24);
  });
  it('Eishaut gibt je eingefrorenem Gegner 6 % Leben als Schild, einmal je Vereisung', () => {
    const { w, p } = lab('ice', talent('a_frost_skin'));
    const l = [foe(w, p, 3), foe(w, p, -3)];
    cast(w, p, 'frost_nova', l[0]!, 1);
    expect(p.shield).toBeCloseTo(p.stats.maxHp * 0.12);
    run(w, 1);
    expect(p.shield).toBeCloseTo(p.stats.maxHp * 0.12);
    const b = buddy(w);
    w.status(foe(w, p, 5), 'freeze', 2, { src: b });
    run(w, 0.1);
    expect(p.shield).toBeCloseTo(p.stats.maxHp * 0.12);
  });
  it('Splitterregen verstärkt Zerschmettern und Dampfstoß um 40 %', () => {
    const go = (id: 'shatter' | 'steam_burst', fx: EffectRef[]) => {
      const { w, p } = lab('fire', fx),
        e = foe(w, p, 3),
        o = foe(w, p, 3, 1.8);
      w.status(e, 'freeze', 5, { src: p });
      w.damage(p, e, { amount: 1, element: id === 'shatter' ? 'arcane' : 'fire', heavy: id === 'shatter' });
      expect(syns(w.drain(), id)).toBe(1);
      return dealt(o);
    };
    for (const id of ['shatter', 'steam_burst'] as const) near(go(id, talent('a_frost_syn')) / go(id, []), 1.4, 0.02);
  });
  it('Endloser Winter: Zerschmettern und Tod Gefrorener vereisen Nachbarn im Umkreis von 4 m', () => {
    const go = (fx: EffectRef[], hp: number, heavy: boolean, frozen = true) => {
      const { w, p } = lab('arcane', fx),
        e = foe(w, p, 3, 0, hp),
        o = foe(w, p, 6.5),
        far = foe(w, p, 9.5);
      if (frozen) w.status(e, 'freeze', 5, { src: p });
      w.damage(p, e, { amount: 1, element: 'arcane', heavy });
      expect(has(far, 'freeze')).toBe(false);
      expect(has(e, 'freeze') && heavy).toBe(false);
      return o.statuses.find((s) => s.id === 'freeze')?.dur ?? 0;
    };
    const key = talent('a_frost_key');
    expect(go(key, 1e5, true)).toBeCloseTo(1.5);
    expect(go(key, 5, false)).toBeCloseTo(1.5);
    expect(go(key, 5, true)).toBeCloseTo(1.5);
    expect(go(key, 5, false, false)).toBe(0);
    expect(go(key, 1e5, false)).toBe(0);
    expect(go([], 1e5, true)).toBe(0);
  });
});

describe('Arkanist: Leere', () => {
  it('Komet der Leere: ein schwerer Treffer mit 380 % für jeden in der Bahn', () => {
    const { w, p } = lab('arcane', talent('a_leere_lance')),
      l = [foe(w, p, 3), foe(w, p, 5), foe(w, p, 7)],
      ev = cast(w, p, 'arcane_missiles', l[0]!, 1.5);
    for (const e of l) {
      const h = hits(ev, e);
      expect(h.length).toBe(1);
      expect(h[0]!.heavy).toBe(true);
      near(h[0]!.amount / p.stats.power, 3.8);
    }
    expect(w.state.projectiles.length).toBe(0);
  });
  it('Verästelung: zwei Ziele mehr für Kettenblitz und Blitzketten', () => {
    const go = (fx: EffectRef[]) => {
      const { w, p } = lab('lightning', fx),
        l = Array.from({ length: 9 }, (_, i) => foe(w, p, 2 + (i % 5) * 1.4, i < 5 ? -1 : 1.2));
      cast(w, p, 'chain_lightning', l[0]!, 0.3);
      const a = l.filter((e) => dealt(e) > 0).length;
      for (const e of l) {
        e.hp = e.stats.maxHp;
        e.statuses = [];
      }
      w.status(l[0]!, 'shock', 5, { src: p });
      w.damage(p, l[0]!, { amount: 1, element: 'lightning' });
      return [a, l.filter((e) => dealt(e) > 0).length];
    };
    expect(go([])).toEqual([5, 2]);
    expect(go(talent('a_leere_jumps'))).toEqual([7, 4]);
  });
  it('Klaffender Riss ist 24 % weiter und stärker, Hungrige Leere wächst mit den Gegnern darin', () => {
    const { w, p } = lab('shadow', talent('a_leere_rift')),
      e = foe(w, p, 4),
      ev = cast(w, p, 'void_rift', e, 0.3);
    near(sum(p, ev, e), 0.35 * 1.24, 0.1);
    const s = w.state.zones[0]!.shape;
    expect(s.k === 'circle' && s.r).toBeCloseTo(4.5 * 1.24);
    const end = (n: number) => {
      const x = lab('shadow', talent('a_leere_hungry')),
        l = Array.from({ length: n }, (_, i) => foe(x.w, x.p, 4, i * 0.9 - 2)),
        h = hits(cast(x.w, x.p, 'void_rift', { x: x.p.x + 4, z: x.p.z }, 3.2), l[0]);
      return h[h.length - 1]!.amount / x.p.stats.power;
    };
    near(end(1), 1.4 * 1.3);
    near(end(3), 1.4 * 1.9);
    near(end(8), 1.4 * 2.8);
  });
  it('Spannungsbogen gilt nur gegen Elektrisierte', () => {
    const go = (shock: boolean) => {
      const { w, p } = lab('arcane', talent('a_leere_static')),
        e = foe(w, p, 3);
      if (shock) w.status(e, 'shock', 60);
      for (let i = 0; i < 200; i++) w.damage(p, e, { amount: 1, element: 'arcane' });
      return dealt(e) / 200 / p.stats.power;
    };
    near(go(true), 1.15, 0.02);
    near(go(false), 1, 0.02);
  });
  it('Zweiter Schritt: zwei Ladungen, die nacheinander zurückkehren', () => {
    const { w, p } = lab('arcane', talent('a_leere_step')),
      home = { x: p.x, z: p.z },
      cd = 9 * (1 - p.stats.cdr),
      go = () => {
        p.x = home.x;
        p.z = home.z;
        p.action = null;
        p.energy = 100;
        const ok = tryCast(w, p, 'phase_step', p.x + 5, p.z, 0);
        run(w, 0.4);
        return ok;
      };
    const e = foe(w, p, 1.5);
    w.drain();
    expect(tryCast(w, p, 'phase_step', p.x + 5, p.z, 0)).toBe(true);
    near(sum(p, run(w, 0.4), e), 1.8 * 1.2);
    e.dead = true;
    expect(go()).toBe(true);
    expect(go()).toBe(false);
    run(w, cd - 1.6);
    expect(go()).toBe(false);
    run(w, 0.2);
    expect(go()).toBe(true);
    expect(go()).toBe(false);
    run(w, cd - 0.9);
    expect(go()).toBe(true);
    expect(go()).toBe(false);
    run(w, 2 * cd);
    expect(go()).toBe(true);
    expect(go()).toBe(true);
    expect(go()).toBe(false);
  });
  it('ohne Zweiten Schritt gibt es nur eine Ladung', () => {
    const { w, p } = lab('arcane');
    expect(tryCast(w, p, 'phase_step', p.x + 5, p.z, 0)).toBe(true);
    run(w, 0.5);
    expect(tryCast(w, p, 'phase_step', p.x + 5, p.z, 0)).toBe(false);
  });
  it('Kettenreaktion verstärkt Kollaps, Überladung und Gewitterregen um 40 %', () => {
    const go = (id: string, fx: EffectRef[]) => {
      const { w, p } = lab('arcane', fx),
        b = buddy(w, 'soulcaller'),
        e = foe(w, p, 3),
        o = foe(w, p, 3, 1.8);
      p.mem.lastElement = undefined;
      if (id === 'collapse') {
        field(w, b, { look: 't', element: 'shadow', x: e.x, z: e.z, r: 1, life: 5, tags: ['pull'] });
        w.step();
      } else w.status(e, id === 'overload' ? 'shock' : 'wet', 5, { src: b });
      w.damage(p, e, { amount: 1, element: id === 'thunderstorm' ? 'lightning' : 'arcane', tags: ['aoe'] });
      const ev = w.drain();
      expect(syns(ev, id)).toBe(1);
      return hits(ev, o)[0]!.amount;
    };
    for (const id of ['collapse', 'overload', 'thunderstorm']) near(go(id, talent('a_leere_syn')) / go(id, []), 1.4, 0.03);
  });
  it('Vierte Wahrheit: jede vierte Fähigkeit ist frei, geht auch ohne Energie und trifft 75 % härter', () => {
    const { w, p } = lab('ice', talent('a_leere_key')),
      e = foe(w, p, 3);
    p.stats.energyRegen = 0;
    const cdOff = () => {
      p.action = null;
      delete p.cooldowns.frost_nova;
    };
    const go = () => {
      cdOff();
      const h = dealt(e),
        en = p.energy;
      if (!tryCast(w, p, 'frost_nova', e.x, e.z, 0)) return null;
      run(w, 0.3);
      return { d: (dealt(e) - h) / p.stats.power, cost: en - p.energy };
    };
    p.energy = 95;
    for (let i = 0; i < 3; i++) {
      const r = go()!;
      near(r.d, 2.4);
      expect(r.cost).toBeCloseTo(i < 2 ? 30 : 30 - (p.mem.a_lent ?? 0));
    }
    expect(p.energy - p.mem.a_lent).toBeCloseTo(5);
    const r = go()!;
    near(r.d, 2.4 * 1.75);
    expect(p.energy).toBeCloseTo(5);
    expect(p.mem.a_lent).toBe(0);
    expect(go()).toBeNull();
    // Der nächste Zyklus beginnt von vorn, Ultimates zählen nicht.
    p.energy = 130;
    near(go()!.d, 2.4);
    cast(w, p, 'absolute_zero', e, 0.1);
    expect(p.mem.a_casts).toBe(1);
  });
  it('Vierte Wahrheit: Ein Abbruch im Ausholen zählt nicht und verbraucht die freie Fähigkeit nicht', () => {
    const { w, p } = lab('ice', talent('a_leere_key')),
      e = foe(w, p, 3);
    p.stats.energyRegen = 0;
    const abort = () => {
      p.action = null;
      delete p.cooldowns.frost_nova;
      expect(tryCast(w, p, 'frost_nova', e.x, e.z, 0)).toBe(true);
      w.status(p, 'stun', 0.1);
      run(w, 0.3);
      w.clearStatus(p, 'stun');
      p.mem.cc = undefined;
    };
    abort();
    expect(p.mem.a_casts ?? 0).toBe(0);
    expect(p.energy).toBe(p.stats.maxEnergy);
    p.mem.a_casts = 3;
    p.energy = 5;
    run(w, 0.05);
    abort();
    expect(dealt(e)).toBe(0);
    expect(p.mem.a_casts).toBe(3);
    expect(p.energy - p.mem.a_lent).toBeCloseTo(5);
    near(sum(p, cast(w, p, 'frost_nova', e, 0.3), e), 2.4 * 1.75);
    expect(p.mem.a_casts).toBe(0);
  });
  it('Vierte Wahrheit verstärkt auch lang wirkende Zonen und nur diese eine Fähigkeit', () => {
    const { w, p } = lab('fire', talent('a_leere_key')),
      e = foe(w, p, 4);
    p.mem.a_casts = 3;
    const ev = cast(w, p, 'flame_circle', e, 0.4);
    near(sum(p, ev, e), 0.25 * 1.75, 0.1);
    near(sum(p, run(w, 4), e), 0.25 * 1.75 * 8, 0.08);
    run(w, 2);
    e.statuses = [];
    const ev2 = cast(w, p, 'flame_circle', e, 0.3);
    near(sum(p, ev2, e), 0.25, 0.1);
  });
});

describe('Arkanist: Zusammenspiel', () => {
  it('Frostnova und schwerer Angriff zerschmettern, Feuer auf Frost dampft', () => {
    const { w, p } = lab('ice'),
      e = foe(w, p, 3);
    cast(w, p, 'frost_nova', e, 0.4);
    expect(syns(cast(w, p, 'staff_h', e, 0.7), 'shatter')).toBe(1);
    const s = lab('ice'),
      f = foe(s.w, s.p, 3);
    cast(s.w, s.p, 'frost_nova', f, 0.4);
    expect(syns(cast(s.w, s.p, 'flame_circle', f, 0.4), 'steam_burst')).toBe(1);
  });
  it('ohne Ziel laufen alle Fähigkeiten fehlerfrei und hinterlassen nichts', () => {
    const c = Classes.get('arcanist'),
      all = Talents.all()
        .filter((t) => t.classId === 'arcanist')
        .flatMap((t) => t.effects(t.maxRank));
    for (const fx of [[], all]) {
      const { w, p } = arena('arcanist', { effects: fx }),
        home = { x: p.x, z: p.z };
      for (const { id } of [...c.abilities, ...c.ultimates]) {
        Object.assign(p, home);
        cast(w, p, id, { x: p.x + 4, z: p.z + 1 }, 7);
      }
      expect(w.state.zones.length).toBe(0);
      expect(w.state.projectiles.length).toBe(0);
      expect(Number.isFinite(p.energy)).toBe(true);
    }
  });
  it('zwei Arkanisten im Duo kommen sich nicht in die Quere', () => {
    const skin = talent('a_frost_skin'),
      { w, p } = lab('ice', [...skin, ...talent('a_leere_key')]),
      b = buddy(w, 'arcanist'),
      e = foe(w, p, 3);
    b.setup!.effects = [...skin, ...talent('a_leere_key')];
    b.mem.fx = undefined;
    run(w, 0.05);
    cast(w, p, 'frost_nova', e, 0.4);
    expect(p.shield).toBeCloseTo(p.stats.maxHp * 0.06);
    expect(b.shield).toBe(0);
    expect(p.mem.a_casts).toBe(1);
    expect(b.mem.a_casts ?? 0).toBe(0);
    run(w, 9);
    cast(w, b, 'frost_nova', e, 0.4);
    expect(b.shield).toBeCloseTo(b.stats.maxHp * 0.06);
    expect(p.shield).toBe(0);
    expect(b.mem.a_casts).toBe(1);
  });
  it('bleibt deterministisch', () => {
    const fx = talent('a_leere_key');
    expect(script('arcanist', fx, { weapon: 'crystal', seed: 3 })).toBe(script('arcanist', fx, { weapon: 'crystal', seed: 3 }));
  });
});
