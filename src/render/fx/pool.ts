import * as THREE from 'three';
import type { Actor } from '../../contracts/sim';
import type { FxCtx } from './types';
import { engraveUniforms } from '../style/engraving';

/** Gemeinsame Uniforms der Effektnetze. uFxT = Effektzeit in Sekunden. */
export interface FxUniforms { [k: string]: THREE.IUniform }
/** Figuren im Bild (Ansichtsraum x, y, Radius), über denen große Teilchen nicht stehen bleiben dürfen, und laufende Gegnerflächen (Strecke + Radius). */
export const FIGS = 12, DANGERS = 10;
/**
 * Belegter Teil je Feld des Sprite-Atlas (links, unten, rechts, oben in -1..1), ausgemessen am gebackenen Atlas. Um so viel schmaler wird das Rechteck eines Teilchens:
 * Striche füllen nur ein Sechstel ihres Felds. Ändert sich ein Sprite in core/textures.ts, hier neu ausmessen.
 */
const SPRITE_HULL = new Float32Array([
  /* Glimmen */ -0.88, -0.88, 0.88, 0.88, /* Rauch */ -0.9, -0.79, 0.93, 0.78, /* Strich */ -0.18, -1, 0.18, 1, -1, -1, 1, 1, -1, -1, 1, 1, /* Blatt */ -0.47, -1, 0.47, 1, /* Scherbe */ -0.63, -0.95, 0.63, 0.94, /* Flamme */ -0.73, -0.99, 0.7, 0.97,
  /* Einschlag */ -0.65, -0.81, 0.7, 0.74, /* Blitz */ -0.62, -1, 0.6, 1, -1, -1, 1, 1, /* Fleck */ -0.98, -0.89, 1, 0.86, /* Blase */ -0.74, -0.74, 0.74, 0.74, /* Asche */ -0.34, -1, 0.34, 1, -1, -1, 1, 1, /* Risse */ -0.85, -0.69, 0.8, 0.66,
  /* Hieb */ -0.31, -1, 0.53, 1, /* Wucht */ -0.85, -0.89, 0.96, 0.86, /* Schild */ -0.72, -0.96, 0.72, 0.94, /* Krallen */ -0.51, -0.96, 0.72, 0.97,
  /* Wirbel */ -0.95, -0.95, 0.95, 0.8, /* Heilkreuz */ -0.97, -0.97, 0.97, 0.97, /* Sonne */ -1, -1, 1, 1, /* Seele */ -0.49, -0.97, 0.49, 0.91,
]);
export function fxUniforms(ctx: FxCtx, time: THREE.IUniform): FxUniforms {
  return { uFxT: time, uAtlas: { value: ctx.tex.sprites.texture }, uDetail: { value: ctx.tex.detail.texture }, uLightMap: ctx.u.uLightMap, uMapInv: ctx.u.uMapInv, uEdgeMap: ctx.u.uEdgeMap, uMoonCol: ctx.u.uMoonCol, uMoon: ctx.u.uMoon, uInk: engraveUniforms.uInk, uResolution: engraveUniforms.uResolution, uHull: { value: SPRITE_HULL },
    /* flache Felder: Listen von Vektoren packte Three.js bei jedem Programmwechsel neu um */ uFig: { value: Float32Array.from({ length: FIGS * 4 }, (_, i) => (i % 4 < 2 ? 1e4 : 0)) }, uDangA: { value: new Float32Array(DANGERS * 4).fill(1e4) }, uDangR: { value: new Float32Array(DANGERS) } };
}

