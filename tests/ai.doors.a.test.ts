/** Mühle, Jägerhaus, Archiv, Glockenturm: Regel des Ortes und Kampf gegen den Wärter, am echten Ort hinter der Tür. */
import { THAW } from '../src/sim/world/doors';
import { describe, expect, it } from 'vitest';
import type { ClassId, DoorId, WardenId } from '../src/contracts/ids';
import type { Actor } from '../src/contracts/sim';
import { BTN } from '../src/contracts/sim';
import { angleDiff, dist } from '../src/core/math';
import { DOORS } from '../src/data/doors';
import { DOOR_LINES } from '../src/data/story/doorLines';
import { newCharacter, newProfile } from '../src/meta/profile';
import { buildSetup } from '../src/meta/setup';
import { stoneOf } from '../src/data/bosses/mill_warden';
import { GUARD_FLOOR } from '../src/data/stages';
import { gearCurve } from '../src/sim/ai';
import { tryCast } from '../src/sim/combat/actions';
import { Enemies, Regions } from '../src/sim/registry';
import { World } from '../src/sim/World';
import { inLight, lamps, setLamp } from '../src/sim/world/doors/archive';
import { MAT_R, mats, onMat, tollIn } from '../src/sim/world/doors/belfry';
import { setTrap, traps } from '../src/sim/world/doors/lodge';
import { braked, spinOf } from '../src/sim/world/doors/mill';
import { bareLevel } from '../src/sim/world/generator';
import { annexOf, withDoor } from '../src/sim/world/gen/annex';
import { use } from '../src/sim/world/interactables';
import { drive } from './ai.bot';
import { input, run, spec } from './helpers';

