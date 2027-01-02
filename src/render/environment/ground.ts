import * as THREE from 'three';
import type { LevelMap } from '../../contracts/sim';
import type { WorldUniforms } from '../core/world';
import { beamRegion, worldMaterial } from '../core/world';
import { washColor } from '../geo/Geo';
import { GROUND, SOLID } from '../../contracts/ids';
import type { Field } from './field';
import { WATER_TONE } from './liquids';
import { BUILT, reachOf, signed, soften } from './borders/quay';
import type { Theme } from './theme';
import { ORDER } from './types';
import { TileSheet, type Tile } from './tileSheet';
import { groundPrint, PRINTED_GLSL } from './groundPrint';
import { finishSteps, type Steps } from '../figures/core/tables';
import { shadowOnly } from '../core/shadowOnly';
import { CastFrustum } from '../core/shadowPass';

/** auch für den Vorabdruck */ export const HEAD = /* glsl */`
uniform highp sampler2DArray uGround; uniform highp sampler2D uKind; uniform sampler2D uEdge; /* Farben je Bodenart; in w: Kosinus und Sinus ihrer Drehung mal Dehnung je Kachel von 6 m, Leuchten der Fugen (negativ: Maske ist ein Abstandsfeld; -2 nur streckenweise) */ uniform vec4 uLo[KINDS],uHi[KINDS],uGap[KINDS]; uniform vec3 uGapRaw[KINDS]; uniform vec3 uRock,uRockLo,uWatLo,uWatHi,/* Einlage der schwarzen Sonne im Arenaboden */uSeal; uniform float uSickle; float sickle=0.;
struct GS{ vec3 c; vec2 n; vec3 g; float t; }; struct Floor{ vec3 col; vec2 nd; GS S; vec4 nA,nB,nC; float edge,wd,crisp,gloss,tone,ink; bool ready; };
float wLine(float u,float w,float f){ return (1.-smoothstep(w-f,w+f,abs(fract(u)-.5)*2.))*smoothstep(.02,.1,w); }
/* crack: leuchtende Risse nur am Rand, auf der Kampffläche bleiben sie blasse Tuschelinien */
GS layer(int k,vec2 p,vec2 dx,vec2 dy,float mac,float edge){ vec4 lo=uLo[k],hi=uHi[k],gp=uGap[k]; mat2 r=mat2(lo.w,-hi.w,hi.w,lo.w); vec4 t=textureGrad(uGround,vec3(r*p,float(k)),r*dx,r*dy);
 GS s; s.c=mix(lo.rgb,hi.rgb,smoothstep(.1,.8,t.b+(mac-.5)*.35)); s.n=(t.rg*12.-6.)*r; s.t=t.b; s.g=vec3(0.);
 if(gp.w>0.){ float crack=smoothstep(-2.8,-1.,edge); s.c=mix(s.c,mix(lo.rgb*.8,gp.rgb,crack),t.a*.4); s.g=uGapRaw[k]*(gp.w*t.a*1.5*crack); } else if(gp.w<-2.5) s.c=mix(s.c,gp.rgb,smoothstep(.4,.56,t.a*.5+(mac-.6)*4.2+.04)*.85); /* Sand sammelt sich in großen Wehen, dazwischen liegen die Platten frei */ else s.c=mix(s.c,gp.rgb,(gp.w<0.?smoothstep(.38,.62,t.a)*(gp.w<-1.5?smoothstep(.52,.6,mac):1.2):t.a)*.7); return s; }
`.replaceAll('KINDS', String(Object.keys(GROUND).length));
/* Nachbarn ohne Gewicht werden im Shader nicht gelesen: Im Kern einer Zelle liegt nur ihre eigene Art */
/** Lichtsicheln unter Laub */ const SICKLE = /* glsl */` float grove=nB.a+rich*.2; if(uSickle>0.&&edge<.5&&edge>-7.&&grove>.5){ vec2 cg=P*1.35; vec2 ci=floor(cg); vec2 hs=fract(sin(vec2(dot(ci,vec2(127.1,311.7)),dot(ci,vec2(269.5,183.3))))*43758.5453); vec2 cf=fract(cg)-.5-(hs-.5)*.5; float cs=.13+.13*hs.x; if(hs.y>=.45&&dot(cf,cf)<cs*cs){ /* sonst liegt hier keine */ float cr=smoothstep(cs,cs-.05,length(cf))*smoothstep(cs-.09,cs-.03,length(cf-vec2(.07,.045)*(.6+hs.y))); sickle=cr*uSickle*smoothstep(.5,.62,grove)*smoothstep(-7.,-2.5,edge); } }`;
/** Malerei des Bodens: Farbe, Tonwert, Tusche und Unebenheit an der Stelle P, alles unbeweglich. Läuft beim Vorabdruck (groundPrint.ts) und, wo der nicht reicht, am Bildpunkt selbst. dx, dy = Schritt je Bildpunkt; jeder Zugriff nennt sie, denn er steht in einem Zweig. */
export const PAINT = /* glsl */`
 vec4 nA=textureLod(uDetail,P*.021,0.), /* so weit gestreckt, dass nie eine Verkleinerungsstufe zählt */ nB=textureGrad(uDetail,P*.087+.3,dx*.087,dy*.087), nC=textureGrad(uDetail,P*.31,dx*.31,dy*.31);
 vec4 E=textureLod(uEdge,P*uMapInv,0.); rimR=E.r; float edge=(E.r-.5)*16., wd=(E.g-.5)*8., crisp=E.a>.999?0.:smoothstep(.02,.14,E.a); ivec2 top=ivec2(1./uMapInv+.5)-1; int k0,k1,k2,k3; vec4 w; bool several=false;
 if(E.a>.999) k0=int(texelFetch(uKind,clamp(ivec2(floor(P)),ivec2(0),top)+1,0).r*255.+.5); /* ringsum nur eine Bodenart: kein Rand zu verwerfen, nichts zu mischen */
 else { vec2 q=P-.5; if(crisp<1.) q+=((vec2(nB.a,textureGrad(uDetail,P*.087+.77,dx*.087,dy*.087).a)-.5)*2.6+(vec2(nC.r,nC.b)-.5)*.5)*(1.-crisp); /* gebaute Kanten verlaufen gerade */ ivec2 b=clamp(ivec2(floor(q)),ivec2(-1),top)+1;
  ivec4 kk=ivec4(texelFetch(uKind,b,0)*255.+.5); /* die vier Bodenarten um diese Stelle liegen fertig beisammen */
  k0=kk.x; if(kk.x!=kk.y||kk.z!=kk.w||kk.x!=kk.z){ vec2 f=smoothstep(.12,.88,fract(q)); w=vec4((1.-f.x)*(1.-f.y),f.x*(1.-f.y),(1.-f.x)*f.y,f.x*f.y); if(crisp>.5){ vec4 on=vec4(equal(kk,ivec4(${GROUND.wood}))); if(E.a<.4706) on=1.-on; vec4 v=(w+.004)*on; float sum=dot(v,vec4(1.)); if(sum>0.) w=v/sum; } w*=step(.001,w); k0=w.x>0.?kk.x:w.y>0.?kk.y:w.z>0.?kk.z:kk.w; k1=w.y>0.?kk.y:k0; k2=w.z>0.?kk.z:k0; k3=w.w>0.?kk.w:k0; several=k0!=k1||k0!=k2||k0!=k3; } }
 /* Die erste Art lesen alle Punkte gemeinsam: Stünde das in den Zweigen darüber, hätten benachbarte Punkte an der Grenze keine gültige Verkleinerungsstufe (in WebKit einzelne falsche Punkte) */
 GS S=layer(k0,P,dx,dy,nA.a,edge);
 if(several){ /* jede weitere Art nur einmal lesen; meist genügt ein Durchgang */ GS A=S,B=S,C=S; int q1=k1!=k0?k1:-1,q2=k2!=k0&&k2!=k1?k2:-1,q3=k3!=k0&&k3!=k1&&k3!=k2?k3:-1;
  for(int i=0;i<3;i++){ int k; if(q1>=0){ k=q1; q1=-1; } else if(q2>=0){ k=q2; q2=-1; } else { k=q3; q3=-1; } if(k<0) break; GS s=layer(k,P,dx,dy,nA.a,edge); if(k==k1) A=s; if(k==k2) B=s; if(k==k3) C=s; }
  vec4 hh=w+vec4(S.t,A.t,B.t,C.t)*.55*step(.001,w); float m=max(max(hh.x,hh.y),max(hh.z,hh.w))-.22; w=max(hh-m,0.)*step(.001,w); w/=dot(w,vec4(1.));
  S.c=S.c*w.x+A.c*w.y+B.c*w.z+C.c*w.w; S.n=S.n*w.x+A.n*w.y+B.n*w.z+C.n*w.w; S.g=S.g*w.x+A.g*w.y+B.g*w.z+C.g*w.w; S.t=dot(vec4(S.t,A.t,B.t,C.t),w); }
 vec3 col=S.c*(.86+.28*nA.a); if(uDusk.w>0.){ /* Wüste: helle Kämme, dunkle Senken in großen gemalten Flecken */ float big=textureLod(uDetail,P*.0137+.31,0.).a+(nB.a-.5)*.3+(nC.a-.5)*.1; float sandy=smoothstep(.02,.16,col.r-col.b); col*=mix(vec3(1.),vec3(.76,.66,.68),sandy*smoothstep(.45,.38,big))*mix(vec3(1.),vec3(1.1,1.08,1.),sandy*smoothstep(.55,.62,big)); } float rich=smoothstep(-6.5,-1.2,edge); inkDots=1.; toneK=(.86+.34*nA.a)*mix(mix(.92,.74,rich),1.1,smoothstep(.1,.75,S.t))*mix(1.12,.98,rich); inkK=smoothstep(.36,.14,S.t)*mix(.26,.72,rich)*(.55+.75*nB.a); vec2 nd=S.n;
 if(wNor.y<.86){ float steep=smoothstep(.86,.62,wNor.y); vec2 suv=abs(wNor.x)>abs(wNor.z)?vWPos.zy:vWPos.xy; vec4 r1=texture2D(uDetail,suv*.16),r2=texture2D(uDetail,suv*vec2(.05,.4)); float t=clamp(r1.r*.75+r2.b*.45-.15,0.,1.); vec3 rc=mix(uRockLo,uRock,t); col=mix(col,rc,steep); toneK=mix(toneK,.55+.75*t,steep); inkK=mix(inkK,max(r1.g*.8,smoothstep(.36,.2,r2.b)*.5),steep); hatchK=mix(hatchK,1.,steep); S.g*=1.-steep; nd*=1.-steep; }
 if(edge>-2.2) toneK*=mix(.62,1.,smoothstep(.5,-1.6,edge+(nC.r-.5)*1.2))*mix(1.,.72,smoothstep(3.,12.,edge)); /* Verdunkelung zum Rand; weiter innen ist sie genau 1 */
${SICKLE}
 F.col=col; F.nd=nd; F.S=S; F.nA=nA; F.nB=nB; F.nC=nC; F.edge=edge; F.wd=wd; F.crisp=crisp; if(uFogP.w>0.) F.gloss=(.25+.75*smoothstep(.55,.3,S.t))*smoothstep(.45,.6,nA.a+.1);
`;
export const FRAG = /* glsl */`
 vec2 P=vWPos.xz, dx=dFdx(P), dy=dFdy(P); Floor F; if(printedFloor(P,F)){ toneK=F.tone; inkK=F.ink; } else { ${PAINT} }
 vec3 col=F.col,gn=wNor; vec2 nd=F.nd; GS S=F.S; vec4 nA=F.nA,nB=F.nB,nC=F.nC; float edge=F.edge,wd=F.wd,crisp=F.crisp; if(F.ready&&uMood.x+uMood.z>0.) nA=textureLod(uDetail,P*.021,0.);
 if(F.ready&&uFogP.w>0.&&uSickle>0.){ /* in nassen Gebieten trägt der Druck an ihrer Stelle den Glanz */ edge=(textureLod(uEdge,P*uMapInv,0.).r-.5)*16.; float rich=smoothstep(-6.5,-1.2,edge); nB=textureGrad(uDetail,P*.087+.3,dx*.087,dy*.087);${SICKLE} edge=-9.; }
 { vec2 sq=P-uArena.xy; float R=uArena.z*.62,rr=dot(sq,sq); if(rr<R*R*1.21+.1){ /* der Zuschlag hält ganze Bildpunktgruppen zusammen, sonst stimmten die Ableitungen nicht */ float r=sqrt(rr),fw=fwidth(r)*1.2+.015; if(r<R*1.05){ float an=atan(sq.y,sq.x)*24./6.2832; float ln=smoothstep(.05+fw,.05,abs(r-R))+smoothstep(.04+fw,.04,abs(r-R*.93)); ln+=smoothstep(.05+fw,.05,abs(r-R*.42)); float ray=abs(fract(an)-.5)*2.; float len=mix(.6,.88,step(.5,fract(floor(an)*.5))); float rays=smoothstep(.0,.12,1.-ray-(r/R-.44)/(len-.44))*step(R*.45,r)*step(r,R*len); float disc=step(r,R*.4); float worn=smoothstep(.38,.6,nB.a+S.t*.3); inkK=max(inkK,max(clamp(ln,0.,1.),rays*.5)*worn*.8); col=mix(col,uSeal,clamp(rays+ln,0.,1.)*worn*.35); toneK*=1.-disc*worn*(uDusk.w>0.?.2:.45); } } }
 /* Flachwasser: Uferstrich in Tusche, feuchter Saum, zwei kühle Töne; unter dem fernen Ufer steht dessen Spiegelbild als Strichlage, in der Mitte liegen Lichtlinien */
 float wet=0.; if(wd>-1.3){ /* Zuschlag wie oben */ float px=sqrt(max(dot(dx,dx),dot(dy,dy))), wq=wd+.08+((nB.a-.5)*.9+(nC.r-.5)*.2)*(1.-.9*crisp), qg=min(fwidth(wq)/px,1.2); if(wd>-1.1){ wet=smoothstep(-px,px,wq); toneK*=1.-.3*smoothstep(-.5,-.05,wq)*(1.-wet);
  if(wq>-.2){ float wa=texture2D(uDetail,P*.043+uTime*vec2(.004,.0062)).a, wb=texture2D(uDetail,P*.117-uTime*vec2(.011,.005)).a; vec2 w=vec2(dot(P,vec2(.77,-.64)),dot(P,vec2(.64,.77))); float ph=w.y*1.5+sin(w.x*.55+wb*4.+uTime*.5)*.22+(wa-.5)*1.1+uTime*.1, f=px*3.;
   float far=(texture2D(uEdge,(P-vec2(.72))*uMapInv).b-.5)*8.+(nB.a-.5)*.9, rf=smoothstep(.3,-.25,far+(wb-.5)*.5); float brk=texture2D(uDetail,vec2(w.x*.05,w.y*.13)+uTime*vec2(.006,0.)).a;
   float glint=wLine(ph*.46+.3,.11*smoothstep(.47,.62,brk)*smoothstep(.3,.8,wq),f)*(1.-rf), deep=smoothstep(.6-px,.6+px,wq+(wa-.5)*.5);
   vec3 wc=mix(uWatHi,mix(uWatHi,uWatLo,.62),deep)*(.91+.14*S.t); wc=mix(wc,mix(uWatHi,uWatLo,.8),rf*.75); wc*=vec3(.74,.9,1.08); /* gegen warmes Papier und Feuerlicht */ wc=mix(wc,vec3(.74,.84,.93),glint*.8); col=mix(col,wc,wet); toneK=mix(toneK,mix(1.02,.84,rf)+glint*.4,wet);
   float ring=(1.-smoothstep(.02,.02+px*1.5,abs(wq-.34-.1*nC.b)/max(qg,.2)))*smoothstep(.2,.6,qg)*smoothstep(.45,.6,nC.a)*.7; inkK=mix(inkK,max(ring,wLine(ph*2.4,.46*rf,f*3.)*.8),wet); hatchK=mix(hatchK,hatchK*.6,wet); inkDots*=1.-wet; nd*=1.-wet*.9; S.g*=1.-wet; }
  /* über die Steigung geteilt, damit der Strich in flachen Mulden nicht zum Klecks wird */ inkK=max(inkK,(1.-smoothstep(.02+.04*nC.b,.02+.04*nC.b+px*1.6,abs(wq)/max(qg,.2)))*smoothstep(.1,.45,qg)); } }
 if(uFogP.w>0.) glossK=max(glossK,uFogP.w*(1.-wet)*F.gloss);
 gn=normalize(gn+vec3(nd.x,0.,nd.y)*.85); wNor=gn;
 if(uMood.x+uMood.z>0.){ float ec=uMood.x*smoothstep(.35,.8,nA.a+uMood.x*.3)+uMood.z*smoothstep(uArena.z*1.1,uArena.z*.55,distance(P,uArena.xy)); if(ec>.01){ float cr=texture2D(uDetail,P*.055+.2).g+texture2D(uDetail,P*.13).g*.5; float pl=.6+.4*sin(uTime*2.-distance(P,uArena.xy)*.55); glowAdd+=uAccent*cr*cr*ec*pl*2.6; toneK*=1.-.35*min(1.,ec); } }
 if(S.g.r+S.g.g+S.g.b>0.) glowAdd+=S.g*(.75+.25*sin(uTime*.9+nB.a*9.)); alb=col; diffuseColor.rgb=vec3(1.);
`;

