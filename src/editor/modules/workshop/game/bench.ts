/** Der Gegenstand auf der Bühne: Teile als einzelne Netze, Auswahl, Punkte, Pinsel, Grundriss, Vergleich mit einem Helden. */
import type { Gizmo } from '../../scene/game/gizmo';
import * as THREE from 'three';
import type { RegionId } from '../../../../contracts/ids';
import type { Actor } from '../../../../contracts/sim';
import { type ObjectDoc, type Op, type PartDoc, type V3, pack } from '../../../../pack/shape/objects';
import type { Body } from '../../../../pack/view/objects/body';
import { airMesh, bodyOf, lineage, movingAt, pictureUv, poseAt, rawPart, shapePart, toGeometry, visible, worldOf } from '../../../../pack/view/objects/build';
import { pictureMaterial, pictureOf, setMatrix } from '../../../../pack/view/objects/live';
import { type Box, EMPTY, type M34, type Mesh, ONE, boxOf, inverse, moveMesh, mul, span, through } from '../../../../pack/view/objects/mesh';
import { sources, themeFor } from '../../../../pack/view/objects/sources';
import { createFigure, type Figure } from '../../../../render/figures';
import { IDLE_ACTOR } from '../../../../render/figures/figure';
import { fetchFigures, figureReady, packFailed } from '../../../../render/figures/packs';
import { qualityFor } from '../../../../render/quality';
import type { Kit } from '../../../game/kit';
import type { Hit, ViewPointer, ViewTool } from '../../../game/view';
import { Stage } from './stage';

export type Tool = 'move' | 'points' | 'edges' | 'faces' | 'paint' | 'pin' | 'floor';
export interface Brush { r: number; k: number; color: string; way: 'c' | 'd' | 'l' }
/** Was die Bühne nach außen meldet */
export interface BenchHost {
  pick(ref: string | null, add: boolean): void; /** neue Auswahl von Punkten, Kanten oder Flächen */ marked(n: number): void; op(id: string, op: Op): void; floor(forms: number[][], end: boolean): void; gone(): void; doc(): ObjectDoc | null;
}
interface Shown { key: string; lay: string; /** Lage, in der das Netz gebaut ist */ base: M34; o: THREE.Object3D; mesh: THREE.Mesh | null; own: Mesh | null; mat: THREE.Material | null }
const GOLD = 0xffd35c, BLUE = 0x7fd0ff, RED = 0xff6a4d, until = async (ok: () => boolean, ms = 15_000) => { for (const end = performance.now() + ms; !ok() && performance.now() < end; ) await new Promise((r) => setTimeout(r, 40)); return ok(); };
const shapeKey = (p: PartDoc) => JSON.stringify([p.kind, p.src, p.ops, p.bend, p.look, p.flip, p.p]);

export class Bench implements ViewTool {
  readonly stage: Stage; host: BenchHost | null = null; private root = new THREE.Group(); private shown = new Map<string, Shown>(); private doc: ObjectDoc | null = null; tool: Tool = 'move'; brush: Brush = { r: 0.08, k: 1, color: '#a8483a', way: 'c' }; /** ganze ebene Fläche statt einzelner Dreiecke */ flat = true;
  selected: readonly string[] = []; /** Teil, an dem Punkte, Farbe und Drehpunkt gelten */ private main: string | null = null; private body: { key: string; b: Body } | null = null; readonly marks = new Set<number>(); private edgeMarks = new Map<string, [number, number]>(); /** Bewegung: Zeit und ob sie läuft */ play = { on: false, t: 0 }; private hero: Figure | null = null; private heroWanted = false; private figure: { root: THREE.Object3D; step(dt: number): void; dispose(): void } | null = null; size = 1; private forms: number[][] | null = null; private floorHot: { i: number; end: 0 | 1 | 2 } | null = null; /** Kameragriffe des Benutzers bleiben stehen, bis ein anderer Gegenstand kommt */ private seen = '';
  constructor(readonly kit: Kit) { this.stage = new Stage(kit); this.stage.scene.add(this.root); this.stage.closed = () => { this.restore(); this.host?.gone(); }; this.stage.tick = (dt) => this.tick(dt); }

