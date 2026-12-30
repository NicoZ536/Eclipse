import * as THREE from 'three';
import type { CameraRig } from '../../render/camera';

export interface Pose { x: number; y: number; z: number; /** Gierwinkel */ yaw: number; /** Neigung, positiv = nach unten */ pitch: number; fov: number }
/** Zeigerereignis im Bild des Spiels: Punkte, Richtung in der Welt und Stelle am Boden */
export interface ViewPointer { x: number; y: number; button: number; buttons: number; shift: boolean; ctrl: boolean; alt: boolean; ray: THREE.Ray; ground: { x: number; z: number } | null }
/** Werkzeug, das den Zeiger im Bild bekommt (Anfasser, Pinsel). `down` gibt zurück, ob es das Ziehen übernimmt. */
export interface ViewTool { down(p: ViewPointer): boolean; move?(p: ViewPointer, dragging: boolean): void; up?(p: ViewPointer): void; cancel?(): void; cursor?: string }
export interface Hit { ref: string; /** Abstand vom Auge */ distance: number }

interface Point { x: number; y: number; z: number }
/** Unter diesem Anteil ihrer Länge gilt eine Achse als schräg */ const FLAT = 0.66;
/** So kurz im Bild lässt sich eine Achse nicht mehr sinnvoll greifen */ export const STUB = 0.12;
const UP = new THREE.Vector3(0, 1, 0), LIMIT = Math.PI / 2 - 0.02;

/** Freie Kamera, Zeichenebene über dem Bild und Auswahl per Klick. Bindet sich an die Kamera des Spiels, ohne deren Verhalten zu ändern. */
export class View {
  /** Freie Kamera statt der Spielkamera */ free = false;
  readonly pose: Pose = { x: 0, y: 18, z: 18, yaw: Math.PI, pitch: 0.95, fov: 35 };
  /** Fremde Kameraführung (Zwischensequenz, Kamera der Szene): setzt Ort und Blick selbst, geht der freien Kamera vor */ director: ((cam: THREE.PerspectiveCamera) => boolean) | null = null;
  /** Zeichnung über dem fertigen Bild; sie verdeckt nichts im Spiel und wird nie Teil davon */ readonly overlay = new THREE.Scene();
  private layers = new Map<string, THREE.Group>(); private ray = new THREE.Raycaster(); private ndc = new THREE.Vector2(); private v = new THREE.Vector3();
  /** Klickauswahl: Jede Quelle nennt ihren nächsten Treffer. */ readonly pickers = new Set<(ray: THREE.Ray, x: number, y: number) => Hit | null>();
  /** Werkzeuge, das zuletzt gesetzte zuerst */ readonly tools: ViewTool[] = [];

  constructor(private rig: CameraRig, private gl: THREE.WebGLRenderer) {
    const update = rig.update.bind(rig); rig.update = (s, dt) => { update(s, dt); this.guide(); };
    this.overlay.matrixWorldAutoUpdate = true;
  }
  get camera(): THREE.PerspectiveCamera { return this.rig.cam; }
  get size() { const el = this.gl.domElement; return { w: el.clientWidth || 1, h: el.clientHeight || 1 }; }

  /** Übernimmt die jetzige Spielkamera als Ausgangspunkt. */
  takeOver() { const d = this.camera.getWorldDirection(this.v); Object.assign(this.pose, { x: this.camera.position.x, y: this.camera.position.y, z: this.camera.position.z, yaw: Math.atan2(d.x, d.z), pitch: Math.asin(THREE.MathUtils.clamp(-d.y, -1, 1)), fov: this.camera.fov }); this.free = true; }
  /** Blickrichtung der freien Kamera */
  forward(out = new THREE.Vector3()) { const { yaw, pitch } = this.pose, c = Math.cos(pitch); return out.set(Math.sin(yaw) * c, -Math.sin(pitch), Math.cos(yaw) * c); }
  look(dyaw: number, dpitch: number) { this.pose.yaw += dyaw; this.pose.pitch = THREE.MathUtils.clamp(this.pose.pitch + dpitch, -LIMIT, LIMIT); }
  /** Verschiebt längs der eigenen Achsen, in Metern */
  move(right: number, up: number, ahead: number) { const f = this.forward(), r = new THREE.Vector3().crossVectors(f, UP).normalize(), u = new THREE.Vector3().crossVectors(r, f); for (const [v, k] of [[r, right], [u, up], [f, ahead]] as const) { this.pose.x += v.x * k; this.pose.y += v.y * k; this.pose.z += v.z * k; } }
  orbit(center: { x: number; y: number; z: number }, dyaw: number, dpitch: number) { const d = Math.hypot(this.pose.x - center.x, this.pose.y - center.y, this.pose.z - center.z); this.look(dyaw, dpitch); const f = this.forward(); this.pose.x = center.x - f.x * d; this.pose.y = center.y - f.y * d; this.pose.z = center.z - f.z * d; }
  /** Rückt eine Stelle ins Bild; `r` ist die Größe des Gezeigten. */
  focus(x: number, y: number, z: number, r = 1.5) { if (!this.free) this.takeOver(); const f = this.forward(), d = Math.max(2.5, (r * 1.6) / Math.tan(THREE.MathUtils.degToRad(this.pose.fov) / 2)); this.pose.x = x - f.x * d; this.pose.y = y - f.y * d; this.pose.z = z - f.z * d; }

