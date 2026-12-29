/**
 * Der Strahl des Leuchtturms. Den Lichtstreifen am Boden und auf allen Dingen rechnet das Weltmaterial (`BEAM_GLSL` in core/world.ts): keine Netze, keine Zeichenaufrufe, gleiches Bild auf jedem Gelände.
 * Schatten kommen aus einer Karte mit dem Abstand zur Schattenkante (2 Texel je Meter): Steine, Wände und Zeltplanen fest, zerbrechliche Steine werden nachgetragen, wenn sich ihr Zustand ändert.
 * Eigene Netze sind nur die drehende Linse und das staubige Lichtband darüber, beide nur in Reichweite. Maße liest alles aus sim/world/beam.ts.
 */
import * as THREE from 'three';
import type { Interactable, LevelMap, WorldState } from '../../contracts/sim';
import { SOLID } from '../../contracts/ids';
import { damp } from '../../core/math';
import { beamHalf, SHADE_LEN, SHADES, WALL_SHADE } from '../../sim/world/beam';
import { beamRegion, BEAM_RAYS, BEAM_VEILS } from '../core/world';
import { ENGRAVE_GLSL, engraveUniforms } from '../style/engraving';
import type { Steps } from '../figures/core/tables';
import { ExtraDefs, propGeometry } from '../props';
import { LENS_Y, towerLens } from '../props/towerLens';
import type { EnvCtx, EnvModule } from './types';

