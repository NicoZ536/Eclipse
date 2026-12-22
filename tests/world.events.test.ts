import { beforeAll, describe, expect, it } from 'vitest';
import { input, run, setupFor, spec } from './helpers';
import { EXPEDITION_REGIONS, type RegionId } from '../src/contracts/ids';
import { BTN, type Actor, type DialogSpec, type Interactable, type LevelMap, type SimEvent } from '../src/contracts/sim';
import { World } from '../src/sim/World';
import { Boons, InteractableHandlers, reg } from '../src/sim/registry';
import { calm, fightIn, roomById, runEffect } from '../src/sim/world/api';
import { allEvents, eventDef } from '../src/sim/world/events/registry';
import { generateLevel } from '../src/sim/world/generator';
import { flood, reached, walkMask } from '../src/sim/world/gen/validate';

// Die Segen liefert ein anderes Paket; ohne sie genügen vier Probesegen.
beforeAll(() => { if (!Boons.all().length) reg(Boons, ...['a', 'b', 'c', 'd'].map((n) => ({ id: `t_${n}`, name: `Probe ${n}`, icon: 'x', element: 'arcane' as const, rarity: 'common' as const, maxRank: 5, desc: () => 'Probe', effects: () => [] }))); });

// ------------------------------------------------------------ Karten und Aufbau
const SEEDS = Array.from({ length: 24 }, (_, i) => i * 6151 + 11), maps = new Map<RegionId, LevelMap[]>();
const mapsOf = (r: RegionId) => { let l = maps.get(r); if (!l) maps.set(r, (l = SEEDS.map((s) => generateLevel(spec(r, s))))); return l; };
const main = <T extends { kind: string; data: any }>(l: T[], id: string) => l.find((i) => i.data.event === id && !i.data.grave);
const found = new Map<string, { region: RegionId; seed: number }>();
/** Karte, in der dieses Ereignis vorkommt; sucht notfalls über die Prüfkarten hinaus weiter. */
function where(id: string) {
  const hit = found.get(id); if (hit) return hit; const regions = eventDef(id)!.regions ?? EXPEDITION_REGIONS, keep = (region: RegionId, seed: number) => { found.set(id, { region, seed }); return { region, seed }; };
  for (const r of regions) { const m = mapsOf(r).find((o) => main(o.interactables, id)); if (m) return keep(r, m.seed); }
  for (let n = 0; n < 200; n++) { const r = regions[n % regions.length]!, seed = 500009 + n * 31; if (main(generateLevel(spec(r, seed)).interactables, id)) return keep(r, seed); } throw new Error(`${id} kommt in keiner Karte vor`);
}
interface Scene { w: World; i: Interactable; p: Actor; q: Actor; log: SimEvent[] }
/** Echte Karte mit diesem Ereignis, beide Spieler stehen davor, alle Räume ruhig. */
function scene(id: string, players = 2): Scene {
  const { region, seed } = where(id), w = new World(spec(region, seed)); w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true]));
  const p = w.addPlayer(setupFor('guardian')), q = players > 1 ? w.addPlayer(setupFor('arcanist')) : p, i = main(w.state.interactables, id) as Interactable; for (const a of [p, q]) { put(w, a, i.x, i.z); a.potions = 3; w.lootOf(a.id).xp = 1000; Object.assign(w.lootOf(a.id).resources, { gold: 1000, essence: 20 }); a.stats.hpRegen = 0; }
  return { w, i, p, q, log: [] };
}
function put(w: World, a: Actor, x: number, z: number) { const s = w.freeSpot(x, z, 0.5); a.x = a.px = s.x; a.z = a.pz = s.z; a.vx = a.vz = a.kx = a.kz = 0; }
const use = (s: Scene, a: Actor): DialogSpec | null => { InteractableHandlers.get(s.i.kind).use(s.w, s.i, a); return lastDialog(s, a); };
const lastDialog = (s: Scene, a: Actor) => { s.log.push(...s.w.drain()); return ([...s.log].reverse().find((e) => e.type === 'dialog' && e.playerId === a.id) as any)?.dialog ?? null; };
const pick = (s: Scene, a: Actor, d: DialogSpec, option: string) => { s.w.command(a.id, { cmd: 'dialog', dialogId: d.id, option }); };
const choose = (s: Scene, a: Actor, option: string) => { const d = use(s, a)!; expect(d.options.map((o) => o.id)).toContain(option); pick(s, a, d, option); s.log.push(...s.w.drain()); };
const boons = (w: World, a: Actor) => (w.state.run.boons[a.id] ?? []).reduce((n, b) => n + b.rank, 0);
/** Nimmt die angebotene Segenauswahl an und liefert die Zahl gewonnener Ränge. */
function takeBoon(s: Scene, a: Actor): number { const d = lastDialog(s, a); if (d?.kind !== 'boon') return 0; const n = boons(s.w, a); pick(s, a, d, d.options[0]!.id); return boons(s.w, a) - n; }
const res = (s: Scene, a: Actor, r: string) => (s.w.lootOf(a.id).resources as any)[r] ?? 0;
const fxOf = (a: Actor, id: string) => ((a.mem.runFx ?? []) as { id: string; value: number }[]).filter((e) => e.id === id).reduce((n, e) => n + e.value, 0);
const snap = ({ w }: Scene) => JSON.stringify([w.players.map((a) => [a.hp, a.potions, a.stats, a.mem.runFx, a.statuses]), w.state.run.loot, w.state.run.boons, w.state.interactables, w.state.actors.length, w.state.pickups.length, w.state.run.discovered]);
/** Kämpft jeden Kampf im Raum zu Ende (Treffer von außen, die Regie läuft echt mit). */
function win(s: Scene, max = 90) { s.log.length = 0; for (let t = 0; t < max * 60 && !calm(s.w, s.i.roomId); t++) { for (const a of s.w.state.actors) if (a.team === 'foes' && !a.dead) s.w.damage(s.p, a, { amount: 1e6, flat: true, element: 'physical', secondary: true }); for (const a of [s.p, s.q]) a.hp = a.stats.maxHp; s.w.step(); s.log.push(...s.w.drain()); } expect(calm(s.w, s.i.roomId)).toBe(true); }
const step = (s: Scene, sec: number, each?: () => void) => { for (let t = 0; t < sec * 60; t++) { each?.(); s.w.step(); s.log.push(...s.w.drain()); } };
const chests = (w: World, i: Interactable) => w.state.interactables.filter((o) => o.kind === 'chest' && o.roomId === i.roomId).map((o) => o.data.tier);
const words = (t: string) => t.split(/\s+/).filter((x) => /\p{L}|\d/u.test(x)).length;