  // ---- Auf und zu
  private stash: { tools: ViewTool[]; pickers: ((ray: THREE.Ray, x: number, y: number) => Hit | null)[] } | null = null;
  enter() {
    if (this.stage.open) return; this.stage.enter(); const { view } = this.kit, gizmo = this.kit.part<{ gizmo?: Gizmo }>('scene')?.gizmo; this.stash = { tools: view.tools.splice(0), pickers: [...view.pickers] }; view.pickers.clear(); view.pickers.add(this.picker); /* Pinsel, Gummiband und Auswahl der Szene ruhen; der gemeinsame Anfasser arbeitet weiter */ if (gizmo) { gizmo.kind = 'shape'; view.tools.push(gizmo); } view.tools.push(this); view.layer('werkstatt').visible = true; view.hub = this.hub; view.scope = 'buehne:werkstatt';
  }
  /** Mitte des Gezeigten: Um sie dreht sich die Kamera, zu ihr führen die Knöpfe der Kameraleiste */ private readonly hub = { x: 0, y: 0.5, z: 0, show: (what: 'pick' | 'all') => this.frame(what === 'pick' && this.selected.length ? this.selected : undefined) };
  private restore() { const s = this.stash; if (!s) return; this.stash = null; const { view } = this.kit; const gizmo = this.kit.part<{ gizmo?: Gizmo }>('scene')?.gizmo; if (gizmo) gizmo.kind = 'scene'; if (view.hub === this.hub) { view.hub = null; view.scope = 'scene'; } view.tools.splice(0, view.tools.length, ...s.tools); view.pickers.clear(); for (const p of s.pickers) view.pickers.add(p); view.clear('werkstatt'); view.layer('werkstatt').visible = false; this.kit.window.document.documentElement.style.cursor = ''; }
  leave() { this.restore(); this.stage.leave(); this.clear(); }
  private clear() { for (const s of this.shown.values()) this.free(s); this.shown.clear(); this.doc = null; this.selected = []; this.main = null; this.body = null; this.marks.clear(); this.edgeMarks.clear(); this.seen = ''; this.showFigure(null); this.play = { on: false, t: 0 }; }
  private free(s: Shown) { this.root.remove(s.o); s.mesh?.geometry.dispose(); if (s.mat) s.mat.dispose(); }

