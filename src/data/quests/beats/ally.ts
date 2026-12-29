/**
 * Verbündeter: Jemand kämpft dort schon gegen eine Übermacht. Kommt ihr rechtzeitig, kämpft er bis zum Ende des Auftrags mit. Fällt er, helft ihr ihm nach dem Kampf auf;
 * scheitern kann daran nichts.
 */
import { isStill } from '../../../sim/world/noise';
import { exact } from '../../../core/exact';
import type { World } from '../../../sim/World';
import { Summons, reg } from '../../../sim/registry';
import { addBeat, endBeat, targetOf, type Beat } from '../../../sim/world/quests/beats';
import { everyone, fx } from '../../events/kit';
import { battle, foes, running, say, thingNear, troops } from './kit';

reg(Summons, { id: 'beat_friend', name: 'Verbündeter', brain: 'summon_melee', hp: 260, power: 0.62, speed: 5.6, radius: 0.45, scale: 1, life: 1e9, abilities: ['sg_guard', 'sg_strike'] });
const nameOf = (b: Beat) => b.opts.name ?? b.looks.friend;
/** Stellt ihn auf; geht sein Anführer, folgt er dem nächsten Helden. */
function call(w: World, b: Beat, x: number, z: number, share = 1) { const lead = w.players.find((p) => w.isAlive(p)) ?? w.players[0]; if (!lead) return; const a = w.spawnSummon('beat_friend', lead, x, z); a.name = nameOf(b); a.npc = b.opts.npc ?? b.looks.npc; a.stats.maxHp = Math.round(lead.stats.maxHp * 2.4); a.hp = a.stats.maxHp * share; b.mem.id = a.id; b.mem.down = undefined; }
function tend(w: World, b: Beat, dt: number) {
  const a = w.actor(b.mem.id); if (a && !a.dead) { b.mem.at = { x: a.x, z: a.z }; if (!w.players.some((p) => p.id === a.ownerId)) a.ownerId = w.players.find((p) => w.isAlive(p))?.id ?? a.ownerId; if (!w.nearest(a.x, a.z, 14, (o) => o.team === 'foes' && !!o.mem.alert)) a.hp = Math.min(a.stats.maxHp, a.hp + a.stats.maxHp * 0.05 * dt); return true; }
  return false;
}
addBeat('ally', {
  near: 6,
  start(w, b) {
    const t = targetOf(w, b) ?? b.room, p = w.freeSpot((t.x + b.room.x) / 2, (t.z + b.room.z) / 2, 0.5); call(w, b, p.x, p.z); if (!b.opts.call || b.quarry) say(w, b.opts.call ?? `${nameOf(b)} kämpft dort allein. Helft!`, 'info'); /* sonst sagt es schon `startBeat` */
    battle(w, b, troops(w, b, 0.9, 0.75), { onSpawn: (_w, a, k) => { a.mem.alert = true; if (k % 3 === 0) a.mem.threat = { [b.mem.id]: 30 }; } });
  },
  update(w, b, dt) {
    const up = tend(w, b, dt); if (!up && !b.mem.down) { b.mem.down = true; say(w, `${nameOf(b)} ist gestürzt. Besiegt zuerst die Gegner!`, 'bad'); } if (b.quarry || running(w, b)) return;
    if (!up) { const at = b.mem.at ?? b.room; call(w, b, at.x, at.z, 0.6); fx(w, at, 'raise_up', 'spirit', 2); } else if (!b.mem.fell) everyone(w, (p) => { p.potions++; });
    /* Den eigenen Satz sagt endBeat noch einmal. In den freigegebenen Kapiteln steht er darum doppelt da; hier nicht */ if (!b.opts.done || !(isStill(w) || w.state.spec.regionId === 'morningland')) say(w, b.opts.done ?? `${nameOf(b)}: „Danke! Ich komme mit euch.“`, 'good'); b.step = 1; endBeat(w, b);
  },
  /** Er bleibt bis zum Ende dabei. Stürzt er später, ist er nach dem Kampf wieder da. */
  after(w, b, dt) {
    if (!b.mem.id || w.state.run.quest?.complete || tend(w, b, dt)) return; b.mem.wait = (b.mem.wait ?? 12) - dt; if (b.mem.wait > 0) return; const p = w.players.find((o) => w.isAlive(o)); if (!p || w.nearest(p.x, p.z, 14, (o) => o.team === 'foes' && !!o.mem.alert)) return; b.mem.wait = undefined; const at = w.freeSpot(p.x - exact.sin(p.facing) * 2, p.z - exact.cos(p.facing) * 2, 0.5, p); call(w, b, at.x, at.z, 0.6);
  },
  resume(w, b) { if (b.phase === 'done') { const p = w.players[0]; if (p) { const at = w.freeSpot(p.x + 1.5, p.z, 0.5, p); call(w, b, at.x, at.z); } } },
  /** Haben die letzten Gegner alle aus den Augen verloren, zeigt der Pfeil auf sie statt auf den Wartenden */
  aim: (w, b) => { if (b.quarry) return null; const left = foes(w, b), at = b.mem.at ?? b.room; return { text: b.opts.line ?? `Helft: ${nameOf(b)}`, at: left.length && !left.some((a) => a.mem.alert) ? thingNear(left, at) ?? at : at }; },
});
