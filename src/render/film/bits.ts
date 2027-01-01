/** Kleine Lichtdinge des Films: Flocken und Funken um die Kamera, Lichtpunkte, Lichtstreifen. Je Art ein Zeichenaufruf. */
import * as THREE from 'three';
import { Rng } from '../../core/rng';
import { DISPLAY_GLSL } from '../backdrop/nightGlsl';
import { engraveUniforms } from '../style/engraving';

const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
/** Treiben im Bild: Schnee, Asche, Funken, Pollen, Blasen. Die Wolke folgt der Kamera, jedes Teilchen kommt auf der anderen Seite wieder herein. */
export interface Drift { /** Weg je Sekunde */ vel: [number, number, number]; size: number; color: string; /** Kantenlänge des Würfels um die Kamera */ box: number; /** Taumeln in m */ sway: number; /** 0 = deckend, 1 = Licht */ light: number; k: number; /** Streckung in Flugrichtung */ long: number; /** Anteil der Teilchen */ n: number }
export class Flakes {
  readonly mesh: THREE.Mesh; private u = { uTime: { value: 0 }, uVel: { value: new THREE.Vector3() }, uC: { value: new THREE.Color() }, uP: { value: new THREE.Vector4(1, 12, 0.3, 1) }, uQ: { value: new THREE.Vector4(1, 1, 0, 0) } }; private g = quad(); private all: number; private one: THREE.ShaderMaterial; private add: THREE.ShaderMaterial;
  constructor(n: number) {
    const r = new Rng(17), a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = r.next(); this.g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); this.all = n; const mk = (light: boolean) => new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: light ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: /* glsl */`attribute vec4 aS; varying vec2 vU; varying float vK; uniform float uTime; uniform vec3 uVel; uniform vec4 uP,uQ;
void main(){ float B=uP.y; vec3 w=aS.xyz*B+uVel*uTime*(.7+.6*aS.w)+uP.z*vec3(sin(uTime*1.3+aS.w*50.),.4*sin(uTime*.9+aS.x*40.),cos(uTime*1.1+aS.y*60.)); vec3 c=cameraPosition; vec3 p=c+mod(w-c,B)-B*.5; vec4 v=viewMatrix*vec4(p,1.); vec3 dv=mat3(viewMatrix)*normalize(uVel+vec3(0.,1e-4,0.)); vec2 dir=normalize(dv.xy+1e-5),sd=vec2(-dir.y,dir.x); float s=uP.x*(.5+aS.w*aS.w*1.2); v.xy+=dir*position.y*s*uQ.y+sd*position.x*s; vU=position.xy; vec3 f=abs(p-c)/(B*.5); vK=uQ.x*smoothstep(1.,.75,max(f.x,max(f.y,f.z)))*smoothstep(.25,.9,-v.z)*(.55+.45*aS.x); gl_Position=projectionMatrix*v; }`,
      fragmentShader: /* glsl */`varying vec2 vU; varying float vK; uniform vec3 uC; void main(){ float d=length(vU),k=smoothstep(1.,.55,d)*vK; if(k<.01) discard; if(k<.01) return; gl_FragColor=vec4(uC*(1.+${light ? '1.6' : '0.'}*smoothstep(.6,.0,d)),k); ${DISPLAY_GLSL} }` });
    this.one = mk(false); this.add = mk(true); this.mesh = new THREE.Mesh(this.g, this.one); this.mesh.frustumCulled = false; this.mesh.renderOrder = 45; this.mesh.visible = false;
  }
  /** beide Fassungen fürs Vorwärmen */ get materials() { return [this.one, this.add]; }
  set(d: Drift | null) { this.mesh.visible = !!d; if (!d) return; const u = this.u; this.mesh.material = d.light > 0.5 ? this.add : this.one; u.uVel.value.set(...d.vel); u.uC.value.set(d.color); u.uP.value.set(d.size, d.box, d.sway, 1); u.uQ.value.set(d.k, d.long, 0, 0); this.g.instanceCount = Math.max(1, Math.round(this.all * d.n)); }
  update(t: number) { this.u.uTime.value = t; }
  dispose() { this.g.dispose(); this.one.dispose(); this.add.dispose(); }
}
/** Lichtpunkte mit gestochenem Strahlenkranz: Splitter, Augen, Laterne. Größe in Metern. */
export class Lights {
  readonly mesh: THREE.Mesh; private a: THREE.InstancedBufferAttribute; private c: THREE.InstancedBufferAttribute; private g = quad(); private m: THREE.ShaderMaterial; private u = { uTime: { value: 0 }, uLinePx: engraveUniforms.uLinePx };
  constructor(readonly n: number) {
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); this.c = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); this.g.setAttribute('aA', this.a); this.g.setAttribute('aC', this.c); this.g.instanceCount = n;
    this.m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`attribute vec4 aA,aC; varying vec2 vU; varying vec4 vC; varying float vS; void main(){ vU=position.xy; vC=aC; vS=aA.x*7.+aA.z*3.; vec4 v=viewMatrix*vec4(aA.xyz,1.); float s=aA.w; v.xy+=position.xy*s; vec4 o=projectionMatrix*v; v.z+=min(s*.5,.35); gl_Position=projectionMatrix*v; /* nur die Tiefe rückt vor, der Ort im Bild bleibt */ gl_Position.z*=o.w/gl_Position.w; gl_Position.xy=o.xy; gl_Position.w=o.w; if(s<=0.||aC.w<=0.) gl_Position=vec4(2.,2.,2.,1.); }`,
      fragmentShader: /* glsl */`varying vec2 vU; varying vec4 vC; varying float vS; uniform float uTime; float h(float x){ return fract(sin(x*127.1)*43758.5); } float n(float x){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(h(i),h(i+1.),f); }
void main(){ float r=length(vU); if(r>1.) discard; if(r>1.) return; float a=atan(vU.x,vU.y),ry=n((a+3.1416)*3.5+vS+uTime*.25)*.65+n((a+3.1416)*8.-uTime*.4+vS)*.35,core=smoothstep(.11,.03,r),halo=pow(1.-r,3.)*.42,ray=smoothstep(.42,.75,ry)*pow(1.-r,2.2)*.55*(.88+.12*sin(uTime*5.3+vS)); vec3 c=vC.rgb*(halo+ray)+mix(vC.rgb,vec3(1.),.7)*core*1.8; gl_FragColor=vec4(c*vC.w,1.); ${DISPLAY_GLSL} }` });
    this.mesh = new THREE.Mesh(this.g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 46;
  }
  private col = new THREE.Color();
  set(i: number, x: number, y: number, z: number, size: number, color: string, k: number) { this.a.setXYZW(i, x, y, z, size); this.col.set(color); this.c.setXYZW(i, this.col.r, this.col.g, this.col.b, k); }
  clear() { for (let i = 0; i < this.n; i++) this.c.setW(i, 0); }
  update(t: number) { this.u.uTime.value = t; this.a.needsUpdate = this.c.needsUpdate = true; }
  dispose() { this.g.dispose(); this.m.dispose(); }
}
/** Lichtstreifen von `tail` nach `head`, zur Kamera gedreht: fallende Splitter, Funkenbahnen */
export class Streaks {
  readonly mesh: THREE.Mesh; private h: THREE.InstancedBufferAttribute; private t: THREE.InstancedBufferAttribute; private c: THREE.InstancedBufferAttribute; private g = quad(); private m: THREE.ShaderMaterial; private col = new THREE.Color();
  constructor(readonly n: number) {
    const at = () => new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); this.h = at(); this.t = at(); this.c = at(); this.g.setAttribute('aH', this.h); this.g.setAttribute('aT', this.t); this.g.setAttribute('aC', this.c); this.g.instanceCount = n;
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`attribute vec4 aH,aT,aC; varying vec2 vU; varying vec4 vC; void main(){ vU=position.xy*.5+.5; vC=aC; vec3 a=aT.xyz,b=aH.xyz,d=normalize(b-a+1e-5),m=mix(a,b,vU.y),s=normalize(cross(d,cameraPosition-m)); m+=s*position.x*aH.w*mix(.12,1.,vU.y); gl_Position=aC.w<=0.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(m,1.); }`,
      fragmentShader: /* glsl */`varying vec2 vU; varying vec4 vC; void main(){ float x=abs(vU.x*2.-1.),k=pow(vU.y,2.2); float ln=.55+.45*step(.5,fract(x*3.5)); vec3 c=mix(vC.rgb,vec3(1.),smoothstep(.45,0.,x)*k); gl_FragColor=vec4(c*k*smoothstep(1.,.35,x)*ln*vC.w*1.5,1.); ${DISPLAY_GLSL} }` });
    this.mesh = new THREE.Mesh(this.g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 44;
  }
  set(i: number, head: THREE.Vector3, tail: THREE.Vector3, width: number, color: string, k: number) { this.h.setXYZW(i, head.x, head.y, head.z, width); this.t.setXYZW(i, tail.x, tail.y, tail.z, 0); this.col.set(color); this.c.setXYZW(i, this.col.r, this.col.g, this.col.b, k); }
  clear() { for (let i = 0; i < this.n; i++) this.c.setW(i, 0); }
  update() { this.h.needsUpdate = this.t.needsUpdate = this.c.needsUpdate = true; }
  dispose() { this.g.dispose(); this.m.dispose(); }
}