  // ---- Zeigen
  /** Bringt die Bühne auf den Stand des Rezepts. `live`: mitten im Ziehen, dann bewegen sich fertige Netze nur mit. */
  show(doc: ObjectDoc, live = false): string[] {
    this.doc = doc; const theme = { ...themeFor(this.stage.region) }, home = themeFor(doc.region), missing: string[] = [], keep = new Set<string>(); let lamp = 0; theme.id = this.stage.region;
    for (const id of doc.order) {
      const p = doc.parts[id]!; if (p.kind === 'group' || !visible(doc, id)) continue; keep.add(id); const at = worldOf(doc, id), key = shapeKey(p) + (p.kind === 'mesh' ? this.stage.region : ''), lay = at.map((x) => x.toFixed(5)).join(), had = this.shown.get(id);
      if (had && had.key === key && had.lay === lay) { setMatrix(had.o, mul(at, inverse(had.base))); if (p.kind === 'light') this.lamp(lamp++, p, at); continue; } if (had && had.key === key && (live || !had.mesh)) { if (p.kind === 'light') this.lamp(lamp++, p, at); if (!airy(p)) { setMatrix(had.o, mul(at, inverse(had.base))); if (!live) had.lay = lay; continue; } }
      let made: Shown | null = null; if (p.kind === 'mesh') {
        const raw = rawPart(p, sources.get, theme, home); if (!raw) { missing.push(p.src!.from); continue; } const own = shapePart(raw, p), g = toGeometry(moveMesh(own, at)), pic = p.look?.picture; if (pic) g.setAttribute('aPic', new THREE.BufferAttribute(pictureUv(own, pic), 2)); const mat = pic ? pictureMaterial(this.stage.world, this.stage.skip, pictureOf(pic.ref, pic.tile > 0 || pic.side === 'all')) : null, mesh = new THREE.Mesh(g, mat ?? this.stage.material); mesh.castShadow = mesh.receiveShadow = true; made = { key, lay, base: at, o: mesh, mesh, own, mat };
      } else if (airy(p)) { const mesh = new THREE.Mesh(toGeometry(airMesh(p, at, theme)), this.stage.material); mesh.frustumCulled = false; made = { key, lay, base: at, o: mesh, mesh, own: null, mat: null }; } else { made = { key, lay, base: ONE, o: new THREE.Group(), mesh: null, own: null, mat: null }; if (p.kind === 'light') this.lamp(lamp++, p, at); }
      if (had) this.free(had); made.o.matrixAutoUpdate = false; made.o.userData.part = id; if (!made.mesh) setMatrix(made.o, at); this.shown.set(id, made); this.root.add(made.o);
    }
    for (let i = lamp; i < this.stage.lamps.length; i++) this.stage.lamps[i]!.intensity = 0; for (const [id, s] of this.shown) if (!keep.has(id)) { this.free(s); this.shown.delete(id); } if (!live) { this.measure(); this.renewBody(); } this.draw(); return missing;
  }
  private lamp(i: number, p: PartDoc, at: M34) { const l = this.stage.lamps[i]; if (!l) return; const [x, y, z] = through(at, p.pin); l.position.set(x, y, z); l.color.set(String(p.p!.color)); l.intensity = Number(p.p!.intensity) * 0.55; l.distance = Number(p.p!.range); }
  /** Umriss des Ganzen, ohne Rauch und Funken */
  box(ids?: readonly string[], solid = false): Box { const b = EMPTY(); for (const [id, s] of this.shown) { if (ids && !ids.some((i) => i === id || (this.doc && lineage(this.doc, id).includes(i)))) continue; if (s.mesh && s.own) { const m = matrixOf(s.o), g = s.mesh.geometry.boundingBox!; for (const x of [g.min.x, g.max.x]) for (const y of [g.min.y, g.max.y]) for (const z of [g.min.z, g.max.z]) { const q = through(m, [x, y, z]); for (let k = 0; k < 3; k++) { b.min[k] = Math.min(b.min[k]!, q[k]!); b.max[k] = Math.max(b.max[k]!, q[k]!); } } } else if (!solid && this.doc?.parts[id] && !s.own) { const q = through(worldOf(this.doc, id), this.doc.parts[id]!.pin); for (let k = 0; k < 3; k++) { b.min[k] = Math.min(b.min[k]!, q[k]! - 0.05); b.max[k] = Math.max(b.max[k]!, q[k]! + 0.05); } } } return b; }
  private measure() { const b = this.box(), s = span(b); if (b.min[0] <= b.max[0]) Object.assign(this.hub, { x: (b.min[0] + b.max[0]) / 2, y: (b.min[1] + b.max[1]) / 2, z: (b.min[2] + b.max[2]) / 2 }); this.size = Math.max(0.1, s[0], s[1], s[2]); this.stage.fit(Math.max(this.size, this.heroWanted ? 1.8 : 0)); }
  /** Rückt alles oder die Auswahl ins Bild */
  frame(ids?: readonly string[], fresh = false) {
    let b = this.box(ids); if (b.min[0] > b.max[0]) b = this.figure ? { min: [-0.5, 0, -0.5], max: [0.5, this.size, 0.5] } : { min: [-0.5, 0, -0.5], max: [0.5, 1, 0.5] }; const v = this.kit.view, c = b.min.map((x, k) => (x + b.max[k]!) / 2) as V3, r = Math.max(0.06, Math.hypot(...span(b)) / 2), d = (r * 1.12) / Math.sin((35 * Math.PI) / 360) / Math.min(1, Math.max(0.4, v.camera.aspect)); if (fresh) Object.assign(v.pose, { yaw: Math.PI + 0.62, pitch: 0.34 }); else v.remember(); v.pose.fov = 35; const f = v.forward(); v.pose.x = c[0] - f.x * d; v.pose.y = c[1] - f.y * d; v.pose.z = c[2] - f.z * d;
  }
  /** Rückt alles ins Bild, wenn ein neues Teil darüber hinausragt */
  reveal() { const b = this.box(), v = this.kit.view, { w, h } = v.size; if (b.min[0] > b.max[0]) return; for (const x of [b.min[0], b.max[0]]) for (const y of [b.min[1], b.max[1]]) for (const z of [b.min[2], b.max[2]]) { const q = v.project(x, y, z); if (!q.visible || q.x < 0 || q.y < 0 || q.x > w || q.y > h) { this.frame(); return; } } }
  /** Beim ersten Bild eines Gegenstands steht die Kamera davor, danach gehört sie dem Benutzer. */ first(key: string) { if (this.seen === key) return; this.seen = key; this.frame(undefined, true); }

  // ---- Held als Maßstab und einzelne Figur
  async compare(on: boolean) {
    this.heroWanted = on; if (!on) { if (this.hero) { this.stage.scene.remove(this.hero.root); this.hero.dispose(); this.hero = null; } return; } if (this.hero) return this.place();
    fetchFigures(['guardian']); if (!(await until(() => figureReady('guardian') || packFailed('guardian'))) || !this.heroWanted || this.hero) return; const a = heroActor('guardian'); this.hero = createFigure(a, { ...qualityFor('high'), outline: 'hull' }); this.hero.update(a, 0.016, null); this.stage.scene.add(this.hero.root); this.place();
  }
  private place() { if (!this.hero) return; const b = this.box(), x = (b.min[0] > b.max[0] ? -0.6 : b.min[0]) - 0.75; this.hero.root.position.set(x, 0, 0); this.measure(); }
  /** Pinsel und Bodengriffe folgen der Maus Punkt für Punkt */ get exact() { return this.tool === 'paint' || this.tool === 'floor'; }
  showFigure(f: Bench['figure'], height = 1.9) { if (this.figure) { this.stage.scene.remove(this.figure.root); this.figure.dispose(); } this.figure = f; if (f) { this.stage.scene.add(f.root); f.step(0.016); this.size = Math.max(1, height); Object.assign(this.hub, { x: 0, y: this.size / 2, z: 0 }); this.stage.fit(this.size); } }

