/**
 * Beschneidet ein Modell auf das, was seine Kontur in den offenen Sichtfenstern überhaupt berühren kann. Umriss und Linie verwerfen außerhalb jeden Bildpunkt,
 * rechneten aber bis zu fünfmal das ganze Modell. Die Dreiecke liegen dafür in räumlichen Häufchen, geprüft wird je Häufchen eine Kugel. Das Bild bleibt gleich.
 */
import * as THREE from 'three';
import { turns } from '../core/turns';
import { even, frontPacked } from './core/context';
import { letGo, type Home } from './geo/home';
import { SIGHT_MAX, type WorldUniforms } from './core/world';
import { finishSteps, type Steps } from './figures/core/tables';
import { stageInfo, stageList, stageNow, type Stage } from './geo/stages';

/** Dreiecke je Häufchen */ export const PILE = 12; const /** Zuschlag in Metern: Linienbreite, Beben der Kamera */ SLACK = 0.3;
/** Mitte und Halbmesser je Häufchen, halbe Kanten seines Quaders, größte und kleinste Nachgiebigkeit im Wind und größter Ausschlag der eigenen Bewegung (core/move.ts) */
export interface Piles { index: Uint32Array; balls: Float32Array; half: Float32Array; soft: Float32Array; calm: Float32Array; sway: Float32Array; n: number }
interface Cut { geo: THREE.BufferGeometry; index: THREE.BufferAttribute; on: Uint8Array; /** Dreiecksliste, aus der er gerade schöpft, -1 = noch keine, -2 = das ganze Modell in der Stufe `all` */ stage: number; all: number; /** weg damit */ end: () => void }
/** Rand um die Ellipse eines Fensters: Die Maske der Kontur verwirft unter -0,25; die Ausdünnung (sightKeep) ändert unter -0,3 keinen Bildpunkt mehr: Dort bleibt m samt Zacken unter 0,06, und so weit sind alle Striche noch zu */ const MASK = 0.25, THIN = 0.31, /** Was schon aufgeschnitten ist, bleibt es ein Stück länger: Im Wind wechselte es sonst hin und her */ KEEP = 0.41;
const MV = new THREE.Matrix4(), WIN = new Float64Array(SIGHT_MAX * 8);

/** Rauch und Funken bekommen keinen Umriss, ihre Dreiecke entfallen ganz */ const airy = (k: number) => k > 0.0294 && k < 0.0412;
/** So weit kann ein Punkt höchstens von seiner Ruhelage weg: Drehendes um den doppelten Achsabstand, sonst das Vierfache des Ausschlags */
const reachOf = (mv: Attr, uv: Attr | undefined, v: number) => { const k = Math.round(mv.getX(v) * 255), a = mv.getY(v) ** 2; return k < 1 || k > 7 ? 0 : 4 * a + (k > 5 && uv ? 64 * Math.hypot(uv.getX(v), uv.getY(v)) : 0); };
/** Genaue Prüfung (environment/sightReach.ts). `wind`: so viele Meter schiebt er gerade je Einheit Nachgiebigkeit; `last`: Häufchen, das zuletzt traf, -1 = keines; `test`: Häufchen und seine Nummer, Rand um die Fenster, offene Fenster (siehe `windows`) und ihre Zahl */
export interface Fine { /** Ist schon alles vermessen, was `test` braucht? */ ready?(p: Piles): boolean; wind: number; last: number; test(p: Piles, i: number, rim: number, win: Float64Array, wins: number): boolean }
type Near = readonly { geo: THREE.BufferGeometry; matrix: THREE.Matrix4 }[]; /** Vorausbauen: so lange je Bild, ms */ const AHEAD = 1.5; /** So kleine Modelle (Dreiecke) sind im Nu vermessen */ const LITTLE = 300; /** Ab dieser Höhe (m) verdeckt etwas oft und wechselt dabei die Detailstufe */ const TALL = 2, ALL: readonly Stage[] = [0, 1, 2];
type Attr = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;

