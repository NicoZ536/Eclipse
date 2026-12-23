/**
 * Überdeckung der Effekte: Wie viele Bildpunkte rechnet jedes Effektnetz, wie viele davon zeigen etwas, und was kostet das im Softwarerenderer?
 * Gezählt wird am stehenden Bild mit denselben Eckpunkten und Programmen, einmal ohne und einmal mit der Bildpunktrechnung. Aufruf über deckung.mjs.
 */
import * as THREE from 'three';
import type { RenderApi } from '../../contracts/app';

/** Netz · gerechnete Bildflächen · sichtbare Bildflächen · Millisekunden */
export interface Cover { name: string; all: number; seen: number; ms: number; tris: number }
const COUNT = { blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor, depthTest: false, depthWrite: false, transparent: true } as const;
const tail = (body: string) => `\nvoid main(){ ${body} }`, NAMES: [RegExp, string][] = [[/uAtlas,uDetail/, 'Abdrücke'], [/uniform sampler2D uAtlas/, 'Teilchen'], [/Lanze:/, 'Strahlen'], [/Klingenbogen/, 'Hiebe'], [/gl_FrontFacing/, 'Brocken'], [/rettender Kreis/, 'Warnflächen'], [/void sFire/, 'Bodenzonen'], [/float tongue/, 'Aufrechtes'], [/geschwungene Schleierlinien/, 'Kuppeln'], [/void cometH/, 'Geschossköpfe'], [/Krater/, 'Bossformen'], [/hand=/, 'Ringe']];
export function measureCover(r: RenderApi, repeat = 0): Cover[] {
  const R = r as unknown as { gl: THREE.WebGLRenderer; scene: THREE.Scene; rig: { cam: THREE.Camera }; post: { target: THREE.WebGLRenderTarget } }, { gl } = R, cam = R.rig.cam, { width: w, height: h } = R.post.target, out: Cover[] = [], list: THREE.Mesh[] = [];
  R.scene.traverseVisible((o) => { const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined; if ((o as THREE.Mesh).isMesh && m && !Array.isArray(m) && m.isShaderMaterial && m.transparent) list.push(o as THREE.Mesh); });
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false }), buf = new Uint16Array(w * h * 4), one = new Uint16Array(4), solo = new THREE.Scene(), auto = gl.autoClear, target = gl.getRenderTarget(), shadow = gl.shadowMap.autoUpdate; solo.matrixAutoUpdate = false; gl.shadowMap.autoUpdate = false; gl.autoClear = true;
  const sum = () => { gl.readRenderTargetPixels(rt, 0, 0, w, h, buf); let n = 0; for (let i = 0; i < buf.length; i += 4) n += THREE.DataUtils.fromHalfFloat(buf[i]!); return n / (w * h); };
  for (const mesh of list) {
    const m = mesh.material as THREE.ShaderMaterial, parent = mesh.parent!, flip = { vertexShader: m.vertexShader, uniforms: m.uniforms, side: m.side, ...COUNT }, seen = new THREE.ShaderMaterial({ ...flip, toneMapped: false, fragmentShader: m.fragmentShader.replace(/void main\(/, 'void main_(') + tail('main_(); vec4 q=abs(gl_FragColor); gl_FragColor=vec4(max(max(q.r,q.g),max(q.b,q.a))>.002?1.:0.);') }), all = new THREE.ShaderMaterial({ ...flip, fragmentShader: tail('gl_FragColor=vec4(1.);') });
    const draw = (x: THREE.Material) => { mesh.material = x; gl.setRenderTarget(rt); gl.setClearColor(0, 0); gl.render(solo, cam); }; solo.add(mesh); const was = gl.info.render.triangles; draw(all); const a = sum(), t = gl.info.render.triangles - was; /* zählt fort, der Renderer setzt selbst zurück */ draw(seen); const s = sum(); let ms = 0;
    if (repeat) { ms = 1e9; mesh.material = m; for (let i = 0; i < repeat; i++) { const t0 = performance.now(); for (let k = 0; k < 4; k++) draw(m); gl.readRenderTargetPixels(rt, 0, 0, 1, 1, one); ms = Math.min(ms, (performance.now() - t0) / 4); } }
    mesh.material = m; parent.add(mesh); seen.dispose(); all.dispose(); out.push({ name: NAMES.find(([q]) => q.test(m.fragmentShader))?.[1] ?? `#${m.fragmentShader.length}`, all: a, seen: s, ms, tris: t });
  }
  rt.dispose(); gl.setRenderTarget(target); gl.autoClear = auto; gl.shadowMap.autoUpdate = shadow; return out;
}
