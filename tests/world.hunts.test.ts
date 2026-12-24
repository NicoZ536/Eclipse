/** Jagd und Aufträge vom Brett: erreichbar, gewinnbar, scheiterbar, und ohne Wahl bleibt alles beim Alten. */
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { CAPTAIN_IDS, type CaptainId } from '../src/contracts/ids';
import type { Actor, BoardPick } from '../src/contracts/sim';
import { CAPTAINS, boardTier, linkFlag } from '../src/data/hunts/captains';
import { JOBS, boardPick, jobFlag, jobOpen } from '../src/data/hunts/jobs';
import { HUNT } from '../src/data/stages';
import { NPCS } from '../src/data/npcs';
import { HUNT_TALKS } from '../src/data/npcs/hunts';
import { EXPEDITION_REGIONS } from '../src/contracts/ids';
import { World } from '../src/sim/World';
import { InteractableHandlers } from '../src/sim/registry';
import { distances } from '../src/sim/world/gen/plan';
import { generateLevel } from '../src/sim/world/generator';
import { setupFor } from './helpers';

const BUILD = { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 };
function start(region: string, seed: number, picks: BoardPick[], story: string[] = []) {
  const spec = { regionId: region as never, seed, difficulty: 'wanderer' as const, buildings: BUILD }, w = new World(spec, generateLevel(spec)); w.mem.huntTest = true;
  const ps = picks.map((board, k) => w.addPlayer({ ...setupFor(k % 2 ? 'arcanist' : 'guardian', { story }), level: 20, board }));
  for (const p of ps) { p.stats.maxHp = p.hp = 1e7; }
  return { w, ps };
}
const run = (w: World, s: number) => { for (let i = 0; i < s * 60; i++) { w.step(1 / 60); } };
const put = (ps: Actor[], x: number, z: number, w: World) => ps.forEach((p) => { const q = w.freeSpot(x, z, p.radius); p.x = p.px = q.x; p.z = p.pz = q.z; });
const slay = (w: World, by: Actor) => { for (const a of w.state.actors.filter((b) => b.team === 'foes' && !b.dead)) { w.clearStatus(a, 'invulnerable'); w.damage(by, a, { amount: 1e9, flat: true, element: 'arcane' }); } };
const read = (w: World, p: Actor) => { for (const t of w.state.interactables.filter((i) => i.kind === 'hunt_track' && i.state === 0)) InteractableHandlers.get('hunt_track').use(w, t, p); };

