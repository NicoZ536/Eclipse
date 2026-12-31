/**
 * Schatten gleicher Gegner in einem Aufruf. Ein Rudel besteht aus wenigen Arten, doch jede Figur zeichnete ihren Schatten einzeln: 25 von rund 100 Aufrufen eines Gefechts.
 * Die Knochen aller Figuren liegen ohnehin in einer Textur (bonePalette.ts), je Exemplar fehlen nur Lage und erster Knochen. Beides steht hier in einer kleinen Textur.
 * Gerechnet wird wie beim Einzelnen (Lampe mal Figur auf dem Hauptprozessor), der Schatten bleibt Punkt für Punkt derselbe.
 */
import * as THREE from 'three';
import { shadowOnly } from '../../core/shadowOnly';
import { BONE_SLOT, SHARED_BONES } from './bonePalette';

/** So viele Arten zugleich, so viele Figuren je Art; was darüber hinausgeht, zeichnet sich einzeln */ const KINDS = 8, MOST = 32, /** Zahlen je Figur und je Art */ EACH = 16, ROW = MOST * EACH;
/** Lagen aller Rudel, je Art eine Zeile, je Figur vier Bildpunkte. Als Textur geht sie vor dem Durchgang hinüber; Felder je Instanz lüde Three.js erst mittendrin hoch, und kachelnde Grafikchips müssten ihn dafür unterbrechen. */
const places = new Float32Array(KINDS * ROW), PLACES = new THREE.DataTexture(places, ROW / 4, KINDS, THREE.RGBAFormat, THREE.FloatType);
const MAT = shadowOnly(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, shadowSide: THREE.DoubleSide })), DEPTH = new THREE.MeshDepthMaterial(), SKIN = THREE.ShaderChunk.skinning_pars_vertex, FIRST = `bindMatrixInverse[ 0 ][ ${BONE_SLOT} ]`;
if (!SKIN.includes(FIRST)) throw new Error('Rudelschatten: Knochentextur liest den ersten Knochen anders als erwartet');
DEPTH.onBeforeCompile = (s) => {
  s.uniforms.places = { value: PLACES };
  s.vertexShader = `uniform highp sampler2D places;\n#define PLACE( k ) texelFetch( places, ivec2( gl_InstanceID * 4 + k, int( ${FIRST} ) ), 0 )\n` + s.vertexShader
    .replace('#include <skinning_pars_vertex>', SKIN.replace(FIRST, 'PLACE( 0 ).w')).replace('#include <project_vertex>', 'vec4 mvPosition = mat4( vec4( PLACE( 0 ).xyz, 0.0 ), PLACE( 1 ), PLACE( 2 ), PLACE( 3 ) ) * vec4( transformed, 1.0 ); gl_Position = projectionMatrix * mvPosition;');
};
DEPTH.customProgramCacheKey = () => 'rudel';
/** Vertreter zum Vorwärmen: ein Dreieck am ersten Knochen, Felder wie bei den Figuren (Knochennummern in Bytes, siehe geo/primer.ts) */
const SAMPLE = new THREE.BufferGeometry(); { const f = (n: number, size: number, one = false) => new THREE.BufferAttribute(new Float32Array(n * size).map((_, i) => (one && i % size === 0 ? 1 : 0)), size); SAMPLE.setAttribute('position', f(3, 3)); SAMPLE.setAttribute('normal', f(3, 3)); SAMPLE.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(12), 4)); SAMPLE.setAttribute('skinWeight', f(3, 4, true)); SAMPLE.setIndex([0, 1, 2]); }
/** Skelett, das nur auf die gemeinsame Textur zeigt; hochgeladen wird sie von den Figuren */
class Bones extends THREE.Skeleton { constructor() { super([], []); this.boneTexture = SHARED_BONES; } override update() {} }
const bones = new Bones(), /** Three.js verlangt je Instanz eine Matrix; hier liest sie niemand */ UNUSED = new THREE.InstancedBufferAttribute(new Float32Array(16), 16);

