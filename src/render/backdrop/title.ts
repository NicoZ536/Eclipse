import * as THREE from 'three';
import type { EnvDeps } from '../environment';
import { THEMES, type Theme } from '../environment/theme';
import { createWorldUniforms, worldMaterial } from '../core/world';
import { Geo, SURF, type Paint } from '../geo/Geo';
import { blade, box, ico, Part, tube, type V3 } from '../geo/Part';
import { Kit } from '../props/kit';
import type { BackdropScene } from '../backdrop';
import { createMist, createShards, createSparks, flameGeometry, flameMaterial } from './ambience';
import { createNightUniforms } from './nightGlsl';
import { crag, createRanges } from './ranges';
import { createSky } from './sky';
import { createWanderers, FLOW } from './wanderers';

/** Bildaufbau je Seitenverhältnis: Öffnungswinkel, Abstand, Lage der Figuren und der Finsternis im Bild (-1..1), Sonnenradius in halben Bildhöhen */
interface Layout { a: number; fov: number; dist: number; fx: number; fy: number; sx: number; sy: number; sr: number }
const LAYOUTS: Layout[] = [
  // Telefon hochkant: Unten stehen Wortmarke und Menü in fester Höhe. Je niedriger das Bild (Safari-Leisten), desto höher und kleiner die Figuren.
  { a: 0.46, fov: 47, dist: 13.8, fx: -0.13, fy: 0.19, sx: 0.08, sy: 0.67, sr: 0.255 },
  { a: 0.53, fov: 47, dist: 15.4, fx: -0.1, fy: 0.31, sx: 0.08, sy: 0.7, sr: 0.24 },
  { a: 0.6, fov: 47, dist: 17.8, fx: -0.08, fy: 0.44, sx: 0.08, sy: 0.74, sr: 0.215 },
  { a: 0.67, fov: 44, dist: 13.4, fx: 0, fy: 0.03, sx: 0.1, sy: 0.59, sr: 0.29 },
  { a: 0.75, fov: 42, dist: 13, fx: 0.04, fy: -0.02, sx: 0.12, sy: 0.55, sr: 0.31 },
  { a: 1.33, fov: 36, dist: 13, fx: 0.42, fy: -0.4, sx: 0.32, sy: 0.38, sr: 0.36 },
  { a: 1.78, fov: 33, dist: 13, fx: 0.42, fy: -0.42, sx: 0.36, sy: 0.38, sr: 0.38 },
  { a: 2.16, fov: 33, dist: 13, fx: 0.05, fy: -0.4, sx: 0, sy: 0.4, sr: 0.38 },
];
function layoutFor(a: number): Layout { const L = LAYOUTS; if (a <= L[0]!.a) return L[0]!; for (let i = 1; i < L.length; i++) { const p = L[i - 1]!, q = L[i]!; if (a <= q.a) { const t = (a - p.a) / (q.a - p.a), m = (k: keyof Layout) => p[k] + (q[k] - p[k]) * t; return { a, fov: m('fov'), dist: m('dist'), fx: m('fx'), fy: m('fy'), sx: m('sx'), sy: m('sy'), sr: m('sr') }; } } return L[L.length - 1]!; }

