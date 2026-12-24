import { describe, expect, it } from 'vitest';
import type { Actor, EffectRef, SimEvent } from '../src/contracts/sim';
import type { WeaponType } from '../src/contracts/ids';
import { BTN } from '../src/contracts/sim';
import type { World } from '../src/sim/World';
import { angleDiff, angleTo, dist } from '../src/core/math';
import { isFree } from '../src/sim/movement';
import { tryCast } from '../src/sim/combat/actions';
import { isBehind } from '../src/sim/combat/damage';
import { field } from '../src/sim/combat/kit';
import { stacksOf } from '../src/sim/combat/status';
const SPARE = 'shadowstrike_spare';
import { Abilities, Brains, Classes, Enemies, Specs, Talents } from '../src/sim/registry';
import { arena, buddy, cast, dealt, foe, has, input, run, script } from './combat.kit';
import { usePace } from '../src/data/pace';
usePace(false); // prüft die bisherige Stellung, auch wenn CHAPTERS_LIVE an ist

// Die Übungsgegner sollen wirklich stillhalten: ohne eigenes Hirn und ohne Widerstände.
Brains.add('t_still', () => {});
Object.assign(Enemies.get('lost'), { brain: 't_still', resist: undefined });

const TREE = Talents.all().filter((t) => t.classId === 'shade'),
  SPECS = ['s_klinge', 's_gift', 's_nebel'];
const fx = (id: string, rank = Talents.get(id).maxRank): EffectRef[] => Talents.get(id).effects(rank);
/** Leere Arena ohne Zufallskrits. */
function calm(effects: EffectRef[] = [], weapon?: WeaponType) {
  const o = arena('shade', { effects, weapon });
  o.p.stats.critChance = 0;
  o.p.stats.energyRegen = 0;
  return o;
}
/** Treffer der Spielfigur auf ein Ziel, in Vielfachen der Kraft. */
const hits = (ev: SimEvent[], p: Actor, e?: Actor) =>
  ev.flatMap((x) => (x.type === 'hit' && x.srcId === p.id && !x.dot && (!e || x.dstId === e.id) ? [{ ...x, k: x.amount / p.stats.power }] : []));
const near = (v: number, want: number, tol = 0.09) => {
  expect(v).toBeGreaterThan(want * (1 - tol));
  expect(v).toBeLessThan(want * (1 + tol));
};
/** Frontalansicht erzwingen bzw. Rücken zeigen. */
const turn = (e: Actor, p: Actor, back = false) => {
  e.facing = angleTo(e.x, e.z, p.x, p.z) + (back ? Math.PI : 0);
};
const time = (e: Actor, id: string) => e.statuses.find((s) => s.id === id)?.t ?? 0;
const closeGate = (w: World, x: number, z: number) => w.state.gates.push({ id: 9999, x, z, rot: Math.PI / 2, len: 40, closed: true, look: 'veil' });
const synergies = (ev: SimEvent[], id: string) => ev.filter((x) => x.type === 'synergy' && x.id === id).length;

