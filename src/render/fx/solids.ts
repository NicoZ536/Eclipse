/** Brocken: kleine gestochene Körper (Stein, Platte, Splitter, Kristall, Dorn, Tropfen, Kralle) mit Tuschekontur und zwei flachen Lichtstufen. Ein Zeichenaufruf, Bewegung zustandslos auf der GPU. */
import { RULES } from '../../sim/rules';
import * as THREE from 'three';
import { WRITES_DEPTH } from '../core/viewDepth';
import type { Debris, FxCtx, Range, Rise } from './types';
import { FX_LINE, FxPool, fxMaterial, glow, lin, type FxUniforms } from './pool';

/** Ecken je Ring */
const SIDES = 5, TAU = Math.PI * 2;
/** position = (Ecke 0..SIDES-1, Höhenstufe 0 Fuß · 1 · 2 · 3 Spitze, Hülle 0/1); die Körper entstehen erst im Vertexshader */
export function solidGeometry(): THREE.BufferGeometry {
  const p: number[] = [], ix: number[] = [];
  for (let hull = 0; hull < 2; hull++) {
    const b = p.length / 3; p.push(0, 0, hull, 0, 3, hull); for (let l = 1; l < 3; l++) for (let i = 0; i < SIDES; i++) p.push(i, l, hull);
    const v = (i: number, l: number) => b + 2 + (l - 1) * SIDES + (i % SIDES);
    for (let i = 0; i < SIDES; i++) ix.push(v(i, 1), v(i + 1, 1), b, v(i, 1), v(i, 2), v(i + 1, 2), v(i, 1), v(i + 1, 2), v(i + 1, 1), v(i, 2), b + 1, v(i + 1, 2));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g;
}
/**
 * a0 Ort + Startzeit · a1 Flug: Geschwindigkeit, Wuchs: Neigungsrichtung, Neigung, Anstiegszeit · w Dauer
 * a2 Farbe + Körper · a3 Größe, Breite/Landezeit, Zufall, Art (0 Flug, 1 Wuchs) · a4 Schattenfarbe + Schwerkraft
 */
const VERT = /* glsl */`
attribute vec4 a0,a1,a2,a3,a4; uniform float uFxT; varying vec3 vV,vO; flat varying vec3 vA,vB; flat varying vec2 vH;
mat3 axis(vec3 k,float a){ float s=sin(a),c=cos(a),o=1.-c; return mat3(o*k.x*k.x+c,o*k.x*k.y+k.z*s,o*k.z*k.x-k.y*s,o*k.x*k.y-k.z*s,o*k.y*k.y+c,o*k.y*k.z+k.x*s,o*k.z*k.x+k.y*s,o*k.y*k.z-k.x*s,o*k.z*k.z+c); }
// Halbmesser und Höhe je Stufe
vec4 form(int k,out float y0,out float y1){ vec4 r=vec4(0.,.9,.8,0.); y0=-.62; y1=.6;
 if(k==1){ y0=-.12; y1=.13; r=vec4(0.,1.,.88,0.); } else if(k==2){ y0=-.08; y1=1.; r=vec4(0.,1.,.52,0.); } else if(k==3){ y0=-.05; y1=1.; r=vec4(0.,.72,1.,0.); }
 else if(k==4){ y0=-1.; y1=1.; r=vec4(0.,.2,.15,0.); } else if(k==5){ y0=-.42; y1=.95; r=vec4(0.,.34,.3,0.); } else if(k==6||k==7){ y0=-.08; y1=1.; r=vec4(0.,1.,.62,0.); } return r; }
void main(){ float t=uFxT-a0.w,u=t/a1.w; if(t<0.||u>=1.){ gl_Position=vec4(2.,2.,2.,1.); return; }
 int k=int(a2.w+.5); float lv=position.y,sd=a3.z*91.7,y0,y1; vec4 rr=form(k,y0,y1); int L=int(lv+.5); float jit=fxHash(position.x*3.7+lv*17.+sd),an=(position.x+(jit-.5)*.55+(L==2?.35:0.))/${SIDES}.*6.2831853; if(L==0||L==3) an=0.;
 float r=rr[L]*(k==1?.66+.44*jit:.78+.36*jit),y=L==0?y0:L==3?y1:k==1?(L==1?y0:y1):k==0?(L==1?-.34:.32)+(jit-.5)*.2:k==2?(L==1?0.:.5):k==3?(L==1?0.:.66+.12*jit):k==4?(L==1?-.2:.15):k==5?(L==1?-.2:.14):(L==1?0.:.48);
 vec3 o=vec3(cos(an)*r,y,sin(an)*r),nrm=vec3(cos(an),L==0?-1.:L==3?1.:L==1?-.35:.35,sin(an)); if(L==0||L==3){ nrm.xz=vec2(0.); if(k==3&&L==3) o.x+=.35; }
 bool rise=a3.w>.5; float grow=rise?1.:smoothstep(-.02,.05,t),gone=1.-smoothstep(.76,1.,u); vec3 p; mat3 R;
 if(!rise){ // Flug: Bogen, ein kurzer Abpraller, dann liegen
  float g=a4.w,tl=a3.y,q=min(t,tl); p=a0.xyz+a1.xyz*q; p.y-=.5*g*q*q; float vy=g*tl-a1.y,hop=max(0.,.5*vy/max(g,.01)),h=clamp(t-tl,0.,hop); p.xz+=a1.xz*.4*h; p.y+=.25*vy*h-.5*g*h*h;
  vec3 ax=normalize(vec3(fxHash(sd+1.)-.5,fxHash(sd+2.)-.5,fxHash(sd+3.)-.5)+vec3(.01)); float sp=2.+length(a1.xz)*.9; if(k==4||k==5){ // richtet sich nach der Flugbahn
   vec3 v=vec3(a1.x,a1.y-g*q,a1.z); v=normalize(v+vec3(0.,1e-3,0.)); vec3 s=normalize(abs(v.y)>.95?vec3(1.,0.,0.):cross(vec3(0.,1.,0.),v)); R=mat3(s,v,cross(s,v)); } else R=axis(ax,sd+sp*(q+h*.6));
  o*=a3.x*grow*gone; if(k==4) o.xz*=1.; }
 else { float e=min(1.,t/max(.01,a1.z)),b=e-1.,pop=1.+b*b*(2.7*b+1.7),down=1.-smoothstep(.72,1.,u); float w=a3.y;
  if(k==1){ // Platte: liegt im Boden und kippt mit der Druckwelle hoch
   R=axis(vec3(cos(a1.x),0.,-sin(a1.x)),a1.y*pop*(.35+.65*down))*axis(vec3(0.,1.,0.),sd); o*=vec3(1.,1.2,1.)*a3.x*mix(.8,1.,e)*mix(.55,1.,down); p=a0.xyz+vec3(0.,a3.x*(.05+sin(a1.y)*.42)*pop*down,0.); }
  else { float bend=k==6?.34:k==7?.7:0.; o.xz*=w; o.y*=pop*down*(.96+.04*sin(t*31.+sd)); o.x+=bend*o.y*o.y*(k==7?1.:.6+.8*fxHash(sd+5.)); 
   R=axis(vec3(cos(a1.x),0.,-sin(a1.x)),a1.y)*axis(vec3(0.,1.,0.),k==7?a1.x+1.5708:sd); o*=a3.x; o.xz*=mix(.4,1.,min(1.,pop))*mix(.5,1.,down); p=a0.xyz; } }
 vec3 wn=R*nrm; p+=R*o; if(position.z>.5) p+=normalize(wn+vec3(0.,.001,0.))*min(.034,.014+a3.x*.05)*grow*gone;
 vO=vec3(position.x,o.y/max(a3.x,.01),lv)*1.; vH=vec2(position.z,a3.z); vA=a2.rgb; vB=a4.rgb; vec4 mv=viewMatrix*vec4(p,1.); vV=mv.xyz; gl_Position=fxProject(mv,.12); }`;
const FRAG = FX_LINE + /* glsl */`
varying vec3 vV,vO; flat varying vec3 vA,vB; flat varying vec2 vH;
void main(){ if(vH.x>.5){ if(gl_FrontFacing) discard; fxOut(uInk,1.,0.); return; } if(!gl_FrontFacing) discard;
 vec3 n=normalize(cross(dFdx(vV),dFdy(vV))); if(n.z<0.) n=-n; float l=dot(n,normalize(vec3(-.5,.72,.42)));
 // zwei flache Stufen, in der Schattenseite Schraffur, eine Lichtkante oben
 float hs=abs(fract((vV.x+vV.y*.55)*15.)-.5)*2.,aa=fwidth(hs)+.02; vec3 c=l>.42?vA:mix(vB,vA,.16); if(l<=.42) c=mix(c,uInk,smoothstep(-aa,aa,.36-l*.5-hs)*.75); else if(l>.86) c=mix(c,fxHot(vA,.55),.55); fxOut(c,1.,0.); }`;

export const SOLID = { rock: 0, slab: 1, spike: 2, crystal: 3, splinter: 4, drop: 5, thorn: 6, claw: 7 } as const;
const pick = (r: Range | undefined, d: number) => (r === undefined ? d : typeof r === 'number' ? r : r[0] + (r[1] - r[0]) * Math.random());

export function createSolids(ctx: FxCtx, u: FxUniforms, time: THREE.IUniform) {
  const base = solidGeometry(), q = 0.4 + 0.6 * Math.min(1, ctx.q.particles), pool = new FxPool(ctx.scene, base, fxMaterial(u, VERT, FRAG, { depthWrite: true, /* deckt immer ganz */ defines: { ...WRITES_DEPTH }, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.ZeroFactor }), ctx.q.tier === 'low' ? 90 : 170, 20, ['a0', 'a1', 'a2', 'a3', 'a4'], 6), D = pool.data;
  const write = (o: number, x: number, y: number, z: number, t0: number, life: number, kind: number, color: string, lo: string, hdr: number) => { const c = lin(color), e = lin(lo), h = glow(c, hdr); D[o] = x; D[o + 1] = y; D[o + 2] = z; D[o + 3] = t0; D[o + 7] = life; D[o + 8] = c.r * h; D[o + 9] = c.g * h; D[o + 10] = c.b * h; D[o + 11] = kind; D[o + 14] = Math.random(); D[o + 16] = e.r; D[o + 17] = e.g; D[o + 18] = e.b; };
  const count = (n: number) => { const r = n <= 3 ? n : n * q; return Math.floor(r) + (Math.random() < r % 1 ? 1 : 0); };
  return { pool,
    debris(b: Debris) {
      const now = time.value as number, n = count(b.n), g = (b.gravity ?? 14) * RULES.gravity, off = Math.random();
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.15 + Math.random() * 0.7) / n + off) * TAU, rad = (b.r ?? 0) * (b.rim ? 1 : Math.sqrt(Math.random())), yaw = b.dir === undefined ? a : b.dir + (Math.random() * 2 - 1) * (b.spread ?? 0), sp = pick(b.speed, 2), up = pick(b.up, 4), size = pick(b.size, 0.2), t0 = now + pick(b.delay, 0), life = pick(b.life, 0.8);
        const x = b.x + Math.sin(a) * rad, z = b.z + Math.cos(a) * rad, y = b.y, o = pool.next(t0 + life); write(o, x, y, z, t0, life, SOLID[b.shape], b.color, b.lo, b.hdr ?? 1);
        // Landezeit auf dem Boden am Zielort
        let tl = 9; if (g > 0) { const flat = (up + Math.sqrt(Math.max(0, up * up + 2 * g * y))) / g, floor = ctx.heightAt(x + Math.sin(yaw) * sp * flat, z + Math.cos(yaw) * sp * flat) + size * 0.3; tl = (up + Math.sqrt(Math.max(0, up * up + 2 * g * Math.max(0, y - floor)))) / g; }
        D[o + 4] = Math.sin(yaw) * sp; D[o + 5] = up; D[o + 6] = Math.cos(yaw) * sp; D[o + 12] = size; D[o + 13] = tl; D[o + 15] = 0; D[o + 19] = g;
      }
    },
    rise(b: Rise) {
      const now = time.value as number, n = count(b.n), off = b.even ? 0 : Math.random();
      for (let i = 0; i < n; i++) {
        const a = (b.turn ?? 0) + ((i + (b.even ? 0 : Math.random() * 0.7)) / n + off) * TAU, rad = (b.r ?? 0) * (b.rim ? 1 : Math.sqrt(0.08 + 0.92 * Math.random())), x = b.x + Math.sin(a) * rad, z = b.z + Math.cos(a) * rad, t0 = now + pick(b.delay, 0) + (b.travel ?? 0) * rad, life = pick(b.life, 0.8), o = pool.next(t0 + life);
        write(o, x, ctx.heightAt(x, z) - 0.02, z, t0, life, SOLID[b.shape], b.color, b.lo, b.hdr ?? 1); D[o + 4] = b.dir ?? a; D[o + 5] = pick(b.lean, 0.25); D[o + 6] = b.time ?? 0.09; D[o + 12] = pick(b.size, 0.8); D[o + 13] = b.width ?? 0.2; D[o + 15] = 1; D[o + 19] = 0;
      }
    },
    dispose() { pool.dispose(); base.dispose(); } };
}
