/** Nebelmeer: Bootsstrecken, Watt und die beiden eigenen Abläufe. Dieselben Regeln prüft Runas Kampf, darum steht hier, was jede genau tut. */
import { describe, expect, it } from 'vitest';
import './packs.all';
import { run, setupFor } from './helpers';
import { sailTo } from './sea.bot';
import { helm, act } from './world.bot';
import type { Actor } from '../src/contracts/sim';
import { dist } from '../src/core/math';
import '../src/data/quests/moments';
import { InteractableHandlers } from '../src/sim/registry';
import { World } from '../src/sim/World';
import { giveHandover, readHandover, takeHandover } from '../src/sim/world/handover';
import { joinClosed } from '../src/sim/world/quiet';
import { markRooms } from '../src/sim/world/quests';
import { beatHere, startBeat } from '../src/sim/world/quests/beats';
import { boatOf, knock, waterOf } from '../src/sim/world/sea/boat';
import { nextPort, sheltered, unfinished } from '../src/sim/world/sea/legs';
import { MISSIONS, specOf } from './missions.rules';

const AFLOAT = MISSIONS.filter((m) => m.chapter === 'mistsea' && /=/.test(m.own!.layout!.links)).map((m) => m.id);
/** Unverwundbare Helden, keine Gegner auf dem Weg */
const start = (id: string, seed = 101, n = 1) => { const w = new World(specOf(MISSIONS.find((m) => m.id === id)!, seed)), hs = Array.from({ length: n }, () => w.addPlayer(setupFor())); for (const h of hs) h.stats.maxHp = h.hp = 1e7; w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); run(w, 0.3); return { w, p: hs[0]!, hs, b: boatOf(w)! }; };
const board = (w: World, p: Actor) => { const b = boatOf(w)!; p.x = p.px = b.x; p.z = p.pz = b.z; InteractableHandlers.get('boat')!.use(w, b, p); return b.state === 1; };
const landing = (w: World, n: number) => w.state.interactables.find((i) => i.kind === 'landing' && i.data.n === n)!;
const land = (w: World, p: Actor, n = nextPort(w)!) => { const t = sailTo(w, n); InteractableHandlers.get('landing')!.use(w, landing(w, n), p); w.step(); return t; };
const settle = (w: World) => { const q = w.state.run.quest!; if (q.kind !== 'boss') q.done = q.need; q.marks.forEach((k) => { k.done = true; }); w.state.run.cleared = w.map.rooms.map((r) => r.id); };
/** Auf Strecke `n`, ohne vorher zu rudern */
const leg = (id: string, n: number, seed = 101) => { const s = start(id, seed), { w, b, p } = s; settle(w); const [a] = w.map.sea!.quest!.legs[n]!, l = w.map.sea!.landings[a]!; Object.assign(b, { x: l.bx, z: l.bz, rot: l.rot }); b.data = { ...b.data, at: a }; w.mem.lastPort = a; expect(board(w, p)).toBe(true); w.step(); return s; };
const zones = (w: World, look: string) => w.state.zones.filter((z) => z.look === look);

