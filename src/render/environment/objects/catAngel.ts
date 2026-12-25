/** Engelsflügel und Heiligenschein für Kuschel und Gizmo, solange sie unter ihrem Holzschild sitzen. Beides wächst Feder um Feder: Die Flügel breiten sich weit aus und falten sich dann ein wenig; danach löst es sich von den Spitzen her in Licht und Flaum auf. */
import * as THREE from 'three';
import { clamp, damp } from '../../../core/math';

/** s, bis die Flügel offen sind; s, die sie so bleiben; s, bis sie halb angelegt sind; s, bis alles verweht ist */ export const GROW = 1.7, HOLD = 0.45, TUCK = 1.3, FADE = 2.6;
/** So weit reicht der Flügel zum Freund hin höchstens, m: Beide sitzen 1,24 m auseinander, also trifft er dessen Flügel nie, auch nicht beim Aufklappen */ export const REACH = 0.6;
interface Feather { /** Ansatz am Flügelarm */ x: number; y: number; /** Richtung offen, rad ab der Waagerechten */ a: number; len: number; wide: number; /** Lage: vorn größer */ z: number; /** 0 am Rücken … 1 an der Spitze */ ord: number }
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Flügelarm von der Schulter über den Bug zur Hand; die Hand ist so lang wie der Unterarm */ const ARM = [[0.028, -0.02], [0.045, 0.07], [0.1, 0.145], [0.17, 0.15], [0.245, 0.175]] as const;
function arm(t: number): [number, number] { const f = clamp(t, 0, 1) * (ARM.length - 1), i = Math.min(ARM.length - 2, Math.floor(f)), a = ARM[i]!, b = ARM[i + 1]!, u = f - i; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; }
/** Ein Flügel: Schwungfedern, Armschwingen und drei Reihen Deckfedern, von hinten nach vorn */
export function feathers(): Feather[] {
  const out: Feather[] = [], row = (n: number, from: number, to: number, a: readonly [number, number], len: readonly [number, number, number], wide: number, z: number) => { for (let i = 0; i < n; i++) { const u = i / (n - 1), s = lerp(from, to, u), [x, y] = arm(s), mid = len[1] - (len[0] + len[2]) / 2; out.push({ x, y, a: lerp(a[0], a[1], u ** 1.3), len: lerp(len[0], len[2], u) + mid * 4 * u * (1 - u), wide, z: z + i * 0.0004, ord: s }); } };
  row(9, 0.03, 0.55, [-1.6, -1.15], [0.13, 0.175, 0.21], 0.021, 0); row(11, 0.58, 1, [-1.05, 0.5], [0.22, 0.24, 0.2], 0.02, 0.005);
  row(13, 0.03, 0.98, [-1.55, 0.3], [0.085, 0.12, 0.115], 0.0185, 0.012); row(12, 0.05, 0.98, [-1.5, 0.36], [0.055, 0.078, 0.075], 0.0165, 0.019); row(12, 0.06, 0.99, [-1.35, 0.45], [0.034, 0.044, 0.042], 0.0145, 0.026); return out;
}
const ROWS = 7;
/** Beide Flügel als ein Netz. position = (längs 0..1, quer −1..1, Seite), aBase = Ansatz und Lage, aFan = Richtung, Länge, Breite, Reihenfolge */
export function wingMesh(): THREE.BufferGeometry {
  const at: number[] = [], base: number[] = [], fan: number[] = [], idx: number[] = [];
  for (const side of [1, -1]) for (const f of feathers()) { const o = at.length / 3; for (let j = 0; j <= ROWS; j++) for (const v of [-1, 0, 1]) { at.push(j / ROWS, v, side); base.push(f.x, f.y, f.z); fan.push(f.a, f.len, f.wide, f.ord); } for (let j = 0; j < ROWS; j++) for (const i of [0, 1]) { const a = o + j * 3 + i; idx.push(a, a + 1, a + 4, a, a + 4, a + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('aBase', new THREE.Float32BufferAttribute(base, 3)); g.setAttribute('aFan', new THREE.Float32BufferAttribute(fan, 4)); g.setIndex(idx); return g;
}
/** Flaum und Funken, die beim Auflösen davonschweben: aFrom = Ort, wann er sich löst; aGo = Drift x/z, Größe, Art (0 Flaum, 1 Funke) */
export function driftMesh(): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry(), all = feathers(), from: number[] = [], go: number[] = []; g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const add = (x: number, y: number, z: number, when: number, kind: number, n: number) => { const r = (k: number) => { const s = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); }; if (z < 50) { x += (r(5) - 0.5) * 0.05; y += (r(6) - 0.5) * 0.09; z -= r(7) * 0.03; } from.push(x, y, z, clamp(when + (r(8) - 0.35) * 0.3, 0, 0.72)); go.push(Math.sign(x || r(1) - 0.5) * (0.03 + 0.07 * r(2)), (r(3) - 0.5) * 0.1, kind ? 0.006 + 0.006 * r(4) : 0.012 + 0.008 * r(4), kind); };
  let n = 0; for (const side of [1, -1]) for (let k = 0; k < 22; k++) { const f = all[(k * 7 + 3) % all.length]!, u = 0.35 + 0.6 * ((k * 0.618) % 1); add(side * (f.x + Math.cos(f.a) * f.len * u) * 0.85, f.y + Math.sin(f.a) * f.len * u, -0.02, (1 - f.ord) * 0.5 + 0.05 * (k % 3), k % 5 < 2 ? 1 : 0, n++); }
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; add(Math.cos(a), Math.sin(a), 99, (k / 12) * 0.45, 1, n++); } // 99: auf dem Heiligenschein
  g.setAttribute('aFrom', new THREE.InstancedBufferAttribute(new Float32Array(from), 4)); g.setAttribute('aGo', new THREE.InstancedBufferAttribute(new Float32Array(go), 4)); g.instanceCount = n; return g;
}
const NOISE = /* glsl */`float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }`;
const WING_VERT = /* glsl */`
attribute vec3 aBase; attribute vec4 aFan; uniform float uGrow,uFade,uTime,uTuck; uniform vec2 uIn; varying vec3 vF; varying vec2 vAt; varying float vZ;
float ease(float x){ x=clamp(x,0.,1.); return x*x*(3.-2.*x); }
float pop(float x){ x=clamp(x,0.,1.)-1.; return 1.+2.2*x*x*x+1.2*x*x; }
void main(){
 float u=position.x,v=position.y,side=position.z,ord=aFan.w,open=ease(uGrow*1.25),out1=pop(uGrow*1.9-ord*.9),beat=sin(uTime*1.55),lift=ease(uFade*1.5-(1.-ord)*.5);
 vec2 b=aBase.xy*mix(vec2(.45,.35),vec2(1.-.12*uTuck,1.),open); float a=mix(-1.62,mix(aFan.x,-1.5,.2*uTuck)+beat*.028*(.4+ord)+sin(uTime*2.3+ord*9.)*.012+lift*.16,open),len=aFan.y*max(out1,0.);
 float wide=aFan.z*max(out1,0.)*(u<.62?mix(.42,1.,ease(u/.5)):sqrt(max(0.,1.-pow((u-.62)/.385,2.)))); vec2 d=vec2(cos(a),sin(a)),n=vec2(-d.y,d.x);
 vec3 p=vec3(b+d*u*len+n*v*wide,aBase.z-abs(v)*.0025-u*u*len*.12); p.y+=lift*.035;
 float near=step(0.,side*uIn.x),sweep=mix(1.15,.3+.08*uTuck+beat*.05,open),c=cos(sweep),s=sin(sweep); p=vec3(p.x*c-p.z*s*.2,p.y,p.z*c-p.x*s-.012);
 float m=uIn.y,k=m*.7; if(near>.5&&p.x>k) p.x=m-(m-k)*exp(-(p.x-k)/(m-k)); p.x*=side; // zum Freund hin weich begrenzt
 vF=vec3(u,v,ord); vAt=vec2(b.x+u*len*d.x+side*3.,b.y+u*len*d.y); vZ=aBase.z; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`;
