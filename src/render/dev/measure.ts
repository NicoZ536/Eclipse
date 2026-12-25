/** Messungen der Entwicklungsseite: Zeichenlast im Kampf und Speicher über Kartenwechsel. Bildraten sind unter SwiftShader bedeutungslos, Mengen nicht. */
import type { GameSession, RenderApi } from '../../contracts/app';
import type { ClassId, RegionId } from '../../contracts/ids';
import type { Actor } from '../../contracts/sim';
import type { LocalSession } from '../../app/LocalSession';
import { newCharacter, newProfile } from '../../meta/profile';
import { buildSetup } from '../../meta/setup';
import { Regions } from '../../sim/registry';
import { generateLevel } from '../../sim/world/generator';

interface Gl { info: { memory: { geometries: number; textures: number }; render: { calls: number; triangles: number }; programs: unknown[] | null } }
const glOf = (r: RenderApi) => (r as unknown as { gl: Gl }).gl;

/** Echter Kampf: Boss in der Arena oder n Gegner um den Helden; der Held zaubert reihum. Liefert Mittel und Höchstwert je Bild. */
export function combatLoad(s: LocalSession, view: GameSession, r: RenderApi, kind: 'boss' | 'crowd', steps = 90) {
  const w = s.world, st = w.state, me = st.actors.find((a) => a.id === s.localId)!, reg = Regions.get(st.spec.regionId), room = kind === 'boss' && w.map.arena ? w.map.arena : w.map.rooms.find((q) => q.type === 'combat') ?? w.map.rooms[0]!;
  w.mem.spawned = Object.fromEntries(w.map.rooms.map((q) => [q.id, true])); // der Director soll nichts dazustellen
  me.x = me.px = room.x; me.z = me.pz = room.z + 3; me.stats.maxHp = me.hp = 1e6; st.actors = st.actors.filter((a) => a === me);
  if (kind === 'boss' && reg.boss) st.run.bossId = w.spawnEnemy(reg.boss, room.x, room.z - 3, { level: 5, roomId: -1 }).id;
  for (let i = 0; i < (kind === 'boss' ? 4 : 14); i++) { const a = (i / (kind === 'boss' ? 4 : 14)) * 6.283; w.spawnEnemy(reg.enemies[i % reg.enemies.length]!.id, room.x + Math.sin(a) * 5.5, room.z + 3 + Math.cos(a) * 4.5, { level: 5, roomId: -1 }); }
  for (const a of st.actors) if (a !== me && !a.boss) a.stats.maxHp = a.hp = 1e5;
  const gl = glOf(r), out = { calls: 0, tris: 0, maxCalls: 0, maxTris: 0, frames: 0, programs0: gl.info.programs?.length ?? 0, programs1: 0, foes: st.actors.length - 1 };
  for (let i = 0; i < steps; i++) {
    me.energy = me.stats.maxEnergy; me.ult = 100; for (const k in me.cooldowns) delete me.cooldowns[k];
    w.inputs.set(me.id, { seq: i, mx: 0, mz: 0, aimX: room.x, aimZ: room.z, buttons: [1, 16, 32, 64, 128, 256][Math.floor(i / 20) % 6]! * (i % 20 < 10 ? 1 : 0), targetId: 0 });
    w.step(1 / 60); for (const e of w.drain()) r.handle(e, view); if (i % 2) continue; r.frame(view, 1 / 30); if (i < 20) continue;
    const { calls, triangles } = gl.info.render; out.frames++; out.calls += calls; out.tris += triangles; out.maxCalls = Math.max(out.maxCalls, calls); out.maxTris = Math.max(out.maxTris, triangles);
  }
  out.calls = Math.round(out.calls / out.frames); out.tris = Math.round(out.tris / out.frames); out.programs1 = gl.info.programs?.length ?? 0; return out;
}

