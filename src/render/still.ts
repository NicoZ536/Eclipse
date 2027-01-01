/**
 * Der Held als Standbild für Fenster: im selben Grafikkontext einmal auf durchsichtigem Grund gezeichnet, zurückgelesen und dann vergessen. Kein zweites laufendes Bild.
 * Lichter, Nebel und Bildziel gleichen der Welt, damit dieselben Programme gelten und nichts neu übersetzt wird.
 */
import { classKin, weaponKin } from '../contracts/ids';
import * as THREE from 'three';
import type { ClassId } from '../contracts/ids';
import type { Actor, FigureLook } from '../contracts/sim';
import { createFigure, figureModelSteps, type Figure } from './figures';
import { IDLE_ACTOR, RiggedFigure } from './figures/figure';
import { waitFor, type Steps } from './figures/core/tables';
import type { FigureModel } from './figures/model';
import type { QualitySettings } from './quality';
import { wakeSteps } from './core/rest';
import { engraveUniforms } from './style/engraving';

interface Order { id: ClassId; look: FigureLook; tint: number; w: number; h: number; done: (c: HTMLCanvasElement | null) => void; steps: Steps<FigureModel> | null }
/** Drehung des Helden je Klasse; Waffen, die weit zur Seite ragen, drehen ihn so, dass sie mehr nach vorn zeigen und er groß bleibt */
const TURN: Record<ClassId, number> = { guardian: 0.42, shade: 0.5, arcanist: 0.4, soulcaller: 0.42 }, WEAPON_TURN: Partial<Record<FigureLook['weapon'], number>> = { hammer: -0.1, greatsword: 0.8, daggers: 0.35, soulstaff: 0.66, shadowblades: -0.1 };
export const stillTurn = (id: ClassId, weapon: FigureLook['weapon']): number => WEAPON_TURN[weaponKin(weapon) as FigureLook['weapon']] ?? TURN[classKin(id)];
/** Höhe des Ausschnitts in Metern: reicht samt Breite für das ausladendste Stück jeder Klasse. Danach wird auf die Figur zugeschnitten, damit nichts fehlt und nichts leer bleibt. */
const TALL = 3.4, FEET = 0.09, FOV = 18, /** Luft um die Figur, Bildpunkte */ RIM = 2;
/** Verkleinert alle vier Koordinaten: gleiches Bild, aber die Entfernung, die Stoffe ins Alpha schreiben (core/viewDepth.ts), bleibt unter 1, und Alpha ist hier Deckung */ const NEARBY = 1e-3;
/** So lange (ms) wartet ein Bild höchstens auf seine Shader; danach wird trotzdem gezeichnet */ const SHADER_MS = 4000;
/** Gestellte Figur, deren Shader noch übersetzt werden */
interface Shot { o: Order; fig: Figure & Partial<Pick<RiggedFigure, 'mesh' | 'model'>>; hdr: THREE.WebGLRenderTarget; out: THREE.WebGLRenderTarget; until: number; /** noch nicht fertige Programme */ open: { isReady?(): boolean }[] }
/** Schritte, bis Haltung, Umhang und Haar zur Ruhe gekommen sind */ const REST = 26;
const VERT = 'varying vec2 vUv; void main(){ vUv=vec2(position.x,-position.y)*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
/** Anzeigefarben mit freiem Rand: Deckung aus dem Alpha, Farbe davon befreit, wie es ein Bild auf der Seite erwartet */
const FRAG = `varying vec2 vUv; uniform sampler2D tex;
 #include <tonemapping_pars_fragment>
 void main(){ vec4 s=texture2D(tex,vUv); float a=clamp(s.a,0.,1.); vec3 g=sRGBTransferOETF(vec4(NeutralToneMapping(s.rgb/max(a,.004)),1.)).rgb; float l=dot(g,vec3(.25,.6,.15)); g=mix(g,g*g*(3.-2.*g),.4); g=mix(vec3(l),g,1.06); gl_FragColor=vec4(g,a); }`;

