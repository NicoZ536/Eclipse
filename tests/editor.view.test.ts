import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { STUB, View } from '../src/editor/game/view';

/** Bild von 1000 × 800 Punkten, Kamera zehn Meter vor dem Ursprung */
function look(): View {
  const cam = new THREE.PerspectiveCamera(35, 1000 / 800, 0.1, 200); cam.position.set(0, 0, 10); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
  return new View({ cam, update() {}, focus: new THREE.Vector3() } as never, { domElement: { clientWidth: 1000, clientHeight: 800 } } as never);
}
const at = { x: 0, y: 0, z: 0 }, tilt = (deg: number) => ({ x: Math.cos((deg * Math.PI) / 180), y: 0, z: Math.sin((deg * Math.PI) / 180) });

describe('Ziehen im Bild', () => {
  const v = look(), m = v.scaleAt(0, 0, 0);
  it('eine Achse quer zum Blick folgt der Maus Punkt für Punkt', () => { expect(v.along(at, tilt(0), 20, 0) / (20 * m)).toBeCloseTo(1, 2); });
  it('eine schräge Achse schießt nicht davon', () => { for (let deg = 0; deg <= 90; deg += 5) expect(Math.abs(v.along(at, tilt(deg), 20, 0)), `${deg}°`).toBeLessThanOrEqual(20 * m * 1.53); });
  it('zieht in die richtige Richtung, auch gegen die Achse', () => { expect(v.along(at, tilt(60), 10, 0)).toBeGreaterThan(0); expect(v.along(at, tilt(60), -10, 0)).toBeLessThan(0); expect(v.along(at, tilt(0), 0, 30)).toBeCloseTo(0, 3); });
  it('eine Achse genau aufs Auge gilt als nicht greifbar', () => { expect(v.slope(at, { x: 0, y: 0, z: 1 }).share).toBeLessThan(STUB); expect(v.slope(at, tilt(30)).share).toBeGreaterThan(STUB); });
  it('kürzt Wege auf einer flach gesehenen Ebene und lässt kurze in Ruhe', () => { const far = v.hold(at, { x: 30, y: 0, z: 40 }, 10, 0); expect(Math.hypot(far.x, far.z)).toBeCloseTo(10 * m * 2.5, 5); expect(far.x / far.z).toBeCloseTo(0.75, 5); expect(v.hold(at, { x: 5 * m, y: 0, z: 0 }, 10, 0).x).toBeCloseTo(5 * m, 9); });
});
