/** Hände: In Ruhe knickt kein Handgelenk der Bewohner und Begleiter ab, und die Modelldateien haben keine flachen Hände mehr. */
import { readFileSync, readdirSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import './packs.all';
import './modelle.dateien';
import { figureModel } from '../src/render/figures';
import { RiggedFigure } from '../src/render/figures/figure';
import { qualityFor } from '../src/render/quality';
import { decodeModel } from '../src/render/imported/format';

const root = new URL('../src/render/imported/', import.meta.url);
const files = (dir: string) => readdirSync(new URL(dir, root)).filter((f) => f.endsWith('.bin')).map((f) => f.slice(0, -4));
const head = (dir: string, name: string) => decodeModel(new Uint8Array(readFileSync(new URL(`${dir}/${name}.bin`, root))).slice().buffer);
const folk = files('data').filter((n) => /^(npc|c)_/.test(n) && !/mule|lost/.test(n));

/** Winkel zwischen Unterarm und Hand in Grad */
function bend(f: any, side: 'L' | 'R'): number {
  const id = (n: string) => f.model.rig.id(n + side), a: THREE.Vector3 = f.S.p[id('fore')], b: THREE.Vector3 = f.S.p[id('hand')];
  const rest = new THREE.Vector3(...(f.model.rig.at('hand' + side) as [number, number, number])).sub(new THREE.Vector3(...(f.model.rig.at('fore' + side) as [number, number, number]))).normalize();
  return rest.applyQuaternion(f.S.q[id('hand')]).angleTo(b.clone().sub(a)) * 180 / Math.PI;
}
describe('Hände', () => {
  it('Spiel- und Nahdatei haben dieselbe Handform und Faustmitte', () => {
    const close = new Set(files('close'));
    for (const n of files('data')) { if (!close.has(n)) continue; const a = head('data', n), b = head('close', n); expect(a.hands, n).toEqual(b.hands); }
    expect(folk.filter((n) => !head('data', n).hands)).toEqual([]);
  });
  // Talla stützt sich mit beiden Händen auf den Knauf ihres Schwerts
  it('kein Handgelenk knickt ab', () => {
    const off: string[] = [];
    for (const n of folk) {
      const f: any = new RiggedFigure(figureModel(n, null, 1), qualityFor('high')), worst = { L: 0, R: 0 };
      for (let i = 0; i < 180; i++) { f.tick(1 / 60); if (i > 60) for (const s of ['L', 'R'] as const) worst[s] = Math.max(worst[s], bend(f, s)); }
      for (const s of ['L', 'R'] as const) if (worst[s] > (n === 'npc_talla' ? 65 : 50)) off.push(`${n} ${s} ${worst[s].toFixed(0)}°`); f.dispose();
    }
    expect(off).toEqual([]);
  });
});
