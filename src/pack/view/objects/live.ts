/** Teile, die sich bewegen oder ein eigenes Bild tragen: je Ding der Karte ein eigenes Netz neben den Stapeln des Spiels. Dazu die Klänge der Gegenstände. */
import * as THREE from 'three';
import type { PropPlacement } from '../../../contracts/sim';
import type { Desk } from '../../../audio/desk';
import type { WorldUniforms } from '../../../render/core/world';
import { worldMaterial } from '../../../render/core/world';
import { propY } from '../../../render/environment/field';
import type { Environment } from '../../../render/environment';
import { packFiles } from '../../files';
import type { ViewHost } from '../../section';
import { type ObjectDoc, isOwnKind } from '../../shape/objects';
import { assetId, isAssetRef } from '../../shape/sounds';
import { addressOfPath } from '../assets';
import { type Live, compile, movingAt, poseAt, toGeometry } from './build';
import { type M34, mul } from './mesh';
import { sources, themeFor } from './sources';

interface Inside { scene: THREE.Scene; u: WorldUniforms; lights: { skip: { value: number } }; env: Environment | null; q: { shadows: boolean }; rig: { cam: THREE.PerspectiveCamera; focus: { x: number; z: number } } }
/** Weiter entfernte Teile ruhen (m) */ const NEAR = 46, /** so viele Klänge zugleich */ VOICES = 6;
/** Bild auf dem Weltmaterial: dieselbe Schraffur, dasselbe Licht, nur die Farbe kommt aus der Datei. Blasser als die Vorlage, wie jede Farbe des Spiels. */
export function pictureMaterial(u: WorldUniforms, skip: { value: number }, map: THREE.Texture): THREE.MeshLambertMaterial {
  const m = worldMaterial(u, skip, { firm: true, dim: true, side: THREE.DoubleSide, key: 'bild', vhead: 'attribute vec2 aPic; varying vec2 vPic;', vertex: 'vPic=aPic;', head: 'uniform sampler2D uPic; varying vec2 vPic;', fragColor: 'vec4 pc=texture2D(uPic,vPic); { float pl=dot(pc.rgb,vec3(.3,.55,.15)); vec3 pw=mix(vec3(pl),pc.rgb,.78)*.86+.1; alb=mix(alb,pw,pc.a); }' }), build = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { build.call(m, s, r); s.uniforms.uPic = { value: map }; }; return m;
}
const pictures = new Map<string, THREE.Texture>();
/** Bild einer Datei, je Verweis einmal geladen */
export function pictureOf(ref: string, tile: boolean, done: () => void = () => {}): THREE.Texture {
  const url = isAssetRef(ref) ? packFiles.get(assetId(ref)) : addressOfPath(ref), key = `${ref}|${url}|${tile}`; let t = pictures.get(key); if (t) return t; t = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = tile ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = 4; pictures.set(key, t);
  if (url) { const img = new Image(); img.onload = () => { const k = Math.min(1, 1024 / Math.max(img.width || 512, img.height || 512)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round((img.width || 512) * k)); c.height = Math.max(1, Math.round((img.height || 512) * k)); c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height); t.image = c; t.needsUpdate = true; done(); }; img.onerror = () => console.warn(`Bild ${ref} lässt sich nicht laden`); img.src = url; }
  return t;
}
export const setMatrix = (o: THREE.Object3D, m: M34) => { o.matrix.set(m[0]!, m[1]!, m[2]!, m[3]!, m[4]!, m[5]!, m[6]!, m[7]!, m[8]!, m[9]!, m[10]!, m[11]!, 0, 0, 0, 1); o.matrixWorldNeedsUpdate = true; };
/** Netz eines beweglichen oder bebilderten Teils */
export function liveGeometry(l: Live): THREE.BufferGeometry { const g = toGeometry(l.mesh); if (l.pic) g.setAttribute('aPic', new THREE.BufferAttribute(l.pic, 2)); return g; }