  private tick(dt: number) {
    this.figure?.step(dt); if (this.hero && this.heroWanted) { const a = this.heroActor; a.anim.t += dt; this.hero.update(a, dt, null); this.hero.root.position.y = 0; const b = this.box(); this.hero.root.position.x = (b.min[0] > b.max[0] ? -0.6 : b.min[0]) - 0.75; this.hero.root.position.z = 0; }
    const d = this.doc; if (d && (this.play.on || this.play.t > 0)) { if (this.play.on) this.play.t += dt; for (const [id, s] of this.shown) { if (!s.mesh || !lineage(d, id).some((k) => d.parts[k]!.move)) continue; setMatrix(s.o, mul(movingAt(d, id, (_k, m) => poseAt(m, this.play.t, !m.back && m.when === 'near')), inverse(s.base))); } }
  }
  private heroActor = heroActor('guardian');
  /** Lage zu einer Zeit der Bewegung zeigen; 0 = Ruhelage */ seek(t: number, on = false) { this.play = { on, t }; if (this.doc && !on && t === 0) this.show(this.doc, true); }

  // ---- Auswahl
  private ray(ray: THREE.Ray, only?: string): { id: string; face: number; point: THREE.Vector3; normal: THREE.Vector3; distance: number } | null {
    const r = new THREE.Raycaster(ray.origin, ray.direction, 0.001, 500), list = [...this.shown].filter(([id, s]) => s.mesh && (only ? id === only : !this.doc?.parts[id]?.lock)).map(([, s]) => s.mesh!); for (const o of list) o.updateMatrixWorld(true); const h = r.intersectObjects(list, false)[0]; if (!h) return null; return { id: h.object.userData.part as string, face: h.faceIndex ?? 0, point: h.point, normal: (h.face?.normal ?? new THREE.Vector3(0, 1, 0)).clone().transformDirection(h.object.matrixWorld), distance: h.distance };
  }
  private picker = (ray: THREE.Ray, x: number, y: number): Hit | null => {
    /* Mit Pinsel oder Netzwerkzeug gehört jeder Klick diesem Werkzeug */ if (!this.doc || this.tool === 'paint' || this.tool === 'floor' || this.meshy) return null; const v = this.kit.view; let near: Hit | null = null; for (const id of this.doc.order) { const p = this.doc.parts[id]!; if ((p.kind !== 'light' && p.kind !== 'sound') || !visible(this.doc, id)) continue; const q = through(worldOf(this.doc, id), p.pin), s = v.project(...q); if (s.visible && Math.hypot(s.x - x, s.y - y) < 14) near = { ref: `werk:${id}`, distance: 0.01 }; }
    if (near) return near; const h = this.ray(ray); if (!h) return null; let id = h.id; /* Ein Klick nimmt die äußerste Gruppe, ein Klick auf die schon gewählte geht tiefer */ const line = lineage(this.doc, id), at = line.findIndex((k) => this.selected.includes(k)); id = at >= 0 && at < line.length - 1 ? line[at + 1]! : at >= 0 ? line[at]! : line[0]!; return { ref: `werk:${id}`, distance: h.distance };
  };
  /** Netzteil unter einer Gruppe oder das Teil selbst */ private meshPart(ids: readonly string[]): string | null { const d = this.doc; if (!d) return null; for (const i of ids) { if (d.parts[i]?.kind === 'mesh') return i; const k = d.order.find((q) => d.parts[q]!.kind === 'mesh' && lineage(d, q).includes(i)); if (k) return k; } return null; }
  select(ids: readonly string[]) { this.selected = ids; const main = this.meshPart(ids); if (main !== this.main) { this.main = main; this.unmark(); } this.renewBody(); this.draw(); }
  use(t: Tool) { if (t !== this.tool) { this.tool = t; this.unmark(); } this.renewBody(); this.draw(); }
  get target() { return this.main; } unmark() { this.marks.clear(); this.edgeMarks.clear(); this.host?.marked(0); }
  private get meshy() { return this.tool === 'points' || this.tool === 'edges' || this.tool === 'faces'; }
  private renewBody() {
    const d = this.doc, id = this.main; if (!d || !id || !(this.meshy || this.tool === 'paint')) { this.body = null; return; } const p = d.parts[id]; if (!p || p.kind !== 'mesh') { this.body = null; return; } const key = `${id}|${JSON.stringify([p.src, p.ops, p.bend])}`; if (this.body?.key === key) return;
    const raw = rawPart(p, sources.get, themeFor(this.stage.region), themeFor(d.region)); if (!raw) { this.body = null; return; } const b = bodyOf(raw, p.bend ? { ops: [...(p.ops ?? []), { do: 'bend', ...p.bend }] } : p); this.body = { key, b }; for (const m of [...this.marks]) if (m >= (this.tool === 'faces' ? b.faces : b.points)) this.marks.delete(m); for (const [k, e] of this.edgeMarks) if (e.some((q) => q >= b.points)) this.edgeMarks.delete(k); this.host?.marked(this.count);
  }
  get count() { return this.tool === 'edges' ? this.edgeMarks.size : this.marks.size; } get mesh() { return this.body?.b ?? null; }
  /** Gewählte Punkte, gleich ob Punkte, Kanten oder Flächen gewählt sind */
  points(): number[] { const b = this.body?.b; if (!b) return []; return this.tool === 'faces' ? [...new Set([...this.marks].flatMap((f) => [b.pt[f * 3]!, b.pt[f * 3 + 1]!, b.pt[f * 3 + 2]!]))] : this.tool === 'edges' ? [...new Set([...this.edgeMarks.values()].flat())] : [...this.marks]; }
  edgeList(): string { return [...this.edgeMarks.values()].map(([a, b]) => `${a}:${b}`).join(','); } faceList(): string { return pack(this.marks); }
  /** Mitte der gewählten Punkte in den Maßen des Teils */
  centre(): V3 | null { const l = this.points(), b = this.body?.b; if (!l.length || !b) return null; const c: V3 = [0, 0, 0]; for (const i of l) for (let k = 0; k < 3; k++) c[k]! += b.P[i * 3 + k]! / l.length; return c; }
  /** Umriss der gewählten Stellen auf der Bühne */
  markedBox(): Box | null { const b = this.body?.b, l = this.points(); if (!b || !l.length || !this.doc || !this.main) return null; const at = worldOf(this.doc, this.main), out = EMPTY(); for (const i of l) { const q = through(at, b.p(i)); for (let k = 0; k < 3; k++) { out.min[k] = Math.min(out.min[k]!, q[k]!); out.max[k] = Math.max(out.max[k]!, q[k]!); } } return out; }
  markAll() { const b = this.body?.b; if (!b) return; if (this.tool === 'edges') for (const e of b.hard()) this.edgeMarks.set(e.join(), e); else for (let i = 0; i < (this.tool === 'faces' ? b.faces : b.points); i++) if (this.tool !== 'faces' || !b.loose(i)) this.marks.add(i); this.host?.marked(this.count); this.draw(); }
  /** Nimmt die Nachbarn hinzu */ grow() { const b = this.body?.b; if (!b) return; if (this.tool === 'faces') { const p = new Set(this.points()); for (let f = 0; f < b.faces; f++) if (!b.loose(f) && [0, 1, 2].some((c) => p.has(b.pt[f * 3 + c]!))) this.marks.add(f); } else if (this.tool === 'points') { const p = new Set(this.marks); for (let f = 0; f < b.faces; f++) if ([0, 1, 2].some((c) => p.has(b.pt[f * 3 + c]!))) for (let c = 0; c < 3; c++) this.marks.add(b.pt[f * 3 + c]!); } this.host?.marked(this.count); this.draw(); }