const TALKS = allEvents().filter((e) => e.choose).map((e) => e.id);

// ------------------------------------------------------------ Karten
describe('Ereignisse in der Karte', () => {
  it('gibt jeder Region mindestens sechs Ereignisse und zwei Händler zur Wahl', () => { expect(allEvents().length).toBeGreaterThanOrEqual(14); for (const r of EXPEDITION_REGIONS) { const l = allEvents().filter((e) => !e.regions || e.regions.includes(r)); expect(l.filter((e) => e.room === 'event').length).toBeGreaterThanOrEqual(6); expect(l.filter((e) => e.room === 'merchant').length).toBe(2); } });
  it('hat drei an Regionen gebundene Ereignisse und alle kommen vor', () => { expect(allEvents().filter((e) => e.regions).length).toBeGreaterThanOrEqual(3); for (const e of allEvents()) expect(() => where(e.id)).not.toThrow(); }, 60000);
  it.each(EXPEDITION_REGIONS)('platziert in %s sichtbar, erreichbar, genau ein Händler', (region) => {
    let hidden = 0; // räumt der Generator Hindernisse vor fremden Zielen, kann es selten auch den Körper eines Ereignisses treffen
    for (const m of mapsOf(region)) {
      const seen = flood(walkMask(m, 0.55), m.w, m.spawn.x, m.spawn.z), rooms = m.rooms.filter((r) => r.type === 'event' || r.type === 'merchant'), ids = rooms.map((r) => r.tags.find((t) => t.startsWith('event:'))!.slice(6)), at = `${region} ${m.seed}`;
      expect(m.rooms.filter((r) => r.type === 'merchant').length, at).toBe(1); expect(new Set(ids).size).toBe(ids.length);
      ids.forEach((id, k) => {
        const own = m.interactables.filter((i) => i.data.event === id), i = main(own, id)!, e = eventDef(id)!; expect(own.length, `${at} ${id}`).toBe(id === 'lost_soul' ? 2 : 1); expect(!e.regions || e.regions.includes(region)).toBe(true); expect(i.prompt.length).toBeGreaterThan(5); expect(i.roomId).toBe(rooms[k]!.id);
        for (const o of own) { expect(reached(seen, m.w, o.x, o.z, o.radius + 1.3), `${at} ${id} erreichbar`).toBe(true); if (o.kind === 'event' && !m.props.some((p) => Math.hypot(p.x - o.x, p.z - o.z) < 0.2)) hidden++; expect(JSON.parse(JSON.stringify(o.data))).toEqual(o.data); }
      });
    }
    expect(hidden).toBeLessThanOrEqual(1);
  }, 60000);
});

