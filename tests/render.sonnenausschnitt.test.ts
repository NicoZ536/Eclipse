/** Schattenkarte: Ihr Ausschnitt deckt das ganze Bild, sonst fehlen in den Ecken Schatten und springen beim Gehen hinein. */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SunFrame } from '../src/render/environment/sunFrame';

const UP = new THREE.Vector3(-Math.SQRT1_2, 0, -Math.SQRT1_2), axes = (el: number) => { const e = (el / 180) * Math.PI, Z = new THREE.Vector3(-Math.cos(e), Math.sin(e), 0), X = new THREE.Vector3().crossVectors(UP, Z).normalize(); return [X, new THREE.Vector3().crossVectors(Z, X), Z] as const; };
/** Spielkamera: 55° Neigung, 35° Bildwinkel, Abstand 21 m mal Zoom */
const look = (aspect: number, zoom: number, x = 0, z = 0) => { const c = new THREE.PerspectiveCamera(35, aspect, 1, 160), d = 21 * zoom, p = (55 / 180) * Math.PI, k = Math.cos(p) * d * Math.SQRT1_2; c.position.set(x + k, Math.sin(p) * d, z + k); c.lookAt(x, 0, z); c.updateMatrixWorld(); return c; };
/** Liegt jeder Punkt des Bilds, am Boden und in den Baumkronen, im Ausschnitt um (cu, cv)? Liefert den größten Überstand in m */
const over = (cam: THREE.PerspectiveCamera, s: SunFrame, f: THREE.Vector3, [X, Y, Z]: ReturnType<typeof axes>) => { let most = -1e9, deep = 0; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) for (const h of [0, -1, 4, 8]) { const d = new THREE.Vector3(i / 4, j / 4, 0.5).unproject(cam).sub(cam.position), g = d.multiplyScalar((h - cam.position.y) / d.y).add(cam.position).sub(f); most = Math.max(most, Math.abs(g.dot(X) - s.u) - s.x, Math.abs(g.dot(Y) - s.v) - s.y); if (h <= 0) deep = Math.max(deep, Math.abs(g.dot(Z) - s.w)); } return [most, deep] as const; };

describe('Ausschnitt der Sonne', () => {
  it('deckt auf jedem Gerät bei jedem Zoom das ganze Bild, mit Rand fürs Beben', () => {
    for (const aspect of [852 / 393, 852 / 283, 1600 / 900, 4 / 3]) for (const zoom of [0.7, 1, 1.4]) for (const el of [31, 40, 50]) { const s = new SunFrame(), a = axes(el), f = new THREE.Vector3(), cam = look(aspect, zoom); s.fit(cam, f, ...a); const [most, deep] = over(cam, s, f, a); expect(most, `${aspect} ${zoom} ${el}`).toBeLessThan(-0.7); expect(deep).toBeLessThan(s.deep + 1); }
  });
  it('bleibt beim Gehen stehen, sonst flimmerten die Schattenränder, und folgt dem Zoom', () => {
    const s = new SunFrame(), a = axes(50), f = new THREE.Vector3(); s.fit(look(2.17, 1), f, ...a); for (let i = 0; i < 200; i++) { f.set(i * 0.09, 0, i * 0.05); expect(s.fit(look(2.17, 1, f.x, f.z), f, ...a)).toBe(false); }
    let fits = 0; for (let i = 0; i <= 100; i++) { const cam = look(2.17, 1 + 0.004 * i, f.x, f.z); if (s.fit(cam, f, ...a)) fits++; expect(over(cam, s, f, a)[0]).toBeLessThan(-0.7); } expect(fits).toBeGreaterThan(2); expect(fits).toBeLessThan(25);
  });
  it('wird bei flachem Blick und weitestem Zoom nicht beliebig grob', () => { const s = new SunFrame(), c = new THREE.PerspectiveCamera(35, 2, 1, 160); c.position.set(6, 1.6, 6); c.lookAt(0, 1.4, 0); c.updateMatrixWorld(); s.fit(c, new THREE.Vector3(), ...axes(50)); expect(s.x).toBeLessThanOrEqual(36); expect(s.y).toBeLessThanOrEqual(36); expect(Number.isFinite(s.u + s.v + s.w)).toBe(true); });
});