/** Flachwasser als eigenes Feld: Uferabstand in Metern (>0 nass) und die Bodenart, die darunter und am Ufer weiterläuft. Tiefes Wasser zeichnet liquids.ts; daneben bleibt das Feld nass, damit keine Uferlinie dazwischensteht. */
function shallows(m: LevelMap, f: Field, t: Theme) {
  const { w, h } = m, n = w * h, kind = new Uint8Array(f.kind), lake = (i: number) => !!m.solid[i] && f.near[i] === SOLID.water, pool = (i: number) => !m.solid[i] && f.kind[i] === GROUND.shallow;
  const dist = (from: (i: number) => boolean, carry?: Uint8Array) => reachOf(w, h, from, carry);
  dist((i) => kind[i] !== GROUND.shallow && kind[i] !== GROUND.wood, kind); for (let i = 0; i < n; i++) { if (f.kind[i] === GROUND.wood) kind[i] = GROUND.wood; else if (lake(i) && t.id !== 'sanctum' && (kind[i] === GROUND.path || kind[i] === GROUND.stone || kind[i] === GROUND.tile)) kind[i] = t.id === 'frostcrown' ? GROUND.snow : t.id === 'lightsands' ? GROUND.sand : GROUND.dirt; }
  const dry = dist((i) => !lake(i) && !pool(i)), wet = dist(pool), any = dist((i) => pool(i) || lake(i)), sd = new Float32Array(n), all = new Float32Array(n); for (let i = 0; i < n; i++) { sd[i] = pool(i) ? dry[i]! - 0.5 : lake(i) ? Math.min(dry[i]! - 0.5, 3 - wet[i]!) : 0.5 - wet[i]!; all[i] = dry[i]! > 0 ? dry[i]! - 0.5 : 0.5 - any[i]!; }
  const smooth = (sd: Float32Array) => soften(sd, w, h);
  return { kind, sd: smooth(sd), /** Uferabstand aller Gewässer */ all: smooth(all) };
}

