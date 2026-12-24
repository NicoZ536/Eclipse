/** Alma, Bodo, Selma, Hanno und Ottmar: ganzer Kampf aus Lager und Versteck, Gewohnheit mit und ohne Nutzen, nichts bleibt liegen. */
import { describe, expect, it } from 'vitest';
import type { Actor, SimEvent } from '../src/contracts/sim';
import { BTN } from '../src/contracts/sim';
import type { ClassId } from '../src/contracts/ids';
import { angleTo, dist } from '../src/core/math';
import { barrels, setBarrel } from '../src/data/bosses/cap_powder';
import { chain, CHAIN, links, pairs } from '../src/data/bosses/cap_chainer';
import { baskets, covered, MISSES } from '../src/data/bosses/cap_watcher';
import { images, split } from '../src/data/bosses/cap_twins';
import { kindOf } from '../src/data/bosses/cap_quarter';
import { CAPTAINS } from '../src/data/hunts/captains';
import { pickTarget, targetable } from '../src/input/targeting';
import { navOf } from '../src/sim/ai/nav';
import { currentOrder } from '../src/sim/ai/orders';
import { partyOf } from '../src/sim/party';
import { Abilities, Classes, Enemies, Regions } from '../src/sim/registry';
import { World } from '../src/sim/World';
import { arenaWorld, drive, hero } from './ai.bot';
import { input, spec } from './helpers';

const HERE = ['cap_powder', 'cap_chainer', 'cap_watcher', 'cap_twins', 'cap_quarter'] as const; type Id = (typeof HERE)[number];
const ALL: ClassId[] = ['guardian', 'arcanist', 'shade', 'soulcaller'];
const put = (a: Actor, x: number, z: number) => { a.x = a.px = x; a.z = a.pz = z; a.vx = a.vz = a.kx = a.kz = 0; };

/** Runder Raum in der Größe eines gewöhnlichen Kampfraums, ohne Säulen. */
function room(id: Id, n: number, seed: number, o: { tough?: boolean; r?: number; first?: ClassId; real?: boolean } = {}) {
  const region = CAPTAINS[id].region, level = Regions.get(region).level, w = o.real ? new World(spec(region, seed)) : arenaWorld({ region, seed, r: o.r ?? 11 }), cls = o.first ? [o.first, ...ALL.filter((c) => c !== o.first)] : ALL, team = cls.slice(0, n).map((c) => hero(w, c, level)); if (n === 1) w.addCompanion(team[0]!.id, 'c_healer', level);
  if (o.real) { w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true])); const l = w.map.rooms.filter((r) => r.type === 'combat' && r.r >= 8), r = l[seed % l.length]!; w.map.arena = { x: r.x, z: r.z, r: r.r }; }
  const c = w.map.arena!; for (const h of w.heroes) { const q = w.freeSpot(c.x + ((h.id * 7) % 5) - 2, c.z + (o.real ? 3 : 6), h.radius); put(h, q.x, q.z); if (o.tough) h.stats.maxHp = h.hp = 1e7; }
  return { w, team, level, boss: appear(w, id, level) };
}
function appear(w: World, id: Id, level: number) { const a = w.map.arena!, b = w.spawnEnemy(id, a.x, a.z - 4, { level, roomId: 0 }); b.mem.den = { ...a }; b.mem.alert = true; return b; }
/** Flucht und Versteck wie in sim/world/hunts: weg mit allem, dann derselbe in Phase 2 mit frischem Merkzettel. */
function move(w: World, a: Actor, level: number): Actor {
  leave(w, a); const { maxHp, power, armor } = a.stats, b = appear(w, a.defId as Id, level); w.step(); w.drain(); Object.assign(b.stats, { maxHp, power, armor }); b.hp = a.hp; b.boss!.phase = 2;
  Object.assign(b.mem, { introAt: w.state.time - 2, introLine: true, alert: true, alarmed: true, queue: [], next: w.state.time + 1.6, mood0: { ...w.state.mood }, steady: partyOf(w).bossPoise, partyHp: 1 }); w.status(b, 'invulnerable', 0.8); return b;
}
function leave(w: World, a: Actor) { w.state.zones = w.state.zones.filter((z) => z.ownerId !== a.id); w.state.projectiles = w.state.projectiles.filter((p) => p.ownerId !== a.id); for (const m of w.state.actors.filter((b) => b.ownerId === a.id && b.team === 'foes')) w.removeActor(m.id); w.removeActor(a.id); }

