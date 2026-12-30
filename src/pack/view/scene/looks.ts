import type * as T from 'three';
import type { WorldUniforms } from '../../../render/core/world';
import { worldMaterial } from '../../../render/core/world';
import type { ViewHost } from '../../section';
import { MODEL_FORM, OWN_EFFECT, isModelRef } from '../../shape/scene';
import { effectsView } from '../effects';
import type { Thing } from '../../sim/scene/place';
import { models } from './models';

/** Aussehen eines eigenen Objekts. `lay` setzt nur die Lage neu, `update` läuft je Bild. */
export interface Look { root: T.Object3D; key: string; lay(t: Pick<Thing, 'at' | 'rot' | 'size'>): void; update?(time: number): void; dispose(): void }
const RAD = Math.PI / 180, SEGMENTS = 24;

export function geometryOf(THREE: typeof T, form: string): T.BufferGeometry {
  switch (form) {
    case 'sphere': return new THREE.SphereGeometry(0.5, SEGMENTS, 16); case 'cylinder': return new THREE.CylinderGeometry(0.5, 0.5, 1, SEGMENTS); case 'cone': return new THREE.ConeGeometry(0.5, 1, SEGMENTS);
    case 'plane': { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); return g; }
    case 'wedge': { const g = new THREE.BufferGeometry(), a = [-0.5, -0.5, 0.5], b = [0.5, -0.5, 0.5], c = [-0.5, -0.5, -0.5], d = [0.5, -0.5, -0.5], e = [-0.5, 0.5, -0.5], f = [0.5, 0.5, -0.5]; g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, f, a, f, e, c, e, f, c, f, d, a, e, c, b, d, f, a, c, d, a, d, b].flat(), 3)); g.computeVertexNormals(); return g; }
    default: return new THREE.BoxGeometry(1, 1, 1);
  }
}
/** Gibt einem Netz die Angaben, die das Weltmaterial erwartet: Farbe (Wurzel, linear), Leuchten, Oberfläche, Glanz */
function paint(THREE: typeof T, g: T.BufferGeometry, color: string, glow: number, gloss: number) { const n = g.attributes.position!.count, c = new THREE.Color(color), col = new Float32Array(n * 4), mat = new Float32Array(n * 4); for (let i = 0; i < n; i++) { col.set([Math.sqrt(c.r), Math.sqrt(c.g), Math.sqrt(c.b), 0.8], i * 4); mat.set([glow, 0, 0, gloss], i * 4); } g.setAttribute('aCol', new THREE.BufferAttribute(col, 4)); g.setAttribute('aMat', new THREE.BufferAttribute(mat, 4)); g.setAttribute('aUv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); }

export function looks(host: ViewHost): (t: Thing) => Look | null {
  const { THREE } = host, inner = host.render as unknown as { u: WorldUniforms; lights: { skip: { value: number } } }; let solid: T.Material | null = null, tier = -1;
  // Die Zahl der Figurenlichter steht fest im Shader: Ein neuer Grafikmodus braucht ein neues Material
  const material = () => { const skip = inner.lights.skip.value; if (!solid || tier !== skip) { tier = skip; solid = worldMaterial(inner.u, inner.lights.skip, { firm: true, dim: true, side: THREE.DoubleSide }); } return solid; };
  const turn = (o: T.Object3D, t: Pick<Thing, 'at' | 'rot'>) => { o.position.set(...t.at); o.rotation.set(t.rot[0] * RAD, t.rot[1] * RAD, t.rot[2] * RAD, 'YXZ'); };
  const model = models(host);
  const shapeLook = (t: Thing): Look => { if (t.p.form === MODEL_FORM && isModelRef(t.p.file)) return modelLook(t, t.p.file); const g = geometryOf(THREE, String(t.p.form)); paint(THREE, g, String(t.p.color), Number(t.p.glow), Number(t.p.gloss)); const m = new THREE.Mesh(g, material()); m.castShadow = m.receiveShadow = true; m.renderOrder = -5; const lay: Look['lay'] = (q) => { turn(m, q); m.scale.set(...q.size); }; lay(t); return { root: m, key: '', lay, dispose: () => g.dispose() }; };
  /** Eigenes Netz: Bis die Datei da ist, steht dort nichts; ist sie unlesbar, zeigt ein schlichter Körper die Stelle. */
  const modelLook = (t: Thing, file: string): Look => {
    const root = new THREE.Group(); let own: T.BufferGeometry | null = null; const show = (g: T.BufferGeometry) => { root.clear(); const m = new THREE.Mesh(g, material()); m.castShadow = m.receiveShadow = true; m.renderOrder = -5; root.add(m); };
    const stop = model(file, show, () => { own = geometryOf(THREE, 'box'); paint(THREE, own, String(t.p.color), 0, 0); show(own); }), lay: Look['lay'] = (q) => { turn(root, q); root.scale.set(...q.size); }; lay(t); return { root, key: '', lay, dispose: () => { stop(); own?.dispose(); } };
  };
  /** Eigener Effekt an fester Stelle: beginnt von vorn, sobald seine Runde um ist. Wer näher kommt, sieht ihn; weit weg entsteht nichts. */
  const effectLook = (t: Thing): Look => { const root = new THREE.Group(); let next = 0, q: Pick<Thing, 'at' | 'rot' | 'size'> = t; const id = String(t.p.effect ?? ''), k = Number(t.p.scale ?? 1); return { root, key: '', lay: (n) => { q = n; root.position.set(...n.at); }, update: (time) => { const v = effectsView.now; if (!id || !v || time < next) return; next = time + v.every(id) + Number(t.p.pause ?? 0); v.play(id, { x: q.at[0], y: q.at[1], z: q.at[2], dir: q.rot[1] * RAD, size: k }); }, dispose: () => {} }; };
  const lamp = (t: Thing): Look | null => {
    if (t.p.type === 'point') return null; const root = new THREE.Group(), c = String(t.p.color), i = Number(t.p.intensity), sun = t.p.type === 'sun' ? new THREE.DirectionalLight(c, i * 0.12) : null, spot = sun ? null : new THREE.SpotLight(c, i * 6, Number(t.p.range), Math.min(1.5, (Number(t.p.angle) / 2) * RAD), Number(t.p.soft), 1.6), l = (sun ?? spot)!;
    root.add(l, l.target); l.target.position.set(0, -1, 0); const lay: Look['lay'] = (q) => turn(root, q); lay(t); return { root, key: '', lay, dispose: () => l.dispose() };
  };
  return (t) => (t.kind === 'shape' ? shapeLook(t) : t.kind === 'light' ? lamp(t) : t.kind === 'particles' ? (t.p.style === OWN_EFFECT ? effectLook(t) : particles(THREE, t)) : null);
}

/** Bewegung je Art: Flattern, Schlingern, weicher Rand, additiv */
const STYLE: Record<string, [sway: number, spin: number, soft: number, add: number, shape: 0 | 1 | 2]> = { embers: [0.5, 1, 0.35, 1, 0], sparks: [1.4, 3, 0.15, 1, 0], smoke: [0.5, 0.3, 1, 0, 0], dust: [0.4, 0.4, 0.8, 0, 0], fireflies: [1.2, 0.8, 0.5, 1, 0], leaves: [0.9, 1.6, 0.1, 0, 1], snow: [0.5, 0.7, 0.4, 0, 0], bubbles: [0.3, 1.2, 0.1, 0, 2] };
const VERTEX = /* glsl */`
attribute vec4 aSeed; uniform float uTime,uLife,uRise,uDrift,uDot,uSway,uSpin; uniform vec3 uSize; varying float vA,vS; varying vec2 vP;
void main(){ float t=fract(aSeed.w+uTime/uLife); float age=t*uLife; vec3 p=(aSeed.xyz-.5)*uSize; p.y+=uRise*age; float a=aSeed.w*6.283+aSeed.x*17.; p.x+=sin(uTime*uSpin+a)*uSway*.35*(.4+t)+uDrift*age; p.z+=cos(uTime*uSpin*.83+a*1.7)*uSway*.35*(.4+t);
 vA=smoothstep(0.,.15,t)*smoothstep(1.,.6,t); vS=aSeed.y; float an=a+uTime*uSpin*.6; vec2 q=position.xy*uDot*(.6+.8*aSeed.z); vP=position.xy; q=mat2(cos(an),-sin(an),sin(an),cos(an))*q; vec4 mv=modelViewMatrix*vec4(p,1.); mv.xy+=q; gl_Position=projectionMatrix*mv; }`;
const FRAGMENT = /* glsl */`
uniform vec3 uColor; uniform float uSoft,uAdd,uForm,uTime; varying float vA,vS; varying vec2 vP;
void main(){ float r=length(uForm==1.?vP*vec2(1.,2.1):vP),k=smoothstep(1.,1.-uSoft,r); if(uForm==2.) k*=smoothstep(.62,.9,r)+.18; k*=vA; if(uAdd>0.) k*=.75+.25*sin(uTime*7.+vS*40.); if(k<.01) discard; gl_FragColor=vec4(uColor*(uAdd>0.?1.7:.75+.5*vS),k*(uSoft>.9?.35:.9));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
/** Partikel, vollständig auf der Grafikkarte bewegt: Jeder kennt nur seinen Startwert. */
export function particles(THREE: typeof T, t: Thing): Look {
  const n = Math.round(Number(t.p.count)), [sway, spin, soft, add, form] = STYLE[String(t.p.style)] ?? STYLE.embers!, g = new THREE.InstancedBufferGeometry(), seed = new Float32Array(n * 4); let s = 7; for (let i = 0; i < seed.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; seed[i] = s / 4294967296; }
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4)); g.instanceCount = n;
  const u = { uTime: { value: 0 }, uLife: { value: Number(t.p.life) }, uRise: { value: Number(t.p.rise) }, uDrift: { value: Number(t.p.drift) }, uDot: { value: Number(t.p.dot) }, uSway: { value: sway }, uSpin: { value: spin }, uSize: { value: new THREE.Vector3(...t.size) }, uColor: { value: new THREE.Color(String(t.p.color)) }, uSoft: { value: soft }, uAdd: { value: add }, uForm: { value: form } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); m.frustumCulled = false; m.renderOrder = 7; const lay: Look['lay'] = (q) => { m.position.set(...q.at); m.rotation.y = q.rot[1] * RAD; u.uSize.value.set(...q.size); }; lay(t);
  return { root: m, key: '', lay, update: (time) => { u.uTime.value = time; }, dispose: () => { g.dispose(); m.material.dispose(); } };
}
