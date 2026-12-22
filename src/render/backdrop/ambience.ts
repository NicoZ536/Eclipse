import * as THREE from 'three';
import { Rng } from '../../core/rng';
import { rock } from '../geo/Part';
import { DISPLAY_GLSL, NIGHT_GLSL, type NightUniforms } from './nightGlsl';

/** Nebelbänke zwischen den Bergschichten: liegende, auslaufende Strichzüge. Ein Zeichenaufruf, von hinten nach vorn. */
export function createMist(u: NightUniforms): THREE.Mesh {
  // Entfernung, Höhe, halbe Breite, halbe Höhe, Deckung, Tempo
  const L: [number, number, number, number, number, number][] = [[430, 2, 420, 26, 0.9, 0.5], [285, -8, 300, 20, 0.9, 0.7], [178, -13, 200, 15, 0.9, 0.9], [100, -13.5, 130, 10, 0.85, 1.2], [62, -11, 80, 7.5, 0.8, 1.6], [34, -9, 46, 5, 0.65, 2.2]];
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = L.length;
  g.setAttribute('aA', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap((l) => l.slice(0, 4))), 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap((l, i) => [l[4], l[5], i * 7.7])), 3));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
    vertexShader: /* glsl */`attribute vec4 aA; attribute vec3 aB; varying vec2 vU; varying vec3 vP,vB; varying float vA; void main(){ vU=position.xy; vB=aB; vA=aA.z/aA.w; vec4 w=modelMatrix*vec4(position.x*aA.z,aA.y+position.y*aA.w,-aA.x,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */`varying vec2 vU; varying vec3 vP,vB; varying float vA; ${NIGHT_GLSL}
void main(){ vec2 q=sunQ(normalize(vP-cameraPosition)); float t=hazeTone(q); vec2 p=vec2(vU.x*vA*.55+uTime*.006*vB.y+vB.z,vU.y*1.5);
 float n=n1(p*vec2(1.,1.3))*.55+n1(p*vec2(2.6,3.)+3.)*.3+n1(p*vec2(7.,5.)+9.)*.15; float env=(1.-smoothstep(-.15,.95,vU.y+ (n-.5)*1.1))*smoothstep(1.,.75,abs(vU.x))*smoothstep(-1.,-.62,vU.y); float body=env*smoothstep(.22,.62,n+.28*(1.-vU.y));
 // Strichzüge: nach oben dünner werdende, leicht wellige Linien
 float c=(vU.y+.10*sin(p.x*2.6+vU.y*2.)+.07*n)*16.; float ln=lineSet(c,max(length(vec2(dFdx(c),dFdy(c))),1e-5),clamp(body*1.15,0.,.9)); float a=mix(ln*.85,1.,smoothstep(.55,.95,body))*body;
 vec3 col=nightWash(clamp(t+.07+.06*(1.-ln),0.,.93)); gl_FragColor=vec4(col,clamp(a*1.25,0.,1.)*vB.x); ${DISPLAY_GLSL} }` })); m.frustumCulled = false; m.renderOrder = 20; return m;
}

/** Glutfunken: kurze, glühende Striche, die mit dem Wind aus dem Feuer steigen; dazu vereinzelte Asche über der Schlucht. */
export function createSparks(u: NightUniforms, n: number): THREE.Mesh {
  const r = new Rng(5), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
  const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([r.next(), r.next(), r.next(), i < n * 0.62 ? 0 : 1], i * 4); g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`attribute vec4 aS; varying vec2 vU; varying float vK; uniform vec4 uEmber; uniform float uTime;
vec3 at(float t){ if(aS.w<.5){ float h=t*(1.6+aS.y*3.8); return uEmber.xyz+vec3((aS.x-.5)*.35+h*h*(.05+.10*aS.z)+sin(t*7.+aS.x*40.)*.10*(.4+h),h,(aS.z-.5)*.5+cos(t*5.+aS.y*30.)*.12*h); }
 return uEmber.xyz+vec3((aS.x-.5)*15.+t*3.,-2.5+aS.y*8.+sin(t*6.28+aS.z*9.)*.7,3.-aS.z*13.); }
