/**
 * Käfer, Falter, Krabben, Vögel: Ihr Skelett aus dem Generator passt nicht zu dem des Spiels. Hier nennt jedes Teil (Flügel, Fühler, Panzer) seinen Kasten im Modell und die Knochen, an denen es hängt.
 * Das Teil löst sich vom Körper, rückt mit seinem Ansatz auf das Gelenk des Spiels und folgt danach nur noch diesen Knochen. Der Rest wird gebunden wie sonst.
 * Ein Teil ohne Knochen fällt weg, zum Beispiel Beine, die das Spiel selbst zeichnet.
 */
import { Euler, Quaternion, Vector3 } from 'three';
import type { Rig } from '../../src/render/figures/core/rig';
import type { Part } from './angaben';
import type { Painted } from './farben';
import type { Weights } from './gewichte';
import type { Mesh } from './netz';

/** Übergang an jedem Gelenk einer Reihe, als Anteil des Glieds davor */
const SOFT = 0.35;

/** Löst die Teile und setzt sie an ihre Gelenke; liefert je Punkt die Nummer seines Teils oder −1. */
export function separate(mesh: Mesh, parts: readonly Part[], rig: Rig, painted: Pick<Painted, 'looks' | 'label'>): Int32Array {
  const middle = (f: number, k: number) => (mesh.P[mesh.T[f * 3]! * 3 + k]! + mesh.P[mesh.T[f * 3 + 1]! * 3 + k]! + mesh.P[mesh.T[f * 3 + 2]! * 3 + k]!) / 3;
  const within = (f: number) => parts.findIndex((p) => (!p.areas || p.areas.includes(painted.looks[painted.label[f]!]!.area + 1)) && p.boxes.some(([low, high]) => [0, 1, 2].every((k) => middle(f, k) >= low[k]! && middle(f, k) <= high[k]!)));
  const place = new Map<string, number>(), P: number[] = [], T: number[] = [], label: number[] = [], of: number[] = [], hits = new Int32Array(parts.length);
  const move = parts.map((p) => {
    if (!p.bones.length) return null;
    const from = new Vector3(...p.at), to = new Vector3(...rig.at(p.bones[0]!)), size = typeof p.scale === 'object' ? new Vector3(...p.scale) : new Vector3().setScalar(p.scale ?? 1), turn = new Quaternion().setFromEuler(new Euler(...((p.turn ?? [0, 0, 0]).map((d) => (d * Math.PI) / 180) as [number, number, number])));
    return (q: Vector3) => q.sub(from).applyQuaternion(turn).multiply(size).add(to);
  });
  for (let f = 0; f < mesh.T.length / 3; f++) {
    const part = within(f); if (part >= 0) { hits[part]!++; if (!move[part]) continue; }
    label.push(painted.label[f]!);
    for (let c = 0; c < 3; c++) {
      const v = mesh.T[f * 3 + c]!, key = `${v},${part}`; let to = place.get(key);
      if (to === undefined) {
        const q = new Vector3().fromArray(mesh.P, v * 3); if (part >= 0) move[part]!(q);
        place.set(key, (to = of.length)); of.push(part); P.push(q.x, q.y, q.z);
      }
      T.push(to);
    }
  }
  parts.forEach((p, i) => { if (!hits[i]) throw new Error(`Teil ${i + 1} (${p.bones.join(', ')}) trifft keine Fläche`); });
  mesh.P = Float64Array.from(P); mesh.T = Uint32Array.from(T); painted.label = Uint16Array.from(label);
  return Int32Array.from(of);
}
/** Bindet die Teile an ihre Knochen. Bei mehreren Knochen (Flügel, Aalleib) wechselt das Gewicht an jedem Gelenk der Reihe weich zum nächsten. */
export function bindParts(mesh: Mesh, w: Weights, of: Int32Array, parts: readonly Part[], rig: Rig): void {
  const chains = parts.map((p) => p.bones.map((name) => ({ id: rig.id(name), at: new Vector3(...rig.at(name)) }))), p = new Vector3();
  for (let v = 0; v < of.length; v++) {
    const chain = chains[of[v]!]; if (!chain) continue;
    let at = 0, share = 0; p.fromArray(mesh.P, v * 3);
    for (let i = 1; i < chain.length; i++) {
      const along = chain[i]!.at.clone().sub(chain[i - 1]!.at), length = along.length(), t = p.clone().sub(chain[i]!.at).dot(along) / length ** 2 / SOFT + 0.5;
      if (t <= 0) break;
      if (t >= 1) { at = i; share = 0; } else { at = i - 1; share = t * t * (3 - 2 * t); break; }
    }
    for (let k = 0; k < 4; k++) { w.index[v * 4 + k] = 0; w.weight[v * 4 + k] = 0; }
    w.index[v * 4] = chain[at]!.id; w.weight[v * 4] = 1 - share;
    if (share) { w.index[v * 4 + 1] = chain[at + 1]!.id; w.weight[v * 4 + 1] = share; }
  }
}
