import * as THREE from 'three';
import { SOLID, type RegionId } from '../../contracts/ids';
import { damp } from '../../core/math';
import { beamRegion, NO_BEAM, WORLD_GLSL } from '../core/world';
import { ENGRAVE_GLSL, engraveUniforms } from '../style/engraving';
import { standNow } from '../core/size';
import type { GameSession } from '../../contracts/app';
import { WARN } from '../../sim/world/sea/clock';
import { slim, type Field } from './field';
import { finishSteps, type Steps } from '../figures/core/tables';
import { reachOf } from './borders/quay';
import { TileSheet, type Tile } from './tileSheet';
import { ORDER, type EnvCtx, type EnvModule } from './types';

const VERT = /* glsl */`attribute vec2 aSd; varying float vSd,vSize; varying vec3 vW; void main(){ vSd=aSd.x; vSize=aSd.y; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
/** inkLine: Tuschelinien mit fester Teilung und Kantenglättung (fw = Änderung von u je Bildpunkt); dünnt aus, wenn sie im Bild zu eng würden. w = Strichanteil 0..1 */
const HEAD = /* glsl */`
varying float vSd,vSize; varying vec3 vW; uniform vec3 uEye,uInk,uPaper,uDeep,uShallow,uGlow; uniform float uLinePx,uHatch,uDawn;
${WORLD_GLSL}${ENGRAVE_GLSL}
float inkLine(float u,float fw,float w){ if(w<=.02) return 0.; /* so schmal steht kein Strich */ float f=fw*2.; return (1.-smoothstep(w-f,w+f,abs(fract(u)-.5)*2.))*smoothstep(.02,.1,w)*(1.-smoothstep(.7,1.3,f)); }
float inkLine(float u,float w){ return inkLine(u,fwidth(u),w); }
float nz(vec2 p){ return texture2D(uDetail,p).a; }
/** Verfinsterte Sonne in Richtung S, gesehen in Richtung R: x = Scheibe, y = Korona (Strahlenlinien), z = Saum */
vec3 blackSun(vec3 R,vec3 S,float rad,float reach){ vec3 a=normalize(cross(S,vec3(0.,1.,0.))),b=cross(a,S); vec2 q=vec2(dot(R,a),dot(R,b))/rad; float r=length(q); if(dot(R,S)<.3||r>reach*1.2) return vec3(0.);
 float an=atan(q.y,q.x)/6.2832+.5,w=fwidth(r)*1.2+.01,n=44.,i=floor(an*n),h=fract(sin(i*78.23+4.)*437.5); float L=1.+(reach-1.)*(mod(i,2.)<.5?.45+.55*h:.18+.25*h); float ta=abs(fract(an*n)-.5)*2.,t=clamp((r-1.)/(L-1.),0.,1.),aa=.02+n*fwidth(q.x)/(3.14*max(r,.4));
 float ray=(1.-smoothstep((1.-t)*.62-aa,(1.-t)*.62+aa,ta))*step(1.12,r)*step(r,L); float ring=1.-smoothstep(.055,.055+w,abs(r-1.06)); return vec3(1.-smoothstep(1.-w,1.+w,r),max(ray,ring),ring); }
