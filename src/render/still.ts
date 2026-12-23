/**
 * Der Held als Standbild für Fenster: im selben Grafikkontext einmal auf durchsichtigem Grund gezeichnet, zurückgelesen und dann vergessen. Kein zweites laufendes Bild.
 * Lichter, Nebel und Bildziel gleichen der Welt, damit dieselben Programme gelten und nichts neu übersetzt wird.
 */
import * as THREE from 'three';
import type { ClassId } from '../contracts/ids';
import type { Actor, FigureLook } from '../contracts/sim';
import { createFigure, figureModelSteps, type Figure } from './figures';
import { IDLE_ACTOR, type RiggedFigure } from './figures/figure';
import type { Steps } from './figures/core/tables';
import type { FigureModel } from './figures/model';
import type { QualitySettings } from './quality';
import { engraveUniforms } from './style/engraving';

interface Order { id: ClassId; look: FigureLook; tint: number; w: number; h: number; done: (c: HTMLCanvasElement | null) => void; steps: Steps<FigureModel> | null }
/** Höhe des Bildes in Metern und Drehung des Helden, je Klasse nach Hörnern, Stab und Ausfallschritt. Die Füße stehen immer gleich hoch. */
const FRAME: Record<ClassId, [tall: number, turn: number]> = { guardian: [2.56, 0.42], shade: [2.35, 0.78], arcanist: [3, 0.4], soulcaller: [2.98, 0.42] }, FEET = 0.045, FOV = 18;
/** Schritte, bis Haltung, Umhang und Haar zur Ruhe gekommen sind */ const REST = 26;
const VERT = 'varying vec2 vUv; void main(){ vUv=vec2(position.x,-position.y)*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
/** Anzeigefarben mit freiem Rand: Deckung aus dem Alpha, Farbe davon befreit, wie es ein Bild auf der Seite erwartet */
const FRAG = `varying vec2 vUv; uniform sampler2D tex;
 #include <tonemapping_pars_fragment>
 void main(){ vec4 s=texture2D(tex,vUv); float a=clamp(s.a,0.,1.); vec3 g=sRGBTransferOETF(vec4(NeutralToneMapping(s.rgb/max(a,.004)),1.)).rgb; float l=dot(g,vec3(.25,.6,.15)); g=mix(g,g*g*(3.-2.*g),.4); g=mix(vec3(l),g,1.06); gl_FragColor=vec4(g,a); }`;

export class Stills {
  private orders: Order[] = []; private busy = false; private scene = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(FOV, 1, 1, 30); private lights: THREE.Light[] = []; private flat: { scene: THREE.Scene; cam: THREE.Camera; mat: THREE.ShaderMaterial } | null = null;
  constructor(private gl: THREE.WebGLRenderer, private q: () => QualitySettings) { this.scene.fog = new THREE.Fog('#000', 1e4, 2e4); this.scene.matrixAutoUpdate = false; }

  /** Bestellt ein Bild in Bildpunkten. Gleiche Bestellungen teilen sich eines, ein neues Aussehen verdrängt das wartende alte. */
  order(id: ClassId, look: FigureLook, w: number, h: number, tint = 0): Promise<HTMLCanvasElement | null> {
    return new Promise((done) => { for (const o of this.orders.splice(0)) o.done(null); this.orders.push({ id, look, tint, w: Math.round(w), h: Math.round(h), done, steps: null }); });
  }
  /** Einmal je Bild gerufen: baut das Modell in kleinen Schritten, falls es fehlt, und zeichnet es danach in einem Zug. */
  work(ms = 4) {
    const o = this.orders[0]; if (!o || this.busy) return; const t = performance.now(), hero = { ...IDLE_ACTOR, kind: 'player', defId: o.id, look: o.look, tint: o.tint } as unknown as Actor, q = this.q();
    o.steps ??= figureModelSteps(o.id, o.look, stillDetail(q)); do { const r = o.steps.next(); if (!r.done && r.value === 'wait') return; if (r.done) { this.orders.shift(); this.busy = true; void this.draw(hero, o, q).catch(() => null).then((c) => { this.busy = false; o.done(c); }); return; } } while (performance.now() - t < ms);
  }
  /** Verlorener Grafikkontext: Wer wartet, bekommt kein Bild und behält sein altes. */
  drop() { for (const o of this.orders.splice(0)) o.done(null); }

