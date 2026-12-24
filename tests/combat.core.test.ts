import { describe, expect, it } from 'vitest';
import { BTN } from '../src/contracts/sim';
import { CLASS_IDS } from '../src/contracts/ids';
import { armorFactor } from '../src/sim/combat/damage';
import { bolt, burst, callSpirit, field, grantShield, partnerOf } from '../src/sim/combat/kit';
import { grantBoon } from '../src/sim/combat/boons';
import { World } from '../src/sim/World';
import { resolveCircle, solidAt } from '../src/sim/movement';
import { shapeHits, wallBetween } from '../src/sim/combat/shapes';
import { tryCast } from '../src/sim/combat/actions';
import { chargesOf } from '../src/sim/combat/charges';
import { Abilities, Classes, Statuses, Synergies } from '../src/sim/registry';
import { arena, buddy, cast, dealt, foe, has, input, run } from './combat.kit';
import { budget, cpuMs } from './helpers';
import { usePace } from '../src/data/pace';
usePace(false); // prüft die bisherige Stellung, auch wenn CHAPTERS_LIVE an ist

describe('Schadensformel', () => {
  it('rechnet Kraft, Rüstung, Elementbonus und Widerstand ein', () => {
    const { w, p } = arena('guardian'),
      e = foe(w, p);
    p.stats.critChance = 0;
    const avg = (el: 'physical' | 'fire') => {
      let s = 0;
      for (let i = 0; i < 200; i++) s += w.damage(p, e, { amount: 1, element: el, secondary: true });
      return s / 200;
    };
    expect(avg('physical')).toBeCloseTo(p.stats.power, -0.5);
    e.stats.armor = 72;
    expect(avg('physical') / p.stats.power).toBeCloseTo(armorFactor(72, 1), 1);
    p.stats.elem.fire = 0.5;
    expect(avg('fire') / p.stats.power).toBeCloseTo(1.5, 1);
    e.stats.resist = 0.5;
    expect(avg('fire') / p.stats.power).toBeCloseTo(0.75, 1);
  });
  it('verstärkt und schwächt durch Status', () => {
    const { w, p } = arena('guardian'),
      e = foe(w, p);
    p.stats.critChance = 0;
    const one = () => w.damage(p, e, { amount: 100, flat: true, element: 'arcane', secondary: true });
    const near = (v: number) => {
      const d = one();
      expect(d).toBeGreaterThan(v * 0.93);
      expect(d).toBeLessThan(v * 1.07);
    };
    near(100);
    w.status(e, 'mark', 1);
    near(120);
    w.clearStatus(e, 'mark');
    w.status(e, 'vulnerable', 1);
    near(125);
    w.clearStatus(e, 'vulnerable');
    w.status(p, 'weaken', 1);
    near(75);
    w.clearStatus(p, 'weaken');
    w.status(e, 'fortify', 1);
    near(50);
  });
  it('Schild fängt Schaden ab und zerfällt nach seiner Dauer', () => {
    const { w, p } = arena('guardian'),
      e = foe(w, p, 8);
    grantShield(w, p, p, 50, 1);
    w.damage(e, p, { amount: 30, flat: true, element: 'fire' });
    expect(p.hp).toBeCloseTo(p.stats.maxHp, 0);
    expect(p.shield).toBeGreaterThan(10);
    run(w, 3);
    expect(p.shield).toBe(0);
  });
  it('Treffer melden einen Trefferstopp, schwere mehr als leichte', () => {
    const { w, p } = arena('guardian'),
      e = foe(w, p);
    p.stats.critChance = 0;
    w.drain();
    w.damage(p, e, { amount: 1, element: 'physical' });
    w.damage(p, e, { amount: 1, element: 'physical', heavy: true });
    const s = w.drain().flatMap((x) => (x.type === 'hit' ? [x.stop ?? 0] : []));
    expect(s[1]!).toBeGreaterThan(s[0]!);
    expect(s[0]!).toBeGreaterThan(0);
  });
  it('Formen treffen, was sie sollen', () => {
    expect(shapeHits({ k: 'cone', r: 3, arc: 1 }, 0, 0, 0, 0, 2.5, 0.3)).toBe(true);
    expect(shapeHits({ k: 'cone', r: 3, arc: 1 }, 0, 0, 0, 2.5, 0, 0.3)).toBe(false);
    expect(shapeHits({ k: 'rect', l: 5, w: 1 }, 0, 0, 0, 0, 5.2, 0.3)).toBe(true);
    expect(shapeHits({ k: 'rect', l: 5, w: 1 }, 0, 0, 0, 1, 3, 0.3)).toBe(false);
    expect(shapeHits({ k: 'ring', r: 5, inner: 3 }, 0, 0, 0, 0, 1, 0.3)).toBe(false);
  });
});

