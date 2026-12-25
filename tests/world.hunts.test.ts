/** Jagd und Aufträge vom Brett: erreichbar, gewinnbar, scheiterbar, und ohne Wahl bleibt alles beim Alten. */
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { CAPTAIN_IDS, type CaptainId } from '../src/contracts/ids';
import type { Actor, BoardPick } from '../src/contracts/sim';
import { CAPTAINS, boardTier, linkFlag } from '../src/data/hunts/captains';
import { HUNT_TIME, JOBS, boardPick, huntNeed, jobFlag, jobOpen } from '../src/data/hunts/jobs';
import { HUNT } from '../src/data/stages';
import { NPCS } from '../src/data/npcs';
import { HUNT_TALKS } from '../src/data/npcs/hunts';
import { EXPEDITION_REGIONS } from '../src/contracts/ids';
import { World } from '../src/sim/World';
import { InteractableHandlers } from '../src/sim/registry';
import { generateLevel } from '../src/sim/world/generator';
import { LAST_FLAG, pickRegion } from '../src/data/hunts/quests';
import { setupFor } from './helpers';
import { captain, finish, firstTrack, follow, hunt, nextTrack, put, quick, readOne, roomsOf, rout, slay } from './hunts.kit';

const BUILD = { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 };
function start(region: string, seed: number, picks: BoardPick[], story: string[] = []) {
  const spec = { regionId: region as never, seed, difficulty: 'wanderer' as const, buildings: BUILD }, w = new World(spec, generateLevel(spec));
  const ps = picks.map((board, k) => w.addPlayer({ ...setupFor(k % 2 ? 'arcanist' : 'guardian', { story }), level: 20, board }));
  for (const p of ps) { p.stats.maxHp = p.hp = 1e7; }
  return { w, ps };
}
const run = (w: World, s: number) => { for (let i = 0; i < s * 60; i++) { w.step(1 / 60); } };

