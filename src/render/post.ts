import * as THREE from 'three';
import { engraveUniforms } from './style/engraving';
import { SIGHT_MAX, type WorldUniforms } from './core/world';
import { carriesDepth, dropDepth, NOTHING, TAG_FROM } from './core/viewDepth';
import type { Theme } from './environment/theme';
import { linked } from './core/warm';
import type { Steps } from './figures/core/tables';

/** Ein Dreieck über das ganze Bild: ohne Diagonale, an der beide Hälften Bildpunkte doppelt rechnen */
const VERT = 'varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
/** 11/11/10-Bit-Gleitkomma schneidet beim Schreiben ab, je nach Grafikchip: Über neun Durchgänge würde der Leuchthof dunkler, am stärksten im Blau. Darum rundet der Shader selbst auf darstellbare Werte, die jeder Chip unverändert speichert. */
const store = (thin: boolean) => `vec4 store(vec3 c){ return vec4(${thin ? 'uintBitsToFloat((floatBitsToUint(max(c,vec3(0.)))+uvec3(65536u,65536u,131072u))&uvec3(0xfffe0000u,0xfffe0000u,0xfffc0000u))' : 'c'},1.); }\n`;
const DOWN = `varying vec2 vUv; uniform sampler2D tex; uniform vec2 px; uniform float first; void main(){ vec3 a=texture2D(tex,vUv+px*vec2(-1.,-1.)).rgb,b=texture2D(tex,vUv+px*vec2(1.,-1.)).rgb,c=texture2D(tex,vUv+px*vec2(-1.,1.)).rgb,d=texture2D(tex,vUv+px*vec2(1.,1.)).rgb;
 if(first>.5){ vec4 w=1./(1.+vec4(max(a.r,max(a.g,a.b)),max(b.r,max(b.g,b.b)),max(c.r,max(c.g,c.b)),max(d.r,max(d.g,d.b)))); vec3 s=(a*w.x+b*w.y+c*w.z+d*w.w)/dot(w,vec4(1.)); float l=max(s.r,max(s.g,s.b)); s*=smoothstep(1.05,2.2,l); gl_FragColor=store(min(s,vec3(24.))); } else gl_FragColor=store((a+b+c+d)*.25); }`;
/** Größere Stufe `base` plus weich vergrößerte kleinere. Gelesen statt darübergemischt: Das Ziel muss nicht erst geladen werden, und gerundet wird nur einmal */
const UP = `varying vec2 vUv; uniform sampler2D tex,base; uniform vec2 px; uniform float k; void main(){ vec2 a=px*1.4; vec3 s=texture2D(tex,vUv).rgb*4.;
 s+=(texture2D(tex,vUv-px).rgb+texture2D(tex,vUv+vec2(-px.x,px.y)).rgb+texture2D(tex,vUv+vec2(px.x,-px.y)).rgb+texture2D(tex,vUv+px).rgb)*2.;
 s+=texture2D(tex,vUv+vec2(a.x,0.)).rgb+texture2D(tex,vUv-vec2(a.x,0.)).rgb+texture2D(tex,vUv-vec2(0.,a.y)).rgb+texture2D(tex,vUv+vec2(0.,a.y)).rgb; gl_FragColor=store(texelFetch(base,ivec2(gl_FragCoord.xy),0).rgb+s/16.*k); }`;
/** Kantenlänge der Farbtafel und der Farbwert, der in ihrer Mitte liegt */ const SHADES = 64, MIDDLE = 1;
/**
 * Farbtafel: Tonwertkurve, Umrechnung in den Anzeigefarbraum und Farbkorrektur für 64 x 64 x 64 Farben, die Schichten nebeneinander. Je Bildpunkt waren das über 100 Rechenschritte, die nur von der Farbe abhängen; jetzt sind es zwei Zugriffe.
 * Die Achsen laufen mit der Wurzel von c/(c+1): dunkle Töne liegen eng, helles Gleißen hat noch Platz. Halbe Genauigkeit je Kanal und das Mischen zwischen den Stützstellen halten Verläufe glatt: im Mittel 0,2 von 255 neben der Rechnung.
 */
