/**
 * Hinaufladen in Portionen. Three.js schickt ein Netz erst beim Zeichnen zur Grafikkarte, und zwar ganz: Die Requisiten einer Karte gingen so mit über 20 MB auf einmal hinüber, und der Hauptfaden stand,
 * bis der Grafikprozess sie abgenommen hatte. Hier geht jedes Feld eines Netzes für sich, und nach jeder Portion wird bestätigt, dass sie angekommen ist. So staut sich nie mehr als eine Portion,
 * auch nicht als Kopie im Speicher. Das spätere Zeichnen findet alles vor.
 * Die Bestätigung muss oft kommen: In Safari ist schon `fenceSync` eine Rückfrage, die steht, bis der Grafikprozess alles davor gelesen hat (WebKit, RemoteGraphicsContextGLProxy::fenceSync).
 */
import * as THREE from 'three';
import type { Steps } from '../figures/core/tables';
import { madeBytes } from './context';
import { bytesOf, wakeSteps } from './rest';
import { settled } from './fence';

/** So viel (Byte) geht hinter dem Ladebild höchstens unbestätigt hinüber; ein einzelnes Feld darf größer sein */ export const PORTION_BYTES = 3e6;
/** … und so viel in einem Bild des laufenden Spiels */ export const FRAME_BYTES = 2.5e5;
/** Eine Portion soll nie länger dauern (ms) */ const PORTION_MS = 12;

type Field = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;
/** Ein Teil, der für sich hinübergehen kann */
export interface Part { kind: 'field' | 'index' | 'texture'; what: Field | THREE.Texture; bytes: number }

const sizeOf = (a: Field) => (a as THREE.InterleavedBufferAttribute).data?.array.byteLength ?? bytesOf(a);
/** Was Three.js als dasselbe Stück Speicher führt */ const keyOf = (a: Field): object => (a as THREE.InterleavedBufferAttribute).data ?? a;
/** Zerlegt ein Netz in seine Felder */
export function partsOf(g: THREE.BufferGeometry, known: Set<object> = new Set()): Part[] {
  const out: Part[] = [], add = (kind: Part['kind'], a: Field | null | undefined) => { if (!a || (a as { isGLBufferAttribute?: boolean }).isGLBufferAttribute || known.has(keyOf(a))) return; known.add(keyOf(a)); const bytes = sizeOf(a); if (bytes) out.push({ kind, what: a, bytes }); };
  for (const k in g.attributes) add('field', g.attributes[k] as Field); add('index', g.index); return out;
}
/** Eigene Felder des Stapels, die Three.js nicht nach außen gibt */ interface Batch { _matricesTexture?: THREE.Texture | null; _indirectTexture?: THREE.Texture | null; _colorsTexture?: THREE.Texture | null }
/** Alle Teile unter `root`, zuerst was `near` für das erste Bild hält; `owners` nennt die Netze, denen sie gehören */
function gather(root: THREE.Object3D, near: (o: THREE.Object3D) => boolean, owners: THREE.Mesh[], only: (o: THREE.Object3D) => boolean): Part[] {
  const known = new Set<object>(), first: Part[] = [], rest: Part[] = [];
  root.traverse((o) => {
    const m = o as THREE.InstancedMesh, g = m.geometry as THREE.BufferGeometry | undefined; if (!g?.isBufferGeometry || !only(o) || !(o.layers.mask & 1) /* wird nie selbst gezeichnet, etwa ein Muster, dessen Netz im Stapel liegt */) return; const to = near(o) ? first : rest; owners.push(m); to.push(...partsOf(g, known));
    for (const a of [m.instanceMatrix, m.instanceColor]) if (a && m.isInstancedMesh && !known.has(a)) { known.add(a); to.push({ kind: 'field', what: a, bytes: a.array.byteLength }); }
    if ((o as THREE.BatchedMesh).isBatchedMesh) { const b = o as unknown as Batch; for (const t of [b._matricesTexture, b._indirectTexture, b._colorsTexture]) if (t && !known.has(t)) { known.add(t); to.push({ kind: 'texture', what: t, bytes: (t.image as { data?: ArrayBufferView } | null)?.data?.byteLength ?? 0 }); } }
  });
  return [...first, ...rest];
}