describe('Strecken mit dem Boot', () => {
  it('sechs Aufträge fahren hinaus, die übrigen elf gehen zu Fuß', () => { expect(AFLOAT.sort()).toEqual(['sea_bells', 'sea_bottles', 'sea_families', 'sea_lures', 'sea_pilot', 'sea_runa']); for (const m of MISSIONS.filter((o) => o.chapter === 'mistsea' && !AFLOAT.includes(o.id))) expect(boatOf(new World(specOf(m, 101))), m.id).toBeUndefined(); });
  it.each(AFLOAT)('%s: Erst alles an Land erledigen, dann nur zur nächsten Insel, und vom letzten Anleger führt kein Kurs zurück', (id) => {
    const { w, p, b } = start(id), n = w.map.sea!.quest!.legs.length; let trips = 0;
    for (let k = 0; k < n; k++) {
      if (unfinished(w)) { expect(board(w, p), `${k}: noch etwas zu tun`).toBe(false); settle(w); } expect(board(w, p), `${k}`).toBe(true);
      const from = w.mem.lastPort as number, to = nextPort(w)!; expect(to).toBeGreaterThan(from); run(w, 0.3); InteractableHandlers.get('landing')!.use(w, landing(w, from), p); expect(b.state, 'zurück geht es nicht').toBe(1); const t = land(w, p); expect(t, `${k}: Fahrzeit`).toBeGreaterThan(3); expect(t, `${k}: Fahrzeit`).toBeLessThan(40); expect(b.state).toBe(0); trips++;
    }
    expect(trips).toBe(n); expect(nextPort(w)).toBeUndefined(); expect(InteractableHandlers.get('boat')!.canUse!(w, b, p)).toBe(false); expect(b.prompt).toBe('');
  });
  it('Schallringe schieben das Boot zurück, hinter einem Felsen ist es still', () => {
    const { w, b } = leg('sea_bells', 0), l = w.map.sea!.landings[nextPort(w)!]!, src = { x: l.bx, z: l.bz }, mid = { x: b.x + (src.x - b.x) * 0.5, z: b.z + (src.z - b.z) * 0.5 }; const first = Object.assign(b, mid) && { ...mid }; let far = 0; for (let k = 0; k < 9 * 60; k++) { w.step(); far = Math.max(far, dist(b.x, b.z, first.x, first.z)); } expect(far).toBeGreaterThan(4); expect(b.data.hull).toBeLessThan(100); expect(zones(w, 'sound_ring').length).toBeGreaterThan(0);
    const rock = waterOf(w.map).rocks.find((r) => { const d = dist(r.x, r.z, src.x, src.z), k = (d + r.r + 2.4) / d; return d > 8 && !sheltered(w, src, { x: src.x, z: src.z }) && w.map.fill[Math.floor(src.z + (r.z - src.z) * k) * w.map.w + Math.floor(src.x + (r.x - src.x) * k)] === 2; }) ?? waterOf(w.map).rocks[0]!, d = dist(rock.x, rock.z, src.x, src.z), k = (d + rock.r + 2.4) / d; expect(sheltered(w, src, { x: src.x + (rock.x - src.x) * k, z: src.z + (rock.z - src.z) * k })).toBe(true); expect(sheltered(w, src, { x: src.x + (rock.x - src.x) * 0.5, z: src.z + (rock.z - src.z) * 0.5 })).toBe(false);
  });
  it('Strömung nimmt das Boot mit, falsche Lichter ziehen es an', () => {
    const { w, b } = leg('sea_bottles', 0), s = zones(w, 'sea_stream')[0]!; expect(s).toBeTruthy(); const on = (s.shape as { l: number }).l * 0.3; b.x = s.x + Math.sin(s.rot) * on; b.z = s.z + Math.cos(s.rot) * on; const at = { x: b.x, z: b.z }; run(w, 1); expect((b.x - at.x) * Math.sin(s.rot) + (b.z - at.z) * Math.cos(s.rot)).toBeGreaterThan(3);
    const o = leg('sea_lures', 0), z = zones(o.w, 'sea_lure')[0]!, c = o.b, dx = c.x - z.x, dz = c.z - z.z, d = Math.hypot(dx, dz); c.x = z.x + (dx / d) * 6; c.z = z.z + (dz / d) * 6; run(o.w, 1); expect(dist(c.x, c.z, z.x, z.z)).toBeLessThan(4.5);
  });
  it('wer im Licht eines Wachboots bleibt, wird beschossen, und wer es meidet, nicht', () => {
    const { w, b } = leg('sea_families', 1), lamp = zones(w, 'signal_light')[0]!; run(w, 3); expect(zones(w, 'cannon_fall')).toHaveLength(0); const l = w.map.sea!.landings, [a, c] = w.map.sea!.quest!.legs[1]!, x = (l[a]!.bx * 0.45 + l[c]!.bx * 0.55), z = (l[a]!.bz * 0.45 + l[c]!.bz * 0.55); let shot = 0; for (let k = 0; k < 16 * 60; k++) { b.x = x; b.z = z; w.mem.sail.vx = w.mem.sail.vz = 0; w.step(); shot = Math.max(shot, zones(w, 'cannon_fall').length); } expect(shot).toBeGreaterThan(0); expect(b.data.hull).toBeLessThan(100);
  });
  it('vor Runas Wacht schießt die „Morgenstern“ von selbst, und Gefahren bleiben nach dem Anlegen nicht zurück', () => {
    const { w, p } = leg('sea_runa', 0); let shots = 0; const t = sailTo(w, nextPort(w)!, () => { shots = Math.max(shots, zones(w, 'cannon_fall').length); }); expect(t).toBeGreaterThan(0); expect(shots).toBeGreaterThan(0); InteractableHandlers.get('landing')!.use(w, landing(w, nextPort(w)!), p); run(w, 0.2); expect(w.state.zones.filter((z) => z.tags.includes('leg'))).toEqual([]);
  });
  it('ein gekentertes Boot kostet nur ein Stück Weg: zurück an den letzten Anleger, geflickt und fahrbereit', () => { const { w, p, b } = leg('sea_bottles', 1), a = w.mem.lastPort as number; w.mem.seaSpared = true; run(w, 2); b.data = { ...b.data, hull: 4 }; run(w, 1); knock(w, b, 20); b.data = { ...b.data, hull: 0 }; for (let k = 0; k < 600 && b.state === 1; k++) { w.mem.sail.numb = 0; const z = waterOf(w.map).rocks[0]!; b.x = z.x + z.r + 1.3; b.z = z.z; w.mem.sail.vx = -7; b.data.hull = 1; w.step(); } expect(b.state).toBe(0); expect(b.data).toMatchObject({ at: a, hull: 60 }); expect(board(w, p)).toBe(true); });
});

