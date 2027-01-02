/**
 * Gemeinsame Knochentextur aller Figuren. Mit einer Textur je Figur lädt Three.js zwanzigmal je Bild hoch, und zwar mitten im Zeichnen: Kachelnde
 * Grafikchips müssen den Durchgang dafür jedes Mal unterbrechen. Hier belegt jede Figur ein Stück derselben Textur, und ein Aufruf vor dem Bild genügt.
 * Wo ihr Stück beginnt, steht in einer sonst wirkungslosen Zahl der Matrix bindMatrixInverse (Zeile w, fällt beim Rechnen weg), so gilt es ohne eigene
 * Uniform auch im Schattendurchgang.
 */
import * as THREE from 'three';
import { uploadEarly } from '../../core/uploads';
import { slim } from './slim';

/** Zahlen und Bildpunkte je Knochen: drei Zeilen einer Matrix, die vierte ist immer 0 0 0 1. Ein Viertel weniger Hochladen und Nachschlagen je Eckpunkt */ const BONE = 12, TEXELS = BONE / 4;
/** Knochen je Block, Blöcke je Zeile (Breite 2016 Bildpunkte), Zeilen */
const BLOCK = 16, PER_ROW = 42, ROWS = 4, BLOCKS = PER_ROW * ROWS, OFFSET = 3, STRIDE = BLOCK * BONE, LINE = PER_ROW * STRIDE;
/** Breite der gemeinsamen Textur in Knochen */ const WIDE = PER_ROW * BLOCK;
/**
 * Three.js holt je Eckpunkt vier ganze Matrizen, rechnet für jeden Knochen Spalte und Zeile mit zwei Ganzzahlteilungen aus und multipliziert Punkt und Normale einzeln durch.
 * Hier liegen die Knochen einer Figur immer in einer Zeile, und jede Matrix besteht aus drei Zeilen: Sie werden nach Gewicht gemischt, danach genügen je drei Skalarprodukte.
 * Mehr als die Hälfte der Punkte hängt starr an einem Knochen oder an zweien. Gewichte ohne Anteil holen nichts; das Ergebnis ist dasselbe.
 */