/** Alpha 40..200 der Uferkarte: Abstand zur Kante eines Holzbodens (120 = genau darauf, 30 je Meter), sonst 100 rund um flache Becken in Pflaster. Beides zeichnet der Boden ohne Verwerfung (`crisp` im Shader), Holz endet genau auf seiner Randbohle; die Randstücke dazu setzt borders/quay.ts */
function builtEdges(m: LevelMap, kind: Uint8Array, pool: Float32Array, edge: Uint8Array) {
  const { w, h } = m, hard = signed(m, (i) => !m.solid[i] && (m.ground[i] === GROUND.stone || m.ground[i] === GROUND.tile || m.ground[i] === GROUND.slab)), wood = signed(m, (i) => kind[i] === GROUND.wood);
  for (let i = 0; i < w * h; i++) { const d = wood[i]!; if (Math.abs(d) < 2.6) edge[i * 4 + 3] = Math.max(40, Math.min(200, Math.round(120 + d * 30))); else if (hard[i]! > -1.6 && Math.abs(pool[i]!) < 2) edge[i * 4 + 3] = 100; }
}

/** Kantenlänge einer Geländekachel, m */ export const TERRAIN = 20; /** So weit sieht man bei weitestem Zoom über den Kartenrand hinaus */ const PAD = 20;
/** So weit greift die Lasche einer Naht unter die grobe Nachbarkachel und so tief liegt ihr Rand darunter, m */ const LAP = 0.3, UNDER = 0.08;
/**
 * Gelände in Kacheln, nahe Rändern im feinen Raster, sonst gröber. Wo verschiedene Raster aneinanderstoßen, läge die feine Kante neben der groben: In der Ritze dazwischen schien beim Gehen der leere Grund durch. Darum gehen
 * die Raster ineinander auf (1,25 oder 0,625, dann 2,5 und 5 m), die Punkte der feinen Kante liegen genau auf der groben, und eine flache Lasche, die knapp unter die Nachbarkachel greift, schließt,
 * was die Rundung noch offen lässt. Senkrecht nach unten hülfe sie nicht: Im Bild läge sie unter der Kante, die Ritze aber darüber oder daneben.
 */
