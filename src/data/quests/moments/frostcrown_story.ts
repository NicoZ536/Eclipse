/** Höhepunkte der Geschichte in der Frostkrone, Schritte 1 bis 4, und der beiden Rückwege. Eine Zeile je Auftrag steht in docs/MISSIONEN.md. */
import { exact } from '../../../core/exact';
import type { Element } from '../../../contracts/ids';
import type { Actor } from '../../../contracts/sim';
import { dist } from '../../../core/math';
import { walkTo } from '../../../sim/ai/nav';
import { Brains } from '../../../sim/registry';
import type { World } from '../../../sim/World';
import { fightIn } from '../../../sim/world/api';
import { setBowl } from '../../../sim/world/cold';
import { endRoom, markRooms, questOf } from '../../../sim/world/quests';
import { along, laneOf, nearestOn } from '../../../sim/world/quests/lane';
import { addMoment } from '../../../sim/world/quests/moments';
import { fx } from '../../events/kit';
import { crush } from '../beats/kit';

type At = { x: number; z: number };
const say = (w: World, text: string, tone: 'info' | 'good' | 'bad' | 'epic' = 'good') => { for (const p of w.players) w.toast(p.id, text, tone); };
const shake = (w: World, at: At, power = 0.6) => w.emit({ type: 'shake', x: at.x, z: at.z, power });
const foes = (w: World, at: At, r: number): Actor[] => w.state.actors.filter((a) => a.team === 'foes' && !a.dead && dist(a.x, a.z, at.x, at.z) < r);
const hit = (w: World, at: At, r: number, share: number, element: Element) => { for (const e of foes(w, at, r)) crush(w, e, share, element, 0.04); };
/** Erst die Meldung zum letzten Ziel lesen lassen, dann kommt der Höhepunkt, s */ const HUSH = 4;
const up = (w: World): Actor[] => w.players.filter((p) => w.isAlive(p) && !p.mem.absent);
/** Welle im Raum, ab 0; -1, solange dort niemand kämpft */
const waveIn = (w: World, roomId: number): number => { const f = fightIn(w, roomId); return f?.active ? f.wave : -1; };

/** Der Sturm fährt in die drei Fahnen und weht die Verlorenen reihenweise vom Joch. */
const GUSTS = 3, GUST_GAP = 2.4;
addMoment('frost_flags', { tick(w, dt, m) {
  const r = markRooms(w)[2]!; if (questOf(w).done < 3 || (m.gust ?? 0) >= GUSTS) return;
  if (m.gust === undefined) { if (waveIn(w, r.id) < 0 || foes(w, r, r.r + 2).filter((e) => e.mem.alert).length < 3) return; if ((m.hush = (m.hush ?? HUSH) - dt) > 0) return; m.gust = 0; m.wait = 0.6; say(w, 'Der Sturm fährt in die drei Fahnen und weht die Verlorenen vom Berg!', 'epic'); }
  if ((m.wait -= dt) > 0) return; m.wait = GUST_GAP; m.gust++; const dir = Math.PI * 1.25; w.emit({ type: 'fx', fx: 'blizzard', x: r.x, z: r.z, r: r.r, element: 'ice', dir }); shake(w, r, 0.5);
  hit(w, r, r.r + 3, 0.16, 'ice'); for (const e of foes(w, r, r.r + 3)) { w.push(e, dir, e.boss || e.midboss ? 1 : 4); w.status(e, 'chill', 4); }
} });