const chunk = THREE.ShaderChunk as Record<'skinning_pars_vertex' | 'skinbase_vertex' | 'skinnormal_vertex' | 'skinning_vertex', string>;
for (const [name, part] of [['skinning_pars_vertex', 'uniform highp sampler2D boneTexture;'], ['skinbase_vertex', 'mat4 boneMatX = getBoneMatrix( skinIndex.x );'], ['skinnormal_vertex', 'objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;'], ['skinning_vertex', 'transformed = ( bindMatrixInverse * skinned ).xyz;']] as const) if (!chunk[name].includes(part)) throw new Error(`Knochentextur: Three.js rechnet ${name} anders als erwartet`);
chunk.skinning_pars_vertex = /* glsl */ `
#ifdef USE_SKINNING
  uniform mat4 bindMatrixInverse; uniform highp sampler2D boneTexture;
  // Spalte und Zeile des ersten Knochens dieser Figur
  ivec2 firstBone() { int first = int( bindMatrixInverse[ 0 ][ ${OFFSET} ] ); return ivec2( ( first % ${WIDE} ) * ${TEXELS}, first / ${WIDE} ); }
  // drei Matrixzeilen des Knochens i, nach Gewicht w dazu
  void addBone( const in ivec2 at, const in float i, const in float w, inout vec4 a, inout vec4 b, inout vec4 c ) {
    int x = at.x + int( i ) * ${TEXELS}; a += texelFetch( boneTexture, ivec2( x, at.y ), 0 ) * w; b += texelFetch( boneTexture, ivec2( x + 1, at.y ), 0 ) * w; c += texelFetch( boneTexture, ivec2( x + 2, at.y ), 0 ) * w;
  }
#endif
`;
chunk.skinbase_vertex = /* glsl */ `
#ifdef USE_SKINNING
  vec4 boneRow0 = vec4( 0.0 ), boneRow1 = vec4( 0.0 ), boneRow2 = vec4( 0.0 );
  {
    ivec2 at = firstBone();
    addBone( at, skinIndex.x, skinWeight.x, boneRow0, boneRow1, boneRow2 );
    if ( skinWeight.y > 0.0 ) addBone( at, skinIndex.y, skinWeight.y, boneRow0, boneRow1, boneRow2 );
    if ( skinWeight.z > 0.0 ) addBone( at, skinIndex.z, skinWeight.z, boneRow0, boneRow1, boneRow2 );
    if ( skinWeight.w > 0.0 ) addBone( at, skinIndex.w, skinWeight.w, boneRow0, boneRow1, boneRow2 );
  }
#endif
`;
chunk.skinnormal_vertex = '\n#ifdef USE_SKINNING\n  objectNormal = vec3( dot( boneRow0.xyz, objectNormal ), dot( boneRow1.xyz, objectNormal ), dot( boneRow2.xyz, objectNormal ) );\n#endif\n';
chunk.skinning_vertex = '\n#ifdef USE_SKINNING\n  { vec4 at = vec4( transformed, 1.0 ); transformed = vec3( dot( boneRow0, at ), dot( boneRow1, at ), dot( boneRow2, at ) ); }\n#endif\n';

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
    else { const m = new Float32Array(n * BONE); this.own = true; this.boneMatrices = m; this.boneTexture = boneTexture(m, n * TEXELS, 1); } // alles belegt: eigene Textur, ebenfalls eine Zeile
  }
  /** Matrizen haben sich geändert */ touch() { if (this.own) { this.fresh = true; uploadEarly(this.early); } else { change(this.first / BLOCK, this.blocks); uploadEarly(upload); } }
  /** Auch eine eigene Textur geht vor dem Bild hinüber, nicht mitten im Durchgang */ private early = (gl: THREE.WebGLRenderer) => { if (!this.own || !this.blocks) return; this.update(); gl.initTexture(this.boneTexture!); };
  /** ruft Three.js vor dem Zeichnen auf; meist ist dann schon hochgeladen */ override update() { if (!this.own) mark(true); else if (this.fresh) { this.fresh = false; this.boneTexture!.needsUpdate = true; } }
  override dispose() { if (this.own) { this.blocks = 0; return super.dispose(); } if (!this.blocks) return; const at = this.first / BLOCK; used.fill(0, at, at + this.blocks); this.blocks = 0; }
}

/** Figurennetz am gemeinsamen Skelett: liegt genau auf seiner Wurzel, teilt deren Weltmatrix und muss darum nie neu gerechnet werden. */
export class FlatMesh extends THREE.SkinnedMesh {
  constructor(g: THREE.BufferGeometry, m: THREE.Material) { super(g, m); this.bindMode = THREE.DetachedBindMode; this.matrixAutoUpdate = this.matrixWorldAutoUpdate = false; }
  /** an Skelett und Wurzel einer Figur hängen */
  bindTo(skel: FlatSkeleton, root: THREE.Object3D, bound: THREE.Sphere) { this.skeleton = skel; this.bindMatrixInverse.elements[OFFSET] = skel.first; this.boundingSphere = bound; this.matrixWorld = root.matrixWorld; root.add(this); return this; }
  override updateMatrixWorld() { /* siehe oben */ }
}
/** Wer ein Netz trägt, zeichnet es im engen Format. Meist liegt es schon so vor; Zugeschnittenes aus Filmen und Editor kommt hier dazu. Als Zugriff am Prototyp, weil Three.js das Netz im eigenen Konstruktor setzt; als gewöhnliches Feld, weil Stellvertreter (core/shadowOrder.ts) es erben */
interface Wearer { worn?: THREE.BufferGeometry }
Object.defineProperty(FlatMesh.prototype, 'geometry', { configurable: true, enumerable: true, get(this: Wearer) { return this.worn; }, set(this: Wearer, g: THREE.BufferGeometry) { this.worn = slim(g); } });
