/** Körperteile nachformen: Die Kamera steht steil über den Figuren, darum müssen Kopf und Gesicht größer sein und höher blicken, als es ein Generator von vorn gesehen baut. */
import { Quaternion, Vector3 } from 'three';
import type { Fit } from '../../src/render/imported/fit';
import type { Rig, V3 } from '../../src/render/figures/core/rig';
import { SHAPES, type Settings, type Shape, type ShapePart, type Vec3 } from './angaben';
import type { Weights } from './gewichte';

/** Gelenk, um das geformt wird, und Knochen, deren Punkte mitgehen (dazu alles, was an ihnen hängt); `whole` = auch unterhalb des Gelenks */
const GROUPS: Record<ShapePart, { pivot: string; bones: string[]; sides: string[]; whole: boolean }> = {
  head: { pivot: 'head', bones: ['head'], sides: [''], whole: true },
  shoulders: { pivot: 'arm', bones: ['sh', 'arm'], sides: ['L', 'R'], whole: false },
  hands: { pivot: 'hand', bones: ['hand'], sides: ['L', 'R'], whole: true },
};

/** Verändert Punkte und Skelett in der Grundhaltung; `fit` nennt danach auch die Gelenke, die mit dem Kopf wandern. */
export function reshape(P: Float64Array, w: Weights, rig: Rig, fit: Fit | null, shape: NonNullable<Settings['shape']>): void {
  if (rig.kind !== 'biped' || !fit) throw new Error('`shape` braucht einen Zweibeiner mit dem Skelett der GLB');
  for (const part of SHAPES) {
    const wish = shape[part]; if (!wish) continue; const { pivot, bones, sides, whole } = GROUPS[part];
    for (const side of sides) {
      const ids = new Set(bones.map((b) => rig.id(b + side))), move = mover(new Vector3(...rig.at(pivot + side)), wish, whole);
      // Kopf und Hände nehmen mit, was an ihnen hängt (Gesicht, Zopf); an der Schulter hängt der Arm, der bleibt, wie er ist
      if (whole) { rig.parent.forEach((p, i) => { if (ids.has(p) && !rig.names[i]!.startsWith('wpn')) ids.add(i); }); carry(rig, fit, new Set([...ids].filter((i) => !bones.includes(rig.names[i]!.slice(0, rig.names[i]!.length - side.length)))), move); }
      const at = new Vector3(), to = new Vector3();
      for (let v = 0; v < P.length / 3; v++) {
        let share = 0; for (let k = 0; k < 4; k++) if (ids.has(w.index[v * 4 + k]!)) share += w.weight[v * 4 + k]!; if (!share) continue;
        at.fromArray(P, v * 3); at.lerp(move(to.copy(at)), Math.min(1, share)).toArray(P, v * 3);
      }
    }
  }
}
type Move = (p: Vector3) => Vector3;
function mover(pivot: Vector3, { scale = 1, tilt = 0 }: Shape, whole: boolean): Move {
  const size = typeof scale === 'number' ? new Vector3(scale, scale, scale) : new Vector3(...scale), turn = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), (-tilt * Math.PI) / 180);
  return (p) => { p.sub(pivot); const y = p.y; p.multiply(size); if (!whole && y < 0) p.y = y; return p.applyQuaternion(turn).add(pivot); };
}
/** Gelenke und Kettenspitzen gehen denselben Weg wie das Netz. */
function carry(rig: Rig, fit: Fit, ids: ReadonlySet<number>, move: Move): void {
  const round = (p: Vector3) => p.toArray().map((x) => Math.round(x * 1e5) / 1e5) as Vec3;
  for (const i of ids) {
    const p = round(move(new Vector3(...rig.at(rig.names[i]!)))), known = fit.bones.indexOf(rig.names[i]!), slot = known < 0 ? fit.bones.push(rig.names[i]!) - 1 : known;
    p.forEach((x, k) => { rig.pos[i * 3 + k] = x; fit.pos[slot * 3 + k] = x; });
  }
  rig.chains = rig.chains.map((c) => { if (!ids.has(c.first + c.count - 1)) return c; const tip = round(move(new Vector3(...c.tip))) as V3; (fit.tips ??= {})[c.name] = tip; return { ...c, tip }; });
}