  private guide() {
    const cam = this.camera; if (this.director?.(cam)) { this.settle(); return; } if (!this.free) return; const p = this.pose;
    cam.position.set(p.x, p.y, p.z); cam.up.copy(UP); cam.lookAt(this.v.copy(cam.position).add(this.forward(new THREE.Vector3()))); if (cam.fov !== p.fov) { cam.fov = p.fov; cam.updateProjectionMatrix(); } this.settle();
  }
  /** Schatten, Lichter und Detailstufen richten sich nach der Mitte des Bildes, nicht nach der Spielfigur. */
  private settle() { const cam = this.camera, f = cam.getWorldDirection(this.v), t = f.y < -0.05 ? Math.min(40, -cam.position.y / f.y) : 20; this.rig.focus.set(cam.position.x + f.x * t, 0, cam.position.z + f.z * t); cam.updateMatrixWorld(); }

  layer(id: string): THREE.Group { let g = this.layers.get(id); if (!g) { g = new THREE.Group(); g.name = id; this.layers.set(id, g); this.overlay.add(g); } return g; }
  /** Leert eine Ebene und gibt ihre Netze frei. */
  clear(id: string) { const g = this.layers.get(id); if (!g) return; g.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); for (const x of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) x.dispose(); }); g.clear(); }
  /** Nach dem Bild des Spiels: zeichnet die Ebenen darüber. */
  drawOverlay() {
    if (![...this.layers.values()].some((g) => g.visible && g.children.length)) return; const { gl } = this, clear = gl.autoClear, target = gl.getRenderTarget(), shadow = gl.shadowMap.autoUpdate, tone = gl.toneMapping;
    gl.autoClear = false; gl.shadowMap.autoUpdate = false; gl.toneMapping = THREE.NoToneMapping; gl.setRenderTarget(null);
    try { gl.clearDepth(); gl.render(this.overlay, this.camera); } finally { gl.autoClear = clear; gl.shadowMap.autoUpdate = shadow; gl.toneMapping = tone; gl.setRenderTarget(target); }
  }

  rayAt(x: number, y: number): THREE.Ray { const { w, h } = this.size; this.ray.setFromCamera(this.ndc.set((x / w) * 2 - 1, -(y / h) * 2 + 1), this.camera); return this.ray.ray; }
  groundAt(x: number, y: number, height = 0): { x: number; z: number } | null { const r = this.rayAt(x, y); if (Math.abs(r.direction.y) < 1e-4) return null; const t = (height - r.origin.y) / r.direction.y; return t > 0 ? { x: r.origin.x + r.direction.x * t, z: r.origin.z + r.direction.z * t } : null; }
  project(x: number, y: number, z: number): { x: number; y: number; visible: boolean } { const { w, h } = this.size, v = this.v.set(x, y, z).project(this.camera); return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h, visible: v.z < 1 }; }
  /** Meter je Bildpunkt an dieser Stelle: So bleiben Anfasser immer gleich groß. */
  scaleAt(x: number, y: number, z: number) { return (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2) * this.camera.position.distanceTo(this.v.set(x, y, z))) / this.size.h; }
  /** Richtung einer Achse im Bild: Bildpunkte je Meter, dazu ihr Anteil an der vollen Länge (0 = zeigt genau aufs Auge) */
  slope(at: Point, dir: Point): { x: number; y: number; share: number } { const m = this.scaleAt(at.x, at.y, at.z), h = m * 40, a = this.project(at.x, at.y, at.z), b = this.project(at.x + dir.x * h, at.y + dir.y * h, at.z + dir.z * h), x = (b.x - a.x) / h, y = (b.y - a.y) / h; return { x, y, share: Math.hypot(x, y) * m }; }
  /** Weg auf einer Achse (m) zu einem Weg der Maus. Schräg stehende Achsen folgen höchstens anderthalbmal so weit wie die Maus: Genau gerechnet schösse das Teil davon, je mehr die Achse zum Auge zeigt. */
  along(at: Point, dir: Point, dx: number, dy: number): number { const s = this.slope(at, dir), l = Math.hypot(s.x, s.y); if (l < 1e-6) return 0; return ((dx * s.x + dy * s.y) / l / l) * Math.min(1, s.share / FLAT); }
  /** Kürzt einen Weg auf einer Ebene auf höchstens das Zweieinhalbfache des Mauswegs (flacher Blick über den Boden) */
  hold<T extends Point>(at: Point, by: T, dx: number, dy: number): T { const far = Math.hypot(by.x, by.y, by.z), most = Math.hypot(dx, dy) * this.scaleAt(at.x, at.y, at.z) * 2.5; if (far > most && far > 0) { const k = most / far; by.x *= k; by.y *= k; by.z *= k; } return by; }
  pick(x: number, y: number): Hit | null { const ray = this.rayAt(x, y).clone(); let best: Hit | null = null; for (const p of this.pickers) { const h = p(ray, x, y); if (h && (!best || h.distance < best.distance)) best = h; } return best; }
}