/** Weg zu einem Punkt; am Ziel zielen und schlagen. */
function go(w: World, h: Actor, x: number, z: number, near = 0.35): boolean { const d = dist(h.x, h.z, x, z), i = w.inputs.get(h.id)!; if (d <= near) { i.mx = i.mz = 0; return true; } const p = navOf(w).waypoint(h.x, h.z, x, z, h.radius) ?? { x, z }, an = angleTo(h.x, h.z, p.x, p.z); i.mx = Math.sin(an); i.mz = Math.cos(an); i.buttons &= ~(BTN.attack | BTN.heavy | BTN.a1 | BTN.a2 | BTN.a3 | BTN.a4); return false; }
const swing = (w: World, h: Actor, x: number, z: number) => { const i = w.inputs.get(h.id)!; i.aimX = x; i.aimZ = z; i.targetId = 0; i.buttons = w.state.tick % 6 < 3 ? BTN.attack : 0; };
/** Was ein Spieler tut, der die Gewohnheit kennt. */
function wise(w: World, h: Actor, k: number, b: Actor) {
  const inp = w.inputs.get(h.id)!; if (!w.isAlive(h) || inp.buttons & BTN.dodge) return; const melee = Abilities.get(Classes.get(h.setup!.classId).weapons.find((x) => x.type === h.setup!.weapon)!.light).range < 5;
  if (b.defId === 'cap_powder' && b.action?.id !== 'stagger') {
    const z = barrels(w, b).filter((q) => q.t > q.arm * 0.4 && q.arm + q.life - q.t > 0.5 && !(q.mem.sent && q.mem.v > 0) && dist(q.x, q.z, h.x, h.z) < 9 && !w.players.some((o) => o !== h && w.isAlive(o) && dist(o.x, o.z, q.x, q.z) < dist(h.x, h.z, q.x, q.z))).sort((p, q) => dist(p.x, p.z, h.x, h.z) - dist(q.x, q.z, h.x, h.z))[0]; if (!z) return;
    const an = angleTo(b.x, b.z, z.x, z.z), x = z.x + Math.sin(an) * 1.5, y = z.z + Math.cos(an) * 1.5; if (go(w, h, x, y, 0.6) && z.t >= z.arm) swing(w, h, b.x, b.z);
  } else if (b.defId === 'cap_chainer' && b.action?.id !== 'stagger') {
    const l = links(w, b)[0]; if (!l || (l.mem.from !== h.id && l.mem.to !== h.id)) return; const o = l.mem.peg ?? w.actor(l.mem.from === h.id ? l.mem.to : l.mem.from), first = l.mem.from === h.id, an = angleTo(o.x, o.z, b.x, b.z), r = o.kind === 'player' ? 3.05 : 3; void k; const x = b.x + Math.sin(an) * r, z = b.z + Math.cos(an) * r; if (dist(x, z, o.x, o.z) < 7.4 || o.kind === 'player') { const buttons = inp.buttons; go(w, h, x, z, 0.4); if (dist(h.x, h.z, x, z) < 1) inp.buttons = buttons; }
  } else if (b.defId === 'cap_watcher' && b.action?.phase === 'windup' && /aim|snap/.test(b.action.id) && (b.action.targetId || b.mem.testAim) === h.id) {
    b.mem.testAim = h.id; // zuletzt hält sie nur noch die Richtung
    const z = baskets(w, b).sort((p, q) => dist(p.x, p.z, h.x, h.z) - dist(q.x, q.z, h.x, h.z))[0]; if (!z) return; const an = angleTo(b.x, b.z, z.x, z.z); if (!go(w, h, z.x + Math.sin(an) * 1.2, z.z + Math.cos(an) * 1.2, 0.3)) inp.buttons |= BTN.sprint;
  } else if (b.defId === 'cap_quarter') {
    const top = b.mem.furs?.[0]; if (top === 'light' && inp.buttons & BTN.attack && h.stamina > 24) inp.buttons = (inp.buttons & ~BTN.attack) | (w.state.tick % 6 < 3 ? BTN.heavy : 0); else if (top === 'heavy') inp.buttons &= ~BTN.heavy; else if (top === 'ability' && inp.buttons & (BTN.a1 | BTN.a2 | BTN.a3 | BTN.a4)) inp.buttons = BTN.attack; void melee;
  }
}
/** Ganzer Kampf mit Bots: bis zur Flucht im Lager, dann im Versteck. */
function battle(id: Id, n: number, seed: number, knows = true, o: { max?: number; first?: ClassId; real?: boolean } = {}) {
  const s = room(id, n, seed, o), { w, team, level } = s; let { boss } = s, t = 0, downs = 0, gone = 0, moved = 0, tricks = 0, was = false; const casts = new Set<string>(), mine = new Set(team.map((h) => h.id)), looks = new Set<string>(), fx = new Set<string>(); let camp = 0, used = 0, hurt = 0;
  const heard = (l: SimEvent[]) => { for (const e of l) { if (e.type === 'cast' && e.phase === 'active' && /^(ap|kn|tw|ha|ot)_/.test(e.ability)) casts.add(e.ability); if (e.type === 'hit' && mine.has(e.dstId)) hurt += (e.amount / w.actor(e.dstId)!.stats.maxHp / n) * 100; if (e.type === 'downed' && mine.has(e.actorId)) downs++; if (e.type === 'fx') { fx.add(e.fx); if (/^(powder_backfire|chain_trip|reload_start|twin_found|quarter_shiver)$/.test(e.fx)) used++; } } };
  for (; t < (o.max ?? 300) && !boss.dead && w.state.run.phase === 'active'; t += 1 / 60) {
    // Wer Hanno kennt, sieht den Schatten: Die Spiegelbilder kommen als Ziel nicht in Frage.
    const fakes = knows ? images(w, boss) : [], hp = fakes.map((f) => f.hp); for (const f of fakes) f.hp = 0;
    team.forEach((h, k) => { drive(w, h, { seed: seed + k * 50, orders: id !== 'cap_chainer' }); if (knows) wise(w, h, k, boss); }); fakes.forEach((f, i) => { f.hp = hp[i]!; });
    w.step(); heard(w.drain()); const out = boss.action?.id === 'stagger'; if (out && !was) tricks++; was = out;
    for (const z of w.state.zones) if (z.ownerId === boss.id) looks.add(z.look);
    for (const a of w.state.actors) if (!Number.isFinite(a.x + a.z + a.hp + a.facing + a.stats.power)) throw new Error(`keine Zahl: ${a.defId}`); for (const z of w.state.zones) if (!Number.isFinite(z.x + z.z + z.rot + (z.progress ?? 0))) throw new Error(`keine Zahl: ${z.look}`);
    if (!moved && boss.boss!.phase > 1 && !boss.mem.transEnd && (gone += 1 / 60) > 1.4) { boss = move(w, boss, level); camp = t; moved = 1; was = false; }
  }
  return { w, boss, won: boss.dead, t, camp, downs, casts, tricks, looks, fx, moved, used, hurt };
}
/** Hält ihn ruhig: keine eigenen Angriffe */
const hush = (w: World, b: Actor, sec: number, each?: () => void) => { for (let i = 0; i < sec * 60; i++) { b.mem.next = 1e9; each?.(); w.step(); w.drain(); } };
/** Bereit zum Kampf, ohne Auftritt */
function duel(id: Id, n: number, phase = 1, seed = 3) { const s = room(id, n, seed, { tough: true }), { w, boss } = s; w.step(); Object.assign(boss.mem, { introAt: w.state.time - 5, introLine: true, next: 1e9, queue: [], alarmed: true, mood0: { ...w.state.mood } }); boss.action = null; w.clearStatus(boss, 'invulnerable'); boss.boss!.phase = phase; boss.stats.maxHp = 1e6; boss.hp = phase > 1 ? 4.5e5 : 1e6; hush(w, boss, 0.1); w.drain(); return s; }

