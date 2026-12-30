import * as THREE from 'three';
import type { AnimClip, RegionId } from '../../../../contracts/ids';
import type { Actor, FigureLook } from '../../../../contracts/sim';
import { installShadowOnly } from '../../../../render/core/shadowOnly';
import { createTextures } from '../../../../render/core/textures';
import { createWorldUniforms, worldMaterial } from '../../../../render/core/world';
import { THEMES } from '../../../../render/environment/theme';
import { createFigure, createNpcFigure, type Figure } from '../../../../render/figures';
import { IDLE_ACTOR, type RiggedFigure } from '../../../../render/figures/figure';
import { fetchFigures, figureReady, packFailed } from '../../../../render/figures/packs';
import { importedFile, importedSettled } from '../../../../render/imported';
import { type MeshData, decodeModel } from '../../../../render/imported/format';
import { filesOfFigure } from '../../../../render/figures/imported';
import { objectsView } from '../../../../pack/view/objects';
import { fetchPlan, propFiles, propGeometry } from './props';
import { qualityFor } from '../../../../render/quality';
import { engraveUniforms } from '../../../../render/style/engraving';
import type { Kit } from '../../../game/kit';

/** Was die Vorschau zeigt: Figur und Requisite, wie das Spiel sie baut, oder die Modelldatei selbst */
export type Subject = { type: 'figure'; id: string } | { type: 'prop'; id: string; variant?: number; region?: RegionId } | { type: 'file'; name: string } | { type: 'bin'; url: string };
export interface Shown { /** Dreiecke der gezeigten Stufe */ tris: number; points: number; bones: string[]; height: number; width: number; clips: string[]; moves: string[]; level: number }
export interface Looks { wire: boolean; bones: boolean; spin: boolean; /** 0 nah, 1 Spielansicht, 2 fern */ level: 0 | 1 | 2; /** ohne Farben */ clay: boolean }
export const CLIPS: AnimClip[] = ['idle', 'walk', 'run', 'sprint', 'dodge', 'attack1', 'attack2', 'attack3', 'heavy', 'thrust', 'sweep', 'slam', 'spin', 'leap', 'dash', 'cast', 'castUp', 'castGround', 'channel', 'summon', 'throw', 'bow', 'shout', 'roar', 'guard', 'parry', 'hit', 'stagger', 'stun', 'downed', 'death', 'revive', 'interact', 'spawn', 'victory'];
const ONCE = new Set<string>(['dodge', 'attack1', 'attack2', 'attack3', 'heavy', 'thrust', 'sweep', 'slam', 'spin', 'leap', 'dash', 'cast', 'castUp', 'castGround', 'channel', 'summon', 'throw', 'bow', 'shout', 'roar', 'parry']), LONG: Record<string, number> = { dodge: 0.42, hit: 0.35, stagger: 1.1, death: 1.2, revive: 0.8, spawn: 0.9 }, SPEED: Record<string, number> = { walk: 1.7, run: 4.6, sprint: 7 }, PHASE = [0.3, 0.18, 0.42] as const;
const WEAPON: Record<string, FigureLook['weapon']> = { guardian: 'sword_shield', shade: 'daggers', arcanist: 'staff', soulcaller: 'soulstaff', c_guardian: 'sword_shield', c_arcanist: 'staff', c_hunter: 'bow', c_healer: 'soulstaff' };
export const lookOf = (id: string): FigureLook | null => (WEAPON[id] ? { weapon: WEAPON[id]!, armorTier: 2, weaponTier: 2, tint: '#2f5fb0' } : null);