  private light(q: QualitySettings) {
    const pool = q.maxLights, moon = this.lights[0] as THREE.DirectionalLight | undefined; if (this.lights.length === pool + 2 && moon?.castShadow === q.shadows) return; for (const l of this.lights) { this.scene.remove(l); l.dispose(); } this.lights = [];
    const key = new THREE.DirectionalLight('#fff1da', 2.75); key.position.set(-5, 5, 3); key.castShadow = q.shadows; key.shadow.autoUpdate = false; key.shadow.mapSize.set(4, 4); // zählt mit, wirft aber keinen Schatten
    this.lights.push(key, new THREE.HemisphereLight('#a9a8d6', '#4a3c50', 0.72)); for (let i = 0; i < pool; i++) { const l = new THREE.PointLight('#000', 0, 10, 2); if (i === 0) { l.color.set('#ffb469'); l.intensity = 9; l.distance = 9; l.position.set(2.1, 1.9, -1.5); } if (i === 1) { l.color.set('#7f9dff'); l.intensity = 5; l.distance = 9; l.position.set(-2.2, 1.1, -1.6); } this.lights.push(l); }
    for (const l of this.lights) this.scene.add(l); this.scene.add(key.target); for (const o of [...this.lights, key.target]) o.updateMatrixWorld(true);
  }
  private async draw(a: Actor, o: Order, q: QualitySettings): Promise<HTMLCanvasElement> {
    const { gl, scene, cam } = this, { w, h } = o; this.light(q); const fig: Figure & Partial<Pick<RiggedFigure, 'mesh' | 'model'>> = createFigure(a, { ...q, outline: 'hull' } as QualitySettings);
    const [tall, turn] = FRAME[o.id], mid = tall * (0.5 - FEET); fig.root.rotation.y = turn; for (let i = 0; i < REST; i++) fig.tick(1 / 20, a); if (fig.mesh) { fig.mesh.receiveShadow = false; if (fig.model?.solid) fig.mesh.geometry = fig.model.solid; } scene.add(fig.root); fig.root.updateMatrixWorld(true);
    const d = tall / 2 / Math.tan((FOV * Math.PI) / 360); cam.aspect = w / h; cam.position.set(0, mid + d * 0.12, d); cam.lookAt(0, mid, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    const k = { depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, hdr = new THREE.WebGLRenderTarget(w, h, { ...k, type: THREE.HalfFloatType, depthBuffer: true, samples: 4 }), out = new THREE.WebGLRenderTarget(w, h, k);
    const E = engraveUniforms, res = E.uResolution.value.clone(), line = E.uLinePx.value, rim = E.uOutlinePx.value, was = gl.getRenderTarget(), clear = gl.getClearColor(new THREE.Color()), alpha = gl.getClearAlpha();
    let read: Promise<unknown>; const px = new Uint8Array(w * h * 4);
    try {
      E.uResolution.value.set(w, h); E.uLinePx.value = Math.max(3.4, h / 190); E.uOutlinePx.value = Math.max(1.1, h / 420); gl.setClearColor(0, 0); gl.setRenderTarget(hdr); gl.clear(); gl.render(scene, cam);
      const f = (this.flat ??= flat()); f.mat.uniforms.tex!.value = hdr.texture; gl.setRenderTarget(out); gl.clear(); gl.render(f.scene, f.cam); read = gl.readRenderTargetPixelsAsync(out, 0, 0, w, h, px);
    } finally { E.uResolution.value.copy(res); E.uLinePx.value = line; E.uOutlinePx.value = rim; gl.setClearColor(clear, alpha); gl.setRenderTarget(was); scene.remove(fig.root); fig.dispose(); }
    try { await read; } finally { hdr.dispose(); out.dispose(); }
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(px.buffer), w, h), 0, 0); return c;
  }
}
/** Bildziele bekommen von Three.js keine Tonwertkurve; der Schlussgang bringt sie darum selbst mit. */
function flat() {
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { tex: { value: null }, toneMappingExposure: { value: 1 } }, toneMapped: false, depthTest: false, depthWrite: false, blending: THREE.NoBlending }), scene = new THREE.Scene(), g = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), m = new THREE.Mesh(g, mat); m.frustumCulled = false; scene.add(m); return { scene, cam: new THREE.Camera(), mat };
}
/** Dasselbe Modell wie in der Welt: Dort steht es meist schon bereit. */
const stillDetail = (q: QualitySettings) => (q.tier === 'low' ? 0.65 : q.tier === 'medium' ? 0.78 : 0.95);
