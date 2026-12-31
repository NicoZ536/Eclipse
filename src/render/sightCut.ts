/**
 * Beschneidet ein Modell auf das, was seine Kontur in den offenen Sichtfenstern überhaupt berühren kann. Umriss und Linie verwerfen außerhalb jeden Bildpunkt,
 * rechneten aber bis zu fünfmal das ganze Modell. Die Dreiecke liegen dafür in räumlichen Häufchen, geprüft wird je Häufchen eine Kugel. Das Bild bleibt gleich.
 */
import * as THREE from 'three';
import { even } from './core/context';
import { SIGHT_MAX, type WorldUniforms } from './core/world';
import { stageList, stageNow, type Stage } from './geo/stages';

/** Dreiecke je Häufchen */ const PILE = 12, /** Zuschlag in Metern: Linienbreite, Beben der Kamera */ SLACK = 0.3;
/** Mitte und Halbmesser je Häufchen, Nachgiebigkeit im Wind und größter Ausschlag der eigenen Bewegung (core/move.ts) */
interface Piles { index: Uint32Array; balls: Float32Array; soft: Float32Array; sway: Float32Array; n: number }
interface Cut { geo: THREE.BufferGeometry; index: THREE.BufferAttribute; on: Uint8Array; /** Dreiecksliste, aus der er gerade schöpft, -1 = noch keine */ stage: number; /** weg damit */ end: () => void }
/** Rand um die Ellipse eines Fensters: Die Maske der Kontur verwirft unter -0,25; die Ausdünnung (sightKeep) ändert unter -0,3 keinen Bildpunkt mehr: Dort bleibt m samt Zacken unter 0,06, und so weit sind alle Striche noch zu */ const MASK = 0.25, THIN = 0.31, /** Was schon aufgeschnitten ist, bleibt es ein Stück länger: Im Wind wechselte es sonst hin und her */ KEEP = 0.41, /** Ungenauigkeit der Ecken in Metern: Detailstufen ziehen Punkte bis zu 0,11 m weit (geo/stages.ts) */ LOOSE = 0.16;
/** je Ecke Bildlage und x in der Welt; daneben y und z */ const TRI = new Float64Array(9), HOLD = new Float64Array(6), /** Darunter bleibt die Fläche immer voll (sightKeep: Höhe .4, Zacken .17) */ FOOT = 0.23, V = new THREE.Vector3(), MV = new THREE.Matrix4(), WIN = new Float64Array(SIGHT_MAX * 8);

/** Rauch und Funken bekommen keinen Umriss, ihre Dreiecke entfallen ganz */ const airy = (k: number) => k > 0.0294 && k < 0.0412;
/** So weit kann ein Punkt höchstens von seiner Ruhelage weg: Drehendes um den doppelten Achsabstand, sonst das Vierfache des Ausschlags */
const reachOf = (mv: Attr, uv: Attr | undefined, v: number) => { const k = Math.round(mv.getX(v) * 255), a = mv.getY(v) ** 2; return k < 1 || k > 7 ? 0 : 4 * a + (k > 5 && uv ? 64 * Math.hypot(uv.getX(v), uv.getY(v)) : 0); };
type Attr = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;