/** `stage`: aus welcher Dreiecksliste. Die Form zieht der Shader zurecht (geo/stages.ts), hier zählen nur die Ecken */
export const pilesOf = (g: THREE.BufferGeometry, stage: Stage = 0): Piles => finishSteps(pileSteps(g, stage));
/** dasselbe in Schritten */
function* pileSteps(g: THREE.BufferGeometry, stage: Stage): Steps<Piles> {
  const [first, count] = stageList(g, stage), pos = g.attributes.position!, all = g.index!.array, mat = g.attributes.aMat, mv = g.attributes.aMove, uv = g.attributes.aUv, { min, max } = g.boundingBox ?? (g.computeBoundingBox(), g.boundingBox!), span = Math.max(max.x - min.x, max.y - min.y, max.z - min.z, 1e-6);
  const P = new Float64Array(pos.count * 3); for (let v = 0; v < pos.count; v++) { P[v * 3] = pos.getX(v); P[v * 3 + 1] = pos.getY(v); P[v * 3 + 2] = pos.getZ(v); }
  yield;
  // Reihenfolge entlang einer Z-Kurve durch 16³ Zellen: Nachbarn im Raum werden Nachbarn in der Liste. Sortiert durch Abzählen, der erste Blick auf einen Baum hielt das Bild sonst bis zu 17 ms an
  const key = new Uint16Array(count / 3), start = new Uint32Array(4097), cell = (a: number, b: number, c: number, lo: number) => Math.min(15, Math.max(0, Math.floor((((P[a]! + P[b]! + P[c]!) / 3 - lo) / span) * 16))); let tris = 0;
  for (let t = 0; t < key.length; t++) {
    if (t % 1000 === 999) yield;
    const a = all[first + t * 3]!, b = all[first + t * 3 + 1]! * 3, c = all[first + t * 3 + 2]! * 3; if (mv && airy(mv.getX(a))) { key[t] = 4096; continue; }
    const q = a * 3, x = cell(q, b, c, min.x), y = cell(q + 1, b + 1, c + 1, min.y), z = cell(q + 2, b + 2, c + 2, min.z); let k = 0; for (let s = 3; s >= 0; s--) k = k * 8 + ((x >> s) & 1) * 4 + ((y >> s) & 1) * 2 + ((z >> s) & 1); key[t] = k; start[k + 1]!++; tris++;
  }
  for (let k = 0; k < 4096; k++) start[k + 1]! += start[k]!;
  const n = Math.ceil(tris / PILE), index = new Uint32Array(tris * 3), balls = new Float32Array(n * 4), half = new Float32Array(n * 3), soft = new Float32Array(n), calm = new Float32Array(n), sway = new Float32Array(n);
  for (let t = 0; t < key.length; t++) { if (key[t] === 4096) continue; const to = start[key[t]!]!++ * 3, from = first + t * 3; index[to] = all[from]!; index[to + 1] = all[from + 1]!; index[to + 2] = all[from + 2]!; } yield;
  for (let i = 0; i < n; i++) {
    if (i % 80 === 79) yield;
    const from = i * PILE * 3, to = Math.min(index.length, from + PILE * 3); let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity, most = 0, least = mat ? Infinity : 0, far = 0;
    for (let k = from; k < to; k++) {
      const v = index[k]!, x = P[v * 3]!, y = P[v * 3 + 1]!, z = P[v * 3 + 2]!; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
      if (mat) { const s = mat.getY(v); if (s > most) most = s; if (s < least) least = s; } if (mv) far = Math.max(far, reachOf(mv, uv, v));
    }
    const x = (x0 + x1) * 0.5, y = (y0 + y1) * 0.5, z = (z0 + z1) * 0.5; let r = 0; for (let k = from; k < to; k++) { const v = index[k]! * 3, a = P[v]! - x, b = P[v + 1]! - y, c = P[v + 2]! - z; r = Math.max(r, a * a + b * b + c * c); }
    balls[i * 4] = x; balls[i * 4 + 1] = y; balls[i * 4 + 2] = z; balls[i * 4 + 3] = Math.sqrt(r); half[i * 3] = x1 - x; half[i * 3 + 1] = y1 - y; half[i * 3 + 2] = z1 - z; soft[i] = most; calm[i] = least; sway[i] = far;
  } return { index, balls, half, soft, calm, sway, n };
}

