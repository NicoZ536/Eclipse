import * as THREE from 'three';
import { GROUND, SOLID } from '../../contracts/ids';
import { SIGN_SPOT } from '../../data/keepsake';
import { frontPacked } from '../core/context';
import { noise2, rand2 } from '../core/noise';
import { Geo, SURF, type Paint } from '../geo/Geo';
import { ico, Part } from '../geo/Part';
import { frond, mixHex, shadeFrom } from '../props/foliage';
import { HeldView, squeezed } from '../core/heldView';
import { standOff, worldView } from '../core/size';
import { bladeStages, SLACK, stagePlan, type Blade } from '../geo/stages';
import { weldSame } from '../geo/weld';
import { ORDER, type EnvCtx, type EnvModule } from './types';
import type { Theme } from './theme';

/** Kleinpflanzen und Bodenkram. Kacheln entstehen erst, wenn sie ins Bild kommen; je Art ein InstancedMesh, das beim Weitergehen mit dem gefüllt wird, was im Bild steht. */
const TILE = 8, STEP = 0.62;
/** Art: Büschel, hohes Büschel, Wedel, Blüten, Streu, Kissen */
const enum K { tuft, tall, sprig, bloom, litter, cushion }
const KINDS = 6, CAP = [1700, 800, 220, 260, 420, 420], STRIDE = 18;
/** Pflanzen einer Art in einer Kachel, fertig zum Kopieren: Matrizen und Tönung */
interface Bed { n: number; m: Float32Array; tint: Float32Array }

/** Halme je Büschelart: In der Ferne genügt ein Dreieck statt dreier */ const BLADES = new WeakMap<Geo, Blade[]>(); /** Halme sind schmal: Sie dürfen schon etwas näher gerade werden als eine Requisite */ const EASE = 1.3;
/** Halmbüschel: breite, gestochene Halme als Fächer; jeder zweite dunkler, damit das Büschel wie gezeichnet wirkt. 3 Dreiecke je Halm. */
function tuft(g: Geo, blades: number, h: number, spread: number, width: number, paint: Paint, seed: number) {
  for (let i = 0; i < blades; i++) {
    const p = new Part(), a = (i / blades) * 6.283 + rand2(i, seed, 1) * 0.9, l = h * (0.6 + rand2(i, seed, 2) * 0.45), out = spread * (0.45 + rand2(i, seed, 3) * 0.8), sx = Math.sin(a), cz = Math.cos(a), w = width * (0.8 + rand2(i, seed, 4) * 0.4), P = (d: number, y: number, s: number) => p.vert(sx * d + cz * s, y, cz * d - sx * s);
    const b = 0.03 + rand2(i, seed, 5) * 0.05, A = P(b, -0.03, -w), B = P(b, -0.03, w), C = P(b + out * 0.4, l * 0.62, -w * 0.72), D = P(b + out * 0.4, l * 0.62, w * 0.72), E = P(b + out, l * 0.97, 0); p.quad(A, B, D, C).tri(C, D, E);
    const i0 = g.tone.length; g.add(p, paint); const k = i % 2 ? 0.4 : 1.12; shadeFrom(g, i0, () => k); let l2 = BLADES.get(g); if (!l2) BLADES.set(g, (l2 = [])); l2.push({ first: i0, count: g.tone.length - i0 });
  }
}
/** Flachgedrückte Kiesel oder Splitter */
function chips(g: Geo, n: number, s: number, r: number, paint: Paint, seed: number, flat = 0.6) { for (let i = 0; i < n; i++) { const a = i * 2.4 + seed, d = i ? r * (0.5 + rand2(i, seed, 1) * 0.6) : 0, q = s * (i ? 0.45 + rand2(i, seed, 2) * 0.5 : 1); g.add(ico(1, 0).rough(0.3, 1.7, seed + i).scale(q * (1 + rand2(i, seed, 3) * 0.5), q * flat, q).rotY(a * 2).move(Math.sin(a) * d, q * flat * 0.45, Math.cos(a) * d), paint); } }

