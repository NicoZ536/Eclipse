/** Die große Sonne, ihr Riss, die Kette und die Splitter für Einstellung 3 und 4. */
import * as THREE from 'three';
import { DISPLAY_GLSL } from '../backdrop/nightGlsl';
import { engraveUniforms } from '../style/engraving';
import { SURF } from '../geo/Geo';
import { Geo } from '../geo/Geo';
import { Part } from '../geo/Part';
import { LINES_GLSL } from './sky';

const FRAG = /* glsl */`
varying vec3 vL,vW,vN; uniform float uTime,uLinePx,uCrack,uDark,uGlow; ${LINES_GLSL}
vec3 h3(vec3 p){ return fract(sin(vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))))*43758.5453); }
float edges(vec3 p){ vec3 i=floor(p),f=fract(p); float a=9.,b=9.; vec3 ma=vec3(0.); for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){ vec3 g=vec3(float(x),float(y),float(z)),r=g+h3(i+g)*.9-f; float d=dot(r,r); if(d<a){ b=a; a=d; ma=r; } else if(d<b) b=d; } return sqrt(b)-sqrt(a); }
void main(){ vec3 n=normalize(vL),v=normalize(cameraPosition-vW); float nv=max(dot(normalize(vN),v),0.),rim=1.-nv; vec3 q=n+.10*vec3(n1(n.xy*7.),n1(n.yz*7.),n1(n.zx*7.));
 vec3 c=mix(vec3(1.,.93,.62),vec3(1.,.62,.16),smoothstep(.1,.85,rim)); float fl=n1(vec2(atan(n.x,n.z)*7.+n.y*5.,n.y*9.-uTime*.35))*.6+n1(vec2(atan(n.x,n.z)*19.,n.y*21.+uTime*.6))*.4;
 float co=(n.y*26.+3.*fl+1.2*sin(n.x*5.+n.z*3.)),ink=lineSet(co,max(fwidth(co),1e-5),clamp(rim*.62+fl*.42-.22,0.,.6)); c=mix(c,vec3(.62,.24,.06),ink*.85); c*=uGlow*(1.+.35*fl);
 float e=edges(q*2.1),e2=edges(q*5.3+3.),d0=distance(n,normalize(vec3(.35,.2,.9))),reach=smoothstep(uCrack*2.6,uCrack*2.6-.5,d0),w=.05+.16*uCrack*uCrack; float cr=(1.-smoothstep(w*.6,w,e))*reach,cr2=(1.-smoothstep(.02,.05,e2))*reach*step(.3,uCrack);
 float k=smoothstep(uDark*2.9-.35,uDark*2.9-.6,d0+.25*(fl-.5)); k=uDark<=0.?0.:k; vec3 coal=mix(vec3(.018,.014,.04),vec3(.16,.12,.34),lineSet(co*1.3,max(fwidth(co*1.3),1e-5),.18+.3*rim)); c=mix(c,coal,k);
 vec3 hot=mix(vec3(1.9,1.75,1.4),vec3(1.5,.75,.25),k); c=mix(c,hot,cr*(1.-.35*k*uDark)); c=mix(c,vec3(.45,.16,.03),(1.-smoothstep(w,w*1.5+.02,e))*reach*(1.-cr)*(1.-k)*.8); c=mix(c,hot*.8,cr2*.6*(1.-k)); c+=vec3(.5,.42,1.)*pow(rim,3.)*k*.9;
 gl_FragColor=vec4(c,1.); ${DISPLAY_GLSL} }`;
