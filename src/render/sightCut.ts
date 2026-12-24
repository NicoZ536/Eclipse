/**
 * Beschneidet ein Modell auf das, was seine Kontur in den offenen Sichtfenstern überhaupt berühren kann. Umriss und Linie verwerfen außerhalb jeden Bildpunkt,
 * rechneten aber bis zu fünfmal das ganze Modell. Rückseiten dichter Körper entfallen ebenso, vor ihnen liegt immer eine Vorderseite. Die Dreiecke liegen dafür in räumlichen Häufchen, geprüft wird je Häufchen eine Kugel. Das Bild bleibt gleich.
 */
import * as THREE from 'three';
import { shellOf, upright } from './geo/hidden';
import type { WorldUniforms } from './core/world';

/** Dreiecke je Häufchen */ const PILE = 12, /** Zuschlag in Metern: Linienbreite, Beben der Kamera */ SLACK = 0.3;
/** Mitte und Halbmesser je Häufchen, Nachgiebigkeit im Wind und größter Ausschlag der eigenen Bewegung (core/move.ts) */
interface Piles { index: Uint32Array; balls: Float32Array; soft: Float32Array; sway: Float32Array; n: number; /** Flächennormale je Dreieck, nach außen; Länge 0 = zählt immer (offene Flächen, Weiches, Bewegtes) */ out: Float32Array }
interface Cut { geo: THREE.BufferGeometry; index: THREE.BufferAttribute; on: Uint8Array; /** Auge im Raum des Modells, für das die Rückseiten bestimmt sind; null = alles bleibt */ eye: THREE.Vector3 | null; /** weg damit */ end: () => void }
/** Rand um die Ellipse eines Fensters: Die Maske der Kontur verwirft unter -0,25, der gezackte Rand der Ausdünnung (sightKeep) reicht bis -0,4 */ const MASK = 0.25, THIN = 0.4;
/** So weit (Meter) muss das Auge hinter der Ebene einer Fläche liegen, damit sie als Rückseite entfällt; wandert es um FRESH, wird neu gewählt */ const BEHIND = 0.9, FRESH = 0.5;
const V = new THREE.Vector3(), INV = new THREE.Matrix4(), EYE = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), MV = new THREE.Matrix4();

/** Rauch und Funken bekommen keinen Umriss, ihre Dreiecke entfallen ganz */ const airy = (k: number) => k > 0.0294 && k < 0.0412;
/** So weit kann ein Punkt höchstens von seiner Ruhelage weg: Drehendes um den doppelten Achsabstand, sonst das Vierfache des Ausschlags */
const reachOf = (mv: Attr, uv: Attr | undefined, v: number) => { const k = Math.round(mv.getX(v) * 255), a = mv.getY(v) ** 2; return k < 1 || k > 7 ? 0 : 4 * a + (k > 5 && uv ? 64 * Math.hypot(uv.getX(v), uv.getY(v)) : 0); };
type Attr = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;

