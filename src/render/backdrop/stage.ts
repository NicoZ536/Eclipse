import * as THREE from 'three';
import type { LevelMap, LightPlacement } from '../../contracts/sim';
import type { EnvDeps } from '../environment';
import { THEMES, type Theme } from '../environment/theme';
import { flutter } from '../core/move';
import { bakeLightMap } from '../core/lights';
import { noise2 } from '../core/noise';
import { createWorldUniforms, worldMaterial, type WorldUniforms } from '../core/world';
import { Geo, SURF, type Paint } from '../geo/Geo';
import { box, ico, lathe, Part, rock, tube, type V3 } from '../geo/Part';
import { Kit } from '../props/kit';
import { engraveUniforms } from '../style/engraving';
import { createNightUniforms, type NightUniforms } from './nightGlsl';
import type { Steps } from '../figures/core/tables';
import { createSky } from './sky';
import { flameGeometry, flameMaterial } from './ambience';

/** Halle der Wahl: Sockel, Säulenrund, Kohlebecken, Banner, Mondkegel. Klassenfarbe wirkt über `accent`, ohne Neuaufbau. */
export interface Stage { scene: THREE.Scene; theme: Theme; u: WorldUniforms; /** Himmel hinter dem Bogenfenster */ night: NightUniforms; accent: THREE.Color; /** Standhöhe der Figur */ top: number; setClass(color: string): void; /** Himmel an die Kamera binden */ aim(cam: THREE.PerspectiveCamera): void; update(dt: number): void; dispose(): void }
const TOP = 0.62, CX = 16, CZ = 16;