describe('Lotsenfahrt', () => {
  const boats = (w: World) => w.state.interactables.filter((i) => i.kind === 'convoy');
  const free = (w: World, n: number) => { const i = w.state.interactables.find((o) => o.kind === 'quest' && o.data.n === n)!; InteractableHandlers.get('quest')!.use(w, i, w.players[0]!); };
  it('jede befreite Mannschaft hängt ihr Boot ans Seil und fährt der eigenen Spur nach; ein harter Stoß reißt das letzte Seil, und sie rudert von selbst nach', () => {
    const { w, p, b } = start('sea_pilot'); board(w, p); land(w, p); free(w, 0); expect(w.state.run.quest!.done).toBe(1); expect(w.state.interactables.some((i) => i.kind === 'npc' && i.data.freed)).toBe(true); expect(board(w, p)).toBe(true); run(w, 0.1); expect(w.state.interactables.some((i) => i.kind === 'npc' && i.data.freed)).toBe(false);
    const first = boats(w).find((i) => i.data.n === 0)!; expect(first.data.on).toBe(true); let most = 0; sailTo(w, nextPort(w)!, () => { most = Math.max(most, dist(first.x, first.z, b.x, b.z)); }, 3.2); expect(most).toBeLessThan(12);
    knock(w, b, 4); w.step(); expect(first.data.on, 'leichter Rempler').toBe(true); run(w, 1); knock(w, b, 16); w.step(); expect(first.data.on).toBe(false); run(w, 0.4); expect(w.state.run.objective).toContain('Wartet'); run(w, 9); expect(first.data.on, 'hat aufgeholt').toBe(true);
  });
  it('im Hafen kommt der letzte Angriff, das Dorf kommt mit Laternen, und danach steht das Portal da', () => {
    const { w, p } = start('sea_pilot'); w.state.run.quest!.marks.forEach((k) => { k.done = true; }); w.state.run.quest!.done = 3; for (let k = 0; k < 4; k++) { board(w, p); expect(joinClosed(w)).toBe(false); land(w, p); } run(w, 0.5); expect(boats(w).every((o) => o.state === 2)).toBe(true); expect(w.state.run.objective).toBe('Verteidigt den Hafen');
    let lamps = 0, folk = 0; for (let k = 0; k < 40 * 60; k++) { w.step(); w.drain(); lamps = Math.max(lamps, zones(w, 'lamp_light').length); folk = Math.max(folk, w.state.interactables.filter((i) => i.data.npc === 'woodcutter').length); } expect(lamps).toBe(6); expect(folk).toBeGreaterThanOrEqual(6); expect(zones(w, 'deck_fog')).toEqual([]);
    for (let k = 0; k < 400 && !w.state.run.quest!.complete; k++) { run(w, 0.25); for (const a of w.state.actors) if (a.team === 'foes' && !a.dead) w.damage(null, a, { amount: 1e9, flat: true, element: 'physical' }); } expect(w.state.run.quest!.complete).toBe(true); expect(w.state.interactables.some((i) => i.kind === 'exit_portal')).toBe(true);
  });
  it.each(['land', 'wasser'])('zieht mitten im Lauf um, vom %s aus: dieselbe Strecke, dieselben Boote am Seil, und die Fahrt geht weiter', (where) => {
    const { w, p } = start('sea_pilot'); board(w, p); land(w, p); free(w, 0); board(w, p); if (where === 'wasser') sailTo(w, nextPort(w)!, undefined, 2.5); else land(w, p); w.state.run.time = w.state.time = 300; w.state.run.sea!.turn = 320;
    const raw = JSON.parse(JSON.stringify({ v: 1, ticket: 't', characterId: 'c', rev: 1, openRun: 'r', ...giveHandover(w, p.id) })), n = new World({ ...w.state.spec }, w.map), q = n.addPlayer(structuredClone(p.setup!)); takeHandover(n, q, readHandover(raw)!, { repair: () => null, known: new Set() }); q.stats.maxHp = q.hp = 1e7; run(n, 0.4);
    const b = boatOf(n)!, o = boatOf(w)!; expect(b.state).toBe(o.state); expect(dist(b.x, b.z, o.x, o.z)).toBeLessThan(4); expect(n.mem.lastPort).toBe(w.mem.lastPort); expect(n.state.run.quest!.done).toBe(1); expect(boats(n).find((i) => i.data.n === 0)!.data.on).toBe(true); expect(n.state.run.sea!.flood).toBe(w.state.run.sea!.flood);
    const mate = n.addPlayer(setupFor('arcanist')); run(n, 0.5); if (where === 'wasser') { expect(mate.statuses.some((s) => s.id === 'aboard')).toBe(true); expect(land(n, q)).toBeGreaterThan(0); } expect(n.state.run.phase).toBe('active');
  });
  it('fährt weiter, wenn der Gastgeber mitten auf dem Wasser geht', () => { const { w, hs, b } = start('sea_families', 101, 3); board(w, hs[0]!); run(w, 0.5); w.playerLeft(hs[0]!.id); run(w, 0.5); expect(b.state).toBe(1); expect(land(w, hs[1]!)).toBeGreaterThan(0); expect(hs.slice(1).every((h) => dist(h.x, h.z, landing(w, 1).x, landing(w, 1).z) < 4)).toBe(true); });
});

