/** Badehaus, Bootshaus, Kettenschmiede und Köhlerhütte: Regel des Ortes und Wärter, gespielt am echten Ort hinter der Tür. */
import { GUARD_FLOOR } from '../src/data/stages';
import { THAW } from '../src/sim/world/doors';
import { describe, expect, it } from 'vitest';
import type { Actor, Zone } from '../src/contracts/sim';
import { BTN } from '../src/contracts/sim';
import type { ClassId, DoorId } from '../src/contracts/ids';
import { angleTo, dist } from '../src/core/math';
import { DOORS } from '../src/data/doors';
import { DOOR_LINES } from '../src/data/story/doorLines';
import { currentOrder } from '../src/sim/ai/orders';
import { Abilities, Enemies, Regions } from '../src/sim/registry';
import { solidAt } from '../src/sim/movement';
import { World } from '../src/sim/World';
import { raiseWater, plinths } from '../src/sim/world/doors/bath';
import { crack, holes } from '../src/sim/world/doors/boathouse';
import { drop, fields } from '../src/sim/world/doors/chainforge';
import { bellows, blow, inSmoke, SMOKE } from '../src/sim/world/doors/kiln';
import { annexOf, withDoor } from '../src/sim/world/gen/annex';
import { bareLevel } from '../src/sim/world/generator';
import { use } from '../src/sim/world/interactables';
import { isInside } from '../src/sim/world/rescue';
import { drive, hero } from './ai.bot';
import { input, run, spec } from './helpers';