/** Vier Helden, je Klasse einer; Belegung so, dass Schattenbilder, Geister, Banner, Riss und Statusketten vorkommen. Sechs Tasten reihum. */
const PARTY_KIT: Partial<Record<ClassId, { abilities: [string, string, string, string]; ultimate: string }>> = {
  guardian: { abilities: ['shield_bash', 'earthsplitter', 'warding_banner', 'oath_link'], ultimate: 'bulwark' }, shade: { abilities: ['miststep', 'venom_fan', 'shadow_snare', 'deathblades'], ultimate: 'night_of_knives' },
  arcanist: { abilities: ['arcane_missiles', 'frost_nova', 'void_rift', 'chain_lightning'], ultimate: 'absolute_zero' }, soulcaller: { abilities: ['spirit_guardian', 'soul_bind', 'soul_well', 'grave_grasp'], ultimate: 'army_of_lost' },
};
const KEYS = [1, 16, 32, 64, 128, 256];
export function addParty(s: LocalSession, level = 10): Actor[] {
  const w = s.world, setup = (c: ClassId) => { const h = newCharacter(c, c); h.level = level; h.loadout = { ...h.loadout, ...PARTY_KIT[c] }; return buildSetup(newProfile(), h); };
  w.updateSetup(s.localId, setup('guardian')); for (const c of ['shade', 'arcanist', 'soulcaller'] as const) w.addPlayer(setup(c)); w.drain(); return w.players;
}
/** Eigenzeit je Teil und Bild: hüllt die Methoden des Renderers ein. `stop` stellt sie wieder her. */
function profile(r: RenderApi) {
  type Obj = Record<string, (...a: unknown[]) => unknown>; const o = r as unknown as Record<string, Obj>, ms: Record<string, number[]> = {}, now: Record<string, number> = {}, undo: (() => void)[] = [];
  for (const [name, obj, key] of [['Figuren', o.stage, 'sync'], ['Kamera', o.rig, 'update'], ['Umgebung', o.env, 'update'], ['Sichtfenster', o.sight, 'update'], ['Effekte', o.fx, 'update'], ['Ereignisse', o.fx, 'handle'], ['Lichter', o.lights, 'update'], ['Zeichnen', o.post, 'render']] as const) {
    const own = Object.hasOwn(obj!, key), f = obj![key]!; ms[name] = []; now[name] = 0; obj![key] = function (this: unknown, ...a: unknown[]) { const t = performance.now(); try { return f.apply(obj, a); } finally { now[name]! += performance.now() - t; } }; undo.push(() => { if (own) obj![key] = f; else delete obj![key]; });
  }
  return { /** Bild abschließen */ next() { for (const k in now) { ms[k]!.push(now[k]!); now[k] = 0; } }, stop() { for (const f of undo) f(); const at = (l: number[], q: number) => +([...l].sort((a, b) => a - b)[Math.floor((l.length - 1) * q)] ?? 0).toFixed(2); return Object.fromEntries(Object.entries(ms).map(([k, l]) => [k, { mitte: at(l, 0.5), p95: at(l, 0.95), max: at(l, 1) }])); } };
}
/** Lage in Bildkoordinaten -1..1; `out` = höchster Betrag je Achse über den Lauf */
const spot = (r: RenderApi, a: Actor) => { const p = r.worldToScreen(a.x, 0.9, a.z); return [(p.x / innerWidth) * 2 - 1, 1 - (p.y / innerHeight) * 2] as const; };

/**
 * Kampf zu viert mit der echten Simulation: 18 Gegner um die Gruppe oder der Boss mit sechs Helfern. Alle Helden zaubern reihum und kreisen um ihren
 * Platz, jede Ultimate kommt alle 24 s (eine alle 6 s in der Gruppe); ein Drittel der Gegner ist sterblich und wird ersetzt, damit Tod und Auftritt mitzählen. Mit `prof` Eigenzeiten je Teil, mit `gc` (--expose-gc) der Speicher.
 */
