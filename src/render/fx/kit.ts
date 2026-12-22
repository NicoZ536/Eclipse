import * as THREE from 'three';
import type { FxCtx, FxKit } from './types';
import { BEAM, createBeams } from './beams';
import { createDecals } from './decals';
import { createParticles } from './particles';
import { fxUniforms } from './pool';
import { createSlashes } from './slashes';

export interface FxKitImpl extends FxKit { update(dt: number, cam: THREE.Camera): void; reset(): void; dispose(): void }
/** Zeichenwerkzeuge der Effekte: je Werkzeug ein instanzierter Drawcall, Bewegung zustandslos auf der GPU, unsichtbar wenn leer. */
export function createKit(ctx: FxCtx): FxKitImpl {
  const time: THREE.IUniform<number> = { value: 1 }, u = fxUniforms(ctx, time), par = createParticles(ctx, u, time), dec = createDecals(ctx, u, time), bea = createBeams(ctx, u, time), sla = createSlashes(ctx, u, time), all = [par, dec, bea, sla];
  /** weit außerhalb des Bildes gar nicht erst anlegen */
  const seen = (x: number, z: number) => { const f = ctx.u.uFocus.value; return Math.abs(x - f.x) < 34 && Math.abs(z - f.z) < 34; };
  return {
    ctx, emit(b) { if (seen(b.x, b.z)) par.emit(b); }, decal(d) { if (seen(d.x, d.z)) dec.decal(d); }, beam(x1, y1, z1, x2, y2, z2, c, w, life, jag) { if (seen(x1, z1) || seen(x2, z2)) bea.beam(x1, y1, z1, x2, y2, z2, c, w, life, jag); },
    slash(x, y, z, dir, r, arc, c, life, o) { if (seen(x, z)) sla.slash(x, y, z, dir, r, arc, c, life, o); }, link: bea.link,
    lance(x, y, z, dir, len, width, color, life, hdr = 2) { bea.add(x, y, z, x + Math.sin(dir) * len, y, z + Math.cos(dir) * len, color, width, life, 0, BEAM.lance, hdr); },
    pillar(x, z, height, radius, color, life, hdr = 1.6) { const y = ctx.heightAt(x, z); bea.add(x, y, z, x, y + height, z, color, radius, life, 0, BEAM.pillar, hdr); },
    update(dt) { time.value += dt; for (const w of all) w.pool.flush(time.value); },
    reset() { time.value = 1; for (const w of all) w.pool.clear(); },
    dispose() { for (const w of all) w.dispose(); },
  };
}
