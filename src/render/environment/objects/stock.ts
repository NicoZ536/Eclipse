/**
 * Zeichnet die festen Teile aller Interaktionsobjekte in höchstens zwei Stapeln (niedrig / hoch), ihre Schatten in einem dritten, statt je Teil und Schatten einen Aufruf. Schatten bleiben ungekürzt: Neben diesen Dingen steht man. Die Modelle wählen ihre Feinheit wie alle Requisiten (geo/stages.ts). Nur ganze Wände werfen den groben Schatten der Mauern, zwischen denen sie stehen.
 * Die Objekte bleiben gewöhnliche Netze: Sie bewegen und verdecken sich wie bisher, nur gezeichnet werden sie hier. Ein Teil mit offenem Sichtfenster zeichnet sich so lange selbst.
 */
import * as THREE from 'three';
import { shadowOnly } from '../../core/shadowOnly';
import { shareFields, uploadBatch, uploadEarly } from '../../core/uploads';
import { worldView } from '../../core/size';
import { addGrades, stageInfo, stagePlan, type StagePlan } from '../../geo/stages';
import { propShadow, propTwin } from '../../props';
import { Sieve } from '../sieve';
import { ORDER, type EnvCtx } from '../types';
import { stockMaterial, TINTS, type Solid } from './materials';

export interface Part { mesh: THREE.Mesh; solid: Solid; /** Mauerstück unter Mauern: wirft deren groben Schatten */ wall?: boolean }
/** so viele Teile fasst ein Stapel; was darüber hinausgeht, zeichnet sich selbst */ const CAP = 320;
const SHADOW_MAT = shadowOnly(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), SHADOW_DEPTH = new THREE.MeshDepthMaterial(), NONE = new THREE.Matrix4().makeScale(0, 0, 0), K = new THREE.Vector4();

const shadeOf = (g: THREE.BufferGeometry, wall?: boolean) => (wall ? propShadow(g, 2) : propTwin(g));

/** Ein Stapel mit festen Plätzen */
class Shelf {
  readonly mesh: THREE.BatchedMesh; readonly sieve: Sieve; private ids = new Map<THREE.BufferGeometry, number>(); private used = 1; /** Lagen oder Zustände geändert */ dirty = true; private free: number[] = [];
  constructor(geos: Set<THREE.BufferGeometry>, mat: THREE.Material, cast: boolean, plan: StagePlan) {
    let nv = 0, ni = 0; for (const g of geos) { nv += g.attributes.position!.count; ni += g.index!.count; }
    const m = (this.mesh = new THREE.BatchedMesh(CAP, nv, ni, mat)); m.matrixAutoUpdate = false; for (const g of geos) this.ids.set(g, m.addGeometry(g)); shareFields(m, this.ids); if (!cast) for (const [g, id] of this.ids) { const i = stageInfo(g); if (i) this.grades.set(g, addGrades(m, id, i)); }
    // Platz 0 bleibt leer: So hat das Vorwärmen auch dann etwas zu zeichnen, wenn noch nichts im Bild steht
    this.sieve = new Sieve(m, CAP, cast); if (!cast) this.sieve.stages(worldView, plan); m.addInstance(0); m.setMatrixAt(0, NONE); this.sieve.add(0, 0); if (!cast) m.setColorAt(0, K.set(1, 0, 1, 1));
  }
  /** Listen der Detailstufen je Modell */ private grades = new Map<THREE.BufferGeometry, Int32Array>();
  has(g: THREE.BufferGeometry) { return this.ids.has(g); }
  /** Platz vergeben, -1 = voll */
  take(g: THREE.BufferGeometry, at: THREE.Matrix4): number { const { mesh } = this; let i = this.free.pop() ?? -1; if (i < 0) { if (this.used >= CAP) return -1; i = this.used++; mesh.addInstance(this.ids.get(g)!); } this.shape(i, g); mesh.setMatrixAt(i, at); this.sieve.add(i, this.ids.get(g)!); const own = this.grades.get(g); if (own) this.sieve.grade(i, stageInfo(g)!, own, true); this.sieve.reach(i, true); this.dirty = true; return i; }
  give(i: number) { this.sieve.reach(i, false); this.free.push(i); }
  shape(i: number, g: THREE.BufferGeometry) { this.mesh.setGeometryIdAt(i, this.ids.get(g)!); }
  move(i: number, g: THREE.BufferGeometry, at: THREE.Matrix4) { this.mesh.setMatrixAt(i, at); this.sieve.move(i, this.ids.get(g)!); this.dirty = true; }
  dispose() { this.mesh.removeFromParent(); this.mesh.dispose(); }
}
interface Slot { part: Part; casts: boolean; /** Modell beim letzten Bild */ of: THREE.BufferGeometry | null; /** sein Schattenmodell */ shade: THREE.BufferGeometry; /** Plätze, -1 = keiner */ at: number; dark: number; /** Schimmerfarbe und ihre Nummer im Stapel */ hi: THREE.Color; hue: number; /** gespiegelt: zeichnet sich selbst, im Stapel stünden seine Flächen verkehrt */ odd: boolean; m: Float64Array; k: Float64Array }

