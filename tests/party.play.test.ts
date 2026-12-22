import { describe, expect, it } from 'vitest';
import { input, run, setupFor, world } from './helpers';
import { arenaWorld, fight, hero } from './ai.bot';
import { playRun } from './world.bot';
import { BTN, type Actor, type DialogSpec } from '../src/contracts/sim';
import type { ClassId, RegionId } from '../src/contracts/ids';
import type { World } from '../src/sim/World';
import { InteractableHandlers } from '../src/sim/registry';
import { PARTY, leadPlayer, presentPlayers, type PartySize } from '../src/sim/party';
import { BLEEDOUT, REVIVE_TIME, knockDown } from '../src/sim/combat/downed';
import { partnerOf, perHead, woundedMate } from '../src/sim/combat/kit';
import { placeSeals, tickSeals } from '../src/sim/ai/bosses/seals';
import { fightsOf } from '../src/sim/world/encounters';
import { offerBoons } from '../src/sim/world/api';
import { pendingDialogs } from '../src/sim/world/dialogs';
import { bossLine } from '../src/data/story/regions';

const CLASSES: ClassId[] = ['guardian', 'arcanist', 'shade', 'soulcaller'], SIZES: PartySize[] = [1, 2, 3, 4];
const group = (n: number, o: { region?: RegionId; seed?: number; empty?: boolean } = {}) => { const { w, p } = world({ region: 'woods', seed: 5, empty: true, ...o }), all = [p]; for (const c of CLASSES.slice(1, n)) all.push(w.addPlayer(setupFor(c))); return { w, all }; };
const put = (a: Actor, x: number, z: number) => { a.x = a.px = x; a.z = a.pz = z; a.vx = a.vz = a.kx = a.kz = 0; };
const tough = (l: Actor[]) => { for (const h of l) h.hp = h.stats.maxHp = 1e8; };
const kill = (w: World, by: Actor, a: Actor) => { a.statuses = []; w.damage(by, a, { amount: 1e9, flat: true, element: 'physical', secondary: true }); };
const slay = (w: World) => { for (const a of w.state.actors) if (a.team === 'foes' && !a.dead) kill(w, w.players[0]!, a); };
const key = (w: World) => w.map.rooms.find((r) => r.tags.includes('key'))!;
/** Lässt einen Spieler verbluten. */
const bleed = (w: World, a: Actor) => { knockDown(w, a); a.bleedout = 0.01; run(w, 0.05); expect(a.dead).toBe(true); };
/** Boss der Region, wach, vor n zähen Helden */
function boss(n: number) { const w = arenaWorld(), all = CLASSES.slice(0, n).map((c) => hero(w, c, 6)); tough(all); const b = w.spawnEnemy('fallen_guardian', 40, 31, { level: 6 }); w.state.run.bossId = b.id; run(w, 3); return { w, all, b }; }