/** Einheitlicher Ausgang: Tonemapping auf der unvermischten Farbe, danach Vormultiplikation. So stimmt es mit und ohne Nachbearbeitung. */
export const FX_OUT = /* glsl */`
void fxOut(vec3 c, float a, float add){
 a = clamp(a, 0., 1.); gl_FragColor = vec4(c, 1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1. - add)); }
`;
/** Zur Kamera gezogene Tiefe: Effekte schneiden Boden und Figuren nicht hart an, bleiben aber hinter Wänden. */
export const FX_PULL = /* glsl */`
vec4 fxProject(vec4 mv, float pull){ vec4 g = projectionMatrix * mv; vec4 z = projectionMatrix * vec4(mv.xy, mv.z + pull, 1.); g.z = z.z / z.w * g.w; return g; }
float fxHash(float n){ return fract(sin(n * 91.3458) * 47453.5453); }
uniform vec4 uFig[${FIGS}];
/** Figuren bleiben lesbar: Großes löst sich nach 0,15 s über ihnen auf. v = Ansichtsraum, h = halbe Größe, t = Alter */
float fxClear(vec2 v, float h, float t){ if (h <= .13 || t <= .09) return 1.; float m = 9.; for (int i = 0; i < ${FIGS}; i++) m = min(m, distance(v, uFig[i].xy) - uFig[i].z); return mix(1., smoothstep(0., .4, m - h * .5), smoothstep(.09, .16, t) * smoothstep(.13, .24, h)); }
`;
/** Tuschelinie mit fester Kantenglättung: d = Abstand, w = halbe Breite (gleiche Einheit) */
export const FX_LINE = /* glsl */`
uniform float uFxT; uniform vec3 uInk;
float fh(float n){ return fract(sin(n * 91.3458) * 47453.5453); }
float fn1(float x){ float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(fh(i), fh(i + 1.), f); }
float ln(float d, float w){ float a = fwidth(d) * .75 + 1e-4; return 1. - smoothstep(w - a, w + a, abs(d)); }
float inside(float d){ float a = fwidth(d) * .75 + 1e-4; return smoothstep(-a, a, d); }
/** Kernfarbe: Kühles hellt nach Weiß auf, Glut und Gold nach Gelb – nie nach Rosa */
vec3 fxHot(vec3 c, float k){ float m = max(c.r, max(c.g, c.b)), w = smoothstep(.35, .75, (c.r - c.b) / max(m, 1e-4)) * step(c.b, c.g + .02); return mix(c, m * mix(vec3(1.), vec3(1.05, .74, .27), w), k); }
`;

export function fxMaterial(u: FxUniforms, vertexShader: string, fragmentShader: string, o: Partial<THREE.ShaderMaterialParameters> = {}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: u, vertexShader: FX_PULL + vertexShader, fragmentShader: FX_OUT.trimStart() + fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide, premultipliedAlpha: true,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, /* Ziel-Alpha gehört der Kennung des Sichtfensters */ blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, ...o,
  });
}

interface Span { start: number; count: number }
/** Höchstens so viele Teiluploads je Puffer und Bild; Lücken bis zu so vielen Plätzen laden wir einfach mit */
const SPANS = 3, GAP = 32, byStart = (a: Span, b: Span) => a.start - b.start;
/**
 * Sammelt geänderte Plätze und fasst sie zu wenigen Bereichen zusammen. Ist der Ring voll, springt das Schreiben von Lücke zu Lücke: Das wären Dutzende winziger
 * Uploads je Bild, jeder mit Verwaltung im Treiber, wo einer mit etwas Beifang genügt.
 */
class Dirty {
  private list: Span[] = []; private spare: Span[] = []; private out: Span[] = Array.from({ length: SPANS }, () => ({ start: 0, count: 0 }));
  add(from: number, to: number) { if (to <= from) return; const q = this.spare.pop() ?? { start: 0, count: 0 }; q.start = from; q.count = to - from; this.list.push(q); }
  private gap(i: number) { const p = this.list[i - 1]!; return this.list[i]!.start - p.start - p.count; }
  /** Bereich i im vorigen aufgehen lassen */ private join(i: number) { const { list } = this, p = list[i - 1]!, q = list[i]!; p.count = Math.max(p.start + p.count, q.start + q.count) - p.start; for (let k = i; k < list.length - 1; k++) list[k] = list[k + 1]!; list.length--; this.spare.push(q); }
  /** An den Puffer melden. Was dort noch steht, wurde nicht hochgeladen (das Netz war verborgen) und zählt weiter. */
  flush(buf: THREE.InterleavedBuffer) {
    const { list, out } = this, k = buf.stride; if (!list.length) return; for (const r of buf.updateRanges) this.add(r.start / k, (r.start + r.count) / k); list.sort(byStart);
    for (let i = list.length - 1; i > 0; i--) if (this.gap(i) <= GAP) this.join(i);
    while (list.length > SPANS) { let at = 1; for (let i = 2; i < list.length; i++) if (this.gap(i) < this.gap(at)) at = i; this.join(at); }
    buf.updateRanges.length = 0; for (let i = 0; i < list.length; i++) { const q = list[i]!, o = out[i]!; o.start = q.start * k; o.count = q.count * k; buf.updateRanges.push(o); this.spare.push(q); } list.length = 0; buf.needsUpdate = true;
  }
  clear() { for (const q of this.list) this.spare.push(q); this.list.length = 0; }
}

/**
 * Ringpuffer über einem instanzierten Netz mit einem verschränkten Attributpuffer. Einträge sind zustandslos (Startwerte + Zeit);
 * hochgeladen werden nur neue Bereiche. Leert sich von selbst: ist alles abgelaufen, wird das Netz unsichtbar und der Ring beginnt von vorn.
 * Die ersten `held` Plätze sind für Einträge reserviert, die jedes Bild neu geschrieben werden.
 */
