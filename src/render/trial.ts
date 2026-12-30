/** Grafikprobe des Messblatts (`?messen`): lässt für ein paar Sekunden je einen Teil des Bildes weg. Der Unterschied der Grafikzeit sagt am echten Gerät, was dieser Teil kostet. Im gewöhnlichen Spiel läuft davon nichts. */
import type * as THREE from 'three';
import type { TrialPart } from '../contracts/app';

/** Teile der Reihe nach; der erste ist das volle Bild, an dem alle anderen gemessen werden */
export const TRIAL: readonly (readonly [TrialPart, string])[] = [['voll', 'volles Bild'], ['punkte', 'halb so viele Bildpunkte'], ['schatten', 'ohne neue Schattenkarte'], ['leuchthof', 'ohne Leuchthof'], ['figuren', 'ohne Figuren'], ['leer', 'leere Szene']];
/** Ein Bild zeichnen, ohne den Teil. Danach ist alles wieder wie zuvor */
export function without(part: TrialPart, gl: THREE.WebGLRenderer, scene: THREE.Scene, figures: Iterable<THREE.Object3D>, draw: () => void) {
  const hidden: THREE.Object3D[] = [], hide = (o: THREE.Object3D) => { if (o.visible) { o.visible = false; hidden.push(o); } }, auto = gl.shadowMap.autoUpdate;
  if (part === 'figuren') for (const f of figures) hide(f); if (part === 'leer') for (const o of scene.children) if (!(o as THREE.Light).isLight) hide(o); if (part === 'schatten') { gl.shadowMap.autoUpdate = false; gl.shadowMap.needsUpdate = false; }
  try { draw(); } finally { for (const o of hidden) o.visible = true; gl.shadowMap.autoUpdate = auto; }
}
