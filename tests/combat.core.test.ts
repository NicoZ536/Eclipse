import { describe, expect, it } from 'vitest';
import { BTN } from '../src/contracts/sim';
import { CLASS_IDS } from '../src/contracts/ids';
import { armorFactor } from '../src/sim/combat/damage';
import { bolt, burst, field, grantShield } from '../src/sim/combat/kit';
import { shapeHits } from '../src/sim/combat/shapes';
import { tryCast } from '../src/sim/combat/actions';
import { Abilities, Classes, Statuses, Synergies } from '../src/sim/registry';
import { arena, buddy, cast, dealt, foe, has, input, run } from './combat.kit';

describe('Schadensformel', () => {
  it('rechnet Kraft, Rüstung, Elementbonus und Widerstand ein', () => {
    const { w, p } = arena('guardian'), e = foe(w, p); p.stats.critChance = 0;
    const avg = (el: 'physical' | 'fire') => { let s = 0; for (let i = 0; i < 200; i++) s += w.damage(p, e, { amount: 1, element: el, secondary: true }); return s / 200; };
    expect(avg('physical')).toBeCloseTo(p.stats.power, -0.5); e.stats.armor = 72; expect(avg('physical') / p.stats.power).toBeCloseTo(armorFactor(72, 1), 1);
    p.stats.elem.fire = 0.5; expect(avg('fire') / p.stats.power).toBeCloseTo(1.5, 1); e.stats.resist = 0.5; expect(avg('fire') / p.stats.power).toBeCloseTo(0.75, 1);
  });
  it('verstärkt und schwächt durch Status', () => {
    const { w, p } = arena('guardian'), e = foe(w, p); p.stats.critChance = 0; const one = () => w.damage(p, e, { amount: 100, flat: true, element: 'arcane', secondary: true });
    const near = (v: number) => { const d = one(); expect(d).toBeGreaterThan(v * 0.93); expect(d).toBeLessThan(v * 1.07); };
    near(100); w.status(e, 'mark', 1); near(120); w.clearStatus(e, 'mark'); w.status(e, 'vulnerable', 1); near(125); w.clearStatus(e, 'vulnerable'); w.status(p, 'weaken', 1); near(75); w.clearStatus(p, 'weaken'); w.status(e, 'fortify', 1); near(50);
  });
  it('Schild fängt Schaden ab und zerfällt nach seiner Dauer', () => {
    const { w, p } = arena('guardian'), e = foe(w, p, 8); grantShield(w, p, p, 50, 1); w.damage(e, p, { amount: 30, flat: true, element: 'fire' }); expect(p.hp).toBeCloseTo(p.stats.maxHp, 0); expect(p.shield).toBeGreaterThan(10); run(w, 3); expect(p.shield).toBe(0);
  });
  it('Treffer melden einen Trefferstopp, schwere mehr als leichte', () => {
    const { w, p } = arena('guardian'), e = foe(w, p); p.stats.critChance = 0; w.drain(); w.damage(p, e, { amount: 1, element: 'physical' }); w.damage(p, e, { amount: 1, element: 'physical', heavy: true });
    const s = w.drain().flatMap((x) => (x.type === 'hit' ? [x.stop ?? 0] : [])); expect(s[1]!).toBeGreaterThan(s[0]!); expect(s[0]!).toBeGreaterThan(0);
  });
  it('Formen treffen, was sie sollen', () => {
    expect(shapeHits({ k: 'cone', r: 3, arc: 1 }, 0, 0, 0, 0, 2.5, 0.3)).toBe(true); expect(shapeHits({ k: 'cone', r: 3, arc: 1 }, 0, 0, 0, 2.5, 0, 0.3)).toBe(false);
    expect(shapeHits({ k: 'rect', l: 5, w: 1 }, 0, 0, 0, 0, 5.2, 0.3)).toBe(true); expect(shapeHits({ k: 'rect', l: 5, w: 1 }, 0, 0, 0, 1, 3, 0.3)).toBe(false); expect(shapeHits({ k: 'ring', r: 5, inner: 3 }, 0, 0, 0, 0, 1, 0.3)).toBe(false);
  });
});

