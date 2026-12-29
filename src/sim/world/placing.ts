/** Was erst im Lauf dazukommt (Lohntruhe, Portal, Gang, Jagdbrett …), steht wie auf der fertigen Karte frei: in keinem Baum, keiner Mauer, keinem anderen Ding. */
import { exact } from '../../core/exact';
import { dist } from '../../core/math';
import type { Interactable, InteractableKind, LevelMap } from '../../contracts/sim';
import { isFree } from '../movement';
import type { World } from '../World';
import { jammed, thingSpot, type Spot } from './gen/outline';
import { hasOutlines } from './gen/outlineTable';
import { takenOf, type Taken } from './gen/room';

/** Dinge, an deren genauem Platz keine Regel hängt. Funde der Jagd gehören nicht dazu: Sie müssen nach einem Umzug auf den Server an derselben Stelle liegen, gleich was sonst schon benutzt ist */
const ROOMY: ReadonlySet<InteractableKind> = new Set<InteractableKind>(['chest', 'exit_portal', 'tunnel', 'hunt_board', 'harbor']);
/** Umrisse der Requisiten, einmal je Karte; die Objekte wechseln im Lauf und kommen aus dem Zustand. `firm`: nur Festes, ohne Büsche, Farn und Knochen */
const props = new WeakMap<LevelMap, { all: Taken; firm: Taken }>();
const propsOf = (m: LevelMap) => { let t = props.get(m); if (!t) { const of = (list: LevelMap['props']) => takenOf({ props: list, interactables: [], gates: [], lights: [] }); props.set(m, (t = { all: of(m.props), firm: of(m.props.filter((p) => p.collide > 0)) })); } return t; };

/** So weit stehen Truhe und Heimkehr-Portal auseinander: Näher griffe die Taste an der Truhe nach dem Portal, und der Lauf wäre vorbei */
export const APART = 4.2;
/** Wer hiernach greift und dem Portal zu nah ist, ginge stattdessen nach Hause */
export const GRABBED: ReadonlySet<InteractableKind> = new Set<InteractableKind>(['chest', 'sun_cloth', 'resource']);
/** Nächste Stelle, an der das Ding in nichts steckt, höchstens sechs Meter weiter, im selben Raum auch zwölf. Im dichten Bewuchs genügt es, dass nichts Festes im Weg steht; sonst der gewünschte Platz. */
export function roomFor<T extends Pick<Interactable, 'kind' | 'x' | 'z' | 'rot' | 'data' | 'radius'>>(w: World, i: T): T {
  if (!ROOMY.has(i.kind) || !hasOutlines() /* blieb nur aus, wenn das Netz beim Betreten lange weg war */) return i; const s = thingSpot(i); if (!s) return i;
  const { all, firm } = propsOf(w.map), reach = s.shape.reach * s.scale, near = w.state.interactables.filter((o) => Math.abs(o.x - i.x) < reach + 13 && Math.abs(o.z - i.z) < reach + 13 && !(o.kind === 'breakable' && o.state)).map(thingSpot).filter((o): o is Spot => !!o), foot = Math.min(0.9, i.radius), home = w.room(i.x, i.z);
  const rivals = i.kind === 'chest' || i.kind === 'exit_portal' ? w.state.interactables.filter((o) => o.state === 0 && (i.kind === 'chest' ? o.kind === 'exit_portal' : GRABBED.has(o.kind))) : [];
  const free = (taken: Taken, apart: number) => !taken.hit(s) && !near.some((o) => jammed(s, o)) && rivals.every((o) => dist(o.x, o.z, s.x, s.z) > apart); if (free(all, APART)) return i;
  for (const [taken, apart] of [[all, APART], [firm, APART], [all, 0], [firm, 0]] as const) for (let d = 0.4; d <= 12; d += 0.4) for (let k = 0; k < 16; k++) {
    const a = (k / 16) * Math.PI * 2 + d; s.x = i.x + exact.sin(a) * d; s.z = i.z + exact.cos(a) * d;
    if ((d <= 6 || (home >= 0 && w.room(s.x, s.z) === home)) && isFree(w, s.x, s.z, foot) && w.map.solid[Math.floor(s.z) * w.map.w + Math.floor(s.x)] === 0 && free(taken, apart)) return { ...i, x: s.x, z: s.z };
  }
  return i;
}