/** Wer hier steht, hat die Frostkrone hinter sich: so viel stärker als ein mittelmäßig ausgerüsteter Held, wie Wärter und Hauptleute mindestens aushalten */ const EARNED = (GUARD_FLOOR.hp + GUARD_FLOOR.power) / 2;
const ALL: ClassId[] = ['guardian', 'arcanist', 'shade', 'soulcaller'], HERE: DoorId[] = ['bath', 'boathouse', 'chainforge', 'kiln'];
/** Betritt den Ort durch die Tür, wie im Spiel. */
function inside(id: DoorId, n: number, seed = 3, tough = false) {
  const region = DOORS[id].region, level = Math.max(20, Regions.get(region).level) /* früher trägt niemand Linns Laterne */, sp = spec(region, seed + 1000 * Number(process.env.SEED_SHIFT ?? 0)), map = withDoor(bareLevel(sp), id), room = annexOf(map)!, w = new World(sp, map); w.mem.spawned = Object.fromEntries(map.rooms.map((r) => [r.id, true]));
  const team = ALL.slice(0, n).map((c) => hero(w, c, level, EARNED)); if (n === 1) w.addCompanion(team[0]!.id, 'c_healer', level); for (const p of team) { (p.setup as { story: string[] }).story = ['boss_frost_nurse']; if (tough) p.stats.maxHp = p.hp = 1e7; }
  const door = w.state.interactables.find((i) => i.kind === 'ice_door' && !i.data.exit)!; for (const h of w.heroes) { const q = w.freeSpot(door.x + Math.sin(door.rot) * 1.6, door.z + Math.cos(door.rot) * 1.6, h.radius); h.x = h.px = q.x; h.z = h.pz = q.z; }
  w.drain(); use(w, door, team[0]!); const d = w.drain().find((e) => e.type === 'dialog'); if (d?.type !== 'dialog') throw new Error('Kein Angebot an der Tür'); w.command(team[0]!.id, { cmd: 'dialog', dialogId: d.dialog.id, option: 'enter' }); for (let k = 0; k < THAW * 60 + 5 && !w.mem.door; k++) w.step();
  const boss = w.state.actors.find((a) => a.boss)!; return { w, team, room, boss };
}
const put = (a: Actor, x: number, z: number) => { a.x = a.px = x; a.z = a.pz = z; a.vx = a.vz = a.kx = a.kz = 0; };
const looks = (w: World, l: string) => w.state.zones.filter((z) => z.look === l);
/** Kampf mit Bots. `wise`: Sie kennen die Regel und nutzen sie. */
function battle(id: DoorId, n: number, seed: number, wise = true, max = 300) {
  const { w, team, room, boss } = inside(id, n, seed), casts = new Set<string>(), fell: number[] = [], fx: Record<string, number> = {}; let t = 0, downs = 0, tricks = 0, was = false, wasOut = 0, still = 0, idle = 0;
  for (; t < max && !boss.dead && w.state.run.phase === 'active'; t += 1 / 60) {
    team.forEach((h, k) => {
      drive(w, h, { seed: seed + k * 50, orders: wise || id === 'bath' }); if (!wise || !w.isAlive(h)) return; const far = dist(h.x, h.z, boss.x, boss.z), inp = w.inputs.get(h.id)!;
      // Glatter Boden: Abstand halten, bis sie stürzt
      if (id === 'bath' && looks(w, 'bath_ice').length && boss.action?.id !== 'stagger' && far < 7 && w.mem.door.m.walked >= 0 && !(inp.buttons & BTN.dodge)) { const an = angleTo(boss.x, boss.z, h.x, h.z); input(w, h.id, { mx: Math.sin(an), mz: Math.cos(an) }); }
      // Offenes Loch: dahinter stellen, damit er beim Sturmlauf hineinrennt
      if (id === 'boathouse' && k === 0 && !(inp.buttons & BTN.dodge) && boss.action?.id !== 'stagger' && w.state.time > (w.mem.door.m.firm ?? 0)) { const q = holes(w).filter((z) => dist(z.x, z.z, room.x, room.z) < room.r - 4).sort((p, r) => dist(p.x, p.z, h.x, h.z) - dist(r.x, r.z, h.x, h.z))[0]; if (q) { const an = angleTo(boss.x, boss.z, q.x, q.z), x = q.x + Math.sin(an) * 3, z = q.z + Math.cos(an) * 3; let go = angleTo(h.x, h.z, x, z); const to = angleTo(h.x, h.z, q.x, q.z); if (dist(h.x, h.z, q.x, q.z) < 3 && Math.cos(go - to) > 0.3) go = to + (Math.sin(go - to) >= 0 ? 1.7 : -1.7); if (dist(h.x, h.z, x, z) > 0.8) input(w, h.id, { mx: Math.sin(go), mz: Math.cos(go) }); } }
      if (id === 'kiln' && currentOrder(w)?.kind === 'hold' && bellows(w).some((i) => i.state === 0 && dist(i.x, i.z, h.x, h.z) < 2)) input(w, h.id, { buttons: BTN.interact });
    });
    w.step(); const out = boss.action?.id === 'stagger'; if (out && !was) tricks++; was = out; still = boss.action ? 0 : still + 1 / 60; idle = Math.max(idle, still);
    for (const h of w.heroes) if (!h.dead && (dist(h.x, h.z, room.x, room.z) > room.r + 1.5 || solidAt(w.map, h.x, h.z))) wasOut++; // Wandnischen zählen als drinnen
    for (const e of w.drain()) { if (e.type === 'cast' && e.phase === 'active' && e.actorId === boss.id) casts.add(e.ability); if (e.type === 'fx') fx[e.fx] = (fx[e.fx] ?? 0) + 1; if (e.type === 'downed') { downs++; fell.push(Math.round(t)); } }
  }
  return { w, boss, room, t, won: boss.dead, downs, tricks, casts, wasOut, fell, fx, idle };
}
const say = (l: ReturnType<typeof battle>[]) => l.map((f) => `${f.won ? 'Sieg' : 'verloren'} ${f.t.toFixed(0)} s, Stürze ${f.downs}, Taumeln ${f.tricks}`).join(' | ');

