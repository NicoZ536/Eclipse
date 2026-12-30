/** Licht einer Filmbühne als Zahlenreihe (Reihenfolge: `AIR` in ../shape/poses.ts): ablesen, wie es der Schauplatz gesetzt hat, und verändert zurückgeben. */
import * as THREE from 'three';
import type { FilmStage } from '../../render/film/stage';

const d = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
export function readAir(st: FilmStage): number[] {
  const { sun, hemi, u, sky } = st, c = (x: THREE.Color) => [x.r, x.g, x.b]; d.copy(sun.position).sub(sun.target.position).normalize();
  return [sun.intensity, ...c(sun.color), hemi.intensity, ...c(hemi.color), ...c(hemi.groundColor), ...c(u.uFogCol.value), u.uFogP.value.x, u.uFogP.value.y, st.theme.exposure, st.lampA.intensity, st.lampB.intensity, d.x, d.y, d.z, ...c(sky.uZen.value), ...c(sky.uMid.value), ...c(sky.uHor.value), ...c(sky.uSunC.value), ...c(sky.uLit.value), sky.uA.value.y, sky.uA.value.w, sky.uB.value.x];
}
export function writeAir(st: FilmStage, v: readonly number[]): void {
  const { sun, hemi, u, sky } = st; let i = 0; const n = (lo = 0) => Math.max(lo, v[i++]!), c = (x: THREE.Color) => x.setRGB(n(), n(), n()), far = sun.position.distanceTo(sun.target.position);
  sun.intensity = n(); c(sun.color); hemi.intensity = n(); c(hemi.color); c(hemi.groundColor); c(u.uFogCol.value); u.uFogP.value.x = n(); u.uFogP.value.y = Math.max(u.uFogP.value.x + 0.5, n()); st.theme.exposure = n(); st.lampA.intensity = n(); st.lampB.intensity = n(); d.set(v[i++]!, v[i++]!, v[i++]!); if (d.lengthSq() < 1e-4) d.copy(up); d.normalize();
  sun.position.copy(sun.target.position).addScaledVector(d, far); u.uMoon.value.copy(d); u.uMoonCol.value.copy(sun.color); u.uRim.value.copy(sun.color).multiplyScalar(0.3); u.uFogDeep.value.copy(u.uFogCol.value).multiplyScalar(0.7);
  for (const k of ['uZen', 'uMid', 'uHor', 'uSunC', 'uLit'] as const) c(sky[k].value); sky.uA.value.y = n(); sky.uA.value.w = n(); sky.uB.value.x = n();
}