// ------------------------------------------------------------ Gemeinsame Regeln aller Dialoge
describe.each(TALKS)('Dialog %s', (id) => {
  it('ist kurz, nennt Preis und Wirkung und lässt sich ablehnen', () => { const s = scene(id), d = use(s, s.p)!; expect(d, id).not.toBeNull(); expect(words(d.text)).toBeLessThanOrEqual(50); expect(d.options.length).toBeGreaterThan(1); expect(d.options.at(-1)!.id).toBe('close'); for (const o of d.options) { expect(o.label.length).toBeGreaterThan(2); expect(o.desc!.length).toBeGreaterThan(10); expect(words(o.desc!)).toBeLessThanOrEqual(40); } });
  it('bleibt bei Ablehnung, unbekannter Antwort, Tod und Entfernung folgenlos', () => {
    const s = scene(id), d = use(s, s.p)!, first = d.options.find((o) => o.id !== 'close' && !o.disabled)!.id, ev = eventDef(id)!, before = snap(s);
    pick(s, s.p, d, 'close'); expect(snap(s)).toBe(before); ev.choose!(s.w, s.p.id, 'unsinn', s.i); ev.choose!(s.w, s.p.id, 'close', s.i); ev.choose!(s.w, 999, first, s.i); expect(snap(s)).toBe(before);
    s.p.downed = true; ev.choose!(s.w, s.p.id, first, s.i); s.p.downed = false; expect(snap(s)).toBe(before); const x = s.p.x; s.p.x += 30; ev.choose!(s.w, s.p.id, first, s.i); s.p.x = x; expect(snap(s)).toBe(before);
    s.i.state = 2; const used = snap(s); ev.choose!(s.w, s.p.id, first, s.i); expect(snap(s)).toBe(used);
  });
  it('prüft Preise nach dem Dialog erneut', () => {
    const s = scene(id), d = use(s, s.p)!; Object.assign(s.w.lootOf(s.p.id).resources, { gold: 0, essence: 0 }); s.w.lootOf(s.p.id).xp = 0; s.p.potions = 0; s.p.hp = 1; const l = d.options.filter((o) => /(Gold[ .]|1 Trank\.|Tränke her|deines Lebens\.|% der Erfahrung|Preis: 5 Seelenessenz)/.test(o.desc!) && /^(Preis|Lege|Du allein: Gib)/.test(o.desc!)), before = snap(s);
    for (const o of l) { eventDef(id)!.choose!(s.w, s.p.id, o.id, s.i); expect(snap(s), `${id} ${o.id}`).toBe(before); } expect(s.p.hp).toBe(1);
  });
  it('tötet nie und löst kein Angebot doppelt ein', () => {
    const list = use(scene(id), scene(id).p) ?? use(...((s) => [s, s.p] as const)(scene(id)))!; for (const o of list.options.filter((v) => v.id !== 'close' && !v.disabled)) {
      if (id === 'bone_dice') continue; const s = scene(id), d1 = use(s, s.p)!, d2 = use(s, s.p)!; pick(s, s.p, d1, o.id); expect(s.p.hp).toBeGreaterThan(0); const after = snap(s); pick(s, s.p, d2, o.id); pick(s, s.p, d1, o.id); expect(snap(s), `${id} ${o.id}`).toBe(after);
    }
  });
  it('ist während eines Kampfs gesperrt', () => { const s = scene(id); s.w.mem.fights = [{ roomId: s.i.roomId, done: false, ids: [], waves: [[]], wave: 1 }]; expect(InteractableHandlers.get(s.i.kind).canUse!(s.w, s.i, s.p)).toBe(false); const d = eventDef(id)!, b = snap(s); d.use(s.w, s.i, s.p); const o = lastDialog(s, s.p)!.options[0]!.id; d.choose!(s.w, s.p.id, o, s.i); expect(snap(s)).toBe(b); });
});