describe('Verteidigung', () => {
  const guard = (w: any, p: any, e: any, sec: number) => { input(w, p.id, { aimX: e.x, aimZ: e.z, buttons: BTN.guard }); run(w, sec); };
  it('Parieren im Zeitfenster verhindert allen Schaden und erschüttert den Angreifer', () => {
    const { w, p } = arena('guardian'), e = foe(w, p); e.maxPoise = e.poise = 50; run(w, 0.5); guard(w, p, e, 0.05); w.damage(e, p, { amount: 50, flat: true, element: 'physical' });
    expect(p.hp).toBe(p.stats.maxHp); expect(w.drain().some((x) => x.type === 'parry')).toBe(true); expect(e.action?.id).toBe('stagger');
  });
  it('Blocken senkt Schaden, der Schild am stärksten, und nur von vorn', () => {
    const loss = (cls: 'guardian' | 'shade', weapon: any, side = 1) => { const { w, p } = arena(cls, { weapon }), e = foe(w, p); guard(w, p, e, 0.6); const h = p.hp; w.damage(e, p, { amount: 40, flat: true, element: 'fire', x: p.x + side * 2, z: p.z }); return h - p.hp; };
    expect(loss('guardian', 'sword_shield')).toBeLessThan(loss('guardian', 'hammer')); expect(loss('guardian', 'hammer')).toBeLessThan(loss('shade', 'daggers')); expect(loss('guardian', 'sword_shield', -1)).toBeGreaterThan(30);
  });
  it('Dauertippen pariert nicht', () => {
    const { w, p } = arena('guardian'), e = foe(w, p); run(w, 0.5); guard(w, p, e, 0.3); input(w, p.id, {}); run(w, 0.05); guard(w, p, e, 0.05); w.drain(); w.damage(e, p, { amount: 20, flat: true, element: 'physical' }); expect(w.drain().some((x) => x.type === 'parry')).toBe(false);
  });
  it('Leere Ausdauer zerbricht die Deckung', () => { const { w, p } = arena('shade'), e = foe(w, p); guard(w, p, e, 0.6); p.stamina = 3; w.damage(e, p, { amount: 60, flat: true, element: 'physical', heavy: true }); expect(p.action?.id).toBe('stagger'); expect(p.guarding).toBe(false); });
  it('Unblockbares durchschlägt die Deckung', () => { const { w, p } = arena('guardian'), e = foe(w, p); guard(w, p, e, 0.05); w.damage(e, p, { amount: 40, flat: true, element: 'fire', unblockable: true }); expect(p.hp).toBeLessThan(p.stats.maxHp - 30); });
  it('Schildparade wirft Geschosse zurück', () => {
    const { w, p } = arena('guardian'), e = foe(w, p, 5); run(w, 0.5); bolt(w, e, { look: 'x', element: 'shadow', amount: 1, dir: -Math.PI / 2, speed: 12, x: p.x + 1.2, z: p.z }); guard(w, p, e, 1); expect(p.hp).toBe(p.stats.maxHp); expect(dealt(e)).toBeGreaterThan(0);
  });
  it('Perfektes Ausweichen gibt Energie, spätes nicht; Kettenrollen schützen kürzer', () => {
    const go = (wait: number) => { const { w, p } = arena('shade'), e = foe(w, p); p.energy = 0; p.stats.energyRegen = 0; input(w, p.id, { mx: -1, buttons: BTN.dodge }); run(w, wait); w.damage(e, p, { amount: 20, flat: true, element: 'physical' }); expect(p.hp).toBe(p.stats.maxHp); return p.energy; };
    expect(go(0.05)).toBe(10); expect(go(0.25)).toBe(0);
    const { w, p } = arena('shade'); input(w, p.id, { mx: -1, buttons: BTN.dodge }); run(w, 0.02); const first = p.action!.active; input(w, p.id, { mx: -1 }); run(w, 0.42); input(w, p.id, { mx: -1, buttons: BTN.dodge }); run(w, 0.05); expect(p.action!.id).toBe('dodge'); expect(p.action!.active).toBeLessThan(first);
  });
  it('Abbruch im Ausholen erstattet Energie und kürzt die Abklingzeit', () => {
    const { w, p } = arena('guardian'); Abilities.find('zz_probe') ?? Abilities.add('zz_probe', { ...Abilities.get('basic_heavy'), id: 'zz_probe', slot: 'active', energy: 30, stamina: 0, cooldown: 10 });
    p.energy = 50; p.stats.energyRegen = 0; tryCast(w, p, 'zz_probe', p.x + 1, p.z, 0); expect(p.energy).toBe(20); input(w, p.id, { mx: -1, buttons: BTN.dodge }); run(w, 0.05); expect(p.action?.id).toBe('dodge'); expect(p.energy).toBe(50); expect(p.cooldowns.zz_probe!).toBeLessThanOrEqual(1);
  });
});

