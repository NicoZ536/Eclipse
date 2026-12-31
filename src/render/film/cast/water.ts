/** Stilles Wasser auf einer Treppe: Tuschewellen, heller Saum an der Stufe, gebrochene Spiegelung zweier Lichter. Ein Zeichenaufruf. */
import * as THREE from 'three';
import { DISPLAY_GLSL } from '../../backdrop/nightGlsl';
import { engraveUniforms } from '../../style/engraving';
import { LINES_GLSL } from '../sky';

export class Pool {
  readonly mesh: THREE.Mesh; private g: THREE.PlaneGeometry; private m: THREE.ShaderMaterial;
  readonly u = { uTime: { value: 0 }, uLinePx: engraveUniforms.uLinePx, /** Saum: z, ab dort liegt Wasser */ uEdge: { value: 0 }, uDeep: { value: new THREE.Color('#0d3146') }, uLit: { value: new THREE.Color('#3f8494') }, uInk: { value: new THREE.Color('#081626') }, uFog: { value: new THREE.Color('#1c4256') },
    uP: { value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] }, uC: { value: [new THREE.Color(), new THREE.Color(), new THREE.Color()] }, /** Unruhe 0..1 */ uStir: { value: 0.3 } };
  constructor(wide: number, z0: number, z1: number) {
    this.g = new THREE.PlaneGeometry(wide, z1 - z0).rotateX(-Math.PI / 2).translate(0, 0, (z0 + z1) / 2) as THREE.PlaneGeometry;
    this.m = new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.DoubleSide,
      vertexShader: /* glsl */`varying vec3 vP; void main(){ vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`,
      fragmentShader: /* glsl */`varying vec3 vP; uniform float uTime,uLinePx,uEdge,uStir; uniform vec3 uDeep,uLit,uInk,uFog,uP[3],uC[3]; ${LINES_GLSL}
void main(){ float wob=.10*(n1(vec2(vP.x*1.1,uTime*.22))-.5)+.05*(n1(vec2(vP.x*3.3,uTime*.5+4.))-.5),ed=vP.z-uEdge-wob*.7; if(ed<0.) discard;
 if(ed+2.*fwidth(ed)<0.) return; /* unter Metal endet er mit dem Verwerfen nicht */ vec3 V=vP-cameraPosition; float D=length(V); V/=D; vec2 q=vP.xz*vec2(.9,2.1); float t=uTime*.35;
 vec2 g=vec2(n1(q+vec2(t,0.))-n1(q+vec2(t+.35,0.)),n1(q*1.3+vec2(3.,-t))-n1(q*1.3+vec2(3.,.35-t)))+.5*vec2(n1(q*3.1-t)-n1(q*3.1-t+vec2(.3,0.)),n1(q*2.7+t+9.)-n1(q*2.7+t+vec2(9.,9.3)));
 vec3 N=normalize(vec3(g.x*(.10+.22*uStir),1.,g.y*(.16+.30*uStir))); vec3 R=reflect(V,N); float fr=pow(1.-abs(V.y),3.);
 vec3 c=mix(uDeep,uLit,.18+.62*fr+.25*(n1(q*.35+t*.3)-.5)); float ink=.30+.35*(1.-fr);
 /* Wellen als Tusche: flache, unterbrochene Striche quer zur Treppe */
 float h=vP.z*7.+1.8*n1(vP.xz*vec2(.55,1.6)+vec2(t,0.))+.25*sin(vP.x*1.4+t*2.),br=smoothstep(.34,.56,n1(vec2(vP.x*.9+t*.8,floor(h)*3.7))); c=mix(c,uInk,lineSet(h,max(fwidth(h),1e-5),ink*br)*.85*smoothstep(26.,9.,D));
 for(int i=0;i<3;i++){ vec3 L=uP[i]-vP; float l=length(L); L/=l; float a=max(dot(normalize(R*vec3(1.,1.,1.)),L),0.),s=smoothstep(.955,.985,a)*.55+smoothstep(.988,.997,a)*.8; float lit=smoothstep(3.6,.4,l)*.22; c+=uC[i]*(s+lit); }
 float rim=smoothstep(.05,.02,ed)+.65*smoothstep(.02,0.,abs(ed-.13-.05*sin(uTime*1.3+vP.x*2.)))*smoothstep(.35,.6,n1(vec2(vP.x*2.6,uTime*.4))); c=mix(c,vec3(.80,.90,.88),clamp(rim,0.,1.)*.62);
 c=mix(c,uFog,smoothstep(7.,30.,D)); gl_FragColor=vec4(c,mix(1.,64.,smoothstep(5.,9.,D))); /* in der Ferne ohne Kontur: Flach gesehen hielte die Nachzeichnung das Wasser für eine Kante */ ${DISPLAY_GLSL} }` });
    this.mesh = new THREE.Mesh(this.g, this.m); this.mesh.receiveShadow = false; this.mesh.frustumCulled = false;
  }
  light(i: number, p: THREE.Vector3, color: string, k: number) { this.u.uP.value[i]!.copy(p); this.u.uC.value[i]!.set(color).multiplyScalar(k); }
  dispose() { this.g.dispose(); this.m.dispose(); }
}