// ------------------------------------------------------------ Händler
describe('Händler', () => {
  it('ohne Gesicht: jede Ware kostet und wirkt, je Spieler einmal', () => {
    const seen = new Set<string>(); for (let n = 0; n < 60 && seen.size < 8; n++) {
      const s = scene('faceless_merchant'); for (let k = 0; k < n; k++) s.w.rng.next(); const goods = use(s, s.p)!.options.filter((o) => o.id !== 'close').map((o) => o.id); expect(goods.length).toBe(4);
      for (const g of goods) { const xp = s.w.lootOf(s.p.id).xp, b = snap(s); choose(s, s.p, g); expect(snap(s), g).not.toBe(b); seen.add(g);
        if (g === 'years') { expect(fxOf(s.p, 'w_frail')).toBeCloseTo(0.08); expect(takeBoon(s, s.p)).toBe(1); } if (g === 'friend') { expect(s.w.lootOf(s.p.id).xp).toBe(xp - Math.round(xp * 0.45)); expect(takeBoon(s, s.p)).toBe(2); } if (g === 'home') expect(fxOf(s.p, 'w_vigor')).toBeCloseTo(0.08); if (g === 'skin') expect(res(s, s.p, 'shards')).toBe(3); if (g === 'eye') expect(fxOf(s.p, 'w_focus')).toBeCloseTo(0.06); if (g === 'breath') expect(fxOf(s.p, 'w_swift')).toBeCloseTo(0.1); if (g === 'clock') expect(fxOf(s.p, 'w_haste')).toBeCloseTo(0.08); }
      expect(use(s, s.p)!.options.filter((o) => o.id !== 'close').every((o) => o.disabled)).toBe(true); expect(use(s, s.q)!.options.some((o) => !o.disabled)).toBe(true);
    } expect(seen.size).toBe(8);
  });
  it('Stand: zahlen je Spieler, stehlen mit Risiko', () => {
    const s = scene('honest_stall'), g = res(s, s.p, 'gold'); choose(s, s.p, 'salve'); expect([s.p.potions, res(s, s.p, 'gold')]).toEqual([4, g - 40]); choose(s, s.p, 'patch'); choose(s, s.p, 'whetstone'); expect(fxOf(s.p, 'w_might')).toBeCloseTo(0.08); expect(fxOf(s.p, 'w_ward')).toBeCloseTo(0.12); expect(s.i.state).toBe(0); choose(s, s.q, 'steal'); expect(s.q.potions).toBe(4); expect(s.i.state).toBe(2);
    let caught = 0; for (let n = 0; n < 30; n++) { const t = scene('honest_stall'); for (let k = 0; k < n; k++) t.w.rng.next(); choose(t, t.p, 'steal'); expect(res(t, t.p, 'gold')).toBe(1000); if (!calm(t.w, t.i.roomId)) { caught++; expect(t.w.state.actors.some((a) => a.elite.length)).toBe(true); } } expect(caught).toBeGreaterThan(6); expect(caught).toBeLessThan(24);
  }, 60000);
});

// ------------------------------------------------------------ Seele
describe('Verlorene Seele', () => {
  it('folgt ihrem Führer zum Grab, wird gewittert und dankt beiden', () => {
    const s = scene('lost_soul'), g = s.w.state.interactables.find((o) => o.data.grave)!, room = roomById(s.w, g.roomId)!; expect(['start', 'camp']).toContain(room.type); expect(g.prompt).toBe(''); choose(s, s.p, 'guide'); expect(s.i.state).toBe(1);
    const from = { x: s.i.x, z: s.i.z }, d = Math.hypot(g.x - from.x, g.z - from.z); let foes = 0;
    for (let t = 0; t < 60 * 60 && s.i.state === 1; t++) { const k = Math.min(1, (t / 60) * 5 / d); s.p.x = from.x + (g.x - from.x) * k; s.p.z = from.z + (g.z - from.z) * k; s.p.hp = s.p.stats.maxHp; s.w.step(); s.log.push(...s.w.drain()); foes = Math.max(foes, s.w.state.actors.filter((a) => a.defId === 'shadeling').length); if (k < 0.95) expect(Math.hypot(s.i.x - s.p.x, s.i.z - s.p.z)).toBeLessThan(14); }
    expect([s.i.state, g.state]).toEqual([2, 2]); expect(foes).toBeGreaterThan(0); expect(takeBoon(s, s.p)).toBe(1); expect(takeBoon(s, s.q)).toBe(1); expect(s.log.some((e) => e.type === 'story' && e.flag === 'event_soul_home')).toBe(true);
  });
  it('findet einen neuen Führer, wenn der erste fällt', () => { const s = scene('lost_soul'); choose(s, s.p, 'guide'); s.p.downed = true; step(s, 0.1); expect(s.i.data.follow).toBe(s.q.id); });
  it('gibt ihre Kraft gegen einen Fluch', () => { const s = scene('lost_soul'); choose(s, s.p, 'take'); expect(fxOf(s.p, 'w_might')).toBeCloseTo(0.15); expect(fxOf(s.p, 'w_frail')).toBeCloseTo(0.1); expect(fxOf(s.q, 'w_frail')).toBe(0); for (const a of [s.p, s.q]) expect(s.w.state.pickups.some((o) => o.ownerId === a.id && o.resource === 'essence')).toBe(true); expect(s.i.state).toBe(2); });
});

