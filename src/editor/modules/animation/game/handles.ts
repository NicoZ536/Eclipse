/** Knochen im Bild: Linien und Gelenke über der Figur, dazu Anfasser zum Drehen und Verschieben. Gezogen wird im Bild, gemeldet wird die neue örtliche Lage. */
import * as THREE from 'three';
import type { Kit } from '../../../game/kit';
import { Grip, type GripKind, type GripPart, type GripSeat, type GripShape, type Pulled, type Space, toward } from '../../../game/grip';
import type { ViewPointer, ViewTool } from '../../../game/view';
import { type Local, limbOf } from '../../../../pack/motion/skeleton';

/** Rahmen eines Anfassers in der Welt: Ort und Achsen */ export interface Frame { p: THREE.Vector3; q: THREE.Quaternion; /** eigene Achsen, wenn `q` beim Verschieben die der Welt nennt: Erst damit steht „Eigene“ zur Wahl */ own?: THREE.Quaternion; /** Mitte zieht frei: am Boden oder in der Ebene des Bildes */ free?: 'floor' | 'view' }
export interface HandleHost {
  /** gerade sichtbare Figur mit ihrer örtlichen Haltung */ rig(): { root: THREE.Object3D; L: Local } | null;
  /** Knochen im Bild gewählt, null = nichts */ pick(bone: string | null): void; /** Anfang, Verlauf und Ende eines Ziehens; `turn` um die eigenen Achsen, `move` im Raum der Figur bzw. Welt */
  begin(): void; turn(bone: string, by: THREE.Quaternion): void; move(bone: string, by: THREE.Vector3): void; /** Gelenk folgt der Maus: Ziel im Raum der Figur */ reach(bone: string, to: THREE.Vector3): void; end(canceled: boolean): void;
  /** Bühne: leeres Ziehen dreht die Kamera um diesen Punkt */ orbit(): THREE.Vector3 | null; /** Rahmen des Ausgewählten, wenn es kein Knochen ist */ frame(): Frame | null; edits(): boolean;
}
export type Tool = 'rot' | 'pos';
const /** Knochen, die für sich keinen Griff brauchen */ QUIET = /^(x_|k_|lid|brow|toe|wpn|neck2|jaw)/, GOLD = new THREE.Color('#f2c766'), PLAIN = new THREE.Color('#bcd6ff'), END = new THREE.Color('#7fe0c0'), HOT = new THREE.Color('#ffffff'), ALL = ['x', 'y', 'z'] as const, ROT: GripShape = { move: [], turn: ALL, size: 'none' }, POS: GripShape = { move: ALL, turn: [], size: 'none' };
const v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), one = new THREE.Vector3();
/** Kleiner Schritt der Pfeiltasten: Meter und Grad, mit Umschalt ein Zehntel */ const STEP = { bone: 0.01, film: 0.05, deg: 1 };

export class Handles implements ViewTool, GripSeat {
  visible = true; bone: string | null = null; tool: Tool = 'rot'; private hover: string | null = null; /** Abstand der Maus zum nächsten Gelenk (Bildpunkte) */ private reach = 99; private lines: THREE.LineSegments | null = null; private dots: THREE.InstancedMesh | null = null; private shown: Local['S']['rig'] | null = null; private list: number[] = []; private frame: Frame | null = null; readonly kind: GripKind; readonly grip: Grip;
  /** `part` fehlt beim Gelenk und beim Kreisen */ private grab: { kind: 'grip' | 'joint' | 'orbit'; part: GripPart | null; from: THREE.Vector3; plane: THREE.Plane; bone: string; x: number; y: number; moved: boolean; frame: Frame; first: ViewPointer } | null = null; /** Ring, an dem zuletzt gedreht wurde: Ihm folgen die Pfeiltasten */ private ring: 'x' | 'y' | 'z' | null = null;
  constructor(private kit: Kit, private host: HandleHost, private name = 'animation') { this.kind = name === 'animation' ? 'bone' : 'film'; this.grip = new Grip(kit, () => this.layer, () => this.kind); }
  private get layer() { return this.kit.view.layer(this.name); }
  /** Endknochen, die mit gebeugtem Arm oder Bein folgen, statt sich nur zu drehen */ static ends = /^(hand|foot)[LR]$|^(front|back)[LR]F$/;

