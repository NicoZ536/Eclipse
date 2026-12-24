/** Hauptleute A: Rurik, Gerlind, Baldur, Tjark, Imke, Veit. Kampf im Lager, Flucht und Versteck wie in sim/world/hunts, jede Gewohnheit mit und ohne Nutzen. */
import { describe, expect, it } from 'vitest';
import type { CaptainId, ClassId } from '../src/contracts/ids';
import type { Actor } from '../src/contracts/sim';
import { BTN } from '../src/contracts/sim';
import { angleTo, dist } from '../src/core/math';
import { hounds } from '../src/data/bosses/cap_houndmaster';
import { lanes, onWet } from '../src/data/bosses/cap_ferryman';
import { CAPTAINS } from '../src/data/hunts/captains';
import { dangersFor } from '../src/sim/ai/danger';
import { covers } from '../src/sim/ai/bosses/cap_shield';
import { HUNT_LINES } from '../src/data/story/huntLines';
import { tryCast } from '../src/sim/combat/actions';
import { partyOf } from '../src/sim/party';
import { Abilities, Classes, Enemies } from '../src/sim/registry';
import type { World } from '../src/sim/World';
import { arenaWorld, drive, hero } from './ai.bot';
import { input, run } from './helpers';

const IDS: CaptainId[] = ['cap_houndmaster', 'cap_banner', 'cap_shield', 'cap_drummer', 'cap_ferryman', 'cap_surgeon'], ONLY = process.env.CAP ? IDS.filter((i) => i.includes(process.env.CAP!)) : IDS;
const ALL: ClassId[] = ['guardian', 'arcanist', 'shade', 'soulcaller'], R = 10, LEVEL = Number(process.env.LEVEL ?? 13);
type Mode = 'plain' | 'ignore' | 'use';
const put = (a: Actor, x: number, z: number) => { a.x = a.px = x; a.z = a.pz = z; a.vx = a.vz = a.kx = a.kz = 0; };
const tough = (l: Actor[]) => { for (const h of l) h.stats.maxHp = h.hp = 1e7; };
const inDen = (w: World, a: Actor) => { const c = w.map.arena!; a.mem.den = { x: c.x, z: c.z, r: c.r }; a.mem.alert = true; return a; };
const spawn = (w: World, id: CaptainId) => inDen(w, w.spawnEnemy(id, w.map.arena!.x, w.map.arena!.z - 4, { level: LEVEL - 1, roomId: 0 }));
function enter(id: CaptainId, n: number, seed = 1, o: { companion?: boolean; classes?: ClassId[] } = {}) {
  const w = arenaWorld({ region: CAPTAINS[id].region, seed, r: R }), team = (o.classes ?? ALL).slice(0, n).map((c) => hero(w, c, LEVEL)); if (n === 1 && o.companion !== false) w.addCompanion(team[0]!.id, 'c_healer', LEVEL); return { w, team, b: spawn(w, id), id };
}
type Scene = ReturnType<typeof enter>;
/** Was nach ihm nicht mehr da sein darf */
const leftovers = (w: World) => [...w.state.zones.filter((z) => z.team === 'foes').map((z) => z.look), ...w.state.projectiles.filter((p) => p.team === 'foes').map((p) => p.look), ...w.state.actors.filter((a) => a.team === 'foes' && !a.dead).map((a) => a.defId)];
/** Flucht und Ankunft im Versteck, wie `flee` und `settle` in sim/world/hunts/index.ts */
function flee(s: Scene) {
  const { w, b } = s, k = { hp: b.hp, maxHp: b.stats.maxHp, power: b.stats.power, armor: b.stats.armor }; w.state.zones = w.state.zones.filter((z) => z.ownerId !== b.id); w.state.projectiles = w.state.projectiles.filter((p) => p.ownerId !== b.id);
  for (const m of w.state.actors.filter((a) => a.ownerId === b.id && a.team === 'foes')) w.removeActor(m.id); w.removeActor(b.id); w.inputs.clear(); run(w, 1.5); const rest = leftovers(w);
  const a = (s.b = spawn(w, s.id)); Object.assign(a.stats, { maxHp: k.maxHp, power: k.power, armor: k.armor }); a.hp = k.hp; a.boss!.phase = 2;
  Object.assign(a.mem, { introAt: w.state.time - 2, introLine: true, alarmed: true, queue: [], next: w.state.time + 1.6, mood0: { ...w.state.mood }, steady: partyOf(w).bossPoise, partyHp: partyOf(w).foeHp * partyOf(w).bossHp }); w.status(a, 'invulnerable', 0.8); return rest;
}
/** Seine Dinge und Hunde */
const things = (s: Scene) => s.w.state.actors.filter((a) => a.team === 'foes' && !a.dead && a !== s.b);
/** Der Bot sieht diese Gegner einen Augenblick lang nicht. Gefahren sind da schon gelesen. */
function blind(w: World, l: Actor[], fn: () => void) { dangersFor(w, 'heroes'); for (const a of l) a.dead = true; fn(); for (const a of l) a.dead = false; }
const ATTACKS = BTN.attack | BTN.heavy | BTN.a1 | BTN.a2 | BTN.a3 | BTN.a4 | BTN.ult;
function play(s: Scene, seed: number, mode: Mode) {
  const { w, b, team } = s, m = b.mem;
  team.forEach((h, k) => {
    if (!w.actor(h.id)) return; const o = { seed: seed + k * 50 }, l = things(s), go = () => drive(w, h, o);
    if (mode === 'ignore') blind(w, l, go); else if (mode === 'use' && l.length && (s.id !== 'cap_houndmaster' || !(m.exposed > w.state.time))) blind(w, m.exposed > w.state.time ? l : [b], go); else go();
    const i = w.inputs.get(h.id); if (!i || mode !== 'use' || i.buttons & BTN.dodge || h.downed) return;
    if (s.id === 'cap_shield' && covers(w, b, h) && dist(h.x, h.z, b.x, b.z) < 7 && i.buttons & ATTACKS) { const an = angleTo(b.x, b.z, h.x, h.z), side = Math.sin(an - b.facing) >= 0 ? 0.7 : -0.7, d = angleTo(h.x, h.z, b.x + Math.sin(an + side) * 2.6, b.z + Math.cos(an + side) * 2.6); i.mx = Math.sin(d); i.mz = Math.cos(d); i.buttons = 0; }
    // Stellt sich in ihre Bahn und weicht aus, wenn sie losrutscht
    if (s.id === 'cap_ferryman' && b.action?.id !== 'im_glide' && onWet(w, b, b.x, b.z, 0.3) && !onWet(w, b, h.x, h.z) && !b.action) { const z = lanes(w, b)[0]!, k = Math.max(4, Math.min(8, (h.x - z.x) * Math.sin(z.rot) + (h.z - z.z) * Math.cos(z.rot))), d = angleTo(h.x, h.z, z.x + Math.sin(z.rot) * k, z.z + Math.cos(z.rot) * k); i.mx = Math.sin(d); i.mz = Math.cos(d); i.buttons = 0; }
    // Im Takt: drückt so, dass der leichte Schlag auf den Trommelschlag fällt
    if (s.id === 'cap_drummer' && !(m.exposed > w.state.time) && h.setup!.classId === 'guardian') { const cls = Classes.get('guardian'), d = Abilities.get(cls.weapons.find((x) => x.type === h.setup!.weapon)!.light), lead = d.windup / h.stats.attackSpeed - 0.02, left = (m.beatAt ?? 0) - w.state.time; i.buttons = Math.abs(left - lead) < 0.05 ? BTN.attack : 0; }
  });
  if (mode === 'ignore') { for (const a of things(s)) a.hp = a.stats.maxHp; /* Streifhiebe zählen nicht */ if (s.id === 'cap_drummer') m.streak = {}; if (s.id === 'cap_shield' || s.id === 'cap_ferryman') m.crashSeen = m.crashed; /* nie an die Wand gelockt */ if (s.id === 'cap_ferryman' && m.gliding) (m.chargeHit ??= []).push(-1); }
}
function battle(id: CaptainId, n: number, seed: number, mode: Mode = 'plain', max = 260, companion = true, calm = false) {
  const s = enter(id, n, seed, { companion }), { w, team } = s, casts = new Set<string>(), fx = new Set<string>(); let t = 0, downs = 0, wait = 0, windows = 0, rest: string[] | null = null, bad = 0; const c = w.map.arena!;
  if (calm) tough(w.heroes);
  for (; t < max && !s.b.dead && w.state.run.phase === 'active'; t += 1 / 60) {
    play(s, seed, mode); const was = s.b.mem.exposed > w.state.time; w.step(); if (!was && s.b.mem.exposed > w.state.time) windows++; if (!Number.isFinite(s.b.x + s.b.z + s.b.hp + s.b.facing) || dist(s.b.x, s.b.z, c.x, c.z) > c.r + 0.5) bad++;
    for (const h of w.heroes) if (!Number.isFinite(h.x + h.z + h.hp) || dist(h.x, h.z, c.x, c.z) > c.r + 0.5) bad++;
    for (const e of w.drain()) { if (e.type === 'cast' && e.actorId === s.b.id) casts.add(e.ability); if (e.type === 'downed') downs++; if (e.type === 'fx') fx.add(e.fx); }
    if (!rest && s.b.boss!.phase > 1 && !s.b.mem.transEnd && (wait += 1 / 60) > 1.4) rest = flee(s);
  }
  return { ...s, team, t, downs, casts, windows, rest, bad, fx, won: s.b.dead };
}
const seen = new Map<CaptainId, Set<string>>(), mean = (l: number[]) => l.reduce((x, y) => x + y, 0) / l.length;

