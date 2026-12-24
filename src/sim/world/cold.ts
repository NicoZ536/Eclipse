/**
 * Regel der Frostkrone: Fern von Feuern steigt die Kälte in fünf Stufen, am Feuer taut man auf und kämpft danach eine Weile stärker.
 * Der genaue Wert liegt in `mem.cold` (0..100), sichtbar und übers Netz nur die Stufe als Zustand `cold`.
 */
import type { Actor, Interactable } from '../../contracts/sim';
import type { World } from '../World';
import { dist2 } from '../../core/math';
import { InteractableHandlers } from '../registry';
import { doneFlag } from '../../data/chapters/flags';
import type { Carry } from './carry';
import { upTo, whole } from './events/keep';

/** So viel schneller friert, wer seinen Mantel verschenkt hat */ export const FAST = 1.5;
/** Radius der Wärme um jedes Feuer; die Darstellung zeichnet denselben Kreis */ export const WARMTH = 5;
/** Punkte je Sekunde: eine Stufe sind 20 */ const FREEZE = 1.8, THAW = 34;
/** So lange hält die Wärme nach dem Feuer vor */ export const WARM = 22;
/** Stufe, ab der die Ausdauer langsamer kommt, ab der man langsamer geht, ab der man erfriert */ export const STAGE = { tired: 3, stiff: 4, frozen: 5 } as const;
/** Verlust je Sekunde in der letzten Stufe; unter diesem Anteil hört er auf, denn Kälte allein tötet nicht */ const LOSS = 0.012, FLOOR = 0.35;

/** Kleine Belohnungen der Abschnitte dieses Kapitels (data/chapters/frostcrown, `perk`): Stiefel, Handschuhe, Zunder, Schal, Suppe. Wirken nur hier und nur bei dem, der sie hat. */
const PERK = { boots: 'frost_flags', gloves: 'frost_pass', tinder: 'frost_gate', scarf: 'frost_things', soup: 'frost_sled' } as const;
const has = (a: Actor, k: keyof typeof PERK) => !!a.setup?.story?.includes(doneFlag(PERK[k]));
/** Beim ersten Takt in der Kälte: Was der Held für unterwegs dabeihat. Nach einem Umzug hat er es schon bekommen (`coldKit`). */
function pack(w: World, a: Actor) {
  const first = !a.mem.coldKit; a.mem.coldKit = true; a.mem.coldPerk = { slow: has(a, 'boots') ? 0.8 : 1, long: WARM + (has(a, 'scarf') ? 10 : 0) }; if (has(a, 'gloves')) a.mem.quick = 2;
  if (!first) return; if (has(a, 'soup')) a.potions++; if (has(a, 'tinder')) w.status(a, 'warm', a.mem.coldPerk.long);
}
const warmFor = (a: Actor): number => a.mem.coldPerk?.long ?? WARM;
export const isCold = (w: World) => w.state.spec.regionId === 'frostcrown';
export const bowls = (w: World): Interactable[] => w.state.interactables.filter((i) => i.kind === 'firebowl');
/** Zündet oder löscht eine Schale. */
export function setBowl(w: World, i: Interactable, lit: boolean) {
  if ((i.state === 1) === lit) return; i.state = lit ? 1 : 0; i.prompt = lit ? '' : 'Feuer entzünden'; i.progress = 0;
  w.emit({ type: 'fx', fx: lit ? 'bowl_lit' : 'bowl_out', x: i.x, z: i.z, r: lit ? WARMTH : 1.6, element: lit ? 'fire' : 'ice' });
}
/** Brennt in Reichweite ein Feuer? Zählt Schalen, das Lagerfeuer und alles, was `warmth` als Schlagwort trägt (Linns Laterne). */
export function isWarm(w: World, x: number, z: number): boolean {
  for (const i of w.state.interactables) if ((i.kind === 'firebowl' ? i.state === 1 : i.kind === 'campfire') && dist2(i.x, i.z, x, z) < WARMTH * WARMTH) return true;
  for (const q of w.state.zones) if (q.shape.k === 'circle' && q.tags.includes('warmth') && q.t >= q.arm && dist2(q.x, q.z, x, z) < q.shape.r * q.shape.r) return true;
  return false;
}
export const stageOf = (a: Actor): number => { for (const s of a.statuses) if (s.id === 'cold') return s.stacks; return 0; };
/** Verändert die Kälte eines Spielers um `by` Punkte (Gegner, Sturm). Wer aufgewärmt ist, verliert zuerst diese Wärme. */
export function addCold(w: World, a: Actor, by: number) {
  if (a.kind !== 'player' || !w.isAlive(a)) return; const warm = a.statuses.find((s) => s.id === 'warm');
  if (by > 0 && warm) { warm.t -= by * 0.3; return; }
  a.mem.cold = Math.max(0, Math.min(100, (a.mem.cold ?? 0) + by)); show(w, a);
}
/** Der Zustand trägt die Stufe. Seine Zeit steht still, damit er nicht in jedem Abbild neu übertragen wird. */
function show(w: World, a: Actor) {
  const n = Math.floor((a.mem.cold ?? 0) / 20 + 1e-6), cur = a.statuses.find((s) => s.id === 'cold'); if (!n) { if (cur) w.clearStatus(a, 'cold'); return; }
  if (!cur) { w.status(a, 'cold', 4, { stacks: n }); return; } cur.t = cur.dur = 4; if (cur.stacks === n) return;
  if (n > cur.stacks) { if (n === STAGE.tired && !a.mem.coldTold) { a.mem.coldTold = true; w.toast(a.id, 'Dir wird kalt. Wärm dich an einer Feuerschale auf.', 'info'); } if (n === STAGE.frozen) w.toast(a.id, 'Du erfrierst! Such ein Feuer.', 'bad'); }
  cur.stacks = n;
}
export function warmUp(w: World, a: Actor) { a.mem.cold = 0; show(w, a); w.status(a, 'warm', warmFor(a)); }

