import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { byTurn, setTurn, TURN } from '../src/render/core/order';
import { createFigureMaterial } from '../src/render/figures/core/material';

const item = (material: THREE.Material, o: object = {}) => ({ groupOrder: 0, renderOrder: 0, materialVariant: 0, z: 0, id: 0, material, ...o }), basic = () => new THREE.MeshBasicMaterial();
describe('Reihenfolge des Deckenden', () => {
  it('zeichnet erst Heiles, dann Aufgeschnittenes, zuletzt die Tiefe der Geister', () => {
    const veil = item(setTurn(basic(), TURN.veil)), cut = item(setTurn(basic(), TURN.cut)), a = item(basic()), b = item(basic()); expect([veil, cut, b, a].sort(byTurn)).toEqual([a, b, cut, veil]);
  });
  it('lässt `renderOrder` den Vorrang und gleicht sonst Three.js: Stoff, Tiefe, Nummer', () => {
    const early = item(setTurn(basic(), TURN.cut), { renderOrder: -1 }), m = basic(), near = item(m, { z: 1, id: 9 }), far = item(m, { z: 2, id: 1 }), twin = item(m, { z: 2, id: 3 }); expect([twin, far, near, early].sort(byTurn)).toEqual([early, near, far, twin]);
  });
  it('erkennt `discard` in eigenen Shadern von selbst', () => { const s = (f: string) => item(new THREE.ShaderMaterial({ fragmentShader: f })), cut = s('void main(){ if(x) discard; }'), whole = s('void main(){}'); expect([cut, whole].sort(byTurn)).toEqual([whole, cut]); });
  it('stellt eine sterbende Figur um und eine geheilte zurück', () => { const m = createFigureMaterial(), other = item(basic()), q = item(m.material); expect([other, q].sort(byTurn)[0]).toBe(q); m.cut(true); expect([other, q].sort(byTurn)[0]).toBe(other); m.cut(false); expect([other, q].sort(byTurn)[0]).toBe(q); });
});
