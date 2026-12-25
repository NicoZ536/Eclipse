/** Kuschel und Gizmo in der Zuflucht: Sie sitzen beieinander, begrüßen Heimkehrer, lassen sich streicheln und laufen nie durch Dinge oder ins Feuer. */
import { describe, expect, it } from 'vitest';
import { hypot } from '../src/core/math';
import { isFree } from '../src/sim/movement';
import { BTN, type Interactable } from '../src/contracts/sim';
import type { World } from '../src/sim/World';
import { CALM, CAT_SPOTS, CRY, PAT, calmed, catSeat, type CatId } from '../src/sim/world/cats';
import { nearestInteractable } from '../src/sim/world/interactables';
import { input, run, world } from './helpers';

const cat = (w: World, id: CatId): Interactable => w.state.interactables.find((i) => i.data.cat === id)!;
const home = () => { const { w } = world({ region: 'hub', empty: false }); w.step(); return w; };
/** Stellt den Helden weit weg, damit der Tag der Kater seinen Lauf nimmt */
const alone = (w: World) => { const p = w.players[0]!; for (const h of w.heroes) { const at = w.freeSpot(w.map.rooms[0]!.x - 9, w.map.rooms[0]!.z + 9, 0.5); h.x = h.px = at.x; h.z = h.pz = at.z; } return p; };
/** Setzt den Helden vor einen Kater */
const visit = (w: World, id: CatId, far = 1.1) => { const p = w.players[0]!, i = cat(w, id); p.x = p.px = i.x + Math.sin(Math.PI / 4) * far; p.z = p.pz = i.z + Math.cos(Math.PI / 4) * far; return p; };