describe('Jagd', () => {
  it('jeder Hauptmann findet auf zwölf Karten Platz für Spuren, Lager und Versteck', () => {
    for (const id of CAPTAIN_IDS) for (let s = 1; s <= 12; s++) {
      const { w } = start(CAPTAINS[id].region, s * 13, [{ hunt: id }]); run(w, 3); const h = w.mem.hunt; expect(w.state.run.hunt, `${id} ${s}`).toMatchObject({ id, step: 'tracks' });
      expect(new Set([h.camp, h.hide]).size).toBe(2); expect(w.state.interactables.filter((i) => i.kind === 'hunt_track').length).toBe(2); expect(w.state.interactables.filter((i) => i.kind === 'hunt_camp').length).toBe(1);
      for (const i of w.state.interactables.filter((q) => q.kind.startsWith('hunt_'))) expect(w.room(i.x, i.z), `${id} ${s} ${i.kind}`).toBe(i.roomId);
    }
  }, 120000);
  it('die zweite Spur liegt vor dem Lager und nicht dahinter: der nächste Raum, den man ohne das Lager erreicht', () => {
    for (const id of CAPTAIN_IDS) for (let s = 1; s <= 12; s++) {
      const { w } = start(CAPTAINS[id].region, s * 13, [{ hunt: id }]); run(w, 3); const h = w.mem.hunt, R = w.map.rooms, seen = new Set(R.filter((r) => r.type === 'start').map((r) => r.id)); for (const k of seen) for (const n of R[k]!.links) if (n !== h.camp) seen.add(n);
      const d = distances(R, h.camp), [one, two] = h.trail as number[]; for (const k of h.trail) expect(seen.has(k), `${id} ${s}: Spur in ${k} hinter dem Lager ${h.camp}`).toBe(true);
      expect(one).not.toBe(two); /* ein Raum weiter, höchstens ein Umweg über das Versteck oder einen verschlossenen Ort */ expect(d[two!]!, `${id} ${s}`).toBeLessThan(135); const from = distances(R, one!); expect(from[h.camp]! + d[two!]!, `${id} ${s}: kürzester Weg führt durchs Lager`).toBeGreaterThan(from[two!]! + 1);
    }
  }, 120000);
  it('Jorids Rat kommt erst nach der zweiten Spur, und ohne Spuren kurz nach dem Auftritt des Hauptmanns', () => {
    const said = (w: World, s: number) => { let t = -1; for (let i = 0; i < s * 60; i++) { w.step(); if (w.drain().some((e) => e.type === 'toast' && e.text === CAPTAINS.cap_shield.habit) && t < 0) t = i / 60; } return t; };
    const a = start('valtheris', 26, [{ hunt: 'cap_shield' }]); run(a.w, 3); a.w.drain(); read(a.w, a.ps[0]!); const late = said(a.w, 8); expect(late).toBeGreaterThan(3.5); expect(late).toBeLessThan(6);
    const b = start('valtheris', 26, [{ hunt: 'cap_shield' }]); run(b.w, 3); b.w.drain(); const c = b.w.map.rooms.find((r) => r.id === b.w.mem.hunt.camp)!; expect(said(b.w, 6)).toBe(-1); put(b.ps, c.x, c.z, b.w); const met = said(b.w, 10); expect(met).toBeGreaterThan(1.5); expect(met).toBeLessThan(5);
  });
  it('ein Hauptmann hält in der Jagd mehr aus als sein Kampfblatt sagt, auch noch im Versteck', () => {
    const life = (tough: number) => { const was = HUNT.tough; HUNT.tough = tough; const { w, ps } = start('valtheris', 26, [{ hunt: 'cap_shield' }]); run(w, 3); const h = w.mem.hunt, c = w.map.rooms.find((r) => r.id === h.camp)!; put(ps, c.x, c.z, w); run(w, 4); HUNT.tough = was; return w.actor(h.captain)!.stats.maxHp; }; expect(life(1.6) / life(1), 'die Mindesthärte alter Gebiete (1,5) steckt schon darin').toBeCloseTo(1.6 / 1.5, 1); expect(HUNT.tough).toBe(1.6);
  });
  it.each([1, 2, 3, 4])('%i Spieler: Spuren, Lager, Flucht, Versteck, Glied für alle', (n) => {
    const id: CaptainId = 'cap_shield', { w, ps } = start('valtheris', 26, Array.from({ length: n }, (_, k) => (k === n - 1 ? { hunt: id } : {}))); run(w, 3); const h = w.mem.hunt, room = (k: number) => w.map.rooms.find((r) => r.id === k)!;
    expect(w.state.run.hunt!.goal).not.toBeNull(); read(w, ps[0]!); expect(w.state.run.hunt).toMatchObject({ step: 'camp', read: 2 }); expect(w.state.run.tracks).toBe(2);
    put(ps, room(h.camp).x, room(h.camp).z, w); run(w, 4); const boss = () => w.state.actors.find((a) => a.defId === id && !a.dead); const a = boss()!; expect(a, 'steht im Lager').toBeTruthy(); expect(a.mem.den).toMatchObject({ x: room(h.camp).x, z: room(h.camp).z }); expect(a.hp).toBeLessThan(a.stats.maxHp * 0.95);
    w.clearStatus(a, 'invulnerable'); a.hp = a.stats.maxHp * 0.4; run(w, 7); expect(w.state.run.hunt!.step).toBe('chase'); expect(boss()).toBeUndefined(); const max = h.keep.maxHp, left = h.keep.hp;
    slay(w, ps[0]!); run(w, 3); slay(w, ps[0]!); run(w, 3); put(ps, room(h.hide).x, room(h.hide).z, w); run(w, 1); const b = boss()!; expect(b, 'steht im Versteck').toBeTruthy(); expect(b.boss!.phase).toBe(2); expect(b.mem.den).toMatchObject({ x: room(h.hide).x, z: room(h.hide).z }); expect(b.stats.maxHp).toBe(max); expect(b.hp).toBeCloseTo(left, -1);
    run(w, 2); for (let k = 0; k < 15 && w.state.run.hunt!.step !== 'done'; k++) { slay(w, ps[0]!); run(w, 1); } expect(w.state.run.hunt!.step).toBe('done'); expect(w.state.run.hunted).toBe(true);
    const got = w.drain().flatMap((e) => (e.type === 'story' && e.flag === linkFlag(id) ? [e.playerId] : [])); expect(got.sort()).toEqual(ps.map((p) => p.id).sort());
  }, 60000);
  it('ohne Wahl entsteht nichts und kein Zufall wird verbraucht', () => {
    const a = start('woods', 7, [{}]), b = start('woods', 7, [{ hunt: 'cap_quarter' }]); run(a.w, 5); run(b.w, 5); for (const { w } of [a, b]) expect(w.state.interactables.some((i) => i.kind.startsWith('hunt_'))).toBe(false); expect(a.w.rng.next()).toBe(b.w.rng.next());
  });
});