describe('Schattenläufer: Fähigkeiten', () => {
  it('alle Fähigkeiten der Klasse sind registriert', () => {
    const c = Classes.get('shade');
    for (const id of [...c.abilities, ...c.ultimates].map((x) => x.id)) {
      const d = Abilities.get(id);
      expect(d.classId).toBe('shade');
      expect(d.desc.length).toBeGreaterThan(30);
    }
  });

  it('Schattenstoß springt aus 9 m in den Rücken: 150 % Schattenschaden, 120 % im Umkreis von 2,5 m', () => {
    const { w, p } = calm(),
      e = foe(w, p, 8.5),
      look = e.facing,
      ev = cast(w, p, 'shadowstrike', e, 0.17),
      h = hits(ev, p, e);
    expect(p.x).toBeGreaterThan(e.x);
    expect(dist(p.x, p.z, e.x, e.z)).toBeLessThan(1.5);
    expect(Math.abs(angleDiff(p.facing, look))).toBeLessThan(0.3);
    expect(h).toHaveLength(1);
    expect(h[0]!.element).toBe('shadow');
    near(h[0]!.k, 1.5 * 1.2); // Klassenbonus in den Rücken
    expect(p.cooldowns.shadowstrike).toBeGreaterThan(5.5);
    expect(Abilities.get('shadowstrike')).toMatchObject({ cooldown: 6, energy: 20 });
    const g = calm(),
      t = foe(g.w, g.p, 6),
      side = foe(g.w, g.p, 6, 1.6),
      out = foe(g.w, g.p, 6, -3.5),
      all = cast(g.w, g.p, 'shadowstrike', t, 0.17);
    expect(hits(all, g.p, t)).toHaveLength(1);
    expect(hits(all, g.p, side)).toHaveLength(1);
    near(hits(all, g.p, side)[0]!.k, 1.2 * (isBehind(g.p, side) ? 1.2 : 1));
    expect(dealt(out)).toBe(0);
  });
  it('Schattenstoß: stirbt das Ziel am Stoß, trifft die Welle die anderen trotzdem', () => {
    const { w, p } = calm(),
      e = foe(w, p, 5, 0, 5),
      side = foe(w, p, 5, 1.4);
    cast(w, p, 'shadowstrike', e, 0.17);
    expect(e.dead).toBe(true);
    expect(dealt(side)).toBeGreaterThan(0);
  });
  it('Vorhersage ohne Gegner: unbekanntes Ziel lässt Schattenstoß stehen und meldet Markierung nicht als Fehlgriff', () => {
    const { w, p } = calm(),
      x = p.x;
    cast(w, p, 'shadowstrike', { x: x + 6, z: p.z, id: 4711 }, 0.3);
    expect(p.x).toBeCloseTo(x, 1);
    const ev = cast(w, p, 'markprey', { x: x + 6, z: p.z, id: 4711 }, 0.3);
    expect(ev.some((q) => q.type === 'denied')).toBe(false);
    expect(p.cooldowns.markprey).toBeGreaterThan(10);
  });
  it('Schattenstoß ohne Ziel springt 5 m nach vorn und schneidet dort', () => {
    const { w, p } = calm(),
      x = p.x,
      ev = cast(w, p, 'shadowstrike', { x: x + 4, z: p.z }, 0.3);
    near(p.x - x, 5, 0.03);
    expect(ev.some((q) => q.type === 'fx' && q.fx === 'shadow_cut')).toBe(true);
  });
  it('Schattenstoß führt nie durch ein verschlossenes Tor', () => {
    const { w, p } = calm(),
      e = foe(w, p, 6),
      gx = p.x + 3;
    closeGate(w, gx, p.z);
    cast(w, p, 'shadowstrike', e, 0.5);
    expect(p.x).toBeLessThan(gx);
    expect(dealt(e)).toBe(0);
  });
  it('Schattenstoß weicht aus, wenn im Rücken kein Platz ist', () => {
    const { w, p } = calm(),
      e = foe(w, p, 4);
    closeGate(w, e.x + 0.9, p.z);
    cast(w, p, 'shadowstrike', e, 0.17);
    expect(p.x).toBeLessThan(e.x + 0.9);
    expect(dealt(e)).toBeGreaterThan(0);
    expect(isFree(w, p.x, p.z, p.radius)).toBe(true);
  });

  it('Todesklingen: fünf Hiebe à 45 %, ein schwerer mit 100 %, Blutung, Vorrücken', () => {
    const { w, p } = calm(),
      e = foe(w, p, 2.6),
      x = p.x,
      h = hits(cast(w, p, 'deathblades', e, 0.9), p, e);
    expect(h).toHaveLength(6);
    for (const q of h.slice(0, 5)) {
      near(q.k, 0.45, 0.12);
      expect(q.heavy).toBe(false);
    }
    near(h[5]!.k, 1);
    expect(h[5]!.heavy).toBe(true);
    expect(stacksOf(e, 'bleed')).toBe(2);
    near(e.statuses.find((s) => s.id === 'bleed')!.dur, 5, 0.01);
    expect(p.x - x).toBeGreaterThan(0.4);
  });
  it('Todesklingen und Klingenwirbel lassen sich durch Ausweichen abbrechen', () => {
    for (const id of ['deathblades', 'blade_storm']) {
      const { w, p } = calm(),
        e = foe(w, p, 1.5);
      cast(w, p, id, e, 0.25);
      input(w, p.id, { mx: -1, buttons: BTN.dodge });
      run(w, 0.05);
      expect(p.action?.id, id).toBe('dodge');
      expect(dealt(e)).toBeGreaterThan(0);
    }
  });

  it('Nebeltritt: 3 s Unsichtbarkeit und Eile, 4 s schwächender Nebel, Bedrohung gelöscht', () => {
    const { w, p } = calm(),
      e = foe(w, p, 2),
      far = foe(w, p, 5);
    e.mem.threat = { [p.id]: 50, 77: 5 };
    cast(w, p, 'miststep', p, 0.2);
    near(time(p, 'invisible'), 3, 0.1);
    near(time(p, 'haste'), 3, 0.1);
    expect(e.mem.threat).toEqual({ 77: 5 });
    const z = w.state.zones.find((q) => q.tags.includes('mist'))!;
    expect(z.shape).toEqual({ k: 'circle', r: 3 });
    expect(z.life).toBe(4);
    expect(has(e, 'weaken')).toBe(true);
    expect(has(far, 'weaken')).toBe(false);
    expect(has(p, 'weaken')).toBe(false);
    run(w, 2.6);
    expect(has(p, 'invisible')).toBe(true);
    expect(dealt(e)).toBe(0);
    run(w, 0.4);
    expect(has(p, 'invisible') || has(p, 'haste')).toBe(false);
    expect(w.state.zones).toContain(z);
    run(w, 1.1);
    expect(w.state.zones).not.toContain(z);
  });
  it('Nebeltritt: der erste Schlag danach ist sicher kritisch', () => {
    const { w, p } = calm(),
      e = foe(w, p, 2);
    cast(w, p, 'miststep', p, 0.3);
    expect(hits(cast(w, p, 'shadowstrike', e, 0.3), p, e)[0]!.crit).toBe(true);
    expect(has(p, 'invisible')).toBe(false);
  });

  it('Markierung: 8 s auf 14 m, beim Tod Abklingzeit zurück und 30 Energie – egal, wer tötet', () => {
    const { w, p } = calm(),
      e = foe(w, p, 9);
    expect(Abilities.get('markprey').range).toBe(14);
    cast(w, p, 'markprey', e, 0.2);
    near(time(e, 'mark'), 8, 0.03);
    expect(p.cooldowns.markprey).toBeGreaterThan(15);
    p.energy = 10;
    w.damage(null, e, { amount: 1e7, flat: true, element: 'fire' });
    run(w, 0.1);
    expect(p.cooldowns.markprey).toBeUndefined();
    expect(p.energy).toBe(40);
    run(w, 1);
    expect(p.energy).toBe(40);
  });
  it('Markierung: nach Ablauf gibt es keinen Lohn, doppelte Markierung zahlt einmal', () => {
    const a = calm(),
      e = foe(a.w, a.p, 6);
    cast(a.w, a.p, 'markprey', e, 8.2);
    expect(has(e, 'mark')).toBe(false);
    a.p.energy = 10;
    a.w.damage(null, e, { amount: 1e7, flat: true, element: 'fire' });
    run(a.w, 0.1);
    expect(a.p.energy).toBe(10);
    expect(a.p.cooldowns.markprey).toBeGreaterThan(0);
    const b = calm(),
      f = foe(b.w, b.p, 6);
    cast(b.w, b.p, 'markprey', f, 0.5);
    cast(b.w, b.p, 'markprey', f, 0.5);
    b.p.energy = 10;
    b.w.damage(null, f, { amount: 1e7, flat: true, element: 'fire' });
    run(b.w, 0.1);
    expect(b.p.energy).toBe(40);
  });
  it('Markierung zeigt ein Zeichen am Ziel, das mit dem Status endet; Unverwundbare kosten nichts', () => {
    const { w, p } = calm(),
      e = foe(w, p, 6),
      sign = () => w.state.zones.find((z) => z.look === 'prey_mark');
    cast(w, p, 'markprey', e, 0.2);
    expect(sign()!.followId).toBe(e.id);
    w.clearStatus(e, 'mark');
    run(w, 0.05);
    expect(sign()).toBeUndefined();
    p.energy = 10;
    w.damage(null, e, { amount: 1e7, flat: true, element: 'fire' });
    run(w, 0.1);
    expect(p.energy).toBe(10);
    const g = calm(),
      f = foe(g.w, g.p, 6);
    g.w.status(f, 'invulnerable', 5);
    const ev = cast(g.w, g.p, 'markprey', f, 0.8);
    expect(g.p.energy).toBe(g.p.stats.maxEnergy);
    expect(g.p.cooldowns.markprey).toBeUndefined();
    expect(sign()).toBeUndefined();
    expect(ev.some((q) => q.type === 'denied')).toBe(true);
  });
  it('Markierung: zwei Schattenläufer auf demselben Ziel werden beide belohnt', () => {
    const { w, p } = calm(),
      q = buddy(w, 'shade'),
      e = foe(w, p, 5);
    q.stats.energyRegen = 0;
    for (const a of [p, q]) cast(w, a, 'markprey', e, 0.3);
    p.energy = q.energy = 10;
    w.damage(null, e, { amount: 1e7, flat: true, element: 'fire' });
    run(w, 0.1);
    for (const a of [p, q]) {
      expect(a.energy).toBe(40);
      expect(a.cooldowns.markprey).toBeUndefined();
    }
  });
  it('Markierung ohne Ziel kostet nichts', () => {
    const { w, p } = calm();
    p.energy = 50;
    tryCast(w, p, 'markprey', p.x + 3, p.z, 0);
    run(w, 0.8);
    expect(p.energy).toBe(50);
    expect(p.cooldowns.markprey).toBeUndefined();
  });

  it('Giftfächer: fünf durchbohrende Dolche à 30 %, der erste je Ziel +60 %, je 1 Stapel Gift', () => {
    const { w, p } = calm(),
      t = foe(w, p, 4),
      rear = foe(w, p, 6),
      ev = cast(w, p, 'venom_fan', t, 0.8);
    expect(ev.filter((x) => x.type === 'fx' && x.fx === 'impact_venom_dagger')).toHaveLength(5);
    for (const e of [t, rear]) {
      const h = hits(ev, p, e),
        deep = h.filter((x) => x.k > 0.45);
      expect(h.length).toBeGreaterThanOrEqual(2);
      expect(h.every((x) => x.element === 'poison')).toBe(true);
      expect(deep).toHaveLength(1);
      near(deep[0]!.k, 0.6, 0.12);
      for (const x of h) if (x !== deep[0]) near(x.k, 0.3, 0.12);
      expect(stacksOf(e, 'poison')).toBe(h.length);
      near(e.statuses[0]!.dur, 6, 0.01);
    }
    const hug = calm(),
      n = foe(hug.w, hug.p, 1.3);
    expect(hits(cast(hug.w, hug.p, 'venom_fan', n, 0.8), hug.p, n)).toHaveLength(6);
    expect(stacksOf(n, 'poison')).toBe(6);
  });

  it('Schattenfalle: löst beim Betreten aus, 260 % im Umkreis, 2 s fest, 4 s geschwächt', () => {
    const { w, p } = calm(),
      e = foe(w, p, 4),
      side = foe(w, p, 6, 2),
      out = foe(w, p, 2.4);
    cast(w, p, 'shadow_snare', { x: p.x + 6, z: p.z }, 1.5);
    expect(dealt(side)).toBe(0);
    e.x = e.px = p.x + 5.2;
    const ev = run(w, 0.05);
    for (const t of [e, side]) {
      near(hits(ev, p, t)[0]!.k, 2.6 * (isBehind(p, t) ? 1.2 : 1));
      near(time(t, 'root'), 2, 0.05);
      near(time(t, 'weaken'), 4, 0.05);
    }
    expect(dealt(out)).toBe(0);
    run(w, 0.1);
    expect(w.state.zones.some((z) => z.look === 'shadow_snare')).toBe(false);
    expect(hits(run(w, 1), p)).toHaveLength(0);
  });
  it('Schattenfalle: höchstens zwei, Reichweite 8 m, 12 s Lebensdauer, nicht hinter Tore', () => {
    const { w, p } = calm(),
      traps = () => w.state.zones.filter((z) => z.look === 'shadow_snare');
    for (const dz of [-3, 0, 3]) cast(w, p, 'shadow_snare', { x: p.x + 2, z: p.z + dz }, 0.6);
    expect(traps().map((z) => Math.round(z.z - p.z))).toEqual([0, 3]);
    run(w, 10.5);
    expect(traps().length).toBeGreaterThan(0);
    run(w, 2.2);
    expect(traps()).toHaveLength(0);
    cast(w, p, 'shadow_snare', { x: p.x + 20, z: p.z }, 0.3);
    expect(traps()[0]!.x - p.x).toBeLessThanOrEqual(8.01);
    closeGate(w, p.x + 3, p.z);
    cast(w, p, 'shadow_snare', { x: p.x + 6, z: p.z }, 0.3);
    expect(traps().at(-1)!.x).toBeLessThan(p.x + 3);
  });

  it('Klingenwirbel: sechs Treffer à 75 % rundum, dabei fast volles Lauftempo', () => {
    const { w, p } = calm(),
      a = foe(w, p, 1.5),
      b = foe(w, p, -1.5),
      out = foe(w, p, 0, 4),
      ev = cast(w, p, 'blade_storm', a, 1.5);
    for (const e of [a, b]) {
      const h = hits(ev, p, e);
      expect(h).toHaveLength(6);
      for (const q of h) near(q.k, 0.75 * (isBehind(p, e) ? 1.2 : 1), 0.12);
    }
    expect(dealt(out)).toBe(0);
    const m = calm(),
      x = m.p.x;
    input(m.w, m.p.id, { mx: 1 });
    cast(m.w, m.p, 'blade_storm', m.p, 0.98);
    near(m.p.x - x, 0.9 * m.p.stats.moveSpeed * 0.85, 0.12);
  });

  it('Vollstreckung: Sturz über 7 m, 400 % schwer, bis +200 % nach fehlendem Leben', () => {
    const go = (left: number) => {
      const { w, p } = calm(),
        e = foe(w, p, 7);
      e.hp = e.stats.maxHp * left;
      const h = hits(cast(w, p, 'execution', e, 0.7), p, e);
      expect(h).toHaveLength(1);
      expect(h[0]!.heavy).toBe(true);
      expect(dist(p.x, p.z, e.x, e.z)).toBeLessThan(1.9);
      expect(p.cooldowns.execution).toBeGreaterThan(10);
      return h[0]!.k;
    };
    near(go(1), 4);
    near(go(0.5), 5);
    near(go(0.02), 5.96);
  });
  it('Vollstreckung: Tötung setzt die Abklingzeit zurück, Tore halten den Sturz auf', () => {
    const { w, p } = calm(),
      e = foe(w, p, 4, 0, 20);
    cast(w, p, 'execution', e, 0.6);
    expect(e.dead).toBe(true);
    expect(p.cooldowns.execution).toBeUndefined();
    const g = calm(),
      f = foe(g.w, g.p, 5);
    closeGate(g.w, g.p.x + 2.5, g.p.z);
    const x = g.p.x + 2.5;
    cast(g.w, g.p, 'execution', f, 0.6);
    expect(g.p.x).toBeLessThan(x);
    expect(dealt(f)).toBe(0);
  });

  it('Tanz der Finsternis: acht Schnitte à 100 %, Abschluss 550 %, unverwundbar, sicherer Endpunkt', () => {
    const { w, p } = calm(),
      e = foe(w, p, 4);
    cast(w, p, 'dance_of_darkness', e, 0.6);
    w.damage(e, p, { amount: 50, flat: true, element: 'fire' });
    expect(p.hp).toBe(p.stats.maxHp);
    const h = hits([...w.drain(), ...run(w, 1.7)], p, e);
    expect(h.length).toBeGreaterThan(4);
    near(h.at(-1)!.k, 5.5 * 1.1, 0.16);
    expect(h.at(-1)!.heavy).toBe(true);
    expect(has(p, 'invulnerable')).toBe(false);
    expect(isFree(w, p.x, p.z, p.radius)).toBe(true);
    const a = calm(),
      t = foe(a.w, a.p, 4),
      all = hits(cast(a.w, a.p, 'dance_of_darkness', t, 2.5), a.p, t);
    expect(all).toHaveLength(9);
    for (const q of all.slice(0, 8)) near(q.k, 1.1, 0.18);
  });
  it('Tanz der Finsternis verteilt sich auf acht Gegner und ignoriert Gegner hinter Toren', () => {
    const { w, p } = calm(),
      list = Array.from({ length: 8 }, (_, i) => foe(w, p, Math.sin(i * 0.785) * 3.5, Math.cos(i * 0.785) * 3.5)),
      ev = cast(w, p, 'dance_of_darkness', p, 2.3);
    for (const e of list) expect(hits(ev, p, e).filter((h) => !h.heavy)).toHaveLength(1);
    const g = calm(),
      hid = foe(g.w, g.p, 6),
      x = g.p.x;
    closeGate(g.w, x + 3, g.p.z);
    expect(hits(cast(g.w, g.p, 'dance_of_darkness', hid, 2.3), g.p)).toHaveLength(0);
    expect(g.p.x).toBeLessThan(x + 3);
  });
  it('Tanz der Finsternis lädt sich nicht selbst wieder auf', () => {
    const { w, p } = calm();
    for (let i = 0; i < 8; i++) foe(w, p, Math.sin(i * 0.785) * 2.5, Math.cos(i * 0.785) * 2.5, 60);
    cast(w, p, 'dance_of_darkness', p, 2.3);
    expect(w.lootOf(p.id).kills).toBeGreaterThan(0);
    expect(p.ult).toBe(0);
  });
  it('Tanz der Finsternis bleibt auch in Eile und Kälte vollständig', () => {
    for (const s of ['haste', 'chill'] as const) {
      const { w, p } = calm(),
        e = foe(w, p, 3);
      w.status(p, s, 9);
      expect(hits(cast(w, p, 'dance_of_darkness', e, 2.6), p, e), s).toHaveLength(9);
    }
  });

  it('Nacht der Klingen: drei Schattenbilder, Eile und Ermächtigung für 6 s', () => {
    const { w, p } = calm(),
      e = foe(w, p, 4);
    cast(w, p, 'night_of_knives', e, 0.5);
    const own = () => w.state.actors.filter((a) => a.kind === 'summon' && a.ownerId === p.id && !a.dead);
    expect(own().map((a) => a.defId)).toEqual(['shadow_clone', 'shadow_clone', 'shadow_clone']);
    near(time(p, 'haste'), 6, 0.03);
    near(time(p, 'empower'), 6, 0.03);
    for (const s of own()) s.stats.maxHp = s.hp = 1e6;
    run(w, 5);
    expect(own()).toHaveLength(3);
    expect(dealt(e)).toBeGreaterThan(0);
    run(w, 1.2);
    expect(own()).toHaveLength(0);
  });

  it('Unterbrechungen hinterlassen nichts: Betäubung, Sturz oder Tod des Ziels mitten in jeder Fähigkeit', () => {
    const c = Classes.get('shade');
    for (const { id } of [...c.abilities, ...c.ultimates])
      for (const when of [0.05, 0.2, 0.5])
        for (const what of ['stun', 'down', 'kill'] as const) {
          const { w, p } = calm();
          buddy(w);
          const e = foe(w, p, 3, 0, 1e4),
            f = foe(w, p, 3, 1.5);
          cast(w, p, id, e, when);
          if (what === 'stun') w.status(p, 'stun', 1, { src: f });
          else w.damage(null, what === 'down' ? p : e, { amount: 1e7, flat: true, element: 'fire' });
          run(w, 9);
          const tag = `${id} ${what} ${when}`;
          expect(has(p, 'invulnerable') || !!p.mem.dash || !!p.action || p.y !== 0, tag).toBe(false);
          expect(
            w.state.actors.some((a) => a.kind === 'summon' && !a.dead),
            tag,
          ).toBe(false);
          for (const v of [p.x, p.z, p.hp, p.energy, p.facing]) expect(Number.isFinite(v), tag).toBe(true);
        }
  });
});