/** Wer hier steht, hat die Frostkrone hinter sich: so viel stärker als ein mittelmäßig ausgerüsteter Held, wie Wärter und Hauptleute mindestens aushalten */ const EARNED = (GUARD_FLOOR.hp + GUARD_FLOOR.power) / 2;
const ALL: ClassId[] = ['guardian', 'arcanist', 'shade', 'soulcaller'], SHIFT = 1000 * Number(process.env.SEED_SHIFT ?? 0);
/** Gruppe vor der Tür, dann gemeinsam hinein; die übrige Karte schläft. */
function enter(id: DoorId, n: number, seed = 1, o: { companion?: boolean; classes?: ClassId[] } = {}) {
  let s = seed + SHIFT, map = withDoor(bareLevel(spec(DOORS[id].region, s)), id); while (!annexOf(map)) map = withDoor(bareLevel(spec(DOORS[id].region, (s += 100))), id);
  const w = new World(spec(DOORS[id].region, s), map), level = Math.max(20, Regions.get(DOORS[id].region).level) /* früher trägt niemand Linns Laterne */; w.mem.spawned = Object.fromEntries(map.rooms.map((r) => [r.id, true]));
  const team = (o.classes ?? ALL).slice(0, n).map((cls) => { const c = newCharacter('Bot', cls); c.level = level; const u = buildSetup(newProfile(), c), k = gearCurve(level) * EARNED; u.stats.power *= k; u.stats.maxHp *= k; u.story = ['boss_frost_nurse']; return w.addPlayer(u); }); if (n === 1 && o.companion !== false) w.addCompanion(team[0]!.id, 'c_healer', level);
  const door = w.state.interactables.find((i) => i.kind === 'ice_door' && !i.data.exit)!, room = annexOf(map)!; for (const h of w.heroes) { h.x = h.px = door.x + Math.sin(door.rot) * 1.6; h.z = h.pz = door.z + Math.cos(door.rot) * 1.6; }
  use(w, door, team[0]!); const d = w.drain().find((e) => e.type === 'dialog'); if (d?.type === 'dialog') w.command(team[0]!.id, { cmd: 'dialog', dialogId: d.dialog.id, option: 'enter' }); for (let k = 0; k < THAW * 60 + 5 && !w.mem.door; k++) w.step();
  const b = w.state.actors.find((a) => a.boss)!; expect(b.defId).toBe(DOORS[id].warden); return { w, team, b, room, m: w.mem.door.m as Record<string, any> };
}
/** Setzt den Wärter alle paar Sekunden der Regel aus, wie es eine Gruppe tut, die ihn gezielt lockt. */
function lure(s: ReturnType<typeof enter>, id: DoorId, t: number) {
  const { w, b, room, m } = s; if (id === 'belfry' && (tollIn(w) ?? 9) < 0.02 && onMat(w, b)) put(b, room.x, room.z); // von der Matte gelockt, auch mitten im Schlag
  if (b.action || w.has(b, 'invulnerable') && id !== 'archive' || t < 6) return; const due = (gap: number) => { if (t < (m.lureAt ?? 0)) return false; m.lureAt = t + gap; return true; };
  if (id === 'mill') { const l = w.state.interactables.find((i) => i.kind === 'lever' && i.state === 0 && i.data.door === 'mill'); if (l && Math.abs(spinOf(w)) > 0.09 && dist(b.x, b.z, room.x, room.z) < 9) use(w, l, s.team[0]!); }
  if (id === 'lodge' && due(16)) { const z = traps(w).find((q) => q.t > q.arm); if (z) { z.x = b.x; z.z = b.z; } }
  if (id === 'archive' && m.dark > 2.6) { const i = lamps(w).filter((q) => q.state === 0).sort((p, q) => dist(p.x, p.z, b.x, b.z) - dist(q.x, q.z, b.x, b.z))[0]; if (i && dist(i.x, i.z, b.x, b.z) < 5) setLamp(w, i, true); }
}
/** Bot mit dem Nötigsten für den Ort: Im Archiv zündet er Lampen an. */
function play(w: World, team: Actor[], seed: number, use: boolean) {
  const id = w.mem.door?.id; team.forEach((h, k) => { if (!w.actor(h.id)) return; drive(w, h, { seed: seed + k * 50, orders: use }); if (!use || id !== 'archive' || !w.isAlive(h) || lamps(w).some((i) => i.state === 1)) return; if (lamps(w).some((i) => i.state === 0 && dist(i.x, i.z, h.x, h.z) < 2)) input(w, h.id, { buttons: BTN.interact }); });
}
function battle(id: DoorId, n: number, seed: number, max = 300, mode: 'plain' | 'ignore' | 'lure' = 'plain', companion = true) {
  const s = enter(id, n, seed, { companion }), { w, b, team } = s, casts = new Set<string>(); let t = 0, downs = 0, held = 0, away = 0;
  for (; t < max && !b.dead && w.state.run.phase === 'active'; t += 1 / 60) {
    play(w, team, seed, mode !== 'ignore'); if (mode === 'lure') lure(s, id, t); w.step(); if (dist(b.x, b.z, s.room.x, s.room.z) > s.room.r) away++; for (const h of w.heroes) if (h.kind === 'companion' && (w.has(h, 'root') || w.has(h, 'stun'))) held += 1 / 60;
    for (const e of w.drain()) { if (e.type === 'cast' && e.actorId === b.id) casts.add(e.ability); if (e.type === 'downed') downs++; }
  }
  return { ...s, t, downs, held, away, casts, won: b.dead };
}
const tough = (l: Actor[]) => { for (const h of l) h.stats.maxHp = h.hp = 1e7; };
/** Kampf läuft, der Wärter tut nichts von selbst. */
const calmBoss = (w: World, b: Actor) => { run(w, 2.8); b.mem.next = 1e9; b.action = null; b.cooldowns = {}; w.clearStatus(b, 'invulnerable'); b.stats.moveSpeed = 0; };
const put = (a: Actor, x: number, z: number) => { a.x = a.px = x; a.z = a.pz = z; a.vx = a.vz = a.kx = a.kz = 0; };

/** Besiegt den Wärter sofort, durch beide Phasen. */
function finish(w: World, b: Actor, by: Actor) { for (let k = 0; k < 4 && !b.dead; k++) { run(w, 4); w.clearStatus(b, 'invulnerable'); w.damage(by, b, { amount: 1e9, flat: true, element: 'arcane' }); } expect(b.dead).toBe(true); run(w, 0.5); }
/** Schaden eines festen Treffers */
const poke = (w: World, by: Actor, b: Actor) => w.damage(by, b, { amount: 50, flat: true, element: 'arcane', canCrit: false });

