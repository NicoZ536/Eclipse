import * as THREE from 'three';
import type { CameraRig } from '../../render/camera';
import * as flight from '../core/flight';
import type { Point, Pose } from '../core/flight';
import type { GripKind, GripRules, GripSeat } from './grip';

export type { Point, Pose };
/** Zeigerereignis im Bild des Spiels: Punkte, Richtung in der Welt und Stelle am Boden */
export interface ViewPointer { x: number; y: number; button: number; buttons: number; shift: boolean; ctrl: boolean; alt: boolean; ray: THREE.Ray; ground: { x: number; z: number } | null; /** Stelle der Maus selbst, wenn `x`, `y` feiner laufen (Alt, Empfindlichkeit) */ raw?: { x: number; y: number } }
/** Werkzeug, das den Zeiger im Bild bekommt (Anfasser, Pinsel). `down` gibt zurück, ob es das Ziehen übernimmt. */
export interface ViewTool { down(p: ViewPointer): boolean; move?(p: ViewPointer, dragging: boolean): void; up?(p: ViewPointer): void; cancel?(): void; cursor?: string; /** meint die Stelle unter der Maus selbst (Pinsel, Gummiband, Punkt am Boden): Empfindlichkeit und Alt gelten nicht */ exact?: boolean }
export interface Hit { ref: string; /** Abstand vom Auge */ distance: number }

/** Unter diesem Anteil ihrer Länge gilt eine Achse als schräg */ const FLAT = 0.66;
/** So kurz im Bild lässt sich eine Achse nicht mehr sinnvoll greifen */ export const STUB = 0.12;
const UP = new THREE.Vector3(0, 1, 0);

/** Frühere Ansicht: Ort und Blick, dazu ob die Kamera frei war */ export interface Past { pose: Pose; free: boolean; scope: string }
/** Vorgaben der Anfasser, solange der Rahmen des Editors nichts anderes sagt */ export const RULES: GripRules = { space: 'own', snap: false, grid: 0.5, turn: 15, scale: 0.1 };

/** Freie Kamera, Zeichenebene über dem Bild und Auswahl per Klick. Bindet sich an die Kamera des Spiels, ohne deren Verhalten zu ändern. */
export class View {
  /** Freie Kamera statt der Spielkamera */ free = false;
  readonly pose: Pose = { x: 0, y: 18, z: 18, yaw: Math.PI, pitch: 0.95, fov: 35 };
  /** Fremde Kameraführung (Zwischensequenz, Kamera der Szene): setzt Ort und Blick selbst, geht der freien Kamera vor */ director: ((cam: THREE.PerspectiveCamera) => boolean) | null = null;
  /** Zeichnung über dem fertigen Bild; sie verdeckt nichts im Spiel und wird nie Teil davon */ readonly overlay = new THREE.Scene();
  private layers = new Map<string, THREE.Group>(); private ray = new THREE.Raycaster(); private ndc = new THREE.Vector2(); private v = new THREE.Vector3();
  /** Klickauswahl: Jede Quelle nennt ihren nächsten Treffer. */ readonly pickers = new Set<(ray: THREE.Ray, x: number, y: number) => Hit | null>();
  /** Werkzeuge, das zuletzt gesetzte zuerst */ readonly tools: ViewTool[] = [];

  /** Bildpunkte des Spiels je sichtbarem Bildpunkt: größer als 1, wenn der Editor das Bild verkleinert. Anfasser bleiben damit gleich groß und gleich gut zu greifen. */ unit = 1;
  /** Mitte des Gezeigten auf einer Bühne; `null` = freie Welt. `show` = die Bühne rückt Auswahl oder alles selbst ins Bild. */ hub: (Point & { show?(what: 'pick' | 'all'): void }) | null = null;
  /** Sichtbarer Anfasser (Szene, Knochen, Film, Werkstatt); setzt sich selbst in jedem Bild */ grip: GripSeat | null = null;
  /** Einstellungen der Anfasser je Art, setzt der Rahmen des Editors */ rules: (kind: GripKind) => GripRules = () => RULES;
  /** Frühere Ansichten, die jüngste zuletzt */ readonly past: Past[] = []; /** Bereich, zu dem die Ansicht gehört: Zurück führt nie auf eine fremde Bühne */ scope = 'scene';

