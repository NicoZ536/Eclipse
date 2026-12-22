import * as THREE from 'three';

/**
 * Beantwortet, ob eine Figur aus Sicht der Kamera verdeckt ist. Jedes hohe Modell bekommt dafür einmalig ein grobes Raumgitter aus seinen
 * Dreiecken; Durchgänge und Lücken zwischen Ästen bleiben dadurch offen. Entscheidet nur über Auf und Zu, das Bild selbst rechnet der Shader.
 */
interface Grid { x: number; y: number; z: number; nx: number; ny: number; nz: number; cell: number; full: Uint8Array }
interface Item extends Shape { inv: THREE.Matrix4; box: THREE.Box3; /** Mitte und Halbmesser am Boden */ x: number; z: number; r: number; /** nur für Werkzeuge */ name: string; /** aus dem Stapel nehmen bzw. zurückgeben */ lift?: (out: boolean) => void }

const grids = new WeakMap<THREE.BufferGeometry, Grid>(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), O = new THREE.Vector3(), D = new THREE.Vector3(), HIT = new THREE.Vector3(), RAY = new THREE.Ray(), INV = new THREE.Matrix4(), BOX = new THREE.Box3(), BOX2 = new THREE.Box3();
const STEP = 0.2, /** ab hier zählt etwas als vor der Figur */ NEAR = 0.45, /** höchster Punkt, der noch geprüft wird */ TOP = 15, REACH = 18;

function gridOf(g: THREE.BufferGeometry): Grid {
  let q = grids.get(g); if (q) return q; if (!g.boundingBox) g.computeBoundingBox();
  const b = g.boundingBox!, sx = b.max.x - b.min.x, sy = b.max.y - b.min.y, sz = b.max.z - b.min.z, cell = Math.max(0.22, Math.max(sx, sy, sz) / 48), n = (s: number) => Math.max(1, Math.ceil(s / cell + 1e-6));
  q = { x: b.min.x, y: b.min.y, z: b.min.z, nx: n(sx), ny: n(sy), nz: n(sz), cell, full: new Uint8Array(n(sx) * n(sy) * n(sz)) }; grids.set(g, q);
  const p = g.attributes.position!, ix = g.index, count = ix ? ix.count : p.count, at = (v: number, lo: number, m: number) => Math.min(m - 1, Math.max(0, Math.floor((v - lo) / cell)));
  for (let i = 0; i + 2 < count; i += 3) {
    A.fromBufferAttribute(p, ix ? ix.getX(i) : i); B.fromBufferAttribute(p, ix ? ix.getX(i + 1) : i + 1); C.fromBufferAttribute(p, ix ? ix.getX(i + 2) : i + 2);
    const m = Math.max(1, Math.ceil(Math.sqrt(Math.max(A.distanceToSquared(B), B.distanceToSquared(C), C.distanceToSquared(A))) / (cell * 0.7)));
    for (let u = 0; u <= m; u++) for (let v = 0; v <= m - u; v++) { const a = u / m, c = v / m, w = 1 - a - c; q.full[at(A.x * w + B.x * a + C.x * c, q.x, q.nx) + q.nx * (at(A.y * w + B.y * a + C.y * c, q.y, q.ny) + q.ny * at(A.z * w + B.z * a + C.z * c, q.z, q.nz))] = 1; }
  }
  return q;
}
/** Strahl ab `from` (Weltmaß) durch das Gitter eines Modells */
function through(geo: THREE.BufferGeometry, inv: THREE.Matrix4, o: THREE.Vector3, d: THREE.Vector3, from: number, to: number): boolean {
  const g = gridOf(geo); O.copy(o).applyMatrix4(inv); D.copy(d).transformDirection(inv); const k = Math.hypot(inv.elements[0]! * d.x + inv.elements[4]! * d.y + inv.elements[8]! * d.z, inv.elements[1]! * d.x + inv.elements[5]! * d.y + inv.elements[9]! * d.z, inv.elements[2]! * d.x + inv.elements[6]! * d.y + inv.elements[10]! * d.z); D.multiplyScalar(k);
  for (let t = from; t <= to; t += STEP) { const x = Math.floor((O.x + D.x * t - g.x) / g.cell), y = Math.floor((O.y + D.y * t - g.y) / g.cell), z = Math.floor((O.z + D.z * t - g.z) / g.cell); if (x >= 0 && y >= 0 && z >= 0 && x < g.nx && y < g.ny && z < g.nz && g.full[x + g.nx * (y + g.ny * z)]) return true; }
  return false;
}

/** Modell in Weltlage, für die Kontur im Sichtfenster */
export interface Shape { geo: THREE.BufferGeometry; matrix: THREE.Matrix4 }

