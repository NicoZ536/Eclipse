/** Drehungen mit veränderlichem Tempo laufen weiter, statt beim Wechsel zu springen; auch spät im Spiel, wenn die Laufzeit groß ist. */
import './packs.all';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { World } from '../src/sim/World';
import type { GameSession } from '../src/contracts/app';
import type { Interactable } from '../src/contracts/sim';
import { createWorldUniforms } from '../src/render/core/world';
import { buildField } from '../src/render/environment/field';
import { createInteractables } from '../src/render/environment/interactables';
import { Occluders } from '../src/render/environment/occluders';
import { THEMES } from '../src/render/environment/theme';
import type { EnvCtx } from '../src/render/environment/types';
import { spec } from './helpers';
import { turning } from '../src/render/figures/anim/turning';

describe('Drehung mit wechselndem Tempo', () => {
  it('läuft stetig weiter und dreht je Bild nie weiter als Tempo mal Zeit', () => {
    const angle = turning(), S = {} as never, dt = 1 / 60; let last = NaN;
    for (let i = 0; i < 600; i++) { const t = 900 + i * dt, rate = i < 200 ? 0.5 : i < 260 ? 0.5 + ((i - 200) / 60) * 1.1 : 1.6, v = angle({ S, t, dt }, 'a', rate); expect(angle({ S, t, dt }, 'a', rate)).toBe(v); /* zweiter Aufruf im selben Bild zählt nicht */ if (i) expect(v - last).toBeCloseTo(rate * dt, 6); else expect(v).toBe(450); last = v; }
  });
  it('keine Figur rechnet Laufzeit mal Tempo aus einem weichen oder umspringenden Wert', () => {
    const dir = 'src/render/figures/models/', bad: string[] = [];
    for (const f of readdirSync(dir)) readFileSync(dir + f, 'utf8').split('\n').forEach((l, i) => { for (const m of l.matchAll(/\b(?:c\.|x\.)t \* \(([^()]*)\)/g)) { /* Nummern (i, j, b, n) und die Seite (g > 0) stehen fest */ const names = m[1]!.replace(/g > 0/g, '').match(/[a-z_][\w.]*/gi) ?? []; if (names.some((n) => !/^[ijbn]$/.test(n))) bad.push(`${f}:${i + 1} ${m[0]}`); } }); expect(bad).toEqual([]);
  });
});

describe('Schreine', () => {
  for (const kind of ['shrine', 'cursed_shrine'] as const) it(`${kind}: Die Kugel dreht sich beim Benutzen schneller, wirbelt aber nicht, auch nach zehn Minuten`, () => {
    const w = new World(spec('woods', 3)), u = createWorldUniforms(), ctx = { root: new THREE.Group(), map: w.map, field: buildField(w.map), theme: THEMES.woods, q: { tier: 'medium', shadows: true, detail: 1 }, u, occluders: new Occluders(), place() {}, light() {}, material: () => new THREE.MeshLambertMaterial() } as unknown as EnvCtx, mod = createInteractables(ctx, true), cam = new THREE.PerspectiveCamera(), f = new THREE.Vector3(5, 0, 5), dt = 1 / 60;
    const i = { id: 1, kind, x: 6, z: 5, rot: 0, radius: 1.2, state: 0, prompt: 'x', hold: 1, roomId: 0, progress: 0, data: {} } as Interactable; w.state.interactables = [i]; const s = { role: 'solo', state: w.state, map: w.map, localId: 1, alpha: 1 } as unknown as GameSession; let orb: THREE.Object3D | null = null, last = NaN, most = 0, sum = 0;
    mod.update!(600, f, s, cam); // zehn Minuten später
    for (let n = 0; n < 240; n++) { u.uTime.value += dt; w.state.time += dt; i.progress = n < 60 ? 0 : Math.min(1, (n - 60) / 60); if (n >= 120) { i.state = 2; i.progress = 0; } mod.update!(dt, f, s, cam); if (!orb) ctx.root.traverse((o) => { if (Math.abs(o.rotation.y) > 0 && o.position.y > 0.9) orb ??= o; }); if (!orb) continue; const y = (orb as THREE.Object3D).rotation.y; if (!Number.isNaN(last)) { most = Math.max(most, Math.abs(y - last)); sum += y - last; } last = y; }
    expect(orb).not.toBeNull(); expect(sum).toBeGreaterThan(0.5); expect(most).toBeLessThan(0.15); mod.dispose();
  });
});