/** Texel je Meter; Wertebereich ±4 m um die Schattenkante */ export const SHADE_RES = 2, SHADE_SPAN = 8;
const TALL = new Set<number>([SOLID.wall, SOLID.cliff, SOLID.forest, SOLID.ruin]);
export interface ShadeStone { x: number; z: number; r: number }
/** Abstand zum Schatten eines Steins, > 0 darin. Der Schatten beginnt in seiner Mitte und zieht vom Turm weg */
export function behindStone(q: ShadeStone, tx: number, tz: number, x: number, z: number): number { const lx = q.x - tx, lz = q.z - tz, l = Math.hypot(lx, lz) || 1, dx = x - q.x, dz = z - q.z, along = (dx * lx + dz * lz) / l, side = Math.abs(dx * lz - dz * lx) / l, a = Math.min(q.r - side, along, SHADE_LEN - along); return a >= 0 ? a : -Math.hypot(Math.max(0, side - q.r), Math.max(0, -along, along - SHADE_LEN)); }
/** Fester Teil der Schattenkarte: hinter Wänden, unter den Zeltplanen von Start und Lager, hinter den Steinen der Karte. Dieselbe Rechnung wie `isShaded`, nur als Abstand */
export function* beamShadeSteps(m: LevelMap, t: { x: number; z: number }): Steps<Float32Array> {
  const { w, h } = m, n = w * h, cell = new Uint8Array(n), D = new Float32Array(n);
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) { const i = z * w + x; if (m.solid[i]) continue; const px = x + 0.5, pz = z + 0.5, d = Math.hypot(t.x - px, t.z - pz) || 1, ux = (t.x - px) / d, uz = (t.z - pz) / d; for (let k = 0.5; k <= WALL_SHADE && k < d; k += 0.5) { const cx = Math.floor(px + ux * k), cz = Math.floor(pz + uz * k); if (cx < 0 || cz < 0 || cx >= w || cz >= h) break; const j = cz * w + cx; if (m.solid[j] && TALL.has(m.fill[j]!)) { cell[i] = 1; break; } } }
  yield; const chamfer = (v: number) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = cell[i] === v ? 30 : 0; const g = (x: number, z: number, d: number) => (x < 0 || z < 0 || x >= w || z >= h ? 30 : o[z * w + x]! + d), S = Math.SQRT2; for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) { const i = z * w + x; o[i] = Math.min(o[i]!, g(x - 1, z, 1), g(x, z - 1, 1), g(x - 1, z - 1, S), g(x + 1, z - 1, S)); } for (let z = h - 1; z >= 0; z--) for (let x = w - 1; x >= 0; x--) { const i = z * w + x; o[i] = Math.min(o[i]!, g(x + 1, z, 1), g(x, z + 1, 1), g(x + 1, z + 1, S), g(x - 1, z + 1, S)); } return o; };
  const a = chamfer(1), b = chamfer(0); for (let i = 0; i < n; i++) D[i] = cell[i] ? a[i]! - 0.5 : 0.5 - b[i]!; yield;
  // einmal geglättet: Treppen der Zellen werden Schrägen, die Kante wandert höchstens eine Handbreit
  const smooth = D.slice(); for (let z = 1; z < h - 1; z++) for (let x = 1; x < w - 1; x++) { const i = z * w + x; smooth[i] = (D[i]! * 4 + (D[i - 1]! + D[i + 1]! + D[i - w]! + D[i + w]!) * 2 + D[i - w - 1]! + D[i - w + 1]! + D[i + w - 1]! + D[i + w + 1]!) / 16; } yield;
  const W = w * SHADE_RES, H = h * SHADE_RES, o = new Float32Array(W * H), at = (x: number, z: number) => { x = Math.min(w - 1.001, Math.max(0, x - 0.5)); z = Math.min(h - 1.001, Math.max(0, z - 0.5)); const X = x | 0, Z = z | 0, u = x - X, v = z - Z, i = Z * w + X; return (smooth[i]! * (1 - u) + smooth[i + 1]! * u) * (1 - v) + (smooth[i + w]! * (1 - u) + smooth[i + w + 1]! * u) * v; };
  for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) o[z * W + x] = at((x + 0.5) / SHADE_RES, (z + 0.5) / SHADE_RES); yield;
  for (const r of m.rooms) if (r.type === 'start' || r.type === 'camp') stamp(o, W, H, r.x, r.z, r.r + 6, (x, z) => r.r + 1 - Math.hypot(x - r.x, z - r.z));
  for (const p of m.props) if (SHADES.has(p.kind) && !p.hidden) stampStone(o, W, H, { x: p.x, z: p.z, r: p.collide }, t); return o;
}
/** Vereinigung: je Texel zählt der größere Abstand */
function stamp(o: Float32Array, W: number, H: number, cx: number, cz: number, R: number, f: (x: number, z: number) => number) { for (let z = Math.max(0, Math.floor((cz - R) * SHADE_RES)); z <= Math.min(H - 1, Math.ceil((cz + R) * SHADE_RES)); z++) for (let x = Math.max(0, Math.floor((cx - R) * SHADE_RES)); x <= Math.min(W - 1, Math.ceil((cx + R) * SHADE_RES)); x++) { const v = f((x + 0.5) / SHADE_RES, (z + 0.5) / SHADE_RES), i = z * W + x; if (v > o[i]!) o[i] = v; } }
export const stampStone = (o: Float32Array, W: number, H: number, q: ShadeStone, t: { x: number; z: number }) => stamp(o, W, H, q.x, q.z, SHADE_LEN + q.r + 3, (x, z) => behindStone(q, t.x, t.z, x, z));
export const encodeShade = (v: number) => Math.max(0, Math.min(255, Math.round((v / SHADE_SPAN + 0.5) * 255)));

/** Trifft der große Strahl diese Stelle? Nur fürs Bild, aus denselben Werten wie der Boden; `w` = Kartenbreite */
export function litAt(u: Pick<EnvCtx['u'], 'uBeam' | 'uBeamK' | 'uBeamMap'>, w: number, x: number, z: number): boolean {
  const b = u.uBeam.value, k = u.uBeamK.value; if (k.z <= 0) return false; const dx = x - b.x, dz = z - b.y, d = dx * b.z + dz * b.w; if (d <= 0 || Math.abs(dx * b.w - dz * b.z) > k.x + k.y * d) return false;
  const t = u.uBeamMap.value as THREE.DataTexture | null; if (!t) return true; const W = t.image.width as number, R = W / w; return (t.image.data as Uint8Array)[Math.floor(z * R) * W + Math.floor(x * R)]! < 128;
}

