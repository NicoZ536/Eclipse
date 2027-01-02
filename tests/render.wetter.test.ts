/** Wetter in Bewegung: Zu Beginn eines Kampfes frischt der Wind auf. Laub, Regen, Asche und Nebel ziehen dann schneller, springen aber nicht. */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { createWorldUniforms } from '../src/render/core/world';
import { buildField } from '../src/render/environment/field';
import { THEMES } from '../src/render/environment/theme';
import type { EnvCtx } from '../src/render/environment/types';
import { createWeather } from '../src/render/environment/weather';
import { generateLevel } from '../src/sim/world/generator';

const sky = (regionId: 'woods' | 'sanctum' | 'ashlands') => {
  const map = generateLevel({ regionId, seed: 7, difficulty: 'wanderer', buildings: { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 } }), root = new THREE.Group(), u = createWorldUniforms(); u.uTime.value = 1800; u.uMood.value.set(0, 0, 0, 1);
  const mod = createWeather({ root, map, u, theme: THEMES[regionId], q: { tier: 'medium', particles: 1 }, field: buildField(map) } as unknown as EnvCtx); return { u, mod, mats: root.children.map((o) => (o as THREE.Mesh).material as THREE.ShaderMaterial) };
};

describe('Wetter', () => {
  for (const region of ['woods', 'sanctum', 'ashlands'] as const) it(`${region}: Frischt der Wind auf, zieht alles schneller, nichts springt`, () => {
    const { u, mod, mats } = sky(region), moved = mats.filter((m) => m.uniforms.uDrift), f = new THREE.Vector3(), dt = 1 / 60; expect(moved.length).toBe(2); let last = moved[0]!.uniforms.uDrift!.value as number; expect(last).toBe(1800);
    for (let i = 0; i < 240; i++) { const wind = 1 + 1.7 * Math.min(1, i / 60); u.uTime.value += dt; u.uMood.value.w = wind; mod.update!(dt, f, null, null as never); const now = moved[0]!.uniforms.uDrift!.value as number; expect(now - last).toBeCloseTo(dt * wind, 9); for (const m of moved) expect(m.uniforms.uDrift!.value).toBe(now); last = now; }
  });
  it('Kein Weg rechnet Laufzeit mal Windstärke', () => {
    for (const m of sky('ashlands').mats) { const src = m.vertexShader.replace(/\/\*[\s\S]*?\*\//g, ''); expect(src).not.toMatch(/\b(?:t|k|uTime)\*[^,;+]*(?:\bw\b(?!\.)|uMood)/); expect(src).not.toMatch(/\bt\*v\.[xz]/); }
  });
  it('Ein Teilchen blendet als Ganzes aus: Keine Ecke bleibt zurück und zieht es zu einem Strahl quer durchs Bild', () => {
    const src = sky('ashlands').mats.map((m) => m.vertexShader.replace(/\/\*[\s\S]*?\*\//g, '')).find((v) => v.includes('-99.'))!, body = src.slice(src.indexOf('void main'));
    /* c ist die Mitte, für alle vier Ecken gleich: Was von der Ecke q abhängt, steht nur in off */ expect(body).not.toMatch(/\bc(?:\.[xyz]+)?\s*\+?=[^;]*\bq\b/); expect(body).not.toMatch(/\bvA\s*\*?=[^;]*\bq\b/); expect(body).toMatch(/if\(vA<\.02\)\{ c=vec3\(0\.,-99\.,0\.\); off=vec3\(0\.\); \}/); expect(body).toContain('vec4(c+off,1.)');
  });
});