describe('Watt', () => {
  it('bei Flut watet man langsam, und die Ertrunkenen stecken fest; Aale und Krabben schwimmen, und bei Ebbe ist es trocken', () => {
    const { w, p } = start('sea_crab'), i = w.map.sea!.bar.findIndex((v, k) => v === 1 && w.map.sea!.bar[k + 3] === 1 && w.map.sea!.bar[k + 6] === 1), x = (i % w.map.w) + 0.5, z = Math.floor(i / w.map.w) + 0.5; expect(i).toBeGreaterThan(0); const here = () => { p.x = p.px = x; p.z = p.pz = z; };
    const foe = w.spawnEnemy('wreck_sailor', x + 3, z, {}), eel = w.spawnEnemy('creek_eel', x + 6, z, {}); for (const e of [foe, eel]) { e.stats.moveSpeed = 0; w.status(e, 'root', 9); } w.state.run.sea!.flood = true; w.state.run.sea!.turn = w.state.time + 20; here(); w.mem.wadeT = 0; w.step();
    expect(w.has(p, 'slow')).toBe(true); expect(w.has(foe, 'slow')).toBe(true); expect(w.has(foe, 'vulnerable')).toBe(true); expect(w.has(eel, 'slow')).toBe(false); w.state.run.sea!.flood = false; for (let k = 0; k < 60; k++) { here(); w.step(); } expect(w.has(p, 'slow')).toBe(false); expect(w.has(foe, 'vulnerable')).toBe(false);
  });
  it('jeder Abschnitt im Nebelmeer hat Watt', () => { for (const m of MISSIONS.filter((o) => o.chapter === 'mistsea' && o.own!.region === 'mistsea')) expect(new World(specOf(m, 101)).map.sea!.bar.reduce((n, v) => n + v, 0), m.id).toBeGreaterThan(20); });
});

