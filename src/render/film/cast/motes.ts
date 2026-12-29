/** Lichtfunken, die sich von einer Gestalt lösen und davontreiben. Jeder hat seinen eigenen Beginn; die Bahn rechnet die Grafikkarte. Ein Zeichenaufruf. */
import * as THREE from 'three';
import { Rng } from '../../../core/rng';
import { DISPLAY_GLSL } from '../../backdrop/nightGlsl';

export class Motes {
  readonly mesh: THREE.Mesh; private g = new THREE.InstancedBufferGeometry(); private m: THREE.ShaderMaterial; private at: THREE.InstancedBufferAttribute;
  readonly u = { /** Zeit seit dem ersten Funken (s) */ uT: { value: 0 }, /** Ziel, zu dem sie treiben */ uTo: { value: new THREE.Vector3(0, 6, 12) }, uC: { value: new THREE.Color('#ffdc96') }, uSize: { value: 0.022 }, uK: { value: 1 }, uLife: { value: 5 } };
  constructor(readonly n: number, seed = 5) {
    const r = new Rng(seed), s = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) s[i] = r.next();
    this.g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); this.g.setIndex([0, 1, 2, 0, 2, 3]); this.g.setAttribute('aS', new THREE.InstancedBufferAttribute(s, 4)); this.at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.g.setAttribute('aP', this.at); this.g.instanceCount = n;
    this.m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */`attribute vec4 aS,aP; varying vec2 vU; varying float vK; uniform float uT,uSize,uLife; uniform vec3 uTo;
void main(){ float a=uT-aP.w,L=uLife*(.7+.6*aS.x),u=clamp(a/L,0.,1.); vec3 d=uTo-aP.xyz; float e=u*u*(1.6-.6*u);
 vec3 p=aP.xyz+d*e*(.5+.5*aS.y)+vec3(0.,1.,0.)*(.28*a*(.5+aS.z))*(1.-.5*u)+.16*smoothstep(0.,1.2,a)*vec3(sin(a*(1.1+aS.w)+aS.x*30.),.4*sin(a*1.7+aS.y*20.),cos(a*(.9+aS.z)+aS.w*25.))*(1.+2.*u);
 vec4 v=viewMatrix*vec4(p,1.); float s=uSize*(.45+1.1*aS.z*aS.z)*(1.+.25*sin(a*5.+aS.x*40.)); v.xy+=position.xy*s; vU=position.xy; vK=step(0.,a)*smoothstep(0.,.25,a)*smoothstep(1.,.62,u)*smoothstep(.45,1.5,-v.z); /* dicht vor der Kamera keine Riesen */ gl_Position=vK<=0.?vec4(2.,2.,2.,1.):projectionMatrix*v; }`,
      fragmentShader: /* glsl */`varying vec2 vU; varying float vK; uniform vec3 uC; uniform float uK; void main(){ vec2 q=abs(vU); float d=length(vU),r=max(smoothstep(.16,0.,q.x)*smoothstep(1.,.1,q.y),smoothstep(.16,0.,q.y)*smoothstep(1.,.1,q.x)),k=smoothstep(.34,.2,d)*1.4+r*.6+smoothstep(1.,0.,d)*.22; gl_FragColor=vec4(mix(uC,vec3(1.),smoothstep(.3,.05,d)*.6)*k*vK*uK,1.); ${DISPLAY_GLSL} }` });
    this.mesh = new THREE.Mesh(this.g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 47;
  }
  /** Ausgangspunkt und Beginn je Funke */
  seed(fn: (i: number, out: THREE.Vector3) => number) { const p = new THREE.Vector3(); for (let i = 0; i < this.n; i++) { const t = fn(i, p); this.at.setXYZW(i, p.x, p.y, p.z, t); } this.at.needsUpdate = true; }
  dispose() { this.g.dispose(); this.m.dispose(); }
}
