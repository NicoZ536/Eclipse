/**
 * Kapitänin Runa für den Film `n_close`: Ihr Dreispitz gehört im Spiel fest zum Kopf, hier hängt er an einem eigenen Knochen und lässt sich abnehmen; darunter trägt sie gescheiteltes, zurückgekämmtes Silberhaar.
 * Säbel, Schlüssel (den hat sie gerade den Helden gegeben) und die Nebelbänder ihrer Kampfphasen bleiben weg.
 */
import * as THREE from 'three';
import type { Steps } from '../../figures/core/tables';
import type { FigureModel } from '../../figures/model';
import { named } from '../sets/common';
import { wide } from '../../figures/core/slim';
import { reindex } from './trim';

/** Knochen, an dem im Film der Hut hängt; im Kampf leuchtet dort der Stern */ export const HAT_BONE = 'x_stern';
const GONE = /^(wpnR|x_licht|x_nebel|x_schwade|x_rohrhand|x_stern|x_strahl|x_blick)/;

export function* runa(): Steps<FigureModel> {
  const m = yield* named('fleet_captain', 1), rig = m.rig, H = rig.body.head, head = rig.at('head'), src = wide(m.geometry);
  const read = (n: string) => { const a = src.getAttribute(n), out = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k); return out; };
  const P = read('position'), C = read('color'), J = read('skinIndex'), W = read('skinWeight'), n = P.length / 3, hat = rig.id(HAT_BONE), headId = rig.id('head');
  const names = rig.names, main = (i: number) => { let b = 0; for (let k = 1; k < 4; k++) if (W[i * 4 + k]! > W[i * 4 + b]!) b = k; return J[i * 4 + b]!; };
  const teal = (i: number) => C[i * 3]! < 0.2 && C[i * 3 + 1]! > 0.13 && C[i * 3 + 2]! > 0.12, gold = (i: number) => C[i * 3]! > 0.65 && C[i * 3 + 1]! < 0.62 && C[i * 3 + 2]! < 0.18;
  const top = head[1] + 0.34 * H, onHat = (i: number) => main(i) === headId && P[i * 3 + 1]! > top && (teal(i) || (gold(i) && P[i * 3 + 1]! > top + 0.03));
  const key = (i: number) => gold(i) && Math.abs(P[i * 3]!) < 0.06 && P[i * 3 + 2]! > 0.09 && P[i * 3 + 1]! > head[1] - 0.6 && P[i * 3 + 1]! < head[1] - 0.12;
  // Zur Kontur gehören eigene, fast schwarze Punkte dicht über der Fläche: Sie folgen dem, was unter ihnen liegt
  const hatty = new Uint8Array(n), near: number[] = [], black = (i: number) => C[i * 3]! + C[i * 3 + 1]! + C[i * 3 + 2]! < 0.12; for (let i = 0; i < n; i++) if (onHat(i)) { hatty[i] = 1; near.push(i); } else if (main(i) === headId && !black(i) && P[i * 3 + 1]! > top - 0.12) near.push(i); yield;
  for (let i = 0; i < n; i++) { if (!black(i) || main(i) !== headId || P[i * 3 + 1]! < top - 0.02) continue; let best = Infinity, on = 0; for (const k of near) { const d = (P[k * 3]! - P[i * 3]!) ** 2 + (P[k * 3 + 1]! - P[i * 3 + 1]!) ** 2 + (P[k * 3 + 2]! - P[i * 3 + 2]!) ** 2; if (d < best) { best = d; on = hatty[k]!; } } if (on) hatty[i] = 2; } yield;
  // Wo der Schlüssel hing, bleibt die Weste. An der Farbgrenze liegen mehrere Punkte aufeinander: alle rücken mit, sonst klafft dort ein Loch
  const spot = (i: number) => `${P[i * 3]!.toFixed(4)},${P[i * 3 + 1]!.toFixed(4)},${P[i * 3 + 2]!.toFixed(4)}`, held = new Set<string>(); for (let i = 0; i < n; i++) if (key(i)) held.add(spot(i));
  for (let i = 0; i < n; i++) if (held.has(spot(i))) { if (key(i)) C.set([0.05, 0.12, 0.12], i * 3); P[i * 3 + 2]! -= 0.035; }
  // Das gelbliche Band am Haaransatz gehörte zum Hutfutter; ohne Hut wird es Haar
  for (let i = 0; i < n; i++) { if (hatty[i] || main(i) !== headId || P[i * 3 + 1]! < head[1] + 0.4 * H) continue; const r = C[i * 3]!, y = C[i * 3 + 1]!, b = C[i * 3 + 2]!; if (r > 0.5 && y > 0.78 * r && r - b > 0.16) C.set([0.72, 0.71, 0.7], i * 3); }
  for (let i = 0; i < n; i++) if (hatty[i]) { J.set([hat, 0, 0, 0], i * 4); W.set([1, 0, 0, 0], i * 4); }
  const bone = Array.from({ length: n }, (_, i) => GONE.test(names[J[i * 4]!]!) && !hatty[i] ? GONE.test(names[main(i)]!) : false), drop = (a: number, b: number, c: number) => bone[a]! || bone[b]! || bone[c]! || !!hatty[a] !== !!hatty[b] || !!hatty[b] !== !!hatty[c]; yield;

  // Haar unter dem Hut: Kuppel aus Strähnen, deren Rand dem Kopf folgt, wie er wirklich gebaut ist
  const AZ = 36, ROWS = 7, rim = new Float32Array(AZ), y0 = head[1] + 0.52 * H, cz = head[2] - 0.02;
  for (let i = 0; i < n; i++) { if (hatty[i] || main(i) !== headId) continue; const y = P[i * 3 + 1]!; if (Math.abs(y - y0) > 0.16 * H) continue; const a = Math.atan2(P[i * 3]! - head[0], P[i * 3 + 2]! - cz), r = Math.hypot(P[i * 3]! - head[0], P[i * 3 + 2]! - cz), k = ((Math.round((a / (2 * Math.PI)) * AZ) % AZ) + AZ) % AZ; rim[k] = Math.max(rim[k]!, r); }
  for (let pass = 0; pass < 3; pass++) for (let k = 0; k < AZ; k++) { const a = rim[(k + AZ - 1) % AZ]!, b = rim[(k + 1) % AZ]!; if (!rim[k]) rim[k] = (a + b) / 2 || 0.38 * H; else rim[k] = 0.5 * rim[k]! + 0.25 * (a || rim[k]!) + 0.25 * (b || rim[k]!); }
  const pos: number[] = [], index: number[] = [], base = n, peak = head[1] + 1.05 * H, line = (az: number) => { const f = 0.5 + 0.5 * Math.cos(az); return head[1] + H * (0.36 + 0.27 * f ** 1.5 - 0.05 * Math.exp(-((Math.abs(az) - 1.1) ** 2) / 0.08)); };
  /** Punkt auf der Haarkuppel: Winkel um den Kopf (0 = Stirn), Höhe 0 = Ansatz, π/2 = Scheitel */
  const dome = (az: number, v: number, lift = 0): [number, number, number] => { const f = ((((az / (2 * Math.PI)) * AZ) % AZ) + AZ) % AZ, i = Math.floor(f), edge = rim[i % AZ]! + (rim[(i + 1) % AZ]! - rim[i % AZ]!) * (f - i), low = line(Math.atan2(Math.sin(az), Math.cos(az))), r = (edge * (0.95 + 0.1 * Math.sin(Math.max(0, v) * 2)) + 0.002 + lift) * Math.cos(v); return [head[0] + Math.sin(az) * r, low + (peak - low + lift) * Math.sin(v), cz + Math.cos(az) * r - 0.012 * Math.sin(v)]; };
  for (let j = 0; j <= ROWS; j++) for (let k = 0; k < AZ; k++) pos.push(...dome((k / AZ) * 2 * Math.PI, (j / ROWS) * Math.PI * 0.5));
  for (let j = 0; j < ROWS; j++) for (let k = 0; k < AZ; k++) { const a = base + j * AZ + k, b = base + j * AZ + ((k + 1) % AZ); index.push(a, b, b + AZ, a, b + AZ, a + AZ); }
  // Strähnen vom Scheitel zur Seite und nach hinten, dazu zwei kurze an den Schläfen; je Strähne ein Ton
  const tone: number[] = Array.from({ length: pos.length / 3 }, () => 0.72), STEPS = 9, FLAT = 6; let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) - 0.5;
  const lock = (path: (t: number) => [number, number, number], wide: number, thick: number, shade: number) => {
    const o = base + pos.length / 3, mid = new THREE.Vector3(head[0], y0, cz), p = new THREE.Vector3(), q = new THREE.Vector3(), out = new THREE.Vector3(), side = new THREE.Vector3(), d = new THREE.Vector3();
    for (let j = 0; j <= STEPS; j++) { const t = j / STEPS; p.set(...path(t)); d.set(...path(Math.min(1, t + 0.02))).sub(q.set(...path(Math.max(0, t - 0.02)))).normalize(); out.copy(p).sub(mid).normalize(); side.crossVectors(d, out).normalize(); out.crossVectors(side, d); const w = Math.min(1, 0.45 + t * 2.4) * (1 - 0.72 * t ** 3.2); for (let i = 0; i < FLAT; i++) { const a = (i / FLAT) * Math.PI * 2, x = Math.cos(a) * wide * w, y = Math.sin(a) * thick * w; pos.push(p.x + side.x * x + out.x * y, p.y + side.y * x + out.y * y, p.z + side.z * x + out.z * y); tone.push(shade); } }
    for (let j = 0; j < STEPS; j++) for (let i = 0; i < FLAT; i++) { const a = o + j * FLAT + i, b = o + j * FLAT + ((i + 1) % FLAT); index.push(a, b, b + FLAT, a, b + FLAT, a + FLAT); }
  };
  const PART = -0.16, TOPS = 13; for (const g of [1, -1]) for (let i = 0; i < TOPS; i++) {
    const s = i / (TOPS - 1), front = s < 0.62, v0 = front ? 0.12 + (s / 0.62) * 1.4 : 1.52 - ((s - 0.62) / 0.38) * 0.75, from = front ? PART * (1 - s) + g * 0.07 : Math.PI - g * 0.12, to = g * (0.62 + 2.25 * s ** 0.85) + rnd() * 0.06, a0 = front ? from : g > 0 ? from : from - 2 * Math.PI, low = -0.05 + rnd() * 0.05;
    lock((t) => { const e = t * t * (3 - 2 * t), k = front ? Math.min(1, e * 1.05) : e; return dome(a0 + (to - a0) * k, v0 + (low - v0) * t ** 1.25 + 0.2 * Math.sin(t * Math.PI) * (1 - s), 0.0035 + 0.0045 * Math.sin(t * Math.PI)); }, 0.024 + 0.005 * rnd(), 0.0075, i % 3 === 1 ? 0.86 : i % 2 ? 1.0 : 1.1);
  }
  for (const g of [1, -1]) for (const [k, len, w] of [[0, 0.2, 0.011], [0.13, 0.13, 0.008]] as const) lock((t) => { const p = dome(g * (0.98 + k), 0.16 * (1 - t * 2), 0.008); return [p[0] + g * 0.006 * Math.sin(t * Math.PI), p[1] - len * H * 3 * t * t, p[2] + 0.012 * Math.sin(t * Math.PI)]; }, w, 0.0055, 1.04 - k);
  // Tuschekante der Kuppel: dieselbe Form, etwas größer und umgestülpt
  const rows = pos.length / 3, edge: number[] = []; for (let i = 0; i < rows; i++) { const x = pos[i * 3]! - head[0], y = pos[i * 3 + 1]! - y0, z = pos[i * 3 + 2]! - cz, l = Math.hypot(x, y, z) || 1; pos.push(pos[i * 3]! + (x / l) * 0.0024, pos[i * 3 + 1]! + (y / l) * 0.0024, pos[i * 3 + 2]! + (z / l) * 0.0024); } for (let i = 0; i < index.length; i += 3) edge.push(index[i]! + rows, index[i + 2]! + rows, index[i + 1]! + rows); yield;

  // zusammensetzen; Tuscheangaben des Haars kommen von einer vorhandenen Strähne
  const inky = Math.max(0, Array.from({ length: n }, (_, i) => i).findIndex((i) => black(i) && main(i) === headId)), add = pos.length / 3, hairy = Math.max(0, Array.from({ length: n }, (_, i) => i).findIndex((i) => main(i) === headId && C[i * 3]! > 0.55 && C[i * 3]! < 0.75 && Math.abs(C[i * 3]! - C[i * 3 + 2]!) < 0.12)), g = new THREE.BufferGeometry();
  for (const name of Object.keys(src.attributes)) {
    const a = src.getAttribute(name), z = a.itemSize, from = name === 'position' ? P : name === 'color' ? C : name === 'skinIndex' ? J : name === 'skinWeight' ? W : read(name), out = new Float32Array((n + add) * z); out.set(from);
    for (let i = 0; i < add; i++) { const like = i < rows ? hairy : inky; for (let k = 0; k < z; k++) out[(n + i) * z + k] = name === 'position' ? pos[i * 3 + k]! : name === 'skinIndex' ? (k ? 0 : headId) : name === 'skinWeight' ? (k ? 0 : 1) : name === 'color' && i < rows ? Math.min(1, from[like * z + k]! * tone[i]!) : from[like * z + k]!; }
    g.setAttribute(name, name === 'skinIndex' ? new THREE.BufferAttribute(Uint16Array.from(out), z) : new THREE.BufferAttribute(out, z));
  }
  g.setIndex(src.index!.clone()); g.userData = { ...src.userData }; reindex(g, drop, index, edge); { const was = g.getAttribute('normal') as THREE.BufferAttribute, keep = Float32Array.from(was.array); g.computeVertexNormals(); const now = g.getAttribute('normal') as THREE.BufferAttribute; for (let i = 0; i < n; i++) now.setXYZ(i, keep[i * 3]!, keep[i * 3 + 1]!, keep[i * 3 + 2]!); }
  src.boundingSphere && (g.boundingSphere = src.boundingSphere.clone());
  const { close: _c, far: _f, solid: _s, finer: _n, limits: _l, ...rest } = m;
  return { ...rest, key: 'film_runa', geometry: g, opts: { ...rest.opts, reach: 0 }, tip: undefined };
}
