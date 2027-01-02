import * as THREE from 'three';
import { linked } from '../core/warm';
import type { Steps } from '../figures/core/tables';

/**
 * Vorabdruck des Bodens. Was am Boden unbeweglich ist (Bodenarten und ihre Übergänge, Farbe, Tonwert, Tusche, Unebenheit, Lichtsicheln), entsteht einmal je Stelle statt an jedem Bildpunkt in jedem Bild:
 * zwei Zugriffe statt sieben bis neun und rund ein Zehntel der Rechnung. Licht, Schatten, Schraffur, Wasser und Siegel bleiben am Bildpunkt.
 *
 * Gedruckt werden Kacheln rund um den Blickpunkt. Die Kamera dreht sich nie, darum liegen ihre Achsen an denen des Bildes: u nach rechts, v nach oben. Nach oben wird der Boden schräger und ferner, dort genügt
 * eine gröbere Lage. Beide Lagen sind im Bild feiner als die Bildpunkte und nie feiner als die Bodentexturen selbst (85 Texel je Meter).
 *
 * Jede Kachel ist eine Schicht einer Texturliste und entsteht immer ganz. Der Grafikchip lädt dabei nichts und speichert nur sie. Kommt beim Gehen eine Reihe neu ins Fenster, folgen ihre Kacheln über mehrere
 * Bilder (`PER_FRAME`); gelesen wird stets nur das größte lückenlose Rechteck. Der Speicher ist fest, höchstens 30 MB.
 *
 * Wo der Druck nicht reicht (fehlende Kacheln, weiter Zoom, Filme, Hänge, Wasser, glühende Böden, Siegel der Arena), malt der Bildpunkt wie zuvor.
 */
interface Level { /** Texel einer Kachel quer und längs, samt einem Texel Rand ringsum zum Filtern */ tw: number; th: number; /** Texel je Meter */ du: number; dv: number; /** was um den Blickpunkt gebraucht wird, m */ wide: number; down: number; up: number }
const NEAR: Level = { tw: 384, th: 128, du: 85, dv: 72, wide: 30.9, down: -7, up: 1.7 }, FAR: Level = { tw: 384, th: 64, du: 64, dv: 44, wide: 37.5, down: 1.6, up: 10 };
/** Kacheln je Bild, solange gespielt wird */ const PER_FRAME = 2;
/** Druckdichten im Verhältnis zur vollen. Voll gehört zu 884 Bildpunkten auf der kurzen Seite (67 je Meter am Helden); genommen wird die gröbste, die noch etwas feiner ist als das Bild: Der Druck hat keine Verkleinerungsstufen. */ const STEPS = [0.375, 0.5, 0.75, 1], FULL = 884;
/** Maß ist die Leinwand, nicht das Bildziel: Senkt der Regler die Schärfe, bleibt der Druck, wie er ist. Neu zu drucken kostete genau dann, wenn es ohnehin stockt. */
export const densityFor = (shortSide: number) => STEPS.find((k) => k >= (shortSide / FULL) * 0.97) ?? 1;
/** Größtwerte der gespeicherten Kanäle */ const LIGHTEST = 1.3, TONE = 1.8, BUMP = 3;