export class Occluders {
  private items: Item[] = []; private near: Item[] = []; private cand: Item[] = []; private live = new Map<THREE.Mesh, { z: number }>(); private shown = new Set<THREE.BufferGeometry>(); /** Halbmesser des zuletzt getroffenen Dings (0 = bewegtes Netz) */ hitR = 0; private fx = 1e9; private fz = 1e9;
  /** feststehendes Modell */ add(geo: THREE.BufferGeometry, m: THREE.Matrix4, name = '', lift?: Item['lift']) { if (!geo.boundingBox) geo.computeBoundingBox(); const box = geo.boundingBox!.clone().applyMatrix4(m); this.items.push({ geo, matrix: m.clone(), inv: m.clone().invert(), box, x: (box.min.x + box.max.x) / 2, z: (box.min.z + box.max.z) / 2, r: Math.hypot(box.max.x - box.min.x, box.max.z - box.min.z) / 2, name, lift }); this.fx = 1e9; }
  private lifted = new Set<Item>(); private pool: THREE.Mesh[] = [];
  /** Netze, die Dinge mit offenem Fenster einzeln zeichnen; der große Stapel bleibt dadurch frei von `discard` */ use(pool: THREE.Mesh[]) { this.pool = pool; }
  /** Was in den offenen Fenstern steht, wandert aus dem Stapel in einzelne Netze mit Fenstermaterial und danach zurück. */
  cut(shapes: readonly Shape[]) {
    const now = shapes.filter((s): s is Item => !!(s as Item).lift).slice(0, this.pool.length); if (!now.length && !this.lifted.size) return;
    for (const i of this.lifted) if (!now.includes(i)) { i.lift!(false); this.lifted.delete(i); } for (const i of now) if (!this.lifted.has(i)) { i.lift!(true); this.lifted.add(i); this.shown.add(i.geo); }
    this.pool.forEach((m, k) => { const i = now[k]; m.visible = !!i; if (i) { m.geometry = i.geo; m.matrixWorld = i.matrix; } });
  }
  /** Gitter vorab bauen: beim Laden, sonst ruckelt die erste Verdeckung */ prepare() { for (const i of this.items) gridOf(i.geo); }
  /** bewegtes Netz, Lage aus matrixWorld; solange es noch aus dem Boden wächst (grown.z < 1), verdeckt es nichts */ track(m: THREE.Mesh, grown = { z: 1 }) { gridOf(m.geometry); this.live.set(m, grown); }
  untrack(m: THREE.Mesh) { this.live.delete(m); }
  /** Auswahl um den Bildmittelpunkt nachführen */ focus(x: number, z: number) { if (Math.hypot(x - this.fx, z - this.fz) < 3) return; this.fx = x; this.fz = z; this.near = this.items.filter((i) => i.box.max.y > 0.6 && Math.abs(i.x - x) < 24 + i.r && Math.abs(i.z - z) < 24 + i.r); this.cand = this.near; }
  /** Vorauswahl für eine Figur: nur was im Streifen zwischen ihr und der Kamera steht. Gilt für blocked() und along() bis zum nächsten Aufruf. */
  aim(x: number, z: number, d: THREE.Vector3, wide: number) { const l = Math.hypot(d.x, d.z) || 1, ux = d.x / l, uz = d.z / l; this.cand = this.near.filter((i) => { const dx = i.x - x, dz = i.z - z, s = dx * ux + dz * uz, r = i.r + wide; return s > -r && s < r + 11 && Math.abs(dx * uz - dz * ux) < r; }); }
  /** Ist der Punkt o in Richtung der Kamera (d, normiert) verdeckt? */
  blocked(o: THREE.Vector3, d: THREE.Vector3): boolean {
    RAY.origin.copy(o); RAY.direction.copy(d); const to = Math.min(REACH, (TOP - o.y) / Math.max(0.2, d.y));
    const hit = (box: THREE.Box3, geo: THREE.BufferGeometry, inv: () => THREE.Matrix4) => { const inside = box.containsPoint(o); if (!inside && !RAY.intersectBox(box, HIT)) return false; const t0 = inside ? 0 : HIT.distanceTo(o); return t0 <= to && through(geo, inv(), o, d, Math.max(NEAR, t0), Math.min(to, t0 + 14)); };
    for (const i of this.cand) if (hit(i.box, i.geo, () => i.inv)) { this.hitR = i.r; return true; }
    this.hitR = 0;
    for (const [m, grown] of this.live) { if (grown.z < 1 || !m.visible || !m.parent?.visible) continue; const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); if (hit(BOX.copy(g.boundingBox!).applyMatrix4(m.matrixWorld), g, () => INV.copy(m.matrixWorld).invert())) return true; }
    return false;
  }
  /** Alles, was in der Nähe des Sehstrahls von o zur Kamera steht (höchstens `max`, in `out` angehängt) */
  along(o: THREE.Vector3, d: THREE.Vector3, wide: number, out: Shape[], max: number) {
    RAY.origin.copy(o); RAY.direction.copy(d); const meets = (box: THREE.Box3) => { BOX2.copy(box).expandByScalar(wide); return BOX2.containsPoint(o) || (!!RAY.intersectBox(BOX2, HIT) && HIT.distanceTo(o) < REACH); };
    for (const [m, grown] of this.live) if (out.length < max && grown.z >= 1 && m.visible && m.parent?.visible && !out.some((q) => q.matrix === m.matrixWorld)) { const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); if (meets(BOX.copy(g.boundingBox!).applyMatrix4(m.matrixWorld))) out.push({ geo: g, matrix: m.matrixWorld }); }
    for (const i of this.cand) if (out.length < max && !out.includes(i) && meets(i.box)) { out.push(i); this.shown.add(i.geo); }
  }
  /** Einzeln hochgeladene Netze der Kontur freigeben */ dispose() { for (const g of this.shown) g.dispose(); this.shown.clear(); this.items = []; this.near = []; this.cand = []; this.live.clear(); this.lifted.clear(); this.pool = []; }
}