describe('Verlassen und Beitreten im Kampf', () => {
  it.each([[4, 3], [3, 2], [2, 1], [4, 2], [4, 1]])('von %i auf %i: der Boss passt sich an, sein Lebensanteil bleibt', (from, to) => {
    const { w, all, b } = boss(from), per = b.stats.maxHp / (PARTY[from as PartySize].foeHp * PARTY[from as PartySize].bossHp), power = b.stats.power / (PARTY[from as PartySize].foeDamage * PARTY[from as PartySize].bossDamage); b.hp = b.stats.maxHp * 0.7; b.shield = b.stats.maxHp * 0.1; const share = b.shield / b.stats.maxHp;
    for (const h of all.slice(to)) w.playerLeft(h.id); const p = PARTY[to as PartySize]; expect(w.players).toHaveLength(to); expect(b.stats.maxHp / per).toBeCloseTo(p.foeHp * p.bossHp, 2); expect(b.hp / b.stats.maxHp).toBeCloseTo(0.7, 3); expect(b.shield / b.stats.maxHp).toBeCloseTo(share, 3); expect(b.stats.power / power).toBeCloseTo(p.foeDamage * p.bossDamage, 5); expect(b.mem.steady).toBe(p.bossPoise); expect(b.boss!.phase).toBe(1);
    run(w, 5); expect(w.state.run.phase).toBe('active');
  });
  it('kommende und wartende Gegner schrumpfen, lebende bleiben, wie sie sind', () => {
    const { w, all } = group(4, { empty: false }), k = key(w); for (const h of all) put(h, k.x, k.z); tough(all); run(w, 0.4); const f = fightsOf(w).find((q) => q.roomId === k.id)!, coming = f.waves.slice(f.wave).map((l) => l.length), foes = f.ids.map((id) => w.actor(id)!), hp = foes.map((a) => a.stats.maxHp);
    w.removeActor(all[3]!.id); w.removeActor(all[2]!.id); expect(foes.map((a) => a.stats.maxHp)).toEqual(hp); f.waves.slice(f.wave).forEach((l, i) => { expect(l.length).toBeLessThanOrEqual(PARTY[2].maxWave); expect(l.length).toBeLessThanOrEqual(coming[i]!); expect(l.length).toBeGreaterThan(1); }); expect(f.waves.at(-1)!.filter((s) => s.elite).length).toBeLessThanOrEqual(PARTY[2].keyElites + 1);
    for (let i = 0; i < 60 && !f.done; i++) { slay(w); run(w, 0.2); } expect(f.done).toBe(true); expect(w.state.gates.filter((g) => g.roomId === k.id).some((g) => g.closed)).toBe(false);
  });
  it('bleibt nur einer, stößt genau sein Begleiter dazu; nach dem Lauf keiner mehr', () => {
    const { w, all } = group(3); expect(w.playerLeft(all[2]!.id, 'c_healer')).toBeNull(); const c = w.playerLeft(all[1]!.id, 'c_hunter')!; expect(c.defId).toBe('c_hunter'); expect(c.ownerId).toBe(all[0]!.id); expect(w.state.actors.filter((a) => a.kind === 'companion')).toHaveLength(1);
    const o = group(2); o.w.endRun(true); expect(o.w.playerLeft(o.all[1]!.id, 'c_hunter')).toBeNull(); expect(group(2).w.playerLeft(999, 'c_hunter')).toBeNull();
  });
  it('der Erste darf gehen: Lauf, Ziel und Kämpfe hängen an keinem Platz', () => { const { w, all } = group(4, { empty: false }), k = key(w); tough(all); w.removeActor(all[0]!.id); run(w, 0.5); expect(w.state.run.goal).not.toBeNull(); for (const h of all.slice(1)) put(h, k.x, k.z); run(w, 0.4); const f = fightsOf(w).find((q) => q.roomId === k.id)!; expect(f.locked).toBe(true); for (let i = 0; i < 60 && !f.done; i++) { slay(w); run(w, 0.2); } expect(f.done).toBe(true); });
  it('geht ein Siegelhalter, zählt der Rest; ein Getrennter hält kein Siegel', () => {
    const { w, all, b } = boss(4); placeSeals(w, b, [{ x: 34, z: 35 }, { x: 46, z: 35 }], 1, 60); const tick = (s: number) => { let r = 'open'; for (let i = 0; i < s * 60 && r === 'open'; i++) r = tickSeals(w, b, 1 / 60); return r; }; put(all[0]!, 34, 35); put(all[1]!, 46, 35); put(all[2]!, 40, 44); put(all[3]!, 41, 44); all[1]!.mem.absent = true; expect(tick(2)).toBe('open'); w.playerLeft(all[1]!.id); expect(tick(2)).toBe('open'); put(all[3]!, 46, 35); expect(tick(2)).toBe('done');
  });
  it('wer dazukommt, zählt sofort: neue Gegner sind für die größere Gruppe bemessen', () => { const { w } = group(2), a = w.spawnEnemy('lost', 10, 10); w.addPlayer(setupFor('shade')); const b = w.spawnEnemy('lost', 10, 10); expect(b.stats.maxHp / a.stats.maxHp).toBeCloseTo(PARTY[3].foeHp / PARTY[2].foeHp, 1); });
  it('ein Bosskampf läuft weiter, wenn mitten darin einer geht', () => {
    const f = fight({ region: 'valtheris', boss: true, party: CLASSES, seed: 4, boost: 1.2, each: (w, t) => { if (w.players.length === 4 && t > 40) w.playerLeft(w.players[1]!.id); if (w.players.length === 3 && t > 80) w.playerLeft(w.players[2]!.id); } }); expect(f.w.players).toHaveLength(2); expect(f.won).toBe(true); expect(f.time).toBeLessThan(330);
  });
});

