import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ProgramAnchor } from '../src/render/core/anchor';
import { Geo } from '../src/render/geo/Geo';
import { box } from '../src/render/geo/Part';
import { primerGeometry } from '../src/render/geo/primer';

describe('Ruckeln vermeiden', () => {
  it('Vorwärmpunkt hat dasselbe Attributformat wie jedes Weltmodell', () => {
    const real = new Geo().add(box(1, 1, 1), { c: '#888888' }).build(), dot = primerGeometry(), form = (g: THREE.BufferGeometry) => Object.fromEntries(Object.entries(g.attributes).map(([k, a]) => [k, `${a.array.constructor.name} ${a.itemSize} ${a.normalized}`]));
    expect(form(dot)).toEqual(form(real));
  });
  it('von jeder Shaderfassung überlebt genau ein Material den Abbau', () => {
    const make = (code: string) => new THREE.ShaderMaterial({ fragmentShader: code }), scene = new THREE.Scene(), anchor = new ProgramAnchor(), gone: string[] = [], add = (name: string, code: string) => { const m = make(code); m.addEventListener('dispose', () => gone.push(name)); scene.add(new THREE.Mesh(undefined, m)); return m; };
    const a = add('a', 'void main(){}'), b = add('b', 'void main(){}'), c = add('c', 'void main(){ }'); anchor.hold(scene, 'medium'); anchor.hold(scene, 'medium'); for (const m of [a, b, c]) m.dispose(); expect(gone).toEqual(['b']); expect(anchor.size).toBe(2);
    scene.clear(); const d = add('d', 'void main(){}'); anchor.hold(scene, 'medium'); d.dispose(); expect(gone).toEqual(['b', 'd']);
  });
});