/** Im Bodenshader: liest den Druck. Ganze Bildpunktgruppen entscheiden gleich, sonst hätten an der Grenze benachbarte Punkte keine gültigen Ableitungen */
export const PRINTED_GLSL = /* glsl */`
uniform highp sampler2DArray uNearA,uNearB,uFarA,uFarB; /* Mitte und halbe Breite des Gedruckten, in u und v */ uniform vec4 uNear,uFar; /* Kacheln je Meter, Plätze quer und längs */ uniform vec4 uNearTile,uFarTile;
vec3 tileAt(vec2 g,vec4 t,vec2 size){ vec2 q=g*t.xy,c=floor(q),s=c-t.zw*floor(c/t.zw+.001); return vec3(((q-c)*(size-2.)+1.)/size,s.x+s.y*t.z); }
bool printedFloor(vec2 P,out Floor F){ vec2 g=vec2(P.x-P.y,-P.x-P.y)*.70710678; vec4 a=vec4(0.),b=a;
 if(all(lessThan(abs(g-uNear.xy),uNear.zw))){ vec3 q=tileAt(g,uNearTile,vec2(${NEAR.tw}.,${NEAR.th}.)); a=textureLod(uNearA,q,0.); b=textureLod(uNearB,q,0.); }
 else if(all(lessThan(abs(g-uFar.xy),uFar.zw))){ vec3 q=tileAt(g,uFarTile,vec2(${FAR.tw}.,${FAR.th}.)); a=textureLod(uFarA,q,0.); b=textureLod(uFarB,q,0.); }
 float off=b.a>.2&&vWNor.y>.87*length(vWNor)?0.:1.; off+=fwidth(off); /* zweimal: Einmal sieht ein Punkt nur den Nachbarn neben und über sich, nicht den schräg gegenüber */ F.ready=off+fwidth(off)<=0.; if(!F.ready) return false;
 F.col=a.rgb*a.rgb*${LIGHTEST.toFixed(1)}; F.tone=a.a*${TONE.toFixed(1)}; F.nd=b.xy*${(BUMP * 2).toFixed(1)}-${BUMP.toFixed(1)}; F.ink=b.z; inkDots=1.; float last=max(b.a*1.3333333-.3333333,0.); if(uFogP.w>0.) F.gloss=last; else sickle=last;
 F.S.g=vec3(0.); F.S.t=0.; F.nA=F.nB=F.nC=vec4(.5); F.edge=-9.; F.wd=-9.; F.crisp=0.; return true; }
`;
/** Das Lesen aus dem Druck filtert ein zweites Mal und nähme dünnen Fugen und Strichen etwas Kraft. Darum schärft der Druck die Bodentextur vorher: Im Mittel dämpft das Filtern eine Schwingung f um π²f²/3, eine Schärfung k hebt sie um 4π²kf², das wäre k = 1/12. Farben und Töne dahinter werden noch einmal gefiltert, mit 1/8 stimmt die Feinzeichnung im Bild. */
const CRISP = 1 / 8, READ = 'vec4 t=textureGrad(uGround,vec3(r*p,float(k)),r*dx,r*dy);';
const crisper = (head: string) => { if (!head.includes(READ)) throw new Error('Der Zugriff auf die Bodentextur hat sich geändert'); return head.replace(READ, `vec4 t=textureGrad(uGround,vec3(r*p,float(k)),r*dx,r*dy); { vec3 u=vec3(r*p,float(k)); vec2 a=r*dx,b=r*dy; t+=${CRISP.toFixed(4)}*(4.*t-textureGrad(uGround,u+vec3(a,0.),a,b)-textureGrad(uGround,u-vec3(a,0.),a,b)-textureGrad(uGround,u+vec3(b,0.),a,b)-textureGrad(uGround,u-vec3(b,0.),a,b)); t=clamp(t,0.,1.); }`); };
const own = (head: string, paint: string) => /* glsl */`precision highp float; precision highp int; precision highp sampler2DArray;
#define texture2D texture
uniform sampler2D uDetail; uniform vec2 uMapInv; uniform vec4 uDusk,uArena,uFogP; uniform vec2 uAt,uFine; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
float toneK=1.,inkK=0.,inkDots=0.,hatchK=0.,rimR=-1.;
${crisper(head)}
void main(){ vec2 g=(uAt+floor(gl_FragCoord.xy)-.5)/uFine*.70710678,P=vec2(g.x-g.y,-g.x-g.y),dx=vec2(.70710678,-.70710678)/uFine.x,dy=vec2(-.70710678)/uFine.y; vec3 wNor=vec3(0.,1.,0.),vWPos=vec3(P.x,0.,P.y); Floor F; F.gloss=0.; { ${paint} }
 /* ungültig, wo etwas Bewegliches oder am Bildpunkt Geglättetes dazukommt */ bool ok=F.wd<-1.5&&F.S.g.r+F.S.g.g+F.S.g.b<=0.&&distance(P,uArena.xy)>uArena.z*.69+.9;
 o0=vec4(sqrt(F.col/${LIGHTEST.toFixed(1)}),toneK/${TONE.toFixed(1)}); o1=vec4(F.nd/${(BUMP * 2).toFixed(1)}+.5,inkK,!ok?0.:.25+.75*(uFogP.w>0.?F.gloss:sickle)); }`;

