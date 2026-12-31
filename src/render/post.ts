import * as THREE from 'three';
import { engraveUniforms } from './style/engraving';
import { SIGHT_MAX, type WorldUniforms } from './core/world';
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
const FINAL = `varying vec2 vUv; uniform sampler2D tex,bloom; uniform float bloomK,sat,vig,danger,flashK; uniform vec3 lo,hi,flash,rim; uniform vec4 shock; uniform sampler2D depth; uniform vec2 px; uniform vec4 clip; uniform vec3 ink; uniform float edgeK; uniform float stand; uniform vec2 span,frame;
uniform vec4 uWinA[${SIGHT_MAX}],uWinB[${SIGHT_MAX}]; uniform vec2 tan2; uniform sampler2D grain;
/* Rohtiefe wächst mit der Entfernung: das Fernste mehrerer Punkte findet sich vor dem Umrechnen. Feste Stufe, damit in Verzweigungen keine Ableitung nötig ist */
float dz(vec2 u){ return textureLod(depth,u,0.).r; } float lin(float d){ return clip.x*clip.y/(clip.y-d*(clip.y-clip.x)); } float lz(vec2 u){ return lin(dz(u)); }
/* die vier Nachbarn rechts, links, oben, unten; bend = Knick der Fläche dazwischen */ vec4 dz4(vec2 u,vec2 r){ return vec4(dz(u+vec2(r.x,0.)),dz(u-vec2(r.x,0.)),dz(u+vec2(0.,r.y)),dz(u-vec2(0.,r.y))); } vec4 lin4(vec4 d){ return clip.x*clip.y/(clip.y-d*(clip.y-clip.x)); } float bend(vec4 n,float z){ return max(abs(n.x+n.y-2.*z),abs(n.z+n.w-2.*z)); }
/* Sichtfenster: Das Weltmaterial kennzeichnet seine stehen gebliebenen Stichlinien im Alpha (über 1). Sie bekommen keine Kontur, alles andere im Fenster behält sie. */
bool inSight(vec2 u){ vec2 t=(u*2.-1.)*tan2; for(int i=0;i<${SIGHT_MAX};i++){ if(uWinB[i].w<=0.) break; if(length((t-uWinA[i].xy)*uWinA[i].zw)<1.25) return true; } return false; }
/* bis etwa 4 reichen aufgehellte Stellen unter additiven Effekten, darüber beginnt die Kennung */ float tag(float a){ return clamp(max((a-4.)*.5,(1.-a)*60.),0.,1.); }
/* Rauch und Funken (Kennung 64 im Alpha) tragen nirgends eine Kontur: Sie sind nur wenige Bildpunkte groß, die Linie würde sie zudecken */ float air(vec2 u){ return clamp((texture2D(tex,u).a-10.)*.25,0.,1.); }
void main(){ vec2 uv=vUv; if(shock.w>0.){ vec2 d=(uv-shock.xy)*span; float r=length(d); float w=smoothstep(.09,0.,abs(r-shock.z))*smoothstep(.03,.14,r); uv-=normalize(d+1e-5)*min(w*shock.w*.02,r*.4)/span; }
 vec4 s0=texture2D(tex,uv); vec3 bl=texture2D(bloom,uv).rgb,c=s0.rgb+bl*bloomK; float z=edgeK>0.?lz(uv):clip.w;
 /* Stärke der Kontur ohne Sichtfenster: in der Ferne, im Rauch und im Gleißen ist sie ausgeblendet, dort entfällt das Suchen */
 float open=clamp((s0.a-10.)*.25,0.,1.),far=(1.-smoothstep(clip.z,clip.w,z))*(1.-smoothstep(.5,1.6,max(bl.r,max(bl.g,bl.b))));
 if(far*(1.-open)>0.){ vec4 n=lin4(dz4(uv,px)),q=vec4(0.); float nb=0.;
  if(uWinB[0].w>0.&&inSight(uv)){ open=max(open,tag(s0.a)); q=vec4(tag(texture2D(tex,uv+vec2(px.x,0.)).a),tag(texture2D(tex,uv-vec2(px.x,0.)).a),tag(texture2D(tex,uv+vec2(0.,px.y)).a),tag(texture2D(tex,uv-vec2(0.,px.y)).a)); n=mix(n,vec4(z),q); nb=max(max(q.x,q.y),max(q.z,q.w)); }
  float lap=bend(n,z)*stand; if(lap>.006*z&&open<1.){ n=mix(n,vec4(z),vec4(air(uv+vec2(px.x,0.)),air(uv-vec2(px.x,0.)),air(uv+vec2(0.,px.y)),air(uv-vec2(0.,px.y)))); lap=bend(n,z)*stand; }
  float ed=smoothstep(.006,.022,lap/z),gold=0.,free=1.-nb;
  if(ed<1.&&free>0.){ /* auf der vollen Linie ändern Sprung und Goldrand nichts mehr */ vec4 w=dz4(uv,px*2.); ed=max(ed,smoothstep(.9,1.6,lin(max(max(w.x,w.y),max(w.z,w.w)))-z)*free);
   float sun=ed<1.?lz(uv+vec2(-1.,1.)*px*2.6)-z:0.; if(sun>.36) /* darunter bleibt der Goldrand auch mit dem zweiten Punkt leer */ gold=smoothstep(.45,.8,min(sun,lz(uv+vec2(-1.,1.)*px*4.4)-z)+.25*sun)*(1.-ed)*free; }
  float k=(1.-open)*far; c=mix(c,rim,gold*k*.8); c=mix(c,ink,ed*k*edgeK); }
 if(flashK>0.) c+=flash*flashK*smoothstep(.2,.95,length(vUv-.5)*1.4); /* Blitz nur vom Rand her: Figuren und Warnflächen bleiben lesbar */ gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 vec3 g=gl_FragColor.rgb; float l=dot(g,vec3(.25,.6,.15)); g=mix(vec3(l),g,sat); g=g*mix(vec3(1.),hi,smoothstep(.25,.95,l))+lo*(1.-smoothstep(0.,.5,l))*.32; g=mix(g,g*g*(3.-2.*g),.22);
 vec2 q=(vUv-.5)*frame; float v=smoothstep(.42,1.,length(q)*1.12); g*=1.-v*vig; g=mix(g,g*vec3(.62,.5,.78),v*danger*.6);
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
  private rt: THREE.WebGLRenderTarget; /** Leuchthof: verkleinerte Stufen und, von klein nach groß aufsummiert, dieselben Größen noch einmal */ private mips: THREE.WebGLRenderTarget[] = []; private sums: THREE.WebGLRenderTarget[] = []; private scene = new THREE.Scene(); private cam = new THREE.Camera(); private quad: THREE.Mesh; private down: THREE.ShaderMaterial; private up: THREE.ShaderMaterial; private fin: THREE.ShaderMaterial; private grit: THREE.ShaderMaterial; /** Papierkorn in der Größe der Leinwand, ein Byte je Bildpunkt */ private grain = new THREE.WebGLRenderTarget(4, 4, { format: THREE.RedFormat, depthBuffer: false, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); private stale = true;
  /** nur Grafikprobe (trial.ts): Leuchthof auslassen */ plain = false; private flashT = 0; private flashD = 1; private flashS = 0; private shockT = 9; private shockS = 0;
  /** thin = Leuchthof im sparsamen Gleitkommaformat, siehe thinFloat */
  constructor(samples: number, private bloom: boolean, thin: boolean, world: Pick<WorldUniforms, 'uWinA' | 'uWinB'>) {
    const o = { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.rt = new THREE.WebGLRenderTarget(4, 4, { ...o, depthBuffer: true, stencilBuffer: true, resolveStencilBuffer: false, storeMultisampledDepthBuffer: false, storeMultisampledStencilBuffer: false, samples }); /* Stencil: Kontur im Sichtfenster */ this.rt.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedInt248Type, undefined, undefined, undefined, undefined, undefined, undefined, THREE.DepthStencilFormat); const small = () => new THREE.WebGLRenderTarget(4, 4, thin ? { ...o, format: THREE.RGBFormat, type: THREE.UnsignedInt101111Type } : o); if (bloom) { for (let i = 0; i < 5; i++) this.mips.push(small()); for (let i = 0; i < 4; i++) this.sums.push(small()); }
    const M = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>, toneMapped = false) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped, blending: THREE.NoBlending });
    this.down = M(store(thin) + DOWN, { tex: { value: null }, px: { value: new THREE.Vector2() }, first: { value: 0 } }); this.up = M(store(thin) + UP, { tex: { value: null }, base: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 0.9 } });
    this.fin = M(FINAL, { tex: { value: null }, bloom: { value: null }, bloomK: { value: 0.42 }, sat: { value: 1 }, vig: { value: 0.34 }, danger: { value: 0 }, flashK: { value: 0 }, lo: { value: new THREE.Color() }, hi: { value: new THREE.Color(1, 1, 1) }, flash: { value: new THREE.Color() }, rim: { value: new THREE.Color(1, 0.67, 0.26) }, shock: { value: new THREE.Vector4() }, /** so viel weiter steht die Kamera weg als quer: Schwellen der Kontur gelten im Verhältnis zum Abstand */ stand: { value: 1 }, /** Bildmaße für Druckwelle (kurze Seite = 1) und Vignette (lange Seite dunkelt) */ span: { value: new THREE.Vector2(1, 1) }, frame: { value: new THREE.Vector2(1, 1) }, depth: { value: null }, px: { value: new THREE.Vector2() }, clip: { value: new THREE.Vector4(1, 160, ...FADE) }, ink: engraveUniforms.uInk, edgeK: { value: 0.9 }, uWinA: world.uWinA, uWinB: world.uWinB, tan2: { value: new THREE.Vector2() }, grain: { value: this.grain.texture } }, true); this.grit = M(GRAIN, {});
    this.quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), this.fin); this.quad.frustumCulled = false; this.quad.matrixAutoUpdate = false; this.quad.onBeforeRender = (gl) => { if (this.stale) this.press(gl as THREE.WebGLRenderer); if (bloom && !this.plain) this.glow(gl as THREE.WebGLRenderer); gl.state.buffers.color.setMask(true); gl.clear(true, false, false); /* Das Schlussbild deckt alles; ungelöscht lüde der Chip erst den alten Inhalt der Leinwand */ }; this.scene.add(this.quad);
  }
  /** Auch nach einem Kontextverlust gerufen: Dann ist das Papierkorn verloren */ setSize(w: number, h: number) { this.stale = true; this.rt.setSize(w, h); for (const l of [this.mips, this.sums]) l.forEach((m, i) => m.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1)))); const u = this.fin.uniforms, asp = w / h, long = Math.min(Math.max(asp, 1 / asp), 1.8) / 1.6, tall = asp < 1; u.span!.value.set(Math.max(1, asp), Math.max(1, 1 / asp)); u.frame!.value.set(tall ? 1 : long, tall ? long : 1); const k = inkWidth(w, h); u.px!.value.set(k / w, k / h); }
  /** Papierkorn drucken; die Leinwand kann größer sein als das Bildziel */
  private press(gl: THREE.WebGLRenderer) { const c = gl.domElement, { grain, quad } = this; this.stale = false; grain.setSize(c.width, c.height); gl.setRenderTarget(grain); gl.clear(true, false, false); gl.renderBufferDirect(this.cam, null as never, quad.geometry, this.grit, quad, null as never); gl.setRenderTarget(null); }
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
    u.tex!.value = this.rt.texture; u.depth!.value = this.rt.depthTexture; const pc = cam as THREE.PerspectiveCamera; if (pc.isPerspectiveCamera) { u.clip!.value.x = pc.near; u.clip!.value.y = pc.far; u.clip!.value.z = FADE[0] * stand; u.clip!.value.w = FADE[1] * stand; u.stand!.value = stand; const h = Math.tan((pc.fov * Math.PI) / 360); u.tan2!.value.set(h * pc.aspect, h); } u.bloom!.value = this.sums[0]?.texture ?? BLACK;
    gl.autoClear = false; gl.setRenderTarget(null); gl.render(this.scene, this.cam); /* rechnet zuerst den Leuchthof, siehe glow */ gl.autoClear = ac; return { calls: calls + 10, tris };
  }
  /** Ziel der Szene: Proben müssen in dasselbe Format zeichnen */ get target() { return this.rt; }
  /** Shader mit den Parametern des Szenenziels übersetzen */ warm(gl: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera, /** nur diesen Teil der Szene */ part: THREE.Object3D = scene) { gl.setRenderTarget(this.rt); gl.compile(part, cam, part === scene ? null : scene); gl.setRenderTarget(null); }
  /** Eigene Shader übersetzen und einmal binden, ohne zu zeichnen: nach einem Kontextverlust, sonst täte es das erste Bild */
  *prime(gl: THREE.WebGLRenderer): Steps {
    const { quad, scene, cam } = this, own = quad.material; try { for (const [m, to] of [[this.grit, this.grain], ...(this.bloom ? [[this.down, this.mips[0]!], [this.up, this.mips[0]!]] : []), [this.fin, null]] as [THREE.ShaderMaterial, THREE.WebGLRenderTarget | null][]) { quad.material = m; gl.setRenderTarget(to); gl.compile(scene, cam); } } finally { quad.material = own; gl.setRenderTarget(null); }
    yield* linked(gl);
  }
  dispose() { this.rt.dispose(); for (const m of [...this.mips, ...this.sums]) m.dispose(); this.down.dispose(); this.up.dispose(); this.fin.dispose(); this.grit.dispose(); this.grain.dispose(); this.quad.geometry.dispose(); }
}
