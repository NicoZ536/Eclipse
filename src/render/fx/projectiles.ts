/** Geschosse: gestochener Körper oder gezeichneter Kopf, Schweif aus der wahren Flugbahn, Bodenmarke und Licht. */
import * as THREE from 'three';
import type { Element } from '../../contracts/ids';
import type { Projectile } from '../../contracts/sim';
import { lerp } from '../../core/math';
import { drawMaterial, InstMesh, palHex, palIndex, SolidBatch, unitQuad, zoneUniforms, type Pal } from './zonesGl';
import { SHOT, shotGeometries } from './projectilesModels';
import { HEAD, HEAD_FRAG, HEAD_VERT, TRAIL_FRAG, TRAIL_VERT, type HeadStyle } from './projectilesShader';
import { SPR, type FxKit, type FxModule } from './types';

interface Look {
  pal: Pal; body?: keyof typeof SHOT; bodyScale?: number; /** Umdrehungen je Sekunde: Roll oder Überschlag */ roll?: number; tumble?: number; head?: HeadStyle; /** Halblänge des Kopfes in m */ size?: number;
  /** 0 Striche, 1 Flamme, 2 Schlingen, 3 Blitz */ trail: 0 | 1 | 2 | 3; width: number; len: number; light: number; spark?: number;
}
const L: Record<string, Look> = {
  arrow: { pal: 'physical', body: 'arrow', roll: 1.2, trail: 0, width: 0.16, len: 2.4, light: 0 }, heavy_arrow: { pal: 'gold', body: 'heavy', roll: 1.6, trail: 0, width: 0.34, len: 4, light: 8 },
  thorn: { pal: 'poison', body: 'thorn', roll: 2, trail: 0, width: 0.18, len: 1.6, light: 2 }, bone: { pal: 'physical', body: 'bone', tumble: 2.4, trail: 0, width: 0.24, len: 1.4, light: 0 }, boulder: { pal: 'physical', body: 'boulder', tumble: 1, trail: 0, width: 0.6, len: 2, light: 0 },
  dagger: { pal: 'physical', body: 'dagger', roll: 0, tumble: 0, trail: 0, width: 0.2, len: 2, light: 2 }, blade: { pal: 'shadow', body: 'dagger', tumble: 3, trail: 0, width: 0.4, len: 2, light: 4 },
  ice: { pal: 'ice', body: 'ice', roll: 0.8, head: 'aura', size: 0.95, trail: 0, width: 0.24, len: 1.9, light: 7, spark: SPR.shard }, water: { pal: 'water', body: 'lance', roll: -1.6, head: 'aura', size: 1, trail: 2, width: 0.24, len: 1.9, light: 5 },
  fire: { pal: 'fire', head: 'fire', size: 0.92, trail: 1, width: 0.2, len: 1.7, light: 14, spark: SPR.streak }, shadow: { pal: 'shadow', head: 'shadow', size: 0.95, trail: 2, width: 0.3, len: 2, light: 9 }, arcane: { pal: 'arcane', head: 'arcane', size: 0.62, trail: 2, width: 0.17, len: 2.2, light: 9 },
  lightning: { pal: 'lightning', head: 'bolt', size: 1.25, trail: 3, width: 0.36, len: 3, light: 16 }, spirit: { pal: 'spirit', head: 'spirit', size: 0.85, trail: 2, width: 0.2, len: 1.8, light: 8 }, poison: { pal: 'poison', head: 'poison', size: 0.85, trail: 1, width: 0.15, len: 1.3, light: 5 },
  orb: { pal: 'eclipse', head: 'orb', size: 1, trail: 2, width: 0.34, len: 1.6, light: 16 }, crescent: { pal: 'physical', head: 'crescent', size: 1.1, trail: 0, width: 0.8, len: 1.4, light: 6 }, physical: { pal: 'physical', body: 'dagger', trail: 0, width: 0.18, len: 1.6, light: 0 },
};
const RULES: [RegExp, string][] = [[/heavy_?arrow|ballista|bolt_heavy/, 'heavy_arrow'], [/arrow|quarrel/, 'arrow'], [/thorn|spine|needle/, 'thorn'], [/bone|skull/, 'bone'], [/boulder|rock|stone/, 'boulder'], [/orb|sphere|comet|moon/, 'orb'], [/wave|crescent|slash|arc$/, 'crescent'], [/dagger|knife|shuriken|star$/, 'dagger'], [/blade|sword|axe/, 'blade'],
  [/water|tide|salt/, 'water'], [/ice|frost|shard|crystal/, 'ice'], [/fire|flame|ember|meteor/, 'fire'], [/lightning|spark|thunder/, 'lightning'], [/poison|venom|acid/, 'poison'], [/spirit|soul|ghost/, 'spirit'], [/shadow|void|dark|curse/, 'shadow'], [/arcane|missile|rune/, 'arcane']];
