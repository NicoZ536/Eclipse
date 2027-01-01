import * as THREE from 'three';
import { stageInfo } from '../geo/stages';
import { tablesOf, type Grid } from '../geo/tables';
import type { WorldUniforms } from '../core/world';
import { Fronts } from './frontFirst';
import { Reach } from './sightReach';

/**
 * Beantwortet, ob eine Figur aus Sicht der Kamera verdeckt ist. Jedes hohe Modell bekommt dafür einmalig ein grobes Raumgitter aus seinen
 * Dreiecken; Durchgänge und Lücken zwischen Ästen bleiben dadurch offen. Entscheidet nur über Auf und Zu, das Bild selbst rechnet der Shader.
 */
interface Item extends Shape { inv: THREE.Matrix4; box: THREE.Box3; /** Mitte und Halbmesser am Boden */ x: number; z: number; r: number; /** nur für Werkzeuge */ name: string; /** aus dem Stapel nehmen bzw. zurückgeben */ lift?: (out: boolean) => void }
/** bewegtes Netz: Wuchs und Wechsel auf das Material mit Fenster */
interface Live extends Shape { mesh: THREE.Mesh; grown: { z: number }; window?: (open: boolean) => void; /** hat gerade das Fenstermaterial */ open: boolean }

const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), O = new THREE.Vector3(), D = new THREE.Vector3(), HIT = new THREE.Vector3(), RAY = new THREE.Ray(), ROOM = new THREE.Box3(), INV = new THREE.Matrix4(), BOX = new THREE.Box3(), /** x, y und z von bis */ SPAN = new Float64Array(6);
const STEP = 0.2, /** ab hier zählt etwas als vor der Figur */ NEAR = 0.45, /** höchster Punkt, der noch geprüft wird */ TOP = 15, REACH = 18;

export function gridOf(g: THREE.BufferGeometry): Grid {
  const own = tablesOf(g); if (own.grid) return own.grid; if (!g.boundingBox) g.computeBoundingBox();
  const b = g.boundingBox!, sx = b.max.x - b.min.x, sy = b.max.y - b.min.y, sz = b.max.z - b.min.z, cell = Math.max(0.22, Math.max(sx, sy, sz) / 48), n = (s: number) => Math.max(1, Math.ceil(s / cell + 1e-6));
  const q: Grid = { x: b.min.x, y: b.min.y, z: b.min.z, nx: n(sx), ny: n(sy), nz: n(sz), cell, full: new Uint8Array(n(sx) * n(sy) * n(sz)) }; own.grid = q;
  const p = g.attributes.position!, ix = g.index, count = stageInfo(g)?.count[0] /* bei Detailstufen die feinste Liste */ ?? (ix ? ix.count : p.count), at = (v: number, lo: number, m: number) => Math.min(m - 1, Math.max(0, Math.floor((v - lo) / cell)));
  for (let i = 0; i + 2 < count; i += 3) {
    A.fromBufferAttribute(p, ix ? ix.getX(i) : i); B.fromBufferAttribute(p, ix ? ix.getX(i + 1) : i + 1); C.fromBufferAttribute(p, ix ? ix.getX(i + 2) : i + 2);
    const m = Math.max(1, Math.ceil(Math.sqrt(Math.max(A.distanceToSquared(B), B.distanceToSquared(C), C.distanceToSquared(A))) / (cell * 0.7)));
    for (let u = 0; u <= m; u++) for (let v = 0; v <= m - u; v++) { const a = u / m, c = v / m, w = 1 - a - c; q.full[at(A.x * w + B.x * a + C.x * c, q.x, q.nx) + q.nx * (at(A.y * w + B.y * a + C.y * c, q.y, q.ny) + q.ny * at(A.z * w + B.z * a + C.z * c, q.z, q.nz))] = 1; }
  }
  return q;
}
/** Strahl ab `from` (Weltmaß) durch das Gitter eines Modells */
function through(geo: THREE.BufferGeometry, inv: THREE.Matrix4, o: THREE.Vector3, d: THREE.Vector3, from: number, to: number): boolean {
  const g = gridOf(geo), e = inv.elements; O.copy(o).applyMatrix4(inv); D.copy(d).transformDirection(inv); const kx = e[0]! * d.x + e[4]! * d.y + e[8]! * d.z, ky = e[1]! * d.x + e[5]! * d.y + e[9]! * d.z, kz = e[2]! * d.x + e[6]! * d.y + e[10]! * d.z, k = Math.sqrt(kx * kx + ky * ky + kz * kz); D.multiplyScalar(k);
  for (let t = from; t <= to; t += STEP) { const x = Math.floor((O.x + D.x * t - g.x) / g.cell), y = Math.floor((O.y + D.y * t - g.y) / g.cell), z = Math.floor((O.z + D.z * t - g.z) / g.cell); if (x >= 0 && y >= 0 && z >= 0 && x < g.nx && y < g.ny && z < g.nz && g.full[x + g.nx * (y + g.ny * z)]) return true; }
  return false;
}

