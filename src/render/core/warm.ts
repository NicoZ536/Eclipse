import * as THREE from 'three';
import { finishSteps, waitFor, type Steps } from '../figures/core/tables';
import { LINK_MS, settled } from './fence';
import { bytesOf } from './rest';
import { rememberLists } from './uniformLists';
import { shadowOnly } from './shadowOnly';

/**
 * Übersetzte Programme behalten. Three.js wirft ein Programm weg, sobald sein letzter Stoff freigegeben ist: Starb der letzte Geist oder erlosch die letzte
 * brennende Figur, wurde beim nächsten mitten im Kampf neu übersetzt. Darum bleibt je Programm der erste Stoff, der es nutzt, von der Freigabe ausgenommen.
 * Es gibt nur einige Dutzend verschiedene Programme, die Menge ist also begrenzt.
 */
export class ProgramKeeper {
  private held = new WeakSet<object>(); private known = -1; /** Listen aller Programme eingerichtet, siehe uniformLists.ts */ private asked = false;
  constructor(private gl: THREE.WebGLRenderer) {}
  /** Nach einem Kontextverlust: Alle Programme sind neu */ forget() { this.known = -1; this.asked = false; }
  /** Nach jedem Bild aufrufen; arbeitet nur, wenn Programme hinzukamen oder wegfielen */
  keep(scene: THREE.Object3D) { const n = this.gl.info?.programs?.length ?? 0; if (n !== this.known) { this.known = n; this.scan(scene); this.asked = false; } if (!this.asked) this.asked = rememberLists(this.gl); }
  scan(scene: THREE.Object3D) {
    const props = (this.gl as unknown as { properties: { get(m: object): { programs?: Map<string, object> } } }).properties;
    scene.traverse((o) => { const m = (o as THREE.Mesh).material; if (m) for (const x of Array.isArray(m) ? m : [m]) { let first = false; props.get(x).programs?.forEach((p) => { if (!this.held.has(p)) { this.held.add(p); first = true; } }); if (first) x.dispose = () => {}; } });
  }
}