export function pilesOf(g: THREE.BufferGeometry): Piles {
  const p = g.attributes.position!, ix = g.index!, mat = g.attributes.aMat, mv = g.attributes.aMove, uv = g.attributes.aUv, b = g.boundingBox ?? (g.computeBoundingBox(), g.boundingBox!), size = b.getSize(new THREE.Vector3()), span = Math.max(size.x, size.y, size.z, 1e-6), key = new Float64Array(ix.count / 3), order: number[] = []; for (let t = 0; t < key.length; t++) if (!mv || !airy(mv.getX(ix.getX(t * 3)))) order.push(t); const tris = order.length;
  // Reihenfolge entlang einer Z-Kurve durch 16³ Zellen: Nachbarn im Raum werden Nachbarn in der Liste
  const cell = (i: number, get: 'getX' | 'getY' | 'getZ', lo: number) => Math.min(15, Math.max(0, Math.floor((((p[get](ix.getX(i)) + p[get](ix.getX(i + 1)) + p[get](ix.getX(i + 2))) / 3 - lo) / span) * 16)));
  for (const t of order) { const x = cell(t * 3, 'getX', b.min.x), y = cell(t * 3, 'getY', b.min.y), z = cell(t * 3, 'getZ', b.min.z); let k = 0; for (let s = 3; s >= 0; s--) k = k * 8 + ((x >> s) & 1) * 4 + ((y >> s) & 1) * 2 + ((z >> s) & 1); key[t] = k; } order.sort((q, w) => key[q]! - key[w]! || q - w);
  const n = Math.ceil(tris / PILE), index = new Uint32Array(tris * 3), balls = new Float32Array(n * 4), soft = new Float32Array(n), sway = new Float32Array(n), box = new THREE.Box3(), c = new THREE.Vector3();
  order.forEach((t, i) => { for (let k = 0; k < 3; k++) index[i * 3 + k] = ix.getX(t * 3 + k); });
  for (let i = 0; i < n; i++) {
    const from = i * PILE * 3, to = Math.min(index.length, from + PILE * 3); box.makeEmpty(); for (let k = from; k < to; k++) { const v = index[k]!; box.expandByPoint(V.fromBufferAttribute(p, v)); if (mat) soft[i] = Math.max(soft[i]!, mat.getY(v)); if (mv) sway[i] = Math.max(sway[i]!, reachOf(mv, uv, v)); }
    box.getCenter(c); let r = 0; for (let k = from; k < to; k++) r = Math.max(r, V.fromBufferAttribute(p, index[k]!).distanceTo(c)); balls.set([c.x, c.y, c.z, r], i * 4);
  }
  const shell = shellOf(g), out = new Float32Array(tris * 3); order.forEach((t, i) => { if (!shell[t] || [0, 1, 2].some((k) => { const v = index[i * 3 + k]!; return (mat && mat.getY(v) > 0) || (mv && mv.getX(v) > 0); })) return; V.fromBufferAttribute(p, index[i * 3]!); A.fromBufferAttribute(p, index[i * 3 + 1]!).sub(V); B.fromBufferAttribute(p, index[i * 3 + 2]!).sub(V); A.cross(B).normalize().multiplyScalar(shell[t]!).toArray(out, i * 3); });
  return { index, balls, soft, sway, n, out };
}