/** Modell in Weltlage, für die Kontur im Sichtfenster */
export interface Shape { geo: THREE.BufferGeometry; matrix: THREE.Matrix4 }

export class Occluders {
  private items: Item[] = []; private near: Item[] = []; private cand: Item[] = []; private live: Live[] = []; private shown = new Set<THREE.BufferGeometry>(); /** Halbmesser des zuletzt getroffenen Dings (0 = bewegtes Netz) */ hitR = 0; private fx = 1e9; private fz = 1e9;
  /** feststehendes Modell */ add(geo: THREE.BufferGeometry, m: THREE.Matrix4, name = '', lift?: Item['lift']) { if (!geo.boundingBox) geo.computeBoundingBox(); const box = geo.boundingBox!.clone().applyMatrix4(m); this.items.push({ geo, matrix: m.clone(), inv: m.clone().invert(), box, x: (box.min.x + box.max.x) / 2, z: (box.min.z + box.max.z) / 2, r: Math.hypot(box.max.x - box.min.x, box.max.z - box.min.z) / 2, name, lift }); this.fx = 1e9; }
  private lifted: Item[] = []; private now: Item[] = []; private pool: THREE.Mesh[] = []; private fronts = new Fronts<Item>();
  /** Netze, die Dinge mit offenem Fenster einzeln zeichnen; der große Stapel bleibt dadurch frei von `discard` */ use(pool: THREE.Mesh[]) { this.pool = pool; }
  /** Prüfung Dreieck für Dreieck; hier, weil der Titel sie nicht braucht */ private reach = new Reach(); fine(u: WorldUniforms, cam: THREE.Camera, s: Shape) { return this.reach.aim(u, cam, s, 'mesh' in s); }
  /** gerade mit Fenstermaterial gezeichnet */ isCut(s: Shape) { return this.lifted.includes(s as Item) || (s as Live).open === true; }
  /** Was in den offenen Fenstern steht, wandert aus dem Stapel in einzelne Netze mit Fenstermaterial und danach zurück; bewegte Netze wechseln nur das Material. */
  cut(shapes: readonly Shape[], cam: THREE.Camera) {
    for (const l of this.live) { const open = shapes.includes(l); if (l.window && open !== l.open) { l.open = open; l.window(open); } }
    const { now, lifted, pool } = this; now.length = 0; for (const s of shapes) if ((s as Item).lift && now.length < pool.length) now.push(s as Item); if (!now.length && !lifted.length) return;
    let n = 0; for (const i of lifted) if (now.includes(i)) lifted[n++] = i; else i.lift!(false); lifted.length = n; for (const i of now) if (!lifted.includes(i)) { i.lift!(true); lifted.push(i); this.shown.add(i.geo); }
    for (let k = 0; k < pool.length; k++) { const m = pool[k]!, i = now[k]; m.visible = !!i; if (i) { m.geometry = this.fronts.of(i, now, cam); m.matrixWorld = i.matrix; } }
  }
  /** Gitter vorab bauen: beim Laden, sonst ruckelt die erste Verdeckung */ prepare() { for (const i of this.items) gridOf(i.geo); }
  /** bewegtes Netz, Lage aus matrixWorld; solange es noch aus dem Boden wächst (grown.z < 1), verdeckt es nichts. `window` meldet, ob ein Fenster in ihm offen steht. */
  track(mesh: THREE.Mesh, grown = { z: 1 }, window?: Live['window']) { gridOf(mesh.geometry); this.untrack(mesh); this.live.push({ mesh, geo: mesh.geometry, matrix: mesh.matrixWorld, grown, window, open: false }); }
  untrack(mesh: THREE.Mesh) { const i = this.live.findIndex((l) => l.mesh === mesh); if (i >= 0) this.live.splice(i, 1); }
  /** Alles Feststehende ringsum; eine neue Liste, sobald der Ort wechselt */ get around(): readonly Shape[] { return this.near; } /** … und alles Bewegte */ get moving(): readonly Shape[] { return this.live; }
  /** Auswahl um den Bildmittelpunkt nachführen */ focus(x: number, z: number) { if (Math.hypot(x - this.fx, z - this.fz) < 3) return; this.fx = x; this.fz = z; this.near = this.items.filter((i) => i.box.max.y > 0.6 && Math.abs(i.x - x) < 24 + i.r && Math.abs(i.z - z) < 24 + i.r); this.cand.length = 0; for (const i of this.near) this.cand.push(i); }
  /** Vorauswahl für eine Figur: nur was im Streifen zwischen ihr und der Kamera steht. Gilt für blocked() und along() bis zum nächsten Aufruf. */
  aim(x: number, z: number, d: THREE.Vector3, wide: number) { const { near, cand } = this, l = Math.sqrt(d.x * d.x + d.z * d.z) || 1, ux = d.x / l, uz = d.z / l; cand.length = 0; for (const i of near) { const dx = i.x - x, dz = i.z - z, s = dx * ux + dz * uz, r = i.r + wide; if (s > -r && s < r + 11 && Math.abs(dx * uz - dz * ux) < r) cand.push(i); } }
  /** Hülle eines bewegten Netzes im Weltraum, null solange es nichts verdeckt; mit `rising` zählt es schon im Wachsen */
  private boxOf(l: Live, rising = false): THREE.Box3 | null { const m = l.mesh; if ((l.grown.z < 1 && !rising) || !m.visible || !m.parent?.visible) return null; const g = (l.geo = m.geometry); l.matrix = m.matrixWorld; if (!g.boundingBox) g.computeBoundingBox(); return BOX.copy(g.boundingBox!).applyMatrix4(l.matrix); }
  /** Trifft der Sehstrahl RAY die Hülle vor `to`? Liefert den Eintritt, -1 = nein */
  private enter(box: THREE.Box3, o: THREE.Vector3, to: number): number { if (box.containsPoint(o)) return 0; if (!RAY.intersectBox(box, HIT)) return -1; const t = HIT.distanceTo(o); return t <= to ? t : -1; }
  /** Ist der Punkt o in Richtung der Kamera (d, normiert) verdeckt? */
  blocked(o: THREE.Vector3, d: THREE.Vector3): boolean {
    RAY.origin.copy(o); RAY.direction.copy(d); const to = Math.min(REACH, (TOP - o.y) / Math.max(0.2, d.y)); this.span(o, d);
    for (const i of this.cand) { if (this.beside(i.box, 0)) continue; const t = this.enter(i.box, o, to); if (t >= 0 && through(i.geo, i.inv, o, d, Math.max(NEAR, t), Math.min(to, t + 14))) { this.hitR = i.r; return true; } }
    this.hitR = 0;
    for (const l of this.live) { const box = this.boxOf(l); if (!box) continue; const t = this.enter(box, o, to); if (t >= 0 && through(l.geo, INV.copy(l.matrix).invert(), o, d, Math.max(NEAR, t), Math.min(to, t + 14))) return true; }
    return false;
  }
  /** Hülle des Sehstrahls bis REACH, mit Luft: Was sie nicht berührt, trifft er sicher nicht. Sechs Vergleiche statt eines Schnitts, und fast alles scheidet hier schon aus */
  private span(o: THREE.Vector3, d: THREE.Vector3) { const s = SPAN, x = o.x + d.x * REACH, y = o.y + d.y * REACH, z = o.z + d.z * REACH; s[0] = Math.min(o.x, x) - 0.01; s[1] = Math.max(o.x, x) + 0.01; s[2] = Math.min(o.y, y) - 0.01; s[3] = Math.max(o.y, y) + 0.01; s[4] = Math.min(o.z, z) - 0.01; s[5] = Math.max(o.z, z) + 0.01; }
  private beside({ min, max }: THREE.Box3, wide: number) { const s = SPAN; return max.x + wide < s[0]! || min.x - wide > s[1]! || max.z + wide < s[4]! || min.z - wide > s[5]! || max.y + wide < s[2]! || min.y - wide > s[3]!; }
  private meets(box: THREE.Box3, o: THREE.Vector3, wide: number) { if (this.beside(box, wide)) return false; ROOM.copy(box).expandByScalar(wide); return ROOM.containsPoint(o) || (!!RAY.intersectBox(ROOM, HIT) && HIT.distanceTo(o) < REACH); }
  /** Alles, was in der Nähe des Sehstrahls von o zur Kamera steht (höchstens `max`, in `out` angehängt). Mit `cuts` für den Materialwechsel: bewegte Netze dann reichlich, auch wachsende, damit ihnen nie das Fenster fehlt */
  along(o: THREE.Vector3, d: THREE.Vector3, wide: number, out: Shape[], max: number, cuts = false) {
    RAY.origin.copy(o); RAY.direction.copy(d); this.span(o, d);
    for (const l of this.live) { if ((out.length >= max && !cuts) || out.includes(l)) continue; const box = this.boxOf(l, cuts); if (box && this.meets(box, o, cuts ? wide * 1.4 + 1 : wide)) out.push(l); }
    for (const i of this.cand) if (out.length < max && !out.includes(i) && this.meets(i.box, o, wide)) { out.push(i); this.shown.add(i.geo); }
  }
  /** Einzeln hochgeladene Netze der Kontur freigeben */ dispose() { this.fronts.dispose(); for (const g of this.shown) g.dispose(); this.shown.clear(); this.items = []; this.near = []; this.cand = []; this.live = []; this.lifted = []; this.now = []; this.pool = []; }
}