/** Gemeinsame Bühne: ein Zeichner mit eigener Leinwand, damit das Bild des Spiels unberührt bleibt. Entsteht erst mit der ersten Vorschau. */
class Stage {
  readonly gl: THREE.WebGLRenderer; readonly scene = new THREE.Scene(); readonly cam = new THREE.PerspectiveCamera(30, 1, 0.05, 400); readonly world = createWorldUniforms(); readonly material: THREE.MeshLambertMaterial; readonly sun = new THREE.DirectionalLight('#fff3e2', 2.9); readonly canvas = document.createElement('canvas');
  constructor() {
    this.gl = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true, preserveDrawingBuffer: true }); this.gl.shadowMap.enabled = true; installShadowOnly(this.gl); this.gl.setClearColor(0, 0); this.gl.toneMapping = THREE.NeutralToneMapping; const { sun, world } = this; sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = 0.03; sun.shadow.bias = -0.0008; this.scene.add(sun, sun.target, new THREE.HemisphereLight('#a19fc8', '#6a5e6a', 1.35));
    const tex = createTextures(this.gl), blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); blank.needsUpdate = true; world.uLightMap.value = blank; world.uDetail.value = tex.detail.texture; world.uHero.value.set(1e4, 0, 1e4); world.uFogP.value.set(900, 1000, 0, 0); world.uMood.value.w = 0; world.uMoonCol.value.copy(sun.color); world.uRim.value.copy(sun.color).multiplyScalar(0.3); this.material = worldMaterial(world, { value: 0 }, { side: THREE.DoubleSide, firm: true });
  }
  /** Stichlinien richten sich nach der Bildgröße; das Spiel teilt sich diese Werte und bekommt sie zurück. */
  draw(w: number, h: number, line = 1) { const u = engraveUniforms, was = [u.uResolution.value.x, u.uResolution.value.y, u.uLinePx.value, u.uOutlinePx.value] as const, ink = u.uInk.value.clone(); if (this.canvas.width !== w || this.canvas.height !== h) this.gl.setSize(w, h, false); u.uResolution.value.set(w, h); u.uInk.value.set('#160f24'); u.uLinePx.value = 4.4 * line; u.uOutlinePx.value = 1.25 * line; try { this.gl.render(this.scene, this.cam); } finally { u.uResolution.value.set(was[0], was[1]); u.uLinePx.value = was[2]; u.uOutlinePx.value = was[3]; u.uInk.value.copy(ink); } }
}
let stage: Stage | null = null; const theStage = () => (stage ??= new Stage());