const SHADE = `${THREE.ShaderChunk.tonemapping_pars_fragment}
uniform float sat; uniform vec3 lo,hi;
void main(){ vec2 p=floor(gl_FragCoord.xy); vec3 e=vec3(mod(p.x,${SHADES}.),p.y,floor(p.x/${SHADES}.))/${SHADES - 1}.; e=min(e*e,vec3(.99997)); vec3 g=sRGBTransferOETF(vec4(NeutralToneMapping(${MIDDLE.toFixed(1)}*e/(1.-e)),1.)).rgb;
 float l=dot(g,vec3(.25,.6,.15)); g=mix(vec3(l),g,sat); g=g*mix(vec3(1.),hi,smoothstep(.25,.95,l))+lo*(1.-smoothstep(0.,.5,l))*.32; gl_FragColor=vec4(g*(.78+g*(.66-.44*g)),1.); }`;
/** Schlussbild; offen für die Prüfung der Schwellen */ export const FINAL = `varying vec2 vUv; uniform sampler2D tex,bloom,shades; uniform float bloomK,vig,danger,flashK; uniform vec3 flash,rim; uniform vec4 shock; uniform vec2 fade; uniform highp ivec3 reach; uniform vec3 ink; uniform float edgeK; uniform float stand; uniform vec2 span,frame; uniform highp vec2 dot_;
uniform vec4 uWinA[${SIGHT_MAX}],uWinB[${SIGHT_MAX}]; uniform vec2 tan2; uniform sampler2D grain;
/* Entfernung aus dem Alpha des Szenenbilds (core/viewDepth.ts), -1 = ohne Kontur (Rauch, Funken, ausgedünnte Flächen im Sichtfenster). Stets ein ganzer Bildpunkt: Gemittelt läge sie zwischen zwei Flächen */
float dep(float a){ return a<1.||a>${TAG_FROM}.?-1.:a; } vec4 dep(vec4 a){ return mix(a,vec4(-1.),step(a,vec4(.9999))+step(${TAG_FROM}.,a)); }
/* die nächsten drei lesen Alpha, wie es dasteht */ float lz(int x,int y){ return texelFetch(tex,ivec2(x,y),0).a; }
/* die vier Nachbarn rechts, links, oben, unten im Abstand r */ vec4 lz4(ivec2 p,ivec2 n,int r){ ivec4 q=clamp(p.xxyy+ivec4(r,-r,r,-r),ivec4(0),n.xxyy); return vec4(lz(q.x,p.y),lz(q.y,p.y),lz(p.x,q.z),lz(p.x,q.w)); }
/* Mittel aus dem ersten und zweiten Nachbarn in den vier Richtungen: Der Filter der Grafikkarte liest beide in einem Zugriff */ float mean(vec2 o,float x,float y){ return textureLod(tex,o+vec2(x,y)*dot_,0.).a; }
/* der Punkt r weiter zur Sonne (links oben) */ float lee(ivec2 p,ivec2 n,int r){ return lz(max(p.x-r,0),min(p.y+r,n.y)); }
/* Steht q (Entfernung v) vor oder in einer Fläche der Tiefe z allein, höchstens zu zweit? Dann gehören von seinen acht Nachbarn sieben zur Fläche. An Kanten und Strichen verraten es schon die vier geraden, die schrägen liest dann niemand */
bool solo(ivec2 q,float v,float z){ float s=sign(v-z),lim=.5*abs(v-z); vec4 o=vec4(1.); ivec4 w=q.xxyy+ivec4(1,-1,1,-1); float c=dot(step(vec4(lim),s*(vec4(lz(w.x,q.y),lz(w.y,q.y),lz(q.x,w.z),lz(q.x,w.w))-z)),o); if(c>1.5) return false;
 c+=dot(step(vec4(lim),s*(vec4(lz(w.x,w.z),lz(w.y,w.z),lz(w.x,w.w),lz(w.y,w.w))-z)),o); return c<1.5; }
/* Ein Sprung zum Punkt q, hinter dem die Fläche wieder auf ihrer alten Tiefe liegt (on) */ bool prick(ivec2 q,float v,float on,float z,float least){ float g=abs(v-z); return g*stand>least&&v>0.&&sign(v-z)*(on-z)<.5*g&&solo(q,v,z); }
bool inSight(vec2 u){ if(uWinB[0].w<=0.) return false; /* meist steht keines offen, und das gilt fürs ganze Bild */ vec2 t=(u*2.-1.)*tan2; for(int i=0;i<${SIGHT_MAX};i++){ if(uWinB[i].w<=0.) break; if(length((t-uWinA[i].xy)*uWinA[i].zw)<1.25) return true; } return false; }
void main(){ vec2 uv=vUv; if(shock.w>0.){ vec2 d=(uv-shock.xy)*span; float r=length(d); float w=smoothstep(.09,0.,abs(r-shock.z))*smoothstep(.03,.14,r); uv-=normalize(d+1e-5)*min(w*shock.w*.02,r*.4)/span; }
 /* Ist das Bildziel so groß wie die Leinwand und nichts verschoben, stehen Farbe und Entfernung im selben Bildpunkt: ein Zugriff statt zwei */ ivec2 size=textureSize(tex,0); bool same=shock.w<=0.&&size==textureSize(grain,0); vec4 here=same?texelFetch(tex,ivec2(gl_FragCoord.xy),0):texture2D(tex,uv); vec3 bl=texture2D(bloom,uv).rgb,c=here.rgb+bl*bloomK;
 if(edgeK>0.){ ivec2 end=size-1,at=same?ivec2(gl_FragCoord.xy):clamp(ivec2(uv*vec2(size)),ivec2(0),end); float z=dep(same?here.a:lz(at.x,at.y)); if(z>0.&&z<=${NOTHING - 1}.){ bool sight=inSight(uv),near=reach.x>1||sight;
 /* Erster Blick mit fünf Zugriffen: Knickt oder springt die Entfernung nirgends, steht hier sicher nichts. Eine gleichmäßige Schräge zählt als ruhig, denn auf ihr heben sich beide Seiten auf */
 if(!near){ vec2 o=same?uv:(vec2(at)+.5)*dot_; vec4 m=vec4(mean(o,1.5,0.),mean(o,0.,1.5),mean(o,-1.5,0.),mean(o,0.,-1.5)); vec2 bend=abs(m.xy+m.zw-2.*z),tilt=abs(m.xy-m.zw); near=max(max(bend.x,bend.y),max(tilt.x,tilt.y))*stand>.003*z||mean(o,-3.5,3.5)-z>.15; }
 if(near){ vec4 n=lz4(at,end,reach.x),f=lz4(at,end,reach.x*2),gap=abs(n-z); float most=max(max(gap.x,gap.y),max(gap.z,gap.w)),top=max(max(f.x,f.y),max(f.z,f.w)),sun=lee(at,end,reach.y);
 /* Auf ruhiger Fläche steht weder Linie noch Goldrand: Beide bleiben unter ihren Schwellen, lap ist höchstens viermal der größte Sprung zum Nachbarn. Kennungen liegen weit weg von jeder Entfernung und kommen hier immer durch */
 if(4.*most*stand>.006*z||top-z>.9||sun-z>.36||sight){ n=dep(n); f=dep(f); sun=dep(sun)-z;
  /* Was schmaler ist als ein Bildpunkt (Ritzen, Halmspitzen, ferne Kanten), trifft er mal und mal nicht. Die Kontur blies jeden Treffer zu einem Kreuz aus fünf Punkten auf: In der Bewegung blitzten sie mal hier, mal dort auf. Ein einzelner Treffer trägt darum keine Linie.
     Wer allein steht, liegt von mindestens dreien seiner vier Nachbarn weit weg: Diese Frage kostet nichts Neues und erspart fast allen Kanten die genaue */
  float least=.004*z,skin=z; bool lone=false;
  if(most*stand>least&&(reach.x>1||dot(step(vec4(.49*most),gap),vec4(1.))>2.5)){ float high=max(max(n.x,n.y),max(n.z,n.w)),low=min(min(n.x,n.y),min(n.z,n.w)); skin=high-z>z-low?high:low; lone=low>0.&&solo(at,z,skin); }
  if(lone&&skin<z) /* ein Loch nimmt die Farbe der Fläche ringsum an */ c=(texelFetch(tex,at+ivec2(1,0),0).rgb+texelFetch(tex,at-ivec2(1,0),0).rgb+texelFetch(tex,at+ivec2(0,1),0).rgb+texelFetch(tex,at-ivec2(0,1),0).rgb)*.25+bl*bloomK;
  if(!lone){ ivec2 X=ivec2(reach.x,0),Y=ivec2(0,reach.x); vec4 was=n; if(prick(at+X,n.x,f.x,z,least)) n.x=z; if(prick(at-X,n.y,f.y,z,least)) n.y=z; if(prick(at+Y,n.z,f.z,z,least)) n.z=z; if(prick(at-Y,n.w,f.w,z,least)) n.w=z;
   if(top-z>.9){ /* ein großer Sprung zeichnet auch im zweiten Punkt */ if(f.x-z>.9&&prick(at+2*X,f.x,was.x,z,least)) f.x=z; if(f.y-z>.9&&prick(at-2*X,f.y,was.y,z,least)) f.y=z; if(f.z-z>.9&&prick(at+2*Y,f.z,was.z,z,least)) f.z=z; if(f.w-z>.9&&prick(at-2*Y,f.w,was.w,z,least)) f.w=z; } }
  /* Stärke der Kontur: im Gleißen, in der Ferne (unten) und wo nichts steht, ist sie ausgeblendet */ float far=lone?0.:1.-smoothstep(.5,1.6,max(bl.r,max(bl.g,bl.b)));
  /* Halb gedeckte Striche im Sichtfenster mitteln sich zur halben Entfernung. So nah vor seinen Nachbarn steht sonst nichts */
  if(sight){ vec4 cut=vec4(.53*max(max(max(max(f.x,f.y),max(f.z,f.w)),z),max(max(n.x,n.y),max(n.z,n.w)))); if(z<cut.x) far=0.; n=mix(n,vec4(-1.),lessThan(n,cut)); f=mix(f,vec4(-1.),lessThan(f,cut)); }
  float free=min(min(n.x,n.y),min(n.z,n.w))<0.?0.:1.; n=mix(n,vec4(z),lessThan(n,vec4(0.))); f=mix(f,vec4(z),lessThan(f,vec4(0.)));
  /* An geglätteten Kanten liegt ein Bildpunkt in der Mitte zwischen beiden Flächen. Er trägt die Linie selbst (mid: Sprung zwischen den Nachbarn, der dahinter kaum weitergeht; auf Schrägen und sanften Stufen tut er das), dafür entfällt sie auf seiner fernen Seite: So bleibt sie zwei Punkte breit. Auf einer Schräge steigt auch die Gegenseite, dort heben sich beide auf. */
  vec4 j=(n-z)*(1.-step(abs(2.*n-z-f),.3*(z-f))*step(vec4(.02*z),z-f)*step(n.yxwz-z,.5*(z-n))); vec2 dn=abs(vec2(n.x-n.y,n.z-n.w)),wide=abs(vec2(f.x-f.y,f.z-f.w)),mid=max(2.*dn-wide,0.)*step(wide,1.5*dn)*step(abs(vec2(n.x+n.y,n.z+n.w)-2.*z),.5*dn);
  far*=1.-smoothstep(fade.x,fade.y,mid.x+mid.y>.02*z?min(z,min(min(n.x,n.y),min(n.z,n.w))):z); /* der Punkt in der Mitte gehört zur nahen Fläche */
  float lap=max(max(abs(j.x+j.y),abs(j.z+j.w)),max(mid.x,mid.y))*stand,ed=max(smoothstep(.006,.022,lap/z),smoothstep(.9,1.6,max(max(f.x,f.y),max(f.z,f.w))-z)*free),gold=0.;
  if(ed<1.&&free>0.&&sun>.36) /* auf der vollen Linie ändert der Goldrand nichts mehr, und unter .36 bleibt er auch mit dem zweiten Punkt leer */ gold=smoothstep(.45,.8,min(sun,dep(lee(at,end,reach.z))-z)+.25*sun)*(1.-ed);
  c=mix(c,rim,gold*far*.8); c=mix(c,ink,ed*far*edgeK); } } } }
 if(flashK>0.) c+=flash*flashK*smoothstep(.2,.95,length(vUv-.5)*1.4); /* Blitz nur vom Rand her: Figuren und Warnflächen bleiben lesbar */ c=max(c,vec3(0.)); c=sqrt(c/(c+${MIDDLE.toFixed(1)})); /* Farbtafel: zwei Schichten, dazwischen gemischt */ float b=c.b*${SHADES - 1}.,i=floor(b); vec2 s=vec2(c.r*${(SHADES - 1) / SHADES ** 2}+(i+${0.5 / SHADES})*${1 / SHADES},c.g*${(SHADES - 1) / SHADES}+${0.5 / SHADES}); vec3 g=mix(textureLod(shades,s,0.).rgb,textureLod(shades,s+vec2(${1 / SHADES},0.),0.).rgb,b-i);
 vec2 q=(vUv-.5)*frame; float r=dot(q,q); if(r>.1406){ /* weiter innen ist sie genau 0 */ float v=smoothstep(.42,1.,sqrt(r)*1.12); g*=1.-v*vig; g=mix(g,g*vec3(.62,.5,.78),v*danger*.6); }
 g*=.925+.15*texelFetch(grain,ivec2(gl_FragCoord.xy),0).r; gl_FragColor=vec4(g,1.); }`;