/** Zwei Netze, die nie zu sehen sind. Am ersten hängen die Felder: Sein Stoff ist unsichtbar, darum lädt Three.js sie, ohne zu zeichnen. Eine Indexliste geht nur beim Zeichnen mit; das zweite zeichnet null Dreiecke. */
interface Bench { scene: THREE.Scene; cam: THREE.Camera; target: THREE.WebGLRenderTarget; fields: THREE.Mesh; index: THREE.Mesh; none: THREE.BufferAttribute }
let bench: Bench | null = null;
function makeBench(): Bench {
  const point = new THREE.BufferAttribute(new Float32Array(3), 3), none = new THREE.BufferAttribute(new Uint16Array(4), 1);
  const make = (m: THREE.Material) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', point); g.boundingSphere = new THREE.Sphere(); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.matrixAutoUpdate = false; return o; };
  const fields = make(new THREE.MeshBasicMaterial({ visible: false })), index = make(new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, vertexShader: 'in vec3 position; void main(){ gl_Position = vec4(position, 1.); }', fragmentShader: 'precision lowp float; out vec4 c; void main(){ c = vec4(0.); }' }));
  index.geometry.setIndex(none); index.geometry.setDrawRange(0, 0); const scene = new THREE.Scene(); scene.matrixWorldAutoUpdate = false; scene.add(fields, index);
  return { scene, cam: new THREE.Camera(), target: new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }), fields, index, none };
}
/** Beim Start: Der eine Shader dafür entsteht nebenher. Erst beim Laden bestellt, stünde er hinter allen anderen an, und der Hauptfaden wartete darauf. */
export function primeShip(gl: THREE.WebGLRenderer) { const b = (bench ??= makeBench()); gl.compile(b.index, b.cam, b.scene); }
/** Liegt diese Textur in dieser Fassung schon oben? */
const uploaded = (gl: THREE.WebGLRenderer, t: THREE.Texture) => (gl.properties as unknown as { get(t: object): { __version?: number } }).get(t).__version === t.version;
/** Schickt diese Teile jetzt hinüber und nennt die Menge. Was schon oben ist, kostet nichts. */
export function send(gl: THREE.WebGLRenderer, parts: readonly Part[]): number {
  if (!parts.length) return 0; const ctx = gl.getContext(), was = madeBytes(ctx); let pictures = 0; const b = (bench ??= makeBench()), { fields, index, none } = b, before = gl.getRenderTarget(), { attributes } = fields.geometry, own = attributes.position!;
  const lists = parts.filter((p) => p.kind === 'index'), draw = () => { gl.setRenderTarget(b.target); gl.render(b.scene, b.cam); };
  try {
    parts.forEach((p, i) => { if (p.kind === 'field') attributes[`f${i}`] = p.what as THREE.BufferAttribute; else if (p.kind === 'texture' && !uploaded(gl, p.what as THREE.Texture)) { gl.initTexture(p.what as THREE.Texture); pictures += p.bytes; } });
    index.visible = false; if (parts.some((p) => p.kind === 'field')) draw(); fields.visible = false; index.visible = true; // danach nur noch die Indexlisten, eine nach der anderen
    if (lists.length) { for (const p of lists) { index.geometry.index = p.what as THREE.BufferAttribute; draw(); } index.geometry.index = none; draw(); /* sonst hielte das Prüfnetz die letzte Liste fest */ }
  } finally { for (const k in attributes) if (k !== 'position') delete attributes[k]; attributes.position = own; index.geometry.index = none; fields.visible = true; gl.setRenderTarget(before); }
  return madeBytes(ctx) - was + pictures;
}
/** Stoff, den niemand sieht: Three.js nimmt ein Netz damit in seine Bücher auf, zeichnet es aber nicht */ const UNSEEN = new THREE.MeshBasicMaterial({ visible: false }), NONE: THREE.Object3D[] = [];
/**
 * Meldet Netze bei Three.js an, deren Felder schon oben sind. Sonst kennt es ein Netz erst nach dem ersten Zeichnen, und `dispose()` täte bis dahin nichts: Alles, was auf einer Karte nie ins Bild kam,
 * bliebe nach dem Verlassen für immer auf der Grafikkarte.
 */
