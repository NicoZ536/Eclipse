import * as THREE from 'three';
import { linked } from '../core/warm';
import { engraveUniforms } from '../style/engraving';
import type { Steps } from '../figures/core/tables';

/**
 * Vorabdruck des Bodens. Was am Boden unbeweglich ist (Bodenarten und ihre Übergänge, Farbe, Tonwert, Tusche, Unebenheit, Lichtsicheln), entsteht einmal je Stelle statt an jedem Bildpunkt in jedem Bild:
 * zwei Zugriffe statt sieben bis neun und rund ein Zehntel der Rechnung. Licht, Schatten, Schraffur, Wasser und Siegel bleiben am Bildpunkt.
 *
 * Gedruckt wird ein Fenster um den Blickpunkt. Die Kamera dreht sich nie, darum liegen seine Achsen an denen des Bildes: u nach rechts, v nach oben. Nach oben wird der Boden schräger und ferner, dort genügt
 * eine gröbere Lage. Beide Lagen sind im Bild überall feiner als die Bildpunkte und nie feiner als die Bodentexturen selbst (85 Texel je Meter). Sie laufen rundum (Ort modulo Breite): Beim Gehen entstehen nur
 * die neuen Streifen. Der Speicher ist fest, höchstens 26 MB. Zeichnet das Gerät gröber (kleiner Bildschirm, gesenkte Schärfe), wird auch gröber gedruckt (`STEPS`): Der Druck hat keine Verkleinerungsstufen und
 * flimmerte sonst.
 *
 * Wo der Druck nicht reicht (weiter Zoom, Filme, Hänge, Wasser, glühende Böden, Siegel der Arena), malt der Bildpunkt wie zuvor.
 */
interface Level { /** Texel quer und längs */ nu: number; nv: number; /** Texel je Meter */ du: number; dv: number; /** Mitte über dem Blickpunkt, m */ up: number }
const NEAR: Level = { nu: 2688, nv: 768, du: 85, dv: 72, up: -2.4 }, FAR: Level = { nu: 2496, nv: 480, du: 64, dv: 44, up: 7.05 };
/** Druckdichten im Verhältnis zur vollen. Voll gehört zu 884 Bildpunkten auf der kurzen Seite (67 je Meter am Helden); genommen wird die gröbste, die noch etwas feiner ist als das Bild */ const STEPS = [0.375, 0.5, 0.75, 1], FULL = 884;
export const densityFor = (shortSide: number) => STEPS.find((k) => k >= (shortSide / FULL) * 0.97) ?? 1;
/** So weit darf der Blickpunkt wandern, bevor nachgedruckt wird (m): seltener, dafür breitere Streifen, denn jeder Durchgang lädt und speichert die ganze Lage */ const DRIFT = 0.9;
/** Größtwerte der gespeicherten Kanäle */ const LIGHTEST = 1.3, TONE = 1.8, BUMP = 3;

