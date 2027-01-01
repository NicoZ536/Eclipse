/** Ketten in den Filmen: Die Glieder greifen ineinander, statt sich zu drängen, und Windungen liegen nebeneinander. */
import * as THREE from 'three';
import { expect, it } from 'vitest';
import { SUN_AT, SUN_R } from '../src/film/shots';
import { BOND, binding } from '../src/render/film/sets/heaven';
import { paced } from '../src/render/film/sun';

it('eine Bahn nach Metern setzt Schritte in gleichem Abstand', () => { const p = paced((q, o) => { o.set(q * q * 20, 0, 0); }), a = new THREE.Vector3(), b = new THREE.Vector3(); expect(p.length).toBeCloseTo(20, 3); for (let s = 0; s < 19; s++) { p.at(s, a); p.at(s + 1, b); expect(a.distanceTo(b)).toBeCloseTo(1, 2); } });
it.each([[0.3, 0], [1, 0], [1.6, 0.3], [1.9, 1], [2.8, 1]])('die Einschnürung der Hüter bei %f s: kein Glied steckt im anderen', (t, pull) => {
  const c = binding(t, pull), l: THREE.Vector3[] = []; for (let s = 0; s < c.length; s += BOND) { const p = new THREE.Vector3(); c.at(s, p); l.push(p); } expect(l.length).toBeLessThanOrEqual(120);
  for (let i = 0; i < l.length; i++) for (let k = i + 1; k < l.length; k++) { const d = l[i]!.distanceTo(l[k]!); if (k === i + 1) expect(d, `Nachbarn ${i}`).toBeGreaterThan(BOND * (Math.abs(i * BOND - c.stem) < 3 ? 0.65 : 0.8)) /* enger nur am Knick in die erste Windung */; else if (l[i]!.y < 46 && i * BOND > c.stem + 3) expect(d, `${i} und ${k}`).toBeGreaterThan(0.9); }
});
it.each([[0.4, 0], [1, 0], [1.4, 0], [1.6, 0.3], [1.9, 1], [2.8, 1]])('keine Schlinge um die Hüter taucht bei %f s in die Sonne', (t, pull) => {
  const c = binding(t, pull), sun = new THREE.Vector3(...SUN_AT), p = new THREE.Vector3(); for (let s = c.stem; s < c.length; s += 0.5) { c.at(s, p); expect(p.distanceTo(sun) - SUN_R, `bei ${s} m`).toBeGreaterThan(0.45); }
});
it('bis zu einer Stelle der Bahn zählt `upTo` die Meter', () => { const p = paced((q, o) => { o.set(q * q * 20, 0, 0); }); expect(p.upTo(0)).toBe(0); expect(p.upTo(0.5)).toBeCloseTo(5, 1); expect(p.upTo(1)).toBeCloseTo(20, 3); });
