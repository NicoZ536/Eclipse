/** Gemeinsame Zeichenwerkzeuge für Warnflächen, Zonen, Geschosse und Beute: GLSL-Bausteine, instanzierte Netze, Modellstapel. */
import * as THREE from 'three';
import { ELEMENTS, type Element } from '../../contracts/ids';
import type { Shape } from '../../contracts/sim';
import { lin } from '../core/colors';
import { frontPacked } from '../core/context';
import { writeList } from '../core/drawRuns';
import { uploadBatch, uploadEarly } from '../core/uploads';
import { worldMaterial } from '../core/world';
import { worldView } from '../core/size';
import { addGrades, gradeOf, stageInfo, stagePlan, type Stage, type StageInfo } from '../geo/stages';
import { ENGRAVE_GLSL, engraveUniforms } from '../style/engraving';
import { ELEM } from './palette';
import type { FxCtx } from './types';

/** Farbtabelle: erst die Elemente, danach Sonderfarben. Je Eintrag Kern, Hauptfarbe, Tiefe. */
const EXTRA = {
  heal: ['#fff3bf', '#86dc6a', '#2f5a2c'], eclipse: ['#f2dcff', '#a23cff', '#1c0736'], dust: ['#efe0ba', '#b9a47c', '#4e4030'], grit: ['#e2dcd6', '#9b9399', '#3f3947'], gloom: ['#8a63c8', '#4a2f78', '#1c1230'], smoke: ['#f1e6cf', '#9aa2b4', '#3b4156'],
  water: ['#eafaff', '#4aa6da', '#123a5c'], ward: ['#fff2cc', '#7fb8ff', '#26407c'], gold: ['#fff4c8', '#ffc24a', '#7a4a12'], blood: ['#ffd9c8', '#ff3a34', '#5c0a12'], /** Schnee: Licht, Körper, blauvioletter Schatten */ snow: ['#f4f9ff', '#bccbe6', '#5a66a0'], /** Ruß: fast schwarz, damit er sich von Schattenmagie unterscheidet */ soot: ['#8f8898', '#4b4654', '#17131f'],
  /** Schlafmittel: fahles Flieder, damit es sich von der grünen Medizin abhebt */ ether: ['#f0e8f6', '#b9a9c8', '#4a3d5c'], /** Rost der Ketten */ rust: ['#e6bf98', '#a87050', '#40241c'],
  /** Wüste: Turmlicht, Sand, Lampenöl */ light: ['#fff3cc', '#ffc561', '#8a5318'], sand: ['#f6e6c0', '#d2b27e', '#6a5040'], oil: ['#8a7aa8', '#2e2640', '#0c0a16'],
  /** Land im Morgen: Leinen, Vorhang, schwarzes Wachs, Stroh, Messing, Kummer (fahles Schneeblau). Mehr als 32 Reihen fasst der Schweif der Geschosse nicht */ linen: ['#fbf5e6', '#cdbfa2', '#6f7690'], plum: ['#c79ad6', '#5b3368', '#1a0c22'], wax: ['#cfb0da', '#4a3054', '#120a16'], straw: ['#fff0b4', '#d9ab4c', '#6a4718'], brass: ['#fff0c0', '#d9a441', '#5a3c14'], sorrow: ['#f0f6ff', '#9db4d8', '#3c4f7e'],
} as const;
export type Pal = Element | keyof typeof EXTRA;
const PAL_KEYS: Pal[] = [...ELEMENTS, ...(Object.keys(EXTRA) as (keyof typeof EXTRA)[])], PAL_INDEX = new Map(PAL_KEYS.map((k, i) => [k, i]));
export const palIndex = (p: Pal) => PAL_INDEX.get(p) ?? 0;
const PAL_HEX = new Map(PAL_KEYS.map((k): [Pal, readonly [string, string, string]] => { const e = ELEM[k as Element]; return [k, e ? [e.core, e.main, e.dark] : EXTRA[k as keyof typeof EXTRA]]; }));
export const palHex = (p: Pal): readonly [string, string, string] => PAL_HEX.get(p)!;
/* flach: eine Liste von Farben packte Three.js bei jedem Programmwechsel neu um */ const palette = new Float32Array(PAL_KEYS.flatMap((k) => palHex(k).flatMap((h) => lin(h).toArray())));