for (const id of HERE) describe(`${DOORS[id].name}: Kampf`, () => {
  it.each([1, 2, 3, 4])('zu %i', (n) => {
    const l = [1, 2, 3].map((s) => battle(id, n, s)); console.log(id, n, say(l), l.map((f) => f.fell.join(',')).join(' / '));
    // Ein einzelner Kampf streut (Köhlerhütte allein, 24 Startwerte: 92 bis 150 s, im Mittel 111), das Mittel nicht
    expect(l.reduce((s, f) => s + f.t, 0) / l.length).toBeLessThan(130);
    for (const f of l) { expect(f.won).toBe(true); expect(f.t).toBeGreaterThan(45); expect(f.t).toBeLessThan(155); expect(f.downs).toBeLessThanOrEqual(3); expect(f.idle, 'er hängt nie fest').toBeLessThan(12); expect(f.wasOut, 'niemand gerät hinaus').toBe(0); }
    const used = new Set(l.flatMap((f) => [...f.casts])); for (const a of Enemies.get(DOORS[id].warden).abilities) expect([...used], a).toContain(a);
  });
});

/** Gegner reglos und harmlos machen: Nur die Regel wirkt noch. */
const calmBoss = (b: Actor) => { b.mem.next = 1e9; b.mem.queue = []; b.action = null; };
const hush = (w: World, b: Actor, sec: number, each?: (i: number) => void) => { const ev = []; for (let i = 0; i < Math.round(sec * 60); i++) { calmBossKeep(b); each?.(i); w.step(); ev.push(...w.drain()); } return ev; }, calmBossKeep = (b: Actor) => { if (b.action?.id !== 'stagger') calmBoss(b); };
/** Ohne Begleiter: Schilde und Heilung verfälschten sonst die Messung. */
const alone = (id: DoorId, seed = 3, tough = false) => { const r = inside(id, 1, seed, tough); for (const c of r.w.state.actors.filter((a) => a.kind === 'companion')) r.w.removeActor(c.id); return r; };
/** Zeit bis zum Ende des Auftritts */ const INTRO = 3.4;
const finish = (w: World, by: Actor, b: Actor) => { for (let k = 0; k < 4 && !b.dead; k++) { w.clearStatus(b, 'invulnerable'); w.damage(by, b, { amount: 1e9, flat: true, element: 'arcane' }); run(w, 3.6); } expect(b.dead).toBe(true); run(w, 0.2); };
/** Schaden desselben Treffers jetzt */
const blowOf = (w: World, by: Actor, b: Actor) => { let sum = 0; for (let i = 0; i < 12; i++) { const hp = b.hp; w.damage(by, b, { amount: 100, flat: true, element: 'physical', canCrit: false, secondary: true }); sum += hp - b.hp; b.hp = hp; b.poise = b.maxPoise; } return sum; };