export class Stock {
  private slots = new Map<Part, Slot>(); private geos = { low: new Set<THREE.BufferGeometry>(), tall: new Set<THREE.BufferGeometry>(), dark: new Set<THREE.BufferGeometry>() }; private shelves: { low?: Shelf; tall?: Shelf; dark?: Shelf } = {}; private mats: THREE.Material[] = []; private hues: number[] = []; private tints = Array.from({ length: TINTS }, () => new THREE.Vector3()); private eye: THREE.Camera | null = null;
  constructor(private ctx: EnvCtx, private root: THREE.Object3D) { }
  /** Beim Laden: Modelle merken, die auf dieser Karte vorkommen */
  learn(parts: Part[], spare: THREE.BufferGeometry[]) {
    const note = (g: THREE.BufferGeometry, tall: boolean, casts: boolean, wall?: boolean) => { if (!g.index?.count) return; this.geos[tall ? 'tall' : 'low'].add(g); if (casts) { const s = shadeOf(g, wall); if (s.index!.count) this.geos.dark.add(s); } };
    for (const { mesh, solid, wall } of parts) note(mesh.geometry, !!solid.window, mesh.castShadow, wall); const first = parts[0]; if (first) for (const g of spare) note(g, !!first.solid.window, first.mesh.castShadow);
  }
  /** Nach dem letzten `learn`: Stapel anlegen */
  open() {
    for (const kind of ['low', 'tall', 'dark'] as const) {
      const g = this.geos[kind]; if (!g.size) continue; const cast = kind === 'dark'; let mat: THREE.Material = SHADOW_MAT; if (!cast) this.mats.push((mat = stockMaterial(this.ctx, kind === 'tall', this.tints)));
      const s = (this.shelves[kind] = new Shelf(g, mat, cast, stagePlan(this.ctx.q.tier))); if (cast) { s.mesh.castShadow = true; s.mesh.customDepthMaterial = SHADOW_DEPTH; } else { s.mesh.receiveShadow = true; s.mesh.renderOrder = ORDER[kind]; } this.root.add(s.mesh);
    }
  }
  add(parts: Part[]) { for (const part of parts) { const { mesh } = part, casts = mesh.castShadow; this.slots.set(part, { part, casts, of: null, shade: mesh.geometry, at: -1, dark: -1, hi: new THREE.Color(NaN, 0, 0), hue: -1, odd: false, m: new Float64Array(16), k: new Float64Array(4) }); } }
  remove(parts: Part[]) { for (const p of parts) { const s = this.slots.get(p); if (s) { this.drop(s); this.slots.delete(p); } } }
  private drop(s: Slot) { const { shelves } = this, tall = !!s.part.solid.window; if (s.at >= 0) shelves[tall ? 'tall' : 'low']!.give(s.at); if (s.dark >= 0) shelves.dark!.give(s.dark); s.at = s.dark = -1; }
  private hue(c: THREE.Color): number { const h = c.getHex(); let i = this.hues.indexOf(h); if (i < 0 && this.hues.length < TINTS) { i = this.hues.push(h) - 1; this.tints[i]!.set(c.r, c.g, c.b); } return i; }
  /** Nach dem Bewegen der Objekte: Lage und Zustand jedes Teils übernehmen. Was kein Platz im Stapel hat, zeichnet sein Netz wie gehabt selbst. */
  pull(cam: THREE.Camera) {
    this.eye = cam; const { shelves } = this;
    for (const s of this.slots.values()) {
      const { mesh, solid } = s.part, tall = !!solid.window, shelf = shelves[tall ? 'tall' : 'low']; let seen = mesh.visible; for (let o = mesh.parent; seen && o && o !== this.root; o = o.parent) seen = o.visible;
      if (!seen) { if (s.at >= 0 || s.dark >= 0) this.drop(s); continue; }
      const g = mesh.geometry, e = mesh.matrixWorld.elements; let fresh = false; if (s.of !== g) { this.drop(s); s.of = g; if (s.casts && g.index?.count) s.shade = shadeOf(g, s.part.wall); fresh = true; }
      let moved = fresh; for (let i = 0; i < 16; i++) if (s.m[i] !== e[i]) { s.m[i] = e[i]!; moved = true; } if (moved) s.odd = mesh.matrixWorld.determinant() < 0;
      /* der Farbwert läuft durch drei Potenzen: nur bei neuer Farbe nachschlagen */ if (!s.hi.equals(solid.hi)) { s.hi.copy(solid.hi); s.hue = this.hue(solid.hi); }
      const own = s.hue < 0 || !shelf?.has(g) || mesh.material !== solid.mat || s.odd;
      if (own && s.at >= 0) { shelf!.give(s.at); s.at = -1; } else if (!own) { if (s.at < 0) { if ((s.at = shelf!.take(g, mesh.matrixWorld)) >= 0) s.k[0] = NaN; } else if (moved) shelf!.move(s.at, g, mesh.matrixWorld); }
      if (s.casts) { const d = shelves.dark; if (d?.has(s.shade)) { if (s.dark < 0) s.dark = d.take(s.shade, mesh.matrixWorld); else if (moved) d.move(s.dark, s.shade, mesh.matrixWorld); } mesh.castShadow = s.dark < 0; }
      if (s.at < 0) { mesh.layers.enable(0); continue; } mesh.layers.disable(0);
      const { x, y, z, w } = solid.k, tint = s.hue * 2 + Math.min(1, Math.max(0, y)), k = s.k; if (k[0] !== x || k[1] !== tint || k[2] !== z || k[3] !== w) { k[0] = x; k[1] = tint; k[2] = z; k[3] = w; shelf!.mesh.setColorAt(s.at, K.set(x, tint, z, w)); shelf!.dirty = true; }
    }
    uploadEarly(this.early);
  }
  private early = (gl: THREE.WebGLRenderer) => { const { low, tall, dark } = this.shelves; if (!this.eye) return; for (const s of [low, tall]) if (s && (s.sieve.early(gl, this.eye) || s.dirty)) { uploadBatch(gl, s.mesh); s.dirty = false; } if (dark?.dirty) { uploadBatch(gl, dark.mesh); dark.dirty = false; } };
  /** nur für Tests und Werkzeuge */ get stat() { let single = 0, batched = 0, dark = 0; for (const s of this.slots.values()) { if (s.at >= 0) batched++; else if (s.part.mesh.visible) single++; if (s.dark >= 0) dark++; } return { batched, single, dark }; }
  dispose() { this.eye = null; for (const s of Object.values(this.shelves)) s?.dispose(); for (const m of this.mats) m.dispose(); this.slots.clear(); this.shelves = {}; }
}