describe('Fallen, Aufhelfen, Niederlage', () => {
  it.each(SIZES)('zu %i: verloren ist erst, wenn keiner mehr steht', (n) => { const { w, all } = group(n); for (const [k, h] of all.entries()) { expect(w.state.run.phase).toBe('active'); knockDown(w, h); run(w, 0.05); expect(w.state.run.phase).toBe(k === n - 1 ? 'failed' : 'active'); } });
  it('Verblutete und Liegende zusammen ergeben ebenfalls die Niederlage', () => { const { w, all } = group(3); bleed(w, all[0]!); bleed(w, all[1]!); expect(w.state.run.phase).toBe('active'); knockDown(w, all[2]!); run(w, 0.05); expect(w.state.run.phase).toBe('failed'); });
  it('mehrere Helfer richten schneller auf, zwei Gefallene gleichzeitig je von eigenem Helfer', () => {
    const time = (helpers: number) => { const { w, all } = group(4), a = all[0]!; put(a, w.map.spawn.x, w.map.spawn.z); knockDown(w, a); all.slice(1).forEach((h, k) => put(h, a.x + (k < helpers ? 0.8 : 30) * (k % 2 ? 1 : -1), a.z + (k === 2 ? 0.8 : 0))); all.slice(1, 1 + helpers).forEach((h) => input(w, h.id, { buttons: BTN.interact })); let t = 0; while (a.downed && t < 5 * 60) { w.step(); w.drain(); t++; } return t / 60; };
    const [one, two, three] = [time(1), time(2), time(3)]; expect(one).toBeCloseTo(REVIVE_TIME, 1); expect(two).toBeCloseTo(REVIVE_TIME / 1.5, 1); expect(three).toBeCloseTo(REVIVE_TIME / 1.8, 1);
    const { w, all } = group(4), s = w.map.spawn; put(all[0]!, s.x - 3, s.z); put(all[1]!, s.x + 3, s.z); for (const h of all.slice(0, 2)) knockDown(w, h); put(all[2]!, s.x - 2.2, s.z); put(all[3]!, s.x + 2.2, s.z); for (const h of all.slice(2)) input(w, h.id, { buttons: BTN.interact }); run(w, REVIVE_TIME + 0.2); expect(all.every((h) => w.isAlive(h))).toBe(true);
  });
  it('in der Gruppe kehren Verblutete nach dem Siegelkampf und nach dem Boss zurück, zu zweit nicht', () => {
    for (const n of [2, 3, 4]) {
      const { w, all } = group(n, { empty: false }), k = key(w); tough(all); put(all[0]!, k.x, k.z); run(w, 0.4); const lost = all.slice(1, Math.max(2, n - 1)); for (const h of lost) bleed(w, h); const f = fightsOf(w).find((q) => q.roomId === k.id)!; for (let i = 0; i < 60 && !f.done; i++) { slay(w); run(w, 0.2); } expect(f.done).toBe(true);
      for (const h of lost) { expect(w.isAlive(h), `${n}`).toBe(n > 2); if (n > 2) { expect(h.hp).toBeCloseTo(h.stats.maxHp * 0.4, -7); expect(w.map.solid[Math.floor(h.z) * w.map.w + Math.floor(h.x)]).toBe(0); } }
    }
    const o = group(4), at = o.w.map.arena!; for (const h of o.all) put(h, at.x, at.z + 4); tough(o.all); const b = o.w.spawnEnemy('hollow_stag', at.x, at.z, { level: 1 }); o.w.state.run.bossId = b.id; bleed(o.w, o.all[2]!); kill(o.w, o.all[0]!, b); run(o.w, 0.2); expect(o.w.isAlive(o.all[2]!)).toBe(true);
  });
  it('die Blutungszeit gilt jedem für sich', () => { const { w, all } = group(4); knockDown(w, all[1]!); run(w, 5); knockDown(w, all[2]!); run(w, 5); expect(all[1]!.bleedout).toBeCloseTo(BLEEDOUT - 10, 0); expect(all[2]!.bleedout).toBeCloseTo(BLEEDOUT - 5, 0); });
});