describe('Verteidigung', () => {
  const guard = (w: any, p: any, e: any, sec: number) => {
    input(w, p.id, { aimX: e.x, aimZ: e.z, buttons: BTN.guard });
    run(w, sec);
  };
  it('Parieren im Zeitfenster verhindert allen Schaden und erschüttert den Angreifer', () => {
    const { w, p } = arena('guardian'),
      e = foe(w, p);
    e.maxPoise = e.poise = 50;
    run(w, 0.5);
    guard(w, p, e, 0.05);
    w.damage(e, p, { amount: 50, flat: true, element: 'physical' });
    expect(p.hp).toBe(p.stats.maxHp);
    expect(w.drain().some((x) => x.type === 'parry')).toBe(true);
    expect(e.action?.id).toBe('stagger');
  });
  it('Blocken senkt Schaden, der Schild am stärksten, und nur von vorn', () => {
    const loss = (cls: 'guardian' | 'shade', weapon: any, side = 1) => {
      const { w, p } = arena(cls, { weapon }),
        e = foe(w, p);
      guard(w, p, e, 0.6);
      const h = p.hp;
      w.damage(e, p, { amount: 40, flat: true, element: 'fire', x: p.x + side * 2, z: p.z });
      return h - p.hp;
    };
    expect(loss('guardian', 'sword_shield')).toBeLessThan(loss('guardian', 'hammer'));
    expect(loss('guardian', 'hammer')).toBeLessThan(loss('shade', 'daggers'));
    expect(loss('guardian', 'sword_shield', -1)).toBeGreaterThan(30);
  });
  it('Dauertippen pariert nicht', () => {
    const { w, p } = arena('guardian'),
      e = foe(w, p);
    run(w, 0.5);
    guard(w, p, e, 0.3);
    input(w, p.id, {});
    run(w, 0.05);
    guard(w, p, e, 0.05);
    w.drain();
    w.damage(e, p, { amount: 20, flat: true, element: 'physical' });
    expect(w.drain().some((x) => x.type === 'parry')).toBe(false);
  });
  it('Leere Ausdauer zerbricht die Deckung', () => {
    const { w, p } = arena('shade'),
      e = foe(w, p);
    guard(w, p, e, 0.6);
    p.stamina = 3;
    w.damage(e, p, { amount: 60, flat: true, element: 'physical', heavy: true });
    expect(p.action?.id).toBe('stagger');
    expect(p.guarding).toBe(false);
  });
  it('Unblockbares durchschlägt die Deckung', () => {
    const { w, p } = arena('guardian'),
      e = foe(w, p);
    guard(w, p, e, 0.05);
    w.damage(e, p, { amount: 40, flat: true, element: 'fire', unblockable: true });
    expect(p.hp).toBeLessThan(p.stats.maxHp - 30);
  });
  it('Schildparade wirft Geschosse zurück', () => {
    const { w, p } = arena('guardian'),
      e = foe(w, p, 5);
    run(w, 0.5);
    bolt(w, e, { look: 'x', element: 'shadow', amount: 1, dir: -Math.PI / 2, speed: 12, x: p.x + 1.2, z: p.z });
    guard(w, p, e, 1);
    expect(p.hp).toBe(p.stats.maxHp);
    expect(dealt(e)).toBeGreaterThan(0);
  });
  it('Perfektes Ausweichen gibt Energie, spätes nicht; Kettenrollen schützen kürzer', () => {
    const go = (wait: number) => {
      const { w, p } = arena('shade'),
        e = foe(w, p);
      p.energy = 0;
      p.stats.energyRegen = 0;
      input(w, p.id, { mx: -1, buttons: BTN.dodge });
      run(w, wait);
      w.damage(e, p, { amount: 20, flat: true, element: 'physical' });
      expect(p.hp).toBe(p.stats.maxHp);
      return p.energy;
    };
    expect(go(0.05)).toBe(10);
    expect(go(0.25)).toBe(0);
    const { w, p } = arena('shade');
    input(w, p.id, { mx: -1, buttons: BTN.dodge });
    run(w, 0.02);
    const first = p.action!.active;
    input(w, p.id, { mx: -1 });
    run(w, 0.42);
    input(w, p.id, { mx: -1, buttons: BTN.dodge });
    run(w, 0.05);
    expect(p.action!.id).toBe('dodge');
    expect(p.action!.active).toBeLessThan(first);
  });
  it('Abbruch im Ausholen erstattet Energie und kürzt die Abklingzeit', () => {
    const { w, p } = arena('guardian');
    Abilities.find('zz_probe') ??
      Abilities.add('zz_probe', { ...Abilities.get('basic_heavy'), id: 'zz_probe', slot: 'active', energy: 30, stamina: 0, cooldown: 10 });
    p.energy = 50;
    p.stats.energyRegen = 0;
    tryCast(w, p, 'zz_probe', p.x + 1, p.z, 0);
    expect(p.energy).toBe(20);
    input(w, p.id, { mx: -1, buttons: BTN.dodge });
    run(w, 0.05);
    expect(p.action?.id).toBe('dodge');
    expect(p.energy).toBe(50);
    expect(p.cooldowns.zz_probe!).toBeLessThanOrEqual(1);
  });
});

describe('Status und Elemente', () => {
  it('jeder Status existiert und läuft ab', () => {
    const { w, p } = arena('guardian');
    for (const s of Statuses.all()) {
      const e = foe(w, p, 6);
      w.status(e, s.id, 0.3, { src: p });
      expect(has(e, s.id)).toBe(true);
      run(w, 0.4);
      expect(has(e, s.id)).toBe(false);
      e.dead = true;
    }
  });
  it('Unterkühlung friert bei vier Stapeln ein, Nässe beschleunigt', () => {
    const { w, p } = arena('arcanist'),
      e = foe(w, p);
    for (let i = 0; i < 3; i++) w.status(e, 'chill', 3, { src: p });
    expect(has(e, 'freeze')).toBe(false);
    w.status(e, 'chill', 3, { src: p });
    expect(has(e, 'freeze')).toBe(true);
    const f = foe(w, p, 4);
    w.status(f, 'wet', 5);
    w.status(f, 'chill', 3);
    w.status(f, 'chill', 3);
    expect(has(f, 'freeze')).toBe(true);
  });
  it('Verbrennung, Gift und Blutung ticken, Stapel zählen', () => {
    const { w, p } = arena('arcanist');
    const total = (id: 'burn' | 'poison' | 'bleed', n: number) => {
      const e = foe(w, p, 6);
      w.status(e, id, 3, { src: p, stacks: n });
      run(w, 3.1);
      return dealt(e);
    };
    for (const id of ['burn', 'poison', 'bleed'] as const) {
      const a = total(id, 1),
        b = total(id, 3);
      expect(a).toBeGreaterThan(0);
      expect(b).toBeGreaterThan(a * 2);
    }
  });
  it('Blitz springt nur bei Schock oder Nässe über', () => {
    const { w, p } = arena('arcanist'),
      a = foe(w, p, 3),
      b = foe(w, p, 5);
    w.damage(p, a, { amount: 1, element: 'lightning' });
    expect(dealt(b)).toBe(0);
    w.status(a, 'shock', 5, { src: p });
    w.damage(p, a, { amount: 1, element: 'lightning' });
    expect(dealt(b)).toBeGreaterThan(0);
  });
  it('Seelenbindung teilt Schaden ohne Endlosschleife', () => {
    const { w, p } = arena('soulcaller'),
      a = foe(w, p, 3),
      b = foe(w, p, 6);
    w.status(a, 'soulbind', 5, { src: p, value: 0.4, linkId: b.id });
    w.status(b, 'soulbind', 5, { src: p, value: 0.4, linkId: a.id });
    w.damage(p, a, { amount: 100, flat: true, element: 'physical', secondary: true, canCrit: false });
    expect(dealt(b) / dealt(a)).toBeCloseTo(0.4, 1);
  });
  it('Angriff aus der Unsichtbarkeit ist kritisch und enttarnt', () => {
    const { w, p } = arena('shade'),
      e = foe(w, p);
    p.stats.critChance = 0;
    w.status(p, 'invisible', 5);
    w.drain();
    w.damage(p, e, { amount: 1, element: 'physical' });
    w.damage(p, e, { amount: 1, element: 'physical' });
    w.step();
    w.damage(p, e, { amount: 1, element: 'physical' });
    const c = w.drain().flatMap((x) => (x.type === 'hit' ? [x.crit] : []));
    expect(c).toEqual([true, true, false]);
    expect(has(p, 'invisible')).toBe(false);
  });
  it('wiederholte Betäubung wirkt kürzer und endet in Immunität', () => {
    const { w, p } = arena('guardian'),
      e = foe(w, p),
      d: number[] = [];
    for (let i = 0; i < 4; i++) {
      w.status(e, 'stun', 1);
      d.push(e.statuses.find((s) => s.id === 'stun')?.dur ?? 0);
      w.clearStatus(e, 'stun');
    }
    expect(d[1]!).toBeLessThan(d[0]!);
    expect(d[2]!).toBeLessThan(d[1]!);
    expect(d[3]).toBe(0);
  });
  it('Bosse widerstehen Kontrolle, verlieren aber Haltung', () => {
    const { w, p } = arena('guardian');
    const b = w.spawnEnemy('hollow_stag', p.x + 4, p.z),
      po = b.poise;
    w.status(b, 'stun', 2);
    expect(has(b, 'stun')).toBe(false);
    expect(b.poise).toBeLessThan(po);
  });
  it('Festgesetzte können nicht rollen, Verstummte keine Fähigkeit wirken', () => {
    const { w, p } = arena('shade');
    w.status(p, 'root', 2);
    input(w, p.id, { mx: 1, buttons: BTN.dodge });
    run(w, 0.1);
    expect(p.action).toBeNull();
    w.status(p, 'silence', 2);
    input(w, p.id, { buttons: BTN.a1 });
    expect(run(w, 0.1).some((x) => x.type === 'denied')).toBe(true);
  });
});