/** Ringsegmentstein (Kreisbogenquader) */
function arcStone(r0: number, r1: number, a0: number, a1: number, h: number, seg: number, bevel: number): Part {
  const p = new Part(), ring = (r: number, y: number, s: number) => { const b = p.v.length / 3; for (let i = 0; i <= seg; i++) { const a = a0 + s + (a1 - a0 - 2 * s) * (i / seg); p.vert(Math.sin(a) * r, y, Math.cos(a) * r); } return b; }, e = bevel / r1;
  const bo = ring(r1, 0, 0), mo = ring(r1, h - bevel, 0), to = ring(r1 - bevel, h, e), ti = ring(r0 + bevel, h, e), mi = ring(r0, h - bevel, 0), bi = ring(r0, 0, 0), rows = [bo, mo, to, ti, mi, bi];
  for (let k = 0; k < 5; k++) for (let i = 0; i < seg; i++) p.quad(rows[k]! + i, rows[k]! + i + 1, rows[k + 1]! + i + 1, rows[k + 1]! + i);
  for (const [i, f] of [[0, false], [seg, true]] as const) { const q = rows.map((r) => r + i); for (let k = 1; k < 5; k++) f ? p.tri(q[0]!, q[k + 1] ?? q[5]!, q[k]!) : p.tri(q[0]!, q[k]!, q[k + 1] ?? q[5]!); } return p.autoUV();
}
/** Kanneliertes Säulenstück mit Bruchkante */
function shaft(r: number, h: number, seed: number, broken: number): Part { const prof: [number, number][] = []; for (let i = 0; i <= 14; i++) { const t = i / 14; prof.push([r * (1 - 0.1 * t + 0.03 * Math.sin(t * Math.PI)), t * h]); } const p = lathe(prof, 24, 0.09); if (broken) p.breakTop(h * (1 - broken * 0.25), h * broken * 0.13, 0.9 / r, seed); return p.rough(0.018, 2.4, seed); }
function column(g: Geo, k: Kit, x: number, z: number, r: number, h: number, seed: number, broken: number, stone: Paint) {
  g.add(box(r * 3, 0.26, r * 3, 0.06, 2).rough(0.02, 3, seed).rotY(seed).move(x, 0, z), stone); g.add(lathe([[r * 1.42, 0.26], [r * 1.46, 0.34], [r * 1.38, 0.44], [r * 1.16, 0.5], [r * 1.22, 0.57], [r * 1.1, 0.66]], 20).move(x, 0, z), stone); g.add(shaft(r, h, seed, broken).move(x, 0.64, z), stone);
  if (!broken) { g.add(lathe([[r * 0.92, 0], [r * 1.02, 0.1], [r * 0.96, 0.17], [r * 1.3, 0.44], [r * 1.42, 0.5]], 20).move(x, h + 0.62, z), stone); g.add(box(r * 3.1, 0.3, r * 3.1, 0.05).rotY(0).move(x, h + 1.1, z), stone); } else k.debris(9, r * 3.4, stone, 0.12, 0.38, x, z);
}
/** eiserner Dreifuß mit Schale und Glut */
function brazier(g: Geo, x: number, z: number, seed: number) {
  const iron: Paint = { c: '#6a6c7c', lo: '#14151e', edge: 0.9, vary: 0.14, surf: SURF.metal }; for (let i = 0; i < 3; i++) { const a = i * 2.094 + seed, P = (d: number, y: number): V3 => [x + Math.sin(a) * d, y, z + Math.cos(a) * d]; g.add(tube([P(0.42, 0), P(0.3, 0.1), P(0.15, 0.5), P(0.16, 0.85), P(0.34, 1.12), P(0.42, 1.32)], [0.05, 0.04, 0.035, 0.035, 0.03, 0.018], 6), iron); }
  g.add(lathe([[0.03, 0.86], [0.18, 0.88], [0.34, 1.0], [0.42, 1.17], [0.46, 1.19], [0.45, 1.24], [0.38, 1.22], [0.3, 1.1], [0.02, 1.08]], 16).move(x, 0, z), iron); g.add(tube(Array.from({ length: 13 }, (_, i): V3 => [x + Math.sin((i / 12) * 6.283) * 0.17, 0.5, z + Math.cos((i / 12) * 6.283) * 0.17]), [0.022], 5), iron);
  for (let i = 0; i < 16; i++) { const a = i * 2.4, d = 0.32 * Math.sqrt((i + 0.5) / 16); g.add(ico(0.085, 0).rotX(i).rotY(a).move(x + Math.sin(a) * d, 1.17 - d * 0.1, z + Math.cos(a) * d), { c: i % 4 ? (i % 3 ? '#ff5a14' : '#ff8a2c') : '#3a2622', glow: i % 4 ? 1 : 0, lo: '#120a08', flicker: true, edge: 0 }); }
}
/** Zeichen der Runen: Strichfolgen im Einheitsquadrat */
const RUNES: [number, number, number, number][][] = [[[0, -1, 0, 1], [0, 1, 0.6, 0.35], [0, 0.2, 0.6, -0.4]], [[-0.5, -1, -0.5, 1], [0.5, -1, 0.5, 1], [-0.5, 0.35, 0.5, -0.3]], [[0, -1, 0, 1], [-0.55, 0.45, 0, 1], [0.55, 0.45, 0, 1]], [[-0.5, -1, 0.5, 0], [0.5, 0, -0.5, 1], [-0.5, -1, -0.5, 1]], [[-0.5, -1, 0.5, 1], [0.5, -1, -0.5, 1]], [[0, -1, 0, 1], [-0.5, 0.5, 0.5, -0.1], [-0.5, -0.1, 0.5, 0.5]], [[-0.5, 0, 0, 1], [0, 1, 0.5, 0], [0.5, 0, 0, -1], [0, -1, -0.5, 0]]];
/** flache Leuchtlinien auf dem Sockel: zwei Ringe, Runenkranz, Achtstern */
function runeRing(): THREE.BufferGeometry {
  const pos: number[] = [], id: number[] = [], line = (x0: number, z0: number, x1: number, z1: number, w: number, k: number) => { const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz) || 1, nx = (-dz / l) * w, nz = (dx / l) * w; const A = [x0 + nx, z0 + nz], B = [x0 - nx, z0 - nz], C = [x1 - nx, z1 - nz], D = [x1 + nx, z1 + nz]; for (const q of [A, C, B, A, D, C]) { pos.push(q[0]!, 0, q[1]!); id.push(k); } };
  const ring = (r: number, w: number, k: number, gap = 0) => { for (let i = 0; i < 96; i++) { if (gap && i % 12 < gap) continue; const a = (i / 96) * 6.2832, b = ((i + 1.04) / 96) * 6.2832; line(Math.sin(a) * r, Math.cos(a) * r, Math.sin(b) * r, Math.cos(b) * r, w, k); } };
  ring(1.63, 0.016, 0); ring(1.19, 0.013, 0); ring(1.70, 0.007, 0, 2);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.2832, s = Math.sin(a), c = Math.cos(a); for (const [x0, y0, x1, y1] of RUNES[(i * 5) % 7]!) { const P = (x: number, y: number) => [s * (1.41 + y * 0.12) + c * x * 0.12, c * (1.41 + y * 0.12) - s * x * 0.12] as const, p = P(x0, y0), q = P(x1, y1); line(p[0], p[1], q[0], q[1], 0.014, i + 1); } }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.2832, b = ((i + 3) / 8) * 6.2832; line(Math.sin(a) * 1.17, Math.cos(a) * 1.17, Math.sin(b) * 1.17, Math.cos(b) * 1.17, 0.007, 0); }
  const n = pos.length; for (let i = 0; i < n; i += 18) { const [ax, , az, cx, , cz, bx, , bz] = pos.slice(i, i + 9) as [number, number, number, number, number, number, number, number, number], mx = ((ax - bx) / 2) * 1.5, mz = ((az - bz) / 2) * 1.5, l = Math.hypot(cx - bx, cz - bz) || 1, ex = ((cx - bx) / l) * 0.016, ez = ((cz - bz) / l) * 0.016, dx = cx + ax - bx, dz = cz + az - bz; for (const [x, z] of [[ax + mx - ex, az + mz - ez], [cx - mx + ex, cz - mz + ez], [bx - mx - ex, bz - mz - ez], [ax + mx - ex, az + mz - ez], [dx + mx + ex, dz + mz + ez], [cx - mx + ex, cz - mz + ez]] as const) { pos.push(x, 0, z); id.push(-1); } }
  pos.unshift(...pos.splice(n)); id.unshift(...id.splice(n / 3)); // Rillen zuerst, Leuchtlinien darüber
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aI', new THREE.Float32BufferAttribute(id, 1)); return g;
}