describe('Räume, Dialoge, Ziele', () => {
  it.each([2, 3, 4])('zu %i: der erste im Siegelraum holt alle nach, keiner steht im anderen oder vor dem Tor', (n) => {
    for (const region of ['woods', 'valtheris', 'ashlands'] as const) { const { w, all } = group(n, { region, empty: false }), k = key(w); tough(all); put(all.at(-1)!, k.x, k.z); run(w, 0.03); for (let i = 0; i < n; i++) { const a = all[i]!; expect(Math.hypot(a.x - k.x, a.z - k.z), region).toBeLessThan(k.r); for (let j = 0; j < i; j++) expect(Math.hypot(a.x - all[j]!.x, a.z - all[j]!.z), `${region} ${i}/${j}`).toBeGreaterThan(n > 2 ? 0.45 : 0); } expect(w.state.gates.some((g) => g.roomId === k.id && g.closed)).toBe(true); }
  });
  it('jeder wählt seinen Segen selbst; Gefallene und Getrennte halten die Gruppe nicht auf', () => {
    const { w, all } = group(4); for (const h of all) offerBoons(w, h.id, { title: 'Probe' }); const d = new Map<number, DialogSpec>(); for (const e of w.drain()) if (e.type === 'dialog') d.set(e.playerId, e.dialog); expect(d.size).toBe(4); expect(new Set([...d.values()].map((x) => x.id)).size).toBe(4);
    w.command(all[0]!.id, { cmd: 'dialog', dialogId: d.get(all[1]!.id)!.id, option: d.get(all[1]!.id)!.options[0]!.id }); expect(w.state.run.boons[all[0]!.id] ?? []).toHaveLength(0); // fremde Dialoge beantwortet niemand
    for (const h of all.slice(0, 2)) w.command(h.id, { cmd: 'dialog', dialogId: d.get(h.id)!.id, option: d.get(h.id)!.options[0]!.id }); expect(all.map((h) => (w.state.run.boons[h.id] ?? []).length)).toEqual([1, 1, 0, 0]); expect(pendingDialogs(w)).toBe(true); all[2]!.mem.absent = true; bleed(w, all[3]!); expect(pendingDialogs(w)).toBe(false); expect(presentPlayers(w)).toEqual(all.slice(0, 2));
  });
  it('das Ziel richtet sich nach dem Helden, der ihm am nächsten steht', () => { const { w, all } = group(3), at = { x: all[0]!.x + 20, z: all[0]!.z }; put(all[2]!, at.x - 2, at.z); expect(leadPlayer(w, [at])).toBe(all[2]); all[2]!.downed = true; expect(leadPlayer(w, [at])).not.toBe(all[2]); });
  it('gleiche Truhe, eigene Beute für jeden', () => { const { w, all } = group(4, { seed: 2 }), i = w.state.interactables.find((q) => q.kind === 'chest' && !!q.prompt && !q.data.sealed); if (!i) throw new Error('keine Truhe'); InteractableHandlers.get('chest').use(w, i, all[1]!); run(w, 0.3); for (const h of all) expect(w.state.pickups.some((o) => o.ownerId === h.id) || w.lootOf(h.id).items.length + Object.keys(w.lootOf(h.id).resources).length > 0).toBe(true); });
  it('Bosszeilen, die eine Zahl nennen, passen zur Gruppe', () => { const line = (n: number) => bossLine(group(n).w, 'fallen_guardian', 'intro'); expect(line(2)).toContain('auch zwei'); for (const n of [3, 4]) expect(line(n)).toContain('Ihr seid mehr'); });
});