/** Schneebrocken der Frostkrone, gemessen am Schneekissen */ const CRUMB = 0.68;
function models(t: Theme): THREE.BufferGeometry[] {
  const G = Array.from({ length: KINDS }, (_, i) => new Geo(i + 3)), ash = t.id === 'ashlands', cit = t.id === 'citadel', frost = t.id === 'frostcrown', dry = t.id === 'lightsands', morn = t.id === 'morningland', gr = t.ground[GROUND.grass]!, col = mixHex(gr[1], t.grassCol[1], 0.5), leaf = (o: Partial<Paint> = {}): Paint => ({ c: col, lo: gr[0], surf: SURF.leaf, noAo: true, gloss: 0, vary: 0.05, edge: 0, sway: 0.16, y0: -0.3, y1: 0.24, ...o });
  if (frost) { // dürre, bereifte Halme aus kleinen Schneehäufchen
    const st = (c: string) => leaf({ c, lo: '#6a6678', sway: 0.08 }), snow: Paint = { c: t.moss, lo: '#7f91b8', smooth: true, surf: SURF.leaf, gloss: 0, vary: 0.05, edge: 0.1, y0: -0.1, y1: 0.12 };
    tuft(G[K.tuft]!, 5, 0.3, 0.15, 0.018, st('#b3a98f'), 5); chips(G[K.tuft]!, 1, 0.12, 0, snow, 3, 0.5); tuft(G[K.tall]!, 7, 0.5, 0.2, 0.02, st('#a89c84'), 9); chips(G[K.tall]!, 2, 0.15, 0.12, snow, 7, 0.5);
    for (let i = 0; i < 4; i++) { const a = i * 1.7, h = 0.34 + (i % 3) * 0.1, p = new Part(), x = Math.sin(a) * 0.14, z = Math.cos(a) * 0.14; p.tri(p.vert(-0.016, 0, 0), p.vert(0.016, 0, 0), p.vert(x, h, z)).tri(p.vert(x * 0.5, h * 0.45, z * 0.5), p.vert(x * 0.5 + 0.02, h * 0.55, z * 0.5), p.vert(x * 1.4 + 0.09, h * 0.8, z * 1.2)); G[K.sprig]!.add(p, leaf({ c: '#8a7f7c', lo: '#5a5266', sway: 0.06 })); G[K.sprig]!.add(ico(0.035, 0).move(x, h, z), snow); }
  } else if (dry) { // dürre, vom Wind geneigte Halme aus kleinen Sandhäufchen
    const st = (c: string) => leaf({ c, lo: '#8a7350', sway: 0.12 }); tuft(G[K.tuft]!, 6, 0.26, 0.2, 0.02, st('#c2ac74'), 5); tuft(G[K.tall]!, 8, 0.46, 0.26, 0.022, st('#b09a66'), 9);
  } else if (ash || cit) { // verkohlte Stoppeln bzw. gekrümmte Dornen
    tuft(G[K.tuft]!, 6, 0.24, 0.16, 0.022, leaf({ c: ash ? '#6a4c40' : '#7a62b0', sway: 0.04 }), 5); tuft(G[K.tall]!, 7, 0.4, ash ? 0.14 : 0.3, 0.028, leaf({ c: ash ? '#5a4038' : '#8a5ac8', sway: 0.05 }), 9);
  } else { tuft(G[K.tuft]!, 7, 0.27, 0.2, 0.036, leaf(), 5); tuft(G[K.tall]!, 9, 0.42, 0.24, 0.036, leaf({ c: mixHex(col, t.leafB, 0.25), sway: 0.2 }), 9); }
  if (frost) { /* Reisig: oben */ } else if (dry) for (let i = 0; i < 4; i++) { const a = i * 1.7, h = 0.3 + (i % 3) * 0.09, p = new Part(), x = Math.sin(a) * 0.16, z = Math.cos(a) * 0.16; p.tri(p.vert(-0.016, 0, 0), p.vert(0.016, 0, 0), p.vert(x, h, z)).tri(p.vert(x * 0.5, h * 0.45, z * 0.5), p.vert(x * 0.5 + 0.02, h * 0.55, z * 0.5), p.vert(x * 1.5 + 0.08, h * 0.75, z * 1.3)); G[K.sprig]!.add(p, leaf({ c: '#8c7452', lo: '#5c4a3e', sway: 0.05 })); }
  else if (morn) /* Stoppeln: kurze, kantig geschnittene Halme; Farn wächst hier keiner */ for (let i = 0; i < 8; i++) { const a = i * 2.4, d = 0.05 + 0.05 * Math.sqrt(i), h = 0.17 + (i % 3) * 0.05, x = Math.sin(a) * d * 1.9, z = Math.cos(a) * d, w = 0.021, p = new Part(); p.quad(p.vert(x - w, -0.03, z), p.vert(x + w, -0.03, z), p.vert(x + w + Math.sin(a) * 0.04, h, z + Math.cos(a) * 0.03), p.vert(x - w + Math.sin(a) * 0.04, h + 0.02, z + Math.cos(a) * 0.03)); G[K.sprig]!.add(p, leaf({ c: i % 2 ? '#e2c078' : '#cfa860', lo: '#8a6a38', vivid: true, sway: 0.03 })); }
  else if (cit) for (let i = 0; i < 5; i++) { const a = i * 1.4, h = 0.16 + (i % 3) * 0.09; G[K.sprig]!.add(ico(1, 0).scale(0.045, h, 0.045).rotX(0.35).rotY(a).move(Math.sin(a) * 0.09, h * 0.6, Math.cos(a) * 0.09), { c: t.glow, lo: '#2a1050', vivid: true, edge: 0.9, gloss: 0.6 }); }
  else if (t.id === 'undercity') for (let i = 0; i < 6; i++) { /* blasse Kellerpilze */ const a = i * 2.4, d = 0.05 + 0.028 * i, x = Math.sin(a) * d, z = Math.cos(a) * d, h = 0.07 + ((i * 0.37) % 0.12), r = 0.032 + (i % 3) * 0.014, s = new Part(); s.tri(s.vert(x - 0.012, 0, z), s.vert(x + 0.012, 0, z), s.vert(x, h, z)); G[K.sprig]!.add(s, { c: '#d8c8a4', lo: '#8a7458', noAo: true }); G[K.sprig]!.add(ico(1, 0).scale(r, r * 0.62, r).move(x, h, z), { c: i % 3 ? '#e4d4ae' : '#b98a62', lo: '#6e5240', edge: 0.4, noAo: true, vary: 0.1 }); }
  else if (ash) chips(G[K.sprig]!, 4, 0.13, 0.26, { c: '#5a4844', lo: '#120a08', edge: 0.6, glowC: '#ff6a20', surf: SURF.stone }, 4);
  else for (let i = 0; i < 5; i++) { const g = G[K.sprig]!, i0 = g.tone.length; g.add(frond(0.46 + (i % 3) * 0.08, 0.12, 1.5 + (i % 2) * 0.3, 3).rotY(i * 1.257 + (i % 2) * 0.2), leaf({ c: mixHex(t.leafA, t.leafB, 0.15), smooth: true, sway: 0.12, y0: -0.5, y1: 0.2 })); shadeFrom(g, i0, (x, _y, z) => 0.35 + 0.75 * Math.min(1, Math.hypot(x, z) / 0.32)); }
  // Blüten: Stängel aus zwei Dreiecken, Kopf als kleine Schale; Farbe ist Bedeutungsfarbe der Region
  const bc = { woods: '#cfe4ff', hub: '#ffd98a', valtheris: '#c9a2ff', sanctum: '#9af5dc', ashlands: '#ff7a30', citadel: '#d79bff', frostcrown: '#dfeaf4', lightsands: '#7fe6d2', skychain: '#ffd98a', mistsea: '#cfe0d2', morningland: '#ffe2a0', undercity: '#e8d9a8' }[t.id];
  if (frost) for (let i = 0; i < 4; i++) { const a = i * 1.9, h = 0.1 + (i % 3) * 0.05; G[K.bloom]!.add(ico(1, 0).scale(0.03, h, 0.03).rotX(0.4).rotY(a).move(Math.sin(a) * 0.08, h * 0.6, Math.cos(a) * 0.08), { c: bc, lo: '#7fa4c4', edge: 0.6, noAo: true }); } /* Eissplitter */
  else if (ash) chips(G[K.bloom]!, 3, 0.055, 0.16, { c: bc, glow: 0.8, vary: 0.2 }, 8, 0.7);
  else if (t.id === 'undercity') chips(G[K.bloom]!, 4, 0.06, 0.2, { c: '#9a7a5e', lo: '#4a362a', edge: 0.6, surf: SURF.stone, vary: 0.2 }, 8, 0.5); /* Scherben */
  else for (let i = 0; i < 4; i++) { const a = i * 1.9, x = Math.sin(a) * 0.13, z = Math.cos(a) * 0.13, h = 0.2 + (i % 3) * 0.06, s = new Part(); s.tri(s.vert(x * 0.4 - 0.012, 0, z * 0.4), s.vert(x * 0.4 + 0.012, 0, z * 0.4), s.vert(x, h, z)); G[K.bloom]!.add(s, leaf()); const f = new Part(), c = f.vert(x, h + 0.005, z), R: number[] = []; for (let q = 0; q < 5; q++) { const b = q * 1.2566 + i; R.push(f.vert(x + Math.sin(b) * 0.052, h + 0.028, z + Math.cos(b) * 0.052)); } for (let q = 0; q < 5; q++) f.tri(c, R[q]!, R[(q + 1) % 5]!); G[K.bloom]!.add(f, { c: bc, vivid: true, vary: 0.08, edge: 0, noAo: true, sway: 0.16, glow: 0.22 }); }
  // Streu: Falllaub im Wald, sonst Kiesel
  if (frost) { /* Schneebrocken sind kleine Kissen (CRUMB): ein Zeichenaufruf weniger */ } else if (t.id === 'woods' || t.id === 'hub' || morn) { const cs = morn ? ['#d8b45c', '#b4a05c', '#a89850'] : ['#b98a4a', '#9a6a3e', '#8f8a4c']; for (let i = 0; i < 7; i++) { const a = i * 2.4, d = 0.12 + 0.09 * i ** 0.7, x = Math.sin(a) * d, z = Math.cos(a) * d, b = a * 1.7, l = 0.085 + (i % 3) * 0.016, w = l * 0.42, p = new Part(), P = (u: number, v: number, y: number) => p.vert(x + Math.sin(b) * u + Math.cos(b) * v, y, z + Math.cos(b) * u - Math.sin(b) * v), A = P(-l, 0, 0.03), B = P(0, w, 0.055), C = P(l, 0, 0.04), D = P(0, -w, 0.055); p.tri(A, C, B).tri(A, D, C); G[K.litter]!.add(p, { c: cs[i % 3]!, vary: 0.1, edge: 0, noAo: true, surf: SURF.plain, vivid: i % 3 === 0 }); } }
  else chips(G[K.litter]!, 4, 0.075, 0.24, { c: t.rock, lo: t.rockLo, edge: 0.6, surf: SURF.stone, vary: 0.1 }, 2);
  // Kissen: Moos auf Stein, Aschehäufchen, Kristallkruste
  chips(G[K.cushion]!, 4, 0.13, 0.2, dry ? { c: '#dab77a', lo: '#8a6250', vivid: true, smooth: true, surf: SURF.leaf, gloss: 0, vary: 0.05, edge: 0.15 } : ash ? { c: '#8a7a72', lo: '#4a3c36', smooth: true, surf: SURF.plain } : frost ? { c: t.moss, lo: '#7f91b8', smooth: true, surf: SURF.leaf, gloss: 0, vary: 0.05, edge: 0.1 } : { c: cit ? '#6a56a0' : mixHex(t.moss, t.leafB, 0.25), lo: gr[0], smooth: true, surf: SURF.leaf, gloss: 0, vary: 0.08 }, 6, 0.55);
  return G.map((g, i) => { const b = g.build(false), n = b.attributes.normal as THREE.BufferAttribute; if (i !== K.cushion && i !== K.litter && !(i === K.sprig && (ash || cit)) && !(frost && i === K.bloom)) for (let j = 0; j < n.count; j++) { const x = n.getX(j) * 0.3, y = Math.abs(n.getY(j)) * 0.3 + 0.8, z = n.getZ(j) * 0.3, l = Math.hypot(x, y, z); n.setXYZ(j, x / l, y / l, z / l); } const blades = BLADES.get(g); if (blades) bladeStages(b, blades, EASE); return weldSame(b); });
}