export class SightCut {
  private piles = new WeakMap<THREE.BufferGeometry, Piles>(); /** je Modell so viele Ausschnitte, wie es gleichzeitig vorkommt */ private cuts = new Map<THREE.BufferGeometry, Cut[]>(); private used = new Map<THREE.BufferGeometry, number>();
  constructor(private u: Pick<WorldUniforms, 'uWinA' | 'uWinB' | 'uMood'>) {}
  /** Vor den Dingen eines Bildes */ begin() { this.used.clear(); }
  private make(g: THREE.BufferGeometry): Cut {
    const geo = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(g.attributes)) geo.setAttribute(n, a); geo.boundingSphere = g.boundingSphere; geo.boundingBox = g.boundingBox; const big = g.attributes.position!.count > 65535, index = new THREE.BufferAttribute(big ? new Uint32Array(g.index!.count) : new Uint16Array(g.index!.count), 1).setUsage(THREE.DynamicDrawUsage); geo.setIndex(index); geo.setDrawRange(0, 0);
    // Punkte gehören dem Modell: Hier geht nur die eigene Liste. Gibt das Modell seine Punkte frei, muss auch der Ausschnitt gehen, sonst zeigte er auf gelöschte Puffer
    const end = () => { g.removeEventListener('dispose', end); for (const n of Object.keys(geo.attributes)) geo.deleteAttribute(n); geo.dispose(); const l = this.cuts.get(g); if (l) { l.splice(l.indexOf(cut), 1); if (!l.length) this.cuts.delete(g); } }, cut: Cut = { geo, index, on: new Uint8Array(this.piles.get(g)!.n), eye: null, end }; g.addEventListener('dispose', end); return cut;
  }
  /** Welche Häufchen reichen in ein Fenster? `each` bekommt Nummer und Antwort; true beendet die Suche */
  private scan(g: THREE.BufferGeometry, matrix: THREE.Matrix4, cam: THREE.Camera, rim: number, each: (i: number, on: boolean) => boolean | void) {
    let p = this.piles.get(g); if (!p) this.piles.set(g, (p = pilesOf(g)));
    const { balls, soft, sway } = p, e = MV.multiplyMatrices(cam.matrixWorldInverse, matrix).elements, w = matrix.elements, scale = matrix.getMaxScaleOnAxis(), storm = Math.max(1, this.u.uMood.value.w);
    for (let i = 0; i < p.n; i++) {
      const o = i * 4, x = balls[o]!, y = balls[o + 1]!, z = balls[o + 2]!, r = (balls[o + 3]! + sway[i]! * storm) * scale + soft[i]! * 4 * storm + SLACK, vx = e[0]! * x + e[4]! * y + e[8]! * z + e[12]!, vy = e[1]! * x + e[5]! * y + e[9]! * z + e[13]!, d = -(e[2]! * x + e[6]! * y + e[10]! * z + e[14]!);
      if (each(i, this.meets(vx, vy, d, w[0]! * x + w[4]! * y + w[8]! * z + w[12]!, w[1]! * x + w[5]! * y + w[9]! * z + w[13]!, w[2]! * x + w[6]! * y + w[10]! * z + w[14]!, r, rim))) return;
    }
  }
  /** Wird das Ding in einem Fenster ausgedünnt? Wenn nicht, sieht es mit und ohne Fenstermaterial gleich aus */
  touches(g: THREE.BufferGeometry, matrix: THREE.Matrix4, cam: THREE.Camera): boolean { if (!g.index) return true; let hit = false; this.scan(g, matrix, cam, THIN, (_, on) => (hit = on)); return hit; }
  /** Der Teil des Modells, der die Kontur berühren kann; null = nichts davon. `backs`: auch ohne Rückseiten dichter Körper */
  of(g: THREE.BufferGeometry, matrix: THREE.Matrix4, cam: THREE.Camera, backs = false): THREE.BufferGeometry | null {
    if (!g.index) return g; if (!this.piles.has(g)) this.piles.set(g, pilesOf(g)); let l = this.cuts.get(g); if (!l) this.cuts.set(g, (l = [])); const k = this.used.get(g) ?? 0; this.used.set(g, k + 1); const cut = (l[k] ??= this.make(g)); let changed = false, any = false;
    this.scan(g, matrix, cam, MASK, (i, hit) => { const on = hit ? 1 : 0; if (on) any = true; if (cut.on[i] !== on) { cut.on[i] = on; changed = true; } });
    // Auf welcher Seite einer Fläche das Auge liegt, bleibt im Raum des Modells dasselbe, auch gestreckt. Gekippte Körper dürfen unten nicht offen sein, sie behalten alles
    if (any) { if (!backs || !upright(matrix.elements)) { if (cut.eye) { cut.eye = null; changed = true; } } else { EYE.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(INV.copy(matrix).invert()); if (!cut.eye || EYE.distanceTo(cut.eye) * matrix.getMaxScaleOnAxis() > FRESH) { (cut.eye ??= new THREE.Vector3()).copy(EYE); changed = true; } } }
    if (changed) {
      const { index: from, n: piles, out } = this.piles.get(g)!, to = cut.index.array, { eye } = cut, p = g.attributes.position!, far = BEHIND / matrix.getMaxScaleOnAxis(); let n = 0;
      for (let i = 0; i < piles; i++) if (cut.on[i]) for (let t = i * PILE, end = Math.min(from.length / 3, t + PILE); t < end; t++) { const o = t * 3, v = from[o]!; if (eye && out[o]! * (p.getX(v) - eye.x) + out[o + 1]! * (p.getY(v) - eye.y) + out[o + 2]! * (p.getZ(v) - eye.z) > far) continue; to[n++] = from[o]!; to[n++] = from[o + 1]!; to[n++] = from[o + 2]!; }
      cut.geo.setDrawRange(0, n); cut.index.clearUpdateRanges(); cut.index.addUpdateRange(0, n); cut.index.needsUpdate = true;
    }
    return any ? cut.geo : null;
  }
  /** Kugel im Kameraraum (vx, vy, Abstand d) und in der Welt: Reicht sie in ein Fenster samt Rand `rim`? Rechnung wie sightAt in core/world.ts */
  private meets(vx: number, vy: number, d: number, x: number, y: number, z: number, r: number, rim: number): boolean {
    if (d <= r * 1.5) return true; const tx = vx / d, ty = vy / d, reach = (r / (d - r)) * (1 + Math.hypot(tx, ty)), { uWinA, uWinB } = this.u;
    for (let i = 0; i < uWinB.value.length; i++) { const b = uWinB.value[i]!, a = uWinA.value[i]!; if (b.w <= 0) break; if (Math.hypot((tx - a.x) * a.z, (ty - a.y) * a.w) - reach * Math.max(a.z, a.w) > 1 + rim) continue; if (x * b.x + z * b.y - b.z + 0.5 * Math.max(0, y - 1) + 1.5 * r < -rim / 4) continue; return true; } return false;
  }
  /** Karte zu Ende */ clear() { for (const l of [...this.cuts.values()]) for (const c of [...l]) c.end(); this.used.clear(); }
}