const WING_FRAG = /* glsl */`
varying vec3 vF; varying vec2 vAt; varying float vZ; uniform float uGrow,uFade,uLit; ${NOISE}
void main(){
 float u=vF.x,e=abs(vF.y),stay=(1.-vF.z)*.52+(1.-u)*.13+vn(vAt*58.)*.35,left=stay+.02-uFade*1.12; if(uFade>0.&&left<0.) discard; if(uGrow<.02) discard;
 // Weiß mit kühlem Schatten am Ansatz, feine Stichlinien schräg zum Kiel, dünner Tuscherand
 float root=smoothstep(.62,.05,u),aw=max(fwidth(vF.y),.02); vec3 c=mix(vec3(1.,.985,.95),vec3(.66,.66,.84),root*.62*(1.-vZ*14.)); c=mix(c,vec3(.8,.8,.92),smoothstep(.1,.9,vF.y)*.28);
 float barb=abs(fract(u*15.-e*1.9)-.5)*2.,far=smoothstep(.22,.05,fwidth(u*15.)); c=mix(c,vec3(.6,.6,.79),smoothstep(.72,.95,barb)*(.2+.35*root)*far);
 c=mix(c,vec3(.62,.6,.76),(1.-smoothstep(.05,.05+aw,e))*step(u,.86)*.6*far); c=mix(c,vec3(.2,.17,.32),smoothstep(1.-aw*1.3-.09,1.-aw*.4,e+smoothstep(.93,1.,u)*.5)*.78);
 c*=uLit; float burn=uFade>0.?smoothstep(.13,0.,left):0.; c=mix(c,vec3(1.9,1.35,.62)*uLit,burn); c+=vec3(.3,.24,.12)*uLit*smoothstep(1.,.4,uGrow);
 gl_FragColor=vec4(c,1.); }`;