describe('Status und Elemente', () => {
  it('jeder Status existiert und läuft ab', () => { const { w, p } = arena('guardian'); for (const s of Statuses.all()) { const e = foe(w, p, 6); w.status(e, s.id, 0.3, { src: p }); expect(has(e, s.id)).toBe(true); run(w, 0.4); expect(has(e, s.id)).toBe(false); e.dead = true; } });
  it('Unterkühlung friert bei vier Stapeln ein, Nässe beschleunigt', () => {
    const { w, p } = arena('arcanist'), e = foe(w, p); for (let i = 0; i < 3; i++) w.status(e, 'chill', 3, { src: p }); expect(has(e, 'freeze')).toBe(false); w.status(e, 'chill', 3, { src: p }); expect(has(e, 'freeze')).toBe(true);
    const f = foe(w, p, 4); w.status(f, 'wet', 5); w.status(f, 'chill', 3); w.status(f, 'chill', 3); expect(has(f, 'freeze')).toBe(true);
  });
  it('Verbrennung, Gift und Blutung ticken, Stapel zählen', () => {
    const { w, p } = arena('arcanist'); const total = (id: 'burn' | 'poison' | 'bleed', n: number) => { const e = foe(w, p, 6); w.status(e, id, 3, { src: p, stacks: n }); run(w, 3.1); return dealt(e); };
    for (const id of ['burn', 'poison', 'bleed'] as const) { const a = total(id, 1), b = total(id, 3); expect(a).toBeGreaterThan(0); expect(b).toBeGreaterThan(a * 2); }
  });
  it('Blitz springt nur bei Schock oder Nässe über', () => {
    const { w, p } = arena('arcanist'), a = foe(w, p, 3), b = foe(w, p, 5); w.damage(p, a, { amount: 1, element: 'lightning' }); expect(dealt(b)).toBe(0); w.status(a, 'shock', 5, { src: p }); w.damage(p, a, { amount: 1, element: 'lightning' }); expect(dealt(b)).toBeGreaterThan(0);
  });
  it('Seelenbindung teilt Schaden ohne Endlosschleife', () => {
    const { w, p } = arena('soulcaller'), a = foe(w, p, 3), b = foe(w, p, 6); w.status(a, 'soulbind', 5, { src: p, value: 0.4, linkId: b.id }); w.status(b, 'soulbind', 5, { src: p, value: 0.4, linkId: a.id });
    w.damage(p, a, { amount: 100, flat: true, element: 'physical', secondary: true, canCrit: false }); expect(dealt(b) / dealt(a)).toBeCloseTo(0.4, 1);
  });
  it('Angriff aus der Unsichtbarkeit ist kritisch und enttarnt', () => {
    const { w, p } = arena('shade'), e = foe(w, p); p.stats.critChance = 0; w.status(p, 'invisible', 5); w.drain(); w.damage(p, e, { amount: 1, element: 'physical' }); w.damage(p, e, { amount: 1, element: 'physical' }); w.step(); w.damage(p, e, { amount: 1, element: 'physical' });
    const c = w.drain().flatMap((x) => (x.type === 'hit' ? [x.crit] : [])); expect(c).toEqual([true, true, false]); expect(has(p, 'invisible')).toBe(false);
  });
  it('wiederholte Betäubung wirkt kürzer und endet in Immunität', () => {
    const { w, p } = arena('guardian'), e = foe(w, p), d: number[] = []; for (let i = 0; i < 4; i++) { w.status(e, 'stun', 1); d.push(e.statuses.find((s) => s.id === 'stun')?.dur ?? 0); w.clearStatus(e, 'stun'); } expect(d[1]!).toBeLessThan(d[0]!); expect(d[2]!).toBeLessThan(d[1]!); expect(d[3]).toBe(0);
  });
  it('Bosse widerstehen Kontrolle, verlieren aber Haltung', () => { const { w, p } = arena('guardian'); const b = w.spawnEnemy('hollow_stag', p.x + 4, p.z), po = b.poise; w.status(b, 'stun', 2); expect(has(b, 'stun')).toBe(false); expect(b.poise).toBeLessThan(po); });
  it('Festgesetzte können nicht rollen, Verstummte keine Fähigkeit wirken', () => { const { w, p } = arena('shade'); w.status(p, 'root', 2); input(w, p.id, { mx: 1, buttons: BTN.dodge }); run(w, 0.1); expect(p.action).toBeNull(); w.status(p, 'silence', 2); input(w, p.id, { buttons: BTN.a1 }); expect(run(w, 0.1).some((x) => x.type === 'denied')).toBe(true); });
});