void main(){ float T=aS.w<.5?3.5+aS.z*4.:11.+aS.z*8.; float t=fract(uTime/T+aS.x*7.13); vec3 p=at(t),p2=at(t+.012); vec4 c=projectionMatrix*viewMatrix*vec4(p,1.),d=projectionMatrix*viewMatrix*vec4(p2,1.);
 vec2 dir=d.xy/d.w-c.xy/c.w; float as=projectionMatrix[1][1]/projectionMatrix[0][0]; dir.x*=as; dir=normalize(dir+1e-5); vec2 sd=vec2(-dir.y,dir.x); float s=(.010+.020*aS.y)*projectionMatrix[1][1]; vec2 o=dir*position.y*s*2.6+sd*position.x*s*.62; o.x/=as; c.xy+=o*(aS.w<.5?1.:.8);
 vU=position.xy; vK=smoothstep(0.,.06,t)*(1.-t)*(.65+.35*sin(uTime*9.+aS.x*60.))*(aS.w<.5?1.:.55*smoothstep(0.,.2,t)); gl_Position=c; }`,
    fragmentShader: /* glsl */`varying vec2 vU; varying float vK; void main(){ float w=(1.-vU.y*vU.y)*(.55-.35*vU.y); float d=abs(vU.x)/max(w,.02); float k=smoothstep(1.,.65,d); vec3 c=mix(vec3(1.9,.52,.08),vec3(3.2,1.9,.85),smoothstep(.6,.1,d)); gl_FragColor=vec4(c*k*vK,1.); ${DISPLAY_GLSL} }` })); m.frustumCulled = false; m.renderOrder = 40; return m;
}

/** Trümmer der zerbrochenen Welt: gezackte Splitter kreisen träge um die Finsternis, zur Sonne hin mit glühender Kante. */
export function createShards(u: NightUniforms, n: number): THREE.InstancedMesh {
  const p = rock(1, 1.9, 0.7, 4, 1, 9).map((x, y, z) => [x * (1 - 0.35 * y * 0.5), y, z]), v: number[] = [], nn: number[] = []; const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.f.length; i += 3) { a.fromArray(p.v, p.f[i]! * 3); b.fromArray(p.v, p.f[i + 1]! * 3); c.fromArray(p.v, p.f[i + 2]! * 3); v.push(...a, ...b, ...c); b.sub(a); c.sub(a); b.cross(c).normalize(); for (let k = 0; k < 3; k++) nn.push(b.x, b.y, b.z); }
  const g = new THREE.BufferGeometry(), r = new Rng(31); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3));
  // Bahn: Winkel, Radius (Sonnenradien), Neigung, Größe
  const o = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const near = r.next() ** 1.7; o.set([r.range(0, 6.283), 1.25 + near * 2.6, r.range(-0.16, 0.16), (0.016 + 0.06 * r.next() ** 4) * (1 + near * 0.6)], i * 4); } g.setAttribute('aO', new THREE.InstancedBufferAttribute(o, 4));
  const m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: u,
    vertexShader: /* glsl */`attribute vec4 aO; varying vec3 vP,vN; uniform vec3 uSun,uSunX,uSunY; uniform float uSunR,uTime;