describe('Zusammenspiel mehrerer Helden', () => {
  it('der Partner ist der nächste, Gefallene und Getrennte zuletzt', () => { const { w, all } = group(4), [a, b, c, d] = all as [Actor, Actor, Actor, Actor]; put(a, 20, 20); put(b, 30, 20); put(c, 23, 20); put(d, 26, 20); expect(partnerOf(w, a)).toBe(c); c.downed = true; expect(partnerOf(w, a)).toBe(d); d.mem.absent = true; expect(partnerOf(w, a)).toBe(b); b.dead = d.dead = true; expect(partnerOf(w, a)).toBe(c); });
  it('Hilfe geht an den am stärksten Verletzten in Reichweite', () => { const { w, all } = group(4), [a, b, c, d] = all as [Actor, Actor, Actor, Actor]; put(a, 20, 20); put(b, 22, 20); put(c, 26, 20); put(d, 60, 20); c.hp *= 0.5; d.hp *= 0.1; expect(woundedMate(w, a, 12)).toBe(c); c.hp = c.stats.maxHp; expect(woundedMate(w, a, 12)).toBe(b); expect(woundedMate(w, a, 1)).toBeNull(); expect([perHead([a]), perHead([a, b]), perHead([a, b, c])]).toEqual([1, 1, 2 / 3]); });
  it('Synergien zünden zwischen beliebigen zwei Helden, je Ziel mit längerer Pause in größeren Gruppen', () => {
    for (const n of [2, 3, 4] as const) { const { w, all } = group(n), by = all[1]!, from = all[n === 2 ? 0 : 2]!, e = w.spawnEnemy('lost', by.x + 4, by.z); e.hp = e.stats.maxHp = 1e7; e.stats.moveSpeed = e.stats.power = 0; const lit: number[] = []; for (let t = 0; t < 60 * 12; t++) { if (t % 6 === 0) { w.status(e, 'shock', 3, { src: from }); w.damage(by, e, { amount: 5, element: 'arcane' }); } w.step(); for (const x of w.drain()) if (x.type === 'synergy' && x.id === 'overload') lit.push(w.state.time); } expect(lit.length).toBeGreaterThan(1); expect(lit[1]! - lit[0]!).toBeGreaterThanOrEqual(4 * PARTY[n].synergyCooldown - 0.05); expect(lit[1]! - lit[0]!).toBeLessThan(4 * PARTY[n].synergyCooldown + 0.3); }
  });
});

describe('Läufe je Gruppengröße', () => {
  const PARTIES: ClassId[][] = [['guardian'], ['guardian', 'soulcaller'], ['guardian', 'arcanist', 'soulcaller'], CLASSES];
  it.each((['woods', 'valtheris'] as const).flatMap((r) => PARTIES.map((p) => [r, p.length, p] as const)))('%s zu %i: vom Start bis zum gefallenen Boss', (region, n, party) => {
    const r = playRun({ region, seed: 3, party: [...party], boost: 1.35, maxMin: 15 }), info = `${r.phase} ${r.stuck}`; expect(r.stuck, info).toBe(''); expect(r.w.state.run.bossDown, info).toBe(true); expect(r.minutes).toBeGreaterThan(2.5); expect(r.minutes).toBeLessThan(12); expect(new Set(r.xps).size).toBeLessThanOrEqual(n); expect(Math.min(...r.xps)).toBeGreaterThan(0); if (n > 2) expect(r.most).toBeLessThanOrEqual(PARTY[n as PartySize].maxFoes + 4);
  }, 120_000);
  it('ein Lauf zu viert verläuft bei gleichem Startwert gleich', () => { const go = () => { const r = playRun({ region: 'woods', seed: 6, party: CLASSES, boost: 1.2, maxMin: 2 }); return JSON.stringify([r.w.state.actors.map((a) => [a.id, a.x, a.z, a.hp]), r.xps, r.w.rng.next()]); }; expect(go()).toBe(go()); }, 120_000);
});