describe('Kuschel und Gizmo', () => {
  it('sind von Anfang an da, nebeneinander: Kuschel im Bild links, Gizmo rechts', () => {
    const w = home(), k = cat(w, 'kuschel'), g = cat(w, 'gizmo'); expect([k.prompt, g.prompt]).toEqual(['Kuschel streicheln', 'Gizmo streicheln']); expect(w.state.interactables.filter((i) => i.kind === 'cat')).toHaveLength(3);
    const a = catSeat(w, 0, 'kuschel'), b = catSeat(w, 0, 'gizmo'); expect(hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(0.6); expect(hypot(a.x - b.x, a.z - b.z)).toBeLessThan(1); expect((b.x - a.x) - (b.z - a.z)).toBeGreaterThan(0);
  });
  it('ihre Plätze sind frei und liegen weder am Feuer noch bei anderen Bewohnern', () => {
    const w = home(), c = w.map.rooms[0]!; run(w, 1);
    CAT_SPOTS.forEach((_, n) => { for (const id of ['kuschel', 'gizmo'] as const) { const p = catSeat(w, n, id); expect(isFree(w, p.x, p.z, 0.35), `${id} ${n}`).toBe(true); expect(hypot(p.x - c.x, p.z - c.z)).toBeGreaterThan(3); for (const i of w.state.interactables) if (i.kind !== 'cat') expect(hypot(i.x - p.x, i.z - p.z) - i.radius, `${id} ${n} ${i.kind}`).toBeGreaterThan(1.4); } });
  });
  it('kommen dem Heimkehrer mit erhobenem Schwanz entgegen, Gizmo nach Kuschel, und setzen sich zu ihm', () => {
    const w = home(), p = w.players[0]!, k = cat(w, 'kuschel'), g = cat(w, 'gizmo'), d0 = hypot(k.x - p.x, k.z - p.z); expect(k.data.glad).toBe(1); run(w, 0.6); expect(hypot(g.x - catSeat(w, 0, 'gizmo').x, g.z - catSeat(w, 0, 'gizmo').z)).toBeLessThan(0.05); run(w, 5);
    expect(hypot(k.x - p.x, k.z - p.z)).toBeLessThan(d0); expect([k.data.pose, g.data.pose]).toEqual(['sit', 'sit']); expect(hypot(k.x - g.x, k.z - g.z)).toBeGreaterThan(0.6);
  });
  it('leben ihren Tag: jede Haltung kommt vor, sie wandern gemeinsam und laufen nie durch etwas hindurch', () => {
    const w = home(); alone(w); const c = w.map.rooms[0]!, poses = { kuschel: new Set<string>(), gizmo: new Set<string>() }, spots = new Set<number>(); let last = [cat(w, 'kuschel'), cat(w, 'gizmo')].map((i) => ({ x: i.x, z: i.z }));
    for (let n = 0; n < 220 * 10; n++) { run(w, 0.1); for (const [q, id] of (['kuschel', 'gizmo'] as const).entries()) { const i = cat(w, id), l = last[q]!; expect(hypot(i.x - l.x, i.z - l.z), 'kein Sprung').toBeLessThan(0.1); l.x = i.x; l.z = i.z; expect(hypot(i.x - c.x, i.z - c.z), 'nicht ins Feuer').toBeGreaterThan(2.4); expect(isFree(w, i.x, i.z, 0.2), `${id} bei ${(i.x - c.x).toFixed(1)}, ${(i.z - c.z).toFixed(1)}`).toBe(true); poses[id].add(`${i.data.pose}`); CAT_SPOTS.forEach((_, s) => { const p = catSeat(w, s, id); if (hypot(p.x - i.x, p.z - i.z) < 0.02) spots.add(s); }); } const [a, b] = last as [{ x: number; z: number }, { x: number; z: number }]; expect(hypot(a.x - b.x, a.z - b.z), 'beieinander').toBeLessThan(2.6); }
    expect([...poses.kuschel].sort()).toEqual(['curl', 'loaf', 'sit', 'sphinx', 'stand', 'stretch']); expect([...poses.gizmo].sort()).toEqual(['belly', 'curl', 'loaf', 'side', 'sit', 'sphinx', 'stand', 'stretch']); expect(spots.size).toBe(2);
  }, 60_000);
  it.each(['kuschel', 'gizmo'] as const)('%s lässt sich streicheln: Der Held rückt an seine freie Seite und sieht ihn an', (id) => {
    const w = home(); alone(w); run(w, 13); const p = visit(w, id), other = cat(w, id === 'kuschel' ? 'gizmo' : 'kuschel'), i = cat(w, id); expect(nearestInteractable(w.state.interactables, p.x, p.z)?.kind).toBe('cat');
    const from = nearestInteractable(w.state.interactables, p.x, p.z)!; input(w, p.id, { buttons: BTN.interact }); const ev = run(w, 0.1); expect(ev.some((e) => e.type === 'interact' && e.kind === 'cat')).toBe(true); expect(from.data.pat).toEqual([p.id]); input(w, p.id, {}); run(w, 1.5);
    if (from === i) { expect(i.data.pat).toEqual([p.id]); expect(hypot(p.x - i.x, p.z - i.z)).toBeGreaterThan(0.6); expect(hypot(p.x - i.x, p.z - i.z)).toBeLessThan(1.2); expect(hypot(p.x - other.x, p.z - other.z)).toBeGreaterThan(hypot(p.x - i.x, p.z - i.z)); const look = Math.atan2(i.x - p.x, i.z - p.z); expect(Math.cos(p.facing - look)).toBeGreaterThan(0.97); }
    run(w, PAT); expect(from.data.pat).toEqual([]);
  });
  it('wer weggeht, hört auf zu streicheln; wer dreimal streichelt, bekommt den Bauch gezeigt oder getretelt', () => {
    const w = home(); alone(w); run(w, 13); for (const [id, pose] of [['gizmo', 'belly'], ['kuschel', 'loaf']] as const) {
      const out = id === 'kuschel' ? -1 : 1, i = cat(w, id), p = w.players[0]!, sit = () => { p.x = p.px = i.x + 0.75 * out; p.z = p.pz = i.z - 0.75 * out; }; sit(); for (let n = 0; n < 3; n++) { input(w, p.id, { buttons: BTN.interact }); run(w, 0.05); expect(i.data.pat, `${id} ${n}`).toEqual([p.id]); input(w, p.id, {}); run(w, PAT + 0.2); expect(i.data.pat).toEqual([]); } expect(i.data.pose).toBe(pose);
      input(w, p.id, { buttons: BTN.interact }); run(w, 0.05); expect(i.data.pat).toEqual([p.id]); input(w, p.id, { mx: 1 }); run(w, 0.1); expect(i.data.pat).toEqual([]); input(w, p.id, {}); alone(w); run(w, 12);
    }
  });
  it('in ihrer Nähe ruhen Waffen und Fähigkeiten: keine Taste löst etwas aus, laufen und streicheln geht weiter', () => {
    const w = home(); alone(w); run(w, 13); const p = visit(w, 'kuschel', 2.5); expect(calmed(w.state, p.x, p.z)).toBe(true); p.energy = p.stats.maxEnergy; p.ult = 100; let notes = 0;
    for (const b of ['attack', 'heavy', 'dodge', 'a1', 'a2', 'a3', 'a4', 'ult', 'special', 'guard'] as const) {
      input(w, p.id, { buttons: BTN[b] }); const ev = run(w, 0.3); expect([p.action, p.guarding, p.ult, Object.keys(p.cooldowns)], b).toEqual([null, false, 100, []]); expect(ev.some((e) => e.type === 'cast' || e.type === 'dodge'), b).toBe(false);
      expect(ev.some((e) => e.type === 'denied' && e.playerId === p.id), b).toBe(true); notes += ev.filter((e) => e.type === 'toast' && /Kuschel und Gizmo/.test(e.text)).length; input(w, p.id, {}); run(w, 0.1);
    }
    expect(notes, 'ein Hinweis, nicht zehn').toBe(1); const z = p.z; input(w, p.id, { mz: 1 }); run(w, 0.3); expect(p.z).toBeGreaterThan(z); input(w, p.id, {});
  });
  it('anderswo in der Zuflucht darf man üben: an den Puppen und schon knapp außerhalb', () => {
    const w = home(); run(w, 1); for (const a of w.state.actors) if (a.defId === 'training_dummy') expect(calmed(w.state, a.x, a.z)).toBe(false);
    const k = cat(w, 'kuschel'), g = cat(w, 'gizmo'), p = w.players[0]!, at = w.freeSpot(Math.max(k.x, g.x) + CALM + 1.5, k.z, 0.5); p.x = p.px = at.x; p.z = p.pz = at.z; expect(calmed(w.state, p.x, p.z)).toBe(false); input(w, p.id, { buttons: BTN.attack }); run(w, 0.1); expect(p.action).not.toBeNull();
  });
  it('rufen zur Begrüßung nacheinander, das Maul bleibt so lange offen wie der Laut', () => {
    const w = home(), k = cat(w, 'kuschel'), g = cat(w, 'gizmo'), open = { kuschel: 0, gizmo: 0 }; let first = ''; for (let n = 0; n < 7 * 60; n++) { run(w, 1 / 60); for (const i of [k, g]) if (i.data.act === 'meow') { first ||= String(i.data.cat); open[i.data.cat as CatId] += 1 / 60; } }
    expect(first).toBe('kuschel'); expect([k.data.say, g.data.say]).toEqual([1, 1]); for (const i of [k, g]) expect(open[i.data.cat as CatId]).toBeCloseTo(CRY[i.data.cat as CatId][Number(i.data.take)]!, 1);
  });
  it('sprechen den an, der bei ihnen steht: selten, abwechselnd, nie im Schlaf; allein bleiben sie still', () => {
    const w = home(); alone(w); run(w, 13); const said = () => Number(cat(w, 'kuschel').data.say) + Number(cat(w, 'gizmo').data.say), was = said(); run(w, 200); expect(said()).toBe(was);
    const p = w.players[0]!, one = { kuschel: 0, gizmo: 0 }, takes = new Set<string>(); let last = said(), gap = 0; for (let n = 0; n < 420 * 10; n++) { const i = cat(w, 'gizmo'); p.x = p.px = i.x + 1.6; p.z = p.pz = i.z + 1.6; p.hp = p.stats.maxHp; run(w, 0.1); gap += 0.1; if (said() !== last) { expect(said()).toBe(last + 1); if (last !== was) expect(gap, 'zur Begrüßung kurz nacheinander, sonst selten').toBeGreaterThan(last === was + 1 ? 3 : 15); gap = 0; last = said(); for (const id of ['kuschel', 'gizmo'] as const) { const c = cat(w, id); if (c.data.act === 'meow') { one[id]++; takes.add(`${id}${c.data.take}`); expect(Number(c.data.doze)).toBe(0); } } } }
    expect(last - was).toBeGreaterThan(6); expect(last - was).toBeLessThan(18); expect(Math.min(one.kuschel, one.gizmo)).toBeGreaterThan(2); expect(takes.size).toBeGreaterThan(4);
  }, 60_000);
  it('schnurren unter der Hand, klingen danach aus und antworten einmal; Gizmo mit seinem leisen Miau', () => {
    const w = home(); alone(w); run(w, 13); for (const id of ['kuschel', 'gizmo'] as const) {
      const out = id === 'kuschel' ? -1 : 1, i = cat(w, id), p = w.players[0]!, was = Number(i.data.say); p.x = p.px = i.x + 0.75 * out; p.z = p.pz = i.z - 0.75 * out; input(w, p.id, { buttons: BTN.interact }); run(w, 0.05); input(w, p.id, {}); run(w, 1); expect([i.data.purr, i.data.say]).toEqual([1, was + 1]); if (id === 'gizmo') expect(i.data.take).toBe(2);
      run(w, PAT); expect(i.data.pat).toEqual([]); expect(i.data.purr).toBeGreaterThan(0.4); expect(i.data.purr).toBeLessThan(1); alone(w); run(w, 12); expect(i.data.purr).toBe(0);
    }
  });
});