describe.each(ONLY)('Hauptmann: %s', (id) => {
  it.each([1, 2, 3, 4])('zu %i: Sieg in Lager und Versteck, nach der Flucht bleibt nichts liegen', (n) => {
    const l = [1, 2, 3].map((s) => battle(id, n, s)); console.info(id, n, l.map((f) => `${f.won ? 'Sieg' : 'verloren'} ${f.t.toFixed(0)} s, Stürze ${f.downs}, Fenster ${f.windows}`).join(' | '));
    for (const f of l) { expect(f.won).toBe(true); expect(f.bad).toBe(0); expect(f.rest).toEqual([]); expect(f.downs).toBeLessThanOrEqual(3); expect(f.t).toBeGreaterThan(40); expect(f.t).toBeLessThan(140); for (const c of f.casts) (seen.get(id) ?? seen.set(id, new Set()).get(id)!).add(c); }
    expect(mean(l.map((f) => f.t))).toBeGreaterThan(n > 1 ? 48 : 60); expect(mean(l.map((f) => f.t))).toBeLessThan(110);
  });
  it('nutzt alles, was er kann', () => { for (const a of Enemies.get(id).abilities) expect([...seen.get(id)!], a).toContain(a); });
  it('ganz allein, ohne Begleiter, zu schaffen', () => { const f = battle(id, 1, 4, 'use', 300, false); console.info(id, 'allein', f.won, f.t.toFixed(0)); expect(f.won).toBe(true); });
  it('wer die Gewohnheit nutzt, gewinnt spürbar schneller', () => {
    const wins = { use: [], ignore: [], plain: [] } as Record<Mode, number[]>, go = (mode: Mode) => mean([1, 2, 3].map((s) => { const f = battle(id, 1, s, mode, 300, true, true); if (mode === 'use') expect(f.won).toBe(true); wins[mode].push(f.windows); return f.t; })), without = go('ignore'), used = go('use'); console.info(id, 'mit', used.toFixed(0), 'ohne', without.toFixed(0), JSON.stringify(wins)); expect(used).toBeLessThan(without * 0.88);
  });
});

