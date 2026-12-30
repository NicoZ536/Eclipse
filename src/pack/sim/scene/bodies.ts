import type { PropKind } from '../../../contracts/ids';
import type { PropPlacement } from '../../../contracts/sim';
import { COLLIDERS } from '../../../data/colliders';
import type { Vec } from '../../shape/scene';

/** Kollisionskörper eigener Objekte. Das Spiel kennt Kreise und Kapseln je Requisitenart; eigene Formen stehen dort unter einer eigenen Art, die nie gezeichnet wird. */
const KIND = 'pack_body' as PropKind, EDGE = 0.15;
type Form = number[];
/** Rechteck aus Kapseln: vier Kanten und eine Füllung, die Ecken sind um 6 cm gerundet */
export function boxForm(w: number, d: number): Form[] {
  const x = w / 2, z = d / 2, r = Math.min(EDGE, x, z), a = x - r, b = z - r, long = Math.abs(x - z), core = Math.min(x, z);
  const fill: Form = x >= z ? [-long, 0, core, long, 0] : [0, -long, core, 0, long]; if (core <= EDGE * 1.5) return [fill];
  return [fill, [-a, -b, r, a, -b], [-a, b, r, a, b], [-a, -b, r, -a, b], [a, -b, r, a, b]];
}
/** Sammelt die Formen einer Karte; die Nummer der Spielart zählt über alle Karten weiter, damit zwei Karten sich nicht stören. */
const known = new Map<string, number>();
export function bodyProp(at: Vec, yaw: number, form: 'circle' | 'box', w: number, d: number, cover: boolean): PropPlacement {
  const table = (COLLIDERS as Record<string, Form[][]>)[KIND] ?? ((COLLIDERS as Record<string, Form[][]>)[KIND] = []), key = `${form}/${w.toFixed(3)}/${d.toFixed(3)}`; let n = known.get(key);
  if (n === undefined) { n = table.length; table.push(form === 'circle' ? [[0, 0, w / 2]] : boxForm(w, d)); known.set(key, n); }
  return { kind: KIND, x: at[0], z: at[2], rot: yaw, scale: 1, variant: n, collide: cover ? 1 : 0.3, hidden: true };
}
/** Körper eines Gegenstands aus der Werkstatt an der Stelle seiner Requisite */
export function formBody(at: PropPlacement, forms: readonly number[][], cover: boolean): PropPlacement {
  const all = COLLIDERS as Record<string, Form[][]>, table = (all[KIND] ??= []), key = `forms/${JSON.stringify(forms)}`; let n = known.get(key); if (n === undefined) { n = table.length; table.push(forms.map((f) => [...f])); known.set(key, n); }
  return { kind: KIND, x: at.x, z: at.z, rot: at.rot, scale: at.scale, variant: n, collide: cover ? 1 : 0.3, hidden: true };
}