describe('Schattenläufer: Talentbäume', () => {
  it.each(SPECS)('%s ist sauber aufgebaut', (id) => {
    const list = TREE.filter((t) => t.spec === id),
      kinds = (k: string) => list.filter((t) => t.kind === k).length;
    expect(Specs.get(id).classId).toBe('shade');
    expect(list).toHaveLength(10);
    expect(new Set(list.map((t) => `${t.row}:${t.col}`)).size).toBe(10);
    expect(kinds('passive')).toBeGreaterThanOrEqual(3);
    expect(kinds('passive')).toBeLessThanOrEqual(4);
    expect(kinds('upgrade')).toBeGreaterThanOrEqual(2);
    expect(kinds('upgrade')).toBeLessThanOrEqual(3);
    expect(kinds('alternate')).toBeGreaterThanOrEqual(1);
    expect(kinds('synergy')).toBeGreaterThanOrEqual(1);
    expect(kinds('keystone')).toBe(1);
    expect(list.find((t) => t.kind === 'keystone')!.row).toBe(6);
    for (const t of list) {
      expect(t.row).toBeGreaterThanOrEqual(0);
      expect(t.row).toBeLessThanOrEqual(6);
      expect(t.col).toBeGreaterThanOrEqual(0);
      expect(t.col).toBeLessThanOrEqual(2);
      if (t.row === 0) expect(t.requires).toEqual([]);
      else expect(t.requires.length, t.id).toBeGreaterThan(0);
      for (const r of t.requires) {
        const q = list.find((x) => x.id === r)!;
        expect(q, `${t.id} -> ${r}`).toBeDefined();
        expect(q.row).toBeLessThan(t.row);
      }
      if (t.kind === 'passive' || t.kind === 'upgrade') {
        expect(t.maxRank).toBeGreaterThanOrEqual(2);
        expect(t.maxRank).toBeLessThanOrEqual(3);
      } else expect(t.maxRank).toBe(1);
      for (let r = 1; r <= t.maxRank; r++) expect(t.desc(r)).not.toMatch(/[{}]|undefined|NaN/);
    }
  });

  // Reine Abklingzeit-, Partnersynergie- und Übertragungs-Talente hinterlassen im Drehbuch keine Spur, Pesthauch braucht dort Hilfe beim Stapeln; jedes hat unten seinen eigenen Test.
  const TARGETED = ['s_k_flow', 's_n_twice', 's_g_spread', 's_g_spark', 's_g_plague', 's_n_reap'];
  const base = script('shade', []);
  it.each(TREE.filter((t) => !TARGETED.includes(t.id)).map((t) => t.id))('%s verändert das Drehbuch', (id) => {
    expect(script('shade', fx(id))).not.toBe(base);
  });
  it('Pesthauch bricht im Drehbuch aus, sobald leichte Angriffe Gift nachlegen', () => {
    const touch = fx('s_g_touch');
    expect(script('shade', [...touch, ...fx('s_g_plague')])).not.toBe(script('shade', touch));
  });
  it('das Drehbuch ist deterministisch', () => {
    expect(script('shade', [])).toBe(base);
  });

  it('Grundwerte steigen genau um den genannten Betrag', () => {
    const plain = arena('shade').p.stats,
      of = (id: string) => arena('shade', { effects: fx(id) }).p.stats;
    expect(of('s_k_edge').power / plain.power).toBeCloseTo(1.09);
    expect(of('s_k_eye').critChance - plain.critChance).toBeCloseTo(0.06);
    expect(of('s_k_pace').attackSpeed / plain.attackSpeed).toBeCloseTo(1.09);
    expect(of('s_k_wound').critDamage - plain.critDamage).toBeCloseTo(0.12);
    expect(of('s_g_brew').elem.poison - plain.elem.poison).toBeCloseTo(0.18);
    expect(of('s_n_veil').elem.shadow - plain.elem.shadow).toBeCloseTo(0.15);
    expect(of('s_n_feet').moveSpeed / plain.moveSpeed).toBeCloseTo(1.09);
    expect(of('s_n_feet').staminaRegen / plain.staminaRegen).toBeCloseTo(1.15);
  });
});

