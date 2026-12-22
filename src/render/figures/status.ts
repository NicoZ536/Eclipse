/** Zustände am Körper: Farbschleier über das Material, dazu höchstens wenige geteilte Zusatznetze (Flammen, Schild, Eis, Elite-Aura). */
import * as THREE from 'three';
import type { Actor } from '../../contracts/sim';
import type { EliteModId, StatusId } from '../../contracts/ids';
import type { QualitySettings } from '../quality';
import { engraveUniforms } from '../style/engraving';
import { damp } from '../../core/math';
import { EliteMods } from '../../sim/registry';
import type { RiggedFigure } from './figure';

const ELITE_COLOR: Record<EliteModId, string> = { volatile: '#ff7a2f', summoner: '#9a6bff', defiler: '#7fd13b', mender: '#4fe0a0', frenzied: '#ff7a3a', shielded: '#6fb7ff', swift: '#f4e06a', vampiric: '#c04a9a', frostbound: '#7fe3ff', stormcharged: '#a9b4ff' };
const eliteColor = (id: EliteModId) => EliteMods.find(id)?.color ?? ELITE_COLOR[id];
type OverlayKind = 'flame' | 'shield' | 'ice' | 'aura';
const geos = new Map<OverlayKind, THREE.BufferGeometry>();
function overlayGeometry(k: OverlayKind): THREE.BufferGeometry {
  let g = geos.get(k); if (g) return g;
  if (k === 'shield') g = new THREE.IcosahedronGeometry(1, 3);
  else if (k === 'aura') { g = new THREE.CylinderGeometry(1, 1.18, 1, 28, 1, true); g.translate(0, 0.5, 0); }
  else if (k === 'flame') { const p: number[] = [], uv: number[] = [], ix: number[] = []; for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.55 + 0.45 * ((i * 0.618) % 1), y = ((i * 0.37) % 1) * 0.72, w = 0.26, h = 0.4, x = Math.cos(a) * r, z = Math.sin(a) * r, dx = -Math.sin(a) * w, dz = Math.cos(a) * w, b = p.length / 3; p.push(x - dx, y, z - dz, x + dx, y, z + dz, x + dx, y + h, z + dz, x - dx, y + h, z - dz); uv.push(0 + i, 0, 1 + i, 0, 1 + i, 1, 0 + i, 1); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); } g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); }
  else { const parts: number[] = []; for (let i = 0; i < 9; i++) { const a = i * 2.399, r = 0.55 + 0.4 * ((i * 0.618) % 1), h = 0.28 + 0.42 * ((i * 0.41) % 1), c = new THREE.ConeGeometry(0.16, h, 5, 1).toNonIndexed(); c.translate(0, h / 2, 0); c.rotateZ(-0.45 * r); c.rotateY(a); c.translate(Math.cos(a) * r, -0.04, -Math.sin(a) * r); parts.push(...(c.getAttribute('position').array as Float32Array)); } g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(parts, 3)); g.computeVertexNormals(); }
  geos.set(k, g); return g;
}
const VS = `varying vec2 vUv; varying vec3 vN, vV, vP; void main(){ vUv = uv; vP = position; vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const NOISE = `float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5); } float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }`;
const FS: Record<OverlayKind, string> = {
  // Flammen wie gestochen: zwei flache Farbtöne mit Tuscherand
  flame: `float x = abs(fract(vUv.x) * 2. - 1.), id = floor(vUv.x), y = vUv.y; float n = n2(vec2(fract(vUv.x) * 2.4 + id * 7., y * 1.8 - uT * 2.4)); float f = n * .75 + .72 - y * 1.05 - x * x * 1.05; f *= smoothstep(0., .1, y); if (f < .5) discard; float w = max(fwidth(f), .012); vec3 c = mix(uC, vec3(1., .74, .3), smoothstep(.72 - w, .72 + w, f)); c = mix(uInk, c, smoothstep(.55, .55 + w * 1.5, f)); gl_FragColor = vec4(c * (f > .55 ? 1.15 : 1.), uA);`,
  // Schutzfeld: waagerechte Stichlinien, zum Rand dichter
  shield: `float fr = pow(1. - abs(dot(normalize(vN), normalize(vV))), 1.8); float c = vP.y * 16. + sin(vP.x * 9. + uT) * .25 + uT * .4; float w = fwidth(c); float ln = 1. - smoothstep(.12 + fr * .3, .12 + fr * .3 + w * 1.5, abs(fract(c) - .5) * 2. * .5); float a = ln * smoothstep(.12, .75, fr) * .8 + smoothstep(.82, .9, fr) * .9 + fr * .1; gl_FragColor = vec4(uC * 1.1, a * uA);`,
  // Elite-Aura: Strahlenkranz aus einzelnen Strichen
  aura: `float y = vUv.y, id = floor(vUv.x * 46.), h0 = h(vec2(id, 3.)), len = .22 + .6 * h0 * (.65 + .35 * sin(uT * (1.5 + 2. * h0) + id)); float x = abs(fract(vUv.x * 46.) - .5) * 2.; float a = step(y, len) * (1. - smoothstep(.55 * (1. - y / len), .55 * (1. - y / len) + .2, x)); a = max(a, 1. - smoothstep(.02, .03, y)); gl_FragColor = vec4(uC * 1.15, a * uA);`,
  ice: `float d = dot(normalize(vN), normalize(vec3(.3, .8, .5))); float c = (vP.y * 54. + vP.x * 20.); float w = fwidth(c); float dk = 1. - smoothstep(-.4, .8, d); float ln = 1. - smoothstep(dk * .8, dk * .8 + w * 1.6, abs(fract(c) - .5) * 2.); float ed = smoothstep(.62, .75, 1. - abs(dot(normalize(vN), normalize(vV)))); gl_FragColor = vec4(mix(mix(uC * .75, vec3(.9, .97, 1.), smoothstep(-.2, .7, d)), uInk, max(ln * .75, ed)), uA);`,
};
function overlayMaterial(k: OverlayKind, color: string) { return new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uA: { value: 0 }, uC: { value: new THREE.Color(color) }, uInk: engraveUniforms.uInk }, vertexShader: VS, fragmentShader: `uniform float uT, uA; uniform vec3 uC, uInk; varying vec2 vUv; varying vec3 vN, vV, vP; ${NOISE} void main(){ ${FS[k]} \n#include <colorspace_fragment>\n }`, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }); }

/** Schleierfarbe je Zustand (Anteil 0..1); spätere gewinnen */
const WASH: Partial<Record<StatusId, [string, number]>> = { bleed: ['#7a3040', 0.28], weaken: ['#4a3a66', 0.35], curse: ['#5a2a80', 0.45], chill: ['#7fc4f0', 0.45], wet: ['#3b6c92', 0.35], burn: ['#ff7430', 0.4], poison: ['#6fc93a', 0.55], shock: ['#b9c4ff', 0.3], enrage: ['#ff8a2a', 0.45], stun: ['#d8c890', 0.12] };
/** Umrissfarbe je Zustand und Breitenfaktor */
const RIM: Partial<Record<StatusId, [string, number]>> = { burn: ['#ff8a3a', 1.7], poison: ['#7fe03a', 1.6], shock: ['#dfe6ff', 2.2], mark: ['#ff6ad0', 2], vulnerable: ['#ffc04a', 1.5], soulbind: ['#3fe8b8', 1.9], taunt: ['#ffb84a', 1.6], invulnerable: ['#ffe9a0', 2.3], haste: ['#7ff0cc', 1.5], regen: ['#6aeb98', 1.5], fortify: ['#8fc0ff', 1.8], empower: ['#ffb060', 1.8], enrage: ['#ff7a1a', 2.2], invisible: ['#9a7bff', 1.6], freeze: ['#c8f0ff', 1.8] };

export class StatusVisuals {
  private overlays = new Map<OverlayKind, { m: THREE.Mesh; a: number }>(); private base: THREE.Color | null; private c = new THREE.Color(); private elite = 0;
  constructor(private f: RiggedFigure, private q: QualitySettings) { this.base = f.model.rim ? new THREE.Color(f.model.rim) : null; }
  private overlay(k: OverlayKind, on: number, color: string, dt: number, t: number) {
    let o = this.overlays.get(k); if (!o) { if (!on) return; const m = new THREE.Mesh(overlayGeometry(k), overlayMaterial(k, color)), M = this.f.model, r = M.rig.kind === 'quad' ? M.height * 0.6 : Math.max(0.42, M.height * 0.27); m.renderOrder = 3;
      if (k === 'shield') { m.position.y = M.height * 0.5; m.scale.set(r * 1.45, M.height * 0.57, r * 1.45); } else if (k === 'aura') m.scale.set(r * 1.25, M.height * 0.55, r * 1.25); else if (k === 'flame') m.scale.set(r * 0.95, M.height * 0.95, r * 0.95); else m.scale.set(r * 1.05, M.height * 0.5, r * 1.05); this.f.root.add(m); o = { m, a: 0 }; this.overlays.set(k, o); }
    o.a = damp(o.a, on, 9, dt); const mat = o.m.material as THREE.ShaderMaterial; o.m.visible = o.a > 0.02; mat.uniforms.uA!.value = o.a; mat.uniforms.uT!.value = t; if (on) (mat.uniforms.uC!.value as THREE.Color).set(color);
  }
  update(a: Actor, dt: number, t: number) {
    const u = this.f.mat.u; let wash: [string, number] | null = null, rim: [string, number] | null = null, burn = 0, ice = 0;
    for (const s of a.statuses) { wash = WASH[s.id] ?? wash; rim = RIM[s.id] ?? rim; if (s.id === 'burn') burn = 1; else if (s.id === 'freeze') ice = 1; }
    const w = u.uWash.value, k = wash ? wash[1] : 0; if (wash) { this.c.set(wash[0]); w.x = this.c.r; w.y = this.c.g; w.z = this.c.b; } w.w = damp(w.w, k, 8, dt); u.uIce.value = damp(u.uIce.value, ice, ice ? 18 : 6, dt);
    const el = a.elite?.length ? eliteColor(a.elite[Math.floor(t * 0.5) % a.elite.length]!) : null; if (el) this.elite += dt; const flick = rim?.[0] === '#cfd8ff' ? (Math.sin(t * 47) > 0.2 ? 1 : 0.3) : 1;
    const L = u.uLine.value, line = rim ? this.c.set(rim[0]) : el ? this.c.set(el) : this.base; // Umriss wechselt von Tusche zur Bedeutungsfarbe
    if (line) { const q = L.w < 0.05 ? 1 : Math.min(1, dt * 9); L.x += (line.r - L.x) * q; L.y += (line.g - L.y) * q; L.z += (line.b - L.z) * q; } L.w = damp(L.w, line ? flick : 0, 12, dt);
    u.uLineW.value = damp(u.uLineW.value, rim ? rim[1] : el ? 1.9 + 0.3 * Math.sin(t * 3.2) : this.base ? 1.4 : 1, 10, dt);
    const alive = a.dead ? 0 : 1; this.overlay('flame', burn * alive, '#ff6a1c', dt, t); this.overlay('shield', a.shield > 0 ? alive * 0.9 : 0, '#6fb4ff', dt, t); this.overlay('ice', ice * alive, '#a8e4ff', dt, t); if (this.q.tier !== 'low' || a.boss) this.overlay('aura', el ? alive * 0.8 : 0, el ?? '#ffffff', dt, t);
  }
  dispose() { for (const o of this.overlays.values()) (o.m.material as THREE.Material).dispose(); this.overlays.clear(); }
}