  /** nach jedem Bild: Linien und Anfasser an ihre Stellen */
  update() {
    const r = this.host.rig(); this.frame = null; const hub = this.host.orbit(); if (hub) this.kit.view.hub = this.hub.copy(hub); else if (this.kit.view.hub === this.hub) this.kit.view.hub = null; if (r && r.L.S.rig !== this.shown) this.build(r.L); else if (!r && this.shown) this.wipe(); if (this.lines) this.lines.visible = this.visible; if (this.dots) this.dots.visible = this.visible;
    if (r) { const { L, root } = r, S = L.S; root.updateWorldMatrix(true, false); if (this.visible && this.lines && this.dots) { const p = this.lines.geometry.getAttribute('position') as THREE.BufferAttribute; let k = 0; for (const i of this.list) { const j = S.rig.parent[i]!; if (j < 0) continue; v.copy(S.p[j]!).applyMatrix4(root.matrixWorld); p.setXYZ(k++, v.x, v.y, v.z); v.copy(S.p[i]!).applyMatrix4(root.matrixWorld); p.setXYZ(k++, v.x, v.y, v.z); } p.needsUpdate = true; this.lines.geometry.setDrawRange(0, k);
      this.list.forEach((i, c) => { const name = S.rig.names[i]!, on = name === this.bone, hot = name === this.hover, big = Handles.ends.test(name) || i === 0; v.copy(S.p[i]!).applyMatrix4(root.matrixWorld); const s = this.kit.view.scaleAt(v.x, v.y, v.z) * this.kit.view.unit * (on ? 7 : hot ? 7 : big ? 5.5 : 4.2); this.dots!.setMatrixAt(c, m.compose(v, q.identity(), one.setScalar(s))); this.dots!.setColorAt(c, on ? GOLD : hot ? HOT : big ? END : PLAIN); }); this.dots.instanceMatrix.needsUpdate = true; if (this.dots.instanceColor) this.dots.instanceColor.needsUpdate = true; }
      if (this.bone === '') this.frame = { p: new THREE.Vector3().setFromMatrixPosition(root.matrixWorld), q: root.getWorldQuaternion(new THREE.Quaternion()) }; else if (this.bone !== null) { const i = S.rig.index.get(this.bone); if (i !== undefined) this.frame = { p: S.p[i]!.clone().applyMatrix4(root.matrixWorld), q: root.getWorldQuaternion(new THREE.Quaternion()).multiply(S.q[i]!) }; } }
    this.frame ??= this.host.frame(); if (!this.host.edits()) this.frame = null; this.draw();
  }
  private hub = new THREE.Vector3();
  /** Achsen, die es hier gibt: Ohne Angabe der eigenen bleiben Welt und Blick. */
  get spaces(): readonly Space[] { const f = this.frame; return f && this.kind === 'film' && this.tool === 'pos' && !f.own ? ['world', 'view'] : ['own', 'world', 'view']; }
  get at() { return this.frame?.p ?? new THREE.Vector3(); } get dragging() { return !!this.grab?.moved; }
  private get space(): Space { const s = this.kit.view.rules(this.kind).space; return this.spaces.includes(s) ? s : 'world'; }
  private draw() { const f = this.frame, { view } = this.kit; this.grip.show(f?.p ?? null, f?.own ?? f?.q ?? q.identity(), this.tool === 'rot' ? ROT : f?.free ? { ...POS, free: f.free } : POS, this.space); if (f) view.grip = this; else if (view.grip === this) view.grip = null; }
  private build(L: Local) {
    this.wipe(); const S = L.S; this.shown = S.rig; const chains = new Set(S.rig.chains.flatMap((c) => Array.from({ length: c.count }, (_, i) => c.first + i))); this.list = S.rig.names.flatMap((name, i) => (QUIET.test(name) || chains.has(i) ? [] : [i])); const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.list.length * 6), 3)); this.lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xbcd6ff, depthTest: false, transparent: true, opacity: 0.8 })); this.dots = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ depthTest: false, transparent: true, opacity: 0.95 }), Math.max(1, this.list.length)); this.dots.count = this.list.length; for (const o of [this.lines, this.dots]) { o.frustumCulled = false; this.layer.add(o); } this.lines.renderOrder = 1; this.dots.renderOrder = 2;
  }
  private wipe() { for (const o of [this.lines, this.dots]) if (o) { this.layer.remove(o); o.geometry.dispose(); (o.material as THREE.Material).dispose(); } this.lines = this.dots = null; this.shown = null; this.list = []; }
  // ---- Treffer in Bildpunkten
  private screen(p: THREE.Vector3) { return this.kit.view.project(p.x, p.y, p.z); }
  /** Griff unter der Maus. Der des Gewählten geht vor, außer die Maus steht mitten auf einem anderen Gelenk. */
  private hitGrip(x: number, y: number, joint: string | null = null, reach = 0): GripPart | null { const h = this.grip.probe(x, y); return h && joint && joint !== this.bone && reach < 4 && h.far > 3 ? null : h?.part ?? null; }
  private hitJoint(x: number, y: number): string | null { this.reach = 99; const r = this.host.rig(); if (!r || !this.visible) return null; const u = this.kit.view.unit; let best: string | null = null, far = 11; for (const i of this.list) { v.copy(r.L.S.p[i]!).applyMatrix4(r.root.matrixWorld); const s = this.screen(v), name = r.L.S.rig.names[i]!, d = Math.hypot(s.x - x, s.y - y) / u - (Handles.ends.test(name) ? 2 : 0) - (name === this.bone ? 1 : 0); if (s.visible && d < far) { far = d; best = name; } } this.reach = far; return best; }

  /** `joints`: nur Gelenke zählen, auch wenn ein Ring des Gewählten darüberliegt */
  down(p: ViewPointer, joints = false): boolean {
    const f = joints ? null : this.frame, joint = this.hitJoint(p.x, p.y), part = this.hitGrip(p.x, p.y, joint, this.reach), start = (kind: 'grip' | 'joint' | 'orbit', frame: Frame, plane: THREE.Plane, bone: string) => { this.grab = { kind, part: kind === 'grip' ? part : null, from: p.ray.intersectPlane(plane, new THREE.Vector3()) ?? frame.p.clone(), plane, bone, x: p.x, y: p.y, moved: false, frame, first: p }; return true; };
    if (f && part) { this.grip.grab(part, p); if (part.kind === 'turn') this.ring = part.axis; return start('grip', f, new THREE.Plane(), this.bone ?? ''); }
    if (joint !== null) { const r = this.host.rig()!, i = r.L.S.rig.index.get(joint)!, at = r.L.S.p[i]!.clone().applyMatrix4(r.root.matrixWorld); if (this.bone !== joint) this.ring = null; this.bone = joint; this.host.pick(joint); return start('joint', { p: at, q: new THREE.Quaternion() }, new THREE.Plane().setFromNormalAndCoplanarPoint(this.kit.view.camera.getWorldDirection(new THREE.Vector3()), at), joint); }
    const c = this.host.orbit(); if (c) return start('orbit', { p: c.clone(), q: new THREE.Quaternion() }, new THREE.Plane(), ''); return false;
  }
  move(p: ViewPointer, dragging: boolean) {
    const g = this.grab, { grip, kit } = this; if (!dragging || !g) { const j = this.hitJoint(p.x, p.y); grip.hot = this.hitGrip(p.x, p.y, j, this.reach); this.hover = grip.hot ? null : j; kit.window.document.body.style.cursor = grip.hot || this.hover ? 'grab' : ''; return; }
    if (g.kind === 'orbit') { const at = p.raw ?? p; if (!g.moved) kit.view.remember(); kit.view.orbit(g.frame.p, -(at.x - g.x) * 0.007, (at.y - g.y) * 0.007); g.x = at.x; g.y = at.y; g.moved = true; return; } if (!this.host.edits()) return; if (!g.moved) { g.moved = true; this.host.begin(); }
    if (g.kind === 'grip') { const r = grip.pull(p); if (!r) return; this.give(g.bone, g.frame, r); grip.say(p, r); return; }
    const hit = p.ray.intersectPlane(g.plane, w), r = this.host.rig(); if (!hit || !r) return; this.host.reach(g.bone, r.root.worldToLocal(hit.clone().sub(g.from).add(g.frame.p)));
  }
  /** Meldet Weg oder Winkel, gleich an welchen Achsen gezogen wurde: `turn` rechnet immer in den eigenen. */
  private give(bone: string, f: Frame, r: Pulled) { if (r.kind === 'turn') this.host.turn(bone, new THREE.Quaternion().setFromAxisAngle(r.dir.clone().applyQuaternion((f.own ?? f.q).clone().invert()).normalize(), (r.deg * Math.PI) / 180)); else this.host.move(bone, r.by.clone()); }
  key(e: KeyboardEvent) { const g = this.grab, k = g?.kind === 'grip' ? this.grip.key(e) : null; if (k === 'typed' && g) this.move(this.grip.last ?? g.first, true); return k; }
  /** Pfeiltasten: ein kleiner Schritt in die Richtung, die man im Bild sieht; beim Drehen um den zuletzt gezogenen Ring */
  nudge(right: number, up: number, fine: boolean): boolean {
    const f = this.frame, { view } = this.kit; if (!f || this.grab || !this.host.edits()) return false; const rules = view.rules(this.kind), axes = this.grip.axes(f.own ?? f.q, false, this.space), k = fine ? 0.1 : 1, base = { part: { kind: 'free' } as GripPart, by: new THREE.Vector3(), dir: new THREE.Vector3(), deg: 0, size: { x: 1, y: 1, z: 1 } }; let r: Pulled;
    if (this.tool === 'pos') { const t = toward(view, f.p, axes, ALL, right, up); if (!t) return false; r = { ...base, kind: 'move', by: t.dir.multiplyScalar(t.sign * (rules.snap ? rules.grid : this.kind === 'bone' ? STEP.bone : STEP.film) * k) }; }
    else { const eye = view.camera.position.clone().sub(f.p).normalize(), dirs = ALL.map((a) => ({ a, dir: new THREE.Vector3(a === 'x' ? 1 : 0, a === 'y' ? 1 : 0, a === 'z' ? 1 : 0).applyQuaternion(axes) })), d = dirs.find((x) => x.a === this.ring) ?? dirs.reduce((b, x) => (Math.abs(x.dir.dot(eye)) > Math.abs(b.dir.dot(eye)) ? x : b)); /* rechts dreht im Uhrzeigersinn, wie man es sieht */ r = { ...base, kind: 'turn', dir: d.dir, deg: -(right || up) * (Math.sign(d.dir.dot(eye)) || 1) * (rules.snap ? rules.turn : STEP.deg) * k }; }
    this.host.begin(); this.give(this.bone ?? '', f, r); this.host.end(false); return true;
  }
  /** Liegt hier ein Gelenk? */ near(x: number, y: number) { return this.hitJoint(x, y) !== null; }
  /** Liegt hier ein Pfeil oder Ring? */ over(x: number, y: number) { return !!this.hitGrip(x, y); }
  up() { const g = this.grab; this.grab = null; this.grip.release(); if (!g) return; if (g.kind === 'orbit') { if (!g.moved) { this.bone = null; this.host.pick(null); } return; } if (g.moved) this.host.end(false); }
  cancel() { const g = this.grab; this.grab = null; this.grip.cancel(); if (g?.moved && g.kind !== 'orbit') this.host.end(true); }
  dispose() { this.wipe(); this.grip.hide(); const { view } = this.kit; if (view.grip === this) view.grip = null; if (view.hub === this.hub) view.hub = null; this.kit.window.document.body.style.cursor = ''; }
  /** Beschreibt, was Ziehen an diesem Gelenk tut */ static hint(L: Local, bone: string) { return Handles.ends.test(bone) && limbOf(L.S, bone) ? 'folgt mit gebeugtem Arm oder Bein' : 'dreht das Glied davor'; }
}