/** So viele Dreiecke müssen erloschene Einträge zusammen kosten, damit sich das Aufrücken lohnt */ const IDLE = 240;
export class FxPool {
  readonly data: Float32Array; readonly mesh: THREE.Mesh; /** Ablaufzeit und laufende Nummer je Platz */ private until: Float32Array; private born: Float64Array; private n = 0; private buf: THREE.InstancedInterleavedBuffer; private geo: THREE.InstancedBufferGeometry;
  /** Dreiecke je Eintrag */ private faces: number; private head: number; private high: number; private from = -1; private end = 0; /** Zeit des letzten Bilds */ private now = 0; private warm = 3; private heldNow = 0; private heldLast = 0;
  constructor(private scene: THREE.Object3D, base: THREE.BufferGeometry, readonly mat: THREE.Material, readonly cap: number, readonly stride: number, names: string[], order: number, private held = 0) {
    this.data = new Float32Array(cap * stride); this.until = new Float32Array(cap); this.born = new Float64Array(cap); this.buf = new THREE.InstancedInterleavedBuffer(this.data, stride, 1); this.buf.setUsage(THREE.DynamicDrawUsage);
    this.geo = new THREE.InstancedBufferGeometry(); this.geo.index = base.index; this.faces = (base.index?.count ?? 0) / 3; for (const k in base.attributes) this.geo.setAttribute(k, base.attributes[k]!);
    names.forEach((n, i) => this.geo.setAttribute(n, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4)));
    this.head = this.high = held; this.mesh = new THREE.Mesh(this.geo, mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.mesh.matrixAutoUpdate = false; this.clear(); scene.add(this.mesh);
  }
  /** Belegt den nächsten Platz und liefert den Schreibversatz; `until` = Ablaufzeit. */
  next(until: number): number {
    // Trifft ein vorn neu begonnener Ring auf noch laufende Einträge, geht es hinter ihnen weiter, am Ende des Puffers mit der nächsten Lücke; erst wenn alles läuft, wird das Älteste überschrieben
    if (this.head < this.high && this.until[this.head]! > this.now) { const to = this.high < this.cap ? this.high : this.spare(); if (to !== this.head) { if (this.from >= 0) this.range(this.from, this.head); this.from = -1; this.head = to; } }
    if (this.from < 0) this.from = this.head;
    const i = this.head; this.head++; this.until[i] = until; this.born[i] = ++this.n; if (this.head > this.high) this.high = this.head; if (until > this.end) this.end = until;
    if (this.head >= this.cap) { this.range(this.from, this.cap); this.head = this.held; this.from = this.held; }
    return i * this.stride;
  }
  /** Bei vollem Puffer: nächster abgelaufener Platz ab hier, sonst der älteste Eintrag */
  private spare(): number { const { held, cap, until, born, now } = this; let i = this.head, old = i; for (let k = held; k < cap; k++) { if (until[i]! <= now) return i; if (born[i]! < born[old]!) old = i; if (++i >= cap) i = held; } return old; }
  /** Platz, der nur für das laufende Bild gilt; -1 wenn keiner frei ist. */
  hold(): number { return this.heldNow < this.held ? this.heldNow++ * this.stride : -1; }
  private dirty = new Dirty(); private range(a: number, b: number) { this.dirty.add(a, b); }
  /**
   * Gezeichnet wird bis zum letzten belegten Platz, auch was dazwischen längst erloschen ist: im Dauerkampf zwei von drei Plätzen. Sind es genug, rücken die lebenden Einträge auf. Ihre Reihenfolge bleibt, also auch das Bild;
   * hochgeladen wird dabei nur der belegte Anfang, ein paar Mal je Sekunde.
   */
  private close(now: number) {
    const { held, high, until, born, data, stride } = this; let dead = 0; for (let i = held; i < high; i++) if (until[i]! <= now) dead++; if (dead * 3 < high - held || dead * this.faces < IDLE) return; let to = held;
    for (let i = held; i < high; i++) { if (until[i]! <= now) continue; if (i !== to) { data.copyWithin(to * stride, i * stride, (i + 1) * stride); until[to] = until[i]!; born[to] = born[i]!; } to++; } until.fill(0, to, high); this.head = this.high = to; this.range(held, to);
  }
  /** Vor dem Zeichnen: Änderungen anmelden, Sichtbarkeit und Anzahl setzen. */
  flush(now: number) {
    this.now = now; if (this.from >= 0) { this.range(this.from, this.head); this.from = -1; }
    if (this.held) { for (let i = this.heldNow; i < this.heldLast; i++) this.data[i * this.stride + 3] = -1e6; this.range(0, Math.max(this.heldNow, this.heldLast)); this.heldLast = this.heldNow; }
    if (now < this.end) this.close(now); this.dirty.flush(this.buf); const live = now < this.end, { held, until } = this; if (!live) this.head = this.high = held;
    else { // Im Dauerkampf läuft der Ring nie leer: abgelaufene Plätze am Ende nicht mehr zeichnen, und vorn neu beginnen, sobald dort genug frei ist
      while (this.high > this.head && until[this.high - 1]! <= now) this.high--; const room = Math.max(8, (this.head - held) >> 1); if (this.head === this.high && this.head - held >= room) { let i = held; const n = held + room; while (i < n && until[i]! <= now) i++; if (i === n) this.head = held; }
    }
    this.geo.instanceCount = live ? this.high : this.heldNow; this.mesh.visible = live || this.heldNow > 0; this.heldNow = 0;
    // Shader in den ersten Bildern mit einem toten Eintrag vorwärmen, damit der erste Treffer nicht ruckelt
    if (this.warm > 0) { this.warm--; if (!this.mesh.visible) { this.geo.instanceCount = 1; this.mesh.visible = true; } }
  }
  get count() { return this.mesh.visible ? this.geo.instanceCount : 0; }
  clear() { for (let i = 0; i < this.cap; i++) this.data[i * this.stride + 3] = -1e6; this.dirty.clear(); this.buf.clearUpdateRanges(); this.range(0, this.cap); this.dirty.flush(this.buf); /* ausdrücklich alles anmelden: das Netz ist jetzt unsichtbar, spätere Teiluploads ließen sonst alte Plätze stehen */ this.head = this.high = this.held; this.from = -1; this.end = this.now = 0; this.until.fill(0); this.heldNow = this.heldLast = 0; this.mesh.visible = false; this.geo.instanceCount = 0; }
  dispose() { this.scene.remove(this.mesh); this.geo.dispose(); this.mat.dispose(); }
}