/** Hochkant sieht man nach oben 22 statt 10 m weit: Der Kreis des Bewuchses streckt sich dorthin, sonst bliebe das obere Bildviertel kahl. Quer 0. */
export const grassPull = (aspect: number, r: number): number => { const k = standOff(aspect); return k > 1 ? Math.max(0, 1 - (r - 3) / (10.4 * k)) : 0; };
export function createGrass(ctx: EnvCtx): EnvModule {
  const { map, field, theme: t, q } = ctx, R = q.tier === 'high' ? 19 : q.tier === 'medium' ? 17 : 14, seed = map.seed % 997, geos = models(t), dens = t.grass, stone = new Set<number>([GROUND.path, GROUND.stone, GROUND.tile, GROUND.dirt, GROUND.ash, GROUND.slab]);
  const mat = ctx.material({ side: THREE.DoubleSide, hatch: 0.5, key: 'grass', vhead: 'attribute vec2 aTint; varying float vPale; uniform sampler2D uDetail; uniform float uPull;',
    vertex: /* glsl */`
 { float hy=max(0.,wP.y-wA.y); vec2 d=wA.xz-uHero.xz; float e=length(d), k=smoothstep(1.05,.15,e); vec2 d2=wA.xz-uHero2.xz; float e2=length(d2), k2=smoothstep(1.05,.15,e2);
  wP.xz+=(d/max(e,.05)*k+d2/max(e2,.05)*k2)*hy*1.15; wP.y-=hy*(k+k2)*.62; vec2 gd=wA.xz-uFocus.xz; float g=smoothstep(${R.toFixed(1)},${(R - 4).toFixed(1)},length(gd-(gd.x+gd.y)*.5*uPull)); wP.xyz=wA+(wP.xyz-wA)*g; }
 vTone*=aTint.x; vCol=mix(vCol,vCol*vec3(1.1,1.02,.84),aTint.y); vPale=textureLod(uDetail,wA.xz*.021,0.).a; /* je Büschel ein Wert: einmal je Ecke statt je Bildpunkt */`,
    head: 'varying float vPale;', fragColor: 'wNor=wGeo; toneK*=.66+.66*vPale; alb*=.86+.28*vPale;' });
  const cap = CAP.map((c) => Math.ceil(c * (0.35 + 0.65 * q.detail))), tint = cap.map((c) => new THREE.InstancedBufferAttribute(new Float32Array(c * 2), 2).setUsage(THREE.DynamicDrawUsage));
  const mesh = geos.map((g, i) => { g.setAttribute('aTint', tint[i]!); const m = new THREE.InstancedMesh(g, mat, cap[i]!); m.name = 'Bewuchs'; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); frontPacked(m.instanceMatrix.array); frontPacked(tint[i]!.array); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; m.matrixAutoUpdate = false; m.renderOrder = ORDER.grass; m.count = 0; ctx.root.add(m); return m; });
  // Hindernisse je Kachel
  const block = new Map<number, number[]>(), key = (x: number, z: number) => x + 64 + (z + 64) * 4096;
  for (const p of map.props) { const r = p.kind.startsWith('b_') ? 3.6 : p.collide > 0.25 ? p.collide * 0.95 : 0; if (!r) continue; for (let z = Math.floor((p.z - r) / TILE); z <= Math.floor((p.z + r) / TILE); z++) for (let x = Math.floor((p.x - r) / TILE); x <= Math.floor((p.x + r) / TILE); x++) { let l = block.get(key(x, z)); if (!l) block.set(key(x, z), (l = [])); l.push(p.x, p.z, r * r); } }
  // Vor dem Holzschild der Zuflucht wächst nichts, was die Schrift oder die beiden davor verdeckt
  if (map.regionId === 'hub' && map.rooms[0]) for (const out of [0.3, 1.2]) { const x = map.rooms[0].x + SIGN_SPOT[0] + out, z = map.rooms[0].z + SIGN_SPOT[1] + out, r = 0.95; for (let i = Math.floor((z - r) / TILE); i <= Math.floor((z + r) / TILE); i++) for (let j = Math.floor((x - r) / TILE); j <= Math.floor((x + r) / TILE); j++) { const k = key(j, i), l = block.get(k) ?? []; l.push(x, z, r * r); block.set(k, l); } }
  const kindAt = (x: number, z: number) => { const X = Math.floor(x), Z = Math.floor(z); return X < 0 || Z < 0 || X >= map.w || Z >= map.h ? 255 : field.kind[Z * map.w + X]!; };
  // Kristalle, Glutbrocken und Leuchtblüten nur am Raumrand; Kampffläche, Wege und Rastplätze bleiben ruhig
  const morn = t.id === 'morningland', cit = t.id === 'citadel', frost = t.id === 'frostcrown', glows = cit || t.id === 'ashlands', camps = map.props.filter((p) => p.kind === 'campfire' || p.kind === 'tent');
  const accent = (x: number, z: number, sd: number) => sd > -1.6 && !camps.some((c) => (c.x - x) ** 2 + (c.z - z) ** 2 < 36) && ![-1.4, 0, 1.4].some((a) => [-1.4, 0, 1.4].some((b) => { const g = kindAt(x + a, z + b); return g === GROUND.path || g === GROUND.tile || g === GROUND.wood; }));
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), tiles = new Map<number, Bed[]>(), n1 = Math.ceil(TILE / STEP);

  function build(tx: number, tz: number): Bed[] {
    const out: number[][] = Array.from({ length: KINDS }, () => []), obs = block.get(key(tx, tz));
    const put = (k: K, x: number, z: number, y: number, s: number, tone: number, warm: number, r: number) => { if (frost && k === K.litter) { k = K.cushion; s *= CRUMB; } Q.setFromEuler(E.set((rand2(x * 97, z * 89, 5) - 0.5) * 0.25, r * 6.283, 0)); M.compose(P.set(x, y, z), Q, S.set(s, s * (0.85 + r * 0.3), s)); out[k]!.push(...M.elements, tone, warm); };
    for (let j = 0; j < n1; j++) for (let i = 0; i < n1; i++) {
      const cx = tx * n1 + i, cz = tz * n1 + j, x = tx * TILE + (i + rand2(cx, cz, seed)) * STEP, z = tz * TILE + (j + rand2(cx, cz, seed + 1)) * STEP, g = kindAt(x, z); if (g === 255) continue; const sd = field.sdAt(x, z); if (sd > 3.2) continue;
      const f = field.fillAt(x, z); if (sd > 0 && f !== SOLID.forest && f !== SOLID.ruin) continue; if (obs) { let hit = false; for (let q2 = 0; q2 < obs.length; q2 += 3) if ((x - obs[q2]!) ** 2 + (z - obs[q2 + 1]!) ** 2 < obs[q2 + 2]!) { hit = true; break; } if (hit) continue; }
      const r = rand2(cx, cz, seed + 2), r2 = rand2(cx, cz, seed + 3), r3 = rand2(cx, cz, seed + 4), n = noise2(x * 0.17, z * 0.17, seed), green = g === GROUND.grass || g === GROUND.moss, acre = g === GROUND.field, snow = g === GROUND.snow || g === GROUND.sand; let edge = sd > -1.7 ? Math.min(1, (sd + 1.7) / 1.4) : 0;
      let mixK = 0; for (let q2 = 0; q2 < 4; q2++) { const o = kindAt(x + (q2 < 2 ? (q2 ? 1.3 : -1.3) : 0), z + (q2 > 1 ? (q2 > 2 ? 1.3 : -1.3) : 0)), og = o === GROUND.grass || o === GROUND.moss; if ((og !== green || (o === GROUND.snow || o === GROUND.sand) !== snow) && o !== GROUND.shallow) mixK++; }
      if (mixK) edge = Math.max(edge, 0.75); const y = field.heightAt(x, z), dark = 1 - 0.42 * Math.max(0, Math.min(1, (sd + 2.2) / 2.6)), tone = dark * (0.86 + r3 * 0.28);
      if (green) {
        // Grasinseln über Rauschen, dazwischen offener Boden; Ränder und Wegkanten dicht
        const isl = Math.max(0, Math.min(1, (n - 0.46) * 5)), d = Math.min(0.95, (0.1 + isl * 0.62 + edge * 0.6) * Math.min(1, dens * 1.05) + (dens < 0.2 ? 0.02 + isl * 0.2 + edge * 0.26 : 0)) * (g === GROUND.moss ? 0.7 : 1);
        if (r < d) { const tall = r2 < 0.16 + edge * 0.3 + isl * 0.12; put(tall ? K.tall : K.tuft, x, z, y, 0.72 + r3 * 0.38, tone, r2 * 0.7, r3); }
        else if (!morn && (!cit || accent(x, z, sd)) && r > 0.99 - t.fern * 0.01 - edge * t.fern * 0.05 - (dens < 0.2 ? 0.02 : 0)) put(K.sprig, x, z, y, 0.7 + r3 * 0.45, tone, 0, r2);
        else if (r > 0.95 - (n > 0.6 ? 0.06 : 0) && r2 < 0.55 && sd < -1 && (!glows || accent(x, z, sd))) put(K.bloom, x, z, y, 0.85 + r3 * 0.4, 1, 0, r3);
        else if (r2 > 0.95 - edge * 0.05) put(K.litter, x, z, y, 0.9 + r3 * 0.6, tone, r3, r);
      } else if (snow) { // Halme nur in kleinen Inseln und am Rand, Schneeklumpen am Saum; die Mitte bleibt leer
        const d = (n > 0.62 ? (n - 0.62) * 0.9 : 0) + edge * 0.13; if (r < d) put(r2 < 0.55 ? K.tuft : r2 < 0.8 ? K.tall : K.sprig, x, z, y, 0.7 + r3 * 0.5, tone, r2 * 0.4, r3); else if (r2 < 0.012 + edge * 0.2) put(r3 < 0.55 ? K.litter : K.cushion, x, z, y, 0.7 + r * 0.9, tone, 0, r);
      } else if (acre) { // Stoppeln stehen in den Reihen, die der Boden zeichnet (Dämme alle 75 cm entlang x), am Rand wächst Gras hinein
        const Z = (Math.floor(z / 0.75) + 0.5) * 0.75 + (r3 - 0.5) * 0.12; if (edge > 0.5 && r < 0.4) put(r2 < 0.6 ? K.tuft : K.tall, x, z, y, 0.6 + r3 * 0.4, tone, r2, r3); else if (r < (n > 0.4 ? 0.5 : 0.24)) put(morn ? K.sprig : K.litter, x, Z, y, 0.7 + r2 * 0.5, tone, r2, 0.02 + r3 * 0.06); else if (r2 > 0.975) put(K.litter, x, z, y, 0.8 + r3 * 0.5, tone, r3, r);
      } else if (g === GROUND.ice) { if (r2 < 0.01 + edge * 0.16) put(r3 < 0.35 && sd > -1.7 ? K.bloom : r3 < 0.75 ? K.litter : K.cushion, x, z, y, 0.7 + r * 0.7, tone, 0, r);
      } else if (stone.has(g)) {
        if (mixK && r < 0.42 * Math.min(1, dens * 1.4)) put(r2 < 0.75 ? K.tuft : K.tall, x, z, y, 0.6 + r3 * 0.35, tone, r2, r3);
        else if (r2 < 0.035 + edge * 0.24) put(r3 < t.mossAmt * 0.75 ? K.cushion : K.litter, x, z, y, 0.7 + r * 0.7, tone, 0, r);
        else if (g !== GROUND.tile && r2 > 0.985 && r < 0.6) put(K.litter, x, z, y, 0.8 + r3 * 0.5, tone, r3, r);
        else if (dens < 0.2 && r2 > 0.95 && accent(x, z, sd)) put(r3 < 0.5 ? K.sprig : K.bloom, x, z, y, 0.7 + r * 0.5, 1, 0, r);
      } else if ((g === GROUND.corrupted || g === GROUND.ember) && r2 > (cit ? 0.93 : 0.965) && (!glows || accent(x, z, sd))) put(glows ? K.sprig : K.litter, x, z, y, 0.6 + r * 0.6, tone, 0, r);
    } return out.map((a) => { // was die Stufe ausdünnt, fällt schon hier weg: beim Weitergehen wird nur noch kopiert
      const all = a.length / STRIDE, keep: number[] = []; for (let i = 0; i < all; i++) if (!(q.detail < 1 && rand2(i, tx * 31 + tz, 9) > q.detail)) keep.push(i); const m = new Float32Array(keep.length * 16), tint = new Float32Array(keep.length * 2); keep.forEach((i, k) => { for (let e = 0; e < 16; e++) m[k * 16 + e] = a[i * STRIDE + e]!; tint[k * 2] = a[i * STRIDE + 16]!; tint[k * 2 + 1] = a[i * STRIDE + 17]!; }); return { n: keep.length, m, tint };
    });
  }
  /** Kacheln knapp außerhalb, je Bild wird eine davon vorgebaut: sonst entstünde beim Weitergehen eine ganze Reihe in einem Bild */ const next: [number, number][] = [];
  const bed = (x: number, z: number) => { const k = key(x, z); let d = tiles.get(k); if (!d) tiles.set(k, (d = build(x, z))); return d; };
  /** Platz einer Pflanze um ihren Fuß bei Maßstab 1, samt Wind und Ausweichen */ const size = geos.map((g) => { const p = g.attributes.position!; let r = 0; for (let i = 0; i < p.count; i++) r = Math.max(r, Math.hypot(p.getX(i), p.getY(i) * 1.15, p.getZ(i))); return r; }), WIND = 0.35;
  const view = new HeldView(1), cnt = new Int32Array(KINDS); /** größte Pflanze der Auswahl: Bildpunkte je Meter geteilt durch den Blickwinkel der Kamera */ let big = 0, straight = false; const away = stagePlan(q.tier).away * EASE;
  /** Halme der ganzen Auswahl strecken, sobald auch der nächste klein genug ist; 1 m Weg bis zur nächsten Auswahl ist mitgerechnet. Die Form ist dann schon gestreckt (geo/stages.ts). */
  const bend = () => { const now = !worldView.full && worldView.zoom > 0 && big * worldView.zoom * 1.1 < away * (straight ? SLACK.out : SLACK.in); if (now === straight) return; straight = now; for (const m of mesh) { const s = m.geometry.userData.blades as [number, number] | undefined; if (s) m.geometry.setDrawRange(now ? s[0] : 0, now ? s[1] : s[0]); } };
  /** Pflanzen eines Beets übernehmen, die bis zur nächsten Auswahl im Bild auftauchen können; jenseits von R sind sie auf nichts geschrumpft */
  const pick = (b: Bed, k: number, c: number): number => {
    const { m, tint: t } = b, to = mesh[k]!.instanceMatrix.array, tone = tint[k]!.array, r = size[k]!;
    for (let i = 0; i < b.n && c < cap[k]!; i++) {
      const o = i * 16, x = m[o + 12]!, z = m[o + 14]!; if (view.nearest(x, z, pull) > R || !view.sees(x, m[o + 13]!, z, r * Math.hypot(m[o]!, m[o + 1]!, m[o + 2]!) + WIND)) continue;
      big = Math.max(big, Math.hypot(m[o]!, m[o + 1]!, m[o + 2]!) / worldView.depth(x, m[o + 13]! + 0.3, z)); for (let e = 0, q = c * 16; e < 16; e++) to[q + e] = m[o + e]!; tone[c * 2] = t[i * 2]!; tone[c * 2 + 1] = t[i * 2 + 1]!; c++;
    } return c;
  };
  let pull = 0;
  return {
    update(_dt, f, _s, cam) {
      pull = ctx.u.uPull.value = grassPull((cam as THREE.PerspectiveCamera).aspect ?? 2, R);
      if (!view.turn(cam, f)) { bend(); for (let q; (q = next.pop()); ) if (!tiles.has(key(q[0], q[1]))) { bed(q[0], q[1]); break; } return; } cnt.fill(0); big = 0;
      const far = R / (1 - pull), n = Math.ceil(far / TILE), cx = Math.floor(f.x / TILE), cz = Math.floor(f.z / TILE); next.length = 0; for (let z = cz - n - 1; z <= cz + n + 1; z++) for (let x = cx - n - 1; x <= cx + n + 1; x++) if (!tiles.has(key(x, z)) && squeezed((x + 0.5) * TILE - f.x, (z + 0.5) * TILE - f.z, pull) < R + TILE) next.push([x, z]);
      for (let z = cz - n; z <= cz + n; z++) for (let x = cx - n; x <= cx + n; x++) {
        const wx = (x + 0.5) * TILE, wz = (z + 0.5) * TILE; if (Math.hypot(Math.max(0, Math.abs(wx - f.x) - TILE / 2), Math.max(0, Math.abs(wz - f.z) - TILE / 2)) > far + view.spare || !view.sees(wx, 0, wz, TILE * 0.71 + 3)) continue;
        const d = bed(x, z); for (let k = 0; k < KINDS; k++) cnt[k] = pick(d[k]!, k, cnt[k]!);
      }
      for (let k = 0; k < KINDS; k++) { const m = mesh[k]!, c = cnt[k]!; m.count = c; m.visible = c > 0; m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, c * 16); m.instanceMatrix.needsUpdate = true; tint[k]!.clearUpdateRanges(); tint[k]!.addUpdateRange(0, c * 2); tint[k]!.needsUpdate = true; } bend();
    },
    dispose() { for (const m of mesh) { ctx.root.remove(m); m.geometry.dispose(); m.dispose(); } tiles.clear(); },
  };
}
