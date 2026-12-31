import * as THREE from 'three';
import type { Gate } from '../../contracts/sim';
import { clamp01, damp, smoothstep } from '../../core/math';
import { buildGate, GATE_H } from './objects/gateModels';
import { stageOnDraw } from '../geo/stages';
import { propCache, propStages, shelf } from '../props';
import { createMaterials, trackSolid, type FxMat, type Materials, type Solid } from './objects/materials';
import type { EnvCtx, EnvModule } from './types';
import { finishSteps, type Steps } from '../figures/core/tables';

const RANGE = 42, LOOKS = ['thorns', 'portcullis', 'veil', 'fire', 'trunk', 'cross', 'bridge', 'wall', 'giant'];
interface GateView { root: THREE.Group; look: string; len: number; stamp: number; draw(closed: boolean, dt: number, t: number): void; dispose(): void }

const spanOf = (g: Pick<Gate, 'len'>) => Math.max(1.5, g.len), keyOf = (g: Pick<Gate, 'look' | 'len'>) => `${g.look}/${spanOf(g).toFixed(1)}`;
/** Modell je Bauart und Länge, einmal je Karte. Es liegt bei den Requisiten im Zwischenspeicher: So bringt es auch der Helfer mit (`propsOf.ts`), und die nächste Karte desselben Gebiets findet es vor. */
function* gateSteps(ctx: EnvCtx, geos: Map<string, THREE.BufferGeometry | null>, g: Pick<Gate, 'look' | 'len'>): Steps {
  const key = keyOf(g), at = (part: string) => `${ctx.theme.id}/tor_${key.replace('/', '_')}/${part}`; if (geos.has(key + 'f')) return;
  for (const part of ['f', 'm']) if (!propCache.has(at(part))) shelf.take?.(at(part));
  if (!propCache.has(at('f')) && !propCache.has(at('m'))) { const b = buildGate(g.look, ctx.theme, spanOf(g)); yield; if (b.frame) propCache.set(at('f'), b.frame.build()); yield; if (b.move) propCache.set(at('m'), b.move.build()); }
  for (const part of ['f', 'm']) { const g = propCache.get(at(part)); geos.set(key + part, g ? propStages(g, ctx.q.tier) : null); yield; } for (const q of [geos.get(key + 'f'), geos.get(key + 'm')]) if (q) { yield; const m = new THREE.Mesh(q); ctx.occluders.track(m); ctx.occluders.untrack(m); } /* rechnet das Raumgitter für die Verdeckung gleich mit */
}
/** Sperren eines Raums: Dornenhecke, Fallgitter, Schleier, Flammenwand. `closed` wird je Bauart weich umgesetzt. */
function createGate(ctx: EnvCtx, M: Materials, geos: Map<string, THREE.BufferGeometry | null>, g: Gate, start: number): GateView {
  const root = new THREE.Group(), mats: (Solid | FxMat)[] = [], shades: THREE.Mesh[] = [], len = spanOf(g), key = keyOf(g); root.position.set(g.x, ctx.field.heightAt(g.x, g.z) - 0.03, g.z); root.rotation.y = g.rot;
  finishSteps(gateSteps(ctx, geos, g));
  const mesh = (part: string, m: Solid) => { const q = geos.get(key + part); if (!q) return null; const o = stageOnDraw(new THREE.Mesh(q, m.mat)); o.castShadow = ctx.q.shadows; o.receiveShadow = true; root.add(o); trackSolid(ctx, o, m); shades.push(o); return o; }, solid = () => { const m = M.solid({ tall: true }); mats.push(m); return m; };
  let v = start, vel = 0, shake = 0; const base = { root, look: g.look, len: g.len, stamp: 0, dispose() { for (const m of mats) M.free(m); for (const o of shades) ctx.occluders.untrack(o); } };
  if (g.look === 'thorns') { // Ranken schieben sich versetzt aus dem Boden und sinken wieder ein
    const m = solid(), mv = mesh('m', m)!; mesh('f', solid()); return { ...base, draw(c, dt, t) { v = damp(v, c ? 1 : 0, c ? 3.2 : 2, dt); if (Math.abs(v - (c ? 1 : 0)) < 0.004) v = c ? 1 : 0; mv.visible = v > 0.01; m.k.z = v >= 1 ? 1 : v * 0.999; mv.castShadow = ctx.q.shadows && v > 0.75; mv.scale.set(1, 0.85 + 0.15 * v, 1); mv.rotation.z = Math.sin(t * 0.8) * 0.006; m.k.x = 0.6 + 0.5 * v; } };
  }
  if (g.look === 'portcullis') { // Gitter schnellt aus den Löchern der Trittplatten, federt nach und sinkt offen ganz in den Boden: über der Durchfahrt hängt nichts
    const m = solid(), mv = mesh('m', solid())!; mesh('f', m); let y = start ? 0 : 1; return { ...base, draw(c, dt, t) { if (c) { vel += dt * 7; y -= vel * dt; if (y <= 0) { y = 0; if (vel > 0.8) shake = 1; vel = vel > 0.8 ? -vel * 0.22 : 0; } } else { vel = 0; y = Math.min(1, y + dt * 0.8); } shake = Math.max(0, shake - dt * 4); mv.position.set(!c && y < 1 ? Math.sin(t * 40) * 0.008 : 0, -y * (GATE_H + 0.15) + Math.sin(t * 70) * shake * 0.03, 0); mv.visible = y < 0.999; m.k.x = damp(m.k.x, c ? 1.2 : 0.25, 3, dt); } };
  }
  if (g.look === 'bridge') { // hochgezogen; fällt um den Fuß nach vorn, schlägt auf und federt einmal nach
    const mv = mesh('m', solid())!; mesh('f', solid()); let a = start ? 0 : Math.PI / 2; return { ...base, draw(c, dt) { if (c) { a = 0; vel = 0; } else if (a < Math.PI / 2 || vel) { vel += dt * (0.5 + 7 * Math.sin(a)); a += vel * dt; if (a >= Math.PI / 2) { a = Math.PI / 2; vel = Math.abs(vel) > 0.9 ? -vel * 0.18 : 0; } } mv.rotation.x = a; mv.position.y = 0.1 + 0.08 * (a / 1.57); } };
  }
  if (g.look === 'giant') { // steht am Rand der Kluft, neigt sich langsam, schlägt drüben auf und federt nach; der dunkle Abgrund darunter verschwindet, sobald der Stamm trägt
    const mv = mesh('m', solid())!, pit = mesh('f', solid()), side = (Math.sin(g.rot) > Math.cos(g.rot) ? 1 : -1) * 2; /* hinten am Rand, damit er niemanden verdeckt */ let a = start ? 0 : Math.PI / 2; return { ...base, draw(c, dt, t) { if (c) { a = 0; vel = 0; } else if (a < Math.PI / 2 || vel) { vel += dt * (0.16 + 1.9 * Math.sin(a)); a += vel * dt; if (a >= Math.PI / 2) { a = Math.PI / 2; vel = Math.abs(vel) > 0.6 ? -vel * 0.12 : 0; } } const k = a / (Math.PI / 2); mv.rotation.set(a, 0, c ? Math.sin(t * 1.1) * 0.008 : 0); mv.position.set(side, -0.25 * smoothstep((k - 0.7) / 0.3), 0); if (pit) pit.visible = k < 0.97; } };
  }
  if (g.look === 'wall') { // sackt schwer in sich zusammen, zittert vorher
    const mv = mesh('m', solid())!; mesh('f', solid()); let y = start ? 0 : 1; return { ...base, draw(c, dt, t) { if (c) { y = 0; vel = 0; } else if (y < 1) { vel += dt * 2.6; y = Math.min(1, y + vel * dt); } mv.visible = y < 1; mv.position.set(y > 0 && y < 1 ? Math.sin(t * 51) * 0.05 : 0, -y * 2.7, 0); mv.rotation.x = y * 0.16; } };
  }
  if (g.look === 'trunk' || g.look === 'cross') { // steht neben der Straße, kippt um den Fuß, schlägt auf und federt einmal nach
    const mv = mesh('m', solid())!, f = mesh('f', solid()); mv.position.x = -len / 2; if (f) f.position.x = -len / 2; let a = start ? 0 : 1.52; return { ...base, draw(c, dt) { if (!c) { a = 1.52; vel = 0; } else if (a > 0 || vel) { vel += dt * (0.8 + 5.5 * Math.cos(a)); a -= vel * dt; if (a <= 0) { a = 0; vel = vel > 0.9 ? -vel * 0.16 : 0; } } mv.rotation.z = a; } };
  }
  // Flammen und Schleier: kurze, zur Kamera gedrehte Bahnen entlang der Schwelle, dazu ein gefülltes Bodenband. So bleibt die Sperre aus jeder Richtung sichtbar.
  const fire = g.look === 'fire', m = solid(), fx = fire ? M.fx('firewall', '#ff7a1c', '#d8440c') : M.fx('veil', '#b45cff', '#4a18b0'), bed = fire ? M.fx('bed', '#ff8a24', '#8a3410') : M.fx('bed', '#b45cff', '#3a1688'), tongues = strips(len, g.rot, fire ? 0.72 : 0.68, fire ? 0.2 : 0.1), flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).deleteAttribute('normal'), wall = new THREE.Mesh(tongues, fx.mat), floor = new THREE.Mesh(flat, bed.mat);
  mesh('f', m); m.k.x = 0.3; mats.push(fx, bed); fx.k.set(start, 0, fire ? 2.1 : 2.5, len); bed.k.set(start, 0, fire ? 0 : 1, len); floor.scale.set(len, 1, 1.1); floor.position.y = fire ? 0.1 : 0.14; floor.renderOrder = 2; wall.position.y = 0.06; wall.renderOrder = 3; root.add(floor, wall);
  return { ...base, dispose() { base.dispose(); tongues.dispose(); flat.dispose(); }, draw(c, dt) { v = clamp01(v + (c ? dt * 1.5 : -dt * 1.2)); fx.k.x = smoothstep(v); bed.k.x = smoothstep(v * 1.6); wall.visible = floor.visible = v > 0.01; m.k.x = damp(m.k.x, c ? 1.1 : 0.22, 3, dt); } };
}
/** Bahnen als Vierecke mit eigenem Fußpunkt; Reihenfolge von hinten nach vorn, weil die Kamera fest im Südosten steht */
function strips(len: number, rot: number, step: number, jitter: number): THREE.BufferGeometry {
  const n = Math.max(2, Math.round((len - 0.3) / step)), near = Math.cos(rot) - Math.sin(rot) >= 0 ? 1 : -1, pos: number[] = [], at: number[] = [], idx: number[] = [], h = (i: number) => { const q = Math.sin(i * 127.1 + 3.7) * 43758.5453; return q - Math.floor(q); };
  for (let i = 0; i < n; i++) { const x = near * (-len / 2 + 0.15 + ((i + 0.5) / n) * (len - 0.3)), z = (h(i) - 0.5) * 2 * jitter, b = i * 4; for (const [u, w] of [[-0.8, 0], [0.8, 0], [0.8, 2.7], [-0.8, 2.7]] as const) { pos.push(u, w, 0); at.push(x, z, h(i + 40), (i % 2 ? 0.74 : 0.96) + h(i + 80) * 0.24); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 8), 2)); g.setAttribute('aC', new THREE.Float32BufferAttribute(at, 4)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), len / 2 + 3); return g;
}
export const createGates = (ctx: EnvCtx): EnvModule => finishSteps(gatesSteps(ctx));
export function* gatesSteps(ctx: EnvCtx): Steps<EnvModule> {
  const M = createMaterials(ctx), views = new Map<number, GateView>(), geos = new Map<string, THREE.BufferGeometry | null>(), group = new THREE.Group(); let t = 0, stamp = 0; ctx.root.add(group, M.warm);
  // Jede Bauart und Länge einmal beim Laden bauen: Ein Gitter kostet so viel Rechenzeit wie viele Bilder und entstand sonst genau beim Betreten des Kampfraums. Die Muster stehen bis zum ersten echten Bild da, damit auch ihre Programme gezeichnet sind.
  let samples: GateView[] = []; for (const g of new Map(ctx.map.gates.filter((g) => LOOKS.includes(g.look)).map((g) => [keyOf(g), g])).values()) { yield* gateSteps(ctx, geos, g); samples.push(createGate(ctx, M, geos, { ...g, id: -1 }, 1)); yield; } for (const v of samples) group.add(v.root);
  const clear = () => { for (const v of samples) { group.remove(v.root); v.dispose(); } samples = []; };
  return {
    update(dt, f, s) {
      if (!s) return; if (samples.length) clear(); t += dt; stamp++;
      for (const g of s.state.gates) {
        if (!LOOKS.includes(g.look)) continue; // „hidden“: die Geheimwand zeigt sich selbst
        let v = views.get(g.id); const d = Math.hypot(g.x - f.x, g.z - f.z); if (v && (v.look !== g.look || v.len !== g.len)) { group.remove(v.root); v.dispose(); views.delete(g.id); v = undefined; }
        if (!v) { if (d > RANGE) continue; v = createGate(ctx, M, geos, g, g.closed ? 1 : 0); views.set(g.id, v); group.add(v.root); }
        v.stamp = stamp; v.root.visible = d < RANGE; if (!v.root.visible) continue; v.draw(g.closed, dt, t);
      }
      if (views.size > s.state.gates.length) for (const [id, v] of views) if (v.stamp !== stamp) { group.remove(v.root); v.dispose(); views.delete(id); }
    },
    dispose() { clear(); for (const v of views.values()) v.dispose(); views.clear(); for (const g of geos.values()) g?.dispose(); /* gibt nur den Grafikspeicher frei */ M.dispose(); ctx.root.remove(group, M.warm); },
  };
}