describe('Steuerung', () => {
  it('gehaltener Angriff läuft durch die ganze Kette jeder Waffe', () => {
    for (const c of CLASS_IDS)
      for (const wp of Classes.get(c).weapons) {
        const { w, p } = arena(c, { weapon: wp.type }),
          e = foe(w, p, 2);
        input(w, p.id, { aimX: e.x, aimZ: e.z, buttons: BTN.attack });
        const seen = new Set(run(w, 4).flatMap((x) => (x.type === 'cast' && x.actorId === p.id ? [x.ability] : [])));
        let n = 0;
        for (let id: string | undefined = wp.light; id && n < 5; id = Abilities.get(id).next) {
          if (n && id === wp.light) break;
          expect(seen.has(id), `${wp.type}: ${id}`).toBe(true);
          n++;
        }
        expect(n).toBeGreaterThanOrEqual(3);
        expect(dealt(e), wp.type).toBeGreaterThan(0);
      }
  });
  it('schwere Angriffe aller Waffen treffen stärker als ein leichter und erschüttern', () => {
    for (const c of CLASS_IDS)
      for (const wp of Classes.get(c).weapons) {
        const { w, p } = arena(c, { weapon: wp.type }),
          e = foe(w, p, 2);
        p.stats.critChance = 0;
        const po = e.poise;
        cast(w, p, wp.light, e, 0.6);
        const l = dealt(e);
        cast(w, p, wp.heavy, e, 1.2);
        expect(dealt(e) - l, wp.type).toBeGreaterThan(l * 1.3);
        expect(e.poise).toBeLessThan(po);
      }
  });
  it('puffert zu frühe Eingaben und meldet abgelehnte', () => {
    const { w, p } = arena('guardian'),
      e = foe(w, p);
    input(w, p.id, { aimX: e.x, aimZ: e.z, buttons: BTN.heavy });
    run(w, 0.3);
    input(w, p.id, { aimX: e.x, aimZ: e.z, buttons: BTN.attack });
    run(w, 0.05);
    input(w, p.id, { aimX: e.x, aimZ: e.z });
    const ev = run(w, 0.4);
    expect(ev.some((x) => x.type === 'cast' && x.ability === 'sword_shield_l1')).toBe(true);
    input(w, p.id, { buttons: BTN.ult });
    p.ult = 0;
    expect(run(w, 0.1).some((x) => x.type === 'denied')).toBe(true);
  });
  it('jede Fähigkeit kommt an, egal wann sie während der gehaltenen Kette gedrückt wird', () => {
    for (const c of CLASS_IDS)
      for (const wp of Classes.get(c).weapons)
        for (let delay = 0; delay < 1.6; delay += 0.1) {
          const { w, p } = arena(c, { weapon: wp.type });
          const e = foe(w, p, 2);
          const aim = { aimX: e.x, aimZ: e.z, targetId: e.id };
          input(w, p.id, { ...aim, buttons: BTN.attack });
          run(w, delay);
          input(w, p.id, { ...aim, buttons: BTN.attack | BTN.a1 });
          run(w, 0.05);
          input(w, p.id, { ...aim, buttons: BTN.attack });
          const seen = run(w, 0.8).some((x) => x.type === 'cast' && x.ability === p.setup!.abilities[0]);
          expect(seen || !!p.cooldowns[p.setup!.abilities[0]], `${wp.type} nach ${delay.toFixed(1)} s`).toBe(true);
        }
  });
  it('hektisches Klicken verschluckt keine Fähigkeit', () => {
    const { w, p } = arena('guardian'),
      e = foe(w, p),
      aim = { aimX: e.x, aimZ: e.z };
    input(w, p.id, { ...aim, buttons: BTN.attack });
    run(w, 0.05);
    input(w, p.id, { ...aim, buttons: BTN.a1 });
    run(w, 0.02);
    const ev = [];
    for (let i = 0; i < 6; i++) {
      input(w, p.id, { ...aim, buttons: i % 2 ? 0 : BTN.attack });
      ev.push(...run(w, 0.05));
    }
    expect(ev.some((x) => x.type === 'cast' && x.ability === 'shield_bash')).toBe(true);
  });
  it('Spezialgegenstände wirken und haben eine Abklingzeit', () => {
    for (const id of ['sp_firebomb', 'sp_smoke', 'sp_ward', 'sp_frostflask', 'sp_soulbell']) {
      const { w, p } = arena('guardian'),
        e = foe(w, p, 3);
      p.setup!.special = id;
      p.hp = p.stats.maxHp / 2;
      const h = p.hp;
      input(w, p.id, { aimX: p.x + 1, aimZ: p.z, buttons: BTN.special });
      run(w, 0.9);
      expect(p.cooldowns[id], id).toBeGreaterThan(5);
      expect(dealt(e) > 0 || p.shield > 0 || has(p, 'invisible') || p.hp > h + 5, id).toBe(true);
    }
  });
  it('Tränke heilen und sind begrenzt', () => {
    const { w, p } = arena('guardian');
    p.hp = 50;
    const n = p.potions;
    input(w, p.id, { buttons: BTN.potion });
    run(w, 0.05);
    expect(p.hp).toBeGreaterThan(130);
    expect(p.potions).toBe(n - 1);
  });
});

