/** Reine Schattenwerfer: Netze, die nur im Schattendurchgang zählen. Ohne sie im Hauptbild entfällt je Netz ein leerer Zeichenaufruf samt Zustandswechsel. */
import * as THREE from 'three';

const mats = new Set<THREE.Material>();
/** Material nur im Schattendurchgang sichtbar. Einmal je Material anmelden; mit dem Material verschwindet auch die Anmeldung. */
export function shadowOnly<T extends THREE.Material>(m: T): T {
  if (mats.has(m)) return m; m.visible = false; mats.add(m); m.addEventListener('dispose', () => mats.delete(m)); return m;
}
/** Three.js stellt die Zeichenliste vor dem Schattendurchgang zusammen: Ein nur dort eingeschaltetes Material kommt im Hauptbild nicht vor. */
export function installShadowOnly(gl: THREE.WebGLRenderer) {
  const s = gl.shadowMap as unknown as { render: (lights: THREE.Light[], scene: THREE.Scene, cam: THREE.Camera) => void }, render = s.render;
  s.render = function (lights, scene, cam) { for (const m of mats) m.visible = true; try { render.call(this, lights, scene, cam); } finally { for (const m of mats) m.visible = false; } };
}