describe('Steuerung', () => {
  it('gehaltener Angriff läuft durch die ganze Kette jeder Waffe', () => {
    for (const c of CLASS_IDS) for (const wp of Classes.get(c).weapons) {
      const { w, p } = arena(c, { weapon: wp.type }), e = foe(w, p, 2); input(w, p.id, { aimX: e.x, aimZ: e.z, buttons: BTN.attack }); const seen = new Set(run(w, 4).flatMap((x) => (x.type === 'cast' && x.actorId === p.id ? [x.ability] : [])));
      let n = 0; for (let id: string | undefined = wp.light; id && n < 5; id = Abilities.get(id).next) { if (n && id === wp.light) break; expect(seen.has(id), `${wp.type}: ${id}`).toBe(true); n++; } expect(n).toBeGreaterThanOrEqual(3); expect(dealt(e), wp.type).toBeGreaterThan(0);
    }
  });
  it('schwere Angriffe aller Waffen treffen stärker als ein leichter und erschüttern', () => {
    for (const c of CLASS_IDS) for (const wp of Classes.get(c).weapons) { const { w, p } = arena(c, { weapon: wp.type }), e = foe(w, p, 2); p.stats.critChance = 0; const po = e.poise; cast(w, p, wp.light, e, 0.6); const l = dealt(e); cast(w, p, wp.heavy, e, 1.2); expect(dealt(e) - l, wp.type).toBeGreaterThan(l * 1.3); expect(e.poise).toBeLessThan(po); }
  });
  it('puffert zu frühe Eingaben und meldet abgelehnte', () => {
    const { w, p } = arena('guardian'), e = foe(w, p); input(w, p.id, { aimX: e.x, aimZ: e.z, buttons: BTN.heavy }); run(w, 0.3); input(w, p.id, { aimX: e.x, aimZ: e.z, buttons: BTN.attack }); run(w, 0.05); input(w, p.id, { aimX: e.x, aimZ: e.z }); const ev = run(w, 0.4); expect(ev.some((x) => x.type === 'cast' && x.ability === 'sword_shield_l1')).toBe(true);
    input(w, p.id, { buttons: BTN.ult }); p.ult = 0; expect(run(w, 0.1).some((x) => x.type === 'denied')).toBe(true);
  });
  it('hektisches Klicken verschluckt keine Fähigkeit', () => {
    const { w, p } = arena('guardian'), e = foe(w, p), aim = { aimX: e.x, aimZ: e.z }; input(w, p.id, { ...aim, buttons: BTN.attack }); run(w, 0.05); input(w, p.id, { ...aim, buttons: BTN.a1 }); run(w, 0.02);
    const ev = []; for (let i = 0; i < 6; i++) { input(w, p.id, { ...aim, buttons: i % 2 ? 0 : BTN.attack }); ev.push(...run(w, 0.05)); } expect(ev.some((x) => x.type === 'cast' && x.ability === 'shield_bash')).toBe(true);
  });
  it('Spezialgegenstände wirken und haben eine Abklingzeit', () => {
    for (const id of ['sp_firebomb', 'sp_smoke', 'sp_ward', 'sp_frostflask', 'sp_soulbell']) {
      const { w, p } = arena('guardian'), e = foe(w, p, 3); p.setup!.special = id; p.hp = p.stats.maxHp / 2; const h = p.hp; input(w, p.id, { aimX: p.x + 1, aimZ: p.z, buttons: BTN.special }); run(w, 0.9);
      expect(p.cooldowns[id], id).toBeGreaterThan(5); expect(dealt(e) > 0 || p.shield > 0 || has(p, 'invisible') || p.hp > h + 5, id).toBe(true);
    }
  });
  it('Tränke heilen und sind begrenzt', () => { const { w, p } = arena('guardian'); p.hp = 50; const n = p.potions; input(w, p.id, { buttons: BTN.potion }); run(w, 0.05); expect(p.hp).toBeGreaterThan(130); expect(p.potions).toBe(n - 1); });
});