/** Papierkorn: zwei Lagen Fasern (Rauschen aus vier Eckwerten, die sich Spalten und Zeilen teilen) und ein Korn je Bildpunkt. Es steht fest auf dem Bild und wird darum nur gerechnet, wenn sich dessen Größe ändert; je Bild war es fast die Hälfte des letzten Durchgangs. */
const GRAIN = `varying vec2 vUv; float hash(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*9.7); }
float fibre(vec2 p){ vec2 i=floor(p),f=p-i; f=f*f*(3.-2.*f); vec4 x=fract(vec2(i.x,i.x+1.)*.1031).xyxy,y=fract(vec2(i.y,i.y+1.)*.1030).xxyy,d=x*(y+33.33)+y*(x+33.33); x+=d; y+=d; x=fract((x+y)*x*9.7); return mix(mix(x.x,x.y,f.x),mix(x.z,x.w,f.x),f.y); }
void main(){ vec2 p=gl_FragCoord.xy; gl_FragColor=vec4((fibre(p*vec2(.55,.12))+fibre(p*vec2(.1,.5)+40.)+hash(p))*.333,0.,0.,1.); }`;

/**
 * Kann die Grafik in 11/11/10-Bit-Gleitkomma zeichnen? Der Leuchthof braucht weder Alpha noch Vorzeichen: halb so viele Bytes je Bildpunkt bei jedem Lesen, Mischen und Speichern.
 * Sonst bleibt es bei 16 Bit je Kanal.
 */