/** Netz mit Knochen, mehrfach gezeichnet */
class HerdMesh extends THREE.SkinnedMesh {
  readonly isInstancedMesh = true; readonly instanceMatrix = UNUSED; readonly instanceColor = null; readonly morphTexture = null; count = 0; /** Art, die es zuletzt trug: Bei ihr bleibt es, sonst legte Three.js immer neue Zeichenzustände an */ last: THREE.BufferGeometry | null = null;
  constructor(/** Zeile in `places` */ readonly row: number) {
    super(SAMPLE, MAT); this.bindMode = THREE.DetachedBindMode; this.bindMatrixInverse.elements[BONE_SLOT] = row; this.skeleton = bones; this.boundingSphere = new THREE.Sphere(); this.customDepthMaterial = DEPTH; this.castShadow = true; this.visible = this.frustumCulled = this.matrixAutoUpdate = this.matrixWorldAutoUpdate = false;
  }
  /** liegt fest; Three.js schriebe hier `bindMatrixInverse` neu und verlöre die Zeile */ override updateMatrixWorld() {}
}
/** Was sich zusammenfassen lässt: das Schattennetz einer Figur */
export type Caster = THREE.SkinnedMesh;
const BALL = new THREE.Sphere(), VIEW = new THREE.Matrix4();

export class Herd extends THREE.Group {
  private meshes = Array.from({ length: KINDS }, (_, i) => new HerdMesh(i)); private kinds = new Map<THREE.BufferGeometry, Caster[]>(); private spare: Caster[][] = []; private hidden: Caster[] = []; /** gerade im Einsatz; was das Vorwärmen sichtbar macht, bleibt unberührt */ private active: HerdMesh[] = [];
  constructor(private casters: () => Iterable<Caster | null | undefined>) { super(); this.matrixAutoUpdate = false; this.add(...this.meshes); }
  /** Unmittelbar vor dem Schattendurchgang: Wessen Schatten zählt, kommt zu seiner Art; ab zweien zeichnet das Rudel, und die Einzelnen setzen aus */
  gather(gl: THREE.WebGLRenderer, light: THREE.Camera, frustum: THREE.Frustum) {
    const { kinds, spare } = this; this.scatter();
    for (const c of this.casters()) {
      if (!c?.castShadow || !c.visible || !c.parent?.visible || c.skeleton.boneTexture !== SHARED_BONES || !frustum.intersectsSphere(BALL.copy(c.boundingSphere!).applyMatrix4(c.matrixWorld))) continue;
      let l = kinds.get(c.geometry); if (!l) kinds.set(c.geometry, (l = spare.pop() ?? [])); if (l.length < MOST) l.push(c);
    }
    for (const [g, l] of kinds) { const m = l.length > 1 ? this.pick(g) : null; if (m) this.fill(m, g, l, light); l.length = 0; spare.push(l); }
    kinds.clear(); if (this.active.length) { PLACES.needsUpdate = true; gl.initTexture(PLACES); }
  }
  private pick(g: THREE.BufferGeometry): HerdMesh | null { let free: HerdMesh | null = null; for (const m of this.meshes) { if (m.visible) continue; if (m.last === g) return m; if (!free || (free.last && !m.last)) free = m; } return free; }
  private fill(m: HerdMesh, g: THREE.BufferGeometry, l: readonly Caster[], light: THREE.Camera) {
    for (let i = 0, at = m.row * ROW; i < l.length; i++, at += EACH) { const c = l[i]!; VIEW.multiplyMatrices(light.matrixWorldInverse, c.matrixWorld).toArray(places, at); places[at + BONE_SLOT] = c.bindMatrixInverse.elements[BONE_SLOT]!; c.layers.disable(0); this.hidden.push(c); }
    m.geometry = m.last = g; m.count = l.length; m.visible = true; this.active.push(m);
  }
  /** Gleich nach dem Durchgang: Alles ist wieder wie zuvor. Wer nach den Netzen der Szene fragt, soll die Figuren finden und nicht das Rudel. */
  scatter() { for (const c of this.hidden) c.layers.enable(0); this.hidden.length = 0; for (const m of this.active) { m.count = 0; m.visible = false; } this.active.length = 0; }
  /** Karte gewechselt: fremde Netze loslassen */
  forget() { this.scatter(); for (const m of this.meshes) { m.geometry = SAMPLE; m.last = null; } }
}