// ------------------------------------------------------------ Prüfungen
describe('Prüfungen', () => {
  it('Blutaltar steigert den Lohn über drei Runden', () => {
    const s = scene('blood_altar'); expect(roomById(s.w, s.i.roomId)!.tags).toContain('lock'); const hp = s.p.hp; choose(s, s.p, 'begin'); expect(s.p.hp).toBeCloseTo(hp - s.p.stats.maxHp * 0.12, 0); expect(fightIn(s.w, s.i.roomId)).toBeTruthy(); step(s, 0.5); expect(s.w.state.gates.some((g) => g.roomId === s.i.roomId && g.closed)).toBe(true);
    win(s); expect(s.w.state.gates.some((g) => g.roomId === s.i.roomId && g.closed)).toBe(false); expect(s.i.data.round).toBe(1); expect(chests(s.w, s.i)).toEqual([]); const d = lastDialog(s, s.p)!; pick(s, s.p, d, 'close'); expect(s.i.state).toBe(1); choose(s, s.q, 'more'); win(s); expect(s.i.data.round).toBe(2); choose(s, s.p, 'more'); win(s); expect(chests(s.w, s.i)).toEqual([3]); expect(takeBoon(s, s.p)).toBe(2); expect(takeBoon(s, s.q)).toBe(2); expect(s.i.state).toBe(2);
  });
  it('Blutaltar zahlt nach einer Runde aus, genau einmal', () => { const s = scene('blood_altar'); choose(s, s.p, 'begin'); win(s); const d = use(s, s.p)!, e = use(s, s.q)!; pick(s, s.p, d, 'take'); pick(s, s.q, e, 'take'); expect(chests(s.w, s.i)).toEqual([1]); expect(s.i.state).toBe(2); });
  it('Bote: Kampf bringt Truhe, Gold erspart ihn; beide erhalten einen Trank', () => {
    const s = scene('caged_messenger'); choose(s, s.p, 'break'); expect(s.i.state).toBe(1); expect(s.p.potions).toBe(3); win(s); expect([s.p.potions, s.q.potions, s.i.state]).toEqual([4, 4, 2]); expect(chests(s.w, s.i)).toEqual([2]); for (const r of s.w.map.rooms) if (r.type === 'secret') expect(s.w.state.run.discovered).toContain(r.id);
    const t = scene('caged_messenger'); choose(t, t.q, 'bribe'); expect(calm(t.w, t.i.roomId)).toBe(true); expect([res(t, t.q, 'gold'), t.p.potions, t.i.state]).toEqual([930, 4, 2]); expect(chests(t.w, t.i)).toEqual([]);
  });
  it('Spiegel: je Spieler ein Schatten als Elite, Sieg stärkt beide', () => {
    for (const n of [1, 2]) { const s = scene('empty_mirror', n); choose(s, s.p, 'face'); const f = s.w.state.actors.filter((a) => a.defId === 'shadow_hunter'); expect(f.length).toBe(n); expect(f.every((a) => a.elite.length > 0 && a.name.startsWith('Schatten von'))).toBe(true); win(s); expect(fxOf(s.p, 'w_might')).toBeCloseTo(0.1); expect(fxOf(s.q, 'w_might')).toBeCloseTo(0.1); expect(chests(s.w, s.i)).toEqual([2]); expect(s.i.state).toBe(2); }
    const t = scene('empty_mirror'); choose(t, t.p, 'smash'); expect([fxOf(t.p, 'w_brittle'), fxOf(t.q, 'w_brittle')]).toEqual([0.08, 0]); expect(t.w.state.pickups.filter((o) => o.resource === 'shards').length).toBeGreaterThanOrEqual(2);
  });
  const holdRift = (n: number) => { const s = scene('open_rift', n); let sec = 0, most = 0; const each = () => { for (const a of new Set([s.p, s.q])) { a.hp = a.stats.maxHp; put(s.w, a, s.i.x + (a === s.p ? 1.5 : -1.5), s.i.z); input(s.w, a.id, { buttons: BTN.interact }); } }; while (s.i.state !== 2 && sec < 60) { step(s, 0.5, each); sec += 0.5; most = Math.max(most, s.w.state.actors.filter((a) => a.defId === 'shadeling' && !a.dead).length); } return { s, sec, most }; };
  it('Riss: halten unter Druck, zu zweit schneller, Beute für beide', () => {
    const one = holdRift(1), two = holdRift(2); expect(one.s.i.state).toBe(2); expect(one.sec).toBeGreaterThan(12); expect(two.s.i.state).toBe(2); expect(two.sec).toBeLessThan(one.sec); expect(one.most).toBeGreaterThan(1); expect(one.most).toBeLessThanOrEqual(9); expect(two.s.w.state.actors.filter((a) => a.team === 'foes' && !a.dead).length).toBe(0); for (const a of [two.s.p, two.s.q]) expect(two.s.w.state.pickups.some((o) => o.ownerId === a.id) || res(two.s, a, 'gold') > 1000).toBe(true);
  }, 30000);
  it('Riss: Loslassen kostet wenig, Weglaufen setzt zurück', () => { const s = scene('open_rift', 1), stay = () => { s.p.hp = s.p.stats.maxHp; put(s.w, s.p, s.i.x + 1.5, s.i.z); }; input(s.w, s.p.id, { buttons: BTN.interact }); step(s, 3, stay); const at = s.i.progress; expect(at).toBeGreaterThan(0.1); input(s.w, s.p.id, {}); step(s, 1, stay); expect(s.i.progress).toBeGreaterThan(at - 0.25); put(s.w, s.p, s.w.map.spawn.x, s.w.map.spawn.z); step(s, 7, () => { s.p.hp = s.p.stats.maxHp; }); expect([s.i.state, s.i.progress]).toEqual([0, 0]); });
});