/** in Schritten: am Stück hielte der Bau der Halle die Seite an */
function* buildGeometry(t: Theme): Steps<THREE.BufferGeometry> {
  const g = new Geo(21), k = new Kit(g, t, 2024, 0), stone = k.stone({ topAmt: 0.18, vary: 0.16 }), dim = k.stone({ topAmt: 0.1, vary: 0.2, noAo: true });
  // Sockel: drei Stufenringe aus Bogensteinen, innen Scheibe
  for (const [r0, r1, y, h, n] of [[2.15, 2.95, -0.02, 0.24, 15], [1.75, 2.35, 0.2, 0.22, 13]] as const) for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, w = 6.283 / n; if (r1 > 2.9 && i === 9) continue; g.add(arcStone(r0, r1 * k.rnd(0.985, 1.01), a + 0.008, a + w - 0.008, h * k.rnd(0.92, 1.03), 4, 0.045).rough(0.014, 3, i + y * 40).move(0, y, 0), stone); }
  g.add(lathe([[1.86, 0.36], [1.92, 0.42], [1.92, 0.56], [1.86, TOP], [1.78, TOP + 0.004], [0.001, TOP + 0.004]], 56, 0, false), k.stone({ topAmt: 0.05, vary: 0.1 }));
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283; g.add(box(0.09, 0.09, 0.05, 0.012).rotY(a).move(Math.sin(a) * 1.92, 0.44, Math.cos(a) * 1.92), { c: '#c9a05a', lo: '#3c2a14', vivid: true, surf: SURF.metal, edge: 0.7 }); }
  g.add(lathe([[13, -0.22], [0.01, -0.2]], 24, 0, false), k.rock({ topAmt: 0.3, y0: -1, y1: 0 }));
  yield;
  // Boden: große Platten im Rund, ausgebrochene Stellen
  for (let q = 0; q < 6; q++) { const r0 = 2.98 + q * 1.5, r1 = r0 + 1.46, n = 14 + q * 4; for (let i = 0; i < n; i++) { const a = ((i + q * 0.5) / n) * 6.283, w = 6.283 / n; if (Math.cos(a) > 0.2 && q > 3) continue; if (noise2(i * 1.7, q * 2.1, 5) < 0.17) { k.debris(3, 0.4, dim, 0.1, 0.24, Math.sin(a + w / 2) * (r0 + 0.7), Math.cos(a + w / 2) * (r0 + 0.7)); continue; } g.add(arcStone(r0, r1, a + 0.006, a + w - 0.006, 0.14, 3, 0.035).rotX(k.rnd(-0.004, 0.004)).move(0, -0.12 + (noise2(i, q) - 0.5) * 0.09, 0), k.stone({ topAmt: 0.22, vary: 0.12, noAo: true, y0: -0.6, y1: 0.05 })); } }
  yield;
  // Säulenrund, vorn offen; Rückwand mit Bogen
  column(g, k, -3.9, -2.6, 0.46, 6.2, 3, 0, stone); column(g, k, 3.9, -2.6, 0.46, 6.2, 4, 0, stone); column(g, k, -5.6, 0.4, 0.46, 3.0, 5, 1, stone); column(g, k, 5.5, 0.6, 0.46, 1.9, 6, 1, stone); column(g, k, -1.95, -5.4, 0.42, 6.2, 7, 0, dim); column(g, k, 1.95, -5.4, 0.42, 4.0, 8, 0.8, dim);
  g.add(shaft(0.44, 2.6, 15, 0.6).rotZ(1.5).rotY(0.5).move(5.6, 0.42, -0.9), stone); g.add(box(1.4, 0.34, 1.4, 0.06, 2).rough(0.05, 2, 3).rotZ(0.5).rotY(0.8).move(4.5, 0.12, 1.4), stone);
  yield;
  // Rückwand mit Spitzbogenfenster
  k.masonry(17, 7.4, 0.8, k.stone({ topAmt: 0.12, vary: 0.24, noAo: true }), { z: -8.4, bh: 0.62, bw: 1.25, top: (x) => 6.9 - Math.abs(x) * 0.12 + noise2(x * 0.7, 3) * 1.8 - (x > 3 ? (x - 3) * 0.75 : 0), hole: (x, y) => y > 1.6 && Math.abs(x) < 1.55 * Math.min(1, Math.max(0, (6.3 - y) / 2.6)) ** 0.62 });
  for (const s of [-1, 1]) { const arc: V3[] = []; for (let i = 0; i <= 12; i++) { const y = 1.6 + (i / 12) * 3.95; arc.push([s * 1.85 * Math.max(0, (5.55 - y) / 2.4 > 1 ? 1 : (5.55 - y) / 2.4) ** 0.62, y, -7.92]); } g.add(tube(arc, [0.17], 8), stone); g.add(tube([[s * 0.62, 1.6, -8.2], [s * 0.62, 4.6, -8.2]], [0.07], 6), stone); } g.add(tube([[-1.7, 3.05, -8.2], [1.7, 3.05, -8.2]], [0.07], 6), stone);
  { const c: V3[] = []; for (let i = 0; i <= 20; i++) c.push([Math.sin((i / 20) * 6.283) * 0.55, 4.0 + Math.cos((i / 20) * 6.283) * 0.55, -8.2]); g.add(tube(c, [0.07], 6), stone); }
  brazier(g, -2.95, 0.75, 0.3); brazier(g, 2.95, 0.75, 1.2);
  yield;
  // Geröll und Fels am Rand
  for (const [x, z, s] of [[-6.9, -3.4, 0.9], [7, -3.2, 1.1], [-7.4, 1.6, 0.8], [7.6, 2, 0.9]] as const) g.add(rock(s * 1.3, s, s, x * 7 | 0, 2).move(x, 0.2, z), k.rock());
  k.debris(26, 4.2, dim, 0.06, 0.2, 0, -3.6);
  for (const [x, z] of [[-2.3, -1.9], [2.4, -1.75], [-2.62, -1.4]] as const) for (let i = 0; i < 4; i++) k.candle(x + k.rnd(-0.2, 0.2), 0.02, z + k.rnd(-0.2, 0.2), k.rnd(0.12, 0.42));
  yield; return g.build();
}
/** zwei Banner in Klassenfarbe mit Finsterniszeichen */
function buildBanners(): THREE.BufferGeometry {
  const g = new Geo(33), k = new Kit(g, THEMES.hub, 5, 0), white: Paint = { c: '#c8c8d4', lo: '#34343e', surf: SURF.cloth, edge: 0.25, vary: 0.04, smooth: true };
  for (const s of [-1, 1]) { const x = s * 3.9, z = -2.02, y = 5.3, p = new Part(), nx = 8, ny = 18, H = 3.5, W = 1.25; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, cut = v === 1 ? Math.abs(u - 0.5) * 0.9 + noise2(i, s) * 0.2 : 0; p.vert((u - 0.5) * W * (1 - 0.06 * Math.sin(v * 3)), -v * H + cut, Math.sin(u * 8 + v * 2.4 + s) * 0.07 * (0.4 + v) + Math.sin(v * 5) * 0.05); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; p.quad(a, a + nx + 1, a + nx + 2, a + 1); } g.add(p.autoUV().move(x, y, z), { ...white, move: flutter(y, H, 0, s * 0.19, 0.08) }); k.add(tube([[x - 0.78, y + 0.02, z], [x + 0.78, y + 0.02, z]], [0.045], 6), { c: '#9a7a48', lo: '#2a1d10', surf: SURF.metal }); } return g.build();
}

