import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { installShadowOnly, shadowOnly } from '../src/render/core/shadowOnly';

describe('Reine Schattenwerfer', () => {
  it('werden im Schattendurchgang gezeichnet, im Hauptbild weder gezeichnet noch übersetzt', () => {
    const only = shadowOnly(new THREE.MeshBasicMaterial()), plain = new THREE.MeshBasicMaterial(), scene = new THREE.Scene(), a = new THREE.Mesh(new THREE.BufferGeometry(), only), b = new THREE.Mesh(new THREE.BufferGeometry(), plain); scene.add(a, b);
    const compiled: unknown[] = []; let inShadow = false; const gl = { shadowMap: { render: () => { inShadow = only.visible; } }, compile: (s: THREE.Object3D) => { s.traverse((o) => { const m = (o as THREE.Mesh).material; if (m) compiled.push(m); }); return new Set(); } } as unknown as THREE.WebGLRenderer;
    installShadowOnly(gl); gl.compile(scene, new THREE.Camera()); expect(compiled).toEqual([plain]); expect(a.material).toBe(only); expect(only.visible).toBe(false);
    (gl.shadowMap as unknown as { render(): void }).render(); expect(inShadow).toBe(true); expect(only.visible).toBe(false);
  });
  it('bekommen ihren Stoff auch zurück, wenn das Übersetzen scheitert', () => {
    const only = shadowOnly(new THREE.MeshBasicMaterial()), m = new THREE.Mesh(new THREE.BufferGeometry(), only), gl = { shadowMap: { render() {} }, compile() { throw new Error('verloren'); } } as unknown as THREE.WebGLRenderer;
    installShadowOnly(gl); expect(() => gl.compile(m, new THREE.Camera())).toThrow('verloren'); expect(m.material).toBe(only);
  });
});