/** Alle Schatten teilen sich einen Stoff, und Three.js wählt dessen Fassung nur beim Wechsel der Netzart neu: Welche es ist, hinge davon ab, was gerade zuerst Schatten wirft. Beim Vorwärmen wählt darum jedes Netz seine eigene. Was das Netz selbst vorhat, läuft davor: Stapel schreiben dort ihre Zeichenliste, ohne sie zeichneten sie nichts, und ihr Schattenzustand entstünde erst im Spiel. */
const fresh = (own: THREE.Object3D['onBeforeShadow']): THREE.Object3D['onBeforeShadow'] => function (this: THREE.Object3D, ...a) { own.apply(this, a); a[5].needsUpdate = true; };
/** Ein- und zweiseitiger Werfer als Vertreter für Türen, Truhen und Boden, die beim Laden noch fehlen können. Nur im Schattendurchgang: Im Hauptbild kosteten sie zwei Programme und zwei Zeichenzustände, die sonst niemand braucht */
export const CASTERS = [THREE.FrontSide, THREE.DoubleSide].map((side) => { const g = new THREE.BufferGeometry(); for (const n of ['position', 'normal']) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(9), 3)); const m = new THREE.Mesh(g, shadowOnly(new THREE.MeshBasicMaterial({ side }))); m.castShadow = true; m.frustumCulled = false; return m; });
/** Bindet die übersetzten Programme einzeln: Das erste Zeichnen wartete sonst im Stillstand auf alle zugleich. Übersetzt die Grafikkarte nebenher, wird erst auf sie gewartet. */
export function* linked(gl: THREE.WebGLRenderer): Steps {
  const unbound = ([...(gl.info.programs ?? [])] as unknown as { isReady?(): boolean; getUniforms?(): unknown }[]).filter((p) => !bound.has(p)); if (!unbound.length) return; // im nächsten Gebiet meist: nichts Neues, also auch nichts abzuwarten
  if (unbound.length > FEW) yield* settled(gl); yield* waitFor(() => unbound.every((p) => p.isReady?.() ?? true), LINK_MS); for (const p of unbound) { p.getUniforms?.(); bound.add(p); yield; }
}
/** Schon gebundene Programme */ const bound = new WeakSet<object>(); /** So wenige binden schneller, als die Grafikkarte ihre übrige Arbeit beendet */ const FEW = 4;
/** Alles auf einmal, siehe `warmSteps` */
export function warmDraw(gl: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera, target: THREE.WebGLRenderTarget | null) { finishSteps(warmSteps(gl, scene, cam, target, { first: Infinity })); }
/** Ebene für alles, was gerade nicht an der Reihe ist */ const ASIDE = 31;
/** So lange soll eine Portion dauern (ms): darüber schrumpft die nächste, weit darunter wächst sie */ const PORTION = 40;
/** Nummer eines Shadertexts: Alle eigenen Shader melden sonst dieselbe Kennung */ const TEXTS = new Map<string, number>(), numberOf = (t = '') => { let n = TEXTS.get(t); if (n === undefined) TEXTS.set(t, (n = TEXTS.size)); return n; };
/** Woran ein neues Programm und unter Metal ein neuer Zeichenzustand hängen, Schatten eingeschlossen: Je Kennung genügt ein Vertreter, um beides anzulegen. */
function kindOf(o: THREE.Object3D): string {
  const m = o as THREE.SkinnedMesh & THREE.InstancedMesh & THREE.BatchedMesh, side = (x: THREE.Material | undefined) => { if (!x) return '-'; const s = x as THREE.ShaderMaterial; return `${x.type}/${x.customProgramCacheKey()}/${s.isShaderMaterial ? `${numberOf(s.vertexShader)},${numberOf(s.fragmentShader)},${JSON.stringify(s.defines)}` : ''}/${x.side}/${x.alphaTest}/${x.transparent}/${x.vertexColors}/${!!(x as THREE.MeshBasicMaterial).map}/${x.blending},${x.blendSrc},${x.blendDst}/${x.colorWrite}/${x.alphaToCoverage}`; };
  const field = (n: string) => { const a = m.geometry.attributes[n] as THREE.BufferAttribute; return `${n}${a.itemSize}${a.normalized ? 'n' : ''}${a.gpuType ?? ''}`; };
  return [o.type, m.isSkinnedMesh, m.isInstancedMesh && !!m.instanceColor, m.isBatchedMesh, m.castShadow, m.receiveShadow, ...[m.material].flat().map(side), side(m.customDepthMaterial), m.geometry && Object.keys(m.geometry.attributes).sort().map(field).join()].join('|');
}
const weight = (o: THREE.Object3D) => { let n = 0; const g = (o as THREE.Mesh).geometry; if (g) for (const k in g.attributes) n += bytesOf(g.attributes[k]!); return n; };
const drawables = (scene: THREE.Object3D) => { const out: THREE.Object3D[] = []; scene.traverse((o) => { if ((o as THREE.Mesh).isMesh || (o as THREE.Points).isPoints || (o as THREE.Line).isLine || (o as THREE.Sprite).isSprite) out.push(o); }); return out; };
/** Je Kennung ein Vertreter aus der Szene */ export const kindsIn = (scene: THREE.Object3D, only: (o: THREE.Object3D) => boolean = () => true) => samplesOf(drawables(scene).filter(only));
/** Von jeder Kennung das leichteste Netz */
function samplesOf(all: THREE.Object3D[]): THREE.Object3D[] { const best = new Map<string, [o: THREE.Object3D, w: number]>(); for (const o of all) { const k = kindOf(o), w = weight(o), b = best.get(k); if (!b || w < b[1]) best.set(k, [o, w]); } return [...best.values()].map((b) => b[0]); }
/** Wie vorgewärmt wird: `samples` nur je ein Vertreter; `done` merkt sich, was schon an der Reihe war; `first` Größe der ersten Portion; `only` nur diese Netze; `ms` so lange soll eine Portion dauern;
 * `seen` fragt vor jeder Portion, ob gerade etwas zu sehen ist (siehe `warmSteps`) */
