/** Bühne des Films: eine Szene, ein Lichtsatz und ein Himmel für alle Schauplätze. So teilen sich alle dieselben Programme, und ein Schnitt schaltet nur Sichtbarkeit um. */
import * as THREE from 'three';
import type { EnvDeps } from '../environment';
import { THEMES, type Theme } from '../environment/theme';
import { createWorldUniforms, worldMaterial } from '../core/world';
import { Geo, type Paint } from '../geo/Geo';
import { Part } from '../geo/Part';
import { Flock } from './flock';
import { Flakes, Lights, Streaks, type Drift } from './bits';
import { aimSun, createFilmSky, createSkyUniforms, setSky, type SkyLook } from './sky';

export type Deps = Omit<EnvDeps, 'scene'>;
export type V = [number, number, number];
/** Licht und Luft eines Schauplatzes. Zwei Stimmungen lassen sich überblenden. */
export interface Mood {
  sky: SkyLook; /** Richtung zur Sonnenscheibe am Himmel */ disc: V; /** Hauptlicht: Richtung zum Licht, Farbe, Stärke */ key: V; keyC: string; keyI: number; /** Himmelslicht oben, unten, Stärke */ amb: string; ambG: string; ambI: number;
  fog: string; near: number; far: number; wind: number; exposure: number; lo: string; hi: string; sat: number; drift?: Drift | null;
}
const FRONT = /* glsl */`{ float fr=smoothstep(-uFront.w,uFront.w,dot(vWPos.xz,uFront.xy)-uFront.z); toneK*=mix(.3,1.,fr); alb=mix(alb*vec3(.62,.60,.86),alb,fr); glowAdd*=fr; }`;