/** Halvar hat endlich verstanden, für wen die Straße frei sein soll. Er läuft voraus und schiebt die Verlorenen von der Straße, nicht mehr die Helden. */
const PLOUGH = 5.6, AHEAD = 6, WIDE = 4.2;
addMoment('frost_pass', { tick(w, dt, m) {
  const l = laneOf(w), q = questOf(w); if (!l || q.done < q.need || w.mem.chase === undefined) return; const from = l.stops[3] ?? 0;
  if (m.id === undefined) { if ((m.hush = (m.hush ?? 1.5) - dt) > 0) return; m.s = from + 3; m.next = m.s; const p = along(l, m.s); m.id = w.addInteractable({ kind: 'npc', x: p.x, z: p.z, rot: 0, radius: 0.8, state: 0, prompt: '', hold: 0, roomId: -1, data: { npc: 'snow_warden' } }).id; fx(w, p, 'soul_release', 'spirit', 4); say(w, 'Halvar lässt euch durch! Er räumt den Weg frei und schiebt diesmal nur die Verlorenen weg.', 'epic'); }
  const i = w.state.interactables.find((o) => o.id === m.id); if (!i) return; let lead = from; for (const p of up(w)) lead = Math.max(lead, nearestOn(l, p, from, l.length));
  const goal = Math.min(l.length - 4, lead + AHEAD); if (goal > m.s) m.s = Math.min(goal, m.s + dt * PLOUGH * 1.4); const p = along(l, m.s), n = along(l, m.s + 0.8); if (dist(p.x, p.z, n.x, n.z) > 0.1) i.rot = exact.atan2(n.x - p.x, n.z - p.z); i.x = p.x; i.z = p.z;
  if (m.s < m.next) return; m.next = m.s + 3; fx(w, p, 'snow_burst', 'ice', 2.6); hit(w, p, WIDE, 0.4, 'ice'); for (const e of foes(w, p, WIDE)) { const a = exact.atan2(e.x - p.x, e.z - p.z); w.push(e, a, 5); w.status(e, 'stun', 1.6); }
} });

/** Der Torwächter will durchs Burgtor fliehen, aber der Schlüssel klemmt im Schloss. */
Brains.add('gate_escape', (w, a) => { const to = a.mem.fleeTo as At | undefined; if (to) walkTo(w, a, to.x, to.z, 1.5); });
const RUN = 4, STUCK = 5;
addMoment('frost_gate', {
  tick(w, dt, m) {
    const r = markRooms(w)[2]!, a = questOf(w).done === 2 ? w.actor(w.state.run.bossId ?? 0) : null; if (!a || a.dead || m.stuck) return;
    if (m.run === undefined) {
      if (a.hp > a.stats.maxHp * 0.2) return; const arch = w.map.props.filter((p) => p.kind === 'arch').sort((p, q) => dist(p.x, p.z, r.x, r.z) - dist(q.x, q.z, r.x, r.z))[0] ?? r, d = dist(arch.x, arch.z, r.x, r.z) || 1, k = Math.max(0, d - 3) / d;
      m.run = 0; a.action = null; a.mem.fleeTo = w.freeSpot(r.x + (arch.x - r.x) * k, r.z + (arch.z - r.z) * k, a.radius, r); a.mem.brain = 'gate_escape'; say(w, 'Der Torwächter will durchs Burgtor fliehen!', 'bad'); return;
    }
    const to = a.mem.fleeTo as At; if ((m.run += dt) < RUN && dist(a.x, a.z, to.x, to.z) > 1.2) return;
    m.stuck = true; a.mem.brain = undefined; a.mem.fleeTo = undefined; fx(w, a, 'gate_slam', 'physical', 3); shake(w, a, 0.5); w.status(a, 'stun', STUCK); w.status(a, 'vulnerable', STUCK + 1); say(w, 'Der Schlüssel klemmt! Er zerrt daran und achtet nicht mehr auf euch. Jetzt!', 'epic');
  },
  won(w) { const r = endRoom(w); fx(w, r, 'gate_slam', 'physical', 6); shake(w, r, 0.9); },
});

