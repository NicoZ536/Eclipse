/** Handwerkszeug der Abläufe: Wellen, Meldungen, Fallen und die beiden kleinen Gehirne für Schlafende und Dinge. */
import { rolls } from '../../../sim/combat/guard';
import { exact } from '../../../core/exact';
import type { Element } from '../../../contracts/ids';
import type { Actor, Interactable } from '../../../contracts/sim';
import { dist } from '../../../core/math';
import { Rng, hash2 } from '../../../core/rng';
import { Brains } from '../../../sim/registry';
import type { World } from '../../../sim/World';
import { fightIn, fightsOf, inRoom, startFight, type FightOpts, type Spawn } from '../../../sim/world/encounters';
import { beatThing, spots } from '../../../sim/world/quests/beatmap';
import { thingsOf, type Beat, type BeatPlan } from '../../../sim/world/quests/beats';
import { breather, crew } from '../crew';

export const say = (w: World, text: string, tone: 'info' | 'good' | 'bad' = 'info') => { for (const p of w.players) w.toast(p.id, text, tone); };
export const here = (w: World, b: Beat, pad = 0) => w.players.filter((p) => w.isAlive(p) && !p.mem.absent && inRoom(b.room, p, pad));
export const fighting = (w: World, b: Beat) => !!fightIn(w, b.room.id);
/** Gegner im Raum, die schon kämpfen */
export const foesHere = (w: World, b: Beat) => w.state.actors.filter((a) => a.team === 'foes' && !a.dead && !!a.mem.alert && inRoom(b.room, a, 4));
/** Wellen im Raum des Ablaufs. Bei der Jagd stellt die Beute den Kampf, dann geschieht nichts. */
export function battle(w: World, b: Beat, waves: Spawn[][], o: Partial<FightOpts> = {}) {
  if (b.quarry) return null; return startFight(w, b.room.id, { kind: 'ambush', waves, onWave: () => breather(w, b.room), ...o });
}
/** Trupps mit diesen Stärken; der letzte führt ab der zweiten Hälfte des Wegs eine Elite an */
export function troops(w: World, b: Beat, ...k: number[]): Spawn[][] {
  const deal = b.deal, roll = () => k.map((v, i) => crew(w, b.room.depth, v * (deal?.crowd ?? 1), (i === k.length - 1 && k.length > 1 && b.room.depth > 0.5 ? 1 : 0) + (i ? 0 : deal?.chiefs ?? 0)));
  if (!deal) return roll(); const own = w.rng; w.rng = new Rng(hash2(w.state.spec.seed, deal.n + k.length)); try { return roll(); } finally { w.rng = own; }
}
/** Macht aus schon stehenden Gegnern einen gewöhnlichen Kampf dieses Raums */
export function rouse(w: World, b: Beat, ids: number[]) { const f = startFight(w, b.room.id, { kind: 'ambush', waves: [[]] }); f.ids.push(...ids); return f; }
export const running = (w: World, b: Beat) => fightsOf(w).some((f) => f.roomId === b.room.id && !f.done);
/** Lebende Gegner des Kampfs in diesem Raum */
export const foes = (w: World, b: Beat): Actor[] => fightsOf(w).flatMap((f) => (f.roomId === b.room.id && !f.done ? f.ids : [])).flatMap((id) => { const a = w.actor(id); return a && !a.dead ? [a] : []; });
export const thingNear = <T extends { x: number; z: number }>(l: T[], a: { x: number; z: number }) => l.reduce<T | null>((m, i) => (!m || dist(i.x, i.z, a.x, a.z) < dist(m.x, m.z, a.x, a.z) ? i : m), null);
export const removeZone = (w: World, id: number | undefined) => { if (id) w.state.zones = w.state.zones.filter((z) => z.id !== id); };