describe('Aufträge', () => {
  const of = (rule: string) => JOBS.find((d) => d.rule === rule)!, open = (rule: string, n = 1) => { const d = of(rule), r = start(d.region ?? 'woods', 26, [{ job: d.id }, ...Array.from({ length: n - 1 }, () => ({}))]); run(r.w, 3); return { ...r, d, s: r.w.state.run.jobs![0]! }; };
  const down = (w: World) => { w.mem.bossDown = true; run(w, 0.1); };
  it('24 Aufträge, acht Regeln zu je drei, dazu drei aus der Wüste; jede Stufe von Beginn an gefüllt, Auftraggeber bekannt', () => {
    const old = JOBS.filter((d) => d.region !== 'lightsands'); expect([old.length, JOBS.length]).toEqual([24, 27]); for (const r of new Set(old.map((d) => d.rule))) expect(old.filter((d) => d.rule === r).length, r).toBe(3); for (const t of [0, 1, 2]) expect(JOBS.filter((d) => d.tier === t).length).toBeGreaterThanOrEqual(7);
    for (const d of JOBS) { expect(NPCS.some((n) => n.id === d.who), d.id).toBe(true); expect(d.text.length, d.id).toBeLessThanOrEqual(240); }
    const none = () => false; expect(boardTier(none)).toBe(0); expect(boardTier((f) => CAPTAIN_IDS.slice(0, 6).map(linkFlag).includes(f))).toBe(2); expect(JOBS.filter((d) => jobOpen(d, none, EXPEDITION_REGIONS)).every((d) => d.tier === 0 && !d.who.startsWith('guest_'))).toBe(true);
    expect(boardPick({ hunt: 'xy' as never, job: 'parcel_corvin' })).toEqual({ job: 'parcel_corvin' });
  });
  it('Paket: Stürze machen Risse, beim letzten ist es kaputt', () => { const { w, ps, s } = open('parcel'); w.emit({ type: 'downed', actorId: ps[0]!.id }); run(w, 0.1); expect(s).toMatchObject({ have: 2, state: 'open' }); for (let k = 0; k < 2; k++) { w.emit({ type: 'downed', actorId: ps[0]!.id }); run(w, 0.1); } expect(s.state).toBe('failed'); });
  it.each(['gather', 'pages'])('%s: Funde liegen bereit, zählen und entscheiden', (rule) => {
    const { w, ps, s, d } = open(rule, 2), finds = () => w.state.interactables.filter((i) => i.kind === 'hunt_find' && i.state === 0); expect(finds().length).toBe(rule === 'gather' ? 6 : 3); for (const i of finds()) expect(w.room(i.x, i.z)).toBe(i.roomId);
    for (const i of finds().slice(0, d.n)) InteractableHandlers.get('hunt_find').use(w, i, ps[1]!); expect(s.have).toBe(d.n); w.drain(); down(w); expect(s.state).toBe('done'); expect(w.drain().filter((e) => e.type === 'story' && e.flag === jobFlag(d.id)).map((e) => (e as { playerId: number }).playerId)).toEqual([ps[0]!.id]);
    const again = open(rule); down(again.w); expect(again.s.state).toBe('failed');
  });
  it('ohne Tränke: Der Griff geht ins Leere, geräumte Räume heilen', () => { const { w, ps, s } = open('dry'); expect(w.mem.noPotions).toBe(true); const p = ps[0]!; p.hp = p.stats.maxHp * 0.5; w.emit({ type: 'room', roomId: 0, what: 'cleared' }); run(w, 0.05); expect(p.hp / p.stats.maxHp).toBeGreaterThan(0.69); down(w); expect(s.state).toBe('done'); expect(w.mem.noPotions).toBe(false); });
  it('eilig: Räume geben Zeit, danach ist es vorbei', () => { const { w, s } = open('swift'), t = s.left!; w.emit({ type: 'room', roomId: 0, what: 'cleared' }); run(w, 0.05); expect(s.left!).toBeGreaterThan(t + 39); s.left = 0.01; run(w, 0.1); expect(s.state).toBe('failed'); });
  it('die Starken: in jedem Kampf einer mehr', () => { const { w } = open('elites'); expect(w.mem.extraElites).toBe(1); });
  it('gesucht: Trupps kommen und zählen', () => { const { w, ps, s } = open('patrol'), r = w.map.rooms.filter((q) => q.type === 'path' || q.type === 'camp' || q.type === 'event' || q.type === 'treasure' || q.type === 'shrine').find((q) => q.r >= 6) ?? w.map.rooms.find((q) => q.type === 'combat')!; w.mem.spawned = Object.fromEntries(w.map.rooms.map((q) => [q.id, true])); w.mem.fights = []; put(ps, r.x, r.z, w); run(w, 42); const l = w.state.actors.filter((a) => a.team === 'foes' && !a.dead); expect(l.length).toBeGreaterThan(1); expect(l.every((a) => /^(sol_|war_)/.test(a.defId))).toBe(true); slay(w, ps[0]!); run(w, 1); expect(s.have).toBe(1); });
  it('alle stehen: der zweite Sturz ist einer zu viel', () => { const { w, ps, s } = open('standing'); w.emit({ type: 'downed', actorId: ps[0]!.id }); run(w, 0.05); expect(s.state).toBe('open'); w.emit({ type: 'downed', actorId: ps[0]!.id }); run(w, 0.05); expect(s.state).toBe('failed'); });
});

it('Gespräche ums Brett: kurz, mit Stimmung, alle Wege führen weiter', () => {
  for (const h of Object.values(HUNT_TALKS)) for (const t of h.talks) for (const [k, s] of Object.entries(t.steps)) { expect(s.text.length, `${t.id}.${k}`).toBeLessThanOrEqual(240); expect(s.tone, t.id).toBeTruthy(); for (const o of s.options) if (o[1]) expect(t.steps[o[1]], `${t.id} → ${o[1]}`).toBeTruthy(); }
});