export interface WarmPlan { samples?: boolean; done?: WeakSet<THREE.Object3D>; first?: number; only?: (o: THREE.Object3D) => boolean; ms?: number; seen?: () => boolean }
/**
 * Zeichnet alles einmal in einen einzigen Bildpunkt, auch Unsichtbares, Leeres und außerhalb des Bildes Liegendes. Übersetzen allein genügt nicht: Den fertigen
 * Zeichenzustand legen Treiber (Metal, D3D) erst beim ersten Zeichnen an, und auch Puffer und Texturen gehen erst dann hinüber. So geschieht das beim Laden statt im Kampf.
 * In Portionen: Das erste Zeichnen eines Programms wartet auf seine Übersetzung, alle zusammen hielten die Seite spürbar an. Darum kommen je Programm zuerst leichte Vertreter;
 * bis die großen Puffer unterwegs sind, wird die Grafikkarte nichts mehr gefragt. Lichter bleiben immer dabei, denn ihre Zahl bestimmt die Fassung der Programme.
 * Wie lange eine Portion dauert, sagt die Uhr des Hauptfadens nur, wo er selbst zeichnet. In Safari baut ein anderer Prozess die Zustände: Dort wüchsen die Portionen ungebremst, und ein sichtbarer Film stünde, bis alle fertig sind.
 * Darum kommt, solange etwas zu sehen ist, ein Vertreter nach dem anderen, und der nächste erst, wenn die Grafikkarte den vorigen bestätigt hat.
 */
export function* warmSteps(gl: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera, target: THREE.WebGLRenderTarget | null, { samples = false, done = new WeakSet(), first = 1, only = () => true, ms: goal = PORTION, seen = () => false }: WarmPlan = {}): Steps {
  const list = () => drawables(scene), todo = list().filter((o) => !done.has(o) && only(o)), lead = samplesOf(todo), led = new Set(lead), all = samples ? lead : [...lead, ...todo.filter((o) => !led.has(o))];
  for (let at = 0, n = first; at < all.length || !at; ) {
    const from = performance.now(), known = gl.info?.programs?.length, gentle = at < lead.length && seen(), some = all.slice(at, gentle ? at + 1 : at + n), turn = new Set(some), rest = list().filter((o) => !turn.has(o)), masks = rest.map((o) => o.layers.mask); for (const o of rest) o.layers.set(ASIDE);
    try { portion(gl, scene, cam, target); } finally { rest.forEach((o, i) => { o.layers.mask = masks[i]!; }); } for (const o of some) done.add(o); for (const p of gl.info?.programs ?? []) bound.add(p); // Gezeichnetes ist gebunden, alles Übrige war es vorher
    at += Math.max(1, some.length); const ms = performance.now() - from; if (!gentle) n = ms > goal ? Math.max(1, n >> 1) : ms < goal / 2 ? n * 2 : n; yield; if (at < all.length && (gentle || gl.info?.programs?.length !== known)) yield* settled(gl); // nach der letzten fragt niemand mehr
  }
}
function portion(gl: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera, target: THREE.WebGLRenderTarget | null) {
  const undo: (() => void)[] = []; for (const m of CASTERS) scene.add(m);
  scene.traverse((o) => {
    if ((o as THREE.Light).isLight) return; if (!o.visible) { o.visible = true; undo.push(() => { o.visible = false; }); }
    const m = o as THREE.Mesh; if (!m.isMesh) return; if (m.castShadow) { const own = m.onBeforeShadow; m.onBeforeShadow = fresh(own); undo.push(() => { m.onBeforeShadow = own; }); } if (m.frustumCulled) { m.frustumCulled = false; undo.push(() => { m.frustumCulled = true; }); }
    const g = m.geometry as THREE.InstancedBufferGeometry, i = m as unknown as THREE.InstancedMesh, b = m as unknown as THREE.BatchedMesh;
    if (i.isInstancedMesh && i.count === 0 && i.instanceMatrix.count) { i.count = 1; undo.push(() => { i.count = 0; }); }
    if (g.isInstancedBufferGeometry && g.instanceCount === 0) { g.instanceCount = 1; undo.push(() => { g.instanceCount = 0; }); }
    if (g.drawRange.count === 0) { const { start } = g.drawRange; g.setDrawRange(start, 3); undo.push(() => g.setDrawRange(start, 0)); }
    if (b.isBatchedMesh && b.instanceCount && !b.getVisibleAt(0)) { b.setVisibleAt(0, true); undo.push(() => { const own = b.userData.sieve as { settle(id: number): void } | undefined; if (own) own.settle(0); else b.setVisibleAt(0, false); }); }
  });
  const old = gl.getRenderTarget(); if (target) { target.scissor.set(0, 0, 1, 1); target.scissorTest = true; }
  try { gl.shadowMap.needsUpdate = true; gl.setRenderTarget(target); gl.render(scene, cam); }
  finally { for (const f of undo.reverse()) f(); for (const m of CASTERS) scene.remove(m); if (target) { target.scissor.set(0, 0, target.width, target.height); target.scissorTest = false; } gl.setRenderTarget(old); }
}