// ------------------------------------------------------------ Stille Entscheidungen
describe('Preise und Wetten', () => {
  it('verfluchter Schrein: genannter Nachteil, Segen mit Zusatzrang, je Spieler einmal', () => {
    const s = scene('cursed_shrine'); choose(s, s.p, 'bane0'); expect(s.p.mem.runFx.length).toBe(1); expect(takeBoon(s, s.p)).toBe(2); s.log.length = 0; expect(use(s, s.p)).toBeNull(); expect(s.i.state).toBe(0); choose(s, s.q, 'gold'); expect(res(s, s.q, 'gold')).toBe(920); expect(s.q.mem.runFx ?? []).toEqual([]); expect(takeBoon(s, s.q)).toBe(1); expect(s.i.state).toBe(2); const t = scene('cursed_shrine'); choose(t, t.p, 'bane1'); expect(t.p.mem.runFx[0].id).not.toBe(s.p.mem.runFx[0].id);
  });
  it('Seelenwaage: vier Tauschgeschäfte, eines je Spieler', () => {
    let s = scene('soul_scales'); choose(s, s.p, 'potion'); expect(s.p.potions).toBe(2); expect(takeBoon(s, s.p)).toBe(1); choose(s, s.q, 'life'); expect(res(s, s.q, 'essence')).toBe(32); expect(fxOf(s.q, 'w_frail')).toBeCloseTo(0.1); expect(s.i.state).toBe(2);
    s = scene('soul_scales'); choose(s, s.p, 'gold'); expect(res(s, s.p, 'gold')).toBe(940); expect(fxOf(s.p, 'w_ward')).toBeCloseTo(0.1); choose(s, s.q, 'memory'); expect(s.w.lootOf(s.q.id).xp).toBe(750); expect(fxOf(s.q, 'w_haste')).toBeCloseTo(0.08);
  });
  it('Obelisk: eine richtige Antwort je Rätsel, falsche kosten Blut und rufen Schattlinge', () => {
    let right = 0, wrong = 0; for (const id of ['a0', 'a1', 'a2']) { const s = scene('whisper_obelisk'), hp = s.p.hp; choose(s, s.p, id); if (s.p.hp === hp) { right++; expect(takeBoon(s, s.p)).toBe(1); } else { wrong++; expect(s.p.hp).toBeCloseTo(hp - s.p.stats.maxHp * 0.12, 0); expect(s.w.state.actors.filter((a) => a.defId === 'shadeling').length).toBe(3); } s.log.length = 0; expect(use(s, s.p)).toBeNull(); expect(use(s, s.q)).not.toBeNull(); }
    expect([right, wrong]).toEqual([1, 2]); const t = scene('whisper_obelisk'); t.p.hp = 2; for (const id of ['a0', 'a1', 'a2']) eventDef('whisper_obelisk')!.choose!(t.w, t.p.id, id, t.i); expect(t.p.hp).toBeGreaterThanOrEqual(1);
  });
  it('Totenwürfel: Chancen stimmen mit dem Text überein, drei Würfe je Spieler', () => {
    const s = scene('bone_dice'), ev = eventDef('bone_dice')!; for (const [bet, stake, win, p] of [['even', 30, 60, 0.5], ['long', 40, 160, 0.28]] as const) { let won = 0; for (let k = 0; k < 600; k++) { s.w.mem.events = {}; s.i.state = 0; const g = res(s, s.p, 'gold'); ev.choose!(s.w, s.p.id, bet, s.i); const d = res(s, s.p, 'gold') - g; if (d > 0) { won++; expect(d).toBe(win - stake); } else expect(d).toBe(-stake); s.w.lootOf(s.p.id).resources.gold = 1000; } expect(won / 600).toBeGreaterThan(p - 0.07); expect(won / 600).toBeLessThan(p + 0.07); }
    const t = scene('bone_dice'); for (let k = 0; k < 3; k++) choose(t, t.p, 'even'); t.log.length = 0; expect(use(t, t.p)).toBeNull(); expect(t.i.state).toBe(0); const f = scene('bone_dice'); choose(f, f.p, 'soul'); expect(takeBoon(f, f.p) + (fxOf(f.p, 'w_frail') > 0 ? 1 : 0)).toBe(1);
  });
  it('Brunnen: drei Wünsche, einer wirkt für beide', () => {
    let s = scene('bottomless_well'); choose(s, s.p, 'gold'); expect([res(s, s.p, 'gold'), fxOf(s.p, 'w_might')]).toEqual([945, 0.08]); choose(s, s.q, 'potion'); expect([s.q.potions, fxOf(s.q, 'w_haste'), s.i.state]).toEqual([2, 0.08, 2]);
    s = scene('bottomless_well'); s.q.hp = 5; choose(s, s.p, 'memory'); expect(s.q.hp).toBe(s.q.stats.maxHp); expect(fxOf(s.q, 'w_soul')).toBeCloseTo(0.1); expect([s.w.lootOf(s.p.id).xp, s.w.lootOf(s.q.id).xp]).toEqual([800, 1000]);
  });
});