describe('Schattenläufer: Klinge', () => {
  it('Klingenregen: +4 Hiebe in derselben Zeit', () => {
    const { w, p } = calm(fx('s_k_blades')),
      e = foe(w, p, 2),
      h = hits(cast(w, p, 'deathblades', e, 0.85), p, e);
    expect(h).toHaveLength(10);
    expect(h.filter((x) => x.heavy)).toHaveLength(1);
  });
  it('Zwischen die Wirbel: Schattenstoß +30 %, Rücken +8 %', () => {
    const { w, p } = calm(fx('s_k_back')),
      e = foe(w, p, 4);
    near(hits(cast(w, p, 'shadowstrike', e, 0.17), p, e)[0]!.k, 1.5 * 1.3 * 1.2 * 1.08);
    const one = (back: boolean) => {
      turn(e, p, back);
      w.drain();
      w.damage(p, e, { amount: 10, element: 'physical' });
      return hits(w.drain(), p, e)[0]!.k;
    };
    near(one(false), 10);
    near(one(true), 10 * 1.2 * 1.08);
  });
  it('Witterung: +8 % Kritchance nur gegen Markierte, Markierung samt Lohn 30 % länger', () => {
    const { w, p } = calm(fx('s_k_prey')),
      e = foe(w, p, 3),
      rate = () => {
        w.drain();
        for (let i = 0; i < 600; i++) w.damage(p, e, { amount: 0.01, element: 'physical', secondary: true });
        return w.drain().filter((x) => x.type === 'hit' && x.crit).length / 600;
      };
    expect(rate()).toBe(0);
    cast(w, p, 'markprey', e, 0.2);
    near(rate(), 0.08, 0.4);
    near(time(e, 'mark'), 10.4, 0.03);
    run(w, 10);
    p.energy = 0;
    w.damage(null, e, { amount: 1e7, flat: true, element: 'fire' });
    run(w, 0.1);
    expect(p.energy).toBe(30);
  });
  it('Letztes Urteil: 7 m Schneise trifft jeden im Weg einmal mit 300 % plus fehlendem Leben', () => {
    const { w, p } = calm(fx('s_k_verdict')),
      x = p.x,
      a = foe(w, p, 2),
      b = foe(w, p, 4, 0.5),
      c = foe(w, p, 6),
      out = foe(w, p, 4, 4);
    c.hp = c.stats.maxHp / 2;
    const ev = cast(w, p, 'execution', a, 0.6);
    for (const [e, k] of [
      [a, 3],
      [b, 3],
      [c, 4],
    ] as const) {
      const h = hits(ev, p, e);
      expect(h).toHaveLength(1);
      expect(h[0]!.heavy).toBe(true);
      expect(h[0]!.k).toBeGreaterThan(k * 0.93);
      expect(h[0]!.k).toBeLessThan(k * 1.2 * 1.07);
    }
    expect(dealt(out)).toBe(0);
    near(p.x - x, 7, 0.1);
    const k = calm(fx('s_k_verdict'));
    foe(k.w, k.p, 2, 0, 10);
    const s = foe(k.w, k.p, 5);
    cast(k.w, k.p, 'execution', s, 0.6);
    expect(k.p.cooldowns.execution).toBeUndefined();
  });
  it('Blut für zwei: Zangengriff und Blutritus +40 %, danach ein sicherer Krit binnen 4 s', () => {
    const go = (id: 'pincer' | 'blood_rite', eff: EffectRef[]) => {
      const { w, p } = calm(eff),
        b = buddy(w),
        e = foe(w, p, 2);
      w.status(e, id === 'pincer' ? 'taunt' : 'bleed', 5, { src: b });
      w.drain();
      w.damage(p, e, { amount: 0.001, element: id === 'pincer' ? 'physical' : 'shadow', tags: ['assassin'] });
      const ev = w.drain();
      expect(synergies(ev, id)).toBe(1);
      const dmg = Math.max(...hits(ev, p, e).map((h) => h.k));
      run(w, 3.8);
      w.drain();
      w.damage(p, e, { amount: 1, element: 'physical' });
      w.step();
      w.damage(p, e, { amount: 1, element: 'physical' });
      return { dmg, crit: hits(w.drain(), p, e).map((h) => h.crit) };
    };
    for (const id of ['pincer', 'blood_rite'] as const) {
      const a = go(id, fx('s_k_rite')),
        z = go(id, []);
      near(a.dmg / z.dmg, 1.4, 0.13);
      expect(a.crit).toEqual([true, false]);
      expect(z.crit).toEqual([false, false]);
    }
  });
  it('Ohne Atempause: jeder Krit verkürzt alle Abklingzeiten um 0,2 s, höchstens fünfmal je Sekunde', () => {
    const { w, p } = calm(fx('s_k_flow')),
      e = foe(w, p, 2);
    p.cooldowns = { deathblades: 8, miststep: 14 };
    const strike = () => w.damage(p, e, { amount: 0.1, element: 'physical' });
    strike();
    expect(p.cooldowns.deathblades).toBe(8);
    p.stats.critChance = 1;
    strike();
    expect(p.cooldowns.deathblades).toBeCloseTo(7.8);
    expect(p.cooldowns.miststep).toBeCloseTo(13.8);
    for (let i = 0; i < 20; i++) strike();
    expect(p.cooldowns.deathblades).toBeCloseTo(7);
    run(w, 1.05);
    strike();
    expect(p.cooldowns.deathblades!).toBeCloseTo(7 - 1.05 - 0.2, 1);
  });
});