const CAM = new THREE.Camera(), H = Math.SQRT1_2;
type Values = Record<string, THREE.IUniform>;
interface Tile { u: number; v: number }
/** Eine Lage. Fenster und Plätze zählen in Kacheln; eine Kachel liegt auf dem Platz (u mod nu, v mod nv), beim Gehen überschreibt also die neue Reihe die verlassene. */
class Sheet {
  rt!: THREE.WebGLArrayRenderTarget; /** Plätze quer und längs */ private nu = 1; private nv = 1; /** Maße einer Kachel, m */ private mu = 1; private mv = 1; private k = 0;
  /** Fenster, unterste linke Kachel */ private u0 = NaN; private v0 = NaN; private eye = { u: 0, v: 0 }; /** was auf jedem Platz liegt */ private held: (Tile | null)[] = []; /** im Fenster noch nicht gedruckt, das Wichtigste zuletzt */ private open: Tile[] = [];
  readonly area = { value: new THREE.Vector4(0, 0, -1, -1) }; readonly grid = { value: new THREE.Vector4(1, 1, 1, 1) }; readonly a = { value: null as THREE.Texture | null }; readonly b = { value: null as THREE.Texture | null };
  constructor(private readonly l: Level) { this.grain(1); }
  get missing() { return this.open.length; }
  /** Dichte setzen: dieselbe Kachel deckt dann mehr oder weniger Boden */
  grain(k: number) {
    if (k === this.k) return; this.k = k; const { l } = this; this.mu = (l.tw - 2) / (l.du * k); this.mv = (l.th - 2) / (l.dv * k); this.nu = Math.ceil(l.wide / this.mu) + 1; this.nv = Math.ceil((l.up - l.down) / this.mv) + 1; this.rt?.dispose();
    const o = { count: 2, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter } as const, rt = (this.rt = new THREE.WebGLArrayRenderTarget(l.tw, l.th, this.nu * this.nv, o)); /* Three.js legt nur den ersten Anhang als Liste an */ const second = rt.texture.clone() as THREE.DataArrayTexture; (second as { isRenderTargetTexture: boolean }).isRenderTargetTexture = true; rt.textures[1] = second;
    this.a.value = rt.texture; this.b.value = second; this.grid.value.set(1 / this.mu, 1 / this.mv, this.nu, this.nv); this.u0 = this.v0 = NaN; this.held = Array.from({ length: this.nu * this.nv }, () => null); this.open = []; this.frame();
  }
  /** Inhalt verloren: Das Fenster bleibt, wo es ist, damit danach dasselbe Bild dasteht */ forget() { this.held.fill(null); this.list(); }
  private slot(t: Tile) { const { nu, nv } = this; return (((t.u % nu) + nu) % nu) + (((t.v % nv) + nv) % nv) * nu; }
  private has(u: number, v: number) { const h = this.held[this.slot({ u, v })]; return !!h && h.u === u && h.v === v; }
  /** Das Fenster rückt erst nach, wenn sonst etwas vom Gebrauchten fehlte: Hin und Her an einer Kachelgrenze druckt nichts doppelt */
  aim(u: number, v: number) {
    const { l, mu, mv, nu, nv } = this, move = (at: number, lo: number, hi: number, m: number, n: number) => (at * m <= lo && (at + n) * m >= hi ? at : hi > (at + n) * m && lo >= at * m ? Math.ceil(hi / m) - n : Math.floor(lo / m)); this.eye.u = u; this.eye.v = v + (l.down + l.up) / 2;
    const a = move(this.u0, u - l.wide / 2, u + l.wide / 2, mu, nu), b = move(this.v0, v + l.down, v + l.up, mv, nv); if (a === this.u0 && b === this.v0) return; this.u0 = a; this.v0 = b; this.list();
  }
  private list() {
    const { u0, v0, nu, nv, mu, mv, eye } = this; this.open = []; if (Number.isNaN(u0)) { this.frame(); return; } for (let v = v0; v < v0 + nv; v++) for (let u = u0; u < u0 + nu; u++) if (!this.has(u, v)) this.open.push({ u, v });
    const far = (t: Tile) => Math.max(Math.abs((t.u + 0.5) * mu - eye.u) / nu / mu, Math.abs((t.v + 0.5) * mv - eye.v) / nv / mv); this.open.sort((x, y) => far(y) - far(x)); this.frame();
  }
  /** Größtes lückenloses Rechteck: Für jede Lücke fällt die Seite weg, die am wenigsten kostet */
  private frame() {
    const { u0, v0, mu, mv } = this; let a = u0, b = v0, c = u0 + this.nu, d = v0 + this.nv; if (Number.isNaN(u0)) { this.area.value.set(0, 0, -1, -1); return; }
    for (let i = this.open.length - 1; i >= 0; i--) { const t = this.open[i]!; if (t.u < a || t.u >= c || t.v < b || t.v >= d) continue; const keep = [(c - t.u - 1) * (d - b), (t.u - a) * (d - b), (c - a) * (d - t.v - 1), (c - a) * (t.v - b)], best = keep.indexOf(Math.max(...keep)); if (best === 0) a = t.u + 1; else if (best === 1) c = t.u; else if (best === 2) b = t.v + 1; else d = t.v; }
    if (c <= a || d <= b) this.area.value.set(0, 0, -1, -1); else this.area.value.set(((a + c) / 2) * mu, ((b + d) / 2) * mv, ((c - a) / 2) * mu - 0.002, ((d - b) / 2) * mv - 0.002); /* ein Hauch enger: Gerundet fiele der Rand sonst auf die nächste Kachel */
  }
  /** Druckt bis zu `n` fehlende Kacheln, die nächsten zuerst; liefert ihre Zahl */
  print(gl: THREE.WebGLRenderer, o: Values, draw: () => void, n: number): number {
    const { l, k, rt } = this; let done = 0; for (; done < n && this.open.length; done++) { const t = this.open.pop()!, at = this.slot(t); o.uAt!.value.set(t.u * (l.tw - 2), t.v * (l.th - 2)); o.uFine!.value.set(l.du * k, l.dv * k); gl.setRenderTarget(rt, at); gl.clear(true, false, false); /* sonst lüde der Chip erst den alten Inhalt */ draw(); this.held[at] = t; } if (done) this.frame(); return done;
  }
}
export class GroundPrint {
  private near = new Sheet(NEAR); private far = new Sheet(FAR); private scene = new THREE.Scene(); private quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)));
  private eye = new THREE.Vector2(NaN, NaN); private kind: THREE.Texture | null = null; private mat: THREE.RawShaderMaterial | null = null; private idle = false;
  /** Aus: Jeder Bildpunkt malt selbst. Zum Vergleichen, und solange ein Inhaltspaket oder der Editor an Stoffen dreht, denn davon weiß der Druck nichts */ get off() { return this.idle; } set off(v) { if (v !== this.idle) { this.idle = v; this.forget(); } }
  /** So viele Kacheln fehlen noch im Fenster */ get missing() { return this.near.missing + this.far.missing; }
  /** für den Bodenstoff; solange nichts gedruckt ist, hat das Fenster keine Breite */ readonly uniforms: Values = { uNearA: this.near.a, uNearB: this.near.b, uFarA: this.far.a, uFarB: this.far.b, uNear: this.near.area, uFar: this.far.area, uNearTile: this.near.grid, uFarTile: this.far.grid };
  constructor() { this.quad.frustumCulled = false; this.scene.add(this.quad); }
  /** Neue Karte: dieselben Werte wie der Bodenstoff */
  lay(values: Values, kind: THREE.Texture, head: string, paint: string) {
    this.mat ??= new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'in vec3 position; void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: own(head, paint), uniforms: { uAt: { value: new THREE.Vector2() }, uFine: { value: new THREE.Vector2() } }, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
    const o = this.mat.uniforms; for (const [k, v] of Object.entries(values)) if (!(k in this.uniforms)) (o[k] ??= { value: null }).value = v.value; this.quad.material = this.mat; this.kind = kind; this.forget();
  }
  /** Diese Karte geht */ drop(kind: THREE.Texture) { if (this.kind === kind) { this.kind = null; this.forget(); } }
  /** Inhalt verloren oder überholt */ forget() { this.near.forget(); this.far.forget(); }
  /** Blickpunkt */ aim(x: number, z: number) { this.eye.set(x, z); const u = (x - z) * H, v = -(x + z) * H; this.near.aim(u, v); this.far.aim(u, v); }
  /** Shader nebenher übersetzen und alles drucken, hinter dem Ladebild */
  *ready(gl: THREE.WebGLRenderer): Steps { if (!this.mat) return; const old = gl.getRenderTarget(); gl.setRenderTarget(this.near.rt); gl.compile(this.scene, CAM); gl.setRenderTarget(old); yield* linked(gl); while (this.print(gl, 16)) yield; }
  /** Vor jedem Bild der Spielwelt: druckt höchstens `n` Kacheln, wahr solange etwas zu tun war */
  print(gl: THREE.WebGLRenderer, n = PER_FRAME): boolean {
    if (!this.kind || this.idle || Number.isNaN(this.eye.x)) return false; const { near, far, eye } = this, k = densityFor(Math.min(gl.domElement.width, gl.domElement.height)); near.grain(k); far.grain(k); this.aim(eye.x, eye.y); if (!this.missing) return false;
    const old = gl.getRenderTarget(), was = gl.autoClear, draw = () => gl.render(this.scene, CAM), o = this.mat!.uniforms; gl.autoClear = false; /* bei Gleichstand zuerst die Lage, der mehr fehlt: Keine hängt so lange hinterher */ const order = far.missing > near.missing ? [far, near] : [near, far]; for (const s of order) n -= s.print(gl, o, draw, n); gl.autoClear = was; gl.setRenderTarget(old); return true;
  }
}
/** Einer für alle Karten, er ist immer gleich groß */ export const groundPrint = new GroundPrint();