describe('Nebel und Schlagseite', () => {
  const beat = (id: string, n: number) => { const s = start(id), { w, p } = s, r = markRooms(w)[n]!; p.x = p.px = r.x; p.z = p.pz = r.z; w.mem.spawned[r.id] = false; run(w, 0.5); let b = beatHere(w); if (!b) { startBeat(w, w.mem.beats?.[n] ?? (null as never)); run(w, 0.2); b = beatHere(w); } expect(b, id).toBeTruthy(); return { ...s, r, b: b! }; };
  it('im Nebel greifen Hände nach dem, der draußen bleibt; im Schein einer Laterne trifft man die Ertrunkenen besser', () => {
    const { w, p, b } = beat('sea_beacon', 1); expect(b.id).toBe('fog'); const lamp = w.state.interactables.find((i) => i.data.role === 'lamp')!; expect(w.state.interactables.filter((i) => i.data.role === 'lamp')).toHaveLength(3); let hands = 0; for (let k = 0; k < 11 * 60; k++) { w.step(); hands = Math.max(hands, zones(w, 'fog_hands').length); } expect(hands).toBeGreaterThan(0);
    InteractableHandlers.get('beat')!.use(w, lamp, p); expect(lamp.state).toBe(1); const at = w.freeSpot(lamp.x + 1.5, lamp.z, 0.5); let caught = 0; for (let k = 0; k < 8 * 60; k++) { p.x = p.px = at.x; p.z = p.pz = at.z; w.step(); if (k > 90) caught += zones(w, 'fog_hands').length; } expect(caught).toBe(0);
    const e = w.spawnEnemy('wreck_sailor', at.x + 0.4, at.z, {}); e.stats.moveSpeed = 0; e.stats.maxHp = e.hp = 1e7; e.mem.alert = true; run(w, 0.4); expect(w.has(e, 'vulnerable')).toBe(true); run(w, 12); expect(lamp.state, 'jede Laterne brennt nur eine Weile').toBe(0);
  });
  it('das Deck kippt immer wieder, Fässer rollen in fünf Bahnen, und es zieht alle zur tiefen Seite', () => {
    const { w, p, b } = beat('sea_keel', 0); expect(b.id).toBe('tilt'); for (let k = 0; k < 400 && !zones(w, 'barrel_run').length; k++) w.step(); const l = zones(w, 'barrel_run'); expect(l).toHaveLength(5); expect(new Set(l.map((z) => z.arm)).size).toBe(2); const dir = b.mem.dir as number, from = { x: p.x, z: p.z }; let on = 0; for (let k = 0; k < 90; k++) { w.step(); on = (p.x - from.x) * Math.sin(dir) + (p.z - from.z) * Math.cos(dir); } expect(on).toBeGreaterThan(0.3);
    const hits = w.spawnEnemy('wreck_sailor', l[0]!.x + Math.sin(dir) * b.room.r, l[0]!.z + Math.cos(dir) * b.room.r, {}); hits.stats.maxHp = hits.hp = 1000; hits.stats.moveSpeed = 0; run(w, 2.6); expect(hits.hp).toBeLessThan(900);
  });
});

it('der Bot rudert eine ganze Fahrt mit zwei Helden und Begleitern an Land weiter', () => { const { w, hs } = start('sea_bottles', 202, 2); let was = 0; for (let k = 0; k < 60 * 60 && !(w.mem.lastPort as number); k++) { if (!helm(w, hs)) for (const h of hs) act(w, h, false, false, false, new Set()); w.step(); w.drain(); was = Math.max(was, boatOf(w)!.state); } expect(was).toBe(1); expect(w.mem.lastPort).toBe(1); });