interface Scene { root: THREE.Group; shown: Shown; /** Höhe des Bildausschnitts, wenn mehr hineinragt als die Standhöhe (Geweih, Stab) */ frame?: number; step(dt: number, looks: Looks, clip: string): void; free(): void }
async function until(ok: () => boolean, ms = 20_000) { const from = performance.now(); while (!ok()) { if (performance.now() - from > ms) return false; await new Promise((r) => setTimeout(r, 40)); } return true; }
/** Netz einer Modelldatei: jede Stufe einzeln, eigene Farben */
export function meshOf(d: MeshData, level: 0 | 1 | 2): THREE.BufferGeometry { const g = new THREE.BufferGeometry(), col = new Float32Array(d.n * 3); for (let i = 0; i < d.n; i++) { const l = d.looks[d.look[i]!]!, s = Math.min(1.15, (d.shade[i]! / 255) * 1.4); for (let k = 0; k < 3; k++) col[i * 3 + k] = l.c[k]! * s; } g.setAttribute('position', new THREE.BufferAttribute(d.position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(d.normal, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(new THREE.BufferAttribute(d.lists[level], 1)); return g; }

async function fileScene(d: MeshData): Promise<Scene> {
  const root = new THREE.Group(), geo = ([0, 1, 2] as const).map((l) => meshOf(d, l)), mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), clay = new THREE.MeshLambertMaterial({ color: '#c9bfae', side: THREE.DoubleSide }), wire = new THREE.MeshBasicMaterial({ color: '#7fd0ff', wireframe: true }), mesh = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(geo[0]!, mat); root.add(mesh); const box = new THREE.Box3().setFromBufferAttribute(geo[0]!.getAttribute('position') as THREE.BufferAttribute), size = box.getSize(new THREE.Vector3()), points = new THREE.Group(); root.add(points);
  if (d.bones && d.rest) { const p = new Float32Array(d.rest), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); points.add(new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffb84a', size: 6, sizeAttenuation: false, depthTest: false }))); }
  const shown: Shown = { tris: d.lists[0].length / 3, points: d.n, bones: d.bones ?? [], height: size.y, width: Math.max(size.x, size.z), clips: [], moves: [], level: 0 };
  return { root, shown, step(_dt, l) { mesh.geometry = geo[l.level]!; mesh.material = l.wire ? wire : l.clay ? clay : mat; points.visible = l.bones; shown.level = l.level; shown.tris = d.lists[l.level].length / 3; }, free() { for (const g of geo) g.dispose(); for (const m of [mat, clay, wire]) m.dispose(); } };
}
async function figureScene(id: string): Promise<Scene> {
  const look = lookOf(id), q = { ...qualityFor('high'), outline: 'hull' as const }; fetchFigures([id]); if (!(await until(() => figureReady(id) || packFailed(id)))) throw new Error('Die Figur ließ sich nicht laden.'); const files = filesOfFigure(id, look ?? { weapon: 'none', armorTier: 1, weaponTier: 1, tint: '#5a3fa0' }); for (const f of files) importedFile(f); await until(() => files.every(importedSettled));
  const a = { ...IDLE_ACTOR, kind: look ? 'player' : 'enemy', team: look ? 'heroes' : 'foes', defId: id, look, hp: 100, stats: { maxHp: 100 }, statuses: [], elite: [], anim: { clip: 'idle', t: 0, dur: 0, seq: 0 } } as unknown as Actor, f: Figure = id.startsWith('npc_') ? createNpcFigure(id.slice(4), q, 0.95) : createFigure(a, q), rig = f as unknown as RiggedFigure, root = new THREE.Group(); root.add(f.root); let now = '', seq = 1;
  const m = rig.model, geo = m.solid ?? m.geometry, lines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#ffb84a', depthTest: false, transparent: true })), joints = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: '#fff', size: 4, sizeAttenuation: false, depthTest: false, transparent: true })); lines.renderOrder = joints.renderOrder = 9; lines.frustumCulled = joints.frustumCulled = false; rig.mesh.parent?.add(lines, joints);
  const parents = m.rig.parent, pairs: [number, number][] = []; for (let i = 0; i < m.rig.names.length; i++) if (parents[i]! >= 0) pairs.push([i, parents[i]!]); lines.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pairs.length * 6), 3)); joints.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(m.rig.names.length * 3), 3));
  const shown: Shown = { tris: ((geo.userData.body as number | undefined) ?? geo.index?.count ?? 0) / 3, points: geo.getAttribute('position').count, bones: [...m.rig.names], height: m.height * (m.size ?? 1), width: m.height * 0.9, clips: CLIPS, moves: Object.keys(m.moves ?? {}), level: 0 };
  const start = (c: string) => { now = c; const move = c.startsWith('@'), name = move ? c.slice(1) : c, dur = PHASE[0] + PHASE[1] + PHASE[2]; a.dead = c === 'death'; a.deadT = 0; a.downed = c === 'downed'; a.guarding = c === 'guard'; a.anim = { clip: (move ? 'attack1' : c) as AnimClip, t: 0, dur: move || ONCE.has(c) ? dur : LONG[c] ?? 0, seq: ++seq }; a.action = move || ONCE.has(c) ? { id: move ? name : 'editor', phase: 'windup', t: 0, windup: PHASE[0], active: PHASE[1], recover: PHASE[2], aim: 0, aimX: 0, aimZ: 3, targetId: 0, hit: 0 } as unknown as Actor['action'] : null; };
  const back = new THREE.Vector3(), box = new THREE.Box3().setFromBufferAttribute(geo.getAttribute('position') as THREE.BufferAttribute); let frame = Math.min(1.7, Math.max(1.08, box.max.y / m.height)) * shown.height, seen = false; return { root, shown, get frame() { return frame; }, step(dt, l, clip) {
    const goal = clip || 'idle', len = goal.startsWith('@') || ONCE.has(goal) ? PHASE[0] + PHASE[1] + PHASE[2] : LONG[goal] ?? Infinity; if (now !== goal || a.anim.t > len + 0.6) start(goal); a.anim.t += dt; if (a.action) { a.action.t += dt; if (a.action.t > len) a.action = null; } if (a.dead) a.deadT += dt; const v = SPEED[goal] ?? 0; f.root.position.z += v * dt; f.update(a, dt, null); back.set(0, 0, -f.root.position.z); root.position.copy(back);
    if (!seen && goal === 'idle') { seen = true; let top = 0; for (const b of rig.S.p) top = Math.max(top, b.y); /* wer schwebt, ragt über seine Standhöhe hinaus */ frame = Math.max(frame, Math.min(2.2 * shown.height, top * (m.size ?? 1) * 1.14)); }
    lines.visible = joints.visible = l.bones; if (l.bones) { const P = lines.geometry.getAttribute('position') as THREE.BufferAttribute, J = joints.geometry.getAttribute('position') as THREE.BufferAttribute, S = rig.S.p; pairs.forEach(([x, y], i) => { const p = S[x]!, r = S[y]!; P.setXYZ(i * 2, p.x, p.y, p.z); P.setXYZ(i * 2 + 1, r.x, r.y, r.z); }); S.forEach((p, i) => { if (i < J.count) J.setXYZ(i, p.x, p.y, p.z); }); P.needsUpdate = J.needsUpdate = true; }
    (rig.mesh.material as THREE.MeshLambertMaterial).wireframe = l.wire;
  }, free() { f.dispose(); lines.geometry.dispose(); joints.geometry.dispose(); } };
}
async function propScene(s: Extract<Subject, { type: 'prop' }>): Promise<Scene> {
  const region = s.region ?? 'woods', theme = THEMES[region]; await fetchPlan(s.id); await propFiles(s.id, s.variant ?? 0, region); const g = objectsView.now?.whole(s.id, s.variant ?? 0, theme) ?? propGeometry(s.id, s.variant ?? 0, theme), st = theStage(), root = new THREE.Group(), mesh = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(g, st.material), clay = new THREE.MeshLambertMaterial({ color: '#c9bfae', side: THREE.DoubleSide }), wire = new THREE.MeshBasicMaterial({ color: '#7fd0ff', wireframe: true }); mesh.castShadow = mesh.receiveShadow = true; root.add(mesh); if (!g.boundingBox) g.computeBoundingBox(); const size = g.boundingBox!.getSize(new THREE.Vector3());
  const shown: Shown = { tris: (g.index?.count ?? g.getAttribute('position').count) / 3, points: g.getAttribute('position').count, bones: [], height: size.y, width: Math.max(size.x, size.z), clips: [], moves: [], level: 0 }; return { root, shown, step(dt, l) { st.world.uTime.value += dt; mesh.material = l.wire ? wire : l.clay ? clay : st.material; }, free() { clay.dispose(); wire.dispose(); } };
}
async function sceneOf(s: Subject): Promise<Scene> {
  if (s.type === 'figure') return figureScene(s.id); if (s.type === 'prop') return propScene(s); if (s.type === 'bin') { const r = await fetch(s.url); if (!r.ok) throw new Error('Das Modell ließ sich nicht laden.'); return fileScene(decodeModel(await r.arrayBuffer())); } importedFile(s.name); if (!(await until(() => importedSettled(s.name)))) throw new Error('Die Modelldatei ließ sich nicht laden.'); const f = importedFile(s.name); if (!f) throw new Error('Die Modelldatei ist nicht lesbar.'); return fileScene(f.data);
}

