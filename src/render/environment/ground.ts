import * as THREE from 'three';
import type { LevelMap } from '../../contracts/sim';
import type { WorldUniforms } from '../core/world';
import { worldMaterial } from '../core/world';
import { washColor } from '../geo/Geo';
import type { Field } from './field';
import type { Theme } from './theme';

const HEAD = /* glsl */`
uniform highp sampler2DArray uGround; uniform highp sampler2D uKind; uniform sampler2D uEdge; uniform vec3 uLo[11],uHi[11],uGap[11],uGapRaw[11]; uniform float uGapGlow[11]; uniform vec3 uRock,uRockLo; uniform float uSickle; float sickle=0.;
struct GS{ vec3 c; vec2 n; vec3 g; float t; float gl; float w; };
GS layer(int k,vec2 p,vec2 dx,vec2 dy,float mac){ float a=float(k)*1.1; mat2 r=mat2(cos(a),-sin(a),sin(a),cos(a)); if(k==10) r=mat2(1.); vec4 t=textureGrad(uGround,vec3(r*p/6.,float(k)),r*dx/6.,r*dy/6.);
 GS s; float to=clamp(t.b+(mac-.5)*.35,0.,1.); s.c=mix(uLo[k],uHi[k],smoothstep(.1,.8,to)); s.c=mix(s.c,uGap[k],t.a*(uGapGlow[k]>0.?.4:.7)); s.n=(t.rg*2.-1.)*r; s.t=t.b; s.gl=uGapGlow[k]*t.a; s.g=uGapRaw[k]*s.gl*1.5; s.w=k==4?1.:0.; return s; }
`;
const FRAG = /* glsl */`
 vec2 P=vWPos.xz, dx=dFdx(P), dy=dFdy(P); vec4 nA=texture2D(uDetail,P*.021), nB=texture2D(uDetail,P*.087+.3), nC=texture2D(uDetail,P*.31);
 float edge=(texture2D(uEdge,P*uMapInv).r-.5)*16.; vec2 q=P+(vec2(nB.a,texture2D(uDetail,P*.087+.77).a)-.5)*2.6+(vec2(nC.r,nC.b)-.5)*.5-.5; ivec2 b=ivec2(floor(q)); vec2 f=smoothstep(.12,.88,fract(q)); ivec2 mx=ivec2(1./uMapInv)-1;
 int k0=int(texelFetch(uKind,clamp(b,ivec2(0),mx),0).r*255.+.5),k1=int(texelFetch(uKind,clamp(b+ivec2(1,0),ivec2(0),mx),0).r*255.+.5),k2=int(texelFetch(uKind,clamp(b+ivec2(0,1),ivec2(0),mx),0).r*255.+.5),k3=int(texelFetch(uKind,clamp(b+ivec2(1),ivec2(0),mx),0).r*255.+.5);
 GS S=layer(k0,P,dx,dy,nA.a); 
 if(k0!=k1||k0!=k2||k0!=k3){ GS A=layer(k1,P,dx,dy,nA.a),B=layer(k2,P,dx,dy,nA.a),C=layer(k3,P,dx,dy,nA.a); vec4 w=vec4((1.-f.x)*(1.-f.y),f.x*(1.-f.y),(1.-f.x)*f.y,f.x*f.y); vec4 hh=w+vec4(S.t,A.t,B.t,C.t)*.55*step(.001,w); float m=max(max(hh.x,hh.y),max(hh.z,hh.w))-.22; w=max(hh-m,0.)*step(.001,w); w/=dot(w,vec4(1.));
  S.c=S.c*w.x+A.c*w.y+B.c*w.z+C.c*w.w; S.n=S.n*w.x+A.n*w.y+B.n*w.z+C.n*w.w; S.g=S.g*w.x+A.g*w.y+B.g*w.z+C.g*w.w; S.w=S.w*w.x+A.w*w.y+B.w*w.z+C.w*w.w; S.t=dot(vec4(S.t,A.t,B.t,C.t),w); }
 vec3 col=S.c*(.86+.28*nA.a); float rich=smoothstep(-6.5,-1.2,edge); inkDots=1.; toneK=(.86+.34*nA.a)*mix(mix(.92,.74,rich),1.1,smoothstep(.1,.75,S.t))*mix(1.12,.98,rich); inkK=smoothstep(.36,.14,S.t)*mix(.26,.72,rich)*(.55+.75*nB.a); S.g*=mix(.3,1.,rich); /* Fugen und Risse in der ruhigen Raummitte zurücknehmen */ vec3 gn=wNor; vec2 nd=S.n;
 float steep=smoothstep(.86,.62,wNor.y); if(steep>0.){ vec2 suv=abs(wNor.x)>abs(wNor.z)?vWPos.zy:vWPos.xy; vec4 r1=texture2D(uDetail,suv*.16),r2=texture2D(uDetail,suv*vec2(.05,.4)); float t=clamp(r1.r*.75+r2.b*.45-.15,0.,1.); vec3 rc=mix(uRockLo,uRock,t); col=mix(col,rc,steep); toneK=mix(toneK,.55+.75*t,steep); inkK=mix(inkK,max(r1.g*.8,smoothstep(.36,.2,r2.b)*.5),steep); hatchK=mix(hatchK,1.,steep); S.g*=1.-steep; S.w*=1.-steep; nd*=1.-steep; }
 float ao=mix(.62,1.,smoothstep(.5,-1.6,edge+(nC.r-.5)*1.2)); ao*=mix(1.,.72,smoothstep(3.,12.,edge)); toneK*=ao;
 if(uSickle>0.&&edge<.5){ vec2 cg=P*1.35; vec2 ci=floor(cg); vec2 hs=fract(sin(vec2(dot(ci,vec2(127.1,311.7)),dot(ci,vec2(269.5,183.3))))*43758.5453); vec2 cf=fract(cg)-.5-(hs-.5)*.5; float cs=.13+.13*hs.x; float cr=smoothstep(cs,cs-.05,length(cf))*smoothstep(cs-.09,cs-.03,length(cf-vec2(.07,.045)*(.6+hs.y))); sickle=cr*step(.45,hs.y)*uSickle*smoothstep(.5,.62,nB.a+rich*.2)*smoothstep(-7.,-2.5,edge); }
 { vec2 sq=P-uArena.xy; float R=uArena.z*.62,r=length(sq); if(r<R*1.05){ float an=atan(sq.y,sq.x),fw=fwidth(r)*1.2+.015; float ln=smoothstep(.05+fw,.05,abs(r-R))+smoothstep(.04+fw,.04,abs(r-R*.93)); ln+=smoothstep(.05+fw,.05,abs(r-R*.42)); float ray=abs(fract(an*24./6.2832)-.5)*2.; float len=mix(.6,.88,step(.5,fract(floor(an*24./6.2832)*.5))); float rays=smoothstep(.0,.12,1.-ray-(r/R-.44)/(len-.44))*step(R*.45,r)*step(r,R*len); float disc=step(r,R*.4); float worn=smoothstep(.38,.6,nB.a+S.t*.3); inkK=max(inkK,max(clamp(ln,0.,1.),rays*.5)*worn*.8); col=mix(col,vec3(.72,.55,.28),clamp(rays+ln,0.,1.)*worn*.35); toneK*=1.-disc*worn*.45; } }
 S.w*=smoothstep(-.45,-.08,vWPos.y); if(S.w>.02){ float sw=S.w; vec2 r=vec2(texture2D(uDetail,P*.16+uTime*vec2(.012,.02)).a-texture2D(uDetail,P*.16+vec2(.03,0.)+uTime*vec2(.012,.02)).a,texture2D(uDetail,P*.19-uTime*vec2(.017,.008)).a-texture2D(uDetail,P*.19+vec2(0.,.03)-uTime*vec2(.017,.008)).a)*1.3; nd=mix(nd,nd*.35+r,sw); float ca=texture2D(uDetail,P*.12+r*.25+uTime*.013).g; col=mix(col,col*vec3(.62,.82,.92),sw); toneK=mix(toneK,toneK*.8+ca*.5,sw); inkK=mix(inkK,inkK*.5+smoothstep(.012,.03,abs(r.x+r.y)*.5)*.25,sw); glossK=max(glossK,sw*.75); }
 glossK=max(glossK,uFogP.w*(.25+.75*smoothstep(.55,.3,S.t))*smoothstep(.45,.6,nA.a+.1));
 gn=normalize(gn+vec3(nd.x,0.,nd.y)*.85); wNor=gn;
 float ec=uMood.x*smoothstep(.35,.8,nA.a+uMood.x*.3)+uMood.z*smoothstep(uArena.z*1.1,uArena.z*.55,distance(P,uArena.xy)); if(ec>.01){ float cr=texture2D(uDetail,P*.055+.2).g+texture2D(uDetail,P*.13).g*.5; float pl=.6+.4*sin(uTime*2.-distance(P,uArena.xy)*.55); glowAdd+=uAccent*cr*cr*ec*pl*2.6; toneK*=1.-.35*min(1.,ec); }
 float pu=.75+.25*sin(uTime*.9+nB.a*9.); glowAdd+=S.g*pu; alb=col; diffuseColor.rgb=vec3(1.);
`;