export function enrol(gl: THREE.WebGLRenderer, list: Iterable<THREE.Mesh | THREE.BufferGeometry>): void {
  const b = (bench ??= makeBench()), stand = new THREE.Scene(), seen = new Set<THREE.BufferGeometry>(), undo: (() => void)[] = [], before = gl.getRenderTarget(), { sortObjects } = gl; stand.matrixWorldAutoUpdate = false;
  for (const x of list) {
    const inst = (x as THREE.InstancedMesh).isInstancedMesh ? (x as THREE.InstancedMesh) : null, g = (x as THREE.BufferGeometry).isBufferGeometry ? (x as THREE.BufferGeometry) : (x as THREE.Mesh).geometry;
    if (inst) { /* seine Lagen hängen am Netz selbst, kein Stellvertreter kann sie anmelden */ const { visible, frustumCulled, material, children } = inst; undo.push(() => { inst.visible = visible; inst.frustumCulled = frustumCulled; inst.material = material; inst.children = children; }); inst.visible = true; inst.frustumCulled = false; inst.material = UNSEEN; inst.children = NONE; stand.children.push(inst); seen.add(g); }
    else if (!seen.has(g)) { seen.add(g); const m = new THREE.Mesh(g, UNSEEN); m.frustumCulled = false; stand.children.push(m); }
  }
  if (!stand.children.length) return;
  try { gl.sortObjects = false; gl.setRenderTarget(b.target); gl.render(stand, b.cam); } finally { gl.sortObjects = sortObjects; gl.setRenderTarget(before); for (const f of undo) f(); stand.children.length = 0; }
}
/** Gibt Teile eines Netzes wieder frei, das nur halb hinüberging und noch nie gezeichnet wurde; `left` stand noch aus. */
export function recall(gl: THREE.WebGLRenderer, g: THREE.BufferGeometry, left: readonly Part[]): void {
  const open = new Set<object>(left.map((p) => p.what)), t = new THREE.BufferGeometry(); let any = false;
  for (const k in g.attributes) if (!open.has(g.attributes[k]!)) { t.setAttribute(k, g.attributes[k]!); any = true; } if (g.index && !open.has(g.index)) { t.setIndex(g.index); any = true; } if (!any) return;
  enrol(gl, [t]); t.dispose();
}
/** Nimmt vom Anfang der Liste, was zusammen unter `most` bleibt, mindestens ein Teil */
export function take(parts: Part[], most: number): Part[] { let n = 0, sum = 0; while (n < parts.length && (!n || sum + parts[n]!.bytes <= most)) sum += parts[n++]!.bytes; return parts.splice(0, n); }

/** Ging von diesem Netz schon etwas hinüber? */ const sentAny = (m: THREE.Mesh, left: ReadonlySet<object>) => Object.values(m.geometry.attributes).some((a) => !left.has(a as object));
/** `most`: Größe einer Portion, im laufenden Spiel klein; `only`: nur diese Netze */ export interface ShipPlan { most?: number; only?: (o: THREE.Object3D) => boolean }
/** Lädt alles unter `root` in Portionen hinauf und wartet nach jeder, bis sie angekommen ist. */
export function* shipSteps(gl: THREE.WebGLRenderer, root: THREE.Object3D, near: (o: THREE.Object3D) => boolean = () => true, { most = PORTION_BYTES, only = () => true }: ShipPlan = {}): Steps {
  const owners: THREE.Mesh[] = [], all = gather(root, near, owners, only), left = new Set<object>(all.map((p) => p.what)); let open = 0; yield* wakeSteps(owners.map((m) => m.geometry).filter((g) => all.some((p) => p.what === g.index || p.what === g.attributes.position)));
  try { while (all.length) {
    const from = performance.now(); let now = 0; do { const some = take(all, most / 4); for (const p of some) left.delete(p.what); now += send(gl, some); } while (all.length && open + now + all[0]!.bytes < most && performance.now() - from < PORTION_MS);
    open += now; if (open > most / 2) { yield* settled(gl); open = 0; } else if (now) yield;
  } } finally { /* auch wenn jemand abbricht: Gleich wird alles verworfen */ enrol(gl, all.length ? owners.filter((m) => sentAny(m, left)) : owners); }
  if (open) yield* settled(gl);
}
