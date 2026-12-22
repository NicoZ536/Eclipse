import * as THREE from 'three';

type Mat = THREE.Material & Partial<Pick<THREE.ShaderMaterial, 'vertexShader' | 'fragmentShader' | 'defines'>>;
/**
 * Übersetzte Programme über Karten- und Stufenwechsel behalten: Three.js wirft ein Programm weg, sobald das letzte Material dazu freigegeben wird, und übersetzt es auf
 * der nächsten Karte neu. Darum bleibt von jeder Shaderfassung ein Material bestehen. Die Zahl ist durch die Zahl der Fassungen begrenzt, Netze und Texturen hängen nicht daran.
 */
export class ProgramAnchor {
  private kept = new Map<string, THREE.Material>();
  /** Vor dem Abbau einer Szene: die ersten Vertreter neuer Fassungen überleben ihr `dispose` */
  hold(scene: THREE.Object3D, /** Stufe: Lichtzahl und Schatten stecken im Schlüssel jedes Programms */ tier: string) {
    scene.traverse((o) => { const l = (o as THREE.Mesh).material as Mat | Mat[] | undefined; if (!l) return; for (const m of Array.isArray(l) ? l : [l]) {
      const k = keyOf(m, tier), old = this.kept.get(k); if (old) continue; this.kept.set(k, m); m.dispose = () => {};
    } });
  }
  get size() { return this.kept.size; }
}
const keyOf = (m: Mat, tier: string) => [tier, m.type, m.customProgramCacheKey(), m.side, m.transparent, m.alphaToCoverage, m.premultipliedAlpha, m.toneMapped, m.vertexShader ?? '', m.fragmentShader ?? '', JSON.stringify(m.defines ?? null)].join('|');