/** Kampf läuft, er tut von selbst nichts */
const calm = (w: World, b: Actor) => { run(w, 2.8); b.mem.next = 1e9; b.action = null; b.cooldowns = {}; w.clearStatus(b, 'invulnerable'); };
const poke = (w: World, by: Actor, b: Actor) => w.damage(by, b, { amount: 50, flat: true, element: 'arcane', canCrit: false });
const solo = (id: CaptainId, n = 1) => { const s = enter(id, n, 3, { companion: false }); tough(s.team); calm(s.w, s.b); return s; };
const cast = (w: World, b: Actor, id: string, t: Actor) => { b.action = null; b.cooldowns = {}; expect(tryCast(w, b, id, t.x, t.z, t.id)).toBe(true); };
const kill = (w: World, a: Actor, by: Actor) => { w.clearStatus(a, 'invulnerable'); w.damage(by, a, { amount: 1e9, flat: true, element: 'arcane' }); };

describe.each(ONLY)('Aufräumen: %s', (id) => {
  it('verschwindet er ohne Umstände, bleibt nichts Kaputtes zurück; ohne ihn schadet nichts mehr', () => {
    for (const phase of [1, 2]) { const s = enter(id, 2, 5), { w, b, team } = s; tough(team); b.boss!.phase = phase; run(w, 3); for (let t = 0; t < 14; t += 1 / 60) { play(s, 5, 'plain'); w.step(); w.drain(); } w.removeActor(b.id); w.inputs.clear(); expect(() => run(w, 1)).not.toThrow(); w.state.zones = w.state.zones.filter((z) => z.ownerId !== b.id); run(w, 3); expect(leftovers(w).filter((l) => l !== 'war_hound')).toEqual([]); const hp = team.map((h) => h.hp); if (id !== 'cap_houndmaster') { run(w, 5); team.forEach((h, k) => expect(h.hp).toBeGreaterThanOrEqual(hp[k]!)); } for (const h of team) expect(Number.isFinite(h.x + h.z)).toBe(true); }
  });
  it('nach dem Sieg ist alles weg', () => { const { w, b, team } = enter(id, 2, 6); tough(team); run(w, 14); for (let k = 0; k < 3 && !b.dead; k++) { kill(w, b, team[0]!); if (!b.dead) run(w, 4); } expect(b.dead).toBe(true); run(w, 1); expect(leftovers(w)).toEqual([]); run(w, 8); expect(leftovers(w)).toEqual([]); });
  it('stellt sich vor, bleibt JSON-fähig und verläuft bei gleichem Startwert gleich', () => {
    const { w, b } = enter(id, 1, 2), ev = run(w, 1.5), bark = ev.find((e) => e.type === 'bark' && e.actorId === b.id); expect(bark?.type === 'bark' && bark.text).toBe(HUNT_LINES[id].first.intro[0]!.text); run(w, 20); const { fx: _f, ...mem } = b.mem; expect(() => JSON.stringify(mem)).not.toThrow();
    const go = () => battle(id, 2, 9, 'plain', 40).w.state.actors.map((a) => [a.defId, a.x, a.z, a.hp]); expect(go()).toEqual(go());
  });
});