/** Band aus (cols+1)×(rows+1) Punkten; position = (Längsanteil 0..1, Queranteil 0..1, 0). */
export function stripGeometry(cols: number, rows: number): THREE.BufferGeometry {
  const p: number[] = [], ix: number[] = []; for (let y = 0; y <= rows; y++) for (let x = 0; x <= cols; x++) p.push(x / cols, y / rows, 0);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const a = y * (cols + 1) + x, b = a + cols + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g;
}
export { lin } from '../core/colors';

/** Glut (kräftiges Orange) entsättigt beim Tonemapping zu Lachs; darum ist ihre Helligkeit begrenzt. */
export const isGlut = (c: THREE.Color) => c.r > 0.6 && c.g < 0.42 && c.b < 0.12;
export const glow = (c: THREE.Color, hdr: number) => (isGlut(c) ? Math.min(hdr, 1.25) : hdr);

/** Akteur nach Nummer; die Suche läuft jedes Bild und legt darum keine Funktion an */
export const actorOf = (l: readonly Actor[], id: number): Actor | undefined => { for (let i = 0; i < l.length; i++) if (l[i]!.id === id) return l[i]; return undefined; };
interface Seat { x: number; z: number; until: number; kind: number }
/** Obergrenze gleichzeitiger Einträge je Umkreis, damit sich Zauberketten nicht zu Weiß aufaddieren. */
export class Crowd {
  private d: Seat[] = []; /** freie Einträge zum Wiederverwenden */ private spare: Seat[] = [];
  constructor(private radius = 1.5) {}
  /** Platz belegen; false = an dieser Stelle ist es schon voll */
  take(kind: number, x: number, z: number, now: number, life: number, max: number): boolean {
    let n = 0; const r2 = this.radius * this.radius; for (let i = this.d.length - 1; i >= 0; i--) { const q = this.d[i]!; if (q.until <= now) { this.d[i] = this.d[this.d.length - 1]!; this.d.pop(); this.spare.push(q); } else if (q.kind === kind && (q.x - x) ** 2 + (q.z - z) ** 2 < r2) n++; }
    if (n >= max) return false; const q = this.spare.pop() ?? { x: 0, z: 0, until: 0, kind: 0 }; q.x = x; q.z = z; q.until = now + life; q.kind = kind; this.d.push(q); return true;
  }
  clear() { for (const q of this.d) this.spare.push(q); this.d.length = 0; }
}