describe('Ladungen', () => {
  for (const [cls, flag, id] of [['shade', 's_charges', 'shadowstrike'], ['arcanist', 'a_twin_step', 'phase_step']] as const)
    it(`${id}: zwei Ladungen, nacheinander, für die Anzeige lesbar`, () => {
      const { w, p } = arena(cls, { effects: [{ id: flag, value: 1 }] });
      const e = foe(w, p, 3);
      const cd = Abilities.get(id).cooldown;
      const use = () => {
        p.action = null;
        p.energy = 100;
        const ok = tryCast(w, p, id, e.x, e.z, e.id);
        run(w, 0.5);
        return ok;
      };
      expect(chargesOf(p, id)).toEqual({ left: 2, max: 2, next: 0 });
      expect(use()).toBe(true);
      expect(chargesOf(p, id)!.left).toBe(1);
      expect(use()).toBe(true);
      const c = chargesOf(p, id)!;
      expect(c.left).toBe(0);
      expect(c.next).toBeLessThan(cd);
      expect(use()).toBe(false);
      run(w, c.next);
      expect(chargesOf(p, id)!.left).toBe(1);
      run(w, cd + 0.1);
      expect(chargesOf(p, id)).toEqual({ left: 2, max: 2, next: 0 });
      expect(JSON.parse(JSON.stringify(p.charges))).toEqual({ [id]: { max: 2, spare: `${id}_spare` } });
      expect(chargesOf(arena(cls).p, id)).toBeNull();
    });
});

describe('Schatten, Regeneration, Kollaps', () => {
  it('jeder vierte Schattentreffer schwächt', () => {
    const { w, p } = arena('shade'),
      e = foe(w, p);
    for (let i = 1; i <= 4; i++) {
      w.damage(p, e, { amount: 0.1, element: 'shadow' });
      expect(has(e, 'weaken')).toBe(i === 4);
    }
  });
  it('Regeneration aus zwei Quellen: nur die stärkere wirkt', () => {
    const total = (values: number[]) => {
      const { w, p } = arena('guardian');
      p.stats.hpRegen = 0;
      p.hp = 50;
      for (const value of values) w.status(p, 'regen', 4, { value });
      run(w, 4.1);
      return p.hp - 50;
    };
    expect(total([3, 2])).toBeCloseTo(total([3]), 5);
  });
  it('schwere Treffer lösen Kollaps auch ohne Schlagwort aus', () => {
    const { w, p } = arena('arcanist'),
      e = foe(w, p, 3);
    field(w, p, { look: 't', element: 'shadow', x: e.x, z: e.z, r: 4, life: 5, tags: ['pull'] });
    w.step();
    w.drain();
    w.damage(p, e, { amount: 1, element: 'arcane' });
    expect(w.drain().some((x) => x.type === 'synergy')).toBe(false);
    w.damage(p, e, { amount: 1, element: 'arcane', heavy: true });
    expect(w.drain().some((x) => x.type === 'synergy' && x.id === 'collapse')).toBe(true);
  });
});

describe('Wände und Ultimate-Ladung', () => {
  it('Schläge, Explosionen und Zielsuche enden an Wand und geschlossenem Tor', () => {
    const { w, p } = arena('guardian'),
      e = foe(w, p, 2),
      near = () => {
        const h = dealt(e);
        burst(w, p, p.x, p.z, 4, { amount: 1, element: 'fire' });
        cast(w, p, 'sword_shield_l1', e, 0.5);
        return dealt(e) - h;
      };
    e.maxPoise = e.poise = 400;
    expect(near()).toBeGreaterThan(0);
    w.state.gates = [{ id: 1, x: p.x + 1.2, z: p.z, rot: Math.PI / 2, len: 6, closed: true, look: 'thorns' }];
    expect(wallBetween(w, p.x, p.z, e.x, e.z)).toBe(true);
    expect(near()).toBe(0);
    w.state.gates[0]!.closed = false;
    expect(near()).toBeGreaterThan(0);
    w.state.gates = [];
    const x = Math.floor(e.x) + 2,
      q = foe(w, p, 0);
    q.x = x + 1.7;
    q.z = p.z;
    for (let z = Math.floor(p.z) - 3; z < p.z + 3; z++) {
      w.map.solid[z * w.map.w + x] = 1;
      w.map.fill[z * w.map.w + x] = 3;
    }
    expect(wallBetween(w, p.x, p.z, q.x, q.z)).toBe(true);
    for (let z = Math.floor(p.z) - 3; z < p.z + 3; z++) w.map.fill[z * w.map.w + x] = 5;
    expect(wallBetween(w, p.x, p.z, q.x, q.z)).toBe(false);
  });
  it('in Innenecken gedrückte Akteure kommen frei', () => {
    const { w, p } = arena('guardian'),
      m = w.map,
      cx = Math.floor(p.x) + 6,
      cz = Math.floor(p.z);
    for (const [x, z] of [
      [0, 0],
      [1, 0],
      [0, 1],
    ] as const)
      m.solid[(cz + z) * m.w + cx + x] = 1;
    for (const [dx, dz] of [
      [0.9, 0.5],
      [0.5, 0.9],
      [0.95, 0.95],
    ] as const) {
      const r = resolveCircle(m, [], cx + dx, cz + dz, 0.35);
      expect(solidAt(m, r.x, r.z)).toBe(false);
    }
  });
  it('Ladung ist je Tick gedeckelt und Ultimates laden sich nicht selbst', () => {
    const { w, p } = arena('guardian'),
      es = [0, 1, 2, 3].map((i) => foe(w, p, 2, i - 1.5));
    p.ult = 0;
    for (const e of es) w.damage(p, e, { amount: 5, element: 'fire' });
    expect(p.ult).toBeCloseTo(1.8, 5);
    w.step();
    p.ult = 0;
    for (const e of es) w.damage(p, e, { amount: 5, element: 'fire', ability: 'bulwark' });
    expect(p.ult).toBe(0);
  });
});