export function thinFloat(gl: THREE.WebGLRenderer): boolean {
  if (!gl.extensions.has('EXT_color_buffer_float')) return false; const c = gl.getContext() as WebGL2RenderingContext, t = new THREE.WebGLRenderTarget(4, 4, { format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type, depthBuffer: false }), was = gl.getRenderTarget();
  gl.setRenderTarget(t); const ok = c.checkFramebufferStatus(c.FRAMEBUFFER) === c.FRAMEBUFFER_COMPLETE; gl.setRenderTarget(was); t.dispose(); return ok;
}

/** Strichstärke der Kontur in Bildpunkten des Bildziels. Maß ist die kurze Seite: Gedreht bleibt der Strich gleich fein, hochkant war er nach der Höhe auf dem iPhone dreimal so dick wie quer. */
export const inkWidth = (w: number, h: number) => Math.max(1, Math.round(Math.min(w, h) / 720));

const BLACK = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); BLACK.needsUpdate = true;
/** Tiefe, in der die Kontur ausblendet */ const FADE = [40, 62] as const;
/** Schlanke Nachbearbeitung: HDR-Szene → Bloom-Pyramide (entfällt auf Niedrig) → Tonemapping, Farbkorrektur, Vignette, Druckwelle. */
export class Post {
  private rt: THREE.WebGLRenderTarget; /** Leuchthof: verkleinerte Stufen und, von klein nach groß aufsummiert, dieselben Größen noch einmal */ private mips: THREE.WebGLRenderTarget[] = []; private sums: THREE.WebGLRenderTarget[] = []; private scene = new THREE.Scene(); private cam = new THREE.Camera(); private quad: THREE.Mesh; private down: THREE.ShaderMaterial; private up: THREE.ShaderMaterial; private fin: THREE.ShaderMaterial; private grit: THREE.ShaderMaterial; private shade: THREE.ShaderMaterial; /** Papierkorn in der Größe der Leinwand, ein Byte je Bildpunkt */ private grain = new THREE.WebGLRenderTarget(4, 4, { format: THREE.RedFormat, depthBuffer: false, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); private stale = true;
  /** Farbtafel, neu nur bei anderer Farbkorrektur */ private shades = new THREE.WebGLRenderTarget(SHADES * SHADES, SHADES, { format: THREE.RGBAFormat, type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); private toned = false; /** Belichtung, Sättigung, Schatten- und Lichtton: jetzt und in der Tafel */ private tint = new Float32Array(8); private pressed = new Float32Array(8);
  /** nur Grafikprobe (trial.ts): Leuchthof auslassen */ plain = false; private flashT = 0; private flashD = 1; private flashS = 0; private shockT = 9; private shockS = 0;
  /** thin = Leuchthof im sparsamen Gleitkommaformat, siehe thinFloat */
  constructor(samples: number, private bloom: boolean, thin: boolean, world: Pick<WorldUniforms, 'uWinA' | 'uWinB'>) {
    const o = { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.rt = new THREE.WebGLRenderTarget(4, 4, { ...o, depthBuffer: true, stencilBuffer: true, resolveDepthBuffer: false, resolveStencilBuffer: false, samples }); /* Stencil: Kontur im Sichtfenster */ carriesDepth(this.rt); const small = () => new THREE.WebGLRenderTarget(4, 4, thin ? { ...o, format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type } : o); if (bloom) { for (let i = 0; i < 5; i++) this.mips.push(small()); for (let i = 0; i < 4; i++) this.sums.push(small()); }
    const M = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
    this.down = M(store(thin) + DOWN, { tex: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } }); this.up = M(store(thin) + UP, { tex: { value: null }, base: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 0.9 } });
    this.fin = M(FINAL, { tex: { value: null }, bloom: { value: null }, bloomK: { value: 0.42 }, vig: { value: 0.34 }, danger: { value: 0 }, flashK: { value: 0 }, /** nur für die Farbtafel; der Editor stellt sie hier ein */ sat: { value: 1 }, lo: { value: new THREE.Color() }, hi: { value: new THREE.Color(1, 1, 1) }, shades: { value: this.shades.texture }, /** ein Bildpunkt des Bildziels */ dot_: { value: new THREE.Vector2() }, flash: { value: new THREE.Color() }, rim: { value: new THREE.Color(1, 0.67, 0.26) }, shock: { value: new THREE.Vector4() }, /** so viel weiter steht die Kamera weg als quer: Schwellen der Kontur gelten im Verhältnis zum Abstand */ stand: { value: 1 }, /** Bildmaße für Druckwelle (kurze Seite = 1) und Vignette (lange Seite dunkelt) */ span: { value: new THREE.Vector2(1, 1) }, frame: { value: new THREE.Vector2(1, 1) }, /** Strichstärke der Kontur und die zwei Schritte zur Sonne hin, in ganzen Bildpunkten */ reach: { value: new THREE.Vector3() }, fade: { value: new THREE.Vector2(...FADE) }, ink: engraveUniforms.uInk, edgeK: { value: 0.9 }, uWinA: world.uWinA, uWinB: world.uWinB, tan2: { value: new THREE.Vector2() }, grain: { value: this.grain.texture } }); this.grit = M(GRAIN, {}); const { sat, lo, hi } = this.fin.uniforms as Record<string, THREE.IUniform>; this.shade = M(SHADE, { toneMappingExposure: { value: 1 }, sat: sat!, lo: lo!, hi: hi! });
    this.quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), this.fin); this.quad.frustumCulled = false; this.quad.matrixAutoUpdate = false; this.quad.onBeforeRender = (gl) => { if (this.stale) this.press(gl as THREE.WebGLRenderer); this.mixed(gl as THREE.WebGLRenderer); if (bloom && !this.plain) this.glow(gl as THREE.WebGLRenderer); gl.state.buffers.color.setMask(true); gl.clear(true, false, false); /* Das Schlussbild deckt alles; ungelöscht lüde der Chip erst den alten Inhalt der Leinwand */ }; this.scene.add(this.quad);
  }
  /** Auch nach einem Kontextverlust gerufen: Dann ist das Papierkorn verloren */ setSize(w: number, h: number) { this.stale = true; this.toned = false; this.rt.setSize(w, h); for (const l of [this.mips, this.sums]) l.forEach((m, i) => m.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))); const u = this.fin.uniforms, asp = w / h, long = Math.min(Math.max(asp, 1 / asp), 1.8) / 1.6, tall = asp < 1; u.span!.value.set(Math.max(1, asp), Math.max(1, 1 / asp)); u.frame!.value.set(tall ? 1 : long, tall ? long : 1); u.dot_!.value.set(1 / w, 1 / h); const k = inkWidth(w, h); u.reach!.value.set(k, Math.round(2.6 * k), Math.round(4.4 * k)); }
  /** Papierkorn drucken; die Leinwand kann größer sein als das Bildziel */
  private press(gl: THREE.WebGLRenderer) { const c = gl.domElement, { grain, quad } = this; this.stale = false; grain.setSize(c.width, c.height); gl.setRenderTarget(grain); gl.clear(true, false, false); gl.renderBufferDirect(this.cam, null as never, quad.geometry, this.grit, quad, null as never); gl.setRenderTarget(null); }
  /** Farbtafel mischen, wenn sich Belichtung oder Farbkorrektur geändert haben */
  private mixed(gl: THREE.WebGLRenderer) { const u = this.shade.uniforms, lo = u.lo!.value as THREE.Color, hi = u.hi!.value as THREE.Color, t = this.tint; t[0] = gl.toneMappingExposure; t[1] = u.sat!.value; t[2] = lo.r; t[3] = lo.g; t[4] = lo.b; t[5] = hi.r; t[6] = hi.g; t[7] = hi.b; if (this.toned && t.every((v, i) => v === this.pressed[i])) return; this.toned = true; this.pressed.set(t); u.toneMappingExposure!.value = gl.toneMappingExposure; gl.setRenderTarget(this.shades); gl.clear(true, false, false); gl.renderBufferDirect(this.cam, null as never, this.quad.geometry, this.shade, this.quad, null as never); gl.setRenderTarget(null); }
  /** Tönung im Anzeigefarbraum */ theme(t: Theme) { const u = this.fin.uniforms; u.lo!.value.set(t.gradeLo).convertLinearToSRGB(); u.hi!.value.set(t.gradeHi).convertLinearToSRGB(); u.sat!.value = t.sat; const rim = u.rim!.value as THREE.Color; if (t.corona) rim.set(t.corona).convertLinearToSRGB(); else rim.setRGB(1, 0.67, 0.26); }
  flash(c: string, s: number, d: number) { this.fin.uniforms.flash!.value.set(c); this.flashS = s; this.flashD = d; this.flashT = d; }
  shock(x: number, y: number, s: number) { const v = this.fin.uniforms.shock!.value; v.x = x; v.y = y; this.shockT = 0; this.shockS = s; }
  /**
   * Leuchthof, aufgerufen kurz vor dem Schlussbild. Die neun kleinen Durchgänge zeichnen wie der Schattendurchgang von Three.js unmittelbar: Je ein eigenes `gl.render` stellte jedes Mal Szene, Listen und Zustände neu auf.
   * Vor jedem wird gelöscht, obwohl er sein Ziel ganz überschreibt: Kachelnde Grafikchips lüden sonst dessen alten Inhalt aus dem Speicher.
   */
  private glow(gl: THREE.WebGLRenderer) {
    const { mips, sums, down, up, quad, cam } = this, draw = (m: THREE.ShaderMaterial, from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget, r: number) => { const u = m.uniforms; u.tex!.value = from.texture; if (m === down) u.px!.value.set(r / to.width, r / to.height); else u.px!.value.set(r / from.width, r / from.height); gl.setRenderTarget(to); gl.clear(true, false, false); gl.renderBufferDirect(cam, null as never, quad.geometry, m, quad, null as never); };
    let src = this.rt; mips.forEach((m, i) => { down.uniforms.first!.value = i ? 0 : 1; draw(down, src, m, 0.5); src = m; });
    for (let i = sums.length - 1; i >= 0; i--) { up.uniforms.base!.value = mips[i]!.texture; draw(up, src, sums[i]!, 1); src = sums[i]!; } gl.setRenderTarget(null);
  }
  render(gl: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera, dt: number, danger: number, /** Abstand der Kamera im Verhältnis zu quer, siehe core/size.ts */ stand = 1) {
    const u = this.fin.uniforms;
    this.flashT = Math.max(0, this.flashT - dt); u.flashK!.value = this.flashS * (this.flashT / this.flashD) ** 2; this.shockT += dt * 1.9; u.shock!.value.z = 0.08 + this.shockT * 0.9; u.shock!.value.w = this.shockS * Math.max(0, 1 - this.shockT); u.danger!.value = danger;
    gl.setRenderTarget(this.rt); /* gl.render löscht selbst; ein eigenes Löschen davor wäre vor dem Schattendurchgang ein leerer Durchgang über das ganze Bild */ gl.render(scene, cam); const calls = gl.info.render.calls, tris = gl.info.render.triangles, ac = gl.autoClear;
    if (!this.rt.samples) dropDepth(gl); u.tex!.value = this.rt.texture; const pc = cam as THREE.PerspectiveCamera; if (pc.isPerspectiveCamera) { u.fade!.value.set(FADE[0], FADE[1]).multiplyScalar(stand); u.stand!.value = stand; const h = Math.tan((pc.fov * Math.PI) / 360); u.tan2!.value.set(h * pc.aspect, h); } u.bloom!.value = this.sums[0]?.texture ?? BLACK;
    gl.autoClear = false; gl.setRenderTarget(null); gl.render(this.scene, this.cam); /* rechnet zuerst den Leuchthof, siehe glow */ gl.autoClear = ac; return { calls: calls + 10, tris };
  }
  /** Ziel der Szene: Proben müssen in dasselbe Format zeichnen */ get target() { return this.rt; }
  /** Shader mit den Parametern des Szenenziels übersetzen */ warm(gl: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera, /** nur diesen Teil der Szene */ part: THREE.Object3D = scene) { gl.setRenderTarget(this.rt); gl.compile(part, cam, part === scene ? null : scene); gl.setRenderTarget(null); }
  /** Eigene Shader in Auftrag geben. Ohne das täte es das erste Bild, eines nach dem anderen, und wartete auf jedes einzeln */
  order(gl: THREE.WebGLRenderer) {
    if (this.ordered) return; this.ordered = true;
    const { quad, scene, cam } = this, own = quad.material; try { for (const [m, to] of [[this.grit, this.grain], [this.shade, this.shades], ...(this.bloom ? [[this.down, this.mips[0]!], [this.up, this.mips[0]!]] : []), [this.fin, null]] as [THREE.ShaderMaterial, THREE.WebGLRenderTarget | null][]) { quad.material = m; gl.setRenderTarget(to); gl.compile(scene, cam); } } finally { quad.material = own; gl.setRenderTarget(null); }
  }
  private ordered = false;
  /** … und einmal binden, ohne zu zeichnen: nach einem Kontextverlust */
  *prime(gl: THREE.WebGLRenderer): Steps { this.ordered = false; this.order(gl); yield* linked(gl); }
  dispose() { this.rt.dispose(); for (const m of [...this.mips, ...this.sums]) m.dispose(); this.down.dispose(); this.up.dispose(); this.fin.dispose(); this.grit.dispose(); this.shade.dispose(); this.shades.dispose(); this.grain.dispose(); this.quad.geometry.dispose(); }
}