export function* stageSteps(d: Omit<EnvDeps, 'scene'>): Steps<Stage> {
  const hall = yield* buildGeometry(THEMES.hub); yield; const banners = buildBanners(); yield;
  const theme: Theme = { ...THEMES.hub, gradeLo: '#0a0e2a', gradeHi: '#ffeeda', sat: 1.05 }, scene = new THREE.Scene(), u = createWorldUniforms(), drop: { dispose(): void }[] = [], own = <T extends { dispose(): void }>(x: T): T => { drop.push(x); return x; }, accent = new THREE.Color('#7fb4ff'), time = u.uTime;
  scene.background = new THREE.Color('#04060d'); const root = new THREE.Group(); scene.add(root);
  // Lichtkarte liegt um (CX, CZ); Welt deshalb dorthin verschoben
  const lit = (x: number, z: number, y: number, color: string, intensity: number, range: number, flicker = 0): LightPlacement => ({ x: CX + x, z: CZ + z, y, color, intensity, range, flicker }) as LightPlacement;
  const map = { w: 32, h: 32 } as LevelMap; u.uLightMap.value = own(bakeLightMap(map, [lit(-2.95, 0.75, 1.5, '#ff9440', 16, 7, 0.35), lit(2.95, 0.75, 1.5, '#ff9440', 16, 7, 0.35), lit(-2.4, -1.7, 0.6, '#ffb060', 6, 3, 0.4), lit(2.4, -1.75, 0.6, '#ffb060', 6, 3, 0.4), lit(0, -6.2, 2, '#7f9cec', 40, 8)])); u.uMapInv.value.set(1 / 32, 1 / 32); u.uDetail.value = d.tex.detail.texture;
  root.position.set(CX, 0, CZ); u.uFocus.value.set(CX, 0, CZ); u.uFogCol.value.set('#0d1430'); u.uFogDeep.value.set('#04060d'); u.uFogP.value.set(6.5, 13.5, 0.25, 0); u.uHero.value.set(1e4, 0, 1e4); u.uRim.value.set('#3f5690'); u.uMoonCol.value.set('#d4e2ff');
  const skip = { value: 3 }, mat = own(worldMaterial(u, skip, { side: THREE.DoubleSide })), tint = own(worldMaterial(u, skip, { side: THREE.DoubleSide, head: 'uniform vec3 uTint;', fragColor: `if(sf==5){ alb*=uTint*1.5; vec2 e=vec2(abs(vWPos.x-${CX.toFixed(1)})-3.9,vWPos.y-3.3); float r=length(e),an=atan(e.x,e.y); float m=smoothstep(.02,.0,abs(r-.30)-.022); m=max(m,step(r,.215)); m=max(m,step(.36,r)*step(r,.40+.16*pow(abs(cos(an*4.)),6.))*step(.80,abs(cos(an*4.)))); m=max(m,step(.53,abs(e.x))*step(abs(e.x),.555)); alb=mix(alb,vec3(.92,.78,.50),m); }`, key: 'tint' }));
  const compile = tint.onBeforeCompile; tint.onBeforeCompile = (s, r) => { compile.call(tint, s, r); s.uniforms.uTint = { value: accent }; };
  const add = (g: THREE.BufferGeometry, m: THREE.Material, cast = false) => { const me = new THREE.Mesh(own(g), m); me.castShadow = cast; me.receiveShadow = cast; root.add(me); return me; };
  add(hall, mat, true); add(banners, tint, true);
  const rune = add(runeRing(), own(new THREE.ShaderMaterial({ uniforms: { uTime: time, uC: { value: accent } }, transparent: true, depthWrite: false, vertexShader: 'attribute float aI; varying float vI; varying vec2 vP; void main(){ vI=aI; vP=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying float vI; varying vec2 vP; uniform float uTime; uniform vec3 uC; void main(){ if(vI<-.5){ gl_FragColor=vec4(.010,.012,.028,.85); return; } float a=atan(vP.x,vP.y); float run=pow(.5+.5*cos(a-uTime*.45),6.); float k=vI<.5?.55+.5*run:.5+1.5*pow(.5+.5*sin(uTime*.8+vI*2.4),3.)+run; gl_FragColor=vec4(mix(uC,vec3(1.),.10*k)*(.95+k*1.0),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }))); rune.position.y = TOP + 0.012; rune.renderOrder = 2;
  // Finsternis im Bogenfenster
  const night = createNightUniforms(), sky = createSky(night); own(sky.geometry); own(sky.material as THREE.Material); scene.add(sky);
  // Flammen
  const fl = own(new THREE.InstancedMesh(own(flameGeometry()), own(flameMaterial(time, engraveUniforms.uLinePx)), 2)), M = new THREE.Matrix4(); [-1, 1].forEach((s, i) => fl.setMatrixAt(i, M.compose(new THREE.Vector3(s * 2.95, 1.12, 0.75), new THREE.Quaternion(), new THREE.Vector3(0.7, 0.7, 0.7)))); fl.frustumCulled = false; fl.renderOrder = 6; root.add(fl);
  // Mondkegel: gestochene Parallelstriche statt weichem Schein
  const cone = add(new THREE.CylinderGeometry(0.75, 2.05, 9, 48, 1, true).translate(0, 4.5 + TOP, 0), own(new THREE.ShaderMaterial({ uniforms: { uTime: time, uC: { value: accent }, uLinePx: engraveUniforms.uLinePx }, transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 vP; uniform float uTime; uniform vec3 uC; void main(){ float a=atan(vP.x,-vP.z)*20.; float id=floor(a),h=fract(sin(id*91.7)*437.5),f=abs(fract(a)-.5)*2.; float y=vP.y/9.; float len=.35+.6*h; float w=(.10+.22*h)*smoothstep(0.,.10,y)*(1.-smoothstep(len*.6,len,1.-y)*.85); float aa=fwidth(a)*2.; float k=(1.-smoothstep(w-aa,w+aa,f))*min(1.,w*1.6/aa)*smoothstep(1.,.75,abs(a)/62.8)*(.7+.3*sin(uTime*.5+h*40.)); gl_FragColor=vec4(mix(vec3(.55,.66,.95),uC,.25)*k*.30,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }))); cone.renderOrder = 4;
  // Staub und Funken
  { const n = Math.round(60 * d.q.particles) + 12, g = new THREE.InstancedBufferGeometry(), a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([noise2(i * 7.1, 1), noise2(i * 5.3, 2), noise2(i * 3.7, 3), i % 3 ? 1 : 0], i * 4); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    const m = add(g, own(new THREE.ShaderMaterial({ uniforms: { uTime: time, uC: { value: accent } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: `attribute vec4 aS; varying vec2 vU; varying float vK; varying vec3 vC; uniform float uTime; uniform vec3 uC; void main(){ float T=5.+aS.z*6.,t=fract(uTime/T+aS.y*9.1); vec3 p; if(aS.w<.5){ float sd=aS.x>.5?1.:-1.; p=vec3(sd*2.95+(aS.z-.5)*.6+sin(t*9.+aS.x*40.)*.2,1.3+t*(1.5+aS.y*2.),.75+(aS.y-.5)*.6); vC=vec3(2.6,1.0,.25); } else { float a=aS.x*25.+t*1.5,r=.5+aS.z*1.7; p=vec3(sin(a)*r,.65+t*3.4,cos(a)*r); vC=uC*1.7; } vK=smoothstep(0.,.12,t)*(1.-t); vec4 c=modelViewMatrix*vec4(p,1.); c.xy+=position.xy*vec2(.4,1.5)*(.011+.012*aS.y); vU=position.xy; gl_Position=projectionMatrix*c; }`, fragmentShader: `varying vec2 vU; varying float vK; varying vec3 vC; void main(){ float k=1.-smoothstep(.55,1.,abs(vU.x)+abs(vU.y)); gl_FragColor=vec4(vC*k*vK,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }))); m.frustumCulled = false; m.renderOrder = 7; }
  // Dreipunktlicht für die Figur (Index < skip: nur Figuren), Mondlicht mit Schatten für alles
  const P = (c: string, i: number, r: number, x: number, y: number, z: number) => { const l = new THREE.PointLight(c, i, r, 1.6); l.position.set(x, y, z); root.add(l); return l; };
  const key = P('#ffe2bd', 15, 9, 1.7, 3.1, 3.2), fill = P('#8fa8ec', 5, 9, -2.8, 1.9, 2.4), back = P('#9fc0ff', 22, 9, -1.2, 3.6, -2.6), glow = P('#7fb4ff', 1.5, 4, 0, TOP + 0.25, 1.2);
  // Mondkegel als Strahler mit Schatten, dazu schwaches Streulicht: außerhalb des Kegels bleibt es dunkel
  const moon = new THREE.SpotLight('#d6e0ff', 330, 16, 0.31, 0.55, 2), soft = new THREE.DirectionalLight('#8fa4e0', 0.5), hemi = new THREE.HemisphereLight('#8c9cd0', '#3a3034', 0.66); moon.position.set(-1.7, 10, 2.0); moon.target.position.set(0, 0.4, 0); soft.position.set(-3, 5, 6); root.add(moon, moon.target, soft, soft.target, hemi); own(moon); if (d.q.shadows) { moon.castShadow = true; moon.shadow.mapSize.set(1024, 1024); moon.shadow.camera.near = 4; moon.shadow.camera.far = 14; moon.shadow.bias = -0.002; moon.shadow.normalBias = 0.025; }
  u.uMoon.value.copy(moon.position).normalize();
  return { scene, theme, u, night, accent, top: TOP,
    setClass(c) { accent.set(c); u.uAccent.value.copy(accent); back.color.copy(accent).lerp(new THREE.Color('#bcd0ff'), 0.45); glow.color.copy(accent); },
    update(dt) { time.value += dt; const t = (night.uTime.value = time.value); key.intensity = 15 * (0.96 + 0.04 * Math.sin(t * 8.3) * Math.sin(t * 5.1)); fill.intensity = 5; },
    aim(cam) { const s = night.uSun.value.set(CX, 4.05, CZ - 8.4).sub(cam.position).normalize(); night.uSunR.value = 0.052; night.uSunX.value.set(-s.z, 0, s.x).normalize(); night.uSunY.value.crossVectors(night.uSunX.value, s); night.uPInv.value.copy(cam.projectionMatrixInverse); night.uCamW.value.copy(cam.matrixWorld); },
    dispose() { for (const x of drop) x.dispose(); drop.length = 0; scene.clear(); } };
}
/** Weltlage der Bühnenmitte */
export const STAGE_CENTER = { x: CX, z: CZ };