describe('Synergien', () => {
  const setups: Record<string, (w: any, b: any, e: any, o: any) => void> = {
    soulstorm: (w, b, e, o) => {
      w.status(e, 'soulbind', 8, { src: b, linkId: o.id, value: 0.4 });
      w.status(o, 'soulbind', 8, { src: b, linkId: e.id, value: 0.4 });
    },
  };
  for (const id of [
    'shatter',
    'shadowburn',
    'charged_bulwark',
    'collapse',
    'soulstorm',
    'thunderstorm',
    'toxic_blast',
    'steam_burst',
    'overload',
    'blood_rite',
    'soul_harvest',
    'landslide',
    'pincer',
    'firestorm',
    'mist_reaping',
  ]) {
    it(`${id} löst aus, auch mit Begleiter als Vorbereiter, und hat eine Sperrzeit`, () => {
      const d = Synergies.get(id);
      const total = (prep: boolean) => {
        const { w, p } = arena('arcanist');
        p.stats.critChance = 0;
        const b = w.addCompanion(p.id, 'c_healer', 1),
          e = foe(w, p, 3),
          o = foe(w, p, 4.5, 1);
        if (prep) {
          if (setups[id]) setups[id]!(w, b, e, o);
          else if (d.setup.status) w.status(e, d.setup.status[0]!, 8, { src: b });
          else {
            field(w, b, { look: 't', element: 'arcane', x: e.x, z: e.z, r: 4, life: 5, tags: [d.setup.zoneTag!] });
            w.step();
          }
        }
        p.hp = b.hp = 50;
        w.drain();
        const spec = { amount: 1, element: d.trigger.element?.[0] ?? ('physical' as const), heavy: d.trigger.heavy, tags: d.trigger.tags };
        w.damage(p, e, spec);
        const n = w.drain().filter((x) => x.type === 'synergy' && x.id === id).length;
        w.damage(p, e, spec);
        expect(w.drain().filter((x) => x.type === 'synergy' && x.id === id).length).toBe(0);
        return { n, sum: dealt(e) + dealt(o) };
      };
      const a = total(true),
        z = total(false);
      expect(a.n).toBe(1);
      expect(z.n).toBe(0);
      expect(a.sum).toBeGreaterThan(z.sum * 1.1);
    });
  }
  it('coop-Synergien brauchen zwei Helden', () => {
    const { w, p } = arena('arcanist'),
      e = foe(w, p);
    w.status(e, 'mark', 5, { src: p });
    w.damage(p, e, { amount: 1, element: 'fire' });
    expect(w.drain().some((x) => x.type === 'synergy')).toBe(false);
  });
});

describe('Gefallen und Wiederbelebung', () => {
  it('Mitspieler belebt durch Halten der Interaktionstaste', () => {
    const { w, p } = arena('guardian'),
      b = buddy(w);
    w.damage(null, b, { amount: 1e6, flat: true, element: 'fire' });
    expect(b.downed).toBe(true);
    input(w, p.id, { buttons: BTN.interact });
    run(w, 2);
    expect(b.downed).toBe(true);
    expect(b.revive).toBeGreaterThan(0.5);
    run(w, 1.3);
    expect(b.downed).toBe(false);
    expect(has(b, 'invulnerable')).toBe(true);
    expect(w.state.run.phase).toBe('active');
  });
  it('ohne Hilfe verblutet ein Spieler, Begleiter raffen sich auf und helfen', () => {
    const alone = arena('guardian'),
      b = buddy(alone.w);
    alone.w.damage(null, b, { amount: 1e6, flat: true, element: 'fire' });
    run(alone.w, 44);
    expect(b.dead).toBe(false);
    run(alone.w, 2);
    expect(b.dead).toBe(true);
    const { w } = arena('guardian'),
      q = buddy(w),
      c = w.addCompanion(q.id, 'c_healer', 1);
    for (const x of [q, c]) w.damage(null, x, { amount: 1e6, flat: true, element: 'fire' });
    run(w, 19);
    expect(c.downed).toBe(true);
    run(w, 2);
    expect(c.downed).toBe(false);
    run(w, 15);
    expect(q.downed).toBe(false);
  });
});

describe('Leistung', () => {
  it('bleibt mit 40 Akteuren unter 3 ms je Tick', () => {
    const { w, p } = arena('arcanist');
    for (let i = 0; i < 39; i++) {
      const e = w.spawnEnemy('lost', p.x + (i % 7) - 3, p.z + Math.floor(i / 7) - 3);
      e.stats.maxHp = e.hp = 1e6;
      w.status(e, 'burn', 99, { src: p });
    }
    p.stats.maxHp = p.hp = 1e7;
    input(w, p.id, { aimX: p.x + 2, aimZ: p.z, buttons: BTN.attack });
    run(w, 1);
    expect(
      cpuMs(300, () => {
        burst(w, p, p.x, p.z, 2, { amount: 0.1, element: 'lightning' });
        w.step();
        w.drain();
      }),
    ).toBeLessThan(budget(3));
  });
});

// ---------------------------------------------------------------- Nachprüfung: Randfälle und Fairness
describe('Nahkampfhilfe', () => {
  const swing = (w: World, p: any, id: string, e: any, sec = 0.6) => cast(w, p, id, e, sec);
  it('Ein Hieb trifft jedes Ziel, zu dem die Hilfe den Vorstoß trägt, und schiebt nie darüber hinaus', () => {
    for (const c of CLASS_IDS)
      for (const wp of Classes.get(c).weapons) {
        const d = Abilities.get(wp.light);
        if (!d.lunge) continue;
        for (let x = 0.95; x < d.range + d.lunge + 1; x += 0.35) {
          const { w, p } = arena(c, { weapon: wp.type }),
            e = foe(w, p, x);
          swing(w, p, wp.light, e);
          expect(dealt(e), `${wp.light} aus ${x.toFixed(2)} m`).toBeGreaterThan(0);
          expect(p.x).toBeLessThan(e.x - 0.8);
        }
      }
  });
  it('hält den Vorstoß auch unterkühlt und in Eile vor dem Ziel an', () => {
    for (const st of ['chill', 'haste'] as const) {
      const { w, p } = arena('guardian'),
        e = foe(w, p, 2.4),
        at = e.x;
      w.status(p, st, 9);
      swing(w, p, 'sword_shield_l1', e);
      expect(at - p.x).toBeGreaterThan(1.2);
      expect(at - p.x).toBeLessThan(1.45);
      expect(dealt(e)).toBeGreaterThan(0);
    }
  });
  it('dreht und zieht nicht zu Zielen hinter Wänden, neben der Schlagrichtung oder zu Verbündeten', () => {
    const { w, p } = arena('guardian'),
      e = foe(w, p, 3, 0.9),
      wall = Math.floor(p.x + 1.6);
    for (let z = -4; z < 5; z++) w.map.solid[(Math.floor(p.z) + z) * w.map.w + wall] = 1;
    p.facing = Math.PI / 2;
    tryCast(w, p, 'sword_shield_l1', p.x + 4, p.z, e.id);
    expect(p.facing).toBeCloseTo(Math.PI / 2, 3);
    run(w, 0.5);
    expect(solidAt(w.map, p.x, p.z)).toBe(false);
    expect(p.x).toBeLessThan(wall);
    const gain = (behind: boolean) => {
      const o = arena('guardian'),
        x0 = o.p.x,
        b = behind ? foe(o.w, o.p, -1.2) : null;
      tryCast(o.w, o.p, 'sword_shield_l1', x0 + 4, o.p.z, b?.id ?? 0);
      run(o.w, 0.5);
      return o.p.x - x0;
    };
    expect(gain(true)).toBeCloseTo(gain(false), 5);
    expect(gain(true)).toBeGreaterThan(0.7);
  });
  it('Durchbruch führt durch das Ziel hindurch, aber nicht in eine Wand', () => {
    const { w, p } = arena('shade', { weapon: 'shortsword' }),
      e = foe(w, p, 3);
    swing(w, p, 'shortsword_h', e, 0.8);
    expect(p.x).toBeGreaterThan(e.x + 0.8);
    expect(dealt(e)).toBeGreaterThan(0);
    const b = arena('shade', { weapon: 'shortsword' }),
      f = foe(b.w, b.p, 3);
    for (let z = -4; z < 5; z++) b.w.map.solid[(Math.floor(b.p.z) + z) * b.w.map.w + Math.floor(f.x + 1.2)] = 1;
    swing(b.w, b.p, 'shortsword_h', f, 0.8);
    expect(b.p.x).toBeLessThan(f.x);
    expect(dealt(f)).toBeGreaterThan(0);
  });
});

