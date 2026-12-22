/** Messungen der Entwicklungsseite: Zeichenlast im Kampf und Speicher über Kartenwechsel. Bildraten sind unter SwiftShader bedeutungslos, Mengen nicht. */
import type { GameSession, RenderApi } from '../../contracts/app';
import type { RegionId } from '../../contracts/ids';
import type { LocalSession } from '../../app/LocalSession';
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

/** n Kartenwechsel durch alle Regionen; danach dürfen Geometrien, Texturen und Programme nicht wachsen. */
export function switchLoad(r: RenderApi, n = 10) {
  const gl = glOf(r), ids: RegionId[] = ['hub', 'woods', 'valtheris', 'sanctum', 'ashlands', 'citadel'], rows: string[] = [];
  for (let i = 0; i < n; i++) {
    const regionId = ids[i % ids.length]!, t = performance.now(), map = generateLevel({ regionId, seed: 7, difficulty: 'wanderer', buildings: { smithy: 2, archive: 2, sanctuary: 2, market: 2, training: 2, portal: 2 } }), g = performance.now(); r.setLevel(map); const b = performance.now(); r.frame(null, 0.016); r.frame(null, 0.016);
    const m = gl.info.memory; rows.push(`${regionId}: Geo ${m.geometries} Tex ${m.textures} Prog ${gl.info.programs?.length} Heap ${r.perf.memoryMb} MB Karte ${Math.round(g - t)} ms Aufbau ${Math.round(b - g)} ms`);
  } return rows;
}
