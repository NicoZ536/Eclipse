/** Listen gehen nur bei Änderung an die Grafikkarte, und nie seltener als nötig. */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { rememberLists } from '../src/render/core/uniformLists';

const FLOAT = 0x1406, VEC4 = 0x8b52, MAT4 = 0x8b5c, SAMPLER = 0x8b5e;
function program(type: number, size: number | undefined, ready = true) {
  const sent: unknown[] = [], u = { type, size, setValue: (_gl: unknown, v: unknown) => { sent.push(v); } }, p = { ready, isReady: () => p.ready, getUniforms: () => ({ seq: [{ seq: [u] }] }) }; return { p, u, sent };
}
const gl = (...programs: unknown[]) => ({ info: { programs } }) as unknown as THREE.WebGLRenderer;
describe('Listen je Programm', () => {
  it('schickt gleiche Vektoren und Matrizen einmal, geänderte sofort, auch wenn dieselbe Liste weiterverwendet wird', () => {
    const a = program(VEC4, 2), b = program(MAT4, 1), v = [new THREE.Vector4(1, 2, 3, 4), new THREE.Vector4()], m = [new THREE.Matrix4()]; expect(rememberLists(gl(a.p, b.p))).toBe(true);
    for (let i = 0; i < 3; i++) { a.u.setValue(null, v); b.u.setValue(null, m); } expect([a.sent.length, b.sent.length]).toEqual([1, 1]);
    v[1]!.w = 0.5; m[0]!.elements[14] = 7; a.u.setValue(null, v); b.u.setValue(null, m); expect([a.sent.length, b.sent.length]).toEqual([2, 2]); // zweite Stelle, letzte Zahl
    a.u.setValue(null, v.map((q) => q.clone())); expect(a.sent.length).toBe(2); a.u.setValue(null, [v[1]!, v[0]!]); expect(a.sent.length).toBe(3);
  });
  it('vergleicht auch flache Zahlenlisten und richtet jedes Programm nur einmal ein', () => {
    const a = program(FLOAT, 3), v = new Float32Array([1, 2, 3]), g = gl(a.p); rememberLists(g); rememberLists(g); a.u.setValue(null, v); a.u.setValue(null, v); expect(a.sent.length).toBe(1); v[2] = 4; a.u.setValue(null, v); expect(a.sent.length).toBe(2);
  });
  it('lässt Einzelwerte und Texturlisten in Ruhe: Die belegen beim Setzen ihre Plätze', () => { for (const q of [program(VEC4, undefined), program(SAMPLER, 2)]) { const set = q.u.setValue; rememberLists(gl(q.p)); expect(q.u.setValue).toBe(set); } });
  it('fragt kein Programm, das noch übersetzt wird, sondern kommt wieder', () => {
    const a = program(VEC4, 1, false), set = a.u.setValue, g = gl(a.p); expect(rememberLists(g)).toBe(false); expect(a.u.setValue).toBe(set); a.p.ready = true; expect(rememberLists(g)).toBe(true); expect(a.u.setValue).not.toBe(set);
  });
});