/** Im Bodenshader: liest den Druck. Ganze Bildpunktgruppen entscheiden gleich, sonst hätten an der Grenze benachbarte Punkte keine gültigen Ableitungen */
export const PRINTED_GLSL = /* glsl */`
uniform sampler2D uNearA,uNearB,uFarA,uFarB; /* Mitte und halbe Breite, in u und v */ uniform vec4 uNear,uFar;
bool printedFloor(vec2 P,out Floor F){ vec2 g=vec2(P.x-P.y,-P.x-P.y)*.70710678; vec4 a=vec4(0.),b=a;
 if(all(lessThan(abs(g-uNear.xy),uNear.zw))){ g*=vec2(${(NEAR.du / NEAR.nu).toFixed(8)},${(NEAR.dv / NEAR.nv).toFixed(8)}); a=textureLod(uNearA,g,0.); b=textureLod(uNearB,g,0.); }
 else if(all(lessThan(abs(g-uFar.xy),uFar.zw))){ g*=vec2(${(FAR.du / FAR.nu).toFixed(8)},${(FAR.dv / FAR.nv).toFixed(8)}); a=textureLod(uFarA,g,0.); b=textureLod(uFarB,g,0.); }
 float off=b.a>.2&&vWNor.y>.87*length(vWNor)?0.:1.; F.ready=off+fwidth(off)<=0.; if(!F.ready) return false;
 F.col=a.rgb*a.rgb*${LIGHTEST.toFixed(1)}; F.tone=a.a*${TONE.toFixed(1)}; F.nd=b.xy*${(BUMP * 2).toFixed(1)}-${BUMP.toFixed(1)}; F.ink=b.z; inkDots=1.; float last=max(b.a*1.3333333-.3333333,0.); if(uFogP.w>0.) F.gloss=last; else sickle=last;
 F.S.g=vec3(0.); F.S.t=0.; F.nA=F.nB=F.nC=vec4(.5); F.edge=-9.; F.wd=-9.; F.crisp=0.; return true; }
`;
/** Das Lesen aus dem Druck filtert ein zweites Mal und nähme dünnen Fugen und Strichen etwas Kraft. Darum schärft der Druck die Bodentextur vorher: Im Mittel dämpft das Filtern eine Schwingung f um π²f²/3, eine Schärfung k hebt sie um 4π²kf², das wäre k = 1/12. Farben und Töne dahinter werden noch einmal gefiltert, mit 1/8 stimmt die Feinzeichnung im Bild. */
const CRISP = 1 / 8, READ = 'vec4 t=textureGrad(uGround,vec3(r*p,float(k)),r*dx,r*dy);';
const crisper = (head: string) => { if (!head.includes(READ)) throw new Error('Der Zugriff auf die Bodentextur hat sich geändert'); return head.replace(READ, `vec4 t=textureGrad(uGround,vec3(r*p,float(k)),r*dx,r*dy); { vec3 u=vec3(r*p,float(k)); vec2 a=r*dx,b=r*dy; t+=${CRISP.toFixed(4)}*(4.*t-textureGrad(uGround,u+vec3(a,0.),a,b)-textureGrad(uGround,u-vec3(a,0.),a,b)-textureGrad(uGround,u+vec3(b,0.),a,b)-textureGrad(uGround,u-vec3(b,0.),a,b)); t=clamp(t,0.,1.); }`); };
const own = (head: string, paint: string) => /* glsl */`precision highp float; precision highp int; precision highp sampler2DArray;
#define texture2D texture
uniform sampler2D uDetail; uniform vec2 uMapInv; uniform vec4 uDusk,uArena,uFogP; uniform vec2 uAt,uSize,uFine; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
float toneK=1.,inkK=0.,inkDots=0.,hatchK=0.,rimR=-1.;
${crisper(head)}
void main(){ vec2 g=(uAt+mod(floor(gl_FragCoord.xy)-uAt,uSize)+.5)/uFine*.70710678,P=vec2(g.x-g.y,-g.x-g.y),dx=vec2(.70710678,-.70710678)/uFine.x,dy=vec2(-.70710678)/uFine.y; vec3 wNor=vec3(0.,1.,0.),vWPos=vec3(P.x,0.,P.y); Floor F; F.gloss=0.; { ${paint} }
 /* ungültig, wo etwas Bewegliches oder am Bildpunkt Geglättetes dazukommt */ bool ok=F.wd<-1.5&&F.S.g.r+F.S.g.g+F.S.g.b<=0.&&distance(P,uArena.xy)>uArena.z*.69+.9;
 o0=vec4(sqrt(F.col/${LIGHTEST.toFixed(1)}),toneK/${TONE.toFixed(1)}); o1=vec4(F.nd/${(BUMP * 2).toFixed(1)}+.5,inkK,!ok?0.:.25+.75*(uFogP.w>0.?F.gloss:sickle)); }`;