const vec3 GOLD=vec3(1.,.66,.25);
float hash(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*9.7); }
`;
const TAIL = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

/** Wasser: drei flache Töne, uferparallele Stichlinien wie auf alten Seekarten, draußen gebrochene Wellenstriche; darin spiegelt sich die schwarze Sonne. */
/** Offene See: Kantenlänge der großen Felder, Abstand vom Ufer */ const BLOCK = 4, OPEN = 10;
const WATER = HEAD + /* glsl */`uniform vec3 uSunRef; uniform float uSunOn; uniform sampler2D uEdgeMap;
void main(){ vec2 P=vW.xz; float t=uTime, a=nz(P*.043+t*vec2(.004,.0062)), b=nz(P*.117-t*vec2(.011,.005)), c=nz(P*.29+t*vec2(.013,.02));
 /* kleine Becken: weniger Ringe, ruhige Stufen, die Mitte immer tief */ float big=smoothstep(4.5,8.,vSize); float s=max(vSd-.08,0.), calm=smoothstep(.6,1.9,vSize); /* schmale Kanäle: Die Tiefe schwankt dort kaum, sonst zerfiele ihre Mitte in dunkle Flecken */ float q=max(s-.17,0.)+((a-.5)*mix(.5,1.5,big)+(b-.5)*mix(.3,.5,big))*mix(.12,1.,calm), qw=fwidth(q)+.01;
 /* Außerhalb des gezackten Saums ist Schluss: sonst endete er an den geraden Zellkanten des Netzes. Der Zuschlag hält ganze Bildpunktgruppen zusammen, der genaue Schnitt folgt unten */ float g=vSd-.08+((c-.5)*.4+(b-.5)*.3)*mix(.3,1.,calm),gone=g+2.*fwidth(g); if(gone<-.03) discard; if(gone<-.03) return;
 vec3 loc=worldLight(vec3(P.x,0.,P.y),vec3(0.,1.,0.)); float ll=dot(loc,vec3(.33));
 float dp=mix(clamp(vSize*.55,.5,1.75),2.9,big),md=min(.95,dp*.5); /* Flachwasser davor (ground.ts): dort kein Ufersaum */ float rand=(texture2D(uEdgeMap,P*uMapInv).g-.5)*8.,shoal=smoothstep(-.1,.4,rand);
 vec3 col=mix(mix(uShallow,uDeep,.5),uShallow,1.-smoothstep(md-qw,md+qw,q)); col=mix(col,uDeep,smoothstep(dp-qw,dp+qw,q)); /* Mitte eines Teichs: dieselbe Kühlung wie das Flachwasser ringsum (ground.ts), sonst liegt sie als brauner Fleck darin */ col*=mix(vec3(1.),vec3(.78,.96,1.2),smoothstep(-3.6,-1.6,rand)*(1.-big));
 // Küstenlinien: Abstand wächst seewärts, Strich schwillt an und reißt ab
 float near=1.-smoothstep(mix(.55,2.4,big),mix(1.15,5.6,big),q); float shore=inkLine(pow(max(q,0.)+.05,.7)*3.4-t*.1,(.08+.36*smoothstep(.36,.72,c))*near);
 // Wellenstriche, im Bild annähernd waagerecht (Kamera dreht nie)
 vec2 w=vec2(dot(P,vec2(.77,-.64)),dot(P,vec2(.64,.77))); float ph=w.y*1.5+sin(w.x*.55+b*4.+t*.5)*.22+(a-.5)*1.3+t*.12, pw=fwidth(ph);
 float brk=nz(vec2(w.x*.035,w.y*.11)+t*vec2(.006,0.)); float wave=inkLine(ph,pw,.42*smoothstep(.46,.68,brk)*(1.-near*.85));
 float crest=inkLine(ph+.36,pw,.26*smoothstep(.54,.72,brk)*(1.-near*.7));
 // Himmelslicht nur als Helligkeit: warmes Licht mal warmes Papier machte aus Violettgrau Braun
 vec3 mc=mix(vec3(dot(uMoonCol,vec3(.3,.59,.11))),uMoonCol,.2),pc=mix(vec3(dot(uPaper,vec3(.3,.59,.11))),uPaper,.3); vec3 lit=(mc*.62+.12+loc*.6); vec3 o=col*lit*pc; vec3 hi=mix(pc,uShallow*1.6,.45)*(mc*.75+loc*.5);
 // Spiegelung der verfinsterten Sonne, von den Wellen in Streifen zerlegt
 vec3 D=normalize(vW-uEye), R=normalize(vec3(D.x+(b-.5)*.05+sin(ph*6.283)*.007,-D.y,D.z+(c-.5)*.03)); vec3 sun=uSunOn>0.?blackSun(R,uSunRef,.076,2.4)*smoothstep(.7,1.5,q)*uSunOn:vec3(0.);
 /* kleine Becken spiegeln das ferne Ufer: dunkler Streifen aus waagerechten Strichen */ float bank=0.; if(big<1.) bank=(1.-big)*smoothstep(.35,-.2,(textureLod(uEdgeMap,(P-vec2(.9))*uMapInv,0.).b-.5)*8.+(b-.5)*.8)*(1.-shoal); o*=1.-.3*bank;
 o=mix(o,mix(uInk*1.3,GOLD*1.5,uDawn),sun.x*.92); float ink=max(max(shore*.85,wave*.75),inkLine(ph*2.2,pw*2.2,.42*bank)*.8)*uHatch; o=mix(o,uInk*(1.+ll*.3),ink*.85*(1.-sun.y)); o=mix(o,hi*.85,max(crest*.6,inkLine(ph*.5+.3,pw*.5,.13*smoothstep(.42,.62,brk)*(1.-big)*smoothstep(.3,.8,q))*.8)*(1.-bank)*(1.-sun.x*.6)); o=mix(o,GOLD*uMoonCol*1.15,sun.y*.85*(1.-crest*.5));
#ifndef LOW
 // Lichtspiegelung: gestreckte Farbstriche unter nahen Lampen
 vec3 rl=worldLight(vec3(P.x+(b-.5)*3.,0.,P.y+(c-.5)*3.),vec3(0.,1.,0.)); float rm=max(rl.r,max(rl.g,rl.b)),ru=ph*1.5+b*2.,rw=fwidth(ru); /* entsättigt: sonst stehen rote Striche im Wasser */ if(rm>.1) o+=mix(vec3(rm*.8),rl,.45)*smoothstep(.1,.35,rm)*inkLine(ru,rw,.32)*.4;
#endif
 // Ufersaum: heller, gezackter Streifen mit Tuschekante
 float f=s*mix(2.2,1.,calm)+((c-.5)*.55+sin(t*.8+a*9.)*.06)*mix(.3,1.,calm); float fw=fwidth(f)+.01; if(g<-.03) discard; o=mix(o,hi,(1.-smoothstep(.16-fw,.16+fw,f))*.7*(1.-shoal)); o=mix(o,uInk,(1.-smoothstep(.0,fw*1.6+.012,abs(f-.19)))*.8*(1.-shoal*.75));
 o+=uAccent*uMood.x*crest*.35; o=mix(o,uFogDeep*1.2,smoothstep(12.,20.,vSd)*.6);
 gl_FragColor=vec4(worldFog(o,vec3(P.x,-.1,P.y)),1.);${TAIL}}`;

/** Lava: treibende Krustenplatten mit Schraffur und Jahresringen, dazwischen glühende Risse und offene Schmelze mit Strömungslinien. */
const LAVA = HEAD + /* glsl */`
vec3 plates(vec2 p){ vec2 i=floor(p),f=fract(p); float d=9.,e=9.,id=0.; vec2 m=vec2(0.);
 vec2 at[9]; for(int k=0;k<9;k++){ vec2 g=vec2(k%3-1,k/3-1); float h=hash(i+g); vec2 r=g+.5+.38*sin(uTime*.05*(1.+h)+6.283*vec2(h,hash(i+g+7.7)))-f; at[k]=r; float l=dot(r,r); if(l<d){d=l;m=r;id=h;} }
 for(int k=0;k<9;k++){ vec2 r=at[k]; if(dot(m-r,m-r)>1e-5) e=min(e,dot(.5*(m+r),normalize(r-m))); } return vec3(e,id,d); }