  // ---- Zeiger
  private drag: { kind: 'paint'; id: string; path: number[]; base: Mesh; at: number } | { kind: 'box'; x: number; y: number; el: HTMLElement; add: boolean } | { kind: 'floor'; from: number[][]; at: { x: number; z: number } } | null = null;
  down(p: ViewPointer): boolean {
    if (p.button !== 0 || !this.doc) return false;
    if (this.tool === 'paint') { const h = this.ray(p.ray, this.main ?? undefined) ?? (this.main ? null : this.ray(p.ray)); if (!h) { if (!this.main) return false; const other = this.ray(p.ray); if (other) this.host?.pick(`werk:${other.id}`, false); return true; } if (!this.main) { this.host?.pick(`werk:${h.id}`, false); } const s = this.shown.get(h.id); if (!s?.own) return true; this.drag = { kind: 'paint', id: h.id, path: [], base: s.own, at: 0 }; this.dab(h.point); return true; }
    if (this.tool === 'floor') { const g = p.ground, h = g && this.floorAt(p); if (h && this.forms) { this.floorHot = h; this.drag = { kind: 'floor', from: this.forms.map((f) => [...f]), at: g }; return true; } return true; }
    if (!this.meshy || !this.body) return false;
    if (this.touch(p)) return true; const other = this.ray(p.ray); if (other && other.id !== this.main && !p.shift && !p.ctrl) { this.host?.pick(`werk:${other.id}`, false); return true; } const el = this.kit.window.document.createElement('div'); el.className = 'ws-band'; el.hidden = true; this.kit.window.document.body.append(el); this.drag = { kind: 'box', x: p.x, y: p.y, el, add: p.shift || p.ctrl }; return true;
  }
  /** Wählt Punkt, Kante oder Fläche unter dem Zeiger */
  private touch(p: ViewPointer): boolean {
    const b = this.body!.b, id = this.main!, at = worldOf(this.doc!, id), v = this.kit.view, add = p.shift || p.ctrl, hit = this.ray(p.ray, id), limit = hit ? hit.distance + this.size * 0.02 : Infinity, eye = v.camera.position, w = (i: number) => through(at, b.p(i)), front = (q: V3) => Math.hypot(q[0] - eye.x, q[1] - eye.y, q[2] - eye.z) <= limit + 0.02 * this.size;
    if (this.tool === 'faces') { if (!hit) { if (!add) { this.unmark(); this.draw(); } return false; } const f = this.flat ? b.plane(hit.face) : [hit.face], had = this.marks.has(hit.face); if (!add) this.marks.clear(); for (const x of f) if (add && had) this.marks.delete(x); else this.marks.add(x); }
    else if (this.tool === 'points') { let best = -1, near = 11; for (let i = 0; i < b.points; i++) { const q = w(i), s = v.project(...q); if (!s.visible) continue; const d = Math.hypot(s.x - p.x, s.y - p.y); if (d < near && front(q)) { near = d; best = i; } } if (best < 0) { if (!add) { this.unmark(); this.draw(); } return false; } if (!add) this.marks.clear(); if (add && this.marks.has(best)) this.marks.delete(best); else this.marks.add(best); }
    else { let best: [number, number] | null = null, near = 9; for (const e of b.hard()) { const a = w(e[0]), c = w(e[1]), s = v.project(...a), t = v.project(...c); if (!s.visible || !t.visible) continue; const x = t.x - s.x, y = t.y - s.y, l = x * x + y * y, k = l ? Math.max(0, Math.min(1, ((p.x - s.x) * x + (p.y - s.y) * y) / l)) : 0, d = Math.hypot(p.x - s.x - x * k, p.y - s.y - y * k); if (d < near && front(a.map((q, i) => q + (c[i]! - q) * k) as V3)) { near = d; best = e; } } if (!best) { if (!add) { this.unmark(); this.draw(); } return false; } if (!add) this.edgeMarks.clear(); const k = best.join(); if (add && this.edgeMarks.has(k)) this.edgeMarks.delete(k); else this.edgeMarks.set(k, best); }
    this.host?.marked(this.count); this.draw(); return true;
  }
  private dab(at: THREE.Vector3) { const d = this.drag; if (d?.kind !== 'paint') return; const q = through(inverse(worldOf(this.doc!, d.id)), at.toArray()), l = d.path, n = l.length; if (n && Math.hypot(q[0] - l[n - 3]!, q[1] - l[n - 2]!, q[2] - l[n - 1]!) < this.radius(d.id) * 0.3) return; l.push(...q.map((x) => Math.round(x * 1000) / 1000)); const now = performance.now(); if (now - d.at > 70) { d.at = now; this.preview(); } }
  /** Halbmesser des Pinsels in den Maßen des Teils */ private radius(id: string) { const m = worldOf(this.doc!, id); return this.brush.r / Math.max(1e-3, Math.cbrt(Math.abs(m[0]! * (m[5]! * m[10]! - m[6]! * m[9]!) - m[1]! * (m[4]! * m[10]! - m[6]! * m[8]!) + m[2]! * (m[4]! * m[9]! - m[5]! * m[8]!)))); }
  private stroke(): Extract<Op, { do: 'paint' }> | null { const d = this.drag; return d?.kind === 'paint' && d.path.length ? { do: 'paint', path: d.path.slice(0, 5997), r: Math.max(0.005, Math.round(this.radius(d.id) * 1000) / 1000), c: this.brush.color, k: this.brush.k, way: this.brush.way } : null; }
  private preview() { const d = this.drag, o = this.stroke(); if (d?.kind !== 'paint' || !o) return; const s = this.shown.get(d.id); if (!s?.mesh) return; const m = bodyOf(d.base, { ops: [o] }).mesh(), g = toGeometry(moveMesh(m, s.base)); s.mesh.geometry.dispose(); s.mesh.geometry = g; }
  move(p: ViewPointer, dragging: boolean) {
    const d = this.drag; if (dragging && d) {
      if (d.kind === 'paint') { const h = this.ray(p.ray, d.id); if (h) { this.dab(h.point); this.ring(h.point, h.normal); } } else if (d.kind === 'box') { const { w, h } = this.kit.view.size; d.el.hidden = false; Object.assign(d.el.style, { left: `${Math.max(0, Math.min(p.x, d.x))}px`, top: `${Math.max(0, Math.min(p.y, d.y))}px`, width: `${Math.min(w, Math.abs(p.x - d.x))}px`, height: `${Math.min(h, Math.abs(p.y - d.y))}px` }); }
      else if (p.ground && this.floorHot && this.forms) { const f = d.from[this.floorHot.i]!, x = p.ground.x - d.at.x, z = p.ground.z - d.at.z, n = [...f], r = (v: number) => Math.round(v * 100) / 100, { end } = this.floorHot; if (end === 2) n[2] = Math.max(0.03, r(edgeAway(f, p.ground.x, p.ground.z))); else if (f.length === 5 && end === 1) { n[3] = r(f[3]! + x); n[4] = r(f[4]! + z); } else if (f.length === 5 && end === 0) { n[0] = r(f[0]! + x); n[1] = r(f[1]! + z); } else { n[0] = r(f[0]! + x); n[1] = r(f[1]! + z); } this.forms = this.forms.map((q, i) => (i === this.floorHot!.i ? n : q)); this.host?.floor(this.forms, false); this.draw(); } return;
    }
    const css = this.kit.window.document.documentElement.style; if (this.tool === 'paint') { const h = this.ray(p.ray, this.main ?? undefined); if (h) this.ring(h.point, h.normal); else this.ring(null); } else if (this.tool === 'floor') { const h = p.ground && this.floorAt(p); css.cursor = h ? (h.end === 2 ? 'ew-resize' : 'grab') : ''; if (h?.i !== this.floorHot?.i || h?.end !== this.floorHot?.end) { this.floorHot = h ?? null; this.draw(); } }
  }
  up(p: ViewPointer) {
    const d = this.drag; this.drag = null; if (!d) return; if (d.kind === 'paint') { this.drag = d; const o = this.stroke(); this.drag = null; if (o) this.host?.op(d.id, o); } else if (d.kind === 'floor') { if (this.forms) this.host?.floor(this.forms, true); }
    else { d.el.remove(); const b = this.body?.b; if (!b || !this.main || Math.hypot(p.x - d.x, p.y - d.y) < 4) return; if (!d.add) { this.marks.clear(); this.edgeMarks.clear(); } const at = worldOf(this.doc!, this.main), v = this.kit.view, inside = (q: V3) => { const s = v.project(...through(at, q)); return s.visible && s.x >= Math.min(p.x, d.x) && s.x <= Math.max(p.x, d.x) && s.y >= Math.min(p.y, d.y) && s.y <= Math.max(p.y, d.y); }; if (this.tool === 'points') { for (let i = 0; i < b.points; i++) if (inside(b.p(i))) this.marks.add(i); } else if (this.tool === 'faces') { for (let i = 0; i < b.faces; i++) if (!b.loose(i) && inside(b.middle(i))) this.marks.add(i); } else for (const e of b.hard()) if (inside(b.p(e[0])) && inside(b.p(e[1]))) this.edgeMarks.set(e.join(), e); this.host?.marked(this.count); this.draw(); }
  }
  cancel() { const d = this.drag; this.drag = null; if (d?.kind === 'box') d.el.remove(); if (d?.kind === 'floor') { this.forms = d.from; this.host?.floor(d.from, false); } if (d?.kind === 'paint' && this.doc) { const s = this.shown.get(d.id); if (s) s.key = ''; this.show(this.doc); } }

