/**
 * Dieb: Ein Gegner schnappt sich, was ihr braucht, und rennt damit im Raum davon. Alle paar Sekunden sieht er sich um und bleibt kurz stehen, jeder Treffer bremst ihn.
 * Holt ihr ihn nicht rechtzeitig ein, bläst er Alarm und bekommt Verstärkung. Bei Bergungen trägt er die Last selbst und lässt sie fallen, wo er stirbt.
 */
import { exact } from '../../../core/exact';
import type { EnemyId, PropKind } from '../../../contracts/ids';
import { COLLIDE } from '../../../sim/world/gen/canvas';
import type { Actor, Interactable } from '../../../contracts/sim';
import { dist } from '../../../core/math';
import { walkTo } from '../../../sim/ai/nav';
import { Brains } from '../../../sim/registry';
import type { World } from '../../../sim/World';
import { healOrb } from '../../../sim/world/api';
import { fightsOf, inRoom } from '../../../sim/world/encounters';
import { addBeat, endBeat, targetOf, type Beat } from '../../../sim/world/quests/beats';
import { fx } from '../../events/kit';
import { battle, running, rouse, say, troops } from './kit';

/** So lange habt ihr Zeit, s */ const LIMIT = 38, /** alle … s ein Blick zurück, so lange, s */ LOOK = 4.2, PAUSE = 1.3;
Brains.add('beat_runner', (w, a) => {
  const m = a.mem, r = m.course as { x: number; z: number; r: number }, now = w.state.time; m.alert = m.alarmed = true; if (a.action || !r) return; m.lookAt ??= now + LOOK;
  if (now > m.lookAt) { if (now > m.lookAt + PAUSE) m.lookAt = now + LOOK; const h = w.nearest(a.x, a.z, 20, (o) => o.team !== a.team); a.intent.face = h ? exact.atan2(h.x - a.x, h.z - a.z) : null; return; }
  const h = w.nearest(a.x, a.z, 7, (o) => o.kind === 'player'), to = m.to as { x: number; z: number } | undefined;
  if (!to || dist(a.x, a.z, to.x, to.z) < 1.2 || now > m.toEnd) { // immer weiter im Kreis, weg vom nächsten Helden
    const at = exact.atan2(a.x - r.x, a.z - r.z), turn = h ? (exact.sin(exact.atan2(h.x - r.x, h.z - r.z) - at) > 0 ? -1 : 1) : (m.dir ?? 1); m.dir = turn; const p = w.freeSpot(r.x + exact.sin(at + turn * 0.9) * r.r * 0.66, r.z + exact.cos(at + turn * 0.9) * r.r * 0.66, a.radius); m.to = p; m.toEnd = now + 2.4;
  }
  if (!walkTo(w, a, m.to.x, m.to.z, w.has(a, 'slow') ? 0.85 : 1)) m.toEnd = 0;
});
const thief = (w: World, b: Beat): Actor | undefined => { const a = w.actor(b.mem.id); return a && !a.dead ? a : undefined; };
/** Bergung: Die Last hat keinen Körper und geht mit */ const portable = (w: World) => w.state.spec.quest?.kind === 'salvage';
/** Auftragsarten, bei denen er das Ziel selbst fortträgt und fallen lässt. Nennt der Auftrag mit `look` etwas anderes (Papiere, Hut, Schlüssel), bleibt das Ziel stehen */ const TAKES = new Set<string | undefined>(['traces', 'hold', 'seals', 'door']);
const takes = (w: World, b: Beat, t: Interactable | undefined): t is Interactable => !!t && TAKES.has(w.state.spec.quest?.kind) && (!b.opts.look || b.opts.look === t.data.look);
const lootOf = (w: World, b: Beat) => w.state.interactables.find((i) => i.id === b.mem.loot);
/** Wer von seinen Leuten noch steht, der nächste zuerst: Bis dahin bleibt das Ziel gesperrt */
function crewOf(w: World, b: Beat): Actor | undefined { const p = w.players.find((o) => w.isAlive(o)) ?? b.room, ids = fightsOf(w).find((f) => f.roomId === b.room.id && !f.done)?.ids ?? []; return w.state.actors.filter((o) => ids.includes(o.id) && !o.dead).sort((x, y) => dist(x.x, x.z, p.x, p.z) - dist(y.x, y.z, p.x, p.z) || x.id - y.id)[0]; }
/** Was er trug, liegt jetzt dort, wo er fiel; außerhalb des Raums stünde es verloren da, dann liegt es wieder an seinem Platz */
function giveBack(w: World, b: Beat, t: Interactable, at: { x: number; z: number }) { delete t.data.stolen; if (!inRoom(b.room, at, -0.5)) return; const p = w.freeSpot(at.x, at.z, 0.7), k = w.state.run.quest!.marks[b.n]!; t.data.stood = [t.x, t.z]; t.x = k.x = p.x; t.z = k.z = p.z; }
/** Auf den Rücken passt es nur verkleinert: bis gut einen Meter breit */
const slung = (look: string) => (look === 'gearwork' ? 0.35 : /^banner|^lantern/.test(look) ? 0.6 : Math.round(Math.min(1, 0.6 / (COLLIDE[look as PropKind] ?? 0.6)) * 100) / 100);
function dropLoot(w: World, b: Beat) { if (b.mem.loot) w.state.interactables = w.state.interactables.filter((i) => i.id !== b.mem.loot); b.mem.loot = undefined; }
addBeat('runner', {
  near: -1,
  start(w, b) {
    if (b.quarry) { const a = w.actor(b.quarry); if (a) a.mem.flees = true; return; }
    const t = targetOf(w, b) ?? b.room, a = w.spawnEnemy((b.opts.foe as EnemyId) ?? b.looks.thief, t.x, t.z, { level: w.mem.level, look: 'emerge', roomId: b.room.id }), team = Math.max(4.2, ...w.players.map((p) => p.stats.moveSpeed));
    a.name = b.opts.name ?? 'Der Dieb'; a.stats.maxHp = Math.round(a.stats.maxHp * 4.5); a.hp = a.stats.maxHp; a.stats.moveSpeed = team * 0.94; a.mem.brain = 'beat_runner'; a.mem.course = { x: b.room.x, z: b.room.z, r: b.room.r }; b.mem.id = a.id; b.mem.hp = a.hp;
    const goal = targetOf(w, b), own = takes(w, b, goal); if (own) { b.mem.own = true; goal.data.stolen = true; }
    const swag = own ? goal.data.look : b.opts.look ?? (w.state.spec.quest?.kind === 'free' ? 'i_keys' : 'sacks');
    if (!portable(w)) b.mem.loot = w.addInteractable({ kind: 'beat', x: a.x, z: a.z, rot: 0, radius: 0.4, state: 0, prompt: '', hold: 0, roomId: b.room.id, data: { beat: b.n, role: 'loot', k: 0, look: swag, ...(own && goal.data.form !== undefined ? { form: goal.data.form } : null), scale: slung(swag), back: a.id } }).id; // das Diebesgut auf dem Rücken: So findet man ihn im Getümmel
    battle(w, b, troops(w, b, 0.6)); if (!b.opts.call || b.quarry) say(w, b.opts.call ?? `${a.name} rennt mit der Beute davon! Holt ihn ein.`, 'bad'); /* sonst sagt es schon `startBeat` */ fx(w, t, 'captain_flee', 'physical', 2);
  },
  update(w, b) {
    if (b.quarry) return; const a = thief(w, b), t = targetOf(w, b);
    if (!a) { if (b.mem.id && !b.mem.back) { b.mem.back = true; dropLoot(w, b); const body = w.actor(b.mem.id), at = body ?? b.mem.at ?? b.room; if (t && b.mem.own) giveBack(w, b, t, at); if (t && portable(w)) { const p = w.freeSpot(at.x, at.z, 0.6); t.x = p.x; t.z = p.z; t.roomId = -1; t.radius = 1.5; delete t.data.back; } healOrb(w, at.x, at.z, 0.2); say(w, b.mem.called ? 'Ihr habt es zurück!' : 'Erwischt! Er kam nicht weit.', 'good'); fx(w, at, 'soul_release', 'spirit', 2); } /* Fiel er weit weg, hält sein zurückgebliebenes Gefolge die Last nicht länger fest */ if (!running(w, b) || (t && portable(w) && !inRoom(b.room, t, 2))) endBeat(w, b); return; }
    const loot = lootOf(w, b); if (loot) { loot.x = a.x - exact.sin(a.facing) * 0.3; loot.z = a.z - exact.cos(a.facing) * 0.3; } b.mem.at = { x: a.x, z: a.z }; if (t && portable(w)) { t.data.back = a.id; t.x = a.x - exact.sin(a.facing) * 0.6; t.z = a.z - exact.cos(a.facing) * 0.6; }
    if (a.hp < b.mem.hp - 1) { b.mem.hp = a.hp; w.status(a, 'slow', 0.9); }
    if (!b.mem.called && b.t > LIMIT) { b.mem.called = true; a.mem.brain = undefined; fx(w, a, 'howl', 'physical', 4); say(w, `${a.name} ruft Verstärkung!`, 'bad'); battle(w, b, troops(w, b, 0.8, 0.6))?.ids.push(a.id); }
  },
  aim(w, b) { const a = thief(w, b), left = a || b.quarry ? undefined : crewOf(w, b); return left ? { text: 'Besiegt sein Gefolge', at: left } : !a ? null : b.mem.called ? { text: 'Besiegt den Dieb und seine Verstärkung', at: a } : { text: `${b.opts.line ?? 'Holt den Dieb ein'} · ${Math.max(0, Math.ceil(LIMIT - b.t))} s`, at: a }; },
  end(w, b) { dropLoot(w, b); const own = targetOf(w, b); if (own) delete own.data.stolen; const a = thief(w, b), t = targetOf(w, b); if (t) delete t.data.back; if (a && !b.quarry) { a.mem.brain = undefined; if (!running(w, b)) rouse(w, b, [a.id]); } const q = w.actor(b.quarry); if (q) q.mem.flees = undefined; },
});