describe('Jagd', () => {
  it('jeder Hauptmann: erste Spur, zweite Spur auf dem Weg, Lager und Versteck in fünf verschiedenen Räumen, auf jeder Karte', () => {
    for (const id of CAPTAIN_IDS) for (const seed of [13, 26, 39]) {
      const { w } = hunt(id, [{}], seed), rooms = roomsOf(w), h = w.mem.hunt, one = firstTrack(w), two = nextTrack(w); expect(w.state.run.hunt, id).toMatchObject({ id, step: 'tracks', read: 0 }); expect(one.data.captain).toBe(id); expect([one.roomId, two.roomId]).toEqual([rooms[0]!.id, h.mid]);
      expect(new Set([rooms[0]!.id, h.mid, rooms[1]!.id, h.rest, rooms[2]!.id]).size, `${id} ${seed}`).toBe(5); expect(w.state.interactables.filter((i) => i.kind === 'hunt_camp').map((i) => i.roomId)).toEqual([rooms[1]!.id]); expect(w.room(two.x, two.z), id).toBe(two.roomId);
      // Vom Start aus kommt man an beiden Spuren vorbei, ehe das Lager beginnt.
      const seen = new Set(w.map.rooms.filter((r) => r.type === 'start').map((r) => r.id)); for (const k of seen) for (const n of w.map.rooms.find((r) => r.id === k)!.links) if (n !== rooms[1]!.id) seen.add(n); expect([rooms[0]!.id, h.mid].every((k) => seen.has(k)), id).toBe(true);
    }
  }, 120000);
  it('Jorids Rat kommt erst nach der zweiten Spur, und ohne Spuren kurz nach dem Auftritt des Hauptmanns', () => {
    const said = (w: World, s: number) => { let t = -1; for (let i = 0; i < s * 60; i++) { w.step(); if (w.drain().some((e) => e.type === 'toast' && e.text === CAPTAINS.cap_shield.habit) && t < 0) t = i / 60; } return t; };
    const a = hunt('cap_shield'); readOne(a.w, a.ps[0]!, firstTrack(a.w)); expect(said(a.w, 6)).toBe(-1); readOne(a.w, a.ps[0]!, nextTrack(a.w)); const late = said(a.w, 8); expect(late).toBeGreaterThan(3.5); expect(late).toBeLessThan(6);
    const b = hunt('cap_shield'); b.w.drain(); const c = roomsOf(b.w)[1]!; expect(said(b.w, 6)).toBe(-1); put(b.w, b.ps, c.x, c.z); const met = said(b.w, 10); expect(met).toBeGreaterThan(1.5); expect(met).toBeLessThan(5);
  });
  it('ein Hauptmann hält mehr aus als sein Kampfblatt sagt, im Versteck noch mehr, und jede gelesene Spur schwächt ihn', () => {
    const life = (tough: number, tracks = 0) => { const was = HUNT.tough; HUNT.tough = tough; const { w, ps } = hunt('cap_shield'); if (tracks) readOne(w, ps[0]!, firstTrack(w)); if (tracks > 1) readOne(w, ps[0]!, nextTrack(w)); const c = roomsOf(w)[1]!; put(w, ps, c.x, c.z); for (let k = 0; k < 60 && !captain(w); k++) w.step(); HUNT.tough = was; const a = captain(w)!; return { max: a.stats.maxHp, share: a.hp / a.stats.maxHp }; };
    expect(life(3).max / life(1.5).max, 'die Mindesthärte alter Gebiete (1,5) steckt schon darin').toBeCloseTo(2, 1); expect(life(HUNT.tough).share).toBeCloseTo(1, 2); expect(life(HUNT.tough, 1).share).toBeCloseTo(1 - HUNT.insight, 2); expect(life(HUNT.tough, 2).share).toBeCloseTo(1 - 2 * HUNT.insight, 2);
  });
  it.each([1, 2, 3, 4])('%i Spieler: Spuren, Lager, Flucht zu Fuß, Halt, Versteck, Glied für alle', (n) => {
    const id: CaptainId = 'cap_shield', { w, ps } = hunt(id, Array.from({ length: n }, () => ({}))), [, camp, den] = roomsOf(w); readOne(w, ps[0]!, firstTrack(w)); readOne(w, ps[n - 1]!, nextTrack(w)); expect(w.state.run).toMatchObject({ tracks: 2, hunt: { read: 2 } });
    const a = rout(w, ps); expect(w.state.run.hunt!.step).toBe('chase'); expect(captain(w), 'derselbe, zu Fuß').toBe(a); const share = a.hp / a.stats.maxHp, from = { x: a.x, z: a.z }; let far = 0; for (let k = 0; k < 6 && w.mem.hunt.leg === 'run'; k++) { put(w, ps, a.x, a.z); quick(w, 0.25); far = Math.max(far, Math.hypot(a.x - from.x, a.z - from.z)); } expect(far, 'er rennt').toBeGreaterThan(6);
    follow(w, ps, a); expect(w.mem.hunt.leg).not.toBe('run'); expect(w.state.run.cleared).toContain(w.mem.hunt.rest); expect(a.hp / a.stats.maxHp, 'unterwegs nicht zu erlegen').toBeGreaterThan(share - 0.12);
    const max = a.stats.maxHp; put(w, ps, den!.x, den!.z); quick(w, 1); expect(captain(w)).toBe(a); expect(a.boss!.phase).toBeGreaterThan(1); expect(a.mem.den).toMatchObject({ x: den!.x, z: den!.z }); expect(a.stats.maxHp / max, 'im Versteck zäher').toBeCloseTo(w.mem.hunt.leg === 'last' && max < a.stats.maxHp ? HUNT.last : 1, 2);
    w.drain(); const got: number[] = []; for (let k = 0; k < 20 && w.state.run.hunt!.step !== 'done'; k++) { slay(w, ps[0]!); quick(w, 1); got.push(...w.drain().flatMap((e) => (e.type === 'story' && e.flag === linkFlag(id) ? [e.playerId] : []))); } expect(w.state.run).toMatchObject({ hunted: true, hunt: { step: 'done' }, quest: { complete: true } }); expect(got.sort()).toEqual(ps.map((p) => p.id).sort()); expect(camp!.id).not.toBe(den!.id);
    quick(w, 8); expect(w.state.interactables.some((i) => i.kind === 'exit_portal')).toBe(true);
  }, 60000);
  it('wer ihn von hinten um die Ecke beschießt, hält ihn nicht fest: er läuft weiter', () => {
    const { w, ps } = hunt('cap_shield'), a = rout(w, ps); for (let k = 0; k < 90 && w.mem.hunt.leg === 'run'; k++) { const d = Math.hypot(ps[0]!.x - a.x, ps[0]!.z - a.z); if (d > 9.5) { const t = 9 / d; ps[0]!.x = ps[0]!.px = a.x + (ps[0]!.x - a.x) * t; ps[0]!.z = ps[0]!.pz = a.z + (ps[0]!.z - a.z) * t; } quick(w, 0.5); } expect(w.mem.hunt.leg).not.toBe('run');
  });
  it('läuft er zu weit voraus, wartet er, statt aus dem Bild zu verschwinden', () => { const { w, ps } = hunt('cap_shield'), a = rout(w, ps), p = { x: ps[0]!.x, z: ps[0]!.z }; for (let k = 0; k < 20; k++) { put(w, ps, p.x, p.z); quick(w, 0.5); } expect(Math.hypot(a.x - p.x, a.z - p.z)).toBeLessThan(30); expect(w.mem.hunt.leg).toBe('run'); });
  it('die Stücke aus den Gliedern gelten auf jeder Jagd und nur dort', () => {
    const all = CAPTAIN_IDS.map(linkFlag), a = hunt('cap_shield', [{}], 26, all).ps[0]!, b = hunt('cap_shield', [{}], 26, []).ps[0]!; expect(a.mem.huntKit).toBe(1); expect(b.stats.critChance).toBeLessThan(a.stats.critChance); const free = start('woods', 7, [{}], all); run(free.w, 5); expect(free.ps[0]!.mem.huntKit).toBeUndefined();
  });
  it('der letzte Zettel: Jorid geht mit, zum Schluss steht ihr Merker', () => { const { w, ps } = hunt('last_camp', [{}, {}]); expect(w.state.run.quest!.kind).toBe('escort'); expect(w.state.run.hunt).toBeUndefined(); w.drain(); w.state.run.quest!.complete = true; quick(w, 0.2); expect(w.state.run.hunted).toBe(true); expect(w.drain().filter((e) => e.type === 'story' && e.flag === LAST_FLAG).map((e) => (e as { playerId: number }).playerId).sort()).toEqual(ps.map((p) => p.id).sort()); });
  it('ohne Wahl entsteht nichts, und auch mit Wahl bleibt eine freie Expedition frei', () => {
    const a = start('woods', 7, [{}]), b = start('woods', 7, [{ hunt: 'cap_houndmaster' }]); run(a.w, 5); run(b.w, 5); for (const { w } of [a, b]) expect(w.state.interactables.some((i) => i.kind.startsWith('hunt_'))).toBe(false); expect(a.w.rng.next()).toBe(b.w.rng.next());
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
  it('auf einer Jagd zählt der Auftrag mit dem Kettenglied; Kampfaufträge verlangen weniger, eilige bekommen mehr Zeit', () => {
    const on = (rule: string) => { const d = JOBS.find((j) => j.rule === rule && (!j.region || j.region === 'valtheris'))!, r = hunt('cap_shield', [{ job: d.id }]); return { ...r, d, s: r.w.state.run.jobs![0]! }; };
    const e = on('elites'); expect(e.s.need).toBe(huntNeed('elites', e.d.n)); expect(e.s.need).toBeLessThan(e.d.n); const p = on('patrol'); expect(p.s.need).toBe(huntNeed('patrol', p.d.n)); const s = on('swift'); expect(s.s.left!).toBeGreaterThan(s.d.n + HUNT_TIME - 5);
    for (const id of [...CAPTAIN_IDS, 'last_camp'] as const) for (const rule of ['gather', 'pages']) { const d = JOBS.find((j) => j.rule === rule && j.region === pickRegion(id)); if (!d) continue; const { w } = hunt(id, [{ job: d.id }]), late = roomsOf(w).slice(1).map((r) => r.id), at = w.state.interactables.filter((i) => i.kind === 'hunt_find').map((i) => i.roomId); expect(at.length, `${id} ${rule}`).toBe(rule === 'gather' ? 6 : 3); expect(at.filter((r) => late.includes(r)), `${id} ${rule}: Fund im Lager oder Versteck`).toEqual([]); }
    const g = on('dry'); rout(g.w, g.ps); expect(g.s.state).toBe('open'); follow(g.w, g.ps, captain(g.w)!); finish(g.w, g.ps); expect(g.w.state.run.hunted).toBe(true); expect(g.s.state).toBe('done');
  });
  it('ohne Tränke: Der Griff geht ins Leere, geräumte Räume heilen', () => { const { w, ps, s } = open('dry'); expect(w.mem.noPotions).toBe(true); const p = ps[0]!; p.hp = p.stats.maxHp * 0.5; w.emit({ type: 'room', roomId: 0, what: 'cleared' }); run(w, 0.05); expect(p.hp / p.stats.maxHp).toBeGreaterThan(0.69); down(w); expect(s.state).toBe('done'); expect(w.mem.noPotions).toBe(false); });
  it('eilig: Räume geben Zeit, danach ist es vorbei', () => { const { w, s } = open('swift'), t = s.left!; w.emit({ type: 'room', roomId: 0, what: 'cleared' }); run(w, 0.05); expect(s.left!).toBeGreaterThan(t + 39); s.left = 0.01; run(w, 0.1); expect(s.state).toBe('failed'); });
  it('die Starken: in jedem Kampf einer mehr', () => { const { w } = open('elites'); expect(w.mem.extraElites).toBe(1); });
  it('gesucht: Trupps kommen und zählen', () => { const { w, ps, s } = open('patrol'), r = w.map.rooms.filter((q) => q.type === 'path' || q.type === 'camp' || q.type === 'event' || q.type === 'treasure' || q.type === 'shrine').find((q) => q.r >= 6) ?? w.map.rooms.find((q) => q.type === 'combat')!; w.mem.spawned = Object.fromEntries(w.map.rooms.map((q) => [q.id, true])); w.mem.fights = []; put(w, ps, r.x, r.z); run(w, 42); const l = w.state.actors.filter((a) => a.team === 'foes' && !a.dead); expect(l.length).toBeGreaterThan(1); expect(l.every((a) => /^(sol_|war_)/.test(a.defId))).toBe(true); slay(w, ps[0]!); run(w, 1); expect(s.have).toBe(1); });
  it('alle stehen: der zweite Sturz ist einer zu viel', () => { const { w, ps, s } = open('standing'); w.emit({ type: 'downed', actorId: ps[0]!.id }); run(w, 0.05); expect(s.state).toBe('open'); w.emit({ type: 'downed', actorId: ps[0]!.id }); run(w, 0.05); expect(s.state).toBe('failed'); });
});

it('Gespräche ums Brett: kurz, mit Stimmung, alle Wege führen weiter', () => {
  for (const h of Object.values(HUNT_TALKS)) for (const t of h.talks) for (const [k, s] of Object.entries(t.steps)) { expect(s.text.length, `${t.id}.${k}`).toBeLessThanOrEqual(240); expect(s.tone, t.id).toBeTruthy(); for (const o of s.options) if (o[1]) expect(t.steps[o[1]], `${t.id} → ${o[1]}`).toBeTruthy(); }
});