void main(){ vec2 P=vW.xz; float t=uTime, a=nz(P*.04+t*vec2(.0035,.002)), b=nz(P*.13-t*vec2(.004,.007)), c=nz(P*.33+t*.004); vec2 F=P+vec2(a,nz(P*.04+.5))*3.+t*vec2(.09,.05);
 float s=max(vSd-.2,0.), pulse=.86+.14*sin(t*1.1+a*14.);
#ifdef LOW
 vec4 d1=texture2D(uDetail,F*.075); vec3 v=vec3(max(0.,.3-d1.g*.45+(1.-d1.r)*.0),d1.r,.3);
#else
 vec3 v=plates(F*.62+(vec2(b,c)-.5)*.5);
#endif
 float open=smoothstep(.62,.8,a+.12*(b-.5))*.17+(1.-smoothstep(.1,1.1,s))*.2; float gap=v.x-(.035+open+(c-.5)*.07); float fw=fwidth(gap)+.004;
 float melt=1.-smoothstep(-fw,fw,gap);
 // Kruste
 vec3 loc=worldLight(vec3(P.x,0.,P.y),vec3(0.,1.,0.)); float tone=clamp(.3+.55*c+v.y*.25,0.,1.); vec3 cr=uDeep*(.75+.5*v.y)*(uMoonCol*.6+loc*.35)*uPaper;
 float ink=max(engHatchAt(vec3(F.x,c*.6,F.y),vec3(0.,1.,0.),vec3(0.),tone*.72)*.8,inkLine(v.x*5.5+v.y*3.+c*.8,.24*smoothstep(.12,.3,v.x))*.7)*uHatch; cr=mix(cr,uInk,ink*.85);
 cr+=vec3(1.,.2,.03)*exp(-max(gap,0.)*16.)*1.1*pulse; cr=mix(cr,uInk*.6,(1.-smoothstep(fw,fw*3.,abs(gap-fw*1.5)))*.75);
 // Schmelze: goldener Kern, rote Strömungslinien
 float dep=clamp(-gap*7.,0.,1.); float fl=inkLine(dot(F,vec2(.7,.7))*1.3+b*5.+a*4.+t*.2,.34+.2*(c-.5)); vec3 hot=mix(vec3(1.,.24,.035),vec3(1.,.66,.2),dep); hot=mix(hot*1.3,vec3(.8,.12,.02),fl*.8*smoothstep(.02,.3,dep)); hot=mix(hot,vec3(1.6,1.05,.42),smoothstep(.62,.95,dep)*(1.-fl)*.6);
 vec3 o=mix(cr,hot*pulse,melt);
 float rim=(1.-smoothstep(.0,.32,s+(c-.5)*.5)); o=mix(o,vec3(1.9,.85,.22)*pulse,rim*.85); o=mix(o,uFogDeep,smoothstep(9.,18.,vSd)*.55);
 gl_FragColor=vec4(worldFog(o,vec3(P.x,-.1,P.y)),1.);${TAIL}}`;

/** Abgrund: tief unten die schwarze Sonne, ihr Gold strahlt in Stichlinien herauf; davor marmorierte Nebelbänke als Höhenlinien. */
const VOID = HEAD + /* glsl */`uniform float uLayer,uGoldK;
void main(){ vec2 P=vW.xz*(uLayer>.5?1.25:1.); float t=uTime*(uLayer>.5?1.5:1.); vec2 w=vec2(nz(P*.021+t*vec2(.0021,.0013)),nz(P*.021+.41-t*vec2(.0017,.0023))); vec2 q=P*.026+(w-.5)*.7; float f=nz(q+t*vec2(.0012,0.)), g=nz(q*2.3+.2-t*.003), m=nz(P*.017+.7+t*.002);
 float k=f+g*.18, body=smoothstep(.42,.7,m+(f-.5)*.5), sw=smoothstep(.3,.75,g), bk=body+(g-.5)*.3, bw=fwidth(bk)+.01; float bank=smoothstep(.5-bw,.5+bw,bk);
 float ln=inkLine(k*13.,(.08+.34*sw)*body), edge=smoothstep(.4,3.4,vSd);
 vec3 D=normalize(vW-uEye), S=normalize(vec3(-.608,-.731,-.31)); float ds=dot(D,S), glow=smoothstep(.72,1.,ds); vec3 gold=GOLD*(1.+.12*sin(uTime*.6)),halo2=mix(vec3(.5,.42,.78),GOLD,uGoldK)*(1.+.12*sin(uTime*.6));
 if(uLayer>.5){ vec3 tint=mix(uShallow*.38,halo2*.5,glow*.8)+uGlow*uMood.x*.5; float al=clamp(ln*.5+bank*.12,0.,1.)*edge*(1.-.9*blackSun(D,S,.088,1.5).x); gl_FragColor=vec4(worldFog(tint,vec3(P.x/1.25,-.1,P.y/1.25)),al); }
 else {
  // Himmel unter dem Boden: abgestufte Höfe um die Sonne, darin Strahlenlinien
  vec3 sun=blackSun(normalize(D+vec3((g-.5)*.006)),S,.088,3.6); float hs=ds+(g-.5)*.012,hw=fwidth(hs)+.0006; float halo=smoothstep(.965-hw,.965+hw,hs)*.5+smoothstep(.91-hw,.91+hw,hs)*.3+smoothstep(.8-hw,.8+hw,hs)*.2;
  vec3 o=mix(uDeep,mix(uDeep*1.5,halo2*mix(.2,.75,uDawn),.5+.3*uDawn),halo); float rays=0.; if(ds+2.*fwidth(ds)>.86){ /* der Zuschlag hält ganze Bildpunktgruppen zusammen */ vec3 a=normalize(cross(S,vec3(0.,1.,0.))),b=cross(a,S); vec2 sp=vec2(dot(D,a),dot(D,b)); float an=atan(sp.y,sp.x)/6.2832+.5; rays=inkLine(an*90.,.3*smoothstep(.86,.985,ds)*smoothstep(.35,.6,nz(vec2(an*2.,length(sp)*.7-t*.01)))); }
  o=mix(o,halo2*.45,rays*.65); o=mix(o,mix(uShallow*.17,halo2*.2,glow*.6),bank*.55); o=mix(o,uInk*.8,inkLine(k*13.+.5,.3*bank)*.75); o+=mix(uShallow*.26,halo2*.36,glow)*ln*.7;
  float cr=inkLine(w.x*9.+f*2.,.05*smoothstep(.55,.7,w.y)); o+=uGlow*cr*(.8+uMood.x*1.4); o=mix(o,mix(uInk*.35,gold*1.9,uDawn),sun.x); o=mix(o,gold*1.25,sun.y); o=mix(uFogDeep*.7,o,edge*.97); gl_FragColor=vec4(worldFog(o,vec3(P.x,-.1,P.y)),1.); }${TAIL}}`;

/** Wassertöne je Region, gedämpft (Umgebung bleibt unter 25 % Sättigung) */
export const WATER_TONE: Record<RegionId, [deep: string, shallow: string]> = { hub: ['#2f3f6c', '#8190b6'], woods: ['#3a526a', '#879fa8'], valtheris: ['#2f3560', '#7f86ae'], sanctum: ['#345a74', '#86a8b4'], ashlands: ['#544c4e', '#a09488'], citadel: ['#4a4066', '#a094b0'], morningland: ['#5a6a80', '#b4b8a8'], frostcrown: ['#4c607c', '#a2b4c8'], lightsands: ['#2f6470', '#8fb8ac'], skychain: ['#3e4c78', '#93a2c4'], mistsea: ['#2c4650', '#7d9a98'], undercity: ['#3c4a48', '#7f8f80'] };
const CRUST = '#6a5c5e';
/** Überstand über den Kartenrand wie beim Gelände */ const PAD = 20;
/** Nebelmeer: Das Boot fährt bis an den Kartenrand, dahinter geht die See weiter */ const PAD_SEA = 40;
/** Abgrund: weiter, weil die tiefe Fläche schräg eingesehen wird */ const PAD_VOID = 32;

/** Wasserspiegel */ export const WATER_Y = -0.18;
export interface Shore { /** nass, auch unter Mauern und Felsen */ wet: Uint8Array; /** >0 im Wasser, <0 an Land, Meter bis zur Uferlinie (geglättet) */ sd: Float32Array; /** größter Uferabstand des Gewässers */ size: Float32Array; at(x: number, z: number): number; isWet(x: number, z: number): boolean }
const shores = new WeakMap<Field, Map<number, Shore | null>>();
/** Tatsächliche Uferlinie: Wasser reicht unter benachbarte Füllungen, soweit deren Gelände tiefer liegt. So schneidet das Gelände den Rand, nicht das Zellraster. null = kein Wasser. */
export function shoreOf(c: EnvCtx, fill: number = SOLID.water, /** Zellen, die bei Flut dazugehören */ tide?: Uint8Array): Shore | null {
  const f = c.field; let memo = shores.get(f); if (!memo) shores.set(f, (memo = new Map())); const slot = tide ? fill + 100 : fill, had = memo.get(slot); if (had !== undefined) return had; const { w, h, near } = f, n = w * h, solid = c.map.solid, wet = new Uint8Array(n), q: number[] = [], steps = new Uint8Array(n), limit = c.theme.id === 'sanctum' && fill === SOLID.water ? 60 : 4, never = fill === SOLID.water ? SOLID.lava : SOLID.water, D4 = [1, 0, -1, 0, 0, 1, 0, -1];
  for (let i = 0; i < n; i++) if ((solid[i] && near[i] === fill) || tide?.[i]) { wet[i] = 1; q.push(i); } if (!q.length) { memo.set(slot, null); return null; }
  for (let k = 0; k < q.length; k++) { const i = q[k]!, x = i % w, z = (i / w) | 0; if (steps[i]! >= limit) continue; for (let d = 0; d < 8; d += 2) { const X = x + D4[d]!, Z = z + D4[d + 1]!, j = Z * w + X; if (X < 0 || Z < 0 || X >= w || Z >= h || wet[j] || !solid[j] || near[j] === SOLID.void || near[j] === never || f.heightAt(X + 0.5, Z + 0.5) > WATER_Y - 0.04) continue; wet[j] = 1; steps[j] = steps[i]! + 1; q.push(j); } }
  const chamfer = (v: number) => {
    const o = new Float32Array(n), S = Math.SQRT2; for (let i = 0; i < n; i++) o[i] = wet[i] === v ? 60 : 0;
    for (const s of [1, -1]) for (let zi = 0; zi < h; zi++) { const row = (s > 0 ? zi : h - 1 - zi) * w; for (let xi = 0; xi < w; xi++) {
      const i = row + (s > 0 ? xi : w - 1 - xi), j = i - s * w; let c = o[i]!; if (!c) continue; const left = xi > 0, right = xi < w - 1, e = left ? o[i - s]! + 1 : 60; if (e < c) c = e;
      if (zi > 0) { const u = o[j]! + 1, l = left ? o[j - s]! + S : 60, r = right ? o[j + s]! + S : 60; if (u < c) c = u; if (l < c) c = l; if (r < c) c = r; } o[i] = c;
    } }
    return o;
  };
  const a = chamfer(1), b = chamfer(0); let sd = new Float32Array(n); for (let i = 0; i < n; i++) sd[i] = wet[i] ? a[i]! - 0.5 : 0.5 - b[i]!;
  for (let p = 0; p < 2; p++) { const o = new Float32Array(n); for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) { const i = z * w + x; if (x && z && x < w - 1 && z < h - 1) { /* im Inneren dieselbe Summe in derselben Folge */ o[i] = (sd[i - w - 1]! + sd[i - w]! * 2 + sd[i - w + 1]! + sd[i - 1]! * 2 + sd[i]! * 4 + sd[i + 1]! * 2 + sd[i + w - 1]! + sd[i + w]! * 2 + sd[i + w + 1]!) / 16; continue; } let s = 0, m = 0; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= w || Z >= h) continue; const k = (dx ? 1 : 2) * (dz ? 1 : 2); s += sd[Z * w + X]! * k; m += k; } o[i] = s / m; } sd = o; }
  // Zwei Felder breite Kanäle glättet das fast weg: Ihre Mitte bleibt Wasser, sonst stünde dort nackter Grund mit ein paar Lachen
  const lane = slim(w, h, (i) => !!wet[i]); for (let i = 0; i < n; i++) if (lane[i] && solid[i] && near[i] === fill) sd[i] = Math.max(sd[i]!, 0.9);
  // zusammenhängende Gewässer und ihre Größe
  const size = new Float32Array(n), seen = new Uint8Array(n); for (const s of q) { if (seen[s]) continue; seen[s] = 1; const comp = [s]; let mx = 0; for (let k = 0; k < comp.length; k++) { const i = comp[k]!, x = i % w, z = (i / w) | 0; mx = Math.max(mx, sd[i]!); for (let d = 0; d < 8; d += 2) { const X = x + D4[d]!, Z = z + D4[d + 1]!, j = Z * w + X; if (X >= 0 && Z >= 0 && X < w && Z < h && wet[j] && !seen[j]) { seen[j] = 1; comp.push(j); } } } for (const i of comp) size[i] = mx; }
  // Ein schmaler Arm eines großen Gewässers (Kanal, Ringbecken) ist so flach, wie er breit ist
  const ARM = [1.1, 2.1] as const, reach = 3; for (let i = 0; i < n; i++) { if (!wet[i] || sd[i]! >= ARM[1] || size[i]! < ARM[1]) continue; if (lane[i]) { size[i] = 0.9; continue; } const x = i % w, z = (i / w) | 0; let d = 0; for (let Z = Math.max(0, z - reach); Z <= Math.min(h - 1, z + reach); Z++) for (let X = Math.max(0, x - reach); X <= Math.min(w - 1, x + reach); X++) if (wet[Z * w + X]) d = Math.max(d, sd[Z * w + X]!); const t = Math.min(1, Math.max(0, (d - ARM[0]) / (ARM[1] - ARM[0]))); size[i] = d + (size[i]! - d) * t; }
  const cell = (x: number, z: number) => Math.min(h - 1, Math.max(0, Math.floor(z))) * w + Math.min(w - 1, Math.max(0, Math.floor(x)));
  const at = (x: number, z: number) => { x = Math.min(w - 1.001, Math.max(0, x - 0.5)); z = Math.min(h - 1.001, Math.max(0, z - 0.5)); const X = x | 0, Z = z | 0, u = x - X, v = z - Z, i = Z * w + X; return (sd[i]! * (1 - u) + sd[i + 1]! * u) * (1 - v) + (sd[i + w]! * (1 - u) + sd[i + w + 1]! * u) * v; };
  const r: Shore = { wet, sd, size, at, isWet: (x, z) => !!wet[cell(x, z)] }; memo.set(slot, r); return r;
}
/** Spiegelrichtung der verfinsterten Sonne: liegt bei fester Kamera links oben im Bild (etwa 95/98 von 852 × 393, unter der Lebensanzeige), wo Räume enden */
const SUN_REF = new THREE.Vector3(-0.772, 0.625, -0.115).normalize();
/** Ort der Spiegelung auf dem Wasser relativ zum Blickpunkt (Standardabstand); dort halten die Ränder das Wasser frei */
export const SUN_SPOT = { x: -13, z: 5.3, r: 2.8 };
/** liegt (x, z) im Spiegelfenster eines Raums? */
export const inSunSpot = (c: EnvCtx, x: number, z: number, pad = 0) => c.map.rooms.some((r) => (x - r.x - SUN_SPOT.x) ** 2 + (z - r.z - SUN_SPOT.z) ** 2 < (SUN_SPOT.r + pad) ** 2);

/**
 * Nebelmeer: Wasser über den Sandbänken. Bei Ebbe liegt es unter dem Sand, in den letzten Sekunden davor steigt es sichtbar, bei Flut schließt es mit dem
 * Meer ab. Die Platte reicht sechs Meter über die Bank hinaus: Dort sind Uferlinien und Tiefe wieder dieselben wie im offenen Wasser.
 */
export const TIDE_Y = { low: -0.62, high: 0.1 };
function* tideSheet(c: EnvCtx, m: THREE.ShaderMaterial): Steps<Pick<EnvModule, 'dispose'> & { update(dt: number, s: GameSession | null): void }> {
  const { w, h } = c.map, bar = c.map.sea!.bar, shore = shoreOf(c, SOLID.water, bar)!; yield; const sea = shoreOf(c), REACH = 6, pos: number[] = [], as: number[] = [], idx: number[] = [], seen = new Map<number, number>(), near = new Uint8Array(w * h); yield;
  for (let i = 0; i < bar.length; i++) if (bar[i]) { const x = i % w, z = (i / w) | 0; for (let dz = -REACH; dz <= REACH; dz++) for (let dx = -REACH; dx <= REACH; dx++) if (dx * dx + dz * dz <= REACH * REACH) { const X = x + dx, Z = z + dz; if (X >= 0 && Z >= 0 && X < w && Z < h) near[Z * w + X] = 1; } }
  yield;
/** Zum Rand hin taucht die Platte sanft ins Meer, sonst zöge sich die Zellkante als Treppe durchs Wasser */ const far = reachOf(w, h, (i) => !!bar[i]), away = (x: number, z: number) => { const at = (a: number, b: number) => far[Math.min(h - 1, Math.max(0, b)) * w + Math.min(w - 1, Math.max(0, a))]!; return Math.max(at(x, z), at(x - 1, z), at(x, z - 1), at(x - 1, z - 1)); }, dip = (x: number, z: number) => { const t = Math.min(1, Math.max(0, (away(x, z) - 2.5) / 3)); return -0.36 * t * t * (3 - 2 * t); };
  /** Dort gilt schon der Uferabstand des Meeres, sonst brächen die Küstenlinien an der Schnittkante beider Flächen ab */ const reach = (x: number, z: number) => { const own = shore.at(x, z), k = sea ? Math.min(1, Math.max(0, (away(x, z) - 0.8) / 2)) : 0; return k ? own + (Math.min(sea!.at(x, z), Math.max(c.field.sdAt(x, z), -0.6)) - own) * k : own; };
  const size = (x: number, z: number) => Math.max(...[[0, 0], [-1, 0], [0, -1], [-1, -1]].map(([a, b]) => shore.size[Math.max(0, z + b!) * w + Math.max(0, x + a!)]!)), v = (x: number, z: number) => { const k = z * (w + 1) + x; let i = seen.get(k); if (i === undefined) { seen.set(k, (i = as.length / 2)); pos.push(x, dip(x, z), z); as.push(reach(x, z), Math.max(9, size(x, z))); } return i; };
  for (let i = 0; i < near.length; i++) { if (i % 1500 === 1499) yield; const x = i % w, z = (i / w) | 0; if (!near[i] || shore.at(x + 0.5, z + 0.5) < -0.9) continue; const a = v(x, z), b = v(x + 1, z), d = v(x + 1, z + 1), e = v(x, z + 1); idx.push(a, e, b, b, e, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aSd', new THREE.Float32BufferAttribute(as, 2)); g.setIndex(idx); const mesh = new THREE.Mesh(g, m); mesh.name = 'Wasser'; mesh.renderOrder = ORDER.water + 0.1; mesh.position.y = TIDE_Y.high; c.root.add(mesh); let k = 1;
  return {
    update(dt: number, s: GameSession | null) { const sea = s?.state.run.sea; if (!sea) return; const left = sea.turn - s!.state.time, want = sea.flood ? 1 : left < WARN ? 0.35 + 0.55 * (1 - Math.max(0, left) / WARN) : 0; k += (want - k) * Math.min(1, dt * (want > k ? 0.9 : 0.7)); if (Math.abs(want - k) < 0.002) k = want; mesh.position.y = TIDE_Y.low + (TIDE_Y.high - TIDE_Y.low) * k; mesh.visible = k > 0.02; },
    dispose() { c.root.remove(mesh); g.dispose(); },
  };
}

/** Flüssigkeitsflächen je Füllung in 16-m-Kacheln bis zur Sichtgrenze der Ränder; Wasser reicht zwei Zellen unter das Ufer. */
export const createLiquids = (c: EnvCtx): EnvModule => finishSteps(liquidSteps(c));
export function* liquidSteps(c: EnvCtx): Steps<EnvModule> {
  const { w, h, sd, near } = c.field, T = 16, sheets: TileSheet[] = [], mats: THREE.ShaderMaterial[] = [], low = c.q.tier === 'low', C = (s: string) => ({ value: new THREE.Color(s) }), [deep, shallow] = c.theme.water ?? (c.map.dawn ? ['#3d6a8e', '#9cc6cc'] as const : WATER_TONE[c.theme.id]);
  const mat = (frag: string, u: Record<string, THREE.IUniform>, o: THREE.ShaderMaterialParameters = {}) => { const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: (low ? '#define LOW\n' : '') + (beamRegion(c.map.regionId) ? '' : NO_BEAM) + frag, uniforms: Object.assign({}, c.u, engraveUniforms, u), ...o }); mats.push(m); return m; };
  /** Gewässergröße je Zelle, zwei Zellen über das Ufer hinaus; der Saum taucht unter das Gelände */
  const spread = (s: Shore, never: number) => { let m = s.size.map((v, i) => (s.wet[i] ? Math.max(0.01, v) : 0)); for (let p = 0; p < 2; p++) { const o = m.slice(); for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) { const i = z * w + x; if (m[i] || near[i] === SOLID.void || near[i] === never) continue; let q = 0; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Z = z + dz; if (X >= 0 && Z >= 0 && X < w && Z < h) q = Math.max(q, m[Z * w + X]!); } o[i] = q; } m = o; } return m; };
  /** Abgrund: Die tiefe Fläche läuft drei Zellen unter angrenzende Füllungen, damit deren Hang sie schneidet und keine Zellkante stehen bleibt */
  const deepUnder = (fill: number) => { let m: Uint8Array = Uint8Array.from(near, (v) => (v === fill ? 1 : 0)); for (let p = 0; p < 3; p++) { const o = m.slice(); for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) { const i = z * w + x; if (!m[i] && ((x > 0 && m[i - 1]) || (x < w - 1 && m[i + 1]) || (z > 0 && m[i - w]) || (z < h - 1 && m[i + w]))) o[i] = 1; } m = o; } return m; };
  const surface = function* (fill: number, y: number, from: number, m: THREE.ShaderMaterial, order: number = ORDER.liquid, shore: Shore | null = null): Steps { const pad = fill === SOLID.void ? PAD_VOID : c.map.sea ? PAD_SEA : PAD, far = fill === SOLID.void || c.map.sea /* das Boot fährt überall hin */ ? 1e9 : 24, at = (x: number, z: number) => Math.min(h - 1, Math.max(0, z)) * w + Math.min(w - 1, Math.max(0, x)), mask = shore && spread(shore, fill === SOLID.water ? SOLID.lava : SOLID.water), deep2 = shore ? null : deepUnder(fill), under = (x: number, z: number) => !!deep2![at(x, z)], rim = (x: number, z: number) => !mask![at(x, z)] || !mask![at(x - 1, z)] || !mask![at(x, z - 1)] || !mask![at(x - 1, z - 1)];
    const tiles: Tile[] = []; for (let tz = -pad; tz < h + pad; tz += T) for (let tx = -pad; tx < w + pad; tx += T) {
      const pos: number[] = [], as: number[] = [], idx: number[] = [], seen = new Map<number, number>(); const v = (x: number, z: number) => { const k = (z + pad) * (w + pad * 2 + 1) + x + pad; let i = seen.get(k); if (i === undefined) { seen.set(k, (i = as.length / 2)); if (shore) { const e = Math.max(mask![at(x, z)]!, mask![at(x - 1, z)]!, mask![at(x, z - 1)]!, mask![at(x - 1, z - 1)]!); pos.push(x, rim(x, z) ? Math.min(y, c.field.heightAt(x, z) - 0.3) : y, z); as.push(Math.min(shore.at(x, z), Math.max(c.field.sdAt(x, z), -0.6)), e); } else { pos.push(x, y, z); as.push(c.field.sdAt(x, z), 0); } } return i; };
      const open = c.map.sea && shore ? new Set<number>() : null; if (open) for (let z = tz; z + BLOCK <= Math.min(h + pad, tz + T); z += BLOCK) for (let x = tx; x + BLOCK <= Math.min(w + pad, tx + T); x += BLOCK) { let calm = true; for (let dz = 0; dz < BLOCK && calm; dz++) for (let dx = 0; dx < BLOCK; dx++) { const i = at(x + dx, z + dz); if (!mask![i] || sd[i]! < OPEN) { calm = false; break; } } if (!calm) continue; /* weit draußen genügt ein großes Feld */ const a = v(x, z), b = v(x + BLOCK, z), d = v(x + BLOCK, z + BLOCK), e = v(x, z + BLOCK); idx.push(a, e, b, b, e, d); for (let dz = 0; dz < BLOCK; dz++) for (let dx = 0; dx < BLOCK; dx++) open.add((z + dz - tz) * T + x + dx - tx); }
      for (let z = tz; z < Math.min(h + pad, tz + T); z++) for (let x = tx; x < Math.min(w + pad, tx + T); x++) { const i = at(x, z); if (open?.has((z - tz) * T + x - tx)) continue; if (shore ? !mask![i] : !under(x, z)) continue; if (sd[i]! < from || sd[i]! > far) continue; const a = v(x, z), b = v(x + 1, z), d = v(x + 1, z + 1), e = v(x, z + 1); idx.push(a, e, b, b, e, d); }
      if (idx.length) tiles.push({ attrs: { position: new THREE.Float32BufferAttribute(pos, 3), aSd: new THREE.Float32BufferAttribute(as, 2) }, index: idx, split: 2 }); yield;
    }
    const s = (yield* TileSheet.joining(tiles, m))?.sheet; if (s) { s.mesh.renderOrder = order; sheets.push(s); c.root.add(s.mesh); }
  };
  const has = new Set<number>(); for (let i = 0; i < near.length; i++) if (c.map.solid[i] && sd[i]! < 14) has.add(near[i]!);
  const eye = new THREE.Vector3(), axis = new THREE.Vector3(), base = { uEye: { value: eye }, uDeep: C(deep), uShallow: C(shallow), uGlow: C(c.theme.glow) };
  yield; const sun = { value: 0 }, shore = has.has(SOLID.water) ? shoreOf(c) : null; if (shore) yield* surface(SOLID.water, WATER_Y, -0.6, mat(WATER, { ...base, uSunRef: { value: SUN_REF }, uSunOn: sun }), ORDER.water, shore);
  const tide = c.map.sea ? yield* tideSheet(c, mat(WATER, { ...base, uSunRef: { value: SUN_REF }, uSunOn: { value: 0 } }, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })) : null; yield;
  if (has.has(SOLID.lava)) yield* surface(SOLID.lava, -0.2, -0.6, mat(LAVA, { ...base, uDeep: C(CRUST) }), ORDER.liquid, shoreOf(c, SOLID.lava));
  if (has.has(SOLID.void)) { const violet = { uEye: { value: eye }, uDeep: C(c.theme.fogDeep), uShallow: C(c.theme.id === 'sanctum' || c.theme.id === 'woods' ? '#8aa4b0' : c.theme.id === 'frostcrown' || c.theme.id === 'skychain' ? '#8ea6c8' : c.theme.id === 'undercity' ? '#8a7462' : '#9a8cc0'), uGlow: C(c.theme.glow), /* Gold von unten gehört dem Abgrund; anderswo bleibt die Tiefe violett */ uGoldK: { value: c.theme.id === 'citadel' ? 1 : 0.18 }, ...(c.theme.id === 'undercity' ? { uDawn: { value: 0 } } : {}) /* unter der Erde liegt kein heller Himmel */ }; yield* surface(SOLID.void, -7.5, 0, mat(VOID, { ...violet, uLayer: { value: 0 } })); if (!low) yield* surface(SOLID.void, -5, 1.5, mat(VOID, { ...violet, uLayer: { value: 1 } }, { transparent: true, depthWrite: false }), 2); }
  let first = true;
  return {
    /** Die Sonne erscheint nur, wenn ihre Scheibe selbst auf offenem Wasser läge; sonst blieben lose Strahlen am Ufer stehen. */
    update(dt, f, _s, cam) { for (const s of sheets) s.look(cam); tide?.update(dt, _s); /* hochkant spiegelt sich die Sonne wie aus dem Abstand der Kamera im Querformat, sonst stünde sie doppelt so groß im Bild */ const far = standNow((cam as THREE.PerspectiveCamera).aspect ?? 2); eye.copy(cam.position); if (far > 1) eye.sub(axis.set(f.x, 0.7, f.z)).divideScalar(far).add(axis); if (!shore) return; const t = (eye.y - WATER_Y) / SUN_REF.y, x = eye.x + SUN_REF.x * t, z = eye.z + SUN_REF.z * t, r = t * 0.076; let k = 0; for (let i = 0; i < 12; i++) { const a = i * 2.4, d = Math.sqrt((i + 0.5) / 12) * r, X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d; if (shore.at(X, Z) > 0.7 && (shore.isWet(X, Z))) k++; } const on = c.map.sea ? 0 /* die Sonne ist wieder frei, im Nebel spiegelt sich keine schwarze */ : Math.min(1, Math.max(0, (k / 12 - 0.55) / 0.2)); sun.value = first ? on : damp(sun.value, on, 3, dt); first = false; },
    dispose() { tide?.dispose(); for (const s of sheets) { c.root.remove(s.mesh); s.dispose(); } for (const m of mats) m.dispose(); },
  };
}
