import * as THREE from 'three';
import type { Gate } from '../../contracts/sim';
import { clamp01, damp, smoothstep } from '../../core/math';
import { buildGate, GATE_H } from './objects/gateModels';
import { createMaterials, type FxMat, type Materials, type Solid } from './objects/materials';
import type { EnvCtx, EnvModule } from './types';

const RANGE = 42, LOOKS = ['thorns', 'portcullis', 'veil', 'fire'];
interface GateView { root: THREE.Group; look: string; len: number; stamp: number; draw(closed: boolean, dt: number, t: number): void; dispose(): void }

/** Sperren eines Raums: Dornenhecke, Fallgitter, Schleier, Flammenwand. `closed` wird je Bauart weich umgesetzt. */
function createGate(ctx: EnvCtx, M: Materials, geos: Map<string, THREE.BufferGeometry | null>, g: Gate, start: number): GateView {
  const root = new THREE.Group(), mats: (Solid | FxMat)[] = [], len = Math.max(1.5, g.len), key = `${g.look}/${len.toFixed(1)}`; root.position.set(g.x, ctx.field.heightAt(g.x, g.z) - 0.03, g.z); root.rotation.y = g.rot;
  if (!geos.has(key + 'f')) { const b = buildGate(g.look, ctx.theme, len); geos.set(key + 'f', b.frame?.build() ?? null); geos.set(key + 'm', b.move?.build() ?? null); }
  const mesh = (part: string, m: Solid) => { const q = geos.get(key + part); if (!q) return null; const o = new THREE.Mesh(q, m.mat); o.castShadow = ctx.q.shadows; o.receiveShadow = true; root.add(o); return o; }, solid = (hole: boolean) => { const m = M.solid({ hole }); mats.push(m); return m; };
  let v = start, vel = 0, shake = 0; const base = { root, look: g.look, len: g.len, stamp: 0, dispose() { for (const m of mats) M.free(m); } };
  if (g.look === 'thorns') { // Ranken schieben sich versetzt aus dem Boden und sinken wieder ein
    const m = solid(true), mv = mesh('m', m)!; mesh('f', solid(false)); return { ...base, draw(c, dt, t) { v = damp(v, c ? 1 : 0, c ? 3.2 : 2, dt); if (Math.abs(v - (c ? 1 : 0)) < 0.004) v = c ? 1 : 0; mv.visible = v > 0.01; m.k.z = v >= 1 ? 1 : v * 0.999; mv.castShadow = ctx.q.shadows && v > 0.75; mv.scale.set(1, 0.85 + 0.15 * v, 1); mv.rotation.z = Math.sin(t * 0.8) * 0.006; m.k.x = 0.6 + 0.5 * v; } };
  }
  if (g.look === 'portcullis') { // Gitter fällt mit Schwerkraft, prallt nach, wird langsam hochgezogen
    const m = solid(true), mv = mesh('m', solid(true))!; mesh('f', m); let y = start ? 0 : 1; return { ...base, draw(c, dt, t) { if (c) { vel += dt * 7; y -= vel * dt; if (y <= 0) { y = 0; if (vel > 0.8) shake = 1; vel = vel > 0.8 ? -vel * 0.22 : 0; } } else { vel = 0; y = Math.min(1, y + dt * 0.55); } shake = Math.max(0, shake - dt * 4); mv.position.set(!c && y < 1 ? Math.sin(t * 40) * 0.008 : 0, y * (GATE_H - 0.15) + Math.sin(t * 70) * shake * 0.03, 0); mv.visible = y < 0.999; m.k.x = damp(m.k.x, c ? 1.2 : 0.25, 3, dt); } };
  }
  const fire = g.look === 'fire', H = fire ? 2.1 : 2.6, m = solid(false), n = fire ? 2 : 1, fx: THREE.Mesh[] = [], fm: FxMat[] = []; mesh('f', m); m.k.x = 0.3; const quad = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  for (let i = 0; i < n; i++) { const f = fire ? M.fx('firewall', i ? '#ffa432' : '#ff7a1c', i ? '#e8480e' : '#b01c08') : M.fx('veil', '#b45cff', '#4a18b0'), q = new THREE.Mesh(quad, f.mat); f.k.set(start, i * 3.7, H * (i ? 0.72 : 1), len); q.scale.set(len, f.k.z, 1); q.position.set(0, 0.06, fire ? i * 0.42 - 0.2 : 0); q.renderOrder = 3 + i; root.add(q); mats.push(f); fx.push(q); fm.push(f); }
  return { ...base, dispose() { base.dispose(); quad.dispose(); }, draw(c, dt) { v = clamp01(v + (c ? dt * 1.5 : -dt * 1.2)); const e = smoothstep(v); for (let i = 0; i < n; i++) { fm[i]!.k.x = e; fx[i]!.visible = e > 0.01; } m.k.x = damp(m.k.x, c ? 1.1 : 0.22, 3, dt); } };
}
export function createGates(ctx: EnvCtx): EnvModule {
  const M = createMaterials(ctx), views = new Map<number, GateView>(), geos = new Map<string, THREE.BufferGeometry | null>(), group = new THREE.Group(); let t = 0, stamp = 0; ctx.root.add(group, M.warm);
  return {
    update(dt, f, s) {
      if (!s) return; t += dt; stamp++;
      for (const g of s.state.gates) {
        if (!LOOKS.includes(g.look)) continue; // „hidden“: die Geheimwand zeigt sich selbst
        let v = views.get(g.id); const d = Math.hypot(g.x - f.x, g.z - f.z); if (v && (v.look !== g.look || v.len !== g.len)) { group.remove(v.root); v.dispose(); views.delete(g.id); v = undefined; }
        if (!v) { if (d > RANGE) continue; v = createGate(ctx, M, geos, g, g.closed ? 1 : 0); views.set(g.id, v); group.add(v.root); }
        v.stamp = stamp; v.root.visible = d < RANGE; if (!v.root.visible) continue; v.draw(g.closed, dt, t);
      }
      if (views.size > s.state.gates.length) for (const [id, v] of views) if (v.stamp !== stamp) { group.remove(v.root); v.dispose(); views.delete(id); }
    },
    dispose() { for (const v of views.values()) v.dispose(); views.clear(); for (const g of geos.values()) g?.dispose(); M.dispose(); ctx.root.remove(group, M.warm); },
  };
}