describe('Hauptleute B', () => {
  it.each(HERE)('%s: 1–4 Spieler gewinnen, alle Fähigkeiten kommen vor', (id) => {
    const casts = new Set<string>(), looks = new Set<string>(), fx = new Set<string>();
    for (const n of [1, 2, 3, 4]) { const l = [1, 2, 3].map((s) => battle(id, n, s)); console.log(id, n, l.map((f) => `${f.won ? '' : 'VERLOREN '}${f.t.toFixed(0)}s (Lager ${f.camp.toFixed(0)}) Stürze ${f.downs} Gewohnheit ${f.used} Taumel ${f.tricks}`).join(' | ')); for (const f of l) { expect(f.won, `${id} zu ${n}`).toBe(true); expect(f.moved).toBe(1); f.casts.forEach((c) => casts.add(c)); f.looks.forEach((c) => looks.add(c)); f.fx.forEach((c) => fx.add(c)); } const hurtBy = l.reduce((a, f) => a + f.hurt / f.t, 0) * 20; console.log(id, n, 'Verlust je Kopf und Minute', hurtBy.toFixed(0) + ' %'); const mid = l.reduce((a, f) => a + f.t, 0) / 3; expect(mid).toBeGreaterThan(45); expect(mid).toBeLessThan(150); }
    battle(id, 2, 9, false).casts.forEach((c) => casts.add(c)); expect(Enemies.get(id).abilities.filter((a) => !casts.has(a))).toEqual([]); console.log(id, [...looks].join(' '), '//', [...fx].join(' '));
  });
  it.each(HERE)('%s: Wer die Gewohnheit nutzt, gewinnt schneller', (id) => {
    const sum = (knows: boolean) => [1, 2].flatMap((n) => [4, 5, 6, 7, 8, 9].map((s) => battle(id, n, s, knows))).reduce((a, f) => ({ t: a.t + f.t / 12, downs: a.downs + f.downs, lost: a.lost + +!f.won, used: a.used + f.used / 12 }), { t: 0, downs: 0, lost: 0, used: 0 }), good = sum(true), bad = sum(false); console.log(id, 'mit', good, 'ohne', bad); expect(good.lost).toBe(0); expect(good.t).toBeLessThan(bad.t * 0.95);
  });
  it.each(HERE)('%s: auch in echten Kampfräumen mit Wänden und Hindernissen gewinnbar', (id) => { for (const [n, first] of [[1, 'arcanist'], [1, 'shade'], [1, 'soulcaller'], [2, 'guardian']] as [number, ClassId][]) for (const seed of [3, 8]) { const f = battle(id, n, seed, true, { first, real: true }); console.log(id, 'Kampfraum', first, n, f.t.toFixed(0), 'Stürze', f.downs, 'Gewohnheit', f.used); expect(f.won, `${first} ${seed}`).toBe(true); } });
  it.each(HERE)('%s: faire Vorwarnung, eine Phase je Begegnung', (id) => { const d = Enemies.get(id); expect(d.boss!.phases).toEqual([0.5]); expect(d.name).toBe(CAPTAINS[id].name); expect(d.abilities.length).toBeGreaterThanOrEqual(4); expect(d.abilities.length).toBeLessThanOrEqual(6); for (const a of d.abilities) expect(Abilities.get(a).windup, a).toBeGreaterThanOrEqual(0.8); });
  it.each(HERE)('%s: Verschwindet er mitten im Kampf, bleibt nichts liegen', (id) => {
    for (const [n, sec] of [[1, 7], [2, 11], [4, 16], [2, 23]] as const) for (const tidy of [true, false]) {
      const { w, team, boss } = room(id, n, 5, { tough: true }), gone = boss.id; boss.stats.maxHp = 1e7; boss.hp = sec > 12 ? 4.9e6 : 1e7; for (let i = 0; i < sec * 60; i++) { team.forEach((h, k) => drive(w, h, { seed: 5 + k })); w.step(); w.drain(); }
      if (tidy) leave(w, boss); else w.removeActor(gone); expect(() => { for (let i = 0; i < 8 * 60; i++) { for (const h of team) input(w, h.id, {}); w.step(); w.drain(); } }).not.toThrow();
      const left = w.state.zones.filter((z) => z.ownerId === gone).map((z) => z.look); if (tidy) expect(left).toEqual([]); else expect(left.filter((l) => l !== 'gabion' && !l.startsWith('fur') && l !== 'bolt_rack' && l !== 'true_shadow')).toEqual([]); // Körbe räumt das Jagdgerüst weg
      expect(w.state.actors.filter((a) => a.ownerId === gone && !a.dead)).toEqual([]); expect(currentOrder(w)).toBeNull(); for (const h of w.heroes) { expect(w.has(h, 'root') || w.has(h, 'slow')).toBe(false); expect(Number.isFinite(h.x + h.z + h.hp)).toBe(true); }
    }
  });
  it.each(HERE)('%s: gleicher Startwert, gleicher Verlauf; Merkzettel bleibt JSON-fähig', (id) => { const go = () => { const f = battle(id, 2, 9, true, { max: 45 }); expect(() => JSON.stringify(f.boss.mem)).not.toThrow(); return f.w.state.actors.map((a) => [a.defId, a.x, a.z, a.hp]); }; expect(go()).toEqual(go()); });

  it('Alma: Ein gestoßenes Fass rollt zu ihr und wirft sie um; ohne Stoß trifft es, wer daneben steht', () => {
    const { w, team, boss } = duel('cap_powder', 2), [h, o] = team as [Actor, Actor], c = w.map.arena!; put(o, c.x - 9, c.z);
    const place = () => { put(boss, c.x, c.z - 4); put(h, c.x, c.z + 2.9); }; place(); setBarrel(w, boss, c.x, c.z + 1.5); let i = 0; hush(w, boss, 2.4, () => { if (++i < 40 || boss.action?.id === 'stagger') { put(h, c.x, c.z + 2.9); input(w, h.id, {}); } else { put(h, c.x, c.z + 2.9); input(w, h.id, { aimX: boss.x, aimZ: boss.z, buttons: i % 20 < 4 ? BTN.attack : 0 }); } if (boss.action?.id !== 'stagger') put(boss, c.x, c.z - 4); });
    expect(boss.hp).toBeLessThan(9.5e5); expect(w.has(boss, 'vulnerable')).toBe(true); expect(h.hp).toBe(h.stats.maxHp); expect(barrels(w, boss)).toHaveLength(0); expect(w.state.zones.filter((z) => z.look === 'barrel_ring')).toHaveLength(0);
    hush(w, boss, 4, place); setBarrel(w, boss, c.x, c.z + 1.5); const hp = boss.hp; hush(w, boss, 6, () => { place(); input(w, h.id, {}); }); expect(h.hp).toBeLessThan(h.stats.maxHp); expect(boss.hp).toBe(hp);
  });
  it('Bodo: Die Kette schmerzt, wenn sie zu lang wird, und bringt ihn zu Fall, wenn sie über ihm liegt', () => {
    const { w, team, boss } = duel('cap_chainer', 2), [h, o] = team as [Actor, Actor], c = w.map.arena!, at = (x: number, d: number, side = 0) => () => { put(boss, c.x, c.z); put(h, c.x + side, c.z - d); put(o, c.x + side, c.z + d); void x; };
    at(0, 1.5, 4)(); expect(chain(w, boss, h, o).look).toBe('shackle_chain'); hush(w, boss, 2, at(0, 1.5, 4)); expect(h.hp).toBe(h.stats.maxHp); expect(links(w, boss)[0]!.shape).toMatchObject({ k: 'rect', l: 3 });
    hush(w, boss, 2, at(0, CHAIN.max[0] / 2 + 0.5, 4)); expect(h.hp).toBeLessThan(h.stats.maxHp); expect(o.hp).toBeLessThan(o.stats.maxHp); expect(links(w, boss)[0]!.progress).toBe(1); expect(boss.hp).toBe(1e6);
    hush(w, boss, 0.5, at(0, 3)); expect(links(w, boss)).toHaveLength(1); hush(w, boss, 0.7, at(0, 3)); expect(boss.action?.id).toBe('stagger'); expect(boss.hp).toBeLessThan(9.5e5); expect(links(w, boss)).toHaveLength(0);
  });
  it('Bodo: allein mit Begleiter kettet er beide, ganz allein an einen Pflock, zu viert im Versteck zwei Paare', () => {
    const a = duel('cap_chainer', 1), l = pairs(a.w, a.boss); expect(l.map(([x, y]) => [x.kind, y?.kind])).toEqual([['player', 'companion']]); chain(a.w, a.boss, l[0]![0], l[0]![1]); hush(a.w, a.boss, 0.2); expect(currentOrder(a.w)?.kind).toBe('hold');
    const b = duel('cap_chainer', 1), h = b.team[0]!, c = b.w.map.arena!; b.w.removeActor(b.w.heroes.find((x) => x !== h)!.id); expect(pairs(b.w, b.boss)[0]![1]).toBeNull(); const z = chain(b.w, b.boss, h, null), peg = z.mem.peg; expect(b.w.state.zones.filter((q) => q.look === 'chain_peg')).toHaveLength(1);
    const an = angleTo(peg.x, peg.z, c.x, c.z); hush(b.w, b.boss, 1.3, () => { put(b.boss, peg.x + Math.sin(an) * 2.2, peg.z + Math.cos(an) * 2.2); put(h, peg.x + Math.sin(an) * 4.6, peg.z + Math.cos(an) * 4.6); }); expect(b.boss.action?.id).toBe('stagger'); expect(b.w.state.zones.filter((q) => q.look === 'chain_peg')).toHaveLength(0);
    const d = duel('cap_chainer', 4, 2), p = pairs(d.w, d.boss); expect(p).toHaveLength(2); expect(new Set(p.flat().map((x) => x!.id)).size).toBe(4);
  });
  it('Selma: Der Korb fängt den Schuss ab und zerbricht beim zweiten; nach drei Fehlschüssen kurbelt sie fünf Sekunden', () => {
    const { w, team, boss } = duel('cap_watcher', 2), [h, o] = team as [Actor, Actor], c = w.map.arena!; hush(w, boss, 1); w.state.zones = w.state.zones.filter((z) => z.look !== 'gabion'); put(o, c.x + 9, c.z);
    const basket = () => w.spawnZone({ look: 'gabion', element: 'physical', team: 'heroes', ownerId: boss.id, x: c.x, z: c.z + 2, shape: { k: 'circle', r: 0.9 }, life: 1e5, tags: ['mark'], progress: 1, mem: { blockShots: true } }), stay = () => { if (boss.action?.id !== 'stagger') put(boss, c.x, c.z - 6); put(h, c.x, c.z + 4); w.status(o, 'invisible', 1); };
    const shoot = () => { stay(); Object.assign(boss, { action: null, cooldowns: {} }); boss.intent.cast = null; hush(w, boss, 0.3, stay); for (let i = 0; i < 3.2 * 60; i++) { stay(); boss.mem.next = i ? 1e9 : 0; if (!i) boss.cooldowns = { tw_volley: 9, tw_butt: 9, tw_shift: 9, tw_baskets: 9 }; w.step(); w.drain(); if (boss.action?.id === 'stagger') break; } };
    const z = basket(); hush(w, boss, 0.1, stay); expect(covered(w, boss, h)).toBe(true); shoot(); expect(h.hp).toBe(h.stats.maxHp); expect(z.progress).toBe(0.5); expect(boss.mem.miss).toBe(1); shoot(); expect(baskets(w, boss)).toHaveLength(0);
    basket(); shoot(); expect(boss.action?.id).toBe('stagger'); const t0 = w.state.time; hush(w, boss, 4.6, stay); expect(boss.action?.id, `${w.state.time - t0}`).toBe('stagger'); hush(w, boss, 0.8, stay); expect(boss.action).toBeNull(); expect(MISSES).toBe(3);
    w.state.zones = w.state.zones.filter((q) => q.look !== 'gabion'); shoot(); expect(h.hp).toBeLessThan(h.stats.maxHp); expect(boss.mem.miss ?? 0).toBe(0);
  });
  it('Hanno: Nichts außer dem Schatten verrät den echten; falsch getroffen fliegen Scherben, richtig getroffen liegt er offen', () => {
    const { w, team, boss } = duel('cap_twins', 1, 1, 7), h = team[0]!, c = w.map.arena!, mate = w.state.actors.find((a) => a.kind === 'companion')!; put(h, c.x, c.z); put(mate, c.x + 1.5, c.z); w.status(boss, 'burn', 5); boss.hp = 7e5; boss.mem.threat = { [h.id]: 500 }; split(w, boss); const l = images(w, boss); expect(l).toHaveLength(2);
    for (const a of [boss, ...l]) { expect(targetable(a)).toBe(false); expect(a.hp / a.stats.maxHp).toBe(boss.hp / boss.stats.maxHp); expect([a.name, a.radius, a.scale]).toEqual([boss.name, boss.radius, boss.scale]); expect(a.statuses.map((s) => s.id)).toEqual(['invisible']); }
    hush(w, boss, 0.6, () => { put(h, c.x, c.z); input(w, h.id, {}); }); const sh = w.state.zones.filter((z) => z.look === 'true_shadow'); expect(sh).toHaveLength(1); expect(sh[0]!.followId).toBe(boss.id);
    // Zielhilfe: Von jedem Platz aus gewinnt der nächste, nicht der Boss
    for (const a of [boss, ...l]) { const an = angleTo(c.x, c.z, a.x, a.z), me = { ...h, x: c.x + Math.sin(an) * 1.5, z: c.z + Math.cos(an) * 1.5, facing: an }; expect(pickTarget({ actors: w.state.actors, me, mode: 'smart', map: w.map, gates: [], dirX: 0, dirZ: 0, current: 0 })?.id).toBe(a.id); }
    // Der Begleiter wartet, bis der Spieler sich entschieden hat
    hush(w, boss, 3, () => { put(h, c.x, c.z); input(w, h.id, {}); }); expect(boss.hp).toBe(7e5); expect(images(w, boss)).toHaveLength(2); expect(mate.mem.target ?? 0).toBe(0);
    w.damage(mate, l[0]!, { amount: 50, flat: true, element: 'physical' }); hush(w, boss, 0.1); expect(images(w, boss)).toHaveLength(2);
    w.damage(h, l[0]!, { amount: 50, flat: true, element: 'physical' }); hush(w, boss, 0.1); expect(images(w, boss)).toHaveLength(1); expect(w.state.zones.filter((z) => z.look === 'shard_wave')).toHaveLength(3); expect(boss.action?.id).not.toBe('stagger');
    hush(w, boss, 1.3); w.damage(h, boss, { amount: 50, flat: true, element: 'physical' }); hush(w, boss, 0.1); expect(boss.action?.id).toBe('stagger'); expect(images(w, boss)).toHaveLength(0); expect(w.state.zones.some((z) => z.look === 'true_shadow')).toBe(false);
  });
  it('Ottmar: Jeder Pelz hält eine Art ganz ab, die anderen schälen ihn; danach friert er und zieht neue an', () => {
    const { w, team, boss } = duel('cap_quarter', 1), h = team[0]!, wp = Classes.get('guardian').weapons.find((x) => x.type === h.setup!.weapon)!, by = { light: wp.light, heavy: wp.heavy, ability: h.setup!.abilities[0] }, hitBy = (k: keyof typeof by, amount: number) => { const v = boss.hp; w.damage(h, boss, { amount, flat: true, element: 'physical', ability: by[k] }); return v - boss.hp; };
    for (const k of ['light', 'heavy', 'ability'] as const) expect(kindOf(by[k])).toBe(k); expect(kindOf(undefined)).toBeNull(); expect(kindOf('cg_strike')).toBe('light');
    const top = () => boss.mem.furs?.[0], order: string[] = []; for (let i = 0; i < 3; i++) { const k = top() as keyof typeof by, other = k === 'light' ? 'heavy' : 'light'; order.push(k); expect(w.state.zones.filter((z) => z.look === `fur_${k}`)).toHaveLength(1); expect(hitBy(k, 1e5)).toBe(0); expect(hitBy(other, 1e4)).toBeGreaterThan(0); for (let j = 0; j < 40 && top() === k; j++) { hitBy(other, 2e4); hush(w, boss, 0.02); } }
    expect(order).toEqual(['light', 'heavy', 'ability']); hush(w, boss, 0.1); expect(top()).toBeUndefined(); expect(w.state.zones.some((z) => z.look === 'fur_bare')).toBe(true); expect(boss.action?.id).toBe('stagger'); expect(hitBy('light', 1e4)).toBeGreaterThan(5e3);
    for (let i = 0; i < 20 * 60 && !top(); i++) { boss.mem.next = 0; w.step(); w.drain(); } expect(top()).toBe('light');
  });
});