ExtraDefs.i_tower_lens = { n: 1, build: towerLens };
/** Lichtband: zwei Lagen über dem Boden (eine tief, eine von der Linse her fallend) aus wandernden Staubfäden, vor Steinen ausgespart */
const BV = /* glsl */`uniform vec4 uBeam,uBeamK; varying vec2 vQ; varying vec3 vW; varying float vL; void main(){ float u=position.x,L=mix(2.,78.,u*u*.4+u*.6),h=uBeamK.x+uBeamK.y*L; vL=position.z; vQ=vec2(L,position.y); vec2 q=uBeam.xy+uBeam.zw*L+vec2(uBeam.w,-uBeam.z)*position.y*h*mix(1.,.8,vL); vec3 w=vec3(q.x,mix(.75,1.3+${(LENS_Y - 1.3).toFixed(2)}*exp(-L*.05),vL),q.y); vW=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`;
const BF = /* glsl */`uniform sampler2D uDetail,uBeamMap; uniform vec4 uBeam,uBeamK; uniform vec2 uMapInv; uniform float uTime,uMotion,uLinePx; uniform vec3 uCol,uHero; varying vec2 vQ; varying vec3 vW; varying float vL; ${ENGRAVE_GLSL}
void main(){ float x=abs(vQ.y),t=uTime*uMotion; float n=texture2D(uDetail,vec2(vQ.x*.021-t*.006,vQ.y*.35+vL*.4)).a,m=texture2D(uDetail,vec2(vQ.x*.07-t*.013,vQ.y*1.1+vL*.7)).b; float ln=engLines(vQ.y*(3.2+vL)+n*.9,clamp(.5*n*(.4+m),0.,.5)); float sh=vL>.5?0.:(texture2D(uBeamMap,vW.xz*uMapInv).r-.5)*${SHADE_SPAN}.;
 float a=(1.-smoothstep(.72,1.,x))*smoothstep(2.,7.,vQ.x)*(1.-smoothstep(40.,76.,vQ.x))*(1.-smoothstep(-.35,.05,sh)); a*=1.7*(.08+.5*n*n+.65*ln*n)*mix(.3,.42*exp(-vQ.x*.035)+.05,vL)*mix(.45,1.,smoothstep(1.,3.5,distance(vW.xz,uHero.xz))); a*=uBeamK.z; if(a<.003) discard; gl_FragColor=vec4(uCol,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor=vec4(gl_FragColor.rgb*a,0.); }`;