/** Das Modell samt seinem vollen Netz; ruht es gepackt, wird nebenher ausgepackt statt beim Zeichnen */
function* model(o: Order, q: QualitySettings): Steps<FigureModel> { const m = yield* figureModelSteps(o.id, o.look, stillDetail(q)); yield* wakeSteps([m.solid ?? m.geometry]); return m; }

export class Stills {
  private orders: Order[] = []; private shot: Shot | null = null; private busy = false; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(FOV, 1, 1, 30); private lights: THREE.Light[] = []; private flat: { scene: THREE.Scene; cam: THREE.Camera; mat: THREE.ShaderMaterial } | null = null;
  /** `keep`: Shader der Szene behalten, wenn die Figur geht. Sonst entstünden sie für jedes Bild neu, und das Wegwerfen wartet selbst auf den Übersetzer. */
  constructor(private gl: THREE.WebGLRenderer, private q: () => QualitySettings, private keep: (scene: THREE.Scene) => void = () => {}) { this.scene.fog = new THREE.Fog('#000', 1e4, 2e4); this.scene.matrixAutoUpdate = false; }

  /** Bestellt ein Bild in Bildpunkten. Gleiche Bestellungen teilen sich eines, ein neues Aussehen verdrängt das wartende alte. */
  order(id: ClassId, look: FigureLook, w: number, h: number, tint = 0): Promise<HTMLCanvasElement | null> {
    return new Promise((done) => { for (const o of this.orders.splice(0)) o.done(null); this.orders.push({ id, look, tint, w: Math.round(w), h: Math.round(h), done, steps: null }); });
  }
  /** Einmal je Bild gerufen: baut das Modell in kleinen Schritten, falls es fehlt, stellt es auf und zeichnet es in einem Zug, sobald seine Shader übersetzt sind. Fragte man sie vorher ab, stünde das Bild so lange. */
  work(ms = 4) {
    const { shot } = this; if (shot) { shot.open = shot.open.filter((p) => !(p.isReady?.() ?? true)); if (shot.open.length && performance.now() < shot.until) return; this.shot = null; this.busy = true; void this.draw(shot).catch(() => null).then((c) => { this.busy = false; shot.o.done(c); }); return; }
    const o = this.orders[0]; if (!o || this.busy) return; const t = performance.now(), hero = { ...IDLE_ACTOR, kind: 'player', defId: o.id, look: o.look, tint: o.tint } as unknown as Actor, q = this.q();
    o.steps ??= model(o, q); do { const r = o.steps.next(); if (!r.done && r.value === 'wait') return; if (r.done) { this.orders.shift(); try { this.shot = this.stage(hero, o, q); } catch { o.done(null); } return; } } while (performance.now() - t < ms);
  }
  /** Verlorener Grafikkontext: Wer wartet, bekommt kein Bild und behält sein altes. */
  drop() { this.ready = null; for (const o of this.orders.splice(0)) o.done(null); const { shot } = this; this.shot = null; if (shot) { this.strike(shot); shot.o.done(null); } }
  private strike({ fig, hdr, out }: Shot) { this.scene.remove(fig.root); fig.dispose(); hdr.dispose(); out.dispose(); }