  constructor(private rig: CameraRig, private gl: THREE.WebGLRenderer) {
    const update = rig.update.bind(rig); rig.update = (s, dt) => { update(s, dt); this.guide(); };
    this.overlay.matrixWorldAutoUpdate = true;
  }
  get camera(): THREE.PerspectiveCamera { return this.rig.cam; }
  get size() { const el = this.gl.domElement; return { w: el.clientWidth || 1, h: el.clientHeight || 1 }; }

  /** Übernimmt die jetzige Spielkamera als Ausgangspunkt. */
  takeOver() { const d = this.camera.getWorldDirection(this.v); Object.assign(this.pose, { x: this.camera.position.x, y: this.camera.position.y, z: this.camera.position.z, yaw: Math.atan2(d.x, d.z), pitch: Math.asin(THREE.MathUtils.clamp(-d.y, -1, 1)), fov: this.camera.fov }); this.free = true; }
  /** Merkt die jetzige Ansicht für „Zurück“. Zweimal dieselbe zählt einmal. */
  remember() { const { past } = this, last = past[past.length - 1], pose = this.free ? { ...this.pose } : this.seen(); if (last && last.free === this.free && last.scope === this.scope && flight.samePose(last.pose, pose)) return; past.push({ pose, free: this.free, scope: this.scope }); if (past.length > 60) past.shift(); }
  /** Letzte andere Ansicht dieses Bereichs; sie ist danach verbraucht. */
  recall(): Past | null { const now = this.free ? this.pose : this.seen(); for (;;) { const p = this.past.pop(); if (!p) return null; if (p.scope === this.scope && !(p.free === this.free && flight.samePose(p.pose, now))) return p; } }
  /** Lage der Kamera, wie sie gerade im Bild steht, auch wenn sie nicht frei ist */
  seen(): Pose { const c = this.camera, d = c.getWorldDirection(new THREE.Vector3()); return { x: c.position.x, y: c.position.y, z: c.position.z, yaw: Math.atan2(d.x, d.z), pitch: Math.asin(THREE.MathUtils.clamp(-d.y, -1, 1)), fov: c.fov }; }
  /** Blickrichtung der freien Kamera */
  forward(out = new THREE.Vector3()) { const { yaw, pitch } = this.pose, c = Math.cos(pitch); return out.set(Math.sin(yaw) * c, -Math.sin(pitch), Math.cos(yaw) * c); }
  look(dyaw: number, dpitch: number) { Object.assign(this.pose, flight.look(this.pose, dyaw, dpitch)); }
  /** Verschiebt längs der eigenen Achsen, in Metern */
  move(right: number, up: number, ahead: number) { Object.assign(this.pose, flight.shift(this.pose, right, up, ahead)); }
  /** Kreist um eine Stelle; sie behält ihren Platz im Bild. */
  orbit(center: Point, dyaw: number, dpitch: number) { Object.assign(this.pose, flight.orbit(this.pose, center, dyaw, dpitch)); }
  /** Heran (`k` < 1) oder zurück; die Stelle bleibt unter der Maus. */
  zoom(at: Point, k: number, least?: number) { Object.assign(this.pose, flight.zoom(this.pose, at, k, least)); }
  /** Rückt eine Stelle ins Bild; `r` ist die Größe des Gezeigten, `least` der kleinste Abstand. */
  focus(x: number, y: number, z: number, r = 1.5, least = 2.5) { this.remember(); if (!this.free) this.takeOver(); const flat = this.flat, f = this.forward(), d = Math.max(least * (flat ? flight.spread(flight.WIDE_FOV) / flight.spread(this.pose.fov) : 1), (r * 1.6) / flight.spread(this.pose.fov)); this.pose.x = x - f.x * d; this.pose.y = y - f.y * d; this.pose.z = z - f.z * d; this.far = d; }
  /** Blick ohne Tiefe: Gleich Großes ist überall gleich groß */ get flat() { return flight.isFlat(this.pose); }
  /** Abstand des Gezeigten; nach ihm richten sich Schärfe der Tiefe, Nebel und Schatten */ far = 20; private lent: { near: number; far: number } | null = null;
  /** Von sehr weit weg gesehen braucht die Kamera andere Grenzen, sonst wäre alles abgeschnitten. Sie gelten nur für dieses eine Bild: Danach findet jeder die gewohnten vor. */
  private clip() { const c = this.camera, high = 2 * flight.spread(this.pose.fov) * this.far; this.lent ??= { near: c.near, far: c.far }; /* Was weiter vorn liegt, als das Bild hoch ist, fällt weg: Sonst stünde beim Blick von der Seite immer ein Baum davor. */ c.near = Math.max(0.5, this.far - Math.max(4, high)); c.far = this.far * 1.2 + 120; c.updateProjectionMatrix(); }