describe('Synergien', () => {
  const setups: Record<string, (w: any, b: any, e: any, o: any) => void> = {
    soulstorm: (w, b, e, o) => { w.status(e, 'soulbind', 8, { src: b, linkId: o.id, value: 0.4 }); w.status(o, 'soulbind', 8, { src: b, linkId: e.id, value: 0.4 }); },
  };
  for (const id of ['shatter', 'shadowburn', 'charged_bulwark', 'collapse', 'soulstorm', 'thunderstorm', 'toxic_blast', 'steam_burst', 'overload', 'blood_rite', 'soul_harvest', 'landslide', 'pincer', 'firestorm', 'mist_reaping']) {
    it(`${id} löst aus, auch mit Begleiter als Vorbereiter, und hat eine Sperrzeit`, () => {
      const d = Synergies.get(id); const total = (prep: boolean) => {
        const { w, p } = arena('arcanist'); p.stats.critChance = 0; const b = w.addCompanion(p.id, 'c_healer', 1), e = foe(w, p, 3), o = foe(w, p, 4.5, 1);
        if (prep) { if (setups[id]) setups[id]!(w, b, e, o); else if (d.setup.status) w.status(e, d.setup.status[0]!, 8, { src: b }); else { field(w, b, { look: 't', element: 'arcane', x: e.x, z: e.z, r: 4, life: 5, tags: [d.setup.zoneTag!] }); w.step(); } }
        p.hp = b.hp = 50; w.drain(); const spec = { amount: 1, element: d.trigger.element?.[0] ?? ('physical' as const), heavy: d.trigger.heavy, tags: d.trigger.tags };
        w.damage(p, e, spec); const n = w.drain().filter((x) => x.type === 'synergy' && x.id === id).length; w.damage(p, e, spec); expect(w.drain().filter((x) => x.type === 'synergy' && x.id === id).length).toBe(0); return { n, sum: dealt(e) + dealt(o) };
      };
      const a = total(true), z = total(false); expect(a.n).toBe(1); expect(z.n).toBe(0); expect(a.sum).toBeGreaterThan(z.sum * 1.1);
    });
  }
  it('coop-Synergien brauchen zwei Helden', () => { const { w, p } = arena('arcanist'), e = foe(w, p); w.status(e, 'mark', 5, { src: p }); w.damage(p, e, { amount: 1, element: 'fire' }); expect(w.drain().some((x) => x.type === 'synergy')).toBe(false); });
});

describe('Gefallen und Wiederbelebung', () => {
  it('Mitspieler belebt durch Halten der Interaktionstaste', () => {
    const { w, p } = arena('guardian'), b = buddy(w); w.damage(null, b, { amount: 1e6, flat: true, element: 'fire' }); expect(b.downed).toBe(true); input(w, p.id, { buttons: BTN.interact }); run(w, 2); expect(b.downed).toBe(true); expect(b.revive).toBeGreaterThan(0.5); run(w, 1.3); expect(b.downed).toBe(false); expect(has(b, 'invulnerable')).toBe(true); expect(w.state.run.phase).toBe('active');
  });
  it('ohne Hilfe verblutet ein Spieler, Begleiter raffen sich auf und helfen', () => {
    const alone = arena('guardian'), b = buddy(alone.w); alone.w.damage(null, b, { amount: 1e6, flat: true, element: 'fire' }); run(alone.w, 44); expect(b.dead).toBe(false); run(alone.w, 2); expect(b.dead).toBe(true);
    const { w } = arena('guardian'), q = buddy(w), c = w.addCompanion(q.id, 'c_healer', 1); for (const x of [q, c]) w.damage(null, x, { amount: 1e6, flat: true, element: 'fire' }); run(w, 19); expect(c.downed).toBe(true); run(w, 2); expect(c.downed).toBe(false); run(w, 15); expect(q.downed).toBe(false);
  });
});

describe('Leistung', () => {
  it('bleibt mit 40 Akteuren unter 3 ms je Tick', () => {
    const { w, p } = arena('arcanist'); for (let i = 0; i < 39; i++) { const e = w.spawnEnemy('lost', p.x + (i % 7) - 3, p.z + Math.floor(i / 7) - 3); e.stats.maxHp = e.hp = 1e6; w.status(e, 'burn', 99, { src: p }); }
    p.stats.maxHp = p.hp = 1e7; input(w, p.id, { aimX: p.x + 2, aimZ: p.z, buttons: BTN.attack }); run(w, 1); const t = performance.now(); for (let i = 0; i < 300; i++) { burst(w, p, p.x, p.z, 2, { amount: 0.1, element: 'lightning' }); w.step(); w.drain(); } expect((performance.now() - t) / 300).toBeLessThan(3);
  });
});