/** Schaden als Anteil am Leben. Starke Gegner verlieren höchstens `cap`, sonst wäre jede Falle der ganze Kampf. */
export function crush(w: World, a: Actor, share: number, element: Element, cap = 0.08) {
  const tough = !!a.boss || !!a.midboss || !!a.mem.named; w.damage(null, a, { amount: a.stats.maxHp * (tough ? Math.min(cap, share) : a.elite.length ? share * 0.5 : share), flat: true, element, heavy: true, secondary: true });
  if (!a.dead && tough) w.status(a, 'vulnerable', 3);
}
/** Einschlag mit Vorwarnung, der alle trifft: Helden wenig und mit Zeit zum Ausweichen, Gegner schwer. `hurt` = Anteil am Leben der Helden. */
export function strike(w: World, at: { x: number; z: number }, o: { look: string; element: Element; r: number; arm: number; hurt: number; foes: number }) {
  return w.spawnZone({ look: o.look, element: o.element, team: 'foes', ownerId: 0, x: at.x, z: at.z, shape: { k: 'circle', r: o.r }, arm: o.arm, life: 0.25, tags: ['beat'], mem: { onArm: (_w: World, z: { x: number; z: number }) => {
    for (const a of w.query(z.x, z.z, o.r, (v) => w.isAlive(v))) if (a.team === 'foes') { if (o.foes) crush(w, a, o.foes, o.element); } else if (o.hurt && a.kind !== 'summon' && !rolls(w, a)) w.damage(null, a, { amount: a.stats.maxHp * o.hurt, flat: true, element: o.element, heavy: true, x: z.x, z: z.z, knockback: 0.6 });
  } } });
}

// ------------------------------------------------------------ Jagd: Fallen, die man selbst auslöst
/** Hebel und Kurbeln werden bei der Jagd zu Fallen: Wer eine auslöst, während die Beute danebensteht, trifft sie hart. */
const SNARE = 3.4, AGAIN = 12;
export function placeSnares(p: BeatPlan, look: Parameters<typeof beatThing>[3]['look'], n = 3) { spots(p, n, { from: 0.35, to: 0.62, gap: 5.5 }).forEach((at, k) => beatThing(p, 'snare', at, { look, k, prompt: p.opts.prompt ?? 'Falle auslösen', hold: 0.5, body: true, radius: 1.3 })); }
/** Was losbricht, richtet sich nach dem Ding, nicht nach dem Gebiet: Aus dem Ofen schießt Glut, Bretter splittern, die Falle schnappt zu */ export const SPRUNG: Partial<Record<string, string>> = { hearth: 'coal_spill', mooring: 'plank_burst', woodpile: 'plank_burst', haystack: 'plank_burst', crate: 'plank_burst', cage: 'lock_snap', gearwork: 'rockfall', pillar: 'rockfall', chain_link: 'chain_link' };
export function useSnare(w: World, b: Beat, i: Interactable) {
  i.data.wait = true; b.mem[`s${i.data.k}`] = b.t + AGAIN; const kind = SPRUNG[i.data.look as string] ?? b.looks.fall.look; strike(w, i, { look: kind, element: b.looks.bang, r: SNARE, arm: 0.9, hurt: 0.1, foes: 0.4 }); w.emit({ type: 'fx', fx: 'crank_turn', x: i.x, z: i.z, r: 1.5, element: 'physical' });
}
export function tendSnares(w: World, b: Beat) { for (const i of thingsOf(w, b, 'snare')) if (i.data.wait && b.t > (b.mem[`s${i.data.k}`] ?? 0)) delete i.data.wait; }

// ------------------------------------------------------------ Gehirne
/** Liegt da und schläft. Wach wird nur, wen der Ablauf weckt (`mem.brain` fällt dann weg). */
Brains.add('beat_sleep', (_w, a) => { a.mem.alert = false; a.mem.alarmAt = 0; a.intent.mx = a.intent.mz = 0; });
/** Steht fest: Brutkern */
Brains.add('beat_core', (_w, a) => { a.mem.alert = true; a.intent.mx = a.intent.mz = 0; });
/** Steht wartend da und behält den Nächsten im Blick */
Brains.add('beat_wait', (w, a) => { a.intent.mx = a.intent.mz = 0; const h = w.nearest(a.x, a.z, 16, (o) => o.kind === 'player'); a.intent.face = h ? exact.atan2(h.x - a.x, h.z - a.z) : null; });