/** Edda sieht von ihrem Turm aus Linns Decke. Mit jeder Welle geht im Spielhof ein Feuer von selbst an, und seine Wärme wirft die Verlorenen zurück. */
const LIGHTS = ['Oben im Turm geht ein Licht an. Edda hat Linns Decke gesehen!', 'Noch ein Feuer geht an, ganz von selbst!', 'Alle Feuer im Hof brennen. Heute nimmt Edda keines davon weg.'];
addMoment('frost_things', { tick(w, dt, m) {
  const q = questOf(w), r = endRoom(w), n = (m.lit ??= 0) as number; if (q.done < q.need || n >= LIGHTS.length || waveIn(w, r.id) < n || foes(w, r, r.r + 2).length < 2) return;
  if ((m.hush = (m.hush ?? HUSH) - dt) > 0 || m.t < (m.next ?? 0)) return; m.lit = n + 1; m.next = m.t + 6; const cold = w.state.interactables.filter((i) => i.kind === 'firebowl' && i.roomId === r.id && i.state === 0)[0], at = cold ?? r; if (cold) setBowl(w, cold, true);
  fx(w, at, 'song_ends', 'fire', 7); fx(w, at, 'ember_ring', 'fire', 6); shake(w, at, 0.4); hit(w, at, 7, 0.3, 'fire'); for (const e of foes(w, at, 7)) { w.push(e, exact.atan2(e.x - at.x, e.z - at.z), 3); w.status(e, 'stun', 1.2); } say(w, LIGHTS[n]!, n === 0 ? 'epic' : 'good');
} });

/** Vom Pass weht Schnee bis in den Wald, aber das Harzholz brennt weiter: Um jeden Helden lodert ein Kreis, vor dem die Verlorenen zurückweichen. */
const BLAZE = 3.6, FLARE = 1.3;
addMoment('frost_resin', { tick(w, dt, m) {
  const r = markRooms(w)[2]!; if (questOf(w).done < 3 || (m.wait === undefined && waveIn(w, r.id) < 0)) return;
  if (m.wait === undefined) { if ((m.hush = (m.hush ?? HUSH) - dt) > 0) return; m.wait = 0.5; m.n = 0; say(w, 'Vom Pass weht Schnee herüber, aber euer Harzholz brennt weiter! Die Verlorenen weichen davor zurück.', 'epic'); for (const p of up(w)) w.spawnZone({ look: 'sun_patch', element: 'fire', team: 'heroes', ownerId: p.id, followId: p.id, x: p.x, z: p.z, shape: { k: 'circle', r: BLAZE }, life: 90, tags: ['warmth'] }); }
  if ((m.wait -= dt) > 0) return; m.wait = FLARE; m.n++; if (m.n % 2) w.emit({ type: 'fx', fx: 'snow_gust', x: r.x, z: r.z, r: r.r, element: 'ice', dir: 0.8 });
  for (const p of up(w)) { const near = foes(w, p, BLAZE); if (!near.length) continue; fx(w, p, 'ember_ring', 'fire', BLAZE); for (const e of near) { crush(w, e, 0.05, 'fire', 0.02); w.status(e, 'burn', 2); if (!e.boss && !e.midboss) w.push(e, exact.atan2(e.x - p.x, e.z - p.z), 1.2); } }
} });

/** Auch Verlorene haben kalte Füße: Wer dem dampfenden Karren zu nahe kommt, bleibt stehen und wärmt sich, statt zu kämpfen. */
const COSY = 6, REST = 3.2, AGAIN = 11;
addMoment('frost_stones', { tick(w, dt, m) {
  const q = questOf(w), r = endRoom(w); if (q.done < q.need || waveIn(w, r.id) < 0) return; const cart = w.state.interactables.find((i) => i.id === w.mem.salvage?.wagon?.cart) ?? r; if ((m.wait = (m.wait ?? 4) - dt) > 0) return;
  const cosy = foes(w, cart, COSY).filter((e) => !e.elite.length && !e.boss); if (cosy.length < 2) return; m.wait = AGAIN; fx(w, cart, 'kettle_smoke', 'fire', COSY); for (const e of cosy) { w.status(e, 'stun', REST); w.status(e, 'vulnerable', REST + 1); }
  if (!m.told) { m.told = true; say(w, 'Die Verlorenen merken, wie warm der Karren ist. Sie bleiben stehen und wärmen sich die Füße!', 'epic'); }
} });