// ------------------------------------------------------------ Rast und Wege
describe('Rast, Wache, Irrlicht', () => {
  it('Karawane: genau eine Sache je Spieler', () => {
    let s = scene('caravan_rest'); choose(s, s.p, 'eat'); expect([fxOf(s.p, 'w_vigor'), res(s, s.p, 'gold')]).toEqual([0.1, 970]); s.log.length = 0; expect(use(s, s.p)).toBeNull(); choose(s, s.q, 'whet'); expect(fxOf(s.q, 'w_focus')).toBeCloseTo(0.05); expect(s.i.state).toBe(2);
    s = scene('caravan_rest'); choose(s, s.p, 'read'); expect(s.w.lootOf(s.p.id).xp).toBe(1080); runEffect(s.w, s.q, 'w_weary', 0.2); s.q.hp = 3; choose(s, s.q, 'sleep'); expect(s.q.hp).toBe(s.q.stats.maxHp); expect(fxOf(s.q, 'w_weary')).toBe(0);
    let raids = 0; for (let n = 0; n < 40; n++) { const t = scene('caravan_rest', 1); for (let k = 0; k < n; k++) t.w.rng.next(); choose(t, t.p, 'sleep'); if (!calm(t.w, t.i.roomId)) raids++; } expect(raids).toBeGreaterThan(4); expect(raids).toBeLessThan(22);
  }, 60000);
  it('Gedenkfeuer: Wache gelingt nur gemeinsam und ohne Waffe', () => {
    const s = scene('memorial_fire'), near = (a: Actor) => put(s.w, a, s.i.x + 1.8, s.i.z); choose(s, s.p, 'vigil'); near(s.p); near(s.q); step(s, 5); expect(s.i.state).toBe(1); put(s.w, s.q, s.i.x + 40, s.i.z); step(s, 0.1); expect(s.i.state).toBe(0); expect(s.i.prompt).not.toBe('');
    near(s.q); near(s.p); choose(s, s.q, 'vigil'); step(s, 1); input(s.w, s.p.id, { buttons: BTN.attack, aimX: s.p.x + 3, aimZ: s.p.z }); step(s, 0.2); expect(s.i.state).toBe(0); input(s.w, s.p.id, {}); step(s, 2); near(s.p); near(s.q); choose(s, s.q, 'vigil'); s.log.length = 0; step(s, 15); expect(s.i.state).toBe(2); expect(takeBoon(s, s.p)).toBe(1); expect(takeBoon(s, s.q)).toBe(1);
  });
  it('Gedenkfeuer: verbrennt Lasten gegen Essenz', () => { const s = scene('memorial_fire'); expect(use(s, s.p)!.options.find((o) => o.id === 'burden')!.disabled).toBe(true); runEffect(s.w, s.p, 'w_frail', 0.2); runEffect(s.w, s.p, 'w_might', 0.1); choose(s, s.p, 'burden'); expect([fxOf(s.p, 'w_frail'), fxOf(s.p, 'w_might'), res(s, s.p, 'essence'), s.i.state]).toEqual([0, 0.1, 15, 0]); });
  const chase = (skill: number) => { const s = scene('will_o_wisp'); InteractableHandlers.get(s.i.kind).use(s.w, s.i, s.p); expect(s.i.state).toBe(1); const r = roomById(s.w, s.i.roomId)!; for (let t = 0; t < 20 * 60 && s.i.state === 1; t++) { if (s.i.data.caught < skill) { const d = Math.hypot(s.i.x - s.p.x, s.i.z - s.p.z), v = Math.min(d, 5 / 60); s.p.x += ((s.i.x - s.p.x) / (d || 1)) * v; s.p.z += ((s.i.z - s.p.z) / (d || 1)) * v; } else { s.p.x = s.p.px = s.w.map.spawn.x; s.p.z = s.p.pz = s.w.map.spawn.z; } s.q.x = s.w.map.spawn.x; s.q.z = s.w.map.spawn.z; s.w.step(); s.log.push(...s.w.drain()); expect(Math.hypot(s.i.x - r.x, s.i.z - r.z)).toBeLessThan(r.r); } expect(s.i.state).toBe(2); return s; };
  it('Irrlicht: fünf Fänge bringen beiden einen Segen, wenige führen in die Irre', () => { const s = chase(9); expect(s.i.data.caught).toBe(5); expect(takeBoon(s, s.p)).toBe(1); expect(takeBoon(s, s.q)).toBe(1); const m = chase(3); expect(m.w.state.pickups.some((o) => o.resource === 'essence')).toBe(true); expect(m.w.state.actors.length).toBe(2); expect(chase(1).w.state.actors.filter((a) => a.defId === 'shadeling').length).toBe(4); });
});