/** `stage`: aus welcher Dreiecksliste. Die Form zieht der Shader zurecht (geo/stages.ts), hier zählen nur die Ecken */
export function pilesOf(g: THREE.BufferGeometry, stage: Stage = 0): Piles {
  const [first, count] = stageList(g, stage), p = g.attributes.position!, all = g.index!, ix = { getX: (i: number) => all.getX(first + i) }, mat = g.attributes.aMat, mv = g.attributes.aMove, uv = g.attributes.aUv, b = g.boundingBox ?? (g.computeBoundingBox(), g.boundingBox!), size = b.getSize(new THREE.Vector3()), span = Math.max(size.x, size.y, size.z, 1e-6), key = new Float64Array(count / 3), order: number[] = []; for (let t = 0; t < key.length; t++) if (!mv || !airy(mv.getX(ix.getX(t * 3)))) order.push(t); const tris = order.length;
  // Reihenfolge entlang einer Z-Kurve durch 16³ Zellen: Nachbarn im Raum werden Nachbarn in der Liste
  const cell = (i: number, get: 'getX' | 'getY' | 'getZ', lo: number) => Math.min(15, Math.max(0, Math.floor((((p[get](ix.getX(i)) + p[get](ix.getX(i + 1)) + p[get](ix.getX(i + 2))) / 3 - lo) / span) * 16)));
  for (const t of order) { const x = cell(t * 3, 'getX', b.min.x), y = cell(t * 3, 'getY', b.min.y), z = cell(t * 3, 'getZ', b.min.z); let k = 0; for (let s = 3; s >= 0; s--) k = k * 8 + ((x >> s) & 1) * 4 + ((y >> s) & 1) * 2 + ((z >> s) & 1); key[t] = k; } order.sort((q, w) => key[q]! - key[w]! || q - w);
  const n = Math.ceil(tris / PILE), index = new Uint32Array(tris * 3), balls = new Float32Array(n * 4), soft = new Float32Array(n), sway = new Float32Array(n), box = new THREE.Box3(), c = new THREE.Vector3();
  order.forEach((t, i) => { for (let k = 0; k < 3; k++) index[i * 3 + k] = ix.getX(t * 3 + k); });
  for (let i = 0; i < n; i++) {
    const from = i * PILE * 3, to = Math.min(index.length, from + PILE * 3); box.makeEmpty(); for (let k = from; k < to; k++) { const v = index[k]!; box.expandByPoint(V.fromBufferAttribute(p, v)); if (mat) soft[i] = Math.max(soft[i]!, mat.getY(v)); if (mv) sway[i] = Math.max(sway[i]!, reachOf(mv, uv, v)); }
    box.getCenter(c); let r = 0; for (let k = from; k < to; k++) r = Math.max(r, V.fromBufferAttribute(p, index[k]!).distanceTo(c)); balls.set([c.x, c.y, c.z, r], i * 4);
  } return { index, balls, soft, sway, n };
}