const HALO_VERT = 'varying vec2 vQ; varying float vN; void main(){ vQ=uv; vN=abs(normalize(normalMatrix*normal).z); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
/** Der Reif zeichnet sich als Kreis; beim Auflösen zerfällt er rundherum in Licht. `uSoft` = der Schein um ihn */
const HALO_FRAG = /* glsl */`varying vec2 vQ; varying float vN; uniform float uGrow,uFade,uLit,uSoft,uTime; ${NOISE}
void main(){ float a=abs(fract(vQ.x+.25)*2.-1.),on=smoothstep(a-.04,a+.02,uGrow*1.1-.02),n=vn(vec2(vQ.x*34.,vQ.y*5.)),left=fract(vQ.x)*.5+n*.45+.04-uFade*1.15; if(on<.01||(uFade>0.&&left<0.)) discard;
 float burn=uFade>0.?smoothstep(.12,0.,left):0.,run=.5+.5*sin(vQ.x*6.2832*2.-uTime*1.3); vec3 gold=mix(vec3(1.25,.86,.3),vec3(1.7,1.42,.85),smoothstep(.35,.95,vN)*(.65+.35*run)); gold=mix(gold,vec3(2.2,1.8,1.1),burn);
 if(uSoft>.5) gl_FragColor=vec4(vec3(1.,.72,.3)*uLit,vN*vN*vN*.34*on*(1.-smoothstep(0.,.75,uFade))*(.9+.1*run)); else gl_FragColor=vec4(gold*uLit,1.); }`;
const DRIFT_VERT = /* glsl */`attribute vec4 aFrom,aGo; uniform float uFade; uniform vec4 uHalo; varying vec2 vP; varying vec2 vK;
void main(){ float t=clamp((uFade-aFrom.w*.72)/.46,0.,1.),up=t*(1.6-.6*t); vec3 p=aFrom.z>50.?uHalo.xyz+vec3(aFrom.x*uHalo.w,0.,aFrom.y*uHalo.w):aFrom.xyz; float w=aFrom.x*40.+aFrom.y*23.;
 p+=vec3(aGo.x*up+sin(t*7.+w)*.018*t,(aGo.w>.5?.2:.12)*up,aGo.y*up); float r=aGo.w>.5?w:w+sin(t*5.+w)*.9,c=cos(r),s=sin(r); vP=position.xy; vK=vec2(aGo.w,uFade>0.&&t>0.&&t<1.?smoothstep(0.,.12,t)*(1.-smoothstep(.55,1.,t)):0.);
 vec4 q=modelViewMatrix*vec4(p,1.); q.xy+=mat2(c,s,-s,c)*position.xy*aGo.z*(aGo.w>.5?1.-.4*t:1.)*step(.001,vK.y); gl_Position=projectionMatrix*q; }`;
const DRIFT_FRAG = /* glsl */`varying vec2 vP; varying vec2 vK; uniform float uLit;
void main(){ if(vK.y<=0.) discard; vec3 c; float a; if(vK.x>.5){ float d=length(vP),star=max(0.,1.-abs(vP.x*vP.y)*26.-d*.95); a=max(smoothstep(.45,0.,d),star); c=vec3(1.7,1.3,.62); }
 else { vec2 p=vP; p.x+=p.y*p.y*.3; float w=.42*sqrt(max(0.,1.-p.y*p.y))*(1.-.3*p.y),aa=fwidth(p.x)*1.4; a=1.-smoothstep(w-aa,w+aa,abs(p.x)); c=mix(vec3(1.02,1.,.97),vec3(.62,.62,.8),smoothstep(w*.35,w,abs(p.x))*.6+(1.-smoothstep(.0,.08,abs(p.x)))*.3); }
 gl_FragColor=vec4(c*uLit,a*vK.y); if(gl_FragColor.a<.01) discard; }`;