// ------------------------------------------------------------ Regionen
describe('Regionale Ereignisse', () => {
  const clear = (s: Scene, n = 1) => { for (const r of s.w.map.rooms.filter((o) => o.type === 'combat' && !s.w.state.run.cleared.includes(o.id)).slice(0, n)) s.w.state.run.cleared.push(r.id); };
  it('Schwurstein: gehalten lohnt, gebrochen kostet', () => {
    const s = scene('oathstone'); choose(s, s.p, 'thirst'); choose(s, s.q, 'thirst'); expect(s.i.state).toBe(0); clear(s); step(s, 0.1); expect(boons(s.w, s.p)).toBe(0); s.q.potions--; step(s, 0.1); expect(fxOf(s.q, 'w_brittle')).toBeCloseTo(0.08); clear(s); step(s, 0.1); expect(s.p.potions).toBe(4); expect(takeBoon(s, s.p)).toBe(1); expect(takeBoon(s, s.q)).toBe(0); expect(s.i.state).toBe(2);
    const t = scene('oathstone'); choose(t, t.p, 'stand'); choose(t, t.q, 'haste'); t.w.lootOf(t.p.id).downs++; clear(t); step(t, 0.1); expect(fxOf(t.p, 'w_brittle')).toBeCloseTo(0.08); expect(takeBoon(t, t.q)).toBe(2); const u = scene('oathstone', 1); choose(u, u.p, 'haste'); u.w.state.time += 121; step(u, 0.1); expect(fxOf(u.p, 'w_brittle')).toBeCloseTo(0.08); expect(u.i.state).toBe(2);
  });
  it('Flutbecken: drei Tiefen mit steigendem Preis', () => { const s = scene('tide_basin'); let hp = s.p.hp; for (const [k, cost, pearls] of [[0, 0.08, 2], [1, 0.14, 6], [2, 0.2, 12]] as const) { choose(s, s.p, `dive${k}`); expect(s.p.hp).toBeCloseTo(hp - s.p.stats.maxHp * cost, 0); hp = s.p.hp; expect(res(s, s.p, 'tidepearl')).toBe(pearls); } expect(takeBoon(s, s.p)).toBe(1); s.log.length = 0; expect(use(s, s.p)).toBeNull(); s.q.hp = 5; expect(use(s, s.q)!.options[0]!.disabled).toBe(true); });
  it('Kettenglied: ziehen verbrennt, tötet nicht und stärkt beide; löschen kostet einen Trank', () => {
    const pull = (n: number) => { const s = scene('glowing_link', n); choose(s, s.p, 'pull'); let sec = 0; const hp = s.p.hp; for (const a of [s.p, s.q]) input(s.w, a.id, { buttons: BTN.interact }); while (s.i.state !== 2 && sec < 20) { step(s, 0.25); sec += 0.25; } expect(s.i.state).toBe(2); expect(s.p.hp).toBeLessThan(hp); expect(s.p.hp).toBeGreaterThan(s.p.stats.maxHp * 0.09); expect(fxOf(s.q, 'w_might')).toBeCloseTo(0.1); return sec; }; const one = pull(1); expect(one).toBeGreaterThan(7); expect(pull(2)).toBeLessThan(one * 0.7);
    const t = scene('glowing_link', 1); t.p.hp = t.p.stats.maxHp * 0.2; choose(t, t.p, 'pull'); input(t.w, t.p.id, { buttons: BTN.interact }); step(t, 10); expect(t.i.state).toBe(2); expect(t.p.hp).toBeGreaterThan(t.p.stats.maxHp * 0.08); const u = scene('glowing_link'); choose(u, u.p, 'quench'); expect([u.p.potions, u.q.potions, fxOf(u.q, 'w_ward'), u.i.state]).toEqual([2, 3, 0.12, 2]);
  });
  it('Echo: halten, loslassen oder beieinander stehen', () => {
    const s = scene('echo_of_two'); choose(s, s.p, 'hold'); expect([fxOf(s.p, 'w_ward'), fxOf(s.p, 'w_weary')]).toEqual([0.18, 0.2]); choose(s, s.q, 'release'); expect(s.q.potions).toBe(0); expect(takeBoon(s, s.q)).toBe(2); expect(s.i.state).toBe(2);
    const t = scene('echo_of_two'); t.q.x += 40; expect(use(t, t.p)!.options.find((o) => o.id === 'together')!.disabled).toBe(true); t.q.x -= 40; t.q.hp = 9; choose(t, t.p, 'together'); expect(t.q.hp).toBe(t.q.stats.maxHp); expect(fxOf(t.q, 'w_vigor')).toBeCloseTo(0.1); expect(t.i.state).toBe(2);
  });
});

it('läuft mit gleichem Startwert gleich ab', () => { const go = () => { const s = scene('blood_altar'); choose(s, s.p, 'begin'); run(s.w, 4); return JSON.stringify(s.w.state.actors.map((a) => [a.defId, a.x, a.z, a.hp])); }; expect(go()).toBe(go()); });