const ONLY: DoorId[] = ['mill', 'lodge', 'archive', 'belfry'], seen = new Map<DoorId, Set<string>>();
describe.each(ONLY)('Wärter: %s', (id) => {
  it.each([1, 2, 3, 4])('zu %i: immer Sieg, höchstens wenige Stürze', (n) => {
    /* allein streuen die Zeiten am stärksten, daher mehr Kämpfe */ const l = (n === 1 ? [1, 2, 3, 4, 5, 6, 7, 8] : [1, 2, 3]).map((s) => battle(id, n, s)), mean = l.reduce((x, f) => x + f.t, 0) / l.length; console.info(DOORS[id].warden, n, l.map((f) => `${f.won ? 'Sieg' : 'verloren'} ${f.t.toFixed(0)} s, Stürze ${f.downs}`).join(' | '));
    for (const f of l) { expect(f.won).toBe(true); expect(f.t).toBeGreaterThan(40); expect(f.t).toBeLessThan(155); expect(f.downs).toBeLessThanOrEqual(2); expect(f.away, 'verlässt den Ort nicht').toBe(0); expect(f.held, 'Begleiter hängt nicht in der Regel').toBeLessThan(6); for (const c of f.casts) (seen.get(id) ?? seen.set(id, new Set()).get(id)!).add(c); }
    expect(mean).toBeGreaterThan(55); expect(mean).toBeLessThan(124); /* Mühle allein, über 24 Startwerte gemessen: 117 s, einzelne Kämpfe 93 bis 144 s. Acht Kämpfe schwanken im Mittel um rund 4 s, sobald am Raumrand etwas eine Handbreit rückt */
  });
  it('nutzt alles, was er kann', () => { for (const a of Enemies.get(DOORS[id].warden).abilities) expect([...seen.get(id)!], a).toContain(a); });
  it('ganz allein, ohne Begleiter, zu schaffen', () => { const f = battle(id, 1, 4, 300, 'plain', false); console.info(DOORS[id].warden, 'allein', f.won, f.t.toFixed(0)); expect(f.won).toBe(true); });
  it('wer die Regel nutzt, gewinnt spürbar schneller als ohne sie', () => { /* acht Kämpfe: Ohne die Regel streuen einzelne von 82 bis 144 s */ const N = [1, 2, 3, 4, 5, 6, 7, 8], sum = (mode: 'ignore' | 'lure') => N.reduce((x, s) => { const f = battle(id, 1, s, 160, mode, id !== 'archive'); if (mode === 'lure') expect(f.won).toBe(true); return x + f.t; }, 0), plain = sum('ignore'), used = sum('lure'); console.info(DOORS[id].warden, 'mit Regel', (used / N.length).toFixed(0), 'ohne', (plain / N.length).toFixed(0)); expect(used).toBeLessThan(plain * 0.88); });
  it('nach dem Sieg ist alles Gefährliche weg und bleibt weg', () => {
    const s = enter(id, 2, 5), { w, b, team } = s; tough(team); run(w, 14); finish(w, b, team[0]!); const bad = () => w.state.zones.filter((z) => z.team === 'foes').map((z) => z.look); expect(bad()).toEqual([]); run(w, 16); expect(bad()).toEqual([]); expect(w.mem.order).toBeFalsy();
    const [h] = team as [Actor]; put(h, s.room.x + 5, s.room.z); w.inputs.clear(); run(w, 2); expect(dist(h.x, h.z, s.room.x + 5, s.room.z)).toBeLessThan(0.3); expect(h.statuses.filter((x) => ['mark', 'stun', 'root'].includes(x.id))).toEqual([]);
  });
  it('Zeilen stehen wortgleich in der Geschichte, der Zustand bleibt JSON-fähig', () => {
    const { w, b } = enter(id, 1, 2), ev = run(w, 1.5), bark = ev.find((e) => e.type === 'bark' && e.actorId === b.id); expect(bark?.type === 'bark' && bark.text).toBe(DOOR_LINES[b.defId as WardenId].first.intro[0]!.text); run(w, 20); const { fx: _f, ...mem } = b.mem; expect(() => JSON.stringify([mem, w.mem.door.m])).not.toThrow();
  });
  it('verläuft bei gleichem Startwert gleich', () => { const go = () => battle(id, 2, 9, 30).w.state.actors.map((a) => [a.defId, a.x, a.z, a.hp]); expect(go()).toEqual(go()); });
});

