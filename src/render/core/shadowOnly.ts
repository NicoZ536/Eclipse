/** Reine Schattenwerfer: Netze, die nur im Schattendurchgang zählen. Ohne sie im Hauptbild entfällt je Netz ein leerer Zeichenaufruf samt Zustandswechsel. */
import * as THREE from 'three';

const mats = new Set<THREE.Material>();
/** Material nur im Schattendurchgang sichtbar. Einmal je Material anmelden; mit dem Material verschwindet auch die Anmeldung. */
export function shadowOnly<T extends THREE.Material>(m: T): T {
  if (mats.has(m)) return m; m.visible = false; mats.add(m); m.addEventListener('dispose', () => mats.delete(m)); return m;
}
/** Zählt dieser Stoff nur im Schattendurchgang? */ export const onlyShadow = (m: THREE.Material): boolean => mats.has(m);
const wrapped = new WeakSet<object>();
/** Three.js stellt die Zeichenliste vor dem Schattendurchgang zusammen: Ein nur dort eingeschaltetes Material kommt im Hauptbild nicht vor. Nach einem Kontextverlust erneut aufrufen: Der Schattendurchgang ist dann ein neuer. */
export function installShadowOnly(gl: THREE.WebGLRenderer) {
  const s = gl.shadowMap as unknown as { render: (lights: THREE.Light[], scene: THREE.Scene, cam: THREE.Camera) => void }, render = s.render;
  s.render = function (lights, scene, cam) { for (const m of mats) m.visible = true; try { render.call(this, lights, scene, cam); } finally { for (const m of mats) m.visible = false; } };
  if (wrapped.has(gl)) return; wrapped.add(gl);
  // `compile` fragt nicht nach der Sichtbarkeit: Es übersetzte für diese Stoffe Programme des Hauptbilds, die nie jemand zeichnet.
  const compile = gl.compile; gl.compile = function (scene, cam, target) {
    const hidden: THREE.Mesh[] = [], held: THREE.Mesh['material'][] = []; scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !Array.isArray(m.material) && mats.has(m.material)) { hidden.push(m); held.push(m.material); (m as { material: unknown }).material = null; } });
    try { return compile.call(this, scene, cam, target); } finally { hidden.forEach((m, i) => { m.material = held[i]!; }); }
  };
}
