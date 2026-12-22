/**
 * Gemeinsame Knochentextur aller Figuren. Mit einer Textur je Figur lädt Three.js zwanzigmal je Bild hoch, und zwar mitten im Zeichnen: Kachelnde
 * Grafikchips müssen den Durchgang dafür jedes Mal unterbrechen. Hier belegt jede Figur ein Stück derselben Textur, und ein Aufruf vor dem Bild genügt.
 * Wo ihr Stück beginnt, steht in einer sonst wirkungslosen Zahl der Matrix bindMatrixInverse (Zeile w, fällt beim Rechnen weg), so gilt es ohne eigene
 * Uniform auch im Schattendurchgang.
 */
import * as THREE from 'three';
import { uploadEarly } from '../../core/uploads';

/** Knochen je Zeile (Breite 2048 Texel), Zeilen, Knochen je Block */
const ROW = 512, ROWS = 4, BLOCK = 16, BLOCKS = (ROW * ROWS) / BLOCK, OFFSET = 3;
const LOOKUP = 'int j = int( i ) * 4;', chunk = THREE.ShaderChunk as { skinning_pars_vertex: string };
const SHIFTED = `int j = ( int( i ) + int( bindMatrixInverse[ 0 ][ ${OFFSET} ] ) ) * 4;`;
chunk.skinning_pars_vertex = chunk.skinning_pars_vertex.replace(LOOKUP, SHIFTED); if (!chunk.skinning_pars_vertex.includes(SHIFTED)) throw new Error('Knochentextur: Three.js liest Knochen anders als erwartet');

const boneTexture = (data: Float32Array<ArrayBuffer>, w: number, h: number) => { const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; return t; };
const data = new Float32Array(ROW * ROWS * 16), shared = boneTexture(data, ROW * 4, ROWS), used = new Uint8Array(BLOCKS), ranges = Array.from({ length: ROWS }, () => ({ start: 0, count: 0 })); let top = 0, dirty = false;
/** Belegte Zeilen zum Hochladen anmelden */
function mark() { if (!dirty) return; dirty = false; shared.updateRanges.length = 0; for (let r = 0, left = top * BLOCK * 16; left > 0; r++, left -= ROW * 16) { const q = ranges[r]!; q.start = r * ROW * 16; q.count = Math.min(left, ROW * 16); shared.updateRanges.push(q); } shared.needsUpdate = true; }
const upload = (gl: THREE.WebGLRenderer) => { mark(); gl.initTexture(shared); };

/** Skelett ohne Szenenknoten: Matrizen liegen direkt im Modellraum. */
export class FlatSkeleton extends THREE.Skeleton {
  /** erster Knochen in der gemeinsamen Textur */ readonly first: number = 0; private blocks: number; private own = false; private fresh = true;
  constructor(n: number) {
    super([], []); const need = (this.blocks = Math.ceil(n / BLOCK)); let at = 0; for (let run = 0; at < BLOCKS && run < need; at++) run = used[at] ? 0 : run + 1; at -= need;
    if (at >= 0 && !used.subarray(at, at + need).includes(1)) { used.fill(1, at, at + need); top = Math.max(top, at + need); this.first = at * BLOCK; this.boneMatrices = data.subarray(this.first * 16, (this.first + need * BLOCK) * 16); this.boneTexture = shared; this.boneMatrices.fill(0); dirty = true; } // Reste einer früheren Figur dürfen nicht aufblitzen
    else { const size = Math.max(4, Math.ceil(Math.sqrt(n * 4) / 4) * 4), m = new Float32Array(size * size * 4); this.own = true; this.boneMatrices = m; this.boneTexture = boneTexture(m, size, size); } // alles belegt: eigene Textur
  }
  /** Matrizen haben sich geändert */ touch() { if (this.own) this.fresh = true; else { dirty = true; uploadEarly(upload); } }
  /** ruft Three.js vor dem Zeichnen auf */ override update() { if (!this.own) mark(); else if (this.fresh) { this.fresh = false; this.boneTexture!.needsUpdate = true; } }
  override dispose() { if (this.own) return super.dispose(); if (!this.blocks) return; const at = this.first / BLOCK; used.fill(0, at, at + this.blocks); this.blocks = 0; while (top > 0 && !used[top - 1]) top--; }
}

/** Figurennetz am gemeinsamen Skelett: liegt genau auf seiner Wurzel, teilt deren Weltmatrix und muss darum nie neu gerechnet werden. */
export class FlatMesh extends THREE.SkinnedMesh {
  constructor(g: THREE.BufferGeometry, m: THREE.Material) { super(g, m); this.bindMode = THREE.DetachedBindMode; this.matrixAutoUpdate = this.matrixWorldAutoUpdate = false; }
  /** an Skelett und Wurzel einer Figur hängen */
  bindTo(skel: FlatSkeleton, root: THREE.Object3D, bound: THREE.Sphere) { this.skeleton = skel; this.bindMatrixInverse.elements[OFFSET] = skel.first; this.boundingSphere = bound; this.matrixWorld = root.matrixWorld; root.add(this); return this; }
  override updateMatrixWorld() { /* siehe oben */ }
}