export class SunBall {
  readonly mesh: THREE.Mesh; readonly u = { uTime: { value: 0 }, uLinePx: engraveUniforms.uLinePx, /** Risse 0..1 */ uCrack: { value: 0 }, /** Erlöschen 0..1 */ uDark: { value: 0 }, uGlow: { value: 1 } }; private g = new THREE.SphereGeometry(1, 64, 40); private m: THREE.ShaderMaterial;
  constructor() { this.m = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: 'varying vec3 vL,vW,vN; void main(){ vL=position; vN=mat3(modelMatrix)*normal; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: FRAG }); this.mesh = new THREE.Mesh(this.g, this.m); }
  dispose() { this.g.dispose(); this.m.dispose(); }
}
/** Kettenglied entlang +Z, Länge 1 (außen 1,42), damit benachbarte ineinandergreifen */
export function linkGeo(hot = 0): Geo {
  const g = new Geo(31), p = new Part(), n = 18, m = 7, r = 0.115, w = 0.27, l = 0.44, id: number[][] = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), x = Math.sign(s) * Math.abs(s) ** 0.75 * w, z = c * w + Math.sign(c) * Math.min(1, Math.abs(c) * 1.6) * l, nx = s, nz = c, row: number[] = []; for (let j = 0; j < m; j++) { const b = (j / m) * Math.PI * 2; row.push(p.vert(x + nx * Math.cos(b) * r, Math.sin(b) * r, z + nz * Math.cos(b) * r)); } id.push(row); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = id[i]!, b = id[(i + 1) % n]!, j1 = (j + 1) % m; p.quad(a[j]!, a[j1]!, b[j1]!, b[j]!); } g.add(p, { c: hot ? '#ffb45a' : '#b0895c', lo: hot ? '#e0702c' : '#5a3a34', y0: -0.4, y1: 0.3, vary: 0.05, edge: 0.7, surf: SURF.metal, smooth: true, vivid: true, noAo: true, ...(hot ? { glow: hot } : {}) }); return g;
}
const v = new THREE.Vector3(), w = new THREE.Vector3(), up = new THREE.Vector3(), z = new THREE.Vector3(), x = new THREE.Vector3(), mt = new THREE.Matrix4();
/** Macht aus einer Bahn über 0..1 eine nach Metern: Sonst drängen sich die Glieder, wo die Bahn kürzer ist als gedacht, und stecken ineinander */
export function paced(raw: (q: number, out: THREE.Vector3) => void, n = 320): { length: number; at: (s: number, out: THREE.Vector3) => void; /** Meter bis zur Stelle q der Bahn */ upTo: (q: number) => number } {
  const way = new Float32Array(n + 1), a = new THREE.Vector3(), b = new THREE.Vector3(); raw(0, a); for (let i = 1; i <= n; i++) { raw(i / n, b); way[i] = way[i - 1]! + a.distanceTo(b); a.copy(b); }
  const length = way[n]!; return { length, upTo: (q) => { const i = Math.min(n - 1, Math.max(0, Math.floor(q * n))); return way[i]! + (way[i + 1]! - way[i]!) * Math.min(1, q * n - i); }, at: (s, out) => { let lo = 0, hi = n; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (way[mid]! <= s) lo = mid; else hi = mid; } raw(Math.min(1, (lo + (s - way[lo]!) / Math.max(1e-6, way[hi]! - way[lo]!)) / n), out); } };
}
/** Glieder auf eine Bahn legen: `at(s)` liefert den Ort nach s Metern; ab `end` ist die Kette zu Ende */
export function layChain(m: THREE.InstancedMesh, at: (s: number, out: THREE.Vector3) => void, start: number, end: number, size: number, slide = 0) {
  let i = 0; const first = Math.ceil((start - slide) / size); for (let k = first; i < m.count; k++) { const s = k * size + slide; if (s > end) break; at(s, v); at(s + size * 0.5, w); z.copy(w).sub(v).normalize(); up.set(0.3, 0.2, 1).normalize(); x.crossVectors(up, z).normalize(); up.crossVectors(z, x); const tw = (k & 1 ? Math.PI / 2 : 0) + 0.25, c = Math.cos(tw), n = Math.sin(tw); w.copy(x).multiplyScalar(c).addScaledVector(up, n); up.crossVectors(z, w); mt.makeBasis(w.multiplyScalar(size), up.multiplyScalar(size), z.multiplyScalar(size)); mt.setPosition(v); m.setMatrixAt(i++, mt); }
  mt.makeScale(0, 0, 0); for (; i < m.count; i++) m.setMatrixAt(i, mt); m.instanceMatrix.needsUpdate = true;
}
