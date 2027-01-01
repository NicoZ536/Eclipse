import * as THREE from 'three';
import { FRAME_BYTES, enrol, partsOf, recall, send, take, type Part } from './core/ship';
import { asleep, wake } from './core/rest';
import { uploadEarly } from './core/uploads';
import { IDLE_ACTOR, RiggedFigure } from './figures/figure';
import type { Figure } from './figures';
import type { QualitySettings } from './quality';
import type { Actor } from '../contracts/sim';

/**
 * Probefiguren zum Vorwärmen: ein Geist und eine brennende, vereiste, beschirmte Figur, damit alles vorkommt, was erst später im Kampf auftaucht. Sie stehen unsichtbar in der Szene, während `warmSteps` (core/warm.ts)
 * jedes Netz einmal in einen Bildpunkt zeichnet; das zeigt auch Unsichtbares. Übersetzen allein genügt nicht: Die Schattenvarianten entstehen erst im Schattendurchgang, und Safari baut die Zeichenzustände seiner
 * Grafikschnittstelle beim ersten Zeichnen. Die Figuren bleiben bestehen: Three.js wirft ein Programm weg, sobald das letzte Material dazu verschwindet, und übersetzte es sonst jedes Mal neu.
 */
export class Warmup {
  private keep: RiggedFigure[] = []; private q: QualitySettings | null = null;
  get roots(): THREE.Object3D[] { return this.keep.map((f) => f.root); }
  /** Körper der Probefigur, sobald sie einmal stand */ get model() { return this.keep[0]?.model ?? null; }
  /** Stellt sie in die Szene; das Ergebnis nimmt sie wieder heraus. Ihr Körper stammt von der ersten Figur aus `figs`. */
  stand(scene: THREE.Scene, figs: Iterable<Figure>, q: QualitySettings): () => void {
    let hero: RiggedFigure | null = null; for (const f of figs) if (f instanceof RiggedFigure && !f.model.ghost) { hero = f; break; } if (!hero) return () => {};
    if (this.q !== q) { const old = this.keep; this.keep = [false, true].map((ghost) => new RiggedFigure({ ...hero.model, ghost }, q)); for (const f of old) f.dispose(); this.q = q; }
    const a = { ...IDLE_ACTOR, hp: 1, shield: 1, statuses: [{ id: 'burn' }, { id: 'freeze' }] } as unknown as Actor, { keep } = this;
    for (const f of keep) { f.root.position.copy(hero.root.position); f.update(a, 0.05, null); f.root.visible = false; f.hangProbe(); scene.add(f.root); } return () => { for (const f of keep) scene.remove(f.root); };
  }
  dispose() { for (const f of this.keep) f.dispose(); this.keep = []; this.q = null; }
}

/**
 * Bringt fertige Netze vorab auf die Grafikkarte, eines je Bild, statt alle auf einmal beim ersten Auftauchen. Three.js lädt ein Netz erst hoch, wenn es gezeichnet wird:
 * Dafür steht für ein Bild ein Träger in der Szene, der ein einziges, auf einen Punkt zusammengezogenes Dreieck ohne Farbe und Tiefe zeichnet. Sein Stoff liest nur die Punkte: Mit einem gewöhnlichen bräuchte jede Zusammenstellung von Feldern (mit und ohne Normalen) ihren eigenen Zeichenzustand.
 * Große Netze (Bosse, Nahstufen: bis 3 MB) gehen vorher Feld für Feld hinüber, auf mehrere Bilder verteilt; der Träger findet dann alles schon vor.
 */
