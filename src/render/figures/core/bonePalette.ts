/**
 * Gemeinsame Knochentextur aller Figuren. Mit einer Textur je Figur lädt Three.js zwanzigmal je Bild hoch, und zwar mitten im Zeichnen: Kachelnde
 * Grafikchips müssen den Durchgang dafür jedes Mal unterbrechen. Hier belegt jede Figur ein Stück derselben Textur, und ein Aufruf vor dem Bild genügt.
 * Wo ihr Stück beginnt, steht in einer sonst wirkungslosen Zahl der Matrix bindMatrixInverse (Zeile w, fällt beim Rechnen weg), so gilt es ohne eigene
 * Uniform auch im Schattendurchgang.
 */
import * as THREE from 'three';
import { uploadEarly } from '../../core/uploads';

/** Zahlen und Bildpunkte je Knochen: drei Zeilen einer Matrix, die vierte ist immer 0 0 0 1. Ein Viertel weniger Hochladen und Nachschlagen je Eckpunkt */ const BONE = 12, TEXELS = BONE / 4;
/** Knochen je Block, Blöcke je Zeile (Breite 2016 Bildpunkte), Zeilen */
const BLOCK = 16, PER_ROW = 42, ROWS = 4, BLOCKS = PER_ROW * ROWS, OFFSET = 3, STRIDE = BLOCK * BONE, LINE = PER_ROW * STRIDE;
const chunk = THREE.ShaderChunk as { skinning_pars_vertex: string }, READ = /int j = int\( i \) \* 4;([\s\S]*?)vec4 v4 = [^;]+;\s*return mat4\( v1, v2, v3, v4 \);/;
if (!READ.test(chunk.skinning_pars_vertex)) throw new Error('Knochentextur: Three.js liest Knochen anders als erwartet');
chunk.skinning_pars_vertex = chunk.skinning_pars_vertex.replace(READ, (_, rest: string) => `int j = ( int( i ) + int( bindMatrixInverse[ 0 ][ ${OFFSET} ] ) ) * ${TEXELS};${rest}return mat4( v1.x, v2.x, v3.x, 0.0, v1.y, v2.y, v3.y, 0.0, v1.z, v2.z, v3.z, 0.0, v1.w, v2.w, v3.w, 1.0 );`);

const boneTexture = (data: Float32Array<ArrayBuffer>, w: number, h: number) => { const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
const data = new Float32Array(LINE * ROWS), shared = boneTexture(data, LINE / 4, ROWS), used = new Uint8Array(BLOCKS);
/** die gemeinsame Textur und die Stelle der Matrix, an der der erste Knochen steht */ export const SHARED_BONES = shared, BONE_SLOT = OFFSET;
/** je Zeile die geänderten Blöcke lo..hi (hi = 0: keine) und die Meldung an Three.js */
const lo = new Uint8Array(ROWS), hi = new Uint8Array(ROWS), ranges = Array.from({ length: ROWS }, () => ({ start: 0, count: 0 })); let dirty = false;
/** Blöcke at..at+n einer Zeile haben sich geändert */
function change(at: number, n: number) { const r = (at / PER_ROW) | 0, a = at - r * PER_ROW; if (!hi[r] || a < lo[r]!) lo[r] = a; if (a + n > hi[r]!) hi[r] = a + n; dirty = true; }
/** Geändertes zum Hochladen anmelden. `whole`: Diese Grafikkarte kennt die Textur noch nicht, ein Ausschnitt genügt nicht. */
function mark(whole: boolean) {
  if (!dirty) return; dirty = false; shared.updateRanges.length = 0; shared.needsUpdate = true;
  for (let r = 0; r < ROWS; r++) { if (!hi[r]) continue; const q = ranges[r]!; q.start = r * LINE + lo[r]! * STRIDE; q.count = (hi[r]! - lo[r]!) * STRIDE; hi[r] = 0; if (!whole) shared.updateRanges.push(q); }
}
const upload = (gl: THREE.WebGLRenderer) => { mark(!(gl.properties?.get(shared) as { __webglInit?: boolean } | undefined)?.__webglInit); gl.initTexture(shared); };
/** Erste Lücke von n Blöcken innerhalb einer Zeile, sonst -1: Je weniger Zeilen belegt sind, desto weniger Aufrufe je Bild */
function gap(n: number): number { for (let r = 0; r < BLOCKS; r += PER_ROW) for (let k = r, run = 0; k < r + PER_ROW; k++) { run = used[k] ? 0 : run + 1; if (run === n) return k - n + 1; } return -1; }

/** Skelett ohne Szenenknoten: Matrizen liegen direkt im Modellraum, je Knochen zwölf Zahlen (drei Zeilen). */
export class FlatSkeleton extends THREE.Skeleton {
  /** erster Knochen in der gemeinsamen Textur */ readonly first: number = 0; private blocks: number; private own = false; private fresh = true;
  constructor(n: number) {
    super([], []); const need = (this.blocks = Math.ceil(n / BLOCK)), at = gap(need);
    if (at >= 0) { used.fill(1, at, at + need); this.first = at * BLOCK; this.boneMatrices = data.subarray(at * STRIDE, (at + need) * STRIDE); this.boneTexture = shared; this.boneMatrices.fill(0); change(at, need); } // Reste einer früheren Figur dürfen nicht aufblitzen
    else { const size = Math.ceil(Math.sqrt(n * TEXELS) / TEXELS) * TEXELS, m = new Float32Array(size * size * 4); this.own = true; this.boneMatrices = m; this.boneTexture = boneTexture(m, size, size); } // alles belegt: eigene Textur
  }
  /** Matrizen haben sich geändert */ touch() { if (this.own) this.fresh = true; else { change(this.first / BLOCK, this.blocks); uploadEarly(upload); } }
  /** ruft Three.js vor dem Zeichnen auf; meist ist dann schon hochgeladen */ override update() { if (!this.own) mark(true); else if (this.fresh) { this.fresh = false; this.boneTexture!.needsUpdate = true; } }
  override dispose() { if (this.own) return super.dispose(); if (!this.blocks) return; const at = this.first / BLOCK; used.fill(0, at, at + this.blocks); this.blocks = 0; }
}

/** Figurennetz am gemeinsamen Skelett: liegt genau auf seiner Wurzel, teilt deren Weltmatrix und muss darum nie neu gerechnet werden. */
export class FlatMesh extends THREE.SkinnedMesh {
  constructor(g: THREE.BufferGeometry, m: THREE.Material) { super(g, m); this.bindMode = THREE.DetachedBindMode; this.matrixAutoUpdate = this.matrixWorldAutoUpdate = false; }
  /** an Skelett und Wurzel einer Figur hängen */
  bindTo(skel: FlatSkeleton, root: THREE.Object3D, bound: THREE.Sphere) { this.skeleton = skel; this.bindMatrixInverse.elements[OFFSET] = skel.first; this.boundingSphere = bound; this.matrixWorld = root.matrixWorld; root.add(this); return this; }
  override updateMatrixWorld() { /* siehe oben */ }
}