  private light(q: QualitySettings) {
    const pool = q.maxLights, moon = this.lights[0] as THREE.DirectionalLight | undefined; if (this.lights.length === pool + 2 && moon?.castShadow === q.shadows) return; for (const l of this.lights) { this.scene.remove(l); l.dispose(); } this.lights = [];
    const key = new THREE.DirectionalLight('#fff1da', 2.75); key.position.set(-5, 5, 3); key.castShadow = q.shadows; key.shadow.autoUpdate = false; key.shadow.mapSize.set(4, 4); // zählt mit, wirft aber keinen Schatten
    this.lights.push(key, new THREE.HemisphereLight('#a9a8d6', '#4a3c50', 0.72)); for (let i = 0; i < pool; i++) { const l = new THREE.PointLight('#000', 0, 10, 2); if (i === 0) { l.color.set('#ffb469'); l.intensity = 9; l.distance = 9; l.position.set(2.1, 1.9, -1.5); } if (i === 1) { l.color.set('#7f9dff'); l.intensity = 5; l.distance = 9; l.position.set(-2.2, 1.1, -1.6); } this.lights.push(l); }
    for (const l of this.lights) this.scene.add(l); this.scene.add(key.target); for (const o of [...this.lights, key.target]) o.updateMatrixWorld(true);
  }
  /** Figur aufstellen und ihre Shader in Auftrag geben */
  private stage(a: Actor, o: Order, q: QualitySettings): Shot { return this.pose(createFigure(a, hulled(q)), a, o, q); }
  /** für diese Stufe stehen Programme und Zeichenzustände bereit */ private ready: QualitySettings | null = null;
  /**
   * Hinter Ladebild oder Film: ein Bild im Kleinen, das niemand bekommt. Das erste richtige ist gleich nach der Ankunft in der Zuflucht an der Reihe; übersetzte es selbst, stünde genau dort das Spiel.
   * `model`: irgendein heiler Körper, alle Figuren teilen sich dieselben Programme.
   */
  *ahead(model: FigureModel): Steps {
    const q = this.q(); if (this.ready === q || this.shot || this.busy) return; this.ready = q; const shot = this.pose(new RiggedFigure(model, hulled(q)), IDLE_ACTOR, { id: 'guardian', look: { weapon: 'greatsword' } as FigureLook, tint: 0, w: 16, h: 16, done() {}, steps: null }, q);
    try { this.scene.remove(shot.fig.root); yield; yield* waitFor(() => shot.open.every((p) => p.isReady?.() ?? true), SHADER_MS); if (this.ready !== q) return; this.scene.add(shot.fig.root); this.paint(shot, () => {}); yield; } finally { this.strike(shot); }
  }
  private pose(fig: Shot['fig'], a: Actor, o: Order, q: QualitySettings): Shot {
    const { gl, scene, cam } = this, { w, h } = o; this.light(q);
    const tall = TALL, mid = tall * (0.5 - FEET); fig.root.rotation.y = stillTurn(o.id, o.look.weapon); for (let i = 0; i < REST; i++) fig.tick(1 / 20, a); if (fig.mesh) { fig.mesh.receiveShadow = false; if (fig.model?.solid) fig.mesh.geometry = fig.model.solid; } scene.add(fig.root); fig.root.updateMatrixWorld(true);
    const d = tall / 2 / Math.tan((FOV * Math.PI) / 360); cam.aspect = w / h; cam.position.set(0, mid + d * 0.12, d); cam.lookAt(0, mid, 0); cam.updateProjectionMatrix(); cam.projectionMatrix.multiplyScalar(NEARBY); cam.projectionMatrixInverse.multiplyScalar(1 / NEARBY); cam.updateMatrixWorld(true);
    const k = { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, hdr = new THREE.WebGLRenderTarget(w, h, { ...k, type: THREE.HalfFloatType, depthBuffer: true, samples: 4 }), out = new THREE.WebGLRenderTarget(w, h, k), known = new Set<object>(gl.info.programs ?? []), f = (this.flat ??= flat()), was = gl.getRenderTarget();
    /* Unsichtbares (die Auflösefassung, figure.ts) zeigt das Standbild nie, übersetzt wäre sie trotzdem */ const unseen: THREE.Object3D[] = []; fig.root.traverse((x) => { if (!x.visible) unseen.push(x); }); const homes = unseen.map((x) => x.parent); for (const x of unseen) x.removeFromParent();
    try { gl.setRenderTarget(hdr); gl.compile(scene, cam); this.keep(scene); gl.setRenderTarget(out); gl.compile(f.scene, f.cam); } finally { gl.setRenderTarget(was); unseen.forEach((x, i) => { homes[i]?.add(x); }); }
    return { o, fig, hdr, out, until: performance.now() + SHADER_MS, open: ((gl.info.programs ?? []) as unknown as Shot['open']).filter((p) => !known.has(p)) };
  }
  /** Zeichnet und ruft `then`, solange das fertige Bild das Ziel ist */
  private paint({ hdr, out, o: { w, h } }: Shot, then: () => void) {
    const { gl, scene, cam } = this, f = (this.flat ??= flat());
    const E = engraveUniforms, res = E.uResolution.value.clone(), line = E.uLinePx.value, rim = E.uOutlinePx.value, was = gl.getRenderTarget(), clear = gl.getClearColor(new THREE.Color()), alpha = gl.getClearAlpha();
    try {
      E.uResolution.value.set(w, h); E.uLinePx.value = Math.max(3.4, h / 190); E.uOutlinePx.value = Math.max(1.1, h / 420); gl.setClearColor(0, 0); gl.setRenderTarget(hdr); gl.clear(); gl.render(scene, cam);
      f.mat.uniforms.tex!.value = hdr.texture; gl.setRenderTarget(out); gl.clear(); gl.render(f.scene, f.cam); then();
    } finally { E.uResolution.value.copy(res); E.uLinePx.value = line; E.uOutlinePx.value = rim; gl.setClearColor(clear, alpha); gl.setRenderTarget(was); }
  }
  private async draw(shot: Shot): Promise<HTMLCanvasElement> {
    const { gl, scene } = this, { hdr, out, o: { w, h } } = shot, px = new Uint8Array(w * h * 4); let read: Promise<unknown> | undefined;
    try { this.paint(shot, () => { read = gl.readRenderTargetPixelsAsync(out, 0, 0, w, h, px); }); } finally { if (!read) this.strike(shot); else { scene.remove(shot.fig.root); shot.fig.dispose(); } }
    try { await read; } finally { hdr.dispose(); out.dispose(); }
    const b = figureBox(px, w, h), c = document.createElement('canvas'); c.width = b.x1 - b.x0; c.height = b.y1 - b.y0; c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(px.buffer), w, h), -b.x0, -b.y0, b.x0, b.y0, c.width, c.height); return c;
  }
}
/** Kleinster Ausschnitt, in dem die Figur ganz liegt; ein leeres Bild bleibt, wie es ist. */
export function figureBox(px: Uint8Array, w: number, h: number): { x0: number; y0: number; x1: number; y1: number } {
  let x0 = w, x1 = -1, y0 = -1, y1 = -1; for (let y = 0; y < h; y++) for (let x = 0, i = y * w * 4 + 3; x < w; x++, i += 4) if (px[i]! > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y0 < 0) y0 = y; y1 = y; }
  return x1 < 0 ? { x0: 0, y0: 0, x1: w, y1: h } : { x0: Math.max(0, x0 - RIM), y0: Math.max(0, y0 - RIM), x1: Math.min(w, x1 + 1 + RIM), y1: Math.min(h, y1 + 1 + RIM) };
}
/** Bildziele bekommen von Three.js keine Tonwertkurve; der Schlussgang bringt sie darum selbst mit. */
function flat() {
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { tex: { value: null }, toneMappingExposure: { value: 1 } }, toneMapped: false, depthTest: false, depthWrite: false, blending: THREE.NoBlending }), scene = new THREE.Scene(), g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), m = new THREE.Mesh(g, mat); m.frustumCulled = false; scene.add(m); return { scene, cam: new THREE.Camera(), mat };
}
/** Kontur als Hülle am Körper: Der Kantenpass der Welt läuft hier nicht */ const hulled = (q: QualitySettings): QualitySettings => ({ ...q, outline: 'hull' });
/** Dasselbe Modell wie in der Welt: Dort steht es meist schon bereit. */
const stillDetail = (q: QualitySettings) => (q.tier === 'low' ? 0.65 : q.tier === 'medium' ? 0.78 : 0.95);