describe('Die Regeln', () => {
  it('Badehaus: Wasser steigt mit Vorlauf, schadet nur neben den Podesten, danach stürzt sie auf dem Eis', () => {
    const { w, team, room, boss } = inside('bath', 2), [a, b] = team as [Actor, Actor], p = plinths(room); run(w, INTRO); const usual = blowOf(w, a, boss);
    const keep = () => { put(a, p[0]!.x, p[0]!.z); put(b, p[0]!.x, room.z); put(boss, room.x, room.z - 6); }; keep(); expect(raiseWater(w, room)).toBe(true); expect(raiseWater(w, room)).toBe(false); const flood = looks(w, 'ice_flood')[0]!; expect(flood.arm).toBeGreaterThanOrEqual(0.8);
    a.hp = a.stats.maxHp * 0.9; b.hp = b.stats.maxHp * 0.9; const hp = [a.hp, b.hp]; hush(w, boss, flood.arm - 0.1, keep); expect(looks(w, 'bath_refuge')).toHaveLength(4); expect(b.hp).toBeGreaterThanOrEqual(hp[1]!); hush(w, boss, 4, keep); expect(a.hp).toBeGreaterThanOrEqual(hp[0]!); expect(b.hp).toBeLessThan(hp[1]! * 0.92); expect(w.has(b, 'slow')).toBe(true); expect(w.has(a, 'slow')).toBe(false); expect(w.has(boss, 'slow'), 'auch sie watet').toBe(true);
    // Wer die ganze Flut im Wasser steht, verliert viel, stirbt aber nicht allein daran
    hush(w, boss, 3.2, keep); expect(b.downed).toBe(false); expect(looks(w, 'bath_ice')).toHaveLength(1); expect(looks(w, 'bath_refuge')).toHaveLength(0); const ev = hush(w, boss, 5, (i) => { put(a, room.x, room.z + 9); put(b, room.x + 1, room.z + 9); if (i < 1) put(boss, room.x, room.z - 6); });
    expect(ev.some((e) => e.type === 'fx' && e.fx === 'warden_slip')).toBe(true); expect(boss.action?.id).toBe('stagger'); expect(blowOf(w, a, boss)).toBeGreaterThan(usual * 1.2); finish(w, a, boss); for (const l of ['ice_flood', 'bath_ice', 'bath_refuge', 'plinth_ice']) expect(looks(w, l), l).toHaveLength(0);
  });
  it('Badehaus: Es bleiben immer zwei Podeste frei', () => {
    const { w, boss } = inside('bath', 1, 5, true); let most = 0; for (let i = 0; i < 90 * 60 && !boss.dead; i++) { if (i === 600) boss.hp = boss.stats.maxHp * 0.45; w.step(); w.drain(); most = Math.max(most, looks(w, 'plinth_ice').length); } expect(most).toBeGreaterThan(0); expect(most).toBeLessThanOrEqual(2);
  });
  it('Bootshaus: Riss mit Vorlauf, dann ein Loch; wer hineingerät, steht am Rand im Raum wieder auf', () => {
    const { w, team, room, boss } = alone('boathouse'), h = team[0]!; run(w, INTRO); boss.mem.den = { x: room.x, z: room.z, r: room.r };
    for (const [k, d] of [[0, 4], [1.3, 9], [2.6, room.r - 2.2], [4.4, room.r - 2], [5.5, room.r - 1.8]] as const) {
      w.state.zones = []; h.hp = h.stats.maxHp * 0.95; w.clearStatus(h, 'invulnerable'); put(boss, room.x, room.z); const x = room.x + Math.sin(k) * d, z = room.z + Math.cos(k) * d; if (!crack(w, boss, x, z)) continue; expect(crack(w, boss, x + 1, z), 'nie zwei Löcher übereinander').toBe(false); const q = holes(w)[0]!, hp = h.hp; expect(q.arm).toBeGreaterThanOrEqual(0.8);
      hush(w, boss, q.arm - 0.1, () => put(h, x, z)); expect(h.hp).toBeGreaterThanOrEqual(hp); hush(w, boss, 0.3, (i) => { if (i < 3) put(h, x, z); }); expect(h.hp).toBeLessThan(hp); expect(dist(h.x, h.z, x, z)).toBeGreaterThan(1.7); expect(isInside(w, room.id, h)).toBe(true); expect(dist(h.x, h.z, room.x, room.z)).toBeLessThan(room.r);
    }
  });
  it('Bootshaus: Wer ausweicht, rollt darüber; Hakon steckt vier Sekunden fest und kommt wieder heraus', () => {
    const { w, team, room, boss } = alone('boathouse'), h = team[0]!; run(w, INTRO); const usual = blowOf(w, h, boss); w.state.zones = []; put(boss, room.x, room.z - 4); crack(w, boss, room.x, room.z); hush(w, boss, 1.4, () => { put(h, room.x, room.z + 9); put(boss, room.x, room.z - 7); });
    put(boss, room.x, room.z); const ev = hush(w, boss, 0.1); expect(ev.some((e) => e.type === 'fx' && e.fx === 'warden_sinks')).toBe(true); expect(boss.action?.id).toBe('stagger'); expect(looks(w, 'warden_sunk')).toHaveLength(1); expect(blowOf(w, h, boss)).toBeGreaterThan(usual * 1.2);
    hush(w, boss, 3.4); expect(boss.action?.id).toBe('stagger'); hush(w, boss, 1); expect(boss.action?.id).not.toBe('stagger'); expect(holes(w)).toHaveLength(0); expect(isInside(w, room.id, boss)).toBe(true);
    crack(w, boss, h.x, h.z); finish(w, h, boss); expect(holes(w)).toHaveLength(0);
  });
  it('Bootshaus: Steht ein Loch zwischen Hakon und dem Helden, rennt er bald hinein', () => {
    const { w, team, room, boss } = alone('boathouse', 2, true), h = team[0]!; run(w, INTRO); let sinks = 0;
    for (let i = 0; i < 60 * 60; i++) { const q = holes(w).find((z: Zone) => z.t > z.arm && !z.tags.includes('taken')); if (!q && i % 60 === 0) crack(w, boss, room.x, room.z); if (q) { const an = angleTo(boss.x, boss.z, q.x, q.z); put(h, q.x + Math.sin(an) * 2.4, q.z + Math.cos(an) * 2.4); } w.step(); for (const e of w.drain()) if (e.type === 'fx' && e.fx === 'warden_sinks') sinks++; } expect(sinks).toBeGreaterThanOrEqual(2);
  });
  it('Kettenschmiede: Hämmer fallen angekündigt im Takt; in Phase 2 bleibt eine Lücke; Sigrun taumelt darunter', () => {
    const { w, team, room, boss } = alone('chainforge'), h = team[0]!, f = fields(w, boss); run(w, INTRO); const usual = blowOf(w, h, boss);
    const beat = (sec: number) => { const seen = new Set<number>(); let most = 0; hush(w, boss, sec, () => { put(h, room.x, room.z + 11); put(boss, room.x, room.z); for (const z of looks(w, 'drop_hammer')) { seen.add(z.id); expect(z.arm).toBeGreaterThanOrEqual(0.8); } most = Math.max(most, new Set(looks(w, 'drop_hammer').map((z) => `${z.x.toFixed(1)},${z.z.toFixed(1)}`)).size); }); return { n: seen.size, most }; };
    beat(4); const one = beat(12); expect(one.n).toBeGreaterThan(6); expect(one.most).toBe(2); boss.hp = boss.stats.maxHp * 0.45; run(w, 3.4); const two = beat(12); expect(two.n).toBeGreaterThan(20); expect(two.most).toBe(4);
    w.state.zones = []; h.hp = h.stats.maxHp; w.mem.door.m.next = 1e9; drop(w, boss, f[0]!); expect(drop(w, boss, f[0]!)).toBe(false); hush(w, boss, 1.4, () => { put(h, f[0]!.x, f[0]!.z); put(boss, f[0]!.x, f[0]!.z); }); expect(h.hp).toBe(h.stats.maxHp); hush(w, boss, 0.3); expect(h.hp).toBeLessThan(h.stats.maxHp * 0.98); expect(boss.action?.id).toBe('stagger'); expect(blowOf(w, h, boss)).toBeGreaterThan(usual * 1.2);
    drop(w, boss, f[2]!); finish(w, h, boss); expect(looks(w, 'drop_hammer')).toHaveLength(0);
  });
  it('Köhlerhütte: Rauch wächst, nimmt Luft und Ausdauer und schützt Egil; der Blasebalg macht ihn verwundbar', () => {
    const { w, team, room, boss } = inside('kiln', 2), [h, o] = team as [Actor, Actor]; expect(bellows(w)).toHaveLength(3); run(w, INTRO); const usual = blowOf(w, h, boss), keep = () => { put(boss, room.x, room.z); put(h, room.x + 1.6, room.z); put(o, room.x, room.z + 11); };
    hush(w, boss, 4.5, keep); expect(looks(w, 'smoke_fill')).toHaveLength(1); const r0 = (looks(w, 'smoke_fill')[0]!.shape as { r: number }).r; h.hp = h.stats.maxHp; h.stamina = 40; o.stamina = 40; hush(w, boss, 6, keep); expect((looks(w, 'smoke_fill')[0]!.shape as { r: number }).r).toBeGreaterThan(r0 + 1);
    expect(w.has(h, 'breathless')).toBe(true); expect(h.hp).toBeLessThan(h.stats.maxHp * 0.95); expect(h.stamina).toBeLessThan(43); expect(w.has(o, 'breathless')).toBe(false); expect(o.stamina).toBeGreaterThan(60); expect(w.has(boss, 'fortify')).toBe(true); expect(blowOf(w, h, boss)).toBeLessThan(usual * 0.6);
    // Der dichteste Rauch lässt am Rand Luft, dort stehen die Bälge
    hush(w, boss, 25, keep); expect((looks(w, 'smoke_fill')[0]!.shape as { r: number }).r).toBe(SMOKE.to); expect(h.downed).toBe(false); for (const i of bellows(w)) expect(inSmoke(w, i.x, i.z)).toBe(false);
    const i = bellows(w)[0]!; put(o, i.x, i.z + 1); input(w, o.id, { buttons: BTN.interact }); hush(w, boss, 1); input(w, o.id, {}); expect(i.state).toBe(1); expect(looks(w, 'smoke_fill')).toHaveLength(0); expect(w.has(h, 'breathless')).toBe(false); expect(boss.action?.id).toBe('stagger'); expect(blowOf(w, h, boss)).toBeGreaterThan(usual * 1.2);
    blow(w, i); hush(w, boss, 5, keep); expect(looks(w, 'smoke_fill'), 'sieben Sekunden klare Luft').toHaveLength(0); hush(w, boss, 3, keep); expect(looks(w, 'smoke_fill')).toHaveLength(1); hush(w, boss, 11, keep); expect(i.state).toBe(0);
    finish(w, h, boss); expect(looks(w, 'smoke_fill').length + looks(w, 'smoke_trail').length).toBe(0); expect(bellows(w).every((b) => b.state === 2)).toBe(true);
  });
  it('Köhlerhütte: Wer die Blasebälge nutzt, gewinnt leichter', () => {
    const sum = (wise: boolean) => [2, 3].flatMap((n) => [1, 2, 3].map((s) => battle('kiln', n, s, wise))).reduce((a, f) => ({ t: a.t + f.t, downs: a.downs + f.downs, lost: a.lost + +!f.won }), { t: 0, downs: 0, lost: 0 }), good = sum(true), bad = sum(false); console.log('kiln', good, bad); expect(good.lost).toBe(0); expect(good.downs + good.t / 60).toBeLessThan(bad.downs + bad.lost * 3 + bad.t / 60);
  });
  it.each(HERE)('%s: Der Begleiter steht selten in der Regel', (id) => {
    const { w, team, boss } = inside(id, 1, 7), c = w.state.actors.find((a) => a.kind === 'companion')!; let bad = 0, all = 0;
    for (let i = 0; i < 80 * 60 && !boss.dead; i++) { drive(w, team[0]!, { seed: 7 }); w.step(); for (const e of w.drain()) if (e.type === 'fx' && e.fx === 'ice_climb' && dist(e.x, e.z, c.x, c.z) < 0.5) bad += 60; if (!w.isAlive(c)) continue; all++; if (id === 'bath' ? looks(w, 'ice_flood').some((z) => z.t > z.arm) && !looks(w, 'bath_refuge').some((z) => dist(z.x, z.z, c.x, c.z) < 2.2) : id === 'kiln' && inSmoke(w, c.x, c.z)) bad++; }
    console.log(id, 'Begleiter in der Regel', (bad / all).toFixed(2)); expect(bad / all).toBeLessThan(0.35);
  });
  it.each(HERE)('%s: gleicher Startwert, gleicher Verlauf; Zustand bleibt JSON-fähig; Zeilen wie im Buch', (id) => {
    const go = () => { const f = battle(id, 2, 9, true, 40); expect(() => JSON.stringify([f.boss.mem, f.w.mem.door.m])).not.toThrow(); return f.w.state.actors.map((a) => [a.defId, a.x, a.z, a.hp]); }; expect(go()).toEqual(go());
    const { first } = DOOR_LINES[DOORS[id].warden as keyof typeof DOOR_LINES]; for (const t of [first.intro, first.phase2, first.death]) expect(t.length).toBeGreaterThan(0);
    for (const a of Enemies.get(DOORS[id].warden).abilities) expect(Abilities.get(a).windup, a).toBeGreaterThanOrEqual(0.8);
  });
});