/** Uniforms eigener Effektshader. `time` läuft mit der Darstellung. */
export function zoneUniforms(ctx: FxCtx, time: THREE.IUniform): Record<string, THREE.IUniform> {
  return { uFxT: time, uHero: ctx.u.uHero, uDetail: { value: ctx.tex.detail.texture }, uPal: { value: palette }, uInk: engraveUniforms.uInk, uPaper: engraveUniforms.uPaper, uLinePx: engraveUniforms.uLinePx, uResolution: engraveUniforms.uResolution };
}

/** Fragmentbausteine. `L` sammelt vormultiplizierte Deckung; gPx = Meter je Bildpunkt, gR = Kehrwert der weichen Kante: Alle Züge teilen sich diese eine Division. */
export const DRAW_GLSL = /* glsl */`
uniform float uFxT,uLinePx; uniform sampler2D uDetail; uniform vec3 uPal[${PAL_KEYS.length * 3}]; uniform vec3 uInk,uPaper;
${ENGRAVE_GLSL}
#define TAU 6.2831853
vec4 L=vec4(0.); float gPx=.01,gR=83.333333;
vec3 pal(float i,int k){ return uPal[int(i+.5)*3+k]; }
void lay(vec3 c,float a){ a=clamp(a,0.,1.); L=vec4(c*a+L.rgb*(1.-a),a+L.a*(1.-a)); }
float h1(float n){ return fract(sin(n*91.3458)*47453.5453); }
float h2(vec2 p){ p=fract(p*vec2(.1031,.11369)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.y*7.3); }
float nz(vec2 p){ return clamp((texture2D(uDetail,p).a-.5)*2.1+.5,0.,1.); }
void metric(vec2 p){ vec2 a=dFdx(p),b=dFdy(p); gPx=sqrt(max(max(dot(a,a),dot(b,b)),1e-12))*uLinePx/4.6; gR=.8333333/gPx; }
// Strich mit Halbbreite w (Meter), nie dünner als ein halber Bildpunkt
float ln(float d,float w){ return engS((max(w,gPx*.55)-abs(d))*gR+.5); }
float inside(float d){ return engS(.5-d*gR); }
// Höhenlinie bei fract(x)=.5, Halbbreite w als Anteil einer Periode
float iso(float x,float fw,float w){ return engS((max(w,fw*.6)-abs(fract(x)-.5))*(.7142857/max(fw,1e-6))+.5); }
float iso(float x,float w){ return iso(x,fwidth(x),w); }
float pol(vec2 p){ return atan(p.x,p.y)/TAU; }
// Speichenabstand in Metern zur nächsten von n Speichen; a = Winkel, r = Abstand
float spoke(float a,float r,float n,float ph){ return abs(fract(a*n+ph)-.5)/n*TAU*r; }
float spoke(vec2 p,float n,float ph){ return spoke(pol(p),length(p),n,ph); }
float seg(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,e=b-a; return length(q-e*clamp(dot(q,e)/dot(e,e),0.,1.)); }
vec2 gridP(float h){ return vec2(floor(h*3.)-1.,floor(fract(h*3.)*3.)-1.)*vec2(.5,.8); }
// Rune aus vier Strichen, u in -1..1; liefert Abstand
float glyph(vec2 u,float id){ float s=h1(id)*.8-.4; float d=seg(u,vec2(s,-.85),vec2(s,.85)); for(int i=0;i<3;i++){ float k=id*3.1+float(i)*7.7; vec2 a=gridP(h1(k)),b=gridP(h1(k+2.3)); d=min(d,seg(u,a,b+vec2(.001,.002))); } return d; }
// Band aus n Runen auf Radius R mit Höhe s; w = Winkel, r = Abstand
float runes(float w,float r,float R,float s,float n,float ph,float seed){ float a=w*n+ph, id=floor(a); vec2 u=vec2((fract(a)-.5)/n*TAU*R/(s*.62),(r-R)/s); if(abs(u.x)>1.15||abs(u.y)>1.1) return 0.; return ln(glyph(u,mod(id,n)+seed)*s,s*.07); }
float runes(vec2 p,float R,float s,float n,float ph,float seed){ return runes(pol(p),length(p),R,s,n,ph,seed); }
void outFx(){ if(L.a<.003&&dot(L.rgb,vec3(1.))<.003) discard; float a=clamp(L.a,0.,1.);
#ifdef TONE_MAPPING
 gl_FragColor=vec4(L.rgb/max(a,.001),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor=vec4(gl_FragColor.rgb*a,a);
#else /* ins Bildziel der Nachbearbeitung: Die Farbe bleibt, wie sie ist */
 gl_FragColor=vec4(L.rgb*min(1.,a*1000.),a);
#endif
}
`;
/** Tiefe zur Kamera gezogen: liegt über Bodenwellen und Gras, bleibt aber hinter Wänden. */
export const PULL_GLSL = /* glsl */`
vec4 fxPull(vec3 w,float pull){ vec4 mv=viewMatrix*vec4(w,1.),g=projectionMatrix*mv,z=projectionMatrix*vec4(mv.xy,mv.z+pull,1.); /* hinter der Kamera gäbe es keine Tiefe zum Ziehen: Lange Bahnen verlören sonst halbe Dreiecke */ if(z.w>.05) g.z=z.z/z.w*g.w; return g; }
`;