describe('Mühle', () => {
  it('der Boden trägt Helden und Wärter gleich weit, die Zone zeigt die Drehung', () => {
    const { w, team: [h], b, room } = enter('mill', 1) as any, z = w.state.zones.find((q: any) => q.look === 'mill_floor'); tough([h]); calmBoss(w, b); put(h, room.x + 6, room.z); put(b, room.x - 5, room.z - 2); w.inputs.clear(); w.heroes.filter((a: Actor) => a !== h).forEach((a: Actor) => put(a, room.x, room.z + 13));
    const an = (a: Actor) => Math.atan2(a.x - room.x, a.z - room.z), p = an(h), q = an(b), rot = z.rot; run(w, 6); const dh = angleDiff(p, an(h)), db = angleDiff(q, an(b)); expect(Math.abs(dh)).toBeGreaterThan(0.4); expect(db).toBeCloseTo(dh, 1); expect(z.rot - rot).toBeCloseTo(dh, 1); expect(dist(h.x, h.z, room.x, room.z)).toBeCloseTo(6, 1);
  });
  it('der Richtungswechsel ist zweieinhalb Sekunden vorher zu sehen', () => {
    const { w, team, b } = enter('mill', 1); tough(team); calmBoss(w, b); let told = 0, turned = 0, dir = 0; for (let i = 0; i < 60 * 25 && !turned; i++) { w.step(); if (!told && w.state.zones.some((z) => z.look === 'mill_turn')) { told = w.state.time; dir = Math.sign(spinOf(w)); } if (told && Math.sign(spinOf(w)) === -dir) turned = w.state.time; } expect(told).toBeGreaterThan(0); expect(turned - told).toBeGreaterThan(2.4);
  });
  it('ein Hebel hält den Boden an und wirft den Wärter um; danach klemmt er', () => {
    const { w, team, b, room } = enter('mill', 2), [h] = team as [Actor]; tough(team); calmBoss(w, b); run(w, 4); const l = w.state.interactables.filter((i) => i.kind === 'lever' && i.data.door === 'mill'); expect(l).toHaveLength(2); put(b, room.x, room.z + 3); put(h, l[0]!.x + 1.2, l[0]!.z);
    const hp = b.hp; for (let i = 0; i < 70; i++) { input(w, h.id, { buttons: BTN.interact }); w.step(); } input(w, h.id, {}); expect(braked(w)).toBe(true); expect(b.action?.id).toBe('stagger'); expect(b.hp).toBeLessThan(hp); expect(l.every((i) => i.state === 1)).toBe(true); run(w, 1); expect(spinOf(w)).toBe(0); run(w, 6); expect(braked(w)).toBe(false); expect(Math.abs(spinOf(w))).toBeGreaterThan(0); expect(l[0]!.state).toBe(1); run(w, 7); expect(l[0]!.state).toBe(0);
  });
  it('der Mühlstein kündigt sich an, trifft Helden und haut Gunnar um', () => {
    const { w, team, b, room } = enter('mill', 1), [h] = team as [Actor]; tough(w.heroes as Actor[]); calmBoss(w, b); w.inputs.clear(); put(b, room.x - 4, room.z); put(h, room.x + 7, room.z); expect(tryCast(w, b, 'gu_throw', h.x, h.z, h.id)).toBe(true); run(w, 1.1); const drop = w.state.zones.find((z) => z.look === 'millstone_drop')!; expect(drop.arm).toBeGreaterThanOrEqual(0.8); put(h, room.x, room.z + 12);
    run(w, 2.4); const s = stoneOf(w, b)!, path = w.state.zones.find((z) => z.look === 'millstone_path')!; expect(s).toBeTruthy(); expect(path.tags).toContain('danger'); expect(path.shape.k === 'rect' && path.shape.l).toBeGreaterThan(3); h.shield = 0; /* vom Begleiter */ const hp = h.hp; put(h, s.x, s.z); run(w, 0.1); expect(h.hp).toBeLessThan(hp); put(h, room.x, room.z + 12);
    const life = b.hp; b.action = null; put(b, s.x, s.z); run(w, 0.1); expect((b.action as Actor['action'])?.id).toBe('stagger'); expect(b.hp).toBeLessThan(life * 0.95); run(w, 0.1); expect(stoneOf(w, b)).toBeUndefined(); expect(w.state.zones.some((z) => z.look === 'millstone_path')).toBe(false);
  });
});
describe('Jägerhaus', () => {
  const free = (w: World) => { w.state.zones = w.state.zones.filter((z) => z.look !== 'trap'); };
  it('eine Falle braucht ihre Zeit zum Spannen und hält dann, wer hineintritt; eine Rolle trägt hinüber', () => {
    const { w, team, b, room } = enter('lodge', 1), [h] = team as [Actor]; expect(traps(w)).toHaveLength(9); tough(team); calmBoss(w, b); put(b, room.x, room.z - 9); free(w); w.inputs.clear(); put(h, room.x, room.z + 3); expect(setTrap(w, h.x, h.z)).toBe(true);
    run(w, 0.8); expect(w.has(h, 'root')).toBe(false); run(w, 0.5); expect(w.has(h, 'root')).toBe(true); expect(traps(w)).toHaveLength(0); expect(w.state.zones.some((z) => z.look === 'trap_shut')).toBe(true); const at = w.state.time; while (w.has(h, 'root')) w.step(); expect(w.state.time - at).toBeGreaterThan(1.2); expect(w.state.time - at).toBeLessThan(1.6);
    run(w, 8); put(h, room.x - 2.4, room.z + 3); expect(setTrap(w, room.x, room.z + 3, 0.01)).toBe(true); run(w, 0.05); h.stamina = 100; input(w, h.id, { mx: 1, buttons: BTN.dodge }); w.step(); input(w, h.id, {}); for (let i = 0; i < 40; i++) { w.step(); expect(w.has(h, 'root')).toBe(false); if (h.x > room.x + 1.2) break; }
  });
  it('Ulf sitzt drei Sekunden fest, verliert Leben und nimmt mehr Schaden', () => {
    const { w, team, b, room } = enter('lodge', 1), [h] = team as [Actor]; tough(team); w.removeActor(w.heroes.find((a) => a.kind === 'companion')!.id); /* sein Segen verfälscht den Vergleich */ calmBoss(w, b); free(w); put(b, room.x, room.z); put(h, room.x + 6, room.z); run(w, 0.1); w.clearStatus(b, 'vulnerable'); /* er kann beim Auftritt schon in eine Falle gesprungen sein */ const plain = poke(w, h, b), hp = b.hp; expect(setTrap(w, b.x, b.z, 0.01)).toBe(true); b.action = { ...h.action, id: 'ul_pounce', phase: 'recover', t: 0, windup: 0, active: 0, recover: 1, aim: 0, aimX: b.x, aimZ: b.z, targetId: 0, hit: 0 } as any; run(w, 0.1);
    expect(b.action?.id).toBe('stagger'); expect(b.action!.recover).toBe(3); expect(hp - b.hp).toBeGreaterThan(b.stats.maxHp * 0.05); expect(poke(w, h, b)).toBeGreaterThan(plain * 1.1);
  });
  it('ein schwerer Schlag löst sie gefahrlos aus', () => { const { w, team, b, room } = enter('lodge', 1), [h] = team as [Actor]; tough(team); calmBoss(w, b); free(w); put(b, room.x, room.z - 9); put(h, room.x, room.z); setTrap(w, room.x, room.z + 1.7, 0.01); run(w, 0.05); for (let i = 0; i < 90; i++) { input(w, h.id, { aimX: room.x, aimZ: room.z + 4, buttons: i < 3 ? BTN.heavy : 0 }); w.step(); } expect(traps(w)).toHaveLength(0); expect(w.has(h, 'root')).toBe(false); });
});
describe('Archiv', () => {
  it('im Dunkeln ist Sigmar unsichtbar und nicht zu treffen, Helden sind markiert; eine Lampe ändert das für 14 s', () => {
    const { w, team, b, room } = enter('archive', 1), [h] = team as [Actor]; expect(lamps(w)).toHaveLength(5); expect(lamps(w).filter((i) => i.state === 1)).toHaveLength(1); tough(team); calmBoss(w, b); w.removeActor(w.heroes.find((a) => a.kind === 'companion')!.id); for (const i of lamps(w)) setLamp(w, i, false); const l = lamps(w)[0]!; put(b, l.x, l.z + 3); put(h, l.x, l.z + 1.6); run(w, 3);
    expect(poke(w, h, b)).toBe(0); expect(w.has(b, 'invisible')).toBe(true); expect(w.has(h, 'mark')).toBe(true); const hp = b.hp; for (let i = 0; i < 70 && l.state === 0; i++) { input(w, h.id, { buttons: BTN.interact }); w.step(); } input(w, h.id, {}); run(w, 0.1); expect(l.state).toBe(1);
    expect(b.hp).toBeLessThan(hp); expect(w.has(b, 'vulnerable')).toBe(true); expect(w.has(b, 'invisible')).toBe(false); expect(poke(w, h, b)).toBeGreaterThan(0); expect(w.has(h, 'mark')).toBe(false); expect(w.state.zones.filter((z) => z.look === 'lamp_light')).toHaveLength(1);
    const at = w.state.time; while (l.state === 1 && w.state.time < at + 20) w.step(); expect(w.state.time - at).toBeGreaterThan(13); expect(w.state.time - at).toBeLessThan(14.5); expect(l.prompt).toBe('Lampe anzünden'); run(w, 1); expect(poke(w, h, b)).toBe(0); expect(inLight(w, room.x, room.z)).toBe(false);
  });
  it('beim Zuschlagen sieht man ihn auch im Dunkeln', () => { const { w, team, b, room } = enter('archive', 1), [h] = team as [Actor]; tough(team); calmBoss(w, b); for (const i of lamps(w)) setLamp(w, i, false); put(b, room.x, room.z); put(h, room.x, room.z + 4); run(w, 1); expect(tryCast(w, b, 'sm_staff', h.x, h.z, h.id)).toBe(true); run(w, 0.3); expect(b.action?.id).toBe('sm_staff'); expect(w.has(b, 'invisible')).toBe(false); });
});
describe('Glockenturm', () => {
  it('der Schlag ist 2,5 s vorher zu sehen und trifft nur, wer nicht auf Stroh steht', () => {
    const { w, team, b, room } = enter('belfry', 2), [h, o] = team as [Actor, Actor]; tough(team); calmBoss(w, b); b.stats.moveSpeed = 0; w.inputs.clear(); const m = mats(w); expect(m).toHaveLength(4); let zone = 0; for (let i = 0; i < 60 * 16 && !zone; i++) { w.step(); if (w.state.zones.some((z) => z.look === 'bell_toll')) zone = w.state.time; } expect(w.state.zones.find((z) => z.look === 'bell_toll')!.arm).toBeGreaterThan(2.4);
    put(h, m[0]!.x, m[0]!.z); put(o, room.x + 2, room.z); put(b, room.x, room.z); const hp = b.hp; while (tollIn(w) !== null) w.step(); run(w, 0.05); expect(w.state.time - zone).toBeGreaterThan(2.4); expect(w.has(h, 'stun')).toBe(false); expect(w.has(o, 'stun')).toBe(true); expect(b.action?.id).toBe('stagger'); expect(b.hp).toBeLessThan(hp);
    const at = w.state.time; while (w.has(o, 'stun')) w.step(); expect(w.state.time - at).toBeGreaterThan(1.3); expect(w.state.time - at).toBeLessThan(1.7); b.action = null; while (tollIn(w) === null) w.step(); b.action = null; put(b, m[1]!.x, m[1]!.z); while (tollIn(w) !== null) w.step(); expect((b.action as Actor['action'])?.id).not.toBe('stagger');
  });
  it('Torge sucht die nächste freie Matte, nicht die besetzte', () => {
    const { w, team, b } = enter('belfry', 1), [h] = team as [Actor]; tough(team); run(w, 3.2); b.mem.next = 1e9; w.inputs.clear(); while (tollIn(w) === null) { b.action = null; w.step(); } const [p, q] = mats(w) as [any, any]; put(b, p.x * 0.6 + q.x * 0.4, p.z * 0.6 + q.z * 0.4); put(h, p.x, p.z); w.removeActor(w.heroes.find((a) => a.kind === 'companion')!.id); b.action = null; run(w, 2); expect(dist(b.x, b.z, q.x, q.z)).toBeLessThan(MAT_R); expect(onMat(w, b)).toBe(true);
  });
});