const REACH = 34, OPEN = 'open_lens', VEIL = 'mirror_shade', RAY = 'mirror_ray';
export function* beamSteps(ctx: EnvCtx): Steps<EnvModule> {
  const { map, u, root } = ctx, K = u.uBeamK.value, quiet = () => { K.set(0, 0, 0, 0); u.uLens.value.set(0, 0, 0, 0); u.uRayN.value.set(0, 0); u.uBeamMap.value = null; }; quiet(); if (!beamRegion(map.regionId)) return { dispose() {} };
  const seat = map.tower ?? { x: 0, z: 0 }, base = yield* beamShadeSteps(map, seat), W = map.w * SHADE_RES, H = map.h * SHADE_RES, live = new Float32Array(base), data = new Uint8Array(W * H); for (let i = 0; i < data.length; i++) data[i] = encodeShade(base[i]!); yield;
  const tex = new THREE.DataTexture(data, W, H, THREE.RedFormat); tex.unpackAlignment = 1; tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true; u.uBeamMap.value = tex;
  // Linse über dem Turm der Karte; das Lichtband folgt dem Zustand allein im Shader
  const lens = new THREE.Mesh(propGeometry('i_tower_lens', 0, ctx.theme), ctx.material({ local: true, side: THREE.DoubleSide })); lens.position.set(seat.x, 0, seat.z); lens.visible = false; root.add(lens); yield;
  const g = new THREE.BufferGeometry(), P: number[] = [], I: number[] = [], S = 16; for (const l of [0, 1]) for (let j = 0; j <= S; j++) for (const y of [-1, 0, 1]) { const b = P.length / 3; P.push(j / S, y, l); if (j < S && y < 1) I.push(b, b + 3, b + 4, b, b + 4, b + 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const mat = new THREE.ShaderMaterial({ vertexShader: BV, fragmentShader: BF, uniforms: { uBeam: u.uBeam, uBeamK: u.uBeamK, uBeamMap: u.uBeamMap, uDetail: u.uDetail, uMapInv: u.uMapInv, uTime: u.uTime, uMotion: u.uMotion, uHero: u.uHero, uLinePx: engraveUniforms.uLinePx, uCol: { value: new THREE.Color('#ffdf9e') } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, premultipliedAlpha: true }), band = new THREE.Mesh(g, mat); band.frustumCulled = false; band.renderOrder = 3; /* unter den Warnflächen (4), sonst bleicht der Staub sie aus */ band.visible = false; root.add(band);
  /** Steine, die zerbrechen können, stehen als Interactable: Ändert sich einer, wird die Karte einmal neu zusammengesetzt */ let mark = 0;
  const stones = (list: readonly Interactable[], t: { x: number; z: number }) => { let s = 0; for (const i of list) if (i.kind === 'wind_stone' && i.state !== 2) s = (s * 31 + i.id * 7 + Math.round(i.x * 4) + Math.round(i.z * 4) * 513) | 0; if (s === mark) return; mark = s; live.set(base); for (const i of list) if (i.kind === 'wind_stone' && i.state !== 2) stampStone(live, W, H, { x: i.x, z: i.z, r: i.data.r ?? i.radius }, t); for (let i = 0; i < data.length; i++) data[i] = encodeShade(live[i]!); tex.needsUpdate = true; };
  const h0 = beamHalf(0), h1 = beamHalf(1) - h0;
  return {
    update(dt, f, s) {
      const b = s?.state.run.beam; if (!s || !b) { K.z = 0; lens.visible = band.visible = false; return; } stones(s.state.interactables, b);
      const a = b.a - (b.w * (1 - s.alpha)) / 60; /* zwischen zwei Schritten der Simulation */ u.uBeam.value.set(b.x, b.z, Math.sin(a), Math.cos(a)); K.x = h0; K.y = h1; K.w = b.w; K.z = damp(K.z, b.held > 0 ? 1.15 : 1, 3, dt); zones(s.state, u);
      lens.position.set(b.x, LENS_Y, b.z); lens.rotation.y = a; lens.visible = !!map.tower && Math.hypot(b.x - f.x, b.z - f.z) < REACH;
      const dx = f.x - b.x, dz = f.z - b.z, d = dx * u.uBeam.value.z + dz * u.uBeam.value.w, side = Math.abs(dx * u.uBeam.value.w - dz * u.uBeam.value.z); band.visible = d > -REACH && side < beamHalf(Math.max(0, d)) + 24;
    },
    dispose() { quiet(); root.remove(lens, band); g.dispose(); mat.dispose(); tex.dispose(); },
  };
}
/** Licht, das der Kampf hinstellt: offene Linse über der Arena, wandernde Spiegelschatten, geworfene Strahlen der Standspiegel */
function zones(s: WorldState, u: EnvCtx['u']) {
  let veils = 0, rays = 0, open = false; const L = u.uLens.value; for (const z of s.zones) {
    if (z.look === OPEN && z.shape.k === 'circle') { open = true; L.set(z.x, z.z, z.shape.r, z.progress ?? 1); } else if (z.look === VEIL && z.shape.k === 'circle' && veils < BEAM_VEILS) u.uVeils.value[veils++]!.set(z.x, z.z, z.shape.r, 0); else if (z.look === RAY && z.shape.k === 'rect' && rays < BEAM_RAYS) { u.uRays.value[rays]!.set(z.x, z.z, Math.sin(z.rot), Math.cos(z.rot)); u.uRaysK.value[rays++]!.set(z.shape.l, z.shape.w / 2, z.progress ?? 0, 0); }
  } if (!open) L.set(0, 0, 0, 0); u.uRayN.value.set(rays, veils);
}