export class SightCut {
  private piles = new WeakMap<THREE.BufferGeometry, (Piles | undefined)[]>(); /** Häufchen eines Modells in einer Stufe */ private pile(g: THREE.BufferGeometry, s: Stage): Piles { let l = this.piles.get(g); if (!l) this.piles.set(g, (l = [])); return (l[s] ??= pilesOf(g, s)); } /** je Modell so viele Ausschnitte, wie es gleichzeitig vorkommt */ private cuts = new Map<THREE.BufferGeometry | Home, Cut[]>(); private used = new Map<THREE.BufferGeometry | Home, number>();
  /**
   * Im Spiel: Was noch nicht vermessen ist, hält das Bild nicht an. Es gilt so lange als getroffen und seine Kontur nimmt das ganze Modell: dasselbe Bild mit etwas mehr Arbeit für die Grafikkarte, und gemessen wird es in den nächsten Bildern (`ahead`).
   * Kurz nach der Ankunft und in neuem Gelände entstand sonst alles in dem Augenblick, in dem ein Fenster aufging, im Wald 6 bis 20 ms.
   */
  patient = false; private rush: { g: THREE.BufferGeometry; s: Stage }[] = []; /** was die genaue Prüfung zusätzlich braucht */ extra: ((p: Piles, g: THREE.BufferGeometry) => Steps) | null = null; /** War die letzte Antwort von `touches` gemessen oder nur angenommen? */ sure = true;
  private known(g: THREE.BufferGeometry, s: Stage, fine?: Fine): boolean { if (!this.patient || stageList(g, s)[1] <= LITTLE * 3) return true; const p = this.piles.get(g)?.[s]; if (p && (!fine?.ready || fine.ready(p))) return true; if (!this.rush.some((r) => r.g === g && r.s === s)) this.rush.push({ g, s }); return false; }
  constructor(private u: Pick<WorldUniforms, 'uWinA' | 'uWinB' | 'uMood'>) {}
  /** Häufchen der Dinge ringsum voraus bauen: Sonst entstünden sie alle in dem Augenblick, in dem das erste Fenster aufgeht */
  *readying(near: Near): Steps { for (const { geo, matrix } of near) if (geo.index) for (const s of stageInfo(geo) && geo.boundingBox!.max.y > TALL ? ALL : new Set<Stage>([0, stageNow(geo, matrix)])) { if (this.piles.get(geo)?.[s]) continue; yield* this.learn(geo, s); yield; } }
  private *learn(g: THREE.BufferGeometry, s: Stage): Steps { let p = this.piles.get(g)?.[s]; if (!p) { const made = yield* pileSteps(g, s); let l = this.piles.get(g); if (!l) this.piles.set(g, (l = [])); p = l[s] ??= made; } if (!s && this.extra) yield* this.extra(p, g); }
  /** Worauf schon ein Fenster wartet, zuerst */ private *hurry(): Steps { for (let r = this.rush[0]; r; r = this.rush[0]) { yield* this.learn(r.g, r.s); this.rush.shift(); yield; } }
  /** … im Spiel nebenher, sobald sich die Umgebung ändert; eine Stelle je Bild (core/turns.ts) */ ahead(near: Near) { if (near !== this.met) { this.met = near; this.job = this.readying(near); } if (!this.haste && this.rush.length) this.haste = this.hurry(); if ((this.haste || this.job) && turns.ask('sicht')) for (const end = performance.now() + AHEAD; performance.now() < end; ) if (this.haste) { if (this.haste.next().done) { this.haste = null; return; } } else if (!this.job || this.job.next().done) { this.job = null; return; } }
  private met: Near | null = null; private job: Steps | null = null; private haste: Steps | null = null;
  /** Vor den Dingen eines Bildes */ begin() { this.used.clear(); }
  private make(g: THREE.BufferGeometry, home?: Home): Cut {
    const geo = new THREE.BufferGeometry(); for (const [n, a] of Object.entries(home?.attributes ?? g.attributes)) geo.setAttribute(n, a); geo.boundingSphere = g.boundingSphere; geo.boundingBox = g.boundingBox; const big = (home?.first ?? 0) + g.attributes.position!.count > 65535, index = new THREE.BufferAttribute(frontPacked(big ? new Uint32Array(stageList(g, 0)[1]) : new Uint16Array(even(stageList(g, 0)[1]))), 1).setUsage(THREE.DynamicDrawUsage); geo.setIndex(index); geo.setDrawRange(0, 0);
    // Punkte gehören dem Modell: Hier geht nur die eigene Liste. Gibt das Modell seine Punkte frei, muss auch der Ausschnitt gehen, sonst zeigte er auf gelöschte Puffer
    const end = () => { g.removeEventListener('dispose', end); letGo(geo); geo.dispose(); const l = this.cuts.get(home ?? g); if (l) { l.splice(l.indexOf(cut), 1); if (!l.length) this.cuts.delete(home ?? g); } }, cut: Cut = { geo, index, on: new Uint8Array(Math.ceil(stageList(g, 0)[1] / 3 / PILE)), stage: -1, all: -1, end }; g.addEventListener('dispose', end); return cut;
  }
  /** Welche Häufchen reichen in ein Fenster? `each` bekommt Nummer und Antwort; true beendet die Suche. Läuft im Gefecht tausendfach je Bild, darum mit flachen Zahlen und ohne `Math.hypot` */
  private scan(g: THREE.BufferGeometry, matrix: THREE.Matrix4, cam: THREE.Camera, rim: number, stage: Stage, each: (i: number, on: boolean) => boolean | void, wind = 0) {
    const p = this.pile(g, stage), { balls, soft, sway } = p, e = MV.multiplyMatrices(cam.matrixWorldInverse, matrix).elements, w = matrix.elements, scale = matrix.getMaxScaleOnAxis(), storm = Math.max(1, this.u.uMood.value.w), wins = this.windows(), blow = wind || 4 * storm;
    const e0 = e[0]!, e1 = e[1]!, e2 = e[2]!, e4 = e[4]!, e5 = e[5]!, e6 = e[6]!, e8 = e[8]!, e9 = e[9]!, e10 = e[10]!, e12 = e[12]!, e13 = e[13]!, e14 = e[14]!, w0 = w[0]!, w1 = w[1]!, w2 = w[2]!, w4 = w[4]!, w5 = w[5]!, w6 = w[6]!, w8 = w[8]!, w9 = w[9]!, w10 = w[10]!, w12 = w[12]!, w13 = w[13]!, w14 = w[14]!;
    for (let i = 0; i < p.n; i++) {
      const o = i * 4, x = balls[o]!, y = balls[o + 1]!, z = balls[o + 2]!, r = (balls[o + 3]! + sway[i]! * storm) * scale + soft[i]! * blow + SLACK, d = -(e2 * x + e6 * y + e10 * z + e14); let on = d <= r * 1.5;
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
  touches(g: THREE.BufferGeometry, matrix: THREE.Matrix4, cam: THREE.Camera, /** ist es gerade aufgeschnitten? */ open = false, /** prüft Dreieck für Dreieck, was die Kugel nicht ausschließt */ fine?: Fine): boolean {
    this.sure = true; if (!g.index) return true; if (!this.known(g, 0, fine)) { this.sure = false; return true; } let hit = false; const rim = open ? KEEP : THIN, p = this.pile(g, 0), test = (i: number) => fine!.test(p, i, rim, WIN, this.wins);
    if (fine && fine.last >= 0 && fine.last < p.n && this.windows() && test(fine.last)) return true; /* meist trifft wieder dasselbe */
    this.scan(g, matrix, cam, rim, 0, (i, on) => { if (!on || (fine && !test(i))) return; if (fine) fine.last = i; return (hit = true); }, fine?.wind); return hit;
  }
  /** Der Teil des Modells, der die Kontur berühren kann; null = nichts davon */
  of(g: THREE.BufferGeometry, matrix: THREE.Matrix4, cam: THREE.Camera, /** seine Punkte im Stapel */ home?: Home): THREE.BufferGeometry | null {
    if (!g.index) return g; const stage = stageNow(g, matrix); const key = home ?? g, base = home?.first ?? 0; let l = this.cuts.get(key); if (!l) this.cuts.set(key, (l = [])); const k = this.used.get(key) ?? 0; this.used.set(key, k + 1); const cut = (l[k] ??= this.make(g, home));
    if (!this.known(g, stage)) { if (cut.stage !== -2 || cut.all !== stage) { cut.stage = -2; cut.all = stage; const [first, count] = stageList(g, stage), from = g.index.array, to = cut.index.array; for (let i = 0; i < count; i++) to[i] = from[first + i]! + base; this.sent(cut, count); } return cut.geo; }
    let changed = cut.stage !== stage, any = false; cut.stage = stage; if (changed) cut.on.fill(0);
    this.scan(g, matrix, cam, MASK, stage, (i, hit) => { const on = hit ? 1 : 0; if (on) any = true; if (cut.on[i] !== on) { cut.on[i] = on; changed = true; } });
    if (changed) { const { index: from, n: piles } = this.pile(g, stage), to = cut.index.array; let n = 0; for (let i = 0; i < piles; i++) if (cut.on[i]) for (let k = i * PILE * 3, end = Math.min(from.length, k + PILE * 3); k < end; k++) to[n++] = from[k]! + base; this.sent(cut, n); }
    return any ? cut.geo : null;
  }
  private sent({ geo, index }: Cut, n: number) { geo.setDrawRange(0, n); index.clearUpdateRanges(); index.addUpdateRange(0, n); index.needsUpdate = true; }
  /** Karte zu Ende */ clear() { this.met = this.job = this.haste = null; this.rush.length = 0; for (const l of [...this.cuts.values()]) for (const c of [...l]) c.end(); this.used.clear(); }
}