void main(){ float a=aO.x+uTime*.006*(3./aO.y),D=300.,S=D*uSunR; vec2 q=vec2(cos(a),sin(a)*.52)*aO.y; q=mat2(.94,.34,-.34,.94)*q+vec2(0.,aO.z); vec3 c=cameraPosition+uSun*D+(uSunX*q.x+uSunY*q.y)*S+uSun*sin(a)*S*.5;
 float s1=uTime*.05*(1.+aO.z*3.)+aO.x*5.,s2=aO.x*9.; mat3 R=mat3(cos(s1),sin(s1),0.,-sin(s1),cos(s1),0.,0.,0.,1.)*mat3(cos(s2),0.,-sin(s2),0.,1.,0.,sin(s2),0.,cos(s2)); vN=R*normal; vec3 l=R*position*aO.w*S; vP=c+uSunX*l.x+uSunY*l.y-uSun*l.z; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    fragmentShader: /* glsl */`varying vec3 vP,vN; ${NIGHT_GLSL}
void main(){ vec2 q=sunQ(normalize(vP-cameraPosition)); float r=length(q),lam=dot(normalize(vN).xy,-q/max(r,.01)),near=exp(-max(r-1.2,0.)*.35); float tone=clamp(.06+1.05*smoothstep(-.1,.9,lam)*near,0.,1.); float c=dot(q,vec2(.5,.86))*30.; float ink=lineSet(c,max(length(vec2(dFdx(c),dFdy(c))),1e-5),clamp(1.-tone,0.,.85)); gl_FragColor=vec4(mix(nightWash(tone),nightInk(tone),ink),1.); ${DISPLAY_GLSL} }` }), n); const I = new THREE.Matrix4(); for (let i = 0; i < n; i++) m.setMatrixAt(i, I); m.frustumCulled = false; return m;
}

/** Gestochene Flamme: ineinanderliegende Zungen mit Konturlinien, dreht sich zur Kamera. Ursprung unten Mitte, Höhe 1. */
export function flameMaterial(time: { value: number }, linePx: { value: number }, count = 1): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ uniforms: { uTime: time, uLinePx: linePx, uN: { value: count } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */`varying vec2 vU; varying float vS; void main(){ vU=vec2(position.x*2.,position.y); vec4 o=vec4(0.,0.,0.,1.); float s=1.;
#ifdef USE_INSTANCING
 o=instanceMatrix*o; s=length(instanceMatrix[1].xyz);
#endif
 o=modelMatrix*o; s*=length(modelMatrix[1].xyz); vS=o.x*3.1+o.z*1.7; vec3 rt=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0])); vec3 w=o.xyz+rt*position.x*s+vec3(0.,position.y*s,0.); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
    fragmentShader: /* glsl */`varying vec2 vU; varying float vS; uniform float uTime;
float h1(float x){ return fract(sin(x*127.1)*43758.5); } float ns(float x){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(h1(i),h1(i+1.),f); }
float tongue(vec2 p,float x0,float h,float w,float s){ float y=p.y/h; if(y<0.||y>1.) return -1.; float sway=(ns(uTime*2.1+s*9.-y*1.6)-.5)*.9*y*y+.12*sin(uTime*6.+s*5.-y*7.)*y; float r=w*(pow(1.-y,.72)*(.62+1.05*y)*1.25); return 1.-abs(p.x-x0*(1.-y*.35)-sway*.45)/max(r,.001); }
void main(){ float f=-1.; for(int i=0;i<5;i++){ float k=float(i); float h=(i==0?.95:.42+.32*h1(k+3.))*(.80+.28*ns(uTime*2.6+k*7.+vS)); f=max(f,tongue(vU,(k==0.?0.:(k-2.5)*.27),h,(i==0?.36:.20),k+vS)); }
 if(f<0.) discard; float aa=fwidth(f)*1.2; float a=smoothstep(0.,aa*1.5,f); float ln=smoothstep(.10+aa,.10,abs(f-.42))+smoothstep(.07+aa,.07,abs(f-.74))*.8; vec3 c=mix(vec3(1.15,.20,.035),vec3(2.3,.85,.14),smoothstep(.06,.45,f)); c=mix(c,vec3(3.2,2.1,.85),smoothstep(.45,.85,f)); c*=1.-.62*clamp(ln,0.,1.)*(1.-.4*f); c=mix(vec3(.10,.02,.02),c,smoothstep(.02,.02+aa*2.+.05,f)); gl_FragColor=vec4(c,a); ${DISPLAY_GLSL} }` });
}
export const flameGeometry = () => new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