describe('Schattenläufer: Gift', () => {
  it('Schwärende Wunden: Gift tickt 30 % stärker', () => {
    const go = (eff: EffectRef[]) => {
      const { w, p } = calm(eff),
        e = foe(w, p, 6);
      w.status(e, 'poison', 3, { src: p, stacks: 4 });
      run(w, 3.1);
      return dealt(e);
    };
    expect(go(fx('s_g_fester')) / go([])).toBeCloseTo(1.3, 1);
  });
  it('Benetzte Klingen: 75 % der leichten Treffer vergiften, andere nicht', () => {
    const { w, p } = calm(fx('s_g_touch')),
      e = foe(w, p, 2);
    let n = 0;
    for (let i = 0; i < 400; i++) {
      w.clearStatus(e, 'poison');
      w.damage(p, e, { amount: 0.01, element: 'physical', tags: ['light'] });
      if (stacksOf(e, 'poison') === 1) n++;
    }
    near(n / 400, 0.75, 0.12);
    w.clearStatus(e, 'poison');
    for (let i = 0; i < 50; i++) w.damage(p, e, { amount: 0.01, element: 'physical', tags: ['heavy'] });
    expect(has(e, 'poison')).toBe(false);
  });
  it('Zehrendes Gift: heilt um 6 % des Schadens an Vergifteten', () => {
    const { w, p } = calm(fx('s_g_leech')),
      e = foe(w, p, 2);
    p.stats.hpRegen = 0;
    p.hp = 50;
    w.damage(p, e, { amount: 5, element: 'physical' });
    expect(p.hp).toBe(50);
    w.status(e, 'poison', 5, { src: p });
    const d = w.damage(p, e, { amount: 5, element: 'physical' });
    expect(p.hp - 50).toBeCloseTo(d * 0.06, 3);
  });
  it('Voller Gürtel: neun Dolche', () => {
    const { w, p } = calm(fx('s_g_fan'));
    const ev = cast(w, p, 'venom_fan', { x: p.x + 3, z: p.z }, 1);
    expect(ev.filter((x) => x.type === 'fx' && x.fx === 'impact_venom_dagger')).toHaveLength(9);
  });
  it('Ansteckung: Giftstapel springen beim Tod im Umkreis von 5 m über', () => {
    for (const [rank, want] of [
      [1, 3],
      [2, 5],
    ] as const) {
      const { w, p } = calm(fx('s_g_spread', rank)),
        e = foe(w, p, 3, 0, 10),
        n = foe(w, p, 6),
        out = foe(w, p, 3, 7);
      w.status(e, 'poison', 5, { src: p, stacks: 6 });
      w.damage(p, e, { amount: 5, element: 'physical' });
      expect(e.dead).toBe(true);
      expect(stacksOf(n, 'poison')).toBe(want);
      near(time(n, 'poison'), 6, 0.01);
      expect(has(out, 'poison')).toBe(false);
    }
  });
  it('Natternzähne: Giftschaden und ein Stapel je Hieb, keine Blutung', () => {
    const { w, p } = calm(fx('s_g_blades')),
      e = foe(w, p, 2),
      h = hits(cast(w, p, 'deathblades', e, 0.85), p, e);
    expect(h).toHaveLength(6);
    expect(h.every((x) => x.element === 'poison')).toBe(true);
    expect(stacksOf(e, 'poison')).toBe(6);
    near(e.statuses[0]!.dur, 6, 0.01);
    expect(has(e, 'bleed')).toBe(false);
  });
  it('Giftige Dornen: 4 Stapel Gift, Abklingzeit 20 % kürzer', () => {
    const { w, p } = calm(fx('s_g_snare')),
      e = foe(w, p, 3);
    cast(w, p, 'shadow_snare', e, 0.02);
    near(p.cooldowns.shadow_snare!, 11 * 0.8, 0.01);
    run(w, 0.9);
    expect(stacksOf(e, 'poison')).toBe(4);
    near(time(e, 'poison'), 6, 0.1);
  });
  it('Zündfunke: Toxische Explosion +40 % und 3 frische Stapel', () => {
    const go = (eff: EffectRef[]) => {
      const { w, p } = calm(eff),
        e = foe(w, p, 2);
      w.status(e, 'poison', 5, { src: p, stacks: 5 });
      w.drain();
      w.damage(p, e, { amount: 0.001, element: 'fire' });
      const ev = w.drain();
      expect(synergies(ev, 'toxic_blast')).toBe(1);
      return { k: Math.max(...hits(ev, p, e).map((h) => h.k)), n: stacksOf(e, 'poison') };
    };
    const a = go(fx('s_g_spark')),
      z = go([]);
    near(a.k / z.k, 1.4, 0.13);
    expect(a.n).toBe(3);
    expect(z.n).toBe(0);
  });
  it('Pesthauch: bei 8 Stapeln 300 % am Ziel, 100 % daneben, dann Neuaufbau', () => {
    const { w, p } = calm(fx('s_g_plague')),
      e = foe(w, p, 3),
      n = foe(w, p, 5),
      out = foe(w, p, 9);
    w.status(e, 'poison', 6, { src: p, stacks: 7 });
    expect(hits(run(w, 0.1), p)).toHaveLength(0);
    w.status(e, 'poison', 6, { src: p });
    const ev = run(w, 0.05);
    near(hits(ev, p, e)[0]!.k, 3);
    near(hits(ev, p, n)[0]!.k, 1);
    expect(dealt(out)).toBe(0);
    expect(has(e, 'poison')).toBe(false);
    expect(hits(run(w, 1), p)).toHaveLength(0);
  });
  it('Pesthauch: Vergiftete schaden dir 15 % weniger', () => {
    const { w, p } = calm(fx('s_g_plague')),
      e = foe(w, p, 3);
    p.stats.maxHp = p.hp = 1e6;
    const avg = () => {
      let s = 0;
      for (let i = 0; i < 200; i++) s += w.damage(e, p, { amount: 50, flat: true, element: 'physical', canCrit: false });
      return s;
    };
    const a = avg();
    w.status(e, 'poison', 5, { src: p });
    expect(avg() / a).toBeCloseTo(0.85, 1);
  });
});