export function createGround(m: LevelMap, f: Field, t: Theme, u: WorldUniforms, skip: { value: number }, mats: Map<string, THREE.MeshLambertMaterial>, layers: THREE.Texture, /** Rasterweite in Metern */ fine: number) {
  const { w, h } = m, kind = new Uint8Array(f.kind), edge = new Uint8Array(w * h);
  for (let i = 0; i < edge.length; i++) edge[i] = Math.max(0, Math.min(255, Math.round((f.sd[i]! / 16 + 0.5) * 255)));
  const kt = new THREE.DataTexture(kind, w, h, THREE.RedFormat); kt.unpackAlignment = 1; kt.needsUpdate = true;
  const et = new THREE.DataTexture(edge, w, h, THREE.RedFormat); et.unpackAlignment = 1; et.minFilter = et.magFilter = THREE.LinearFilter; et.needsUpdate = true; u.uEdgeMap.value = et;
  const W = (h: string) => new THREE.Color(...washColor(h)), C = (i: 0 | 1 | 2) => t.ground.map((g) => W(g[i])), extra = { uGround: { value: layers }, uKind: { value: kt }, uEdge: { value: et }, uLo: { value: C(0) }, uHi: { value: C(1) }, uGap: { value: C(2) }, uGapRaw: { value: t.ground.map((g) => new THREE.Color(g[2])) }, uGapGlow: { value: t.ground.map((g) => g[3]) }, uSickle: { value: t.sickles }, uRock: { value: W(t.rock) }, uRockLo: { value: W(t.rockLo) } };
  // Material bleibt über Karten hinweg bestehen, nur die Werte wechseln
  let mat = mats.get('ground')!;
  if (mat) for (const [k, v] of Object.entries(extra)) (mat.userData.extra as Record<string, THREE.IUniform>)[k]!.value = v.value;
  else { const m2 = (mat = worldMaterial(u, skip, { ground: true, hatch: 0.5, head: HEAD, fragColor: FRAG, key: 'ground' })), prev = m2.onBeforeCompile; m2.userData.extra = extra; m2.onBeforeCompile = (s, r) => { prev.call(m2, s, r); Object.assign(s.uniforms, extra); }; mats.set('ground', m2); }
  // Gelände in Kacheln, 0,5-m-Raster nahe Rändern, sonst 1 m
  const group = new THREE.Group(), T = 20, pad = 8;
  for (let cz = -pad; cz < h + pad; cz += T) for (let cx = -pad; cx < w + pad; cx += T) {
    let mn = 1e9, mx = -1e9; for (let z = 0; z <= T; z += 2) for (let x = 0; x <= T; x += 2) { const s = f.sdAt(cx + x, cz + z); mn = Math.min(mn, s); mx = Math.max(mx, s); } if (mn > 22) continue;
    const st = mx < -2 ? 2 : mn > 9 ? 2 : fine, n = Math.round(T / st), P = new Float32Array((n + 1) ** 2 * 3), N = new Int8Array((n + 1) ** 2 * 4), I: number[] = []; let top = 0;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const k = j * (n + 1) + i, x = cx + i * st, z = cz + j * st, y = f.heightAt(x, z), e = 0.3, nx = f.heightAt(x - e, z) - f.heightAt(x + e, z), nz = f.heightAt(x, z - e) - f.heightAt(x, z + e), l = Math.hypot(nx, 2 * e, nz); P[k * 3] = x; P[k * 3 + 1] = y; top = Math.max(top, y); P[k * 3 + 2] = z; N[k * 4] = (nx / l) * 127; N[k * 4 + 1] = ((2 * e) / l) * 127; N[k * 4 + 2] = (nz / l) * 127; if (i < n && j < n) I.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setIndex(I); g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true; mesh.castShadow = top > 1.2 && mn < 6; mesh.matrixAutoUpdate = false; group.add(mesh);
  }
  return { group, dispose() { group.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); kt.dispose(); et.dispose(); } };
}