export class Uploads {
  private list: THREE.BufferGeometry[] = []; private known = new Set<THREE.BufferGeometry>(); private carrier: THREE.SkinnedMesh | null = null;
  constructor(private scene: THREE.Scene) {}
  add(g: THREE.BufferGeometry) { if (this.known.has(g)) return; this.known.add(g); this.list.push(g); }
  /** Es wird gerade nicht gezeichnet: Was jetzt an die Reihe käme, ginge nie hinüber und fehlte später mitten im Kampf */ held = false;
  /** Von vorn beginnen: Ausstehendes verwerfen, alles darf erneut angemeldet werden (zwischen zwei Karten wird die Grafikkarte geleert) */
  clear() { const half: [THREE.BufferGeometry, Part[]][] = [...(this.big ? [[this.big.g, this.big.parts] as [THREE.BufferGeometry, Part[]]] : []), ...this.wanted]; /* halb hinübergegangen: Three.js weiß davon noch nichts */ if (half.length) uploadEarly((gl) => { for (const [g, left] of half) recall(gl, g, left); }); this.known.clear(); this.list.length = 0; this.big = null; this.wanted.clear(); this.carrier?.removeFromParent(); }
  /** Träger mit leerem Netz in die Szene stellen, damit das Vorwärmen auch ihn kennt; das Ergebnis nimmt ihn wieder heraus */
  /** zum Übersetzen vor dem Vorwärmen */ get probe(): THREE.Object3D { return (this.carrier ??= makeCarrier()); }
  stand(): () => void { const c = (this.carrier ??= makeCarrier()); if (c.parent) return () => {}; c.geometry = BLANK; this.scene.add(c); return () => { if (c.geometry === BLANK) c.removeFromParent(); }; }
  /** Nach einem Kontextverlust ist die Grafikkarte leer: Alles noch einmal, weiter eines je Bild */ again() { this.list = [...this.known]; this.big = null; this.wanted.clear(); }
  /** Großes Netz, das gerade in Teilen hinübergeht */ private big: { g: THREE.BufferGeometry; parts: Part[] } | null = null;
  /** Schickt mit dem kommenden Bild ein Stück davon; false, wenn alles unterwegs ist */
  private piece(b: { parts: Part[] }, most: number): boolean { if (!b.parts.length) return false; const some = take(b.parts, most); uploadEarly((gl) => { send(gl, some); }); return true; }
  /** Netze, auf die jemand wartet (Nahstufen), unterwegs in Teilen */ private wanted = new Map<THREE.BufferGeometry, Part[]>();
  /** Bringt dieses Netz sofort und in Teilen hinüber, je Bild einmal zu rufen; true, sobald alles dort ist. */
  bring(g: THREE.BufferGeometry): boolean { if (this.held) return false; if (asleep(g)) { wake([g]); return false; } let parts = this.wanted.get(g); if (!parts) this.wanted.set(g, (parts = partsOf(g))); if (this.piece({ parts }, FRAME_BYTES * 2)) return false; this.wanted.delete(g); uploadEarly((gl) => { enrol(gl, [g]); }); return true; }
  /** Das nächste Netz mit dem kommenden Bild hochladen, von einem großen nur ein Stück; false, wenn nichts aussteht. */
  next(): boolean {
    if (this.held) return false; if (!this.big && this.list.length) { const g = this.list[0]!; if (asleep(g)) { wake(this.list.slice(0, 4)); return true; } const parts = partsOf(g); if (parts.reduce((n, p) => n + p.bytes, 0) > FRAME_BYTES * 2) { this.list.shift(); this.big = { g, parts }; } }
    if (this.big) { if (this.piece(this.big, FRAME_BYTES)) { this.carrier?.removeFromParent(); return true; } this.list.unshift(this.big.g); this.big = null; }
    const g = this.list.shift(); if (!g) { this.carrier?.removeFromParent(); return false; } const c = (this.carrier ??= makeCarrier()); c.geometry = g; this.scene.add(c); return true; }
}
const BLANK = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
function makeCarrier(): THREE.SkinnedMesh {
  const mesh = new THREE.SkinnedMesh(undefined, new THREE.ShaderMaterial({ colorWrite: false, depthWrite: false, vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'void main(){ gl_FragColor=vec4(0.); }' })), skel = new THREE.Skeleton([], []), wide = 256 * 3; // eine Zeile wie bei den Figuren (bonePalette.ts)
  const t = new THREE.DataTexture((skel.boneMatrices = new Float32Array(wide * 4)), wide, 1, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; skel.boneTexture = t; skel.update = () => {}; // lauter Nullen, reicht für jede Knochenzahl
  mesh.bindMode = THREE.DetachedBindMode; mesh.bind(skel, new THREE.Matrix4()); mesh.scale.setScalar(0); mesh.boundingSphere = new THREE.Sphere(); /* sonst rechnet Three.js sie mit Knochen, die es hier nicht gibt */ mesh.frustumCulled = false; mesh.castShadow = false;
  /* Gezeichnet wird das Netz, das er trägt. Sein Programm sucht Three.js aber nach dem aus, was dabei am Träger hängt: immer dasselbe leere, sonst entschieden die Normalen des ersten Netzes, welches von zwei Programmen entsteht */
  let held: THREE.BufferGeometry = BLANK; mesh.onBeforeRender = () => { held = mesh.geometry; held.setDrawRange(0, 3); mesh.geometry = BLANK; }; mesh.onAfterRender = () => { held.setDrawRange(0, Infinity); mesh.geometry = held; }; return mesh;
}
