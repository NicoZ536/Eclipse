/** Kuschel und Gizmo in der Zuflucht: Sie sitzen beieinander, begrüßen Heimkehrer, lassen sich streicheln und laufen nie durch Dinge oder ins Feuer. */
import { describe, expect, it } from 'vitest';
import { angleDiff, hypot } from '../src/core/math';
import { shapeHits } from '../src/sim/combat/shapes';
import { isFree } from '../src/sim/movement';
import { BTN, type Interactable } from '../src/contracts/sim';
import type { World } from '../src/sim/World';
import { CAT_SPOTS, CRY, PAT, catSeat, type CatId } from '../src/sim/world/cats';
import { CALM, calmed, handsAt, wouldHit } from '../src/sim/world/peace';
import { Abilities, InteractableHandlers } from '../src/sim/registry';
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
  it('drehen sich vor dem Einrollen einmal im Kreis, und Kuschel begrüßt Gizmo Nase an Nase', () => {
    const w = home(); alone(w); const turned = { kuschel: 0, gizmo: 0 }, was = { kuschel: 0, gizmo: 0 }; let near = 9, nose = 0, asleep = 0; for (let n = 0; n < 230 * 20; n++) { run(w, 0.05); const [k, g] = [cat(w, 'kuschel'), cat(w, 'gizmo')], d = hypot(k.x - g.x, k.z - g.z); for (const i of [k, g]) { const id = i.data.cat as CatId; if (i.data.act === 'sniff' && i.data.pose === 'stand' && !i.data.nose) turned[id] += Math.abs(angleDiff(was[id], i.rot)); was[id] = i.rot; } if (k.data.nose) { nose++; near = Math.min(near, d); } if (k.data.doze === 1) { asleep++; expect(d, 'danach wieder auf seinem Platz').toBeGreaterThan(0.6); } }
    expect(turned.kuschel).toBeGreaterThan(6); expect(turned.gizmo).toBeGreaterThan(6); expect(nose).toBeGreaterThan(40); expect(near).toBeLessThan(0.5); expect(near).toBeGreaterThan(0.35); expect(asleep).toBeGreaterThan(100);
  }, 60_000);
  it('kommen dem Heimkehrer mit erhobenem Schwanz entgegen, Gizmo nach Kuschel, und setzen sich zu ihm', () => {
    const w = home(), p = w.players[0]!, k = cat(w, 'kuschel'), g = cat(w, 'gizmo'), d0 = hypot(k.x - p.x, k.z - p.z); expect(k.data.glad).toBe(1); run(w, 0.6); expect(hypot(g.x - catSeat(w, 0, 'gizmo').x, g.z - catSeat(w, 0, 'gizmo').z)).toBeLessThan(0.05); run(w, 5);
    expect(hypot(k.x - p.x, k.z - p.z)).toBeLessThan(d0); expect([k.data.pose, g.data.pose]).toEqual(['sit', 'sit']); expect(hypot(k.x - g.x, k.z - g.z)).toBeGreaterThan(0.6);
  });
  it('leben ihren Tag: jede Haltung kommt vor, sie wandern gemeinsam und laufen nie durch etwas hindurch', () => {
    const w = home(); alone(w); const c = w.map.rooms[0]!, poses = { kuschel: new Set<string>(), gizmo: new Set<string>() }, spots = new Set<number>(); let last = [cat(w, 'kuschel'), cat(w, 'gizmo')].map((i) => ({ x: i.x, z: i.z }));
    for (let n = 0; n < 250 * 10; n++) { run(w, 0.1); for (const [q, id] of (['kuschel', 'gizmo'] as const).entries()) { const i = cat(w, id), l = last[q]!; expect(hypot(i.x - l.x, i.z - l.z), 'kein Sprung').toBeLessThan(/* zur Begrüßung trabt er */ i.data.glad ? 0.17 : 0.1); l.x = i.x; l.z = i.z; expect(hypot(i.x - c.x, i.z - c.z), 'nicht ins Feuer').toBeGreaterThan(2.4); expect(isFree(w, i.x, i.z, 0.2), `${id} bei ${(i.x - c.x).toFixed(1)}, ${(i.z - c.z).toFixed(1)}`).toBe(true); poses[id].add(`${i.data.pose}`); CAT_SPOTS.forEach((_, s) => { const p = catSeat(w, s, id); if (hypot(p.x - i.x, p.z - i.z) < 0.02) spots.add(s); }); } const [a, b] = last as [{ x: number; z: number }, { x: number; z: number }]; expect(hypot(a.x - b.x, a.z - b.z), 'beieinander').toBeLessThan(2.6); }
    expect([...poses.kuschel].sort()).toEqual(['curl', 'loaf', 'long', 'sit', 'sphinx', 'stand', 'stretch']); expect([...poses.gizmo].sort()).toEqual(['belly', 'curl', 'loaf', 'long', 'side', 'sit', 'sphinx', 'stand', 'stretch']); expect(spots.size).toBe(2);
  }, 60_000);
  it.each(['kuschel', 'gizmo'] as const)('%s lässt sich streicheln: Der Held rückt an seine freie Seite und sieht ihn an', (id) => {
    const w = home(); alone(w); run(w, 13); const p = visit(w, id), other = cat(w, id === 'kuschel' ? 'gizmo' : 'kuschel'), i = cat(w, id); expect(nearestInteractable(w.state.interactables, p.x, p.z)?.kind).toBe('cat');
    const from = nearestInteractable(w.state.interactables, p.x, p.z)!; input(w, p.id, { buttons: BTN.interact }); const ev = run(w, 0.1); expect(ev.some((e) => e.type === 'interact' && e.kind === 'cat')).toBe(true); expect(from.data.pat).toEqual([p.id]); input(w, p.id, {}); run(w, 1.5);
    if (from === i) { expect(i.data.pat).toEqual([p.id]); expect(hypot(p.x - i.x, p.z - i.z)).toBeGreaterThan(0.6); expect(hypot(p.x - i.x, p.z - i.z)).toBeLessThan(1.2); expect(hypot(p.x - other.x, p.z - other.z)).toBeGreaterThan(hypot(p.x - i.x, p.z - i.z)); const look = Math.atan2(i.x - p.x, i.z - p.z); expect(Math.cos(p.facing - look)).toBeGreaterThan(0.97); }
    run(w, PAT); expect(from.data.pat).toEqual([]);
  });
  it('egal, wo der Freund sitzt und woher man kommt: Wer streichelt, steht nie zwischen Kamera und Kater', () => {
    let seen = 0;
    for (const id of ['kuschel', 'gizmo'] as const) for (let n = 0; n < 8; n++) for (const from of [0, 2, 4]) {
      const w = home(); alone(w); run(w, 13); const i = cat(w, id), mate = cat(w, id === 'kuschel' ? 'gizmo' : 'kuschel'), a = (n / 8) * Math.PI * 2, p = w.players[0]!, stay = (sec: number) => { for (let t = 0; t < sec; t += 0.05) { mate.x = i.x + Math.sin(a) * 0.75; mate.z = i.z + Math.cos(a) * 0.75; run(w, 0.05); } };
      const b = a + (from / 4) * Math.PI + 0.7; p.x = p.px = i.x + Math.sin(b) * 0.7; p.z = p.pz = i.z + Math.cos(b) * 0.7; input(w, p.id, { buttons: BTN.interact }); stay(0.05); input(w, p.id, {}); if (!(i.data.pat as number[]).includes(p.id)) continue; stay(2.2); seen++;
      const dx = p.x - i.x, dz = p.z - i.z, d = hypot(dx, dz); expect((dx + dz) / Math.SQRT2 / d, `${id}, Freund ${n}, Seite ${from}`).toBeLessThan(0.12); expect(hypot(p.x - mate.x, p.z - mate.z), `${id}, Freund ${n}, Seite ${from}: nicht im Freund`).toBeGreaterThan(0.5);
    }
    expect(seen).toBeGreaterThan(20);
  }, 60_000);
  it('sitzt einer abgewandt, dreht er sich beim Streicheln zur Kamera, setzt sich wieder und bleibt danach so', () => {
    for (const id of ['kuschel', 'gizmo'] as const) for (const off of [-3, -2, -1.4, 0.9, 1.4, 2.2, 3.1]) {
      const w = home(); alone(w); run(w, 13); const i = cat(w, id), o = (w.mem.cats as { all: { id: CatId; rot: number }[] }).all.find((q) => q.id === id)!, away = () => Math.abs(angleDiff(Math.PI / 4, i.rot)); w.mem.cats = { ...(w.mem.cats as object), n: 0, t: 0 }; run(w, 0.05); i.rot = o.rot = Math.PI / 4 + off;
      const p = w.players[0]!, out = id === 'kuschel' ? -0.75 : 0.75, at = [i.x, i.z]; p.x = p.px = i.x + out; p.z = p.pz = i.z - out; input(w, p.id, { buttons: BTN.interact }); run(w, 0.05); expect(i.data.pat, `${id} ${off}`).toEqual([p.id]); input(w, p.id, {}); let last = i.rot, most = 0; for (let n = 0; n < 210; n++) { run(w, 1 / 60); most = Math.max(most, Math.abs(angleDiff(last, i.rot))); last = i.rot; }
      expect(away(), `${id} ${off}`).toBeLessThanOrEqual(1.2); expect(most, 'dreht sich ruhig').toBeLessThan(0.05); expect(i.data.pose).toBe('sit'); expect(i.data.pat).toEqual([p.id]); expect([i.x, i.z]).toEqual(at);
      const rot = i.rot; run(w, PAT - 3.4); expect(i.data.pat).toEqual([]); run(w, 1.5); expect(Math.abs(angleDiff(rot, i.rot)), 'dreht sich nicht zurück').toBeLessThan(0.03);
    }
  });
  it('wer weggeht, hört auf zu streicheln; wer dreimal streichelt, bekommt den Bauch gezeigt oder getretelt', () => {
    const w = home(); alone(w); run(w, 13); for (const [id, pose] of [['gizmo', 'belly'], ['kuschel', 'loaf']] as const) {
      const out = id === 'kuschel' ? -1 : 1, i = cat(w, id), p = w.players[0]!, sit = () => { p.x = p.px = i.x + 0.75 * out; p.z = p.pz = i.z - 0.75 * out; }; sit(); for (let n = 0; n < 3; n++) { input(w, p.id, { buttons: BTN.interact }); run(w, 0.05); expect(i.data.pat, `${id} ${n}`).toEqual([p.id]); input(w, p.id, {}); run(w, PAT + 0.2); expect(i.data.pat).toEqual([]); } expect(i.data.pose).toBe(pose);
      input(w, p.id, { buttons: BTN.interact }); run(w, 0.05); expect(i.data.pat).toEqual([p.id]); input(w, p.id, { mx: 1 }); run(w, 0.1); expect(i.data.pat).toEqual([]); input(w, p.id, {}); alone(w); run(w, 12);
    }
  });
  it('in ihrer Nähe ruhen Waffen und Fähigkeiten: nur ausweichen, laufen und streicheln geht', () => {
    const w = home(); alone(w); run(w, 13); const p = visit(w, 'kuschel', 2.5); expect(handsAt(w.state, p.x, p.z)).toBe('dodge'); p.energy = p.stats.maxEnergy; p.ult = 100; let notes = 0;
    for (const b of ['attack', 'heavy', 'a1', 'a2', 'a3', 'a4', 'ult', 'special', 'guard', 'potion'] as const) {
      input(w, p.id, { buttons: BTN[b] }); const ev = run(w, 0.3); expect([p.action, p.guarding, p.ult, Object.keys(p.cooldowns)], b).toEqual([null, false, 100, []]); expect(ev.some((e) => e.type === 'cast' || e.type === 'dodge'), b).toBe(false);
      expect(ev.some((e) => e.type === 'denied' && e.playerId === p.id), b).toBe(true); notes += ev.filter((e) => e.type === 'toast' && /Kuschel und Gizmo/.test(e.text)).length; input(w, p.id, {}); run(w, 0.1);
    }
    expect(notes, 'ein Hinweis, nicht zehn').toBe(1); const z = p.z; input(w, p.id, { mz: 1 }); run(w, 0.3); expect(p.z).toBeGreaterThan(z); input(w, p.id, { mz: 1, buttons: BTN.dodge }); expect(run(w, 0.1).some((e) => e.type === 'dodge')).toBe(true); input(w, p.id, {});
  });
  it('in der ganzen Zuflucht bleiben nur Waffe und Ausweichen, auf dem Trainingsplatz und draußen gilt das nicht', () => {
    for (const cls of ['guardian', 'shade', 'arcanist', 'soulcaller'] as const) {
      const w = world({ region: 'hub', cls }).w; run(w, 1); const p = w.players[0]!, c = w.map.rooms[0]!, d = w.state.actors.find((a) => a.defId === 'training_dummy')!, fresh = () => { p.stamina = p.stats.maxStamina; p.energy = p.stats.maxEnergy; p.ult = 100; p.cooldowns = {}; p.action = null; }, put = (at: { x: number; z: number }) => { p.x = p.px = at.x; p.z = p.pz = at.z; fresh(); };
      const yard = w.freeSpot(c.x - 9, c.z + 9, 0.5), aim = { aimX: yard.x - 4, aimZ: yard.z + 4 }; put(yard); expect(handsAt(w.state, p.x, p.z)).toBe('weapon');
      for (const b of ['a1', 'a2', 'a3', 'a4', 'ult', 'special', 'guard', 'potion'] as const) { put(yard); input(w, p.id, { buttons: BTN[b], ...aim }); const ev = run(w, 0.3); expect([p.action, p.guarding, p.ult, Object.keys(p.cooldowns)], `${cls} ${b}`).toEqual([null, false, 100, []]); expect(ev.some((e) => e.type === 'denied'), `${cls} ${b}`).toBe(true); input(w, p.id, {}); run(w, 0.1); }
      for (const b of ['attack', 'heavy', 'dodge'] as const) { put(yard); input(w, p.id, { buttons: BTN[b], ...aim }); run(w, 0.05); expect(p.action, `${cls} ${b}`).not.toBeNull(); input(w, p.id, {}); run(w, 1.6); }
      const sand = w.freeSpot(d.x - 1.5, d.z - 1.5, 0.5); put(sand); expect(handsAt(w.state, p.x, p.z), 'Trainingsplatz').toBeNull();
      for (const b of ['a1', 'a2', 'a3', 'a4', 'ult', 'attack', 'heavy', 'dodge'] as const) { put(sand); if (b.startsWith('a') && b !== 'attack' && !p.setup!.abilities[Number(b[1]) - 1]) continue; input(w, p.id, { buttons: BTN[b], aimX: d.x, aimZ: d.z, targetId: d.id }); expect(run(w, 0.1).some((e) => (e.type === 'cast' && e.actorId === p.id) || e.type === 'dodge'), `${cls} ${b} auf dem Trainingsplatz`).toBe(true); input(w, p.id, {}); run(w, 2.5); }
      put(sand); input(w, p.id, { buttons: BTN.guard, aimX: d.x, aimZ: d.z }); run(w, 0.3); expect(p.guarding, 'Blocken üben').toBe(true); input(w, p.id, {});
    }
    const { w } = world({ region: 'hub' }); run(w, 1); for (const a of w.state.actors) if (a.defId === 'training_dummy') for (let n = 0; n < 8; n++) expect(handsAt(w.state, a.x + Math.sin(n) * 1.5, a.z + Math.cos(n) * 1.5), 'rund um jede Puppe').toBeNull();
    const out = world({ region: 'woods' }); expect(handsAt(out.w.state, out.p.x, out.p.z)).toBeNull();
  });
  it('niemand schießt in ihre Richtung: Der Schuss kommt gar nicht erst', () => {
    for (const cls of ['arcanist', 'soulcaller'] as const) {
      const w = world({ region: 'hub', cls }).w; run(w, 1); alone(w); run(w, 12); const p = w.players[0]!, k = cat(w, 'kuschel'), g = cat(w, 'gizmo'), mx = (k.x + g.x) / 2, mz = (k.z + g.z) / 2; let spot: { x: number; z: number } | null = null; for (let a = 0; a < 64 && !spot; a++) { const x = mx + Math.sin(a / 10) * (CALM + 0.6), z = mz + Math.cos(a / 10) * (CALM + 0.6); if (isFree(w, x, z, 0.5) && handsAt(w.state, x, z) === 'weapon') spot = { x, z }; } expect(spot).not.toBeNull();
      const put = () => { p.x = p.px = spot!.x; p.z = p.pz = spot!.z; p.stamina = p.stats.maxStamina; p.action = null; }; for (const b of ['attack', 'heavy'] as const) for (const c of [k, g]) { put(); input(w, p.id, { buttons: BTN[b], aimX: c.x, aimZ: c.z }); const ev = run(w, 0.8); expect(p.action, `${cls} ${b}`).toBeNull(); expect(ev.filter((e) => e.type === 'cast' && e.actorId === p.id), `${cls} ${b}`).toEqual([]); expect(ev.some((e) => e.type === 'denied')).toBe(true); input(w, p.id, {}); run(w, 0.1); }
      put(); input(w, p.id, { buttons: BTN.attack, aimX: p.x * 2 - mx, aimZ: p.z * 2 - mz }); run(w, 0.1); expect(p.action, 'von ihnen weg geht es').not.toBeNull(); input(w, p.id, {}); run(w, 2);
    }
  });
  it.each(['staff', 'runefocus', 'crystal', 'soulstaff', 'cursedbook', 'shadowblades'])('%s: Was erlaubt ist, kommt ihnen rundum nicht nahe', (type) => {
    const w = home(); alone(w); run(w, 12); const k = cat(w, 'kuschel'), g = cat(w, 'gizmo'), p = w.players[0]!; let free = 0, held = 0;
    for (const id of [1, 2, 3, 4].map((n) => `${type}_l${n}`).concat(`${type}_h`)) { if (!Abilities.find(id)) continue; const d = Abilities.get(id);
      for (const far of [5.3, 8]) for (let n = 0; n < 48; n++) {
        const x = k.x + far, z = k.z, dir = (n / 48) * Math.PI * 2, aimed = 7, ax = x + Math.sin(dir) * aimed, az = z + Math.cos(dir) * aimed; if (wouldHit(w.state, x, z, d, dir, aimed)) { held++; continue; } free++;
        // Fläche der Treffer nachrechnen, die auch das Spiel benutzt
        for (const c of [k, g]) for (const h of d.hits ?? []) { const at = h.origin === 'aim' ? { x: ax, z: az } : { x, z }; expect(shapeHits(h.shape, at.x, at.z, dir, c.x, c.z, 0.35), `${id} ${far} ${n}`).toBe(false); }
        // und die Geschosse wirklich fliegen lassen, frei von Wänden
        const had = w.state.projectiles.length, zones = w.state.zones.length; p.facing = dir; const was = { x: p.x, z: p.z }; p.x = x; p.z = z; d.onActive?.({ w, a: p, def: d, aim: dir, aimX: ax, aimZ: az, target: null }); p.x = was.x; p.z = was.z;
        for (const s of w.state.projectiles.slice(had)) { const burst = (s.mem.explode as { r: number } | undefined)?.r ?? 0; for (let t = 0; t <= s.life; t += 1 / 60) { const sx = s.x + Math.sin(s.dir) * s.speed * t, sz = s.z + Math.cos(s.dir) * s.speed * t; for (const c of [k, g]) expect(Math.hypot(c.x - sx, c.z - sz), `${id} ${far} ${n}`).toBeGreaterThan(Math.max(s.radius, burst) + 0.3); } } for (const o of w.state.zones.slice(zones)) for (const c of [k, g]) expect(Math.hypot(c.x - o.x, c.z - o.z), id).toBeGreaterThan(3.3); w.state.projectiles.length = had; w.state.zones.length = zones;
      } }
    expect(free, 'der größte Teil der Richtungen bleibt offen').toBeGreaterThan(held);
  });
  it('was trotzdem schon fliegt, vergeht vor ihnen', () => {
    const w = home(); alone(w); run(w, 5); const k = cat(w, 'kuschel'), dir = 1; let near = 9; const shot = w.spawnProjectile({ look: 'soul_ray', element: 'spirit', team: 'heroes', ownerId: w.players[0]!.id, x: k.x - Math.sin(dir) * 3, z: k.z - Math.cos(dir) * 3, dir, speed: 26, life: 1 }); for (let i = 0; i < 60; i++) { run(w, 1 / 60); if (w.state.projectiles.includes(shot)) near = Math.min(near, Math.hypot(shot.x - k.x, shot.z - k.z)); } expect(w.state.projectiles.length).toBe(0); expect(near).toBeGreaterThan(0.5);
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
  it('schnurren nur unter der Hand und antworten einmal; Gizmo mit seinem leisen Miau', () => {
    const w = home(); alone(w); run(w, 13); for (const id of ['kuschel', 'gizmo'] as const) {
      const out = id === 'kuschel' ? -1 : 1, i = cat(w, id), p = w.players[0]!, was = Number(i.data.say); p.x = p.px = i.x + 0.75 * out; p.z = p.pz = i.z - 0.75 * out; input(w, p.id, { buttons: BTN.interact }); run(w, 0.05); input(w, p.id, {}); run(w, 1); expect([i.data.purr, i.data.say]).toEqual([1, was + 1]); if (id === 'gizmo') expect(i.data.take).toBe(2);
      run(w, PAT); expect(i.data.pat).toEqual([]); expect(i.data.purr).toBe(0); expect(i.data.pose).toBe('sit'); alone(w); run(w, 12);
    }
  });
  it('nur der gestreichelte Kater schnurrt, und die Hand wechselt mit', () => {
    const w = home(); alone(w); run(w, 13); const [k, g] = [cat(w, 'kuschel'), cat(w, 'gizmo')], p = w.players[0]!, pat = (i: Interactable) => { InteractableHandlers.get('cat').use(w, i, p); run(w, 0.5); }, purrs = () => [k.data.purr, g.data.purr];
    p.x = p.px = k.x - 0.7; p.z = p.pz = k.z + 0.5; pat(k); expect(purrs()).toEqual([1, 0]); pat(g); expect([k.data.pat, g.data.pat]).toEqual([[], [p.id]]); expect(purrs()).toEqual([0, 1]);
  });
  it('dösend, tretelnd oder blinzelnd schnurren sie nicht, auch wenn jemand daneben steht', () => {
    const w = home(); alone(w); run(w, 13); const p = w.players[0]!, seen = new Set<string>(); for (let n = 0; n < 200 * 5; n++) { const i = cat(w, 'gizmo'); p.x = p.px = i.x + 1.6; p.z = p.pz = i.z + 1.6; p.hp = p.stats.maxHp; run(w, 0.2); for (const q of [cat(w, 'kuschel'), i]) { seen.add(q.data.act || (Number(q.data.doze) > 0 ? 'doze' : '')); expect(q.data.purr).toBe(0); } } for (const a of ['doze', 'knead', 'blink']) expect(seen.has(a), a).toBe(true);
  }, 60_000);
});