  // ---- Grundriss
  setFloor(forms: number[][] | null) { this.forms = forms; this.draw(); }
  private floorAt(p: ViewPointer): { i: number; end: 0 | 1 | 2 } | null { const g = p.ground; if (!g || !this.forms) return null; const px = this.kit.view.scaleAt(g.x, 0, g.z), order = this.forms.map((f, i) => ({ f, i })).sort((a, b) => a.f[2]! - b.f[2]!); for (const { f, i } of order) if (Math.abs(edgeAway(f, g.x, g.z) - f[2]!) < px * 7) return { i, end: 2 }; for (const { f, i } of order) { const a = Math.hypot(g.x - f[0]!, g.z - f[1]!), b = f.length === 5 ? Math.hypot(g.x - f[3]!, g.z - f[4]!) : Infinity; if (edgeAway(f, g.x, g.z) < f[2]!) return { i, end: b < a ? 1 : 0 }; } return null; }

  // ---- Zeichnung über dem Bild
  private circle: THREE.LineLoop | null = null;
  private ring(at: THREE.Vector3 | null, n?: THREE.Vector3) { const layer = this.kit.view.layer('werkstatt'); if (!this.circle || this.circle.parent !== layer) { this.circle = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 40 }, (_, i) => new THREE.Vector3(Math.cos((i / 40) * Math.PI * 2), Math.sin((i / 40) * Math.PI * 2), 0))), new THREE.LineBasicMaterial({ color: GOLD, depthTest: false })); layer.add(this.circle); } this.circle.visible = !!at; if (at && n) { this.circle.position.copy(at).addScaledVector(n, this.brush.r * 0.05); this.circle.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n); this.circle.scale.setScalar(this.brush.r); } }
  draw() {
    const { view } = this.kit; view.clear('werkstatt'); this.circle = null; const layer = view.layer('werkstatt'), d = this.doc; if (!d || !this.stage.open) return; const lines = (pts: number[], color: number, opacity = 1, top = true) => { if (!pts.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const o = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthTest: !top })); o.frustumCulled = false; layer.add(o); }, dots = (pts: number[], color: number, size: number, opacity = 1) => { if (!pts.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const o = new THREE.Points(g, new THREE.PointsMaterial({ color, size, sizeAttenuation: false, transparent: true, opacity, depthTest: false })); o.frustumCulled = false; layer.add(o); };
    if (this.meshy && this.body && this.main && d.parts[this.main]) {
      const b = this.body.b, at = worldOf(d, this.main), w = (i: number) => through(at, b.p(i)), hard = b.hard(); lines(hard.slice(0, 20_000).flatMap(([a, c]) => [...w(a), ...w(c)]), BLUE, 0.5); if (this.tool === 'points') { if (b.points <= 9000) dots(Array.from({ length: b.points }, (_, i) => w(i)).flat(), 0xdfefff, 4, 0.8); dots([...this.marks].flatMap(w), GOLD, 9); } if (this.tool === 'edges') lines([...this.edgeMarks.values()].flatMap(([a, c]) => [...w(a), ...w(c)]), GOLD);
      if (this.tool === 'faces' && this.marks.size) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...this.marks].flatMap((f) => [0, 1, 2].flatMap((c) => w(b.pt[f * 3 + c]!))), 3)); const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.42, depthTest: false, side: THREE.DoubleSide })); o.frustumCulled = false; layer.add(o); }
    }
    for (const id of d.order) { const p = d.parts[id]!; if ((p.kind !== 'light' && p.kind !== 'sound') || !visible(d, id)) continue; const q = through(worldOf(d, id), p.pin); dots(q, p.kind === 'light' ? Number.parseInt(String(p.p!.color).slice(1), 16) : BLUE, 15); dots(q, 0x1a1622, 5); }
    if (this.tool === 'pin' && this.main) { const id = this.selected[0] ?? this.main, p = d.parts[id]; if (p) { const q = through(worldOf(d, id), p.pin); dots(q, RED, 12); } }
    if (this.forms) this.forms.forEach((f, i) => { const pts: number[] = [], n = 40, [x, z, r] = f as [number, number, number], X = f[3] ?? x, Z = f[4] ?? z, a = Math.atan2(Z - z, X - x), ring: [number, number][] = []; for (let k = 0; k <= n; k++) { const w = a + Math.PI / 2 + (k / n) * Math.PI; ring.push([x + Math.cos(w) * r, z + Math.sin(w) * r]); } for (let k = 0; k <= n; k++) { const w = a - Math.PI / 2 + (k / n) * Math.PI; ring.push([X + Math.cos(w) * r, Z + Math.sin(w) * r]); } ring.push(ring[0]!); for (let k = 1; k < ring.length; k++) pts.push(ring[k - 1]![0], 0.02, ring[k - 1]![1], ring[k]![0], 0.02, ring[k]![1]); const hot = this.tool === 'floor' && this.floorHot?.i === i; lines(pts, hot ? GOLD : RED, this.tool === 'floor' ? 1 : 0.75, this.tool === 'floor'); if (this.tool === 'floor') dots(f.length === 5 ? [x, 0.02, z, X, 0.02, Z] : [x, 0.02, z], hot ? GOLD : RED, 8); });
  }
}
const airy = (p: PartDoc) => p.kind === 'fire' || p.kind === 'smoke' || p.kind === 'sparks';
const matrixOf = (o: THREE.Object3D): M34 => { const e = o.matrix.elements; return [e[0]!, e[4]!, e[8]!, e[12]!, e[1]!, e[5]!, e[9]!, e[13]!, e[2]!, e[6]!, e[10]!, e[14]!]; };
/** Abstand zur Achse einer Kapsel */ function edgeAway(f: readonly number[], x: number, z: number): number { const dx = (f[3] ?? f[0]!) - f[0]!, dz = (f[4] ?? f[1]!) - f[1]!, l = dx * dx + dz * dz, t = l ? Math.max(0, Math.min(1, ((x - f[0]!) * dx + (z - f[1]!) * dz) / l)) : 0; return Math.hypot(x - f[0]! - dx * t, z - f[1]! - dz * t); }
export const heroActor = (id: string): Actor => ({ ...IDLE_ACTOR, kind: 'player', team: 'heroes', defId: id, look: { weapon: 'sword_shield', armorTier: 2, weaponTier: 2, tint: '#2f5fb0' }, hp: 100, stats: { maxHp: 100 }, statuses: [], elite: [], anim: { clip: 'idle', t: 0, dur: 0, seq: 0 } }) as unknown as Actor;
export type { RegionId };