interface Model { doc: ObjectDoc; parts: { l: Live; geo: THREE.BufferGeometry; mat: THREE.Material | null }[] }
interface Stand { p: PropPlacement; doc: ObjectDoc; root: THREE.Group; parts: { o: THREE.Mesh; l: Live }[]; /** 0 = zu, sonst Zeit seit dem Öffnen */ t: number; /** Takt versetzt, damit Nachbarn nicht im Gleichschritt gehen */ ph: number }
export class LiveParts {
  private group = new THREE.Group(); private stands: Stand[] = []; private noisy: { p: PropPlacement; doc: ObjectDoc; i: number }[] = []; private models = new Map<string, Model>(); private map: unknown = null; private env: unknown = null; private stale = true; private time = 0; private solid: THREE.Material | null = null; private tier = -1; private due = new Map<string, number>();
  constructor(private host: ViewHost, private docOf: (kind: string, variant: number) => ObjectDoc | null) { this.group.name = 'pack.objects'; host.on('frame', ({ dt }) => this.frame(dt)); host.on('world', () => this.reset()); }
  private get r(): Inside { return this.host.render as unknown as Inside; } get count() { return this.stands.reduce((n, s) => n + s.parts.length, 0); }
  reset() { this.stale = true; }
  private clear() { for (const m of this.models.values()) for (const p of m.parts) { p.geo.dispose(); p.mat?.dispose(); } this.models.clear(); this.stands = []; this.noisy = []; this.group.clear(); this.group.removeFromParent(); }
  private material(): THREE.Material { const { u, lights } = this.r; if (!this.solid || this.tier !== lights.skip.value) { this.tier = lights.skip.value; this.solid = worldMaterial(u, lights.skip, { firm: true, dim: true, side: THREE.DoubleSide }); } return this.solid; }
  private build() {
    this.clear(); const w = this.host.world, { env, q, lights, u } = this.r; this.stale = false; this.map = w?.map; this.env = env; if (!w || !env) return; const theme = env.theme, seen = new Map<string, number>();
    for (const p of w.map.props) {
      if (p.hidden) continue; const n = isOwnKind(p.kind) ? 0 : p.variant, doc = this.docOf(p.kind, n); if (!doc) continue; if (doc.noises?.length) doc.noises.forEach((_, i) => this.noisy.push({ p, doc, i })); const key = `${p.kind}/${n}`; let m = this.models.get(key);
      if (!m) { const c = compile(doc, sources.get, theme, themeFor(doc.region)); if (c.missing.length) this.retry(); this.models.set(key, (m = { doc, parts: c.live.map((l) => ({ l, geo: liveGeometry(l), mat: l.picture ? pictureMaterial(u, lights.skip, pictureOf(l.picture.ref, l.picture.tile > 0 || l.picture.side === 'all')) : null })) })); }
      if (!m.parts.length) continue; const root = new THREE.Group(); root.position.set(p.x, propY(env.field, p), p.z); root.rotation.y = p.rot; root.scale.setScalar(p.scale); const nr = (seen.get(key) ?? 0) + 1; seen.set(key, nr);
      const parts = m.parts.map(({ l, geo, mat }) => { const o = new THREE.Mesh(geo, mat ?? this.material()); o.castShadow = q.shadows; o.receiveShadow = true; o.renderOrder = -5; o.matrixAutoUpdate = false; o.frustumCulled = !l.moves; root.add(o); return { o, l }; }); this.stands.push({ p, doc, root, parts, t: 0, ph: (nr * 0.618) % 1 }); this.group.add(root);
    } if (this.stands.length) this.r.scene.add(this.group);
  }
  /** Eine Vorlage fehlt noch in diesem Gebiet: gleich noch einmal */ private retry() { setTimeout(() => this.reset(), 400); }
  private frame(dt: number) {
    const w = this.host.world, { env, rig } = this.r; if (!w) { if (this.stands.length || this.noisy.length) this.clear(); return; } if (this.stale || w.map !== this.map || env !== this.env) this.build(); this.time += dt; if (!this.stands.length && !this.noisy.length) return;
    const heroes = w.state.actors.filter((a) => a.kind === 'player' && !a.dead), { x: fx, z: fz } = rig.focus;
    for (const s of this.stands) {
      if (Math.hypot(s.p.x - fx, s.p.z - fz) > NEAR) continue; const close = (r: number) => heroes.some((h) => Math.hypot(h.x - s.p.x, h.z - s.p.z) < r * Math.max(1, s.p.scale));
      for (const { o, l } of s.parts) { if (!l.moves) continue; setMatrix(o, mul(movingAt(s.doc, l.id, (k, m) => { if (m.when === 'always') return poseAt(m, this.time + s.ph * m.dur); const key = `${k}`, t = this.opened(s, key, close(m.near), m.dur, dt); return poseAt(m, t, true); }), l.back)); }
    }
    const desk = (this.host.audio as unknown as { desk?: Desk }).desk; if (!desk) return; const at = this.noisy.map((n) => { const q = n.doc.noises![n.i]!, s = Math.sin(n.p.rot) * n.p.scale, c = Math.cos(n.p.rot) * n.p.scale; return { q, x: n.p.x + q.x * c + q.z * s, z: n.p.z + q.z * c - q.x * s }; }).filter((n) => Math.hypot(n.x - fx, n.z - fz) < n.q.range + 6).sort((a, b) => Math.hypot(a.x - fx, a.z - fz) - Math.hypot(b.x - fx, b.z - fz)).slice(0, VOICES);
    for (const { q, x, z } of at) { const id = `gegenstand:${x.toFixed(1)},${z.toFixed(1)},${q.name}`, cue = { name: q.name, bus: 'air' as const, at: { x, z }, db: q.db, range: q.range, rate: 1 }; if (!q.every) { desk.loop(id, cue); continue; } const next = this.due.get(id); if (next !== undefined && this.time < next && next - this.time <= q.every) continue; this.due.set(id, this.time + q.every); if (next !== undefined) desk.play({ ...cue, prio: 1, limits: [] }); }
  }
  private doors = new WeakMap<Stand, Map<string, { t: number; at: number }>>();
  /** Zeit einer Bewegung, die bei Annäherung vorwärts und danach rückwärts läuft; mehrere Netze desselben Teils teilen sich den Stand */
  private opened(s: Stand, key: string, on: boolean, dur: number, dt: number): number { let l = this.doors.get(s); if (!l) this.doors.set(s, (l = new Map())); let d = l.get(key); if (!d) l.set(key, (d = { t: 0, at: -1 })); if (d.at !== this.time) { d.at = this.time; d.t = Math.max(0, Math.min(dur, d.t + (on ? dt : -dt))); } return d.t; }
}