export class SightCut {
  private piles = new WeakMap<THREE.BufferGeometry, (Piles | undefined)[]>(); /** Häufchen eines Modells in einer Stufe */ private pile(g: THREE.BufferGeometry, s: Stage): Piles { let l = this.piles.get(g); if (!l) this.piles.set(g, (l = [])); return (l[s] ??= pilesOf(g, s)); } /** je Modell so viele Ausschnitte, wie es gleichzeitig vorkommt */ private cuts = new Map<THREE.BufferGeometry, Cut[]>(); private used = new Map<THREE.BufferGeometry, number>();
  private view: ArrayLike<number> = []; constructor(private u: Pick<WorldUniforms, 'uWinA' | 'uWinB' | 'uMood' | 'uTime' | 'uMotion'>) {}
  /** Vor den Dingen eines Bildes */ begin() { this.used.clear(); }
  private make(g: THREE.BufferGeometry): Cut {
    const geo = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(g.attributes)) geo.setAttribute(n, a); geo.boundingSphere = g.boundingSphere; geo.boundingBox = g.boundingBox; const big = g.attributes.position!.count > 65535, index = new THREE.BufferAttribute(big ? new Uint32Array(stageList(g, 0)[1]) : new Uint16Array(even(stageList(g, 0)[1])), 1).setUsage(THREE.DynamicDrawUsage); geo.setIndex(index); geo.setDrawRange(0, 0);
    // Punkte gehören dem Modell: Hier geht nur die eigene Liste. Gibt das Modell seine Punkte frei, muss auch der Ausschnitt gehen, sonst zeigte er auf gelöschte Puffer
    const end = () => { g.removeEventListener('dispose', end); for (const n of Object.keys(geo.attributes)) geo.deleteAttribute(n); geo.dispose(); const l = this.cuts.get(g); if (l) { l.splice(l.indexOf(cut), 1); if (!l.length) this.cuts.delete(g); } }, cut: Cut = { geo, index, on: new Uint8Array(this.pile(g, 0).n), stage: -1, end }; g.addEventListener('dispose', end); return cut;
  }
  /** Welche Häufchen reichen in ein Fenster? `each` bekommt Nummer und Antwort; true beendet die Suche. Läuft im Gefecht tausendfach je Bild, darum mit flachen Zahlen und ohne `Math.hypot` */
  private scan(g: THREE.BufferGeometry, matrix: THREE.Matrix4, cam: THREE.Camera, rim: number, stage: Stage, each: (i: number, on: boolean) => boolean | void) {
    this.view = cam.matrixWorldInverse.elements; const p = this.pile(g, stage), { balls, soft, sway } = p, e = MV.multiplyMatrices(cam.matrixWorldInverse, matrix).elements, w = matrix.elements, scale = matrix.getMaxScaleOnAxis(), storm = Math.max(1, this.u.uMood.value.w), wins = this.windows();
    const e0 = e[0]!, e1 = e[1]!, e2 = e[2]!, e4 = e[4]!, e5 = e[5]!, e6 = e[6]!, e8 = e[8]!, e9 = e[9]!, e10 = e[10]!, e12 = e[12]!, e13 = e[13]!, e14 = e[14]!, w0 = w[0]!, w1 = w[1]!, w2 = w[2]!, w4 = w[4]!, w5 = w[5]!, w6 = w[6]!, w8 = w[8]!, w9 = w[9]!, w10 = w[10]!, w12 = w[12]!, w13 = w[13]!, w14 = w[14]!;
    for (let i = 0; i < p.n; i++) {
      const o = i * 4, x = balls[o]!, y = balls[o + 1]!, z = balls[o + 2]!, r = (balls[o + 3]! + sway[i]! * storm) * scale + soft[i]! * 4 * storm + SLACK, d = -(e2 * x + e6 * y + e10 * z + e14); let on = d <= r * 1.5;
      if (!on) { // Kugel im Kameraraum: Reicht sie in ein Fenster samt Rand `rim`? Rechnung wie sightAt in core/world.ts
        const tx = (e0 * x + e4 * y + e8 * z + e12) / d, ty = (e1 * x + e5 * y + e9 * z + e13) / d, reach = (r / (d - r)) * (1 + Math.sqrt(tx * tx + ty * ty));
        for (let k = 0; k < wins && !on; k++) { const q = k * 8, dx = (tx - WIN[q]!) * WIN[q + 2]!, dy = (ty - WIN[q + 1]!) * WIN[q + 3]!, far = 1 + rim + reach * WIN[q + 4]!; if (dx * dx + dy * dy <= far * far) on = (w0 * x + w4 * y + w8 * z + w12) * WIN[q + 5]! + (w2 * x + w6 * y + w10 * z + w14) * WIN[q + 6]! - WIN[q + 7]! + 0.5 * Math.max(0, w1 * x + w5 * y + w9 * z + w13 - 1) + 1.5 * r >= -rim / 4; }
      }
      if (each(i, on)) return;
    }
  }
  /** Offene Fenster nach WIN: Mitte und Kehrwert der Halbachsen, der größere davon, Richtung und Abstand der Ebene; liefert ihre Zahl */
  private wins = 0; private windows(): number { const { uWinA, uWinB } = this.u; let n = 0; for (const b of uWinB.value) { if (b.w <= 0) break; const a = uWinA.value[n]!, q = n++ * 8; WIN[q] = a.x; WIN[q + 1] = a.y; WIN[q + 2] = a.z; WIN[q + 3] = a.w; WIN[q + 4] = Math.max(a.z, a.w); WIN[q + 5] = b.x; WIN[q + 6] = b.y; WIN[q + 7] = b.z; } return (this.wins = n); }
  /** Wird das Ding in einem Fenster ausgedünnt? Wenn nicht, sieht es mit und ohne Fenstermaterial gleich aus */
  touches(g: THREE.BufferGeometry, matrix: THREE.Matrix4, cam: THREE.Camera, /** ist es gerade aufgeschnitten? */ open = false, /** bewegtes Netz: Sein Wind hat einen anderen Anker */ moving = false): boolean { if (!g.index) return true; let hit = false; const rim = open ? KEEP : THIN; this.scan(g, matrix, cam, rim, 0, (i, on) => (hit = on && this.meets(g, i, matrix, rim, moving))); return hit; }
  /**
   * Genauer als die Kugel, die im Wind auf Meter anwächst: Reicht eines der Dreiecke dieses Häufchens wirklich in ein Fenster? Der Wind ist nachgerechnet (WIND_GLSL in core/world.ts), eigene Bewegung zählt mit ihrem größten Ausschlag.
   * WIN und Blick stehen noch vom Vorsieben.
   */
  private meets(g: THREE.BufferGeometry, pile: number, matrix: THREE.Matrix4, rim: number, moving: boolean): boolean {
    const { index, sway } = this.pile(g, 0), { uMood, uTime, uMotion } = this.u, p = g.attributes.position!, mat = g.attributes.aMat, w = matrix.elements, { sin, cos, sqrt, min, max } = Math, storm = uMood.value.w, t = uTime.value, X = w[12]!, Z = w[14]!, ph = X * 0.35 + Z * 0.27, gust = (0.5 + 0.5 * sin(t * 0.7 - X * 0.17 - Z * 0.11 + 1.3 * sin(t * 0.23 + Z * 0.04))) ** 2, big = 0.45 + 1.25 * gust, small = (0.1 + 0.16 * gust) * uMotion.value, E = this.view;
    const scale = max(1, matrix.getMaxScaleOnAxis()), loose = (LOOSE + sway[pile]! * max(1, storm)) * scale, to = min(index.length, (pile + 1) * PILE * 3);
    for (let i = pile * PILE * 3; i < to; i += 3) {
      let top = -1e9, near = 1e9, wide = 0; for (let k = 0; k < 3; k++) {
        const v = index[i + k]!, a = p.getX(v), b = p.getY(v), c = p.getZ(v), soft = mat ? mat.getY(v) : 0, y = w[1]! * a + w[5]! * b + w[9]! * c + w[13]!; let x = w[0]! * a + w[4]! * b + w[8]! * c + X, z = w[2]! * a + w[6]! * b + w[10]! * c + Z;
        if (soft > 0) { if (moving) return true; const wx = x, wz = z; x += ((sin(t * 1.5 + ph + y * 0.4) * big + 0.5 * gust) * storm + sin(t * 5.1 + wx * 2 + wz) * small) * soft; z += ((cos(t * 1.2 + ph * 1.3) * big + 0.3 * gust) * storm + cos(t * 4.3 + wz * 2.3 - wx) * small) * soft; }
        const d = -(E[2]! * x + E[6]! * y + E[10]! * z + E[14]!); if (d < 1) return true; TRI[k * 3] = (E[0]! * x + E[4]! * y + E[8]! * z + E[12]!) / d; TRI[k * 3 + 1] = (E[1]! * x + E[5]! * y + E[9]! * z + E[13]!) / d; near = min(near, d); wide = max(wide, sqrt(TRI[k * 3]! ** 2 + TRI[k * 3 + 1]! ** 2)); top = max(top, y); TRI[k * 3 + 2] = x; HOLD[k * 2] = y; HOLD[k * 2 + 1] = z;
      }
      if (top < FOOT - loose) continue; const reach = (loose / max(0.1, near - loose)) * (1 + wide);
      for (let k = 0; k < this.wins; k++) {
        const q = k * 8, far = 1 + rim + reach * WIN[q + 4]!; let front = -1e9; for (let j = 0; j < 3; j++) front = max(front, TRI[j * 3 + 2]! * WIN[q + 5]! + HOLD[j * 2 + 1]! * WIN[q + 6]! - WIN[q + 7]! + 0.5 * max(0, HOLD[j * 2]! - 1)); if (front + 1.5 * loose < -rim / 4) continue;
        // Abstand des Dreiecks zur Fenstermitte, gemessen in Halbachsen
        let inside = 0, best = 1e9; for (let j = 0; j < 3; j++) { const n = ((j + 1) % 3) * 3, ax = (TRI[j * 3]! - WIN[q]!) * WIN[q + 2]!, ay = (TRI[j * 3 + 1]! - WIN[q + 1]!) * WIN[q + 3]!, dx = (TRI[n]! - WIN[q]!) * WIN[q + 2]! - ax, dy = (TRI[n + 1]! - WIN[q + 1]!) * WIN[q + 3]! - ay, s = min(1, max(0, -(ax * dx + ay * dy) / max(1e-12, dx * dx + dy * dy))), cx = ax + dx * s, cy = ay + dy * s; best = min(best, cx * cx + cy * cy); inside += ax * dy - ay * dx > 0 ? 1 : -1; }
        if (Math.abs(inside) === 3 || best <= far * far) return true;
      }
    } return false;
  }
  /** Der Teil des Modells, der die Kontur berühren kann; null = nichts davon */
  of(g: THREE.BufferGeometry, matrix: THREE.Matrix4, cam: THREE.Camera): THREE.BufferGeometry | null {
    if (!g.index) return g; const stage = stageNow(g, matrix); let l = this.cuts.get(g); if (!l) this.cuts.set(g, (l = [])); const k = this.used.get(g) ?? 0; this.used.set(g, k + 1); const cut = (l[k] ??= this.make(g)); let changed = cut.stage !== stage, any = false; cut.stage = stage; if (changed) cut.on.fill(0);
    this.scan(g, matrix, cam, MASK, stage, (i, hit) => { const on = hit ? 1 : 0; if (on) any = true; if (cut.on[i] !== on) { cut.on[i] = on; changed = true; } });
    if (changed) { const { index: from, n: piles } = this.pile(g, stage), to = cut.index.array; let n = 0; for (let i = 0; i < piles; i++) if (cut.on[i]) { const part = from.subarray(i * PILE * 3, Math.min(from.length, (i + 1) * PILE * 3)); to.set(part, n); n += part.length; } cut.geo.setDrawRange(0, n); cut.index.clearUpdateRanges(); cut.index.addUpdateRange(0, n); cut.index.needsUpdate = true; }
    return any ? cut.geo : null;
  }
  /** Karte zu Ende */ clear() { for (const l of [...this.cuts.values()]) for (const c of [...l]) c.end(); this.used.clear(); }
}