/** Ecken eines Bandes um die Form: position = (laufende Nummer 0..AREA_N, innen 0 / außen 1). Wohin eine Ecke gehört, entscheidet der Eckpunkt nach der Form. */
export const AREA_N = 24;
export function bandGeometry(n: number): THREE.BufferGeometry {
  const p: number[] = [], ix: number[] = []; for (let i = 0; i <= n; i++) p.push(i, 0, 0, i, 1, 0); for (let i = 0; i < n; i++) { const a = i * 2; ix.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g;
}
/**
 * Bodenform: iPos = xyz+rot, iShp = Art,a,b,c. vP = Ort in Metern (x quer, y nach vorn). Das Netz umschließt nur die Form samt Rand, nicht das ganze Rechteck:
 * m = Rand nach außen, h = so tief reicht die Zeichnung von der Kante nach innen (1e3 = bis zur Mitte). Beides setzt `edge`; was wegfällt, war leer.
 */
export const areaVert = (edge: string, /** eigene Werte je Fläche: Vereinbarung und Zuweisung */ head = '', body = '') => PULL_GLSL + head + /* glsl */`
attribute vec4 iPos,iShp,iSt,iEx; varying vec2 vP; flat varying vec4 vShp,vSt,vEx,vPos,vMid; flat varying vec2 vDir;
void main(){ int k=int(iShp.x+.5); float m=.42,h=1e3,i=position.x,r=iShp.y; bool rim=position.y>.5; ${edge}
 if(k==2){ float q=mod(floor(i*${(4 / AREA_N).toFixed(6)}+.001),4.); vec2 b=vec2(iShp.z,r)*.5; vP=vec2(0.,iShp.w+b.y)+vec2(q==1.||q==2.?1.:-1.,q>1.?1.:-1.)*(rim?b+m:max(b-h,0.)); }
 else if(k==1&&iShp.z<1.55){ // Fächer um die Spitze: Bogen, seitlicher Saum, Rückseite des kleinen Kreises um die Spitze
  float t=i-${(AREA_N / 2).toFixed(1)},g=abs(t),a=iShp.z,M=.4+m; vec2 c=vec2(sin(a),cos(a)),n=vec2(c.y,-c.x),p; if(g<8.5){ float w=a*g*.125; p=vec2(sin(w),cos(w))*(r+m)/cos(a*.0625); } else if(g<9.5) p=c*(r+m)+n*m; else if(g<10.5) p=n*M+c*M*.5; else if(g<11.5) p=vec2(M*(1.-c.x)/c.y,-M); else p=vec2(0.,-M); vP=rim?vec2(t<0.?-p.x:p.x,p.y):vec2(0.); }
 else { float w=i*${((Math.PI * 2) / AREA_N).toFixed(6)}; vP=vec2(0.,k==0?iShp.z:0.)+vec2(sin(w),cos(w))*(rim?(r+m)*${(1 / Math.cos(Math.PI / AREA_N) + 1e-4).toFixed(6)}:max(0.,k==3?iShp.z-m:r-h)); }
 vShp=iShp; vSt=iSt; vEx=iEx; vPos=iPos; vDir=vec2(sin(iShp.z),cos(iShp.z)); vMid=k==0?vec4(0.,iShp.z,r,r):k==2?vec4(0.,iShp.w+r*.5,length(iShp.yz)*.5,min(r,iShp.z)*.5):vec4(0.,0.,r,k==3?(r-iShp.z)*.5:min(r*.5,r*sin(min(iShp.z,1.57))*.6)); ${body} float s=sin(iPos.w),c=cos(iPos.w);
 gl_Position=fxPull(vec3(iPos.x+c*vP.x+s*vP.y,iPos.y,iPos.z-s*vP.x+c*vP.y),.32); }
`;
/** Abstand zur Trefferform (<0 innen), Füllkoordinate 0..1 von innen/hinten nach außen. Je Form fest und darum schon im Eckpunkt gerechnet: Mitte, Reichweite und halbe Dicke (vMid), Richtung der Fächerkante (vDir). */
export const AREA_GLSL = /* glsl */`
varying vec2 vP; flat varying vec4 vShp,vSt,vEx,vPos,vMid; flat varying vec2 vDir;
vec2 areaC(){ return vMid.xy; } float areaR(){ return vMid.z; } float areaH(){ return vMid.w; }
float areaSd(vec2 p){ int k=int(vShp.x+.5);
 if(k==0) return length(p-vMid.xy)-vShp.y;
 if(k==3){ float l=length(p); return max(l-vShp.y,vShp.z-l); }
 if(k==2){ vec2 d=abs(p-vMid.xy)-vec2(vShp.z,vShp.y)*.5; return length(max(d,0.))+min(max(d.x,d.y),0.); }
 vec2 q=vec2(abs(p.x),p.y),c=vDir; float l=length(q)-vShp.y,m=length(q-c*clamp(dot(q,c),0.,vShp.y)); return min(max(l,m*sign(c.y*q.x-c.x*q.y)),length(p)-.4); }
float areaQ(vec2 p){ int k=int(vShp.x+.5); if(k==0) return length(p-vMid.xy)/vShp.y; if(k==3) return (length(p)-vShp.z)/max(.01,vShp.y-vShp.z); if(k==2) return (p.y-vShp.w)/vShp.y; return length(p)/vShp.y; }
`;
export const areaReach = (s: Shape) => (s.k === 'rect' ? (s.offset ?? 0) + s.l : s.r + (s.k === 'circle' ? s.offset ?? 0 : 0));
/** Farben einer Fläche: einmal je Eckpunkt aus der Tabelle geholt, statt dreimal je Bildpunkt */
export const PAL_VERT = [`uniform vec2 uResolution; uniform float uLinePx; uniform vec3 uPal[${PAL_KEYS.length * 3}]; flat varying vec3 cK,cM,cD;`, 'int pi=int(iEx.y+.5)*3; cK=uPal[pi]; cM=uPal[pi+1]; cD=uPal[pi+2];'] as const;
export function writeShape(d: Float32Array, o: number, s: Shape) {
  if (s.k === 'circle') { d[o] = 0; d[o + 1] = s.r; d[o + 2] = s.offset ?? 0; d[o + 3] = 0; }
  else if (s.k === 'cone') { d[o] = 1; d[o + 1] = s.r; d[o + 2] = Math.min(3.14, s.arc / 2); d[o + 3] = 0; }
  else if (s.k === 'rect') { d[o] = 2; d[o + 1] = s.l; d[o + 2] = s.w; d[o + 3] = s.offset ?? 0; }
  else { d[o] = 3; d[o + 1] = s.r; d[o + 2] = s.inner; d[o + 3] = 0; }
}

export function drawMaterial(u: Record<string, THREE.IUniform>, vertexShader: string, fragmentShader: string, o: Partial<THREE.ShaderMaterialParameters> = {}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader: DRAW_GLSL + fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide, premultipliedAlpha: true,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, /* Ziel-Alpha gehört der Kennung des Sichtfensters */ blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, ...o });
}
/** Einheitsfläche 0..1 in x/y */
export function unitQuad(): THREE.BufferGeometry { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; }