describe('Eingaben und Verteidigung im Grenzfall', () => {
  it('Ausweichen meldet fehlende Ausdauer und wartet das Ende einer Betäubung ab', () => {
    const { w, p } = arena('guardian');
    p.stamina = 2;
    p.stats.staminaRegen = 0;
    input(w, p.id, { mx: 1, buttons: BTN.dodge });
    expect(run(w, 0.05).some((x) => x.type === 'denied' && x.reason === 'stamina')).toBe(true);
    expect(p.action).toBeNull();
    const o = arena('guardian');
    o.w.status(o.p, 'stun', 0.2 / 0.6);
    run(o.w, 0.1);
    input(o.w, o.p.id, { mx: 1, buttons: BTN.dodge });
    run(o.w, 0.02);
    expect(o.p.action).toBeNull();
    run(o.w, 0.15);
    expect(o.p.action?.id).toBe('dodge');
  });
  it('Sprint flackert bei leerer Ausdauer nicht', () => {
    const { w, p } = arena('guardian');
    p.stamina = 3;
    input(w, p.id, { mx: 1, buttons: BTN.sprint });
    run(w, 0.1);
    const seq = p.anim.seq;
    run(w, 1.2);
    expect(p.anim.seq - seq).toBeLessThanOrEqual(3);
  });
  it('Angriff zwischen zwei Deckungen öffnet kein neues Parierfenster', () => {
    const { w, p } = arena('shade'),
      e = foe(w, p);
    run(w, 0.5);
    input(w, p.id, { aimX: e.x, aimZ: e.z, buttons: BTN.guard });
    run(w, 0.3);
    tryCast(w, p, 'daggers_l1', e.x, e.z, e.id);
    run(w, 0.2);
    expect(p.guarding).toBe(true);
    w.drain();
    w.damage(e, p, { amount: 10, flat: true, element: 'physical' });
    expect(w.drain().some((x) => x.type === 'parry')).toBe(false);
  });
  it('Eine Salve wird ganz pariert, belohnt aber nur einmal je Angreifer', () => {
    const { w, p } = arena('shade'),
      e = foe(w, p),
      f = foe(w, p, 1.8, 0.6);
    p.energy = 0;
    p.stats.energyRegen = 0;
    run(w, 0.5);
    input(w, p.id, { aimX: e.x, aimZ: e.z, buttons: BTN.guard });
    run(w, 0.05);
    for (let i = 0; i < 6; i++) w.damage(e, p, { amount: 10, flat: true, element: 'physical' });
    expect(p.hp).toBe(p.stats.maxHp);
    expect(p.energy).toBe(12);
    w.damage(f, p, { amount: 10, flat: true, element: 'physical' });
    expect(p.energy).toBe(24);
  });
  it('Nur parierte Geschosse kehren um, nicht das gleichzeitige in den Rücken', () => {
    const { w, p } = arena('guardian'),
      e = foe(w, p, 6),
      b = foe(w, p, -6);
    run(w, 0.5);
    input(w, p.id, { aimX: e.x, aimZ: e.z, buttons: BTN.guard });
    run(w, 0.05);
    const o = { look: 'x', element: 'physical' as const, amount: 1, speed: 12, z: p.z };
    bolt(w, e, { ...o, dir: -Math.PI / 2, x: p.x + 0.9 });
    bolt(w, b, { ...o, dir: Math.PI / 2, x: p.x - 0.9 });
    w.step();
    expect(p.hp).toBeLessThan(p.stats.maxHp);
    expect(w.state.projectiles.filter((q) => q.team === 'heroes').length).toBe(1);
  });
  it('Zurückgeworfene Geschosse mit festem Schaden treffen mit der Kraft des Verteidigers', () => {
    const { w, p } = arena('guardian'),
      e = foe(w, p, 5);
    p.stats.critChance = 0;
    run(w, 0.5);
    w.spawnProjectile({
      look: 'x',
      element: 'physical',
      team: 'foes',
      ownerId: e.id,
      x: p.x + 1.2,
      z: p.z,
      dir: -Math.PI / 2,
      speed: 12,
      mem: { spec: { amount: 3, flat: true, element: 'physical' } },
    });
    input(w, p.id, { aimX: e.x, aimZ: e.z, buttons: BTN.guard });
    run(w, 1);
    expect(dealt(e)).toBeGreaterThan(p.stats.power * 0.9);
  });
  it('Fläche unter den Füßen lässt sich unabhängig von der Himmelsrichtung blocken', () => {
    for (const f of [0, 1.5, 3, -1.5]) {
      const { w, p } = arena('guardian'),
        e = foe(w, p, 4);
      p.facing = f;
      p.guarding = true;
      p.mem.guardT = 1;
      w.damage(e, p, { amount: 50, flat: true, element: 'fire', x: p.x, z: p.z });
      expect(p.hp).toBeGreaterThan(p.stats.maxHp - 15);
    }
  });
  it('Fällt man im Ausholen, ist das Ultimate nicht verloren', () => {
    const { w, p } = arena('guardian');
    buddy(w);
    p.ult = 100;
    tryCast(w, p, p.setup!.ultimate, p.x, p.z, 0);
    expect(p.ult).toBe(0);
    w.damage(null, p, { amount: 1e6, flat: true, element: 'fire' });
    expect(p.downed).toBe(true);
    expect(p.ult).toBe(100);
  });
});

