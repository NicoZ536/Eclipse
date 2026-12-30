import type * as T from 'three';
import { fetchPlans } from '../../../../render/props/plans';
import { plansOf, planSteps } from '../../../../render/props/plans';
import { propFiles } from '../../../../render/props/imported';
import { objectsView } from '../../../../pack/view/objects';
import { findDef, propGeometry, propStages } from '../../../../render/props';
import type { Theme } from '../../../../render/environment/theme';
import type { Steps } from '../../../../render/figures/core/tables';

/** Modelle der Requisiten, wie das Spiel sie baut. Manche Baupläne und Dateien lädt es erst mit dem Gebiet; hier kommen sie auf Wunsch. */
export interface Model { geo: T.BufferGeometry; tall: boolean }
export function run<R>(s: Steps<R>): Promise<R> { return new Promise((ok, no) => { const go = () => { const end = performance.now() + 5; try { for (;;) { const r = s.next(); if (r.done) return ok(r.value); if (r.value === 'wait') { setTimeout(go, 30); return; } if (performance.now() > end) { requestAnimationFrame(go); return; } } } catch (e) { no(e instanceof Error ? e : new Error(String(e))); } }; go(); }); }
const asked = new Map<string, Promise<void>>();
type Item = { kind: string; variant?: number };
export async function loadModels(items: readonly Item[], theme: Theme): Promise<void> { await Promise.all([...new Map(items.map((i) => [`${theme.id}/${i.kind}/${i.variant ?? 0}`, i]))].map(([k, i]) => { let p = asked.get(k); if (!p) asked.set(k, (p = run((function* (): Steps { yield* planSteps(plansOf([i as never])); yield* propFiles([i], theme.id); })()))); return p; })); }
const defOf = (kind: string) => { try { return findDef(kind); } catch { return undefined; } };
export function modelOf(kind: string, variant: number, theme: Theme): Model | null { const d = defOf(kind); if (!d) return null; const geo = objectsView.now?.whole(kind, variant, theme) ?? propGeometry(kind, variant, theme); if (!geo.boundingBox) geo.computeBoundingBox(); return { geo, tall: !!d.tall }; }
export const stagesOf = (g: T.BufferGeometry, tier: 'low' | 'medium' | 'high') => propStages(g, tier);
/** Zahl der Spielarten; 0 = Modell unbekannt */ export const variantsOf = (kind: string) => defOf(kind)?.n ?? 0;
/** Wartet, bis alle Baupläne da sind (Palette) */
export async function allPlans(): Promise<void> { for (const end = performance.now() + 60_000; !fetchPlans() && performance.now() < end; ) await new Promise((r) => setTimeout(r, 60)); }

const VERT = 'attribute vec4 aCol,aMat; varying vec3 vC,vN; varying float vG; void main(){ vC=aCol.rgb*aCol.rgb*(.45+.55*min(1.,aCol.a*1.25)); vG=aMat.x; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const FRAG = 'varying vec3 vC,vN; varying float vG; void main(){ vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.); float l=.42+.75*max(0.,dot(n,normalize(vec3(-.35,.8,.55))))+.18*max(0.,n.y); vec3 c=vC*l+vC*vG*1.2; gl_FragColor=vec4(pow(min(c,1.),vec3(1./2.2)),1.); }';
/** Zeichnet Vorschaubilder mit der Grafikkarte des Spiels in ein eigenes Bildziel. */
export class Thumbs {
  private made = new Map<string, Promise<string>>(); private line: (() => void)[] = []; private target: T.WebGLRenderTarget | null = null; private mat: T.ShaderMaterial | null = null;
  constructor(private THREE: typeof T, private gl: T.WebGLRenderer, private size = 96) {}
  /** höchstens zwei je Bild */ work() { for (let i = 0; i < 2; i++) this.line.shift()?.(); }
  of(kind: string, variant: number, theme: Theme): Promise<string> { const k = `${theme.id}/${kind}/${variant}`; let p = this.made.get(k); if (!p) { p = loadModels([{ kind, variant }], theme).catch(() => {}).then(() => new Promise<string>((ok) => { this.line.push(() => { try { ok(this.draw(kind, variant, theme)); } catch (e) { console.warn(`Vorschaubild ${kind}`, e); ok(''); } }); })); this.made.set(k, p); } return p; }
  private draw(kind: string, variant: number, theme: Theme): string {
    const m = modelOf(kind, variant, theme); if (!m) return ''; const { THREE, gl, size } = this, t = (this.target ??= new THREE.WebGLRenderTarget(size, size, { samples: 4 })), mat = (this.mat ??= new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide })), mesh = new THREE.Mesh(m.geo, mat), scene = new THREE.Scene(); scene.add(mesh); mesh.rotation.y = 0.5;
    const ball = new THREE.Box3().setFromObject(mesh).getBoundingSphere(new THREE.Sphere()), r = ball.radius * 0.92 || 1, cam = new THREE.OrthographicCamera(-r, r, r, -r, 0.01, r * 12); cam.position.copy(ball.center).add(new THREE.Vector3(1, 0.85, 1).normalize().multiplyScalar(r * 5)); cam.lookAt(ball.center);
    const was = gl.getRenderTarget(), color = gl.getClearColor(new THREE.Color()), alpha = gl.getClearAlpha(), auto = gl.autoClear, shadow = gl.shadowMap.autoUpdate, tone = gl.toneMapping, px = new Uint8Array(size * size * 4);
    try { gl.autoClear = true; gl.shadowMap.autoUpdate = false; gl.toneMapping = THREE.NoToneMapping; gl.setRenderTarget(t); gl.setClearColor(0, 0); gl.clear(); gl.render(scene, cam); gl.readRenderTargetPixels(t, 0, 0, size, size, px); } finally { gl.setRenderTarget(was); gl.setClearColor(color, alpha); gl.autoClear = auto; gl.shadowMap.autoUpdate = shadow; gl.toneMapping = tone; }
    const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d')!, img = x.createImageData(size, size); for (let y = 0; y < size; y++) img.data.set(px.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4); x.putImageData(img, 0, 0); return c.toDataURL();
  }
}
