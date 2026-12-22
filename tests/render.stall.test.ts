import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Geo } from '../src/render/geo/Geo';
import { box } from '../src/render/geo/Part';
import { primerGeometry } from '../src/render/geo/primer';

describe('Ruckeln vermeiden', () => {
  it('Vorwärmpunkt hat dasselbe Attributformat wie jedes Weltmodell', () => {
    const real = new Geo().add(box(1, 1, 1), { c: '#888888' }).build(), dot = primerGeometry(), form = (g: THREE.BufferGeometry) => Object.fromEntries(Object.entries(g.attributes).map(([k, a]) => [k, `${a.array.constructor.name} ${a.itemSize} ${a.normalized}`]));
    expect(form(dot)).toEqual(form(real));
  });
});