describe('Schattenläufer: Nebel', () => {
  const roll = (w: World, p: Actor, sec = 0.05) => {
    input(w, p.id, {});
    run(w, 0.02);
    p.stamina = p.stats.maxStamina;
    input(w, p.id, { mx: -1, buttons: BTN.dodge });
    run(w, sec);
    input(w, p.id, {});
  };
  it('Leichter Atem: Rollen kosten 24 % weniger Ausdauer', () => {
    const cost = (eff: EffectRef[]) => {
      const { w, p } = calm(eff);
      roll(w, p);
      return p.stats.maxStamina - p.stamina;
    };
    expect(cost(fx('s_n_breath')) / cost([])).toBeCloseTo(0.76, 2);
  });
  it('Im letzten Augenblick: nur perfektes Ausweichen ermächtigt, 4 s', () => {
    const go = (wait: number) => {
      const { w, p } = calm(fx('s_n_instinct')),
        e = foe(w, p, 2);
      roll(w, p, wait);
      w.damage(e, p, { amount: 9, flat: true, element: 'physical' });
      return time(p, 'empower');
    };
    near(go(0.05), 4, 0.01);
    expect(go(0.25)).toBe(0);
  });
  it('Dunkle Haut: 9 % weniger erlittener Schaden', () => {
    const got = (eff: EffectRef[]) => {
      const { w, p } = calm(eff),
        e = foe(w, p, 2);
      p.stats.maxHp = p.hp = 1e6;
      let s = 0;
      for (let i = 0; i < 200; i++) s += w.damage(e, p, { amount: 50, flat: true, element: 'fire', canCrit: false });
      return s;
    };
    expect(got(fx('s_n_veil')) / got([])).toBeCloseTo(0.91, 2);
  });
  it('Zäher Nebel: alles 2 s länger', () => {
    const { w, p } = calm(fx('s_n_linger'));
    cast(w, p, 'miststep', p, 0.15);
    near(time(p, 'invisible'), 5, 0.03);
    near(time(p, 'haste'), 5, 0.03);
    expect(w.state.zones[0]!.life).toBe(6);
  });
  it('Weiter, nur weiter: je Kill 4 s und 8 Energie', () => {
    const { w, p } = calm(fx('s_n_hunt')),
      e = foe(w, p, 2, 0, 5);
    p.cooldowns = { shadowstrike: 6, miststep: 9 };
    p.energy = 0;
    w.damage(p, e, { amount: 5, element: 'physical' });
    expect(p.cooldowns).toEqual({ shadowstrike: 2, miststep: 9 });
    expect(p.energy).toBe(8);
  });
  it('Falsches Gesicht: Schattenbild für 5 s, übernimmt Bedrohung und fordert heraus', () => {
    const { w, p } = calm(fx('s_n_image')),
      e = foe(w, p, 2),
      out = foe(w, p, 8);
    e.mem.threat = { [p.id]: 40 };
    cast(w, p, 'miststep', p, 0.1);
    const c = w.state.actors.find((a) => a.defId === 'shadow_clone')!;
    expect(c.ownerId).toBe(p.id);
    expect(e.mem.threat[c.id]).toBeGreaterThanOrEqual(40);
    expect(e.mem.threat[p.id]).toBeUndefined();
    const t = e.statuses.find((s) => s.id === 'taunt')!;
    expect(t.srcId).toBe(c.id);
    near(t.dur, 2, 0.01);
    expect(has(out, 'taunt')).toBe(false);
    c.stats.maxHp = c.hp = 1e6;
    run(w, 4.7);
    expect(c.dead).toBe(false);
    run(w, 0.4);
    expect(c.dead).toBe(true);
  });
  it('Doppelschritt: zwei Ladungen, die nacheinander nachladen', () => {
    const { w, p } = calm(fx('s_n_twice')),
      e = foe(w, p, 2);
    const go = () => {
      p.energy = 100;
      p.action = null;
      return tryCast(w, p, 'shadowstrike', e.x, e.z, e.id);
    };
    expect(go()).toBe(true);
    run(w, 1);
    expect(go()).toBe(true);
    run(w, 1);
    expect(go()).toBe(false);
    const left = p.cooldowns.shadowstrike!;
    expect(left).toBeGreaterThan(3.5);
    expect(left).toBeLessThan(4.6);
    expect(p.cooldowns[SPARE]! - left).toBeCloseTo(6);
    run(w, left + 0.05);
    expect(go()).toBe(true);
    run(w, 1);
    expect(go()).toBe(false);
    run(w, 12);
    expect(go()).toBe(true);
    run(w, 0.5);
    expect(go()).toBe(true);
    const n = calm(),
      f = foe(n.w, n.p, 2);
    cast(n.w, n.p, 'shadowstrike', f, 1);
    n.p.action = null;
    expect(tryCast(n.w, n.p, 'shadowstrike', f.x, f.z, f.id)).toBe(false);
  });
  it('Schwarze Ernte: Schattenbrand und Nebelernte +40 %, Nebeltritt lädt 3 s schneller', () => {
    const go = (id: 'shadowburn' | 'mist_reaping', eff: EffectRef[]) => {
      const { w, p } = calm(eff),
        b = buddy(w),
        e = foe(w, p, 2);
      b.stats.critChance = 0; // der Partner löst aus, der Schattenläufer hat vorbereitet
      if (id === 'shadowburn') w.status(e, 'mark', 5, { src: p });
      else {
        field(w, p, { look: 't', element: 'shadow', x: e.x, z: e.z, r: 3, life: 4, tags: ['mist'] });
        w.step();
      }
      p.cooldowns.miststep = 10;
      w.drain();
      w.damage(b, e, { amount: 0.001, element: 'fire', heavy: true });
      const ev = w.drain();
      expect(synergies(ev, id)).toBe(1);
      return { k: Math.max(...hits(ev, b, e).map((h) => h.k)), cd: p.cooldowns.miststep };
    };
    for (const id of ['shadowburn', 'mist_reaping'] as const) {
      const a = go(id, fx('s_n_reap')),
        z = go(id, []);
      near(a.k / z.k, 1.4, 0.13);
      expect(z.cd - a.cd).toBeCloseTo(3);
    }
  });
  it('Aus dem Nichts: Krit nach der Rolle binnen 3 s, höchstens alle 4 s', () => {
    const { w, p } = calm(fx('s_n_ambush')),
      e = foe(w, p, 3),
      crit = () => {
        w.drain();
        w.damage(p, e, { amount: 0.1, element: 'physical' });
        const c = hits(w.drain(), p, e)[0]!.crit;
        w.step();
        return c;
      };
    expect(crit()).toBe(false);
    roll(w, p, 0.5);
    expect(crit()).toBe(true);
    expect(crit()).toBe(false);
    roll(w, p, 0.5);
    expect(crit()).toBe(false);
    run(w, 3.2);
    roll(w, p, 0.5);
    run(w, 2);
    expect(crit()).toBe(true);
    run(w, 4);
    roll(w, p, 0.5);
    run(w, 2.8);
    expect(crit()).toBe(false);
  });
});
