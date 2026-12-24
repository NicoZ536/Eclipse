/** Die verlorene Seele: heimbringen oder verbrauchen. Das Grab liegt in einem ruhigen Raum und wird mit der Karte gesetzt. */
import { exact as Math } from '../../core/exact';
import type { Actor, Interactable } from '../../contracts/sim';
import { GROUND } from '../../contracts/ids';
import { TAU, clamp, dist } from '../../core/math';
import type { World } from '../../sim/World';
import { dropForAll, giveXp, healOrb, roomById, runEffect, storyAll } from '../../sim/world/api';
import { flag, int, num } from '../../sim/world/events/keep';
import { addEvent } from '../../sim/world/events/registry';
import { isGroup } from '../../sim/party';
import { distances } from '../../sim/world/gen/plan';
import { Stage, type RoomCtx } from '../../sim/world/gen/stage';
import { banish, blessing, everyone, fx, greet, memo, offer, settle, stalk, type Ctx, type Deal } from './kit';

const ID = 'lost_soul';
const VOICES = [
  'Bitte helft mir! Ich finde mein Grab nicht mehr. Bringt ihr mich hin? Dann schenke ich euch einen Segen.',
  'Ich bin gestorben und will nur noch schlafen. Das kann ich aber nur in meinem Grab. Bringt ihr mich bitte dorthin?',
  'Mein Grab ist gar nicht weit von hier. Aber die Schattlinge lassen mich nicht vorbei. Kommt ihr mit und passt auf mich auf?',
];
const graveOf = (w: World, i: Interactable) => w.state.interactables.find((o) => o.data.event === ID && o.data.grave && o !== i);
interface Walk { /** Startabstand */ d0?: number; ambush?: number; ping?: number; foes?: number[] }

const choices = ({ w, i }: Ctx): Deal[] => {
  const g = graveOf(w, i), place = g ? roomById(w, g.roomId)?.name : undefined;
  return [
    { id: 'guide', label: 'Die Seele zu ihrem Grab bringen', tone: 'spirit', desc: `Sie folgt dir zu ihrem Grab${place ? ` (${place})` : ''}. Unterwegs greifen Schattlinge an. Am Ziel: Segen und Heilung für jeden von euch.`, block: () => (g && i.state === 0 ? null : 'sie ist schon unterwegs'), run: ({ a }) => {
      i.state = 1; i.prompt = ''; i.data.follow = a.id; g!.state = 1; Object.assign(memo<Walk>(w, i), { d0: dist(i.x, i.z, g!.x, g!.z), ambush: 0, ping: 0, foes: [] });
      for (const p of w.players) w.toast(p.id, `Bringt die Seele zu ihrem Grab: ${place ?? 'dem Wegzeichen nach'}.`, 'info');
    } },
    { id: 'take', label: 'Ihre Kraft nehmen', tone: 'bad', desc: 'Du: +15 % Schaden, aber −10 % Höchstleben bis Laufende. Jeder von euch: Seelenessenz. Die Seele vergeht.', block: () => (i.state === 0 ? null : 'sie ist schon unterwegs'), run: ({ a }) => {
      i.state = 2; runEffect(w, a, 'w_might', 0.15); runEffect(w, a, 'w_frail', 0.1); dropForAll(w, 'essence', 8, i.x, i.z); fx(w, i, 'soul_drain', 'shadow'); storyAll(w, 'event_soul_taken'); w.toast(a.id, 'Die Seele ist vergangen. Du bist stärker, aber ihr Grab findet sie nie mehr.', 'bad');
    } },
  ];
};

function placeGrave(s: Stage, x: RoomCtx) {
  // Start oder Rast: beide sind immer ruhig. Gewählt wird, was einen lohnenden Weg ergibt.
  const far = distances(x.plan.rooms, x.room.id), rooms = x.plan.rooms.filter((r) => r.slot === 'start' || r.slot === 'camp').sort((a, b) => Math.abs(far[a.id]! - 60) - Math.abs(far[b.id]! - 60));
  const at = (lane: boolean) => { for (const r of rooms) for (const d of [1.7, 2.4, 3.2, 4]) for (let k = 0, o = s.rng.range(0, TAU); k < 16; k++) { const a = o + (k / 16) * TAU, px = r.x + Math.sin(a) * (r.r - d), pz = r.z + Math.cos(a) * (r.r - d); if (s.c.clear(px, pz, 0.8, { lane })) return new Stage(s.c, s.rng, px, pz, a + Math.PI, r.id); } return null; };
  const g = at(false) ?? at(true) ?? new Stage(s.c, s.rng, rooms[0]!.x, rooms[0]!.z + 2.5, 0, rooms[0]!.id);
  g.paint(1.5, GROUND.dirt, 0.8); g.put('gravestone', 0, 0, 0, { onLane: true }); g.put('candles', 0.8, 0.5); g.thing('event', 0, 0, { radius: 0.6, data: { event: ID, grave: true } });
}