const EYE = 2.7;
/** Felsvorsprung mit Lagerplatz, Randfelsen und totem Baum. */
function buildLedge(t: Theme): { rock: THREE.BufferGeometry; camp: THREE.BufferGeometry; ember: THREE.Vector3 } {
  const g = new Geo(11), k = new Kit(g, t, 4711, 0), stone: Paint = { ...k.rock({ topAmt: 0.35, vary: 0.12, edge: 0.75 }), y0: -9, y1: 0 };
  g.add(crag(2.5, 3.1, 20, 7, { sides: 72, rows: 26, flare: 0.28, top: 1, strata: 0.9 }).move(0.1, 0, 0.5), stone);
  g.add(crag(3.4, 3.4, 22, 19, { sides: 50, rows: 24, flare: 0.4, top: 1, strata: 0.8 }).move(5.2, 0.55, 2.2), stone);
  g.add(crag(2.6, 2.6, 24, 23, { sides: 40, rows: 22, flare: 0.5, top: 1, strata: 0.8 }).move(8.4, 1.7, 0.6), stone);
  g.add(crag(1.5, 1.6, 20, 29, { sides: 34, rows: 22, flare: 0.55, top: 0.8, strata: 0.9 }).move(-2.9, -2.6, 0.4), stone);
  g.add(crag(1.1, 1.2, 18, 31, { sides: 30, rows: 20, flare: 0.6, top: 0.8, strata: 0.9 }).move(-4.6, -5, 1.4), stone);
  // lose Platten, Trümmer, Gras an den Bruchkanten
  for (const [x, z, sx, ry] of [[-1.55, 1.7, 0.7, 0.4], [-1.95, 0.1, 0.5, 1.2], [2.3, -0.6, 0.6, 2.2], [0.1, 2.75, 0.8, 0.1], [1.2, -1.4, 0.45, 0.9]] as const) g.add(box(sx * 1.5, 0.13, sx, 0.035, 2).rough(0.05, 3, x * 10).rotZ(0.06).rotY(ry).move(x, -0.04, z), { ...stone, y0: -0.2, y1: 0.1 });
  k.debris(16, 2.3, { ...stone, y0: -0.2, y1: 0.2 }, 0.05, 0.15, 0.1, 0.7);
  for (let i = 0; i < 26; i++) { const a = k.rnd(0, 6.283), q = k.rnd(1.5, 2.35), x = 0.1 + Math.sin(a) * q, z = 0.5 + Math.cos(a) * q * 1.15, p = new Part(); for (let b = 0; b < 7; b++) p.add(blade(k.rnd(0.2, 0.42), 0.035, k.rnd(0.5, 1.3), 2).rotY(1.57 + k.rnd(-0.9, 0.9)).move(k.rnd(-0.1, 0.1), 0, k.rnd(-0.1, 0.1))); g.add(p.move(x, -0.06, z), { c: '#8d93a0', lo: '#20283a', surf: SURF.leaf, noAo: true, sway: 0.5, y0: -0.05, y1: 0.35 }); }
  // toter Baum auf der Schulter, Äste zur Finsternis hin
  const trunk: V3[] = [[4.6, 0.4, 1.4], [4.75, 1.3, 1.3], [4.5, 2.3, 1.2], [4.7, 3.3, 1.1], [4.35, 4.2, 1]]; g.add(tube(trunk, [0.3, 0.21, 0.18, 0.15, 0.1], 8, 0.3, 3), k.bark({ topAmt: 0 }));
  for (const [i, d, l] of [[4, [-0.8, 0.6, 0], 1.5], [3, [0.8, 0.5, 0.1], 1.5], [3, [-0.95, 0.15, 0.1], 1.6], [2, [0.9, 0.55, 0], 1.3], [4, [0.3, 0.95, 0], 1.3]] as [number, V3, number][]) k.branch(trunk[i]!, d, l, 0.085, 2, k.bark({ topAmt: 0 }), { gnarl: 1.2, up: 0.15, split: 2, sides: 5 });
  for (let i = 0; i < 6; i++) { const a = i * 1.05; g.add(tube([[4.6 + Math.sin(a) * 0.15, 0.85, 1.4 + Math.cos(a) * 0.15], [4.6 + Math.sin(a) * 0.45, 0.55, 1.4 + Math.cos(a) * 0.45], [4.6 + Math.sin(a + 0.3) * 0.95, 0.4, 1.4 + Math.cos(a + 0.3) * 0.95]], [0.13, 0.09, 0.03], 5, 0.2, i), k.bark()); }
  // Glut: Steinkranz, verkohlte Scheite, Kohlen
  const c = new Geo(13), kc = new Kit(c, t, 91, 0), ember = new THREE.Vector3(1.75, 0.12, 1.5); for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; c.add(box(0.17, 0.13, 0.13, 0.035).rough(0.03, 5, i).rotY(a + 0.3).move(Math.sin(a) * 0.34, -0.03, Math.cos(a) * 0.34), kc.stone({ topAmt: 0 })); }
  for (let i = 0; i < 5; i++) { const a = i * 1.257; c.add(tube([[Math.sin(a) * 0.3, 0.03, Math.cos(a) * 0.3], [-Math.sin(a) * 0.05, 0.2, -Math.cos(a) * 0.05]], [0.045, 0.035], 6, 0.2, i), { c: '#2c2422', lo: '#0a0807', surf: SURF.wood }); } for (let i = 0; i < 12; i++) { const a = i * 2.4, d = 0.05 + (i % 4) * 0.055; c.add(ico(0.055, 0).rotX(i).move(Math.sin(a) * d, 0.05, Math.cos(a) * d), { c: i % 3 ? '#ff6a1c' : '#ffb347', glow: 1, flicker: true }); }
  return { rock: g.build(), camp: c.build(), ember };
}