describe('Gewohnheiten im Einzelnen', () => {
  it('Rurik ruft drei Hunde; stirbt einer, sieht er vier Sekunden hin; im Versteck deckt ihn die Meute', () => {
    const { w, b, team: [h] } = solo('cap_houndmaster') as any; put(h, b.x + 6, b.z); cast(w, b, 'rk_whistle', h); run(w, 1.2); expect(hounds(w, b)).toHaveLength(3); const full = poke(w, h, b); kill(w, hounds(w, b)[0]!, h); run(w, 0.1); expect(b.mem.exposed - w.state.time).toBeGreaterThan(3.5); expect(poke(w, h, b)).toBeGreaterThan(full * 1.8);
    b.boss!.phase = 2; b.hp = b.stats.maxHp * 0.45; run(w, 5); expect(w.has(b, 'fortify')).toBe(true); kill(w, hounds(w, b)[0]!, h); run(w, 0.1); expect(w.has(b, 'fortify')).toBe(false);
  });
  it('Gerlinds Fahne stärkt alle im Kreis und lässt sich von jedem Angriff umschlagen', () => {
    const { w, b, team: [h] } = solo('cap_banner') as any; cast(w, b, 'gl_plant', h); run(w, 2); const f = w.state.actors.find((a: Actor) => a.defId === 'war_banner')!; expect(f).toBeDefined(); put(b, f.x + 1.6, f.z); run(w, 0.2); expect(w.has(b, 'empower') && w.has(b, 'fortify')).toBe(true);
    put(h, f.x - 1.4, f.z); for (let i = 0; i < 60 * 6 && !f.dead; i++) { input(w, h.id, { aimX: f.x, aimZ: f.z, buttons: BTN.attack, targetId: f.id }); w.step(); } expect(f.dead).toBe(true); run(w, 0.1); expect(b.mem.exposed).toBeGreaterThan(w.state.time); expect(w.state.zones.some((z: any) => z.look === 'banner_circle')).toBe(false); run(w, 0.6); expect(w.has(b, 'fortify')).toBe(false);
  });
  it('Baldur: vorn kommt nichts durch, hinten alles, nach dem Aufprall auch vorn', () => {
    const { w, b, team: [h] } = solo('cap_shield') as any, c = w.map.arena!; put(b, c.x, c.z); b.stats.moveSpeed = 0; put(h, c.x, c.z + 3); b.facing = 0; run(w, 0.1); expect(poke(w, h, b)).toBe(0); put(h, c.x, c.z - 3); expect(poke(w, h, b)).toBeGreaterThan(0);
    put(h, c.x, c.z + 6); b.facing = 0; cast(w, b, 'bd_ram', h); let hit = false; for (let i = 0; i < 60 * 4 && !hit; i++) { put(h, c.x + 6, c.z); b.action && (b.action.targetId = 0); w.step(); hit = b.mem.exposed > w.state.time; } expect(hit).toBe(true); put(h, b.x, b.z + 1.9); expect(poke(w, h, b)).toBeGreaterThan(0);
  });
  it('Tjark: jeder vierte Schlag ist eine Welle, in der Lücke steht man sicher', () => {
    const { w, b, team: [h, g] } = solo('cap_drummer', 2) as any, c = w.map.arena!; put(b, c.x, c.z); b.stats.moveSpeed = 0; let z: any; for (let i = 0; i < 600 && !z; i++) { w.step(); z = w.state.zones.find((q: any) => q.look === 'kettle_wave'); } expect(z.arm).toBeGreaterThan(1.9); const gap = z.rot + Math.PI; put(h, z.x + Math.sin(gap) * 5, z.z + Math.cos(gap) * 5); put(g, z.x + Math.sin(z.rot) * 5, z.z + Math.cos(z.rot) * 5); const a = h.hp, d = g.hp; run(w, z.arm + 1.4); expect(h.hp).toBeGreaterThanOrEqual(a); expect(g.hp).toBeLessThan(d);
  });
  it('Tjark: drei Treffer genau im Takt bringen ihn heraus, wildes Dreschen nicht', () => {
    const go = (each: (w: World, h: Actor, b: Actor, i: number) => void) => { const { w, b, team: [h] } = solo('cap_drummer') as any; let n = 0, was = false; for (let i = 0; i < 60 * 24; i++) { each(w, h, b, i); w.step(); const on = b.mem.exposed > w.state.time; if (on && !was) n++; was = on; } return n; };
    const hit = (w: World, h: Actor, b: Actor) => w.damage(h, b, { amount: 1, flat: true, element: 'physical', ability: 'sword_shield_l1', poise: 0 });
    expect(go((w, h, b) => { if (Math.abs((b.mem.beatAt ?? 0) - w.state.time - 0.05) < 0.009) hit(w, h, b); })).toBeGreaterThan(1); expect(go((w, h, b, i) => { if (i % 21 === 0) hit(w, h, b); })).toBeLessThan(2); expect(go(() => {})).toBe(0);
  });
  it('Imkes Bahnen werden nach fünf Sekunden trocken; Helden rutschen darauf nach', () => {
    const { w, b, team: [h] } = solo('cap_ferryman') as any, c = w.map.arena!; put(b, c.x, c.z - 7); put(h, c.x, c.z + 1); cast(w, b, 'im_anchor', h); run(w, 1.4); expect(lanes(w, b)).toHaveLength(1); expect(onWet(w, b, c.x, c.z)).toBe(true); w.state.zones.find((q: any) => q.look === 'wet_lane')!.x = c.x;
    const slide = () => { b.mem.next = 1e9; for (let i = 0; i < 40; i++) { input(w, h.id, { mz: -1 }); w.step(); } const z = h.z; input(w, h.id, {}); run(w, 1); return z - h.z; }; put(h, c.x, c.z + 3); const wet = slide(); run(w, 4.5); expect(lanes(w, b)).toHaveLength(0); put(h, c.x, c.z + 3); const dry = slide(); expect(wet).toBeGreaterThan(dry * 1.8);
  });
  it('Imke fällt hin, wenn sie niemanden erwischt, und bleibt stehen, wenn doch', () => {
    const go = (dodge: boolean) => { const { w, b, team: [h] } = solo('cap_ferryman') as any, c = w.map.arena!; put(b, c.x, c.z - 7); put(h, c.x, c.z); cast(w, b, 'im_glide', h); for (let i = 0; i < 60 * 3; i++) { if (dodge && b.action?.phase === 'active') put(h, c.x + 7, c.z); w.step(); if (b.mem.exposed > w.state.time) return true; } return false; }; expect(go(true)).toBe(true); expect(go(false)).toBe(false);
  });
  it('Veits Flaschen heilen ihn; jede zerschlagene verletzt ihn, die dritte wirft ihn um', () => {
    const { w, b, team: [h] } = solo('cap_surgeon') as any; b.hp = b.stats.maxHp * 0.7; put(h, b.x, b.z + 5); cast(w, b, 'vt_flasks', h); run(w, 1.5); const l = w.state.actors.filter((a: Actor) => a.defId === 'tonic_flask'); expect(l).toHaveLength(3); const a = b.hp; run(w, 3); expect(b.hp).toBeGreaterThan(a); let hp = b.hp;
    for (const f of l) { expect(b.mem.exposed ?? 0).toBeLessThan(w.state.time); kill(w, f, h); run(w, 0.05); expect(b.hp).toBeLessThan(hp - b.stats.maxHp * 0.02); hp = b.hp; } expect(b.mem.exposed).toBeGreaterThan(w.state.time); expect(w.has(b, 'vulnerable')).toBe(true);
  });
  it('Veit heilt sich im Versteck nie über das hinaus, womit er kam', () => { const { w, b, team: [h] } = solo('cap_surgeon') as any; b.boss.phase = 2; b.hp = b.stats.maxHp * 0.54; for (let k = 0; k < 2; k++) { cast(w, b, 'vt_flasks', h); run(w, 18); } expect(b.hp).toBeLessThanOrEqual(b.stats.maxHp * 0.551); });
  it('Schweres kündigt sich lange genug an', () => { for (const id of IDS) for (const a of Enemies.get(id).abilities) { const d = Abilities.get(a); if (d.hits?.some((q) => q.heavy) || d.tags.includes('charge')) expect(d.windup, a).toBeGreaterThanOrEqual(0.8); } });
});