export function updateCold(w: World, dt: number) {
  for (const a of w.players) {
    if (!w.isAlive(a) || a.away) continue; if (!a.mem.coldPerk) pack(w, a);
    if (isWarm(w, a.x, a.z)) { addCold(w, a, -THAW * dt); if (!(a.mem.cold > 0)) w.status(a, 'warm', warmFor(a)); continue; }
    if (!w.has(a, 'warm')) addCold(w, a, FREEZE * (a.mem.coldRate ?? 1) * a.mem.coldPerk.slow * dt);
    if (stageOf(a) >= STAGE.frozen) w.state.run.frozen = true;
    if (stageOf(a) >= STAGE.frozen && a.hp > a.stats.maxHp * FLOOR) {
      a.hp = Math.max(a.stats.maxHp * FLOOR, a.hp - a.stats.maxHp * LOSS * dt); a.mem.frostT = (a.mem.frostT ?? 0) + dt;
      if (a.mem.frostT >= 1) { a.mem.frostT = 0; w.emit({ type: 'hit', srcId: 0, dstId: a.id, x: a.x, z: a.z, amount: Math.round(a.stats.maxHp * LOSS), crit: false, element: 'ice', heavy: false, blocked: false, shielded: false, dot: true, dir: 0 }); }
    }
  }
  // Am Feuer schmilzt jeder Eispanzer.
  if (w.state.tick % 6 === 0) for (const a of w.state.actors) if (a.team === 'foes' && a.mem.iced && a.shield > 0 && isWarm(w, a.x, a.z)) a.shield = Math.max(0, a.shield - a.stats.maxHp * 0.12 * dt * 6);
}

InteractableHandlers.add('firebowl', { canUse: (_w, i) => i.state === 0, use(w, i) { setBowl(w, i, true); w.state.run.fires = (w.state.run.fires ?? 0) + 1; } });
/** Umzug der Mission: Kälte, Feuerzähler und der Friede mit dem Rudel. Eine Schale anzuzünden dauert, und den Leithund gibt es nur, wo sein Ereignis vorbei ist. */
export const coldCarry: Carry = {
  id: 'cold', run: ['fires', 'frozen'], mem: ['houndFriend'], hero: ['cold', 'coldRate', 'coldTold', 'coldKit', 'coldPerk', 'quick'],
  things: { firebowl: (w, i, raw) => { if (raw.s === 1) { i.state = 1; i.prompt = ''; } } },
  give: (w, a) => (isCold(w) ? { cold: Math.round(a.mem.cold ?? 0), warm: Math.round((a.statuses.find((s) => s.id === 'warm')?.t ?? 0) * 10) / 10, fast: !!a.mem.coldRate, told: !!a.mem.coldTold, fires: w.state.run.fires ?? 0, frozen: !!w.state.run.frozen, hounds: !!w.mem.houndFriend } : null),
  take(w, a, raw, time) {
    if (!isCold(w)) return; a.mem.coldKit = true; if (raw.told === true) a.mem.coldTold = true; a.mem.cold = upTo(raw.cold, 100); show(w, a); const warm = upTo(raw.warm, WARM + 10); if (warm) w.status(a, 'warm', warm); if (raw.fast === true) a.mem.coldRate = FAST;
    const fires = whole(raw.fires, 5 + Math.floor(time / 4)); if (fires) w.state.run.fires = fires; if (raw.frozen === true) w.state.run.frozen = true; if (raw.hounds === true && w.state.interactables.some((i) => i.data.event === 'frost_hound' && i.state === 2)) w.mem.houndFriend = true;
  },
};
