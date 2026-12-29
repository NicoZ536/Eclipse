import * as THREE from 'three';
import { IDLE_ACTOR, RiggedFigure } from './figures/figure';
import type { Figure } from './figures';
import type { QualitySettings } from './quality';
import type { Actor } from '../contracts/sim';

/**
 * Vorwärmen: zeichnet zu Kartenbeginn ein Probebild, in dem alles vorkommt, was später erst auftaucht (Effekte, Geister, Flammen, Schild, Eis,
 * Konturen, Schattenvarianten). Übersetzen allein genügt nicht: Die Schattenvarianten entstehen erst im Schattendurchgang, und Safari baut die
 * Zeichenzustände seiner Grafikschnittstelle beim ersten Zeichnen. Das Probebild wird im selben Bild vom echten überschrieben, zu sehen ist es nie.
 * Die Probefiguren bleiben bestehen: Three.js wirft ein Programm weg, sobald das letzte Material dazu verschwindet, und übersetzte es sonst jedes Mal neu.
 */
export class Warmup {
  private keep: RiggedFigure[] = []; private q: QualitySettings | null = null; private cold = true;
  /** neue Karte oder Stufe: beim nächsten Bild wieder vorwärmen */ reset() { this.cold = true; }
  /** true, wenn gerade vorgewärmt wurde */
  run(scene: THREE.Scene, figs: Iterable<Figure>, q: QualitySettings, draw: () => void): boolean {
    if (!this.cold) return false; let hero: RiggedFigure | null = null; for (const f of figs) if (f instanceof RiggedFigure && !f.model.ghost) { hero = f; break; } if (!hero) return false; this.cold = false;
    if (this.q !== q) { const old = this.keep; this.keep = [false, true].map((ghost) => new RiggedFigure({ ...hero.model, ghost }, q)); for (const f of old) f.dispose(); this.q = q; }
    const a = { ...IDLE_ACTOR, hp: 1, shield: 1, statuses: [{ id: 'burn' }, { id: 'freeze' }] } as unknown as Actor;
    for (const f of this.keep) { f.root.position.copy(hero.root.position); f.update(a, 0.05, null); scene.add(f.root); }
    const undo = reveal(scene); try { draw(); } finally { undo(); for (const f of this.keep) scene.remove(f.root); } return true;
  }
  dispose() { for (const f of this.keep) f.dispose(); this.keep = []; this.q = null; }
}
/** Alles in der Szene für ein Bild sichtbar machen; leere Instanznetze zeichnen einen Eintrag. */
function reveal(scene: THREE.Scene): () => void {
  const undo: (() => void)[] = [];
  scene.traverse((o) => {
    if (!o.visible) { o.visible = true; undo.push(() => { o.visible = false; }); } if (!(o instanceof THREE.Mesh)) return;
    if (o.frustumCulled) { o.frustumCulled = false; undo.push(() => { o.frustumCulled = true; }); }
    const g = o.geometry as THREE.BufferGeometry; if (g instanceof THREE.InstancedBufferGeometry && !g.instanceCount) { g.instanceCount = 1; undo.push(() => { g.instanceCount = 0; }); }
    if (o instanceof THREE.InstancedMesh && !o.count) { o.count = 1; undo.push(() => { o.count = 0; }); }
  });
  return () => { for (const f of undo) f(); };
}

/**
 * Bringt fertige Netze vorab auf die Grafikkarte, eines je Bild, statt alle auf einmal beim ersten Auftauchen. Three.js lädt ein Netz erst hoch, wenn es gezeichnet wird:
 * Dafür steht für ein Bild ein Träger in der Szene, der ein einziges, auf einen Punkt zusammengezogenes Dreieck ohne Farbe und Tiefe zeichnet. Sein Material gleicht dem Tiefendurchgang der Geister, ist also schon übersetzt.
 */
export class Uploads {
  private list: THREE.BufferGeometry[] = []; private known = new WeakSet<THREE.BufferGeometry>(); private carrier: THREE.SkinnedMesh | null = null;
  constructor(private scene: THREE.Scene) {}
  add(g: THREE.BufferGeometry) { if (this.known.has(g)) return; this.known.add(g); this.list.push(g); }
  /** Es wird gerade nicht gezeichnet: Was jetzt an die Reihe käme, ginge nie hinüber und fehlte später mitten im Kampf */ held = false;
  /** Von vorn beginnen: Ausstehendes verwerfen, alles darf erneut angemeldet werden (zwischen zwei Karten wird die Grafikkarte geleert) */
  clear() { this.known = new WeakSet(); this.list.length = 0; this.carrier?.removeFromParent(); }
  /** Das nächste Netz mit dem kommenden Bild hochladen; false, wenn nichts aussteht. */
  next(): boolean { if (this.held) return false; const g = this.list.shift(); if (!g) { this.carrier?.removeFromParent(); return false; } const c = (this.carrier ??= makeCarrier()); c.geometry = g; this.scene.add(c); return true; }
}
function makeCarrier(): THREE.SkinnedMesh {
  const mesh = new THREE.SkinnedMesh(undefined, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 })), skel = new THREE.Skeleton([], []), wide = 256 * 3; // eine Zeile wie bei den Figuren (bonePalette.ts)
  const t = new THREE.DataTexture((skel.boneMatrices = new Float32Array(wide * 4)), wide, 1, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; skel.boneTexture = t; skel.update = () => {}; // lauter Nullen, reicht für jede Knochenzahl
  mesh.bindMode = THREE.DetachedBindMode; mesh.bind(skel, new THREE.Matrix4()); mesh.scale.setScalar(0); mesh.boundingSphere = new THREE.Sphere(); /* sonst rechnet Three.js sie mit Knochen, die es hier nicht gibt */ mesh.frustumCulled = false; mesh.castShadow = false;
  mesh.onBeforeRender = () => mesh.geometry.setDrawRange(0, 3); mesh.onAfterRender = () => mesh.geometry.setDrawRange(0, Infinity); return mesh;
}