const CAM = new THREE.Camera(), H = Math.SQRT1_2;
type Values = Record<string, THREE.IUniform>;
/** Eine Lage; die Ecke zählt in Texeln, null = leer */
class Sheet {
  readonly rt: THREE.WebGLRenderTarget; private at: [number, number] | null = null; private want: [number, number] = [Infinity, Infinity]; readonly area = { value: new THREE.Vector4(0, 0, -1, -1) };
  private readonly l: Level;
  constructor(private readonly full: Level) { const l = (this.l = { ...full }); this.rt = new THREE.WebGLRenderTarget(l.nu, l.nv, { count: 2, depthBuffer: false, generateMipmaps: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); }
  get whole() { return !!this.at; }
  /** andere Dichte: dieselben Meter, andere Texel */
  grain(k: number) { const { l, full, rt } = this; Object.assign(l, { nu: full.nu * k, nv: full.nv * k, du: full.du * k, dv: full.dv * k }); rt.setSize(l.nu, l.nv); this.want = [Infinity, Infinity]; this.forget(); }
  forget() { this.at = null; this.area.value.z = -1; }
  aim(u: number, v: number) { const { l } = this; const x = Math.round(u * l.du - l.nu / 2), y = Math.round((v + l.up) * l.dv - l.nv / 2), { want } = this; /* auch leer bleibt das Fenster, wo es war: Nach einem Kontextverlust steht so dasselbe Bild da */ if (Math.abs(x - want[0]) < DRIFT * l.du && Math.abs(y - want[1]) < DRIFT * l.dv) return; want[0] = x; want[1] = y; }
  /** Druckt, was seit dem letzten Mal neu ins Fenster kam; wahr, wenn etwas zu tun war */
  print(gl: THREE.WebGLRenderer, o: Values, draw: () => void): boolean {
    const { at, want, l, rt } = this; if (!Number.isFinite(want[0]) || (at && at[0] === want[0] && at[1] === want[1])) return false; o.uAt!.value.set(want[0], want[1]); o.uSize!.value.set(l.nu, l.nv); o.uFine!.value.set(l.du, l.dv); const du = at ? want[0] - at[0] : l.nu, dv = at ? want[1] - at[1] : l.nv;
    if (Math.abs(du) >= l.nu || Math.abs(dv) >= l.nv) { rt.scissorTest = false; gl.setRenderTarget(rt); gl.clear(true, false, false); draw(); }
    else {
      rt.scissorTest = true; const strip = (from: number, n: number, N: number, place: (s: number, k: number) => void) => { const a = ((from % N) + N) % N, first = Math.min(n, N - a); for (const [s, k] of [[a, first], [0, n - first]] as const) if (k > 0) { place(s, k); gl.setRenderTarget(rt); draw(); } };
      if (du) strip(du > 0 ? want[0] + l.nu - du : want[0], Math.abs(du), l.nu, (s, k) => rt.scissor.set(s, 0, k, l.nv)); if (dv) strip(dv > 0 ? want[1] + l.nv - dv : want[1], Math.abs(dv), l.nv, (s, k) => rt.scissor.set(0, s, l.nu, k)); rt.scissorTest = false;
    }
    this.at = [want[0], want[1]]; this.area.value.set((want[0] + l.nu / 2) / l.du, (want[1] + l.nv / 2) / l.dv, (l.nu / 2 - 1) / l.du, (l.nv / 2 - 1) / l.dv); return true;
  }
}
export class GroundPrint {
  private near = new Sheet(NEAR); private far = new Sheet(FAR); private scene = new THREE.Scene(); private quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)));
  private eye = new THREE.Vector2(); private dense = 1;
  private kind: THREE.Texture | null = null; private mat: THREE.RawShaderMaterial | null = null; private idle = false;
  /** Aus: Jeder Bildpunkt malt selbst. Zum Vergleichen, und solange ein Inhaltspaket oder der Editor an Stoffen dreht, denn davon weiß der Druck nichts */ get off() { return this.idle; } set off(v) { if (v !== this.idle) { this.idle = v; this.forget(); } }
 
  /** für den Bodenstoff; solange nichts gedruckt ist, hat das Fenster keine Breite */ readonly uniforms: Values = { uNearA: { value: this.near.rt.textures[0] }, uNearB: { value: this.near.rt.textures[1] }, uFarA: { value: this.far.rt.textures[0] }, uFarB: { value: this.far.rt.textures[1] }, uNear: this.near.area, uFar: this.far.area };
  constructor() { this.quad.frustumCulled = false; this.scene.add(this.quad); }
  /** Neue Karte: dieselben Werte wie der Bodenstoff */
  lay(values: Values, kind: THREE.Texture, head: string, paint: string) {
    this.mat ??= new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'in vec3 position; void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: own(head, paint), uniforms: { uAt: { value: new THREE.Vector2() }, uSize: { value: new THREE.Vector2() }, uFine: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
    const o = this.mat.uniforms; for (const [k, v] of Object.entries(values)) if (!(k in this.uniforms)) (o[k] ??= { value: null }).value = v.value; this.quad.material = this.mat; this.kind = kind; this.forget();
  }
  /** Diese Karte geht */ drop(kind: THREE.Texture) { if (this.kind === kind) { this.kind = null; this.forget(); } }
  /** Inhalt verloren oder überholt */ forget() { this.near.forget(); this.far.forget(); }
  /** Blickpunkt */ aim(x: number, z: number) { this.eye.set(x, z); const u = (x - z) * H, v = -(x + z) * H; this.near.aim(u, v); this.far.aim(u, v); }
  /** Shader nebenher übersetzen und einmal ganz drucken, hinter dem Ladebild */
  *ready(gl: THREE.WebGLRenderer): Steps { if (!this.mat) return; const old = gl.getRenderTarget(); gl.setRenderTarget(this.near.rt); gl.compile(this.scene, CAM); gl.setRenderTarget(old); yield* linked(gl); this.print(gl); yield; }
  /** vor jedem Bild der Spielwelt */
  print(gl: THREE.WebGLRenderer) {
    if (!this.kind || this.off) return; const { x, y } = engraveUniforms.uResolution.value, k = densityFor(Math.min(x, y)); if (k !== this.dense) { this.dense = k; for (const s of [this.near, this.far]) s.grain(k); this.aim(this.eye.x, this.eye.y); }
    const old = gl.getRenderTarget(), was = gl.autoClear, draw = () => gl.render(this.scene, CAM); gl.autoClear = false; const { near, far } = this, all = !near.whole || !far.whole; if (near.print(gl, this.mat!.uniforms, draw) && !all) { /* die andere Lage ein Bild später, so verteilt es sich */ } else far.print(gl, this.mat!.uniforms, draw); gl.autoClear = was; if (gl.getRenderTarget() !== old) gl.setRenderTarget(old);
  }
}
/** Einer für alle Karten, er ist immer gleich groß */ export const groundPrint = new GroundPrint();