export function* terrainSteps(m: Pick<LevelMap, 'w' | 'h'>, f: Pick<Field, 'sdAt' | 'heightAt'>, fine: number): Steps<Tile[]> {
  const T = TERRAIN, nx = Math.ceil((m.w + 2 * PAD) / T), nz = Math.ceil((m.h + 2 * PAD) / T), step = new Float32Array(nx * nz), near = new Float32Array(nx * nz), tiles: Tile[] = [];
  for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) {
    const cx = a * T - PAD, cz = b * T - PAD; let mn = 1e9, mx = -1e9; for (let z = 0; z <= T; z += 2) for (let x = 0; x <= T; x += 2) { const s = f.sdAt(cx + x, cz + z); mn = Math.min(mn, s); mx = Math.max(mx, s); }
    near[b * nx + a] = mn; step[b * nx + a] = mn > 25 ? 0 : cx + T <= 0 || cz + T <= 0 || cx >= m.w || cz >= m.h ? 5 : mx < -2 || mn > 9 ? 2.5 : fine;
  }
  /** Höhe der Dreiecke eines Rasters der Weite q */
  const surface = (q: number, x: number, z: number) => { const a = Math.floor(x / q + 1e-6), b = Math.floor(z / q + 1e-6), u = x / q - a, v = z / q - b, h = (i: number, j: number) => f.heightAt((a + i) * q, (b + j) * q), p = h(1, 0), r = h(0, 1); if (u + v <= 1) { const o = h(0, 0); return o + (p - o) * u + (r - o) * v; } const o = h(1, 1); return o + (r - o) * (1 - u) + (p - o) * (1 - v); };
  for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) {
    const st = step[b * nx + a]!; if (!st) continue; yield; const cx = a * T - PAD, cz = b * T - PAD, n = Math.round(T / st), mn = near[b * nx + a]!; /* Raster der Nachbarn links, rechts, hinten, vorn, wo es gröber ist */ const next = ([[-1, 0], [1, 0], [0, -1], [0, 1]] as const).map(([i, j]) => { const q = a + i < 0 || b + j < 0 || a + i >= nx || b + j >= nz ? 0 : step[(b + j) * nx + a + i]!; return q > st ? q : 0; }), seams = next.filter(Boolean).length;
    const count = (n + 1) ** 2 + seams * (n + 1), P = new Float32Array(count * 3), N = new Int8Array(count * 4), I: number[] = []; let top = 0, more = (n + 1) ** 2;
    const along = (q: number, t: number, h: (t: number) => number) => { const lo = Math.floor(t / q + 1e-6) * q, k = (t - lo) / q; return k < 1e-6 ? h(lo) : h(lo) * (1 - k) + h(lo + q) * k; };
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const k = j * (n + 1) + i, x = cx + i * st, z = cz + j * st, side = i === 0 && next[0] ? next[0] : i === n && next[1] ? next[1] : 0, end = j === 0 && next[2] ? next[2] : j === n && next[3] ? next[3] : 0, y = side && j % n ? along(side, j * st, (t) => f.heightAt(x, cz + t)) : end && i % n ? along(end, i * st, (t) => f.heightAt(cx + t, z)) : f.heightAt(x, z);
      const e = 0.3, gx = f.heightAt(x - e, z) - f.heightAt(x + e, z), gz = f.heightAt(x, z - e) - f.heightAt(x, z + e), l = Math.hypot(gx, 2 * e, gz); P[k * 3] = x; P[k * 3 + 1] = y; top = Math.max(top, y); P[k * 3 + 2] = z; N[k * 4] = (gx / l) * 127; N[k * 4 + 1] = ((2 * e) / l) * 127; N[k * 4 + 2] = (gz / l) * 127; if (i < n && j < n) I.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2);
    }
    next.forEach((q, s) => { if (!q) return; const at = (i: number) => (s < 2 ? i * (n + 1) + (s ? n : 0) : (s === 3 ? n * (n + 1) : 0) + i), out = s % 2 ? 1 : -1, low = more; more += n + 1;
      for (let i = 0; i <= n; i++) {
        const k = at(i), o = low + i;
        P.copyWithin(o * 3, k * 3, k * 3 + 3); P[o * 3 + (s < 2 ? 0 : 2)]! += out * LAP; P[o * 3 + 1] = surface(q, P[o * 3]!, P[o * 3 + 2]!) - UNDER; N.copyWithin(o * 4, k * 4, k * 4 + 4); if (i === n) continue;
        const A = k, B = at(i + 1), C = o, D = o + 1; if (s === 0 || s === 3) I.push(...(s ? [A, C, B, B, C, D] : [C, D, A, A, D, B])); else I.push(...(s === 1 ? [A, B, C, C, B, D] : [C, A, D, D, A, B]));
      } });
    tiles.push({ attrs: { position: new THREE.BufferAttribute(P, 3), normal: new THREE.BufferAttribute(N, 4, true) }, index: I, cast: top > 1.2 && mn < 6, split: 2 });
  } return tiles;
}

