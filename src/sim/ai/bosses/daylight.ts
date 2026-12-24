/** Was die beiden Bosse im Land im Morgen gemeinsam haben: ihre Tücher und Läden, Ansagen beim Zuhängen, und Begleiter, die beim Öffnen helfen. */
import type { Actor, Interactable } from '../../../contracts/sim';
import type { World } from '../../World';
import { dist } from '../../../core/math';
import { InteractableHandlers } from '../../registry';
import { setCover } from '../../world/light';
import { arenaCovers, foretell, shroud } from '../morningKit';
import { giveOrder } from '../orders';
import { activeHeroes } from '../util';
import { arenaOf, every, type Boss } from './core';

export const placesOf = (w: World, a: Actor): Interactable[] => arenaCovers(w, arenaOf(w, a));
export const brightOf = (w: World, a: Actor) => placesOf(w, a).filter((i) => i.state === 1);
/** Merkt sich, welche Plätze er gleich verdunkelt, und zeigt dort den Schatten. */
export function aimToClose(w: World, a: Actor, list: Interactable[], dur: number) { a.mem.closing = list.map((i) => i.id); for (const i of list) foretell(w, a, i, dur + 0.05); }
/** Verdunkelt die angesagten Plätze, soweit sie noch hell sind. */
export function closeAimed(w: World, a: Actor): number { let n = 0; for (const i of placesOf(w, a)) if (a.mem.closing?.includes(i.id) && shroud(w, a, i)) n++; a.mem.closing = []; return n; }
export function openAll(w: World, a: Actor) { for (const i of placesOf(w, a)) setCover(w, i, true); }

/** So lange braucht ein Begleiter, um einen Platz zu öffnen (s) */ const HELP = 1.4;
/**
 * Begleiter (und Testspieler) spielen die Regel mit: Nach einer Kampfpause von `gap` Sekunden bekommen sie die nächsten dunklen Plätze genannt.
 * Steht ein Begleiter dort, öffnet er den Platz.
 */
export function helpOpen(b: Boss, gap: number) {
  const { w, a, m } = b, all = placesOf(w, a), dark = all.filter((i) => i.state !== 1), lit = all.length - dark.length, team = activeHeroes(w);
  if (lit > (m.litWas ?? 0)) m.guideAt = b.now + gap; m.litWas = lit; if (!dark.length) return;
  if (b.now >= (m.guideAt ??= b.now + 4) && !(m.exposed > b.now) && every(b, 'guide', 0.5, 0)) {
    const near = (i: Interactable) => Math.min(...team.map((h) => dist(h.x, h.z, i.x, i.z))), n = Math.min(2, Math.max(1, team.length));
    giveOrder(w, { kind: 'hold', points: [...dark].sort((p, q) => near(p) - near(q) || p.id - q.id).slice(0, n).map((i) => ({ x: i.x, z: i.z, r: 1.7 })), r: 1.7, dur: 0.8, by: a.id });
  }
  for (const h of team) {
    if (h.kind !== 'companion') continue; const i = dark.find((q) => dist(q.x, q.z, h.x, h.z) < 1.9); if (!i || h.action?.id === 'stagger') { m.helpT = 0; continue; }
    m.helpT = (m.helpT ?? 0) + b.dt; if (m.helpT > HELP) { m.helpT = 0; InteractableHandlers.get(i.kind).use(w, i, h); }
  }
}