describe('Status im Grenzfall', () => {
  it('Schaden über Zeit tickt gleich oft, egal wie häufig er aufgefrischt wird', () => {
    const count = (every: number) => {
      const { w, p } = arena('arcanist'),
        e = foe(w, p, 6);
      let n = 0;
      for (let i = 0; i < 240; i++) {
        if (i % every === 0) w.status(e, 'burn', 4, { src: p });
        w.step();
        n += w.drain().filter((x) => x.type === 'hit' && x.dot).length;
      }
      return n;
    };
    expect(count(240)).toBe(8);
    for (const k of [3, 7, 13, 30, 60]) expect(Math.abs(count(k) - 8), `alle ${k} Ticks`).toBeLessThanOrEqual(1);
  });
  it('Regeneration hält die beschriebene Menge ein', () => {
    const { w, p } = arena('guardian');
    p.stats.hpRegen = 0;
    p.hp = 50;
    w.status(p, 'regen', 8, { src: p, value: 2 });
    run(w, 9);
    expect(p.hp).toBeCloseTo(50 + 16 * 2, 5);
  });
  it('Einfrieren schwächt die Unterkühlung eines Bosses nicht ab', () => {
    const { w, p } = arena('arcanist'),
      b = w.spawnEnemy('hollow_stag', p.x + 4, p.z);
    w.status(b, 'chill', 4, { src: p, stacks: 3 });
    w.status(b, 'freeze', 1, { src: p });
    expect(b.statuses.find((s) => s.id === 'chill')!.stacks).toBe(4);
    expect(has(b, 'freeze')).toBe(false);
  });
  it('Ein Hinterhalt verdrängt keine bessere Vorbereitung', () => {
    const { w, p } = arena('shade'),
      e = foe(w, p);
    p.mem.sure = { until: 99, mul: 3, tick: -1 };
    w.status(p, 'invisible', 3);
    w.damage(p, e, { amount: 1, element: 'physical' });
    expect(dealt(e)).toBeGreaterThan(p.stats.power * p.stats.critDamage * 2.7);
  });
  it('Resonanz verstärkt alle Ziele des Elementwechsels, gibt aber nur einmal Energie', () => {
    const { w, p } = arena('arcanist'),
      l = [foe(w, p, 2), foe(w, p, 3), foe(w, p, 2.5, 1)];
    p.stats.critChance = 0;
    w.damage(p, l[0]!, { amount: 0.01, element: 'fire' });
    w.step();
    p.energy = 0;
    const h = l.map((e) => e.hp);
    burst(w, p, l[0]!.x, l[0]!.z, 3, { amount: 10, element: 'ice' });
    l.forEach((e, i) => expect((h[i]! - e.hp) / p.stats.power / 10).toBeGreaterThan(1.12 * 0.935));
    expect(p.energy).toBe(2);
  });
  it('Werte hängen nicht von der Reihenfolge der Effekte ab', () => {
    const fx = [
        { id: 'st_hp_regen', value: 1 },
        { id: 'st_hp', value: 50 },
        { id: 'st_armor', value: 20 },
        { id: 'st_armor_flat', value: 30 },
      ],
      a = arena('guardian', { effects: fx }).p.stats,
      b = arena('guardian', { effects: [...fx].reverse() }).p.stats;
    expect(b).toEqual(a);
  });
});