/** Instanziertes Netz, das jedes Bild neu gefüllt wird: begin → push… → end. */
export class InstMesh {
  readonly data: Float32Array; readonly mesh: THREE.Mesh; n = 0; private buf: THREE.InstancedInterleavedBuffer; private geo = new THREE.InstancedBufferGeometry(); private stride: number; private span = { start: 0, count: 0 };
  constructor(private scene: THREE.Object3D, private base: THREE.BufferGeometry, private mat: THREE.Material, readonly cap: number, names: string[], order: number) {
    this.stride = names.length * 4; this.data = frontPacked(new Float32Array(cap * this.stride)); this.buf = new THREE.InstancedInterleavedBuffer(this.data, this.stride, 1); this.buf.setUsage(THREE.DynamicDrawUsage);
    this.geo.index = base.index; for (const k in base.attributes) this.geo.setAttribute(k, base.attributes[k]!); names.forEach((n, i) => this.geo.setAttribute(n, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4)));
    this.geo.instanceCount = 0; this.mesh = new THREE.Mesh(this.geo, mat); this.mesh.name = 'Zonen'; this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.renderOrder = order; this.mesh.visible = false; scene.add(this.mesh);
  }
  begin() { this.n = 0; }
  /** Schreibversatz des nächsten Eintrags; bei vollem Vorrat -1 */
  push(): number { return this.n < this.cap ? this.n++ * this.stride : -1; }
  end() { this.geo.instanceCount = this.n; this.mesh.visible = this.n > 0; if (!this.n) return; this.span.start = 0; this.span.count = this.n * this.stride; this.buf.updateRanges.length = 0; this.buf.updateRanges.push(this.span); this.buf.needsUpdate = true; }
  dispose() { this.scene.remove(this.mesh); this.geo.dispose(); this.base.dispose(); this.mat.dispose(); }
}