export class FilmStage {
  readonly scene = new THREE.Scene(); readonly camera = new THREE.PerspectiveCamera(40, 1.78, 0.12, 900); readonly u = createWorldUniforms(); readonly sky = createSkyUniforms(); readonly flakes: Flakes; readonly lights = new Lights(26); readonly streaks = new Streaks(8);
  readonly sun = new THREE.DirectionalLight('#fff', 3); readonly hemi = new THREE.HemisphereLight('#fff', '#888', 1); readonly lampA = new THREE.PointLight('#ffb35c', 0, 9, 1.7); readonly lampB = new THREE.PointLight('#ffb35c', 0, 9, 1.7);
  /** Schattenfront: Richtung (xz), Lage, Breite; Lage −1e5 = alles im Licht */ readonly front = { value: new THREE.Vector4(0, 1, -1e5, 6) };
  readonly mat: THREE.MeshLambertMaterial; theme: Theme; private drop: { dispose(): void }[] = []; private dir = new THREE.Vector3(); private centre = new THREE.Vector3(); private skyMesh: THREE.Mesh; time = 0;
  constructor(readonly d: Deps) {
    const { u, sun } = this, black = this.own(new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1)); black.needsUpdate = true; u.uLightMap.value = black; u.uDetail.value = d.tex.detail.texture; u.uHero.value.set(1e4, 0, 1e4); u.uFogDeep.value.set('#04060d');
    this.mat = this.own(worldMaterial({ ...u, uFront: this.front } as typeof u, { value: 0 }, { side: THREE.DoubleSide, key: 'film', head: 'uniform vec4 uFront;', fragColor: FRONT })); this.theme = { ...THEMES.hub };
    this.skyMesh = createFilmSky(this.sky); this.own(this.skyMesh.geometry); this.own(this.skyMesh.material as THREE.Material); this.flakes = this.own(new Flakes(Math.round(160 + 240 * d.q.particles))); this.own(this.lights); this.own(this.streaks);
    this.scene.add(this.skyMesh, this.flakes.mesh, this.lights.mesh, this.streaks.mesh, sun, sun.target, this.hemi, this.lampA, this.lampB);
    if (d.q.shadows) { sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.002; sun.shadow.normalBias = 0.03; this.own(sun); this.reach(0, 0, 0, 5); }
  }
  own<T extends { dispose(): void }>(x: T): T { this.drop.push(x); return x; }
  /** Schattenkarte auf den Spielbereich legen: Mitte und halbe Kantenlänge */
  reach(x: number, y: number, z: number, half: number) { this.centre.set(x, y, z); const s = this.sun.shadow.camera; s.left = s.bottom = -half; s.right = s.top = half; s.near = 1; s.far = 80; s.updateProjectionMatrix(); this.sun.target.position.copy(this.centre); }
  /** Stimmung setzen; `k` blendet von a nach b */
  mood(a: Mood, b: Mood = a, k = 0) {
    const m = (x: number, y: number) => x + (y - x) * k, mix = (c: THREE.Color, x: string, y: string) => c.set(x).lerp(tint.set(y), k), { u } = this; setSky(this.sky, a.sky, b.sky, k); aimSun(this.sky, this.dir.set(m(a.disc[0], b.disc[0]), m(a.disc[1], b.disc[1]), m(a.disc[2], b.disc[2])));
    this.dir.set(m(a.key[0], b.key[0]), m(a.key[1], b.key[1]), m(a.key[2], b.key[2])).normalize(); this.sun.position.copy(this.centre).addScaledVector(this.dir, 40); this.sun.target.position.copy(this.centre); u.uMoon.value.copy(this.dir); mix(this.sun.color, a.keyC, b.keyC); u.uMoonCol.value.copy(this.sun.color); this.sun.intensity = m(a.keyI, b.keyI);
    mix(this.hemi.color, a.amb, b.amb); mix(this.hemi.groundColor, a.ambG, b.ambG); this.hemi.intensity = m(a.ambI, b.ambI); mix(u.uFogCol.value, a.fog, b.fog); u.uFogDeep.value.copy(u.uFogCol.value).multiplyScalar(0.7); u.uFogP.value.set(m(a.near, b.near), m(a.far, b.far), 0, 0); u.uMood.value.w = m(a.wind, b.wind); u.uRim.value.copy(this.sun.color).multiplyScalar(0.3);
    const q = k < 0.5 ? a : b; if (this.theme.gradeLo !== q.lo || this.theme.gradeHi !== q.hi || this.theme.sat !== q.sat) this.theme = { ...THEMES.hub, gradeLo: q.lo, gradeHi: q.hi, sat: q.sat }; this.theme.exposure = m(a.exposure, b.exposure); this.flakes.set(q.drift ?? null); if (a.drift && b.drift === null) this.flakes.set(k < 0.99 ? a.drift : null);
  }
  /** Ende der Vorbereitung eines Bildes: Himmel, Nebelmitte und Zeit folgen der Kamera */
  settle(live: number) { const { camera: c, u } = this; c.updateMatrixWorld(true); this.sky.uPInv.value.copy(c.projectionMatrixInverse); this.sky.uCamW.value.copy(c.matrixWorld); u.uFocus.value.copy(c.position); u.uTime.value = this.sky.uTime.value = live; this.flakes.update(live); this.lights.update(live); this.streaks.update(); for (const f of this.flocks) f.look(c); }
  /** Boden aus einer Höhenfunktion, zur Mitte hin feiner */
  land(h: (x: number, z: number) => number, x0: number, x1: number, z0: number, z1: number, nx: number, nz: number, paint: Paint, g = new Geo(3)): Geo {
    const p = new Part(), sp = (a: number, b: number, t: number) => a + (b - a) * t; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = sp(x0, x1, i / nx), z = sp(z0, z1, j / nz); p.vert(x, h(x, z), z); } for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; p.quad(a, a + nx + 1, a + nx + 2, a + 1); } return g.add(p, { smooth: true, noAo: true, ...paint });
  }
  mesh(g: Geo | THREE.BufferGeometry, parent: THREE.Object3D, cast = true): THREE.Mesh { const m = new THREE.Mesh(this.own(g instanceof Geo ? g.build() : g), this.mat); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; }
  /** Viele gleiche Büschel: Ort, Drehung, Maßstab. `cell`: Kantenlänge der Felder, siehe flock */
  spread(g: Geo, parent: THREE.Object3D, at: { x: number; y: number; z: number; r: number; s: number; h?: number }[], cell = 9) { const o = new THREE.Object3D(); this.flock(this.own(g.build()), parent, at.map((p) => { o.position.set(p.x, p.y, p.z); o.rotation.y = p.r; o.scale.set(p.s, p.s * (p.h ?? 1), p.s); o.updateMatrix(); return o.matrix.clone(); }), cell); }
  /** Viele gleiche Stücke, siehe flock.ts. Mit Schatten (`cast`) nach Feldern des Bodens getrennt, denn die Lampe sieht andere als die Kamera; dann ist jedes sichtbare Feld ein Aufruf. */
  flock(g: THREE.BufferGeometry, parent: THREE.Object3D, at: THREE.Matrix4[], cell: number, cast = false) {
    if (!at.length) return; if (!cast) { const f = this.own(new Flock(g, this.mat, at)); this.flocks.push(f); parent.add(f.mesh); return; }
    const fields = new Map<string, THREE.Matrix4[]>(); for (const q of at) { const k = `${Math.floor(q.elements[12]! / cell)},${Math.floor(q.elements[14]! / cell)}`, l = fields.get(k); if (l) l.push(q); else fields.set(k, [q]); }
    for (const l of fields.values()) { const m = this.own(new THREE.InstancedMesh(g, this.mat, l.length)); l.forEach((q, i) => m.setMatrixAt(i, q)); m.computeBoundingSphere(); m.boundingSphere!.radius += 0.4; /* Wind */ m.castShadow = cast; m.receiveShadow = true; parent.add(m); }
  }
  private flocks: Flock[] = [];
  dispose() { for (const x of this.drop) x.dispose(); this.drop.length = this.flocks.length = 0; this.scene.clear(); }
}
const tint = new THREE.Color();