const TINTED = new Set(['orb', 'crescent', 'arrow', 'thorn', 'dagger', 'blade', 'heavy_arrow', 'bone']), cache = new Map<string, Look>();
function lookOf(look: string, el: Element): Look {
  const key = look + '|' + el; let l = cache.get(key); if (l) return l; const name = L[look] ? look : RULES.find(([r]) => r.test(look))?.[1] ?? el; l = L[name] ?? L.physical!;
  // Formen ohne eigenes Element übernehmen dessen Farbe (vergiftete Pfeile, Frostkugeln)
  if (TINTED.has(name) && el !== 'physical' && !(look.startsWith('eclipse') || (name === 'orb' && el === 'arcane'))) l = { ...l, pal: el, light: Math.max(4, l.light) }; else if (look.startsWith('eclipse')) l = { ...l, pal: 'eclipse' };
  cache.set(key, l); return l;
}
const N = 13, CAP = 72, FADE = 0.22;
interface Vis { id: number; l: Look; pts: Float32Array; n: number; x: number; y: number; z: number; dir: number; age: number; out: number; seen: number; seed: number; foe: boolean; scale: number; emit: number }

export function createProjectiles(kit: FxKit): FxModule {
  const { ctx } = kit, time = { value: 0 }, u = zoneUniforms(ctx, time), heads = new InstMesh(ctx.scene, unitQuad(), drawMaterial(u, HEAD_VERT, HEAD_FRAG), CAP * 2, ['iPos', 'iDir', 'iSt'], 9), H = heads.data, bodies = new SolidBatch(ctx, shotGeometries(), CAP);
  // Schweife: ein dynamisches Netz aus Bändern fester Länge
  const V = CAP * N * 2, pos = new Float32Array(V * 4), tan = new Float32Array(V * 4), st = new Float32Array(V * 4), geo = new THREE.BufferGeometry(), at = [pos, tan, st].map((a) => new THREE.BufferAttribute(a, 4).setUsage(THREE.DynamicDrawUsage)), ix: number[] = [];
  for (let r = 0; r < CAP; r++) for (let i = 0; i < N - 1; i++) { const a = (r * N + i) * 2; ix.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  geo.setIndex(ix); ['aPos', 'aTan', 'aSt'].forEach((n, i) => geo.setAttribute(n, at[i]!)); const tmat = drawMaterial(u, TRAIL_VERT, TRAIL_FRAG), trail = new THREE.Mesh(geo, tmat); trail.frustumCulled = false; trail.matrixAutoUpdate = false; trail.renderOrder = 8; trail.visible = false; ctx.scene.add(trail);
  const live = new Map<number, Vis>(), free: Vis[] = [], white = new THREE.Color(1, 1, 1); let tick = 0, ribbons = 0;

  const head = (v: Vis, style: number, x: number, y: number, z: number, size: number, a: number) => { const o = heads.push(); if (o < 0) return; H[o] = x; H[o + 1] = y; H[o + 2] = z; H[o + 3] = style; H[o + 4] = Math.sin(v.dir); H[o + 5] = Math.cos(v.dir); H[o + 6] = size; H[o + 7] = v.seed; H[o + 8] = palIndex(v.l.pal); H[o + 9] = v.age; H[o + 10] = v.foe ? 1 : 0; H[o + 11] = a; };
  function ribbon(v: Vis) {
    if (ribbons >= CAP || v.n < 1) return; const base = ribbons++ * N * 2, k = v.out < 0 ? 1 : 1 - v.out / FADE, P = v.pts, seg = v.l.len / (N - 2), tip = v.out < 0 ? Math.min(1, Math.hypot(v.x - P[0]!, v.z - P[2]!) / seg) : 1, code = v.l.trail * 32 + palIndex(v.l.pal), wid = v.l.width * v.scale;
    for (let i = 0; i < N; i++) {
      // Punkt 0 = Kopf, danach die Stützpunkte der Bahn; fehlende fallen auf den letzten
      const j = Math.min(i - 1, v.n - 1) * 3, x = i ? P[j]! : v.x, y = i ? P[j + 1]! : v.y, z = i ? P[j + 2]! : v.z, q = Math.min(i, v.n - 1) * 3, nx = P[q]!, ny = P[q + 1]!, nz = P[q + 2]!; let tx = x - nx, ty = y - ny, tz = z - nz; if (tx * tx + ty * ty + tz * tz < 1e-6) { tx = Math.sin(v.dir); ty = 0; tz = Math.cos(v.dir); }
      const uu = Math.min(1, i > v.n ? 1 : i ? (i - 1 + tip) / (N - 2) : 0), full = Math.min(1, uu * ((N - 2) / Math.max(1, Math.min(N - 2, v.n - 1 + tip))));
      for (let s = 0; s < 2; s++) { const o = (base + i * 2 + s) * 4; pos[o] = x; pos[o + 1] = y; pos[o + 2] = z; pos[o + 3] = s ? 1 : -1; tan[o] = tx; tan[o + 1] = ty; tan[o + 2] = tz; tan[o + 3] = wid; st[o] = code; st[o + 1] = full; st[o + 2] = v.seed; st[o + 3] = k; }
    }
  }
  function start(p: Projectile): Vis {
    const v = free.pop() ?? ({ pts: new Float32Array(N * 3) } as Vis), l = lookOf(p.look, p.element); v.id = p.id; v.l = l; v.n = 0; v.dir = p.dir; v.age = 0; v.out = -1; v.seed = (p.id * 0.618) % 1; v.foe = p.team === 'foes'; v.emit = 0; v.scale = Math.min(1.7, Math.max(0.8, l.head === 'orb' || l.head === 'crescent' ? p.radius / 0.5 : 0.75 + p.radius * 0.72)); live.set(p.id, v); return v;
  }
  function track(v: Vis) {
    const P = v.pts, seg = v.l.len / (N - 2); if (!v.n) { P[0] = v.x; P[1] = v.y; P[2] = v.z; v.n = 1; return; }
    let d = Math.hypot(v.x - P[0]!, v.z - P[2]!); if (d > 4) { v.n = 0; return track(v); }
    while (d >= seg) { P.copyWithin(3, 0, (N - 1) * 3); const k = seg / d; P[0] = P[3]! + (v.x - P[3]!) * k; P[1] = P[4]! + (v.y - P[4]!) * k; P[2] = P[5]! + (v.z - P[5]!) * k; v.n = Math.min(N, v.n + 1); d -= seg; }
  }
  return {
    update(dt, s) {
      time.value = (time.value + dt) % 3600; tick++; heads.begin(); bodies.begin(); ribbons = 0;
      if (s) for (const p of s.state.projectiles) {
        if (p.mem?.hidden) continue; const v = live.get(p.id) ?? start(p), l = v.l, x = lerp(p.px, p.x, s.alpha), z = lerp(p.pz, p.z, s.alpha), gy = ctx.heightAt(x, z);
        v.x = x; v.z = z; v.y = gy + (p.y || 1.1); v.dir = p.dir; v.age += dt; v.seen = tick; track(v); const pop = Math.min(1, 0.45 + v.age * 7), sc = v.scale * pop;
        head(v, HEAD.mark, x, gy + 0.06, z, 0.5 + p.radius * 0.75, v.foe ? 1 : 0.45);
        if (l.body) { const t = v.age * Math.PI * 2; bodies.put(SHOT[l.body], x, v.y, z, p.dir, (l.tumble ?? 0) * t, (l.roll ?? 0) * t, sc * (l.bodyScale ?? 1), white); }
        if (l.head) head(v, HEAD[l.head], x, v.y, z, (l.size ?? 0.8) * sc, 1);
        if (l.light) ctx.lights.hold(x, v.y, z, palHex(l.pal)[1], l.light, 6);
        if (l.spark !== undefined && (v.emit -= dt) <= 0) { v.emit = 0.05; const c = palHex(l.pal); kit.emit({ sprite: l.spark, n: 1, x, y: v.y, z, r: 0.12, dir: p.dir + Math.PI, spread: 0.7, speed: [0.5, 2], up: [-0.4, 1], gravity: 4, life: [0.25, 0.5], size: [0.05, 0.12], color: c[0], color2: c[1], hdr: 1.8, stretch: 1.5, spin: 3 }); }
      }
      for (const v of live.values()) { if (v.seen !== tick) { v.out = v.out < 0 ? 0 : v.out + dt; if (v.out >= FADE) { live.delete(v.id); if (free.length < 48) free.push(v); continue; } } ribbon(v); }
      heads.end(); bodies.end(); trail.visible = ribbons > 0; geo.setDrawRange(0, ribbons * (N - 1) * 6); if (ribbons) for (const a of at) { a.clearUpdateRanges(); a.addUpdateRange(0, ribbons * N * 8); a.needsUpdate = true; }
    },
    reset() { live.clear(); heads.begin(); heads.end(); bodies.begin(); bodies.end(); trail.visible = false; },
    dispose() { live.clear(); heads.dispose(); bodies.dispose(); ctx.scene.remove(trail); geo.dispose(); tmat.dispose(); },
  };
}