describe('Zonen, Besitzer und Verbindungsabbruch', () => {
  it('Zone mit Takt löst genau Dauer/Takt Impulse aus', () => {
    const { w, p } = arena('arcanist'),
      e = foe(w, p);
    for (const arm of [0, 0.35]) {
      field(w, p, { look: 't', element: 'fire', x: e.x, z: e.z, r: 2, arm, life: 4, every: 0.5, spec: { amount: 0.1, element: 'fire' } });
      w.drain();
      expect(run(w, 5).filter((x) => x.type === 'hit').length).toBe(8);
    }
  });
  it('Folgeimpulse einer Dauerfläche enttarnen nicht und belohnen keine Rolle', () => {
    const { w, p } = arena('shade'),
      e = foe(w, p, 4);
    field(w, p, { look: 't', element: 'fire', x: e.x, z: e.z, r: 1, life: 4, every: 0.5, spec: { amount: 0.1, element: 'fire' } });
    run(w, 0.1);
    w.status(p, 'invisible', 3);
    run(w, 1);
    expect(has(p, 'invisible')).toBe(true);
    w.clearStatus(p, 'invisible');
    p.energy = 0;
    p.stats.energyRegen = p.stats.hpRegen = 0;
    field(w, e, { look: 't', element: 'fire', x: p.x, z: p.z, r: 9, life: 4, every: 0.1, spec: { amount: 0.1, element: 'fire' } });
    run(w, 0.2);
    const h = p.hp;
    input(w, p.id, { mx: -1, buttons: BTN.dodge });
    const ev = run(w, 0.25);
    expect(ev.some((x) => x.type === 'miss')).toBe(true);
    expect(p.hp).toBe(h);
    expect(p.energy).toBe(0);
  });
  it('Warnfläche an einem gestorbenen Träger verfällt, statt sofort auszulösen', () => {
    const { w, p } = arena('guardian'),
      e = foe(w, p, 1),
      t = foe(w, p, 1.5),
      h = p.hp;
    w.spawnZone({
      look: 't',
      element: 'fire',
      team: 'foes',
      ownerId: e.id,
      x: t.x,
      z: t.z,
      shape: { k: 'circle', r: 5 },
      arm: 2,
      life: 1,
      followId: t.id,
      mem: { spec: { amount: 50, flat: true, element: 'fire' } },
    });
    run(w, 0.2);
    w.damage(null, t, { amount: 1e9, flat: true, element: 'fire' });
    run(w, 3);
    expect(p.hp).toBe(h);
    expect(w.state.zones.length).toBe(0);
  });
  it('verlässt der Mitspieler die Partie, laufen seine Fähigkeiten aller Klassen folgenlos aus', () => {
    for (const c of CLASS_IDS)
      for (const { id } of [...Classes.get(c).abilities, ...Classes.get(c).ultimates])
        for (const wait of [0.05, 0.4]) {
          const { w, p } = arena('guardian'),
            b = buddy(w, c),
            e = foe(w, p, 2);
          b.ult = 100;
          w.status(e, 'poison', 9, { src: b });
          w.status(e, 'soulbind', 9, { src: b, linkId: foe(w, p, 3).id });
          callSpirit(w, b, 'lost_soul', b.x, b.z, { life: 3 });
          tryCast(w, b, id, e.x, e.z, e.id);
          run(w, wait);
          w.removeActor(b.id);
          run(w, 4);
          w.damage(p, e, { amount: 1, element: 'physical' });
          expect(partnerOf(w, p), id).toBeNull();
          expect(
            [p, e].every((a) => Number.isFinite(a.hp) && Number.isFinite(a.x)),
            id,
          ).toBe(true);
        }
  }, 60000);
  it('Zwei Welten im selben Prozess beeinflussen sich nicht', () => {
    const make = () => {
      const { w, p } = arena('arcanist', { effects: [{ id: 'lg_storm_crown', value: 90 }] }),
        b = w.addCompanion(p.id, 'c_arcanist', 1);
      for (let i = 0; i < 4; i++) foe(w, p, 3 + i * 0.7, i * 0.6);
      grantBoon(w, p.id, 'b_storm_tally');
      input(w, p.id, { aimX: p.x + 3, aimZ: p.z, buttons: BTN.attack });
      void b;
      return w;
    };
    const shot = (w: World) => JSON.stringify(w.state, (k, v) => (k === 'mem' ? undefined : v)),
      solo = make();
    run(solo, 3);
    const a = make(),
      b = make();
    for (let i = 0; i < 180; i++) {
      a.step();
      a.drain();
      b.step();
      b.drain();
    }
    expect(shot(a)).toBe(shot(solo));
    expect(shot(b)).toBe(shot(solo));
  });
  it('Vorhersage: jede Fähigkeit läuft in der Ein-Akteur-Welt des Clients', () => {
    for (const c of CLASS_IDS)
      for (const wp of Classes.get(c).weapons)
        for (const id of [
          wp.light,
          wp.heavy,
          'sp_firebomb',
          'sp_smoke',
          'sp_ward',
          'sp_frostflask',
          'sp_soulbell',
          ...Classes.get(c).abilities.map((x) => x.id),
          ...Classes.get(c).ultimates.map((x) => x.id),
        ]) {
          const { w, p } = arena(c, { weapon: wp.type });
          p.ult = 100;
          p.energy = p.stats.maxEnergy;
          expect(tryCast(w, p, id, p.x + 3, p.z, 9999), id).toBe(true);
          for (let i = 0; i < 140; i++) {
            w.stepPredicted();
            w.drain();
          }
          expect(p.action, id).toBeNull();
          expect(p.y).toBe(0);
          expect(w.state.actors.length).toBe(1);
        }
  }, 60000);
});

describe('Synergien in Gruppen', () => {
  it('ein Flächentreffer zündet je Gruppe einmal, nicht je Gegner', () => {
    const { w, p } = arena('arcanist'),
      l = Array.from({ length: 10 }, (_, i) => foe(w, p, 3 + (i % 4) * 0.8, Math.floor(i / 4) * 0.8));
    for (const e of l) w.status(e, 'wet', 9, { src: p });
    w.drain();
    burst(w, p, 4 + p.x, p.z + 0.8, 5, { amount: 1, element: 'lightning' });
    expect(w.drain().filter((x) => x.type === 'synergy').length).toBe(1);
  });
  it('die eigene Vorbereitung verdeckt die des Partners nicht', () => {
    const { w, p } = arena('arcanist'),
      b = buddy(w, 'shade'),
      e = foe(w, p);
    w.status(e, 'mark', 9, { src: p });
    w.status(e, 'weaken', 9, { src: b });
    w.drain();
    w.damage(p, e, { amount: 1, element: 'fire' });
    expect(w.drain().some((x) => x.type === 'synergy' && x.id === 'shadowburn' && x.withId === b.id)).toBe(true);
  });
});

describe('Spezialgegenstände und Totem im Grenzfall', () => {
  it('Rauch verbirgt, nach einem Treffer bleibt man 1,5 s sichtbar; Schaden 0 flutet keine Trefferzahlen', () => {
    const { w, p } = arena('shade'),
      e = foe(w, p);
    p.stats.critChance = 0;
    const ev = cast(w, p, 'sp_smoke', p, 0.6);
    expect(has(p, 'invisible')).toBe(true);
    expect(has(e, 'weaken') && has(e, 'slow')).toBe(true);
    expect(ev.some((x) => x.type === 'hit')).toBe(false);
    w.damage(p, e, { amount: 1, element: 'physical' });
    run(w, 1.4);
    expect(has(p, 'invisible')).toBe(false);
    run(w, 0.3);
    expect(has(p, 'invisible')).toBe(true);
    run(w, 4);
    expect(has(p, 'invisible')).toBe(false);
  });
  it('Ruf des Totems verlängert jeden Geist höchstens dreimal', () => {
    const { w, p } = arena('soulcaller', { weapon: 'totem' }),
      s = callSpirit(w, p, 'lost_soul', p.x, p.z + 1, { life: 6 });
    for (let i = 0; i < 9; i++) cast(w, p, 'totem_h', p, 1);
    expect(s.mem.life).toBeLessThan(6 + 9 - 8.5);
    run(w, 8);
    expect(w.actor(s.id)?.dead ?? true).toBe(true);
  });
});

describe('Wiederbelebung im Grenzfall', () => {
  it('wer dabei zuschlägt, belebt nicht', () => {
    const { w, p } = arena('guardian'),
      b = buddy(w);
    w.damage(null, b, { amount: 1e6, flat: true, element: 'fire' });
    input(w, p.id, { buttons: BTN.interact | BTN.attack });
    run(w, 3.5);
    expect(b.downed).toBe(true);
    input(w, p.id, {});
    run(w, 1);
    p.x = b.x + 1;
    p.z = b.z;
    input(w, p.id, { buttons: BTN.interact });
    run(w, 3.1);
    expect(b.downed).toBe(false);
  });
  it('Verbluten meldet einen Tod', () => {
    const { w } = arena('guardian'),
      b = buddy(w);
    w.damage(null, b, { amount: 1e6, flat: true, element: 'fire' });
    b.bleedout = 0.1;
    const ev = run(w, 0.3);
    expect(b.dead).toBe(true);
    expect(ev.filter((x) => x.type === 'death' && x.actorId === b.id).length).toBe(1);
  });
});
