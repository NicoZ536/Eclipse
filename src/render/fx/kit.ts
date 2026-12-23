import * as THREE from 'three';
import type { GameSession } from '../../contracts/app';
import { lerp } from '../../core/math';
import type { Burst, FxCtx, FxKit } from './types';
import { BEAM, createBeams } from './beams';
import { createDecals } from './decals';
import { Forms } from './forms';
import { createParticles } from './particles';
import { DANGERS, FIGS, fxUniforms } from './pool';
import { createSlashes } from './slashes';
import { createSolids } from './solids';
import { TINT } from './palette';

export interface FxKitImpl extends FxKit { update(dt: number, cam: THREE.Camera, s?: GameSession | null): void; reset(): void; dispose(): void }
/** Helden zuerst, dann Gegner bis 6 m, dann bis 13 m */
const RANGES = [0, 6, 13];
/** Zeichenwerkzeuge der Effekte: je Werkzeug ein instanzierter Drawcall, Bewegung zustandslos auf der GPU, unsichtbar wenn leer. */
export function createKit(ctx: FxCtx): FxKitImpl {
  const time: THREE.IUniform<number> = { value: 1 }, u = fxUniforms(ctx, time), par = createParticles(ctx, u, time), dec = createDecals(ctx, u, time), bea = createBeams(ctx, u, time), sla = createSlashes(ctx, u, time), sol = createSolids(ctx, u, time), all = [par, dec, bea, sla, sol], figs = u.uFig!.value as Float32Array, dangA = u.uDangA!.value as Float32Array, dangR = u.uDangR!.value as Float32Array, v = new THREE.Vector3(); let dangers = 0, dangersLast = 0; const quad = (d: Float32Array, i: number, x: number, y: number, z: number, w: number) => { i *= 4; d[i] = x; d[i + 1] = y; d[i + 2] = z; d[i + 3] = w; };
  /** nächste Figuren im Ansichtsraum: Helden immer, Gegner nach Nähe zur Bildmitte */
  const place = (cam: THREE.Camera, s: GameSession | null | undefined) => {
    let n = 0; const f = ctx.u.uFocus.value; if (s) for (const range of RANGES) for (const a of s.state.actors) { if (n >= FIGS) break; const hero = a.kind === 'player', d = Math.abs(a.x - f.x) + Math.abs(a.z - f.z); if (a.dead || (range === 0) !== hero || (!hero && (range === 6 ? d >= 6 : d < 6 || d >= 13)) || d > 22) continue; const x = lerp(a.px, a.x, s.alpha), z = lerp(a.pz, a.z, s.alpha); v.set(x, ctx.heightAt(x, z) + a.y + 0.95 * a.scale, z).applyMatrix4(cam.matrixWorldInverse); quad(figs, n++, v.x, v.y, 0.62 * Math.min(2.4, a.scale), 0); }
    for (; n < FIGS; n++) quad(figs, n, 1e4, 1e4, 0, 0);
  };
  /** weit außerhalb des Bildes gar nicht erst anlegen */
  const seen = (x: number, z: number) => { const f = ctx.u.uFocus.value; return Math.abs(x - f.x) < 34 && Math.abs(z - f.z) < 34; };
  /** Auf dem Schnee der Frostkrone wirbelt kein Staub: Was die Rezepte als Staub melden, wird Pulverschnee */ let white = false; const snowy = (b: Burst) => { if (white && b.color === TINT.dust) { b.color = '#eef4fb'; b.color2 = '#7d8cbe'; } return b; };
  const forms = new Forms((x, z) => ctx.heightAt(x, z));
  return {
    ctx, forms, emit(b) { if (seen(b.x, b.z)) par.emit(snowy(b)); }, decal(d) { if (seen(d.x, d.z)) dec.decal(d); }, hold: par.hold, debris(b) { if (seen(b.x, b.z)) sol.debris(b); }, rise(b) { if (seen(b.x, b.z)) sol.rise(b); }, beam(x1, y1, z1, x2, y2, z2, c, w, life, jag) { if (seen(x1, z1) || seen(x2, z2)) bea.beam(x1, y1, z1, x2, y2, z2, c, w, life, jag); },
    slash(x, y, z, dir, r, arc, c, life, o) { if (seen(x, z)) sla.slash(x, y, z, dir, r, arc, c, life, o); }, link: bea.link,
    danger(x1, z1, x2, z2, r) { if (dangers < DANGERS && seen(x1, z1)) { quad(dangA, dangers, x1, z1, x2, z2); dangR[dangers++] = r; } },
    lance(x, y, z, dir, len, width, color, life, hdr = 2) { bea.add(x, y, z, x + Math.sin(dir) * len, y, z + Math.cos(dir) * len, color, width, life, 0, BEAM.lance, hdr); },
    pillar(x, z, height, radius, color, life, hdr = 1.6) { const y = ctx.heightAt(x, z); bea.add(x, y, z, x, y + height, z, color, radius, life, 0, BEAM.pillar, hdr); },
    update(dt, cam, s) { time.value += dt; white = s?.state.spec?.regionId === 'frostcrown'; par.lead(dt); place(cam, s); for (let i = dangers; i < dangersLast; i++) { quad(dangA, i, 1e4, 1e4, 1e4, 1e4); dangR[i] = 0; } dangersLast = dangers; dangers = 0; for (const w of all) w.pool.flush(time.value); },
    reset() { time.value = 1; dangers = 0; dangersLast = DANGERS; par.reset(); dec.reset(); forms.clear(); for (const w of all) w.pool.clear(); },
    dispose() { for (const w of all) w.dispose(); },
  };
}
