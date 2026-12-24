/** Was erst im Lauf dazukommt (Lohntruhe, Portal, Gang, Jagdbrett …), steht wie auf der fertigen Karte frei: in keinem Baum, keiner Mauer, keinem anderen Ding. */
import type { Interactable, InteractableKind, LevelMap } from '../../contracts/sim';
import { isFree } from '../movement';
import type { World } from '../World';
import { jammed, thingSpot, type Spot } from './gen/outline';
import { takenOf, type Taken } from './gen/room';

/** Dinge, an deren genauem Platz keine Regel hängt. Funde der Jagd gehören nicht dazu: Sie müssen nach einem Umzug auf den Server an derselben Stelle liegen, gleich was sonst schon benutzt ist */
const ROOMY: ReadonlySet<InteractableKind> = new Set<InteractableKind>(['chest', 'exit_portal', 'tunnel', 'hunt_board', 'harbor']);
/** Umrisse der Requisiten, einmal je Karte; die Objekte wechseln im Lauf und kommen aus dem Zustand */
const props = new WeakMap<LevelMap, Taken>();
const propsOf = (m: LevelMap): Taken => { let t = props.get(m); if (!t) props.set(m, (t = takenOf({ props: m.props, interactables: [], gates: [], lights: [] }))); return t; };

/** Nächste Stelle, an der das Ding in nichts steckt, höchstens sechs Meter weiter; sonst der gewünschte Platz. */
export function roomFor<T extends Pick<Interactable, 'kind' | 'x' | 'z' | 'rot' | 'data' | 'radius'>>(w: World, i: T): T {
  if (!ROOMY.has(i.kind)) return i; const s = thingSpot(i); if (!s) return i;
  const taken = propsOf(w.map), reach = s.shape.reach * s.scale, near = w.state.interactables.filter((o) => Math.abs(o.x - i.x) < reach + 7 && Math.abs(o.z - i.z) < reach + 7 && !(o.kind === 'breakable' && o.state)).map(thingSpot).filter((o): o is Spot => !!o), foot = Math.min(0.9, i.radius);
  const free = () => !taken.hit(s) && !near.some((o) => jammed(s, o)); if (free()) return i;
  for (let d = 0.4; d <= 6; d += 0.4) for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2 + d; s.x = i.x + Math.sin(a) * d; s.z = i.z + Math.cos(a) * d; if (isFree(w, s.x, s.z, foot) && w.map.solid[Math.floor(s.z) * w.map.w + Math.floor(s.x)] === 0 && free()) return { ...i, x: s.x, z: s.z }; }
  return i;
}