/** Nur Tiefe: Gelände wirft Schatten wie sein eigenes, einseitiges Material */ const CASTS = shadowOnly(new THREE.MeshBasicMaterial());

/** Platz des Geländestoffs im Vorrat: mit Turmlicht ist es ein eigener */ export const groundKey = (m: LevelMap) => (beamRegion(m.regionId) ? 'ground-beam' : 'ground');
export const createGround = (...a: Parameters<typeof groundSteps>) => finishSteps(groundSteps(...a));
export function* groundSteps(m: LevelMap, f: Field, t: Theme, u: WorldUniforms, skip: { value: number }, mats: Map<string, THREE.MeshLambertMaterial>, layers: THREE.Texture, /** Rasterweite in Metern */ fine: number, shadows: boolean) {
  const { w, h } = m, { kind, sd: pool, all } = shallows(m, f, t), edge = new Uint8Array(w * h * 4), B = (v: number) => Math.max(0, Math.min(255, Math.round((v + 0.5) * 255)));
  for (let i = 0; i < w * h; i++) { edge[i * 4] = B(f.sd[i]! / 16); edge[i * 4 + 1] = B(pool[i]! / 8); edge[i * 4 + 2] = B(all[i]! / 8); }
  // je Stelle die Arten der vier umliegenden Zellen: ein Zugriff statt vier
  const four = new Uint8Array((w + 1) * (h + 1) * 4), at = (x: number, z: number) => kind[Math.min(h - 1, Math.max(0, z)) * w + Math.min(w - 1, Math.max(0, x))]!; for (let z = -1; z < h; z++) for (let x = -1; x < w; x++) four.set([at(x, z), at(x + 1, z), at(x, z + 1), at(x + 1, z + 1)], ((z + 1) * (w + 1) + x + 1) * 4);
  // Alpha der Uferkarte: 255, wo alle Zellen im Umkreis von zwei gleich sind. So weit reicht das Verwerfen der Ränder samt Nachbarzelle: Das Rauschen der Detailtextur schlägt höchstens 1,3 m aus, 1,5 m wären erlaubt
  const same = (axis: 0 | 1, from: Uint8Array) => { const o = new Uint8Array(w * h); for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) { const v = from[z * w + x]!; let ok = v !== 255; for (let d = -2; ok && d <= 2; d++) ok = from[axis ? Math.min(h - 1, Math.max(0, z + d)) * w + x : z * w + Math.min(w - 1, Math.max(0, x + d))] === v; o[z * w + x] = ok ? v : 255; } return o; };
  same(1, same(0, kind)).forEach((v, i) => { edge[i * 4 + 3] = v === 255 ? 0 : 255; });
  if (BUILT.has(t.id)) builtEdges(m, kind, pool, edge);
  yield;
  const kt = new THREE.DataTexture(four, w + 1, h + 1, THREE.RGBAFormat); kt.unpackAlignment = 1; kt.needsUpdate = true;
  const et = new THREE.DataTexture(edge, w, h, THREE.RGBAFormat); et.unpackAlignment = 1; et.minFilter = et.magFilter = THREE.LinearFilter; et.needsUpdate = true; u.uEdgeMap.value = et;
  const W = (h: string) => new THREE.Color(...washColor(h)).lerp(new THREE.Color(...washColor(h, true)), t.rich ?? 0), C = (i: 0 | 1 | 2, w: (k: number, g: Theme['ground'][number]) => number) => /* flach: Listen aus Farben packte Three.js bei jedem Zeichnen neu um */ new Float32Array(t.ground.flatMap((g, k) => [...W(g[i]).toArray(), w(k, g)])), /** Drehung je Bodenart, damit ihre Muster nicht parallel liegen; Holz (10) folgt den Achsen */ turn = (k: number) => (k === GROUND.wood || k === GROUND.field ? 0 : k === GROUND.snow ? 1.95 : k === GROUND.ice ? 0.35 : k === GROUND.sand ? 2.5 : k * 1.1), /** Schnee, Eis und Dünen liegen weiter gestreckt (10 m je Kachel) */ wide = (k: number) => (k === GROUND.snow && k <= GROUND.sand || k === GROUND.ice ? 0.6 : 1), extra = { uGround: { value: layers }, uKind: { value: kt }, uEdge: { value: et }, uLo: { value: C(0, (k) => (Math.cos(turn(k)) * wide(k)) / 6) }, uHi: { value: C(1, (k) => (Math.sin(turn(k)) * wide(k)) / 6) }, uGap: { value: C(2, (_, g) => g[3]) }, uGapRaw: { value: new Float32Array(t.ground.flatMap((g) => new THREE.Color(g[2]).toArray())) }, uSickle: { value: t.sickles }, uRock: { value: W(t.rock) }, uRockLo: { value: W(t.rockLo) }, uWatLo: { value: W((t.water ?? t.shoal ?? WATER_TONE[t.id])[0]) }, uWatHi: { value: W((t.water ?? t.shoal ?? WATER_TONE[t.id])[1]) }, uSeal: { value: t.id === 'frostcrown' ? new THREE.Vector3(0.3, 0.42, 0.62) : new THREE.Vector3(0.72, 0.55, 0.28) } };
  Object.assign(extra, groundPrint.uniforms); groundPrint.lay({ ...extra, uDetail: u.uDetail, uMapInv: u.uMapInv, uDusk: u.uDusk, uArena: u.uArena, uFogP: u.uFogP }, kt, HEAD, PAINT);
  // Material bleibt über Karten hinweg bestehen, nur die Werte wechseln
  const dim = !beamRegion(m.regionId), name = groundKey(m); let mat = mats.get(name)!;
  if (mat) for (const [k, v] of Object.entries(extra)) (mat.userData.extra as Record<string, THREE.IUniform>)[k]!.value = v.value;
  else { const m2 = (mat = worldMaterial(u, skip, { ground: true, dim, hatch: 0.5, head: HEAD + PRINTED_GLSL, fragColor: FRAG, key: 'ground' })), prev = m2.onBeforeCompile; m2.userData.extra = extra; m2.onBeforeCompile = (s, r) => { prev.call(m2, s, r); Object.assign(s.uniforms, extra); }; mats.set(name, m2); }
  const tiles = yield* terrainSteps(m, f, fine);
  const throws = new CastFrustum(), ball = new THREE.Sphere(); const { sheet, casts } = (yield* TileSheet.joining(tiles, mat, shadows ? CASTS : undefined))!; sheet.mesh.receiveShadow = true; sheet.mesh.renderOrder = ORDER.ground; if (casts) casts.mesh.castShadow = true;
  return { meshes: casts ? [sheet.mesh, casts.mesh] : [sheet.mesh], look: (cam: THREE.Camera) => sheet.look(cam), /** Schattenwerfer im Ausschnitt der Sonne (Mitte und halbe Kantenlängen entlang der Achsen x und y), deren Schatten in Richtung `dir` das Bild erreicht */ shade(cam: THREE.Camera, dir: THREE.Vector3, at: THREE.Vector3, x: THREE.Vector3, y: THREE.Vector3, w: number, h: number) { if (!casts) return; throws.aim(cam, dir); casts.pick((p) => { const dx = p.x - at.x, dy = p.y - at.y, dz = p.z - at.z; return Math.abs(dx * x.x + dy * x.y + dz * x.z) < w + p.r && Math.abs(dx * y.x + dy * y.y + dz * y.z) < h + p.r && throws.reaches(ball.set(ball.center.set(p.x, p.y, p.z), p.r)); }); }, dispose() { groundPrint.drop(kt); sheet.dispose(); casts?.dispose(); kt.dispose(); et.dispose(); } };
}