/** Drehbare Vorschau auf einer Leinwand des Editors */
export class Viewer {
  readonly looks: Looks = { wire: false, bones: false, spin: false, level: 0, clay: false }; clip = 'idle'; shown: Shown | null = null; private s: Scene | null = null; private nr = 0; yaw = 0.5; pitch = 0.22; private zoom = 1; private off: () => void; private dirty = 4; private g: CanvasRenderingContext2D; /** anhalten, wenn das Fenster zu ist */ active = true; private pan = new THREE.Vector2();
  constructor(kit: Kit, readonly canvas: HTMLCanvasElement) { this.g = canvas.getContext('2d')!; this.off = kit.on('frame', ({ dt }) => { if (this.active) this.frame(Math.min(0.05, dt || 1 / 60)); }); }
  async show(s: Subject | null): Promise<Shown | null> { const nr = ++this.nr; const next = s ? await sceneOf(s) : null; if (nr !== this.nr) { next?.free(); return null; } this.s?.free(); this.s = next; this.shown = next?.shown ?? null; this.zoom = 1; this.pan.set(0, 0); this.touch(); return this.shown; }
  touch() { this.dirty = 6; } turn(dx: number, dy: number) { this.yaw -= dx * 0.01; this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch + dy * 0.01)); this.touch(); } shift(dx: number, dy: number) { this.pan.x -= dx * 0.0025; this.pan.y += dy * 0.0025; this.touch(); } near(k: number) { this.zoom = Math.max(0.25, Math.min(6, this.zoom * k)); this.touch(); } home() { this.yaw = 0.5; this.pitch = 0.22; this.zoom = 1; this.pan.set(0, 0); this.touch(); }
  private frame(dt: number) {
    const { s, canvas: c } = this; if (!c.isConnected || !c.clientWidth) return; const r = Math.min(2, devicePixelRatio || 1), w = Math.max(2, Math.round(c.clientWidth * r)), h = Math.max(2, Math.round(c.clientHeight * r)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; this.touch(); } if (this.looks.spin) this.yaw += dt * 0.6; const moving = this.looks.spin || (s?.shown.clips.length ?? 0) > 0; if (!moving && this.dirty <= 0) return; this.dirty--; if (!s) { this.g.clearRect(0, 0, w, h); return; }
    s.step(dt, this.looks, this.clip); this.paint(s, w, h); this.g.clearRect(0, 0, w, h); this.g.drawImage(theStage().canvas, 0, 0);
  }
  private paint(s: Scene, w: number, h: number) { shoot(s, w, h, this.yaw, this.pitch, this.zoom, this.pan, Math.min(2, devicePixelRatio || 1) * 0.8); }
  /** Kleines Standbild für Kacheln */
  dispose() { this.nr++; this.off(); this.s?.free(); this.s = null; }
}
const eye = new THREE.Vector3(), mid = new THREE.Vector3();
function shoot(s: Scene, w: number, h: number, yaw: number, pitch: number, zoom: number, pan: { x: number; y: number }, line: number) {
  const st = theStage(), { cam, sun, world } = st, tall = Math.max(0.05, s.frame ?? s.shown.height), wide = Math.max(0.05, s.shown.width), span = Math.max(tall, (wide * 1.05) / Math.min(1, w / h)) * 1.16, d = span / 2 / Math.tan((15 * Math.PI) / 180) / zoom; const lone = s.shown.clips.length ? null : new THREE.Box3().setFromObject(s.root, false), low = lone && Number.isFinite(lone.min.y) ? lone.getCenter(mid) : mid.set(0, tall / 2, 0); eye.set(low.x + Math.sin(yaw) * Math.cos(pitch) * d, low.y + Math.sin(pitch) * d, low.z + Math.cos(yaw) * Math.cos(pitch) * d); cam.aspect = w / h; cam.near = d / 60; cam.far = d * 12; cam.updateProjectionMatrix(); cam.position.copy(eye); cam.lookAt(low); cam.translateX(pan.x * span); cam.translateY(pan.y * span);
  sun.position.set(low.x + Math.sin(yaw - 0.7) * span * 1.6, low.y + span * 1.9, low.z + Math.cos(yaw - 0.7) * span * 1.6); sun.target.position.copy(low); world.uMoon.value.copy(sun.position).sub(low).normalize(); world.uFocus.value.copy(cam.position); Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 0.01, far: span * 6 }); sun.shadow.camera.updateProjectionMatrix(); st.scene.add(s.root); try { st.draw(w, h, line); } finally { st.scene.remove(s.root); }
}
/** Standbilder für Kacheln, eins nach dem anderen und nur für Sichtbares */
export async function thumbnail(s: Subject, size: number): Promise<HTMLCanvasElement> { const sc = await sceneOf(s); try { for (let i = 0; i < 3; i++) sc.step(1 / 60, { wire: false, bones: false, spin: false, level: 1, clay: false }, 'idle'); shoot(sc, size, size, 0.5, 0.22, 1, { x: 0, y: 0 }, 0.6); const c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d')!.drawImage(theStage().canvas, 0, 0); return c; } finally { sc.free(); } }