  private guide() {
    const cam = this.camera; if (this.director?.(cam)) { this.settle(); return; } if (!this.free) return; const p = this.pose;
    cam.position.set(p.x, p.y, p.z); cam.up.copy(UP); cam.lookAt(this.v.copy(cam.position).add(this.forward(new THREE.Vector3()))); if (cam.fov !== p.fov) { cam.fov = p.fov; cam.updateProjectionMatrix(); } if (this.flat) this.clip(); this.settle();
  }
  /** Schatten, Lichter und Detailstufen richten sich nach der Mitte des Bildes, nicht nach der Spielfigur. */
  private settle() { const cam = this.camera, f = cam.getWorldDirection(this.v), t = this.free && this.flat ? this.far : f.y < -0.05 ? Math.min(40, -cam.position.y / f.y) : 20; this.rig.focus.set(cam.position.x + f.x * t, 0, cam.position.z + f.z * t); cam.updateMatrixWorld(); }

  layer(id: string): THREE.Group { let g = this.layers.get(id); if (!g) { g = new THREE.Group(); g.name = id; this.layers.set(id, g); this.overlay.add(g); } return g; }
  /** Leert eine Ebene und gibt ihre Netze frei. */
  clear(id: string) { const g = this.layers.get(id); if (!g) return; g.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); for (const x of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) x.dispose(); }); g.clear(); }
  /** Nach dem Bild des Spiels: zeichnet die Ebenen darüber. */
  drawOverlay() { this.paint(); if (this.lent) { Object.assign(this.camera, this.lent); this.lent = null; } }
  private paint() {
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
  /** Weg auf einer Ebene zu einem Weg der Maus. Von schräg oben folgt die Stelle genau der Maus; bei flachem Blick läuft sie höchstens anderthalbmal so weit und kippt nie über den Horizont. `steep` legt beim Greifen fest, welche Rechnung gilt. */
  across(at: Point, n: Point, dx: number, dy: number, steep = this.steep(at, n)): THREE.Vector3 | null {
    if (steep) { const c = this.project(at.x, at.y, at.z), hit = this.rayAt(c.x + dx, c.y + dy).intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(n.x, n.y, n.z), new THREE.Vector3(at.x, at.y, at.z)), new THREE.Vector3()); return hit && this.hold(at, hit.sub(this.v.set(at.x, at.y, at.z)), dx, dy); }
    const eye = this.camera.position, u = new THREE.Vector3().crossVectors(new THREE.Vector3(n.x, n.y, n.z), new THREE.Vector3(at.x - eye.x, at.y - eye.y, at.z - eye.z)); if (u.lengthSq() < 1e-12) u.set(1, 0, 0); u.normalize(); const w = new THREE.Vector3().crossVectors(u, new THREE.Vector3(n.x, n.y, n.z)).normalize(); return u.clone().multiplyScalar(this.along(at, u, dx, dy)).addScaledVector(w, this.along(at, w, dx, dy));
  }
  /** Blickt man steil genug auf die Ebene, um ihr genau zu folgen? */
  steep(at: Point, n: Point) { const e = this.camera.position, x = at.x - e.x, y = at.y - e.y, z = at.z - e.z; return Math.abs(x * n.x + y * n.y + z * n.z) > 0.42 * Math.hypot(x, y, z); }
  /** Kürzt einen Weg auf einer Ebene auf höchstens das Zweieinhalbfache des Mauswegs (flacher Blick über den Boden) */
  hold<T extends Point>(at: Point, by: T, dx: number, dy: number): T { const far = Math.hypot(by.x, by.y, by.z), most = Math.hypot(dx, dy) * this.scaleAt(at.x, at.y, at.z) * 2.5; if (far > most && far > 0) { const k = most / far; by.x *= k; by.y *= k; by.z *= k; } return by; }
  pick(x: number, y: number): Hit | null { const ray = this.rayAt(x, y).clone(); let best: Hit | null = null; for (const p of this.pickers) { const h = p(ray, x, y); if (h && (!best || h.distance < best.distance)) best = h; } return best; }
}
