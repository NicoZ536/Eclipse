/** Spielt einen ganzen Lauf: folgt dem Wegweiser, kämpft mit dem Kampf-Bot, öffnet Truhen, wählt den ersten Segen. */
import type { Actor } from '../src/contracts/sim';
import { BTN } from '../src/contracts/sim';
import type { ClassId, DifficultyId, RegionId } from '../src/contracts/ids';
import { World } from '../src/sim/World';
import { Regions } from '../src/sim/registry';
import { navOf } from '../src/sim/ai/nav';
import { nextRoom } from '../src/sim/world/director';
import { distances } from '../src/sim/world/gen/plan';
import { fightsOf } from '../src/sim/world/encounters';
import { angleTo, dist } from '../src/core/math';
import { drive, hero } from './ai.bot';
import { spec } from './helpers';

export interface RunReport { region: RegionId; phase: string; minutes: number; bossAt: number; kills: number; downs: number; rooms: string; xp: number; items: number; boons: number; fights: { room: string; kind: string; sec: number }[]; stuck: string; /** Verblutete */ deaths: number; /** meiste Gegner zugleich */ most: number; /** Erfahrung je Kopf */ xps: number[]; /** Prozessorzeit je Tick in ms */ tick: number; w: World }
export function playRun(o: { region: RegionId; seed: number; cls?: ClassId; cls2?: ClassId; /** ganze Gruppe, ersetzt cls und cls2 */ party?: ClassId[]; level?: number; boost?: number; /** öffnet Truhen am Weg */ explore?: boolean; /** besucht vor dem Boss jeden bekannten Raum */ full?: boolean; difficulty?: DifficultyId; maxMin?: number }): RunReport {
  const w = new World({ ...spec(o.region, o.seed), difficulty: o.difficulty ?? 'wanderer' }), level = o.level ?? Regions.get(o.region).level, list = o.party ?? [o.cls ?? 'guardian', ...(o.cls2 ? [o.cls2] : [])], heroes = list.map((c) => hero(w, c, level, o.boost ?? 1)), p = heroes[0]!; if (heroes.length < 2) w.addCompanion(p.id, 'c_healer', level);
  const began = new Map<number, number>(), fights: RunReport['fights'] = [], skip = new Set<number>(); let bossAt = 0, still = 0, lx = 0, lz = 0, stuck = '', downs = 0, boons = 0, deaths = 0, most = 0, cpu = 0, ticks = 0; const max = (o.maxMin ?? 25) * 3600;
  for (let i = 0; i < max && w.state.run.phase === 'active'; i++) {
    for (const f of fightsOf(w)) if (f.active && !began.has(f.roomId)) began.set(f.roomId, w.state.time);
    for (const h of heroes) act(w, h, o.explore ?? true, !!o.full, skip); const c0 = process.cpuUsage(); w.step(); const c = process.cpuUsage(c0); cpu += c.user + c.system; ticks++; most = Math.max(most, w.state.run.enemiesLeft);
    for (const e of w.drain()) {
      if (e.type === 'room' && e.what === 'cleared') { const r = w.map.rooms.find((x) => x.id === e.roomId)!; fights.push({ room: r.name, kind: r.type, sec: Math.round(w.state.time - (began.get(r.id) ?? w.state.time)) }); }
      if (e.type === 'bossIntro') bossAt = w.state.run.time; if (e.type === 'downed' && heroes.some((h) => h.id === e.actorId)) downs++; if (e.type === 'death' && heroes.some((h) => h.id === e.actorId)) deaths++; if (e.type === 'boon') boons++;
      if (e.type === 'dialog') { const d = e.dialog; w.command(e.playerId, { cmd: 'dialog', dialogId: d.id, option: d.kind === 'boon' ? d.options[0]!.id : 'close' }); }
    }
    // Festhängen erkennen
    if (i % 600 === 0) { const foes = w.state.actors.some((a) => a.team === 'foes' && !a.dead && a.mem.alert); if (!foes && dist(lx, lz, p.x, p.z) < 1.5 && !p.downed) { if (++still > 2) { stuck = `${p.x.toFixed(1)},${p.z.toFixed(1)} Ziel ${JSON.stringify(w.state.run.goal)} ${w.state.run.objective}`; break; } } else still = 0; lx = p.x; lz = p.z; }
  }
  const l = w.lootOf(p.id), r = w.state.run; return { region: o.region, phase: r.phase, minutes: +(r.time / 60).toFixed(1), bossAt: +(bossAt / 60).toFixed(1), kills: l.kills, downs, rooms: `${r.discovered.length}/${w.map.rooms.length}`, xp: l.xp, items: l.items.length, boons, fights, stuck, deaths, most, xps: heroes.map((h) => w.lootOf(h.id).xp), tick: cpu / 1000 / ticks, w };
}
function act(w: World, h: Actor, explore: boolean, full: boolean, skip: Set<number>) {
  const foe = w.nearest(h.x, h.z, 16, (a) => a.team === 'foes' && !!a.mem.alert), partner = w.heroes.find((o) => o.kind === 'player' && o !== h && o.downed && !o.dead); drive(w, h, { seed: h.id }); if (foe || h.downed || partner) return;
  const inp = w.inputs.get(h.id)!; inp.buttons = 0; inp.mx = inp.mz = 0;
  const things = explore ? w.state.interactables.filter((i) => i.state === 0 && !!i.prompt && !skip.has(i.id) && ['chest', 'resource', 'shrine', 'campfire', 'exit_portal'].includes(i.kind) && (i.id === h.mem.botThing || dist(i.x, i.z, h.x, h.z) < 22) && (i.kind !== 'exit_portal' || w.state.run.phase !== 'active')) : [];
  // Ein einmal gewähltes Objekt bleibt Ziel, sonst pendelt der Bot zwischen zweien
  const near = things.find((i) => i.id === h.mem.botThing) ?? things.sort((a, b) => dist(a.x, a.z, h.x, h.z) - dist(b.x, b.z, h.x, h.z))[0]; h.mem.botThing = near?.id;
  // Rundgang: der nächste unbesuchte Raum bleibt Ziel, bis er betreten ist
  let tour: { x: number; z: number } | null = null; if (full && !w.state.run.objective.startsWith('Kehrt') && w.mem.here !== undefined) {
    const left = w.map.rooms.filter((r) => r.type !== 'secret' && r.type !== 'boss' && !w.state.run.discovered.includes(r.id)).map((r) => r.id); if (!left.includes(w.mem.botRoom)) { let best = Infinity; for (const id of left) { const d = distances(w.map.rooms, w.mem.here)[id]!; if (d < best) { best = d; w.mem.botRoom = id; } } }
    const n = left.length ? nextRoom(w, w.mem.here, [w.mem.botRoom]) : null; if (n) tour = { x: n.x, z: n.z };
  }
  const portal = w.state.run.objective.startsWith('Kehrt') ? w.state.interactables.find((i) => i.kind === 'exit_portal') : undefined, t = near ?? portal ?? tour ?? w.state.run.goal; if (!t) return;
  const thing = near ?? portal, d = dist(h.x, h.z, t.x, t.z); if (thing && d < thing.radius + 1.35) { inp.buttons = BTN.interact; h.mem.botHold = (h.mem.botHold ?? 0) + 1; if (h.mem.botHold > 240) { skip.add(thing.id); h.mem.botHold = 0; } return; }
  const last = w.map.rooms[w.mem.here ?? 0]!, door = w.state.gates.filter((g) => g.look === 'veil').map((g) => navOf(w).waypoint(h.x, h.z, g.x, g.z, h.radius)).find((x) => x), /* lange Brücken übersteigen die Suchweite der KI: erst zum Tor */ wp = navOf(w).waypoint(h.x, h.z, t.x, t.z, h.radius) ?? (near ? null : door) ?? (near ? null : navOf(w).waypoint(h.x, h.z, last.x, last.z, h.radius)); if (!wp) { if (near) skip.add(near.id); return; } // hängt der Bot an einer Kante, geht er kurz schräg wie ein Mensch
  if (Math.hypot(h.x - h.px, h.z - h.pz) < 0.02) h.mem.botJam = (h.mem.botJam ?? 0) + 1; else if (h.mem.botJam > 0 && h.mem.botJam < 20) h.mem.botJam = 0; if (h.mem.botJam > 60) h.mem.botJam = 0;
  const a = angleTo(h.x, h.z, wp.x, wp.z) + (h.mem.botJam >= 20 ? (Math.floor(w.state.tick / 90) % 2 ? 1.3 : -1.3) : 0); if (h.mem.botJam >= 20) h.mem.botJam++; inp.mx = Math.sin(a); inp.mz = Math.cos(a); inp.aimX = wp.x; inp.aimZ = wp.z;
}
