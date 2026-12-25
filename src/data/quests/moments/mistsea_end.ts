/**
 * Runas Wacht: Kanonen und Suchlichter auf der Fahrt (mistsea_boat), und sobald der Nebel aufs Deck kommt, halten die geretteten Fischer rundum auf ihren Booten Laternen hoch.
 * Nach dem Kampf kniet Runa vor den Helden, Swantje kommt an Bord, und die beiden reden miteinander (data/story/sea, SEA_TRUTH).
 */
import { exact } from '../../../core/exact';
import type { Actor } from '../../../contracts/sim';
import { TAU, angleTo, dist } from '../../../core/math';
import { moveTo } from '../../../sim/world/rescue';
import { endRoom, questOf } from '../../../sim/world/quests';
import { addMoment } from '../../../sim/world/quests/moments';
import { float } from '../../../sim/world/sea/boat';
import type { World } from '../../../sim/World';
import { UP, cast, stand, stroll, type Walker } from './cast';
import { sailing } from './mistsea_boat';
import { drop, fx, say, up, zone, type At } from './mistsea_kit';

/** So lange leuchtet ein Boot dieselbe Stelle aus, s; Halbmesser des Scheins */ const SHINE = 15, LIT = 4.6;
/** So lange nach dem Sieg treten alle zusammen; das Gespräch beginnt nach 6 s (director) */ const GATHER = 2.6, MEET = 5.2;
interface Boat extends At { a: number }

addMoment('sea_runa', { always(w, dt, m) {
  sailing('sea_runa', w, dt, m); const a = w.state.actors.find((o) => o.defId === 'fleet_captain'), c = w.map.arena ?? endRoom(w); if (!a) return;
  if (!a.dead) { if (a.mem.fog && a.boss?.phase === 3) lanterns(w, a, c, dt, m as never); return; }
  if (m.lamps) { drop(w, ...m.lamps); m.lamps = undefined; } if (!questOf(w).complete) return;
  m.after = (m.after ?? 0) + dt; if (m.after < GATHER) return; const lead = up(w)[0] ?? w.players[0]; if (!lead) return;
  if (!m.met || (m.met === 1 && m.after > MEET)) { const again = m.met === 1; m.met = again ? 2 : 1; if (!again || dist(a.x, a.z, lead.x, lead.z) > 5) m.swantje = gather(w, a, lead, m.swantje); } stroll(w, m.swantje, w.state.time % 11 < 7 ? a : lead, dt);
} });

/** Drei Boote rund ums Deck; zwei leuchten zugleich, reihum. In ihrem Schein gilt dasselbe wie an Runas eigenen Signallichtern (sim/ai/bosses/fleet_captain). */
function lanterns(w: World, a: Actor, c: At & { r: number }, dt: number, m: { boats?: Boat[]; lamps?: number[]; turn?: number; wait?: number }) {
  if (!m.boats) {
    m.boats = []; for (let k = 0; k < 24 && m.boats.length < 3; k++) { const t = UP + k * (TAU / 24) * 5, at = { x: c.x + exact.sin(t) * (c.r + 5), z: c.z + exact.cos(t) * (c.r + 5) }; if (float(w.map, false, at.x, at.z, 1.8).hit || m.boats.some((b) => Math.abs(exact.sin((b.a - t) / 2)) < 0.6)) continue; m.boats.push({ ...at, a: t }); }
    for (const [n, b] of m.boats.entries()) { const i = w.addInteractable({ kind: 'convoy', x: b.x, z: b.z, rot: b.a + TAU / 4, radius: 1.6, state: 0, prompt: '', hold: 0, roomId: -1, data: { n, crew: true } }); fx(w, i, 'boat_lands', 'physical', 3); }
    m.lamps = []; m.turn = 0; m.wait = 0; if (m.boats.length) say(w, 'Rund um das Schiff gehen Laternen an. Die Fischer sind euch nachgerudert und leuchten euch!', 'epic');
  }
  if (!m.boats.length || (m.wait! -= dt) > 0) return; m.wait = SHINE / 2; const b = m.boats[m.turn!++ % m.boats.length]!, at = { x: c.x + exact.sin(b.a) * c.r * 0.52, z: c.z + exact.cos(b.a) * c.r * 0.52 };
  m.lamps = m.lamps!.filter((id) => zone(w, id)); w.emit({ type: 'fx', fx: 'fog_beam', x: b.x, z: b.z, x2: at.x, z2: at.z, r: LIT, element: 'fire' }); m.lamps.push(w.spawnZone({ look: 'signal_light', element: 'fire', team: 'heroes', ownerId: a.id, ...at, shape: { k: 'circle', r: LIT }, arm: 0.6, life: SHINE, tags: ['mark', 'safe'] }).id);
}
/** Runa kniet vom Bild aus oberhalb der Helden, wo kein Dialogfeld steht, und Swantje tritt daneben. Alle sollen sehen, wer spricht. */
function gather(w: World, a: Actor, lead: Actor, swantje: Walker | undefined): Walker {
  for (const o of [...w.state.actors]) if (o.kind === 'summon' && !o.dead && w.heroes.some((h) => h.id === o.ownerId)) { fx(w, o, 'summon_fade', 'spirit', 1); w.removeActor(o.id); }
  for (const p of up(w)) if (p !== lead && dist(p.x, p.z, lead.x, lead.z) > 6) moveTo(w, p, w.freeSpot(lead.x + 1.6, lead.z + 1.6, p.radius), 'portal_pull');
  const chests = w.state.interactables.filter((i) => i.kind === 'chest' || i.kind === 'exit_portal'), exit = w.mem.exit as At | undefined; if (exit) Object.assign(exit, stand(w, lead, UP + Math.PI, 6.5, [...up(w), ...chests]));
  const busy: At[] = [...up(w), ...chests.flatMap((i) => [i, { x: i.x - 1, z: i.z - 1 }])], r = stand(w, lead, UP, 3.6, busy), s = stand(w, lead, UP + 0.9, 3.4, [...busy, r, r]);
  fx(w, a, 'fog_step', 'spirit', 2); a.x = a.px = r.x; a.z = a.pz = r.z; a.vx = a.vz = a.kx = a.kz = 0; a.facing = a.pf = angleTo(r.x, r.z, lead.x, lead.z); fx(w, r, 'fog_step', 'spirit', 2); for (const p of up(w)) p.facing = angleTo(p.x, p.z, r.x, r.z);
  const who = swantje ?? cast(w, 'swantje', w.freeSpot(s.x + exact.sin(UP) * 3, s.z + exact.cos(UP) * 3, 0.6), lead); Object.assign(who, { x: s.x, z: s.z }); return who;
}