/** Titelbild: zwei Wanderer über der Schlucht, dahinter die Finsternis. */
export function createTitle(d: Omit<EnvDeps, 'scene'>): BackdropScene {
  const theme: Theme = { ...THEMES.hub, gradeLo: '#0b1030', gradeHi: '#fff0dc', sat: 1.08 }, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1.78, 0.5, 1200), n = createNightUniforms(), u = createWorldUniforms(), drop: { dispose(): void }[] = [], own = <T extends { dispose(): void }>(x: T): T => { drop.push(x); return x; };
  const black = own(new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1)); black.needsUpdate = true; u.uLightMap.value = black; u.uDetail.value = d.tex.detail.texture; u.uFogCol.value.set('#1a2450'); u.uFogDeep.value.set('#04060d'); u.uFogP.value.set(60, 160, 0, 0); u.uHero.value.set(1e4, 0, 1e4); u.uRim.value.set('#5f7cd0'); u.uMoonCol.value.set('#cfdcff');
  const none = { value: 0 }, mat = own(worldMaterial(u, none, { side: THREE.DoubleSide })), cloak = own(worldMaterial({ ...u, uRim: { value: new THREE.Color(1.5, 1.8, 2.5) } }, none, { side: THREE.DoubleSide, local: true, hatch: 0.9, ...FLOW }));
  const add = <T extends THREE.Mesh>(m: T, parent: THREE.Object3D = scene) => { parent.add(m); own(m.geometry); return m; };
  const sky = add(createSky(n)); own(sky.material as THREE.Material);
  const far = new THREE.Group(); scene.add(far); const ranges = add(createRanges(n), far); own(ranges.material as THREE.Material); const mist = add(createMist(n), far); own(mist.material as THREE.Material);
  const shards = add(createShards(n, Math.round(46 + 40 * d.q.detail))); own(shards.material as THREE.Material); own(shards);
  const L = buildLedge(theme), ledge = add(new THREE.Mesh(L.rock, mat)), camp = add(new THREE.Mesh(L.camp, mat)); camp.position.copy(L.ember).y = 0.05; ledge.castShadow = ledge.receiveShadow = camp.castShadow = true;
  const w = own(createWanderers(theme, cloak)); scene.add(w.group);
  const flame = add(new THREE.Mesh(flameGeometry(), own(flameMaterial(n.uTime, n.uLinePx)))); flame.position.copy(L.ember).y = 0.1; flame.scale.setScalar(0.42); flame.renderOrder = 30;
  n.uEmber.value.set(L.ember.x, 0.25, L.ember.z, 1); const sparks = add(createSparks(n, Math.round(36 + 70 * d.q.particles))); own(sparks.material as THREE.Material);
  // Licht: Korona als kaltes Gegenlicht, Glut als warmer Gegenpol, Stabkristall
  const sun = new THREE.DirectionalLight('#c6d4ff', 3.4), hemi = new THREE.HemisphereLight('#6f86cc', '#1a1830', 0.55), fire = new THREE.PointLight('#ff8a38', 6, 8, 1.7), orb = new THREE.PointLight('#6fb8ff', 1.6, 4, 2); fire.position.set(L.ember.x, 0.55, L.ember.z + 0.15); orb.position.copy(w.tip); scene.add(sun, sun.target, hemi, fire, orb); sun.target.position.set(0.4, 0.3, 0.6);
  if (d.q.shadows) { sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); const s = sun.shadow.camera; s.left = -6; s.right = 7; s.top = 5; s.bottom = -5; s.near = 1; s.far = 40; sun.shadow.bias = -0.002; sun.shadow.normalBias = 0.03; own(sun); }
  const v = new THREE.Vector3(), base = new THREE.Vector3(), look = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0); let time = 0, asp = 0, sx = 0, sy = 0;
  const frame = (aspect: number) => { // Grundstellung: Bildlage der Figuren über verschobene Projektion, Finsternis als Richtung
    asp = aspect; const l = layoutFor(aspect); camera.fov = l.fov; camera.aspect = aspect; camera.position.set(0, EYE, l.dist); camera.rotation.set(0, 0, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); v.set(0, 0.95, 0).project(camera); sx = l.fx - v.x; sy = l.fy - v.y;
    const th = Math.tan((l.fov * Math.PI) / 360), s = n.uSun.value.set((l.sx - sx) * th * aspect, (l.sy - sy) * th, -1), len = s.length(); n.uSunR.value = (l.sr * th) / len; s.normalize(); n.uSunX.value.crossVectors(s, up).normalize(); n.uSunY.value.crossVectors(n.uSunX.value, s); far.position.set(0, EYE, l.dist); far.rotation.y = -Math.atan2(s.x, -s.z); sun.position.copy(sun.target.position).addScaledVector(s, 18).add(v.set(-2, 3, 0)); u.uMoon.value.copy(s); u.uFocus.value.set(0, 0, 0); base.copy(camera.position); };
  const s: BackdropScene = { scene, camera, theme,
    update(dt, aspect) {
      if (Math.abs(aspect - asp) > 1e-4) frame(aspect); time += dt; n.uTime.value = u.uTime.value = time;
      // sehr langsame Fahrt: Annäherung, die in ein ruhiges Pendeln übergeht
      const inn = Math.exp(-time / 14), a = time * 0.052; camera.position.set(base.x + Math.sin(a) * 0.55 - inn * 0.7, base.y + Math.sin(a * 0.71 + 1) * 0.16 + inn * 0.35, base.z + inn * 1.5 + Math.sin(a * 0.43) * 0.25); look.set(Math.sin(a) * 0.36 * 0.9 - inn * 0.3, EYE + Math.sin(a * 0.71 + 1) * 0.1, -24); camera.lookAt(look);
      camera.updateProjectionMatrix(); const e = camera.projectionMatrix.elements; e[8] = -sx; e[9] = -sy; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); camera.updateMatrixWorld(true); n.uPInv.value.copy(camera.projectionMatrixInverse); n.uCamW.value.copy(camera.matrixWorld);
      fire.intensity = 6 * (0.82 + 0.12 * Math.sin(time * 9.1) * Math.sin(time * 5.3) + 0.08 * Math.sin(time * 17)); orb.intensity = 1.6 + 0.3 * Math.sin(time * 1.7);
    },
    dispose() { for (const x of drop) x.dispose(); drop.length = 0; scene.clear(); } };
  return s;
}