/** Wo es ansetzt: Schulter, Kopfmitte (Welt), Blickrichtung; Maße von Flügel und Reif */
export interface Perch { back: THREE.Vector3; head: THREE.Vector3; turn: number; /** so weit neigt sich der Flügel mit dem Rücken nach vorn, rad */ lean: number }
export class CatAngel {
  readonly root = new THREE.Group(); /** 0..1 */ grow = 0; fade = 0; /** s, seit die Flügel offen sind */ private open = 0; private wings: THREE.Mesh; private ring: THREE.Group; private drift: THREE.Mesh; private mats: THREE.ShaderMaterial[] = []; private geos: THREE.BufferGeometry[] = []; private t = 0; private set = false;
  private u = { uGrow: { value: 0 }, uFade: { value: 0 }, uTime: { value: 0 }, uTuck: { value: 0 }, uIn: { value: new THREE.Vector2(1, 1) }, uLit: { value: 1 }, uHalo: { value: new THREE.Vector4() } };
  constructor(private size: { wing: number; halo: number; /** Reif über der Kopfmitte, m */ over: number; /** auf dieser Seite sitzt der Freund: 1 links von ihm aus gesehen, −1 rechts */ mate: 1 | -1 }, exposure: number) {
    this.u.uIn.value.set(size.mate, REACH / size.wing);    this.u.uLit.value = 1 / exposure; const mat = (o: THREE.ShaderMaterialParameters, extra: Record<string, THREE.IUniform> = {}) => { const m = new THREE.ShaderMaterial({ ...o, uniforms: { ...this.u, ...extra } }); this.mats.push(m); return m; }, mesh = (g: THREE.BufferGeometry, m: THREE.Material, order: number) => { this.geos.push(g); const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = order; return q; };
    this.wings = mesh(wingMesh(), mat({ vertexShader: WING_VERT, fragmentShader: WING_FRAG, side: THREE.DoubleSide }), 0); this.wings.scale.setScalar(size.wing); this.ring = new THREE.Group(); const R = size.halo;
    this.ring.add(mesh(new THREE.TorusGeometry(R, R * 0.085, 8, 48), mat({ vertexShader: HALO_VERT, fragmentShader: HALO_FRAG }, { uSoft: { value: 0 } }), 0), mesh(new THREE.TorusGeometry(R, R * 0.36, 8, 40), mat({ vertexShader: HALO_VERT, fragmentShader: HALO_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }, { uSoft: { value: 1 } }), 4));
    this.drift = mesh(driftMesh(), mat({ vertexShader: DRIFT_VERT, fragmentShader: DRIFT_FRAG, transparent: true, depthWrite: false }), 5); this.drift.scale.setScalar(size.wing); this.root.add(this.wings, this.ring, this.drift); this.show(false);
  }
  private show(on: boolean) { this.wings.visible = this.ring.visible = on; this.drift.visible = on && this.fade > 0; }
  /** true, solange etwas zu sehen ist oder werden soll */ wants(on: boolean) { return on || this.grow > 0; }
  /** Ein Bild weiter; `on` = er sitzt unter dem Schild */
  update(on: boolean, at: Perch, dt: number) {
    // Was sich schon auflöst, löst sich ganz auf, ehe es neu wächst
    if (this.fade > 0 || (!on && this.grow > 0)) { this.fade = Math.min(1, this.fade + dt / FADE); if (this.fade >= 1) { this.grow = this.fade = this.open = 0; this.set = false; } } else if (on) this.grow = Math.min(1, this.grow + dt / GROW);
    if (this.grow >= 1 && !this.fade) this.open += dt; this.show(this.grow > 0); if (this.grow <= 0) return; this.t += dt; const { u, wings, ring, drift, size } = this, sink = 1 - (1 - this.grow) ** 3, y = at.head.y + size.over + 0.05 * (1 - sink) + 0.004 * Math.sin(this.t * 1.7) + 0.07 * this.fade * this.fade;
    wings.position.copy(at.back); wings.rotation.set(at.lean, at.turn, 0, 'YXZ'); if (this.set) ring.position.set(damp(ring.position.x, at.head.x, 9, dt), damp(ring.position.y, y, 9, dt), damp(ring.position.z, at.head.z, 9, dt)); else { ring.position.set(at.head.x, y, at.head.z); this.set = true; } ring.rotation.set(Math.PI / 2 + 0.26, 0, 0.0, 'YXZ'); ring.rotation.y = at.turn;
    // Flaum und Funken bleiben in der Luft, wo sie sich gelöst haben, auch wenn er schon weitergeht
    if (this.fade <= dt / FADE) { drift.position.copy(wings.position); drift.rotation.copy(wings.rotation); const k = 1 / size.wing, dx = ring.position.x - at.back.x, dz = ring.position.z - at.back.z, c = Math.cos(at.turn), s = Math.sin(at.turn); u.uHalo.value.set((dx * c - dz * s) * k, (ring.position.y - at.back.y) * k, (dx * s + dz * c) * k, size.halo * k); }
    const tuck = clamp((this.open - HOLD) / TUCK, 0, 1); u.uTuck.value = tuck * tuck * (3 - 2 * tuck); u.uGrow.value = this.grow; u.uFade.value = this.fade; u.uTime.value = this.t;
  }
  dispose() { for (const m of this.mats) m.dispose(); for (const g of this.geos) g.dispose(); }
}