/** Die Seele schwebt ihrem Führer nach; zweimal unterwegs riechen Schattlinge ihr Licht. */
function walk(w: World, i: Interactable, dt: number) {
  const g = graveOf(w, i), m = memo<Walk>(w, i); if (!g) return;
  const leads = (p: Actor | undefined): p is Actor => w.isAlive(p) && !(isGroup(w) && p.mem.absent); // wer die Verbindung verlor, geht nirgendwohin
  let lead = w.actor(i.data.follow); if (!leads(lead)) { lead = w.players.find(leads); if (!lead) return; i.data.follow = lead.id; }
  const home = dist(i.x, i.z, g.x, g.z), near = dist(lead.x, lead.z, g.x, g.z) < 5, to = near ? g : lead, d = dist(i.x, i.z, to.x, to.z), stop = near ? 0.2 : 1.7;
  if (d > stop) { const v = Math.min(d - stop, clamp(d * 1.6, 1.5, 11) * dt); i.x += ((to.x - i.x) / d) * v; i.z += ((to.z - i.z) / d) * v; i.rot = Math.atan2(to.x - i.x, to.z - i.z); }
  if ((m.ping = (m.ping ?? 0) - dt) <= 0) { m.ping = 9; w.emit({ type: 'ping', playerId: lead.id, x: g.x, z: g.z }); }
  if (m.ambush! < 2 && home < m.d0! * (m.ambush ? 0.35 : 0.7) && home > 6) { m.ambush!++; m.foes!.push(...stalk(w, lead, 'shadeling', Math.min(6, 2 + w.players.length))); w.toast(lead.id, 'Schattlinge greifen an! Sie wollen die Seele!', 'bad'); }
  if (home > 0.8) return;
  i.state = g.state = 2; i.x = g.x; i.z = g.z; banish(w, m.foes!, 'spirit');
  fx(w, g, 'soul_release', 'spirit', 5); storyAll(w, 'event_soul_home'); healOrb(w, g.x, g.z, 0.35);
  everyone(w, (p) => { giveXp(w, p.id, 60); w.toast(p.id, 'Die Seele sagt: „Da ist ja mein Grab! Danke!“', 'epic'); blessing(w, p, { title: 'Dank einer Seele', text: 'Die Seele hat ihre Ruhe gefunden. Wähle deinen Segen.' }); });
}

addEvent({
  keep: { all: { d0: num(0, 500), ambush: int(0, 2), ping: num(-60, 60) }, own: { met: flag }, live(w, i, m, owner) { const g = graveOf(w, i); if (i.data.grave) return true; if (!g) return false; i.prompt = ''; i.data.follow = owner.id; g.state = 1; m.d0 ??= dist(i.x, i.z, g.x, g.z); m.ambush ??= 0; m.foes = []; return true; } },
  id: ID, name: 'Die verlorene Seele', room: 'event', weight: 3,
  place(s, x) {
    s.paint(2.2, GROUND.moss, 1); s.thing('lost_soul', 0, 0.3, { prompt: 'Die Seele ansprechen', radius: 0.8, data: { event: ID, voice: s.rng.int(0, VOICES.length - 1) } });
    s.put('statue_broken', 0, -2); s.put('candles', -1.3, -0.6); s.put('candles', 1.2, -0.8); s.put('bones', 1.9, 0.3); placeGrave(s, x);
  },
  canUse: (_w, i) => i.state === 0 && !i.data.grave,
  use(w, i, a) { const c = { w, a, i }; if (!greet(c, 'lost_soul')) offer(c, { speaker: 'Verlorene Seele', who: 'lost_soul', tone: 'sad', text: VOICES[i.data.voice] ?? VOICES[0]!, deals: choices(c), decline: 'Nicht helfen' }); },
  choose(w, pid, option, i) { settle(w, pid, option, i, choices); },
  tick(w, i, dt) { if (i.state === 1 && !i.data.grave) walk(w, i, dt); },
});