export function partyLoad(s: LocalSession, view: GameSession, r: RenderApi, kind: 'boss' | 'crowd', o: { sec?: number; setup?: boolean; from?: number; /** nichts zeichnen, nur rechnen: schnell bis zu einem Bildzeitpunkt */ dry?: boolean; /** Grenzlast statt Spielbetrieb: Abklingzeiten höchstens 1,5 s, alle Ultimates alle 6 s */ stress?: boolean; /** statt der Gegner und des Bosses dieses Gebiets, für Türen, Jagd und Zwischenbosse */ foes?: string[]; boss?: string; /** statt des ersten Kampfraums oder der Arena */ at?: { x: number; z: number }; /** nur die eigene Beute zeigen, wie der Server sie schickt */ own?: boolean } = {}) {
  const w = s.world, st = w.state, reg = Regions.get(st.spec.regionId), room = o.at ?? (kind === 'boss' && w.map.arena ? w.map.arena : w.map.rooms.find((q) => q.type === 'combat') ?? w.map.rooms[0]!), lead = (o.boss ?? reg.boss) as typeof reg.boss, all = w.players, gl = glOf(r), total = kind === 'boss' ? 6 : 18;
  const home = [[-1.8, 3], [2.2, 3.6], [-3.4, 5.6], [3.2, 6.4]] as const, kin = o.foes ? o.foes.map((id) => ({ id: id as (typeof reg.enemies)[number]['id'] })) : [...reg.enemies]; let made = 0;
  const foe = () => { const i = made++, a = i * 2.4, e = w.spawnEnemy(kin[i % kin.length]!.id, room.x + Math.sin(a) * 5.5, room.z + 3 + Math.cos(a) * 4.5, { level: 10, roomId: -1 }); if (i % 3) e.stats.maxHp = e.hp = 1e5; };
  if (o.setup !== false) {
    w.mem.spawned = Object.fromEntries(w.map.rooms.map((q) => [q.id, true])); st.actors = st.actors.filter((a) => a.kind === 'player');
    all.forEach((p, i) => { p.x = p.px = room.x + home[i]![0]; p.z = p.pz = room.z + home[i]![1]; p.stats.maxHp = p.hp = 1e6; }); if (kind === 'boss' && lead) { const b = w.spawnEnemy(lead, room.x, room.z - 3, { level: 10, roomId: -1 }); b.stats.maxHp = b.hp = 1e7; st.run.bossId = b.id; } for (let i = 0; i < total; i++) foe();
  }
  const heap = () => { (globalThis as { gc?: () => void }).gc?.(); return +(((performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? 0) / 1048576).toFixed(1); };
  const post = (r as unknown as { post: { render: unknown } }).post; if (o.dry) post.render = () => {};
  const prof = profile(r), list: number[][] = [], figs: number[] = [], mem: string[] = [], out = { calls: 0, tris: 0, maxCalls: 0, maxTris: 0, figures: 0, maxFigures: 0, programs: [gl.info.programs?.length ?? 0, 0], sim: 0, edge: all.map(() => [0, 0]), /** Erschütterung: Mittel und Höchstwert (0..1) */ shake: [0, 0], windows: 0 }, rig = (r as unknown as { rig: { trauma: number } }).rig, win = (r as unknown as { u: { uWinB: { value: { w: number }[] } } }).u.uWinB.value, steps = Math.round((o.sec ?? 6) * 60), from = o.from ?? 0; let sim = 0;
  for (let i = from; i < from + steps; i++) {
    all.forEach((p, k) => { p.energy = p.stats.maxEnergy; p.hp = p.stats.maxHp; p.ult = 0; if (i % (o.stress ? 360 : 1440) >= k * (o.stress ? 90 : 360) + 60 && i % (o.stress ? 360 : 1440) < k * (o.stress ? 90 : 360) + 180) p.ult = 100; if (o.stress) for (const c in p.cooldowns) p.cooldowns[c] = Math.min(p.cooldowns[c]!, 1.5); const j = i + k * 17, a = j * 0.02, hx = room.x + home[k]![0] + Math.sin(a) * 1.4 - p.x, hz = room.z + home[k]![1] + Math.cos(a) * 1.4 - p.z, l = Math.max(1, Math.hypot(hx, hz)); w.inputs.set(p.id, { seq: i, mx: hx / l, mz: hz / l, aimX: room.x, aimZ: room.z - (kind === 'boss' ? 3 : 0), buttons: KEYS[Math.floor(j / 20) % 6]! * (j % 20 < 10 ? 1 : 0), targetId: 0 }); });
    const t = performance.now(); w.step(1 / 60); sim += performance.now() - t; if (o.own) st.pickups = st.pickups.filter((q) => !q.ownerId || q.ownerId === s.localId); if (w.state.actors.filter((a) => a.kind === 'enemy' && !a.dead && !a.boss).length < total) foe(); for (const e of w.drain()) r.handle(e, view); if (i % 2) continue; r.frame(view, 1 / 30); prof.next(); if (i - from < 20) continue;
    list.push([gl.info.render.calls, gl.info.render.triangles]); figs.push(st.actors.length); out.shake[0]! += rig.trauma; out.shake[1] = Math.max(out.shake[1]!, rig.trauma); out.windows = Math.max(out.windows, win.filter((b) => b.w > 0).length); all.forEach((p, k) => { const [x, y] = spot(r, p), e = out.edge[k]!; e[0] = Math.max(e[0]!, Math.abs(x)); e[1] = Math.max(e[1]!, Math.abs(y)); });
    if ((i - from) % 600 === 20) mem.push(`${Math.round((i - from) / 60)} s: Heap ${heap()} MB Geo ${gl.info.memory.geometries} Tex ${gl.info.memory.textures} Prog ${gl.info.programs?.length} Figuren ${st.actors.length}`);
  }
  mem.push(`Ende: Heap ${heap()} MB Geo ${gl.info.memory.geometries} Tex ${gl.info.memory.textures} Prog ${gl.info.programs?.length} Figuren ${st.actors.length}`); const mean = (f: (q: number[]) => number) => Math.round(list.reduce((a, q) => a + f(q), 0) / list.length);
  out.calls = mean((q) => q[0]!); out.tris = mean((q) => q[1]!); for (const [c, d] of list) { out.maxCalls = Math.max(out.maxCalls, c!); out.maxTris = Math.max(out.maxTris, d!); } out.shake = [out.shake[0]! / list.length, out.shake[1]!].map((v) => +v.toFixed(2)); out.figures = Math.round(figs.reduce((a, b) => a + b, 0) / figs.length); out.maxFigures = Math.max(...figs); out.programs[1] = gl.info.programs?.length ?? 0; out.sim = +(sim / steps).toFixed(2); out.edge = out.edge.map((e) => e.map((v) => +v.toFixed(2)));
  const ms = prof.stop(); if (o.dry) delete post.render; return { ...out, ms, mem };
}

/** Ein Kartenwechsel wie im Spiel, danach zwei Bilder: Karte, Aufbau und was auf der Grafikkarte liegt */
export function switchTo(r: RenderApi, regionId: RegionId) {
  const gl = glOf(r), t = performance.now(), map = generateLevel({ regionId, seed: 7, difficulty: 'wanderer', buildings: { smithy: 2, archive: 2, sanctuary: 2, market: 2, training: 2, portal: 2 } }), g = performance.now(); r.setLevel(map); const b = performance.now(); r.frame(null, 0.016); r.frame(null, 0.016);
  return [{ karteMs: Math.round(g - t), aufbauMs: Math.round(b - g), geometrien: gl.info.memory.geometries, texturen: gl.info.memory.textures, programme: gl.info.programs?.length ?? 0 }];
}
/** n Kartenwechsel durch alle Regionen; danach dürfen Geometrien, Texturen und Programme nicht wachsen. */
export function switchLoad(r: RenderApi, n = 10) {
  const gl = glOf(r), ids: RegionId[] = ['hub', 'woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'], rows: string[] = [];
  for (let i = 0; i < n; i++) {
    const regionId = ids[i % ids.length]!, t = performance.now(), map = generateLevel({ regionId, seed: 7, difficulty: 'wanderer', buildings: { smithy: 2, archive: 2, sanctuary: 2, market: 2, training: 2, portal: 2 } }), g = performance.now(); r.setLevel(map); const b = performance.now(); r.frame(null, 0.016); r.frame(null, 0.016);
    const m = gl.info.memory; rows.push(`${regionId}: Geo ${m.geometries} Tex ${m.textures} Prog ${gl.info.programs?.length} Heap ${Math.round(((performance as unknown as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? 0) / 1048576)} MB Karte ${Math.round(g - t)} ms Aufbau ${Math.round(b - g)} ms`);
  } return rows;
}