/** eigenes Tiefenmaterial, siehe figures/figure.ts */ const TINTED_DEPTH = new THREE.MeshDepthMaterial(), NO_CAM = new THREE.Camera();
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = new THREE.Vector3(), S = new THREE.Vector3(), WHITE = new THREE.Color(1, 1, 1), NONE = new THREE.Matrix4().makeScale(0, 0, 0);
/** Gestochene Modelle in einem Stapel (ein Drawcall). Leuchtende Teile nehmen die je Instanz gesetzte Farbe an. */
export class SolidBatch {
  readonly mesh: THREE.BatchedMesh; /** bis hierher darf gerade gefüllt werden: hält Plätze für wichtigere Körper frei */ limit: number; /** in diesem Bild abgewiesene Körper */ dropped = 0; private n = 0; private shown = 0; private kind: Int16Array; private tints: Float32Array; private mat: THREE.Material;
  constructor(private ctx: FxCtx, geos: THREE.BufferGeometry[], readonly cap: number, shadow = true, /** erst Platz anlegen, dann mit `grow` füllen */ later = false) {
    this.limit = cap; let nv = 0, ni = 0; for (const g of geos) { nv += g.attributes.position!.count; ni += g.index!.count; }
    this.mat = worldMaterial(ctx.u, ctx.lights.skip, { local: true, side: THREE.DoubleSide, key: 'fxTint', vhead: 'varying vec3 vTint;', vertex: 'vTint=vec3(1.);\n#ifdef USE_BATCHING_COLOR\n vTint=getBatchingColor(getIndirectIndex(gl_DrawID)).rgb;\n#endif\n', head: 'varying vec3 vTint;', fragColor: 'if(vSurf.x>.5){ alb=vCol*vTint; glowAdd=vCol*vTint*vSurf.x*1.15; }' });
    const m = (this.mesh = new THREE.BatchedMesh(cap, nv, ni, this.mat)); m.sortObjects = false; m.perObjectFrustumCulled = false; m.frustumCulled = false; m.castShadow = shadow && ctx.q.shadows; m.customDepthMaterial = TINTED_DEPTH; m.matrixAutoUpdate = false; m.visible = false;
    this.kind = new Int16Array(cap); this.tints = new Float32Array(cap * 3).fill(1); this.todo = [...geos]; if (!later) while (this.grow(Infinity)); ctx.scene.add(m);
  }
  private todo: THREE.BufferGeometry[] | null; private graded: [number, StageInfo][] = [];
  /** Nimmt höchstens `ms` lang Modelle auf; true, solange noch etwas fehlt */
  grow(ms: number): boolean {
    const { mesh: m, todo, graded } = this; if (!todo) return false; const end = performance.now() + ms; while (todo.length) { const g = todo.shift()!, id = m.addGeometry(g), info = stageInfo(g); if (info) graded.push([id, info]); g.dispose(); if (todo.length && performance.now() > end) return true; }
    for (const [id, info] of graded) this.grades.set(id, { stageInfo: info, gradeIds: addGrades(m, id, info) }); /* erst jetzt, sonst verschöben sich die Nummern der Modelle */ for (let i = 0; i < this.cap; i++) { m.addInstance(0); m.setColorAt(i, WHITE); m.setVisibleAt(i, false); } this.rest(); this.todo = null; return false;
  }
  /** Modelle mit Detailstufen (geo/stages.ts): Nummern ihrer Listen im Stapel. */ private grades = new Map<number, { stageInfo: StageInfo; gradeIds: Int32Array }>();
  /** Leer bleibt der erste Eintrag mit Größe 0 stehen: So zeichnet das Vorwärmen (warm.ts) den unsichtbaren Stapel wirklich */ private rest() { this.mesh.setMatrixAt(0, NONE); this.mesh.setVisibleAt(0, true); }
  private laying: (() => void)[] | null = null;
  /**
   * Für Stapel, die erst im laufenden Spiel entstehen: ein Feld je Bild auf die Grafikkarte; false, sobald alles dort ist. Sonst ginge der ganze Stapel mit
   * dem ersten sichtbaren Stück hinüber, also meist mitten im Kampf. Solange Felder fehlen, bleibt der Stoff unsichtbar: Three.js lädt dann hoch, zeichnet aber
   * nicht. Es wählte sonst ein Programm für Netze ohne Punkte. Der letzte Schritt zeichnet den leeren Stapel einmal, damit gehen auch die Dreiecke hinüber.
   */
  lay(): boolean {
    const m = this.mesh, g = m.geometry; if (!this.laying) { const all = Object.entries(g.attributes); for (const [name] of all) g.deleteAttribute(name); this.mat.visible = false; this.laying = [...all.map(([name, a]) => () => void g.setAttribute(name, a)), () => { this.mat.visible = true; }]; }
    const next = this.laying.shift(); if (next) { next(); m.visible = true; return true; } this.laying = null; m.visible = false; return false;
  }
  begin() { this.n = 0; this.dropped = 0; this.limit = this.cap; }
  /** Reihenfolge der Drehung: Gier (ry), Nick (rx), Roll (rz) */
  put(kind: number, x: number, y: number, z: number, ry: number, rx: number, rz: number, s: number, tint: THREE.Color = WHITE, sy = s) {
    if (s <= 0.001) return; if (this.n >= this.limit) { this.dropped++; return; } const i = this.n++, m = this.mesh; M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(s, sy, s)); const l = this.grades.get(kind);
    if (l) { /* Beute dreht sich: Unterseiten sind immer dabei */ const was = l.gradeIds.indexOf(this.kind[i]!); kind = l.gradeIds[gradeOf(l.stageInfo, M, worldView, stagePlan(this.ctx.q.tier), (was < 0 ? 0 : was >> 1) as Stage) | 1]!; } if (this.kind[i] !== kind) { this.kind[i] = kind; m.setGeometryIdAt(i, kind); } m.setMatrixAt(i, M); const t = this.tints, o = i * 3; if (t[o] !== Math.fround(tint.r) || t[o + 1] !== Math.fround(tint.g) || t[o + 2] !== Math.fround(tint.b)) { t[o] = tint.r; t[o + 1] = tint.g; t[o + 2] = tint.b; m.setColorAt(i, tint); } if (i >= this.shown) m.setVisibleAt(i, true);
  }
  end() { for (let i = Math.max(1, this.n); i < this.shown; i++) this.mesh.setVisibleAt(i, false); if (!this.n && this.shown) this.rest(); this.shown = this.n; if ((this.mesh.visible = this.n > 0)) uploadEarly(this.early); }
  private early = (gl: THREE.WebGLRenderer) => { const m = this.mesh; if (!m.visible) return; writeList(m, gl, NO_CAM); uploadBatch(gl, m); };
  get count() { return this.n; }
  dispose() { this.ctx.scene.remove(this.mesh); this.mesh.dispose(); this.mat.dispose(); }
}
