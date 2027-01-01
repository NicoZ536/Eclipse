import { prefs } from '../../core/prefs';
import * as flight from '../../core/flight';
import type { Point, Pose, Side } from '../../core/flight';
import type { Eye } from './eye';
import { type Roll, Wheel, type WheelLike, factor } from '../../core/wheel';

/** Dauer einer Kamerafahrt zu einer fertigen Ansicht (ms) */ const GLIDE = 260;
/** Bogenmaß je Bildpunkt beim Kreisen und Umsehen */ const TURN = 0.0065, LOOK = 0.0035;

/** Führt die Kamera eines Bildes. Alle Eingaben (Leiste, Würfel, Maus, Trackpad, Tasten) landen hier und bewegen das Bild gleich. */
export class Navigator {
  readonly wheel = new Wheel(); /** jemand hat die Kamera angefasst */ readonly touched = new Set<() => void>(); private trip: { from: Pose; to: Pose; a: number; b: number; at: number; then?: () => void } | null = null; private last = { kind: '', at: -1e9 }; private pinch = 1; private keep = 20;
  constructor(readonly eye: Eye, private now: () => number = () => performance.now()) {}
  private get speed() { return prefs.now.nav.speed; }

  /** Abstand des Gezeigten längs des Blicks: Von ihm hängt ab, wie weit ein Bildpunkt in Metern ist. */
  far(p = this.eye.pose()): number { const c = this.eye.centre(), k = flight.spread(flight.WIDE_FOV) / flight.spread(p.fov); if (c) { const d = flight.dot({ x: c.x - p.x, y: c.y - p.y, z: c.z - p.z }, flight.basis(p.yaw, p.pitch).f); if (d > 0.05) return (this.keep = Math.max(0.2, Math.min(d, 150 * k))); } return this.keep; }
  /** Meter je Bildpunkt am Gezeigten */ private metres(p = this.eye.pose()) { return (2 * flight.spread(p.fov) * this.far(p)) / Math.max(1, this.eye.size().h); }
  /** Stelle, um die gekreist wird; liegt sie nicht im Bild, die Bildmitte */
  pivot(): Point { const p = this.eye.pose(), b = flight.basis(p.yaw, p.pitch), c = this.eye.centre(); if (c) { const d = { x: c.x - p.x, y: c.y - p.y, z: c.z - p.z }, f = flight.dot(d, b.f), s = flight.spread(p.fov) * f, { w, h } = this.eye.size(); if (f > 0.05 && Math.abs(flight.dot(d, b.u)) < s && Math.abs(flight.dot(d, b.r)) < (s * w) / h) return c; } const far = this.far(p); return { x: p.x + b.f.x * far, y: p.y + b.f.y * far, z: p.z + b.f.z * far }; }

  /** Beginn einer Bewegung: Die Kamera wird frei, und die Ansicht davor lässt sich zurückholen. Schnell Aufeinanderfolgendes zählt als eine Bewegung. */
  begin(kind: string): boolean {
    const { eye } = this; if (!eye.ready) return false; const t = this.now(); if (this.last.kind !== kind || t - this.last.at > 700) { this.land(); eye.remember(); } this.last = { kind, at: t }; if (!eye.free) eye.take(); for (const f of this.touched) f(); return true;
  }
  /** Das Bild folgt der Hand: Bildpunkt für Bildpunkt. */
  pan(dx: number, dy: number, speed = 1) { if (!this.begin('pan')) return; const p = this.eye.pose(), m = this.metres(p) * speed; this.eye.set(flight.shift(p, -dx * m, dy * m, 0)); }
  private hub: { at: Point; until: number } | null = null;
  turn(dx: number, dy: number) { if (!this.begin('turn')) return; /* Eine Geste kreist bis zum Ende um dieselbe Stelle, auch wenn unterwegs etwas anderes in die Bildmitte gerät. */ const t = this.now(); if (!this.hub || t > this.hub.until) this.hub = { at: this.pivot(), until: 0 }; this.hub.until = t + 700; this.eye.set(flight.orbit(this.eye.pose(), this.hub.at, -dx * TURN, dy * TURN)); }
  look(dx: number, dy: number) { if (!this.begin('look')) return; this.eye.set(flight.look(this.eye.pose(), -dx * LOOK, dy * LOOK)); }
  /** Näher (`k` < 1) oder weiter weg, auf eine Stelle im Bild zu; ohne Angabe auf das Gezeigte */
  zoom(k: number, x?: number, y?: number) { if (!this.begin('zoom')) return; const p = this.eye.pose(), at = x === undefined || y === undefined ? this.ahead(p) : this.eye.under(x, y) ?? this.ahead(p); this.eye.set(flight.zoom(p, at, k, this.eye.least * (flight.isFlat(p) ? flight.spread(flight.WIDE_FOV) / flight.spread(p.fov) : 1))); }
  /** Bildmitte im Abstand des Gezeigten */ private ahead(p: Pose): Point { const { f } = flight.basis(p.yaw, p.pitch), d = this.far(p); return { x: p.x + f.x * d, y: p.y + f.y * d, z: p.z + f.z * d }; }
  /** Fliegen in Metern je Sekunde, nah am Gezeigten langsam */
  fly(right: number, up: number, ahead: number, dt: number) { if (!this.begin('look')) return; const p = this.eye.pose(), k = flight.isFlat(p) ? flight.spread(p.fov) / flight.spread(flight.WIDE_FOV) : 1, s = Math.max(1.2, Math.min(32, this.far(p) * k * 0.8)) * this.speed * dt; this.eye.set(flight.shift(p, right * s, up * s, ahead * s)); }

  /** Rad, zwei Finger, Kneifen */
  roll(e: WheelLike & { shiftKey: boolean; altKey: boolean }, x: number, y: number): Roll {
    const { nav } = prefs.now, kind = this.wheel.read(e, nav.device), px = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1; if (!e.deltaX && !e.deltaY) return kind;
    if (kind === 'scroll') { const dx = -e.deltaX * px * this.speed, dy = -e.deltaY * px * this.speed; if (e.shiftKey || e.altKey) this.turn(dx, dy); else this.pan(dx, dy); } else { const k = factor(e, kind, this.speed); this.zoom(nav.flip ? 1 / k : k, x, y); } return kind;
  }
  /** Kneifen in Safari: Dort kommt es als eigenes Ereignis mit dem Verhältnis seit Beginn. */
  gesture(type: string, scale: number, x: number, y: number) { if (type === 'gesturestart') this.pinch = 1; else if (type === 'gesturechange' && scale > 0) { const k = this.pinch / scale; this.pinch = scale; this.zoom(prefs.now.nav.flip ? 1 / k : k, x, y); } }

  // ---- Fertige Ansichten
  /** Führt `change` aus und fährt weich dorthin, statt zu springen. */
  private go(change: () => void) { const { eye } = this; this.land(); const from = eye.pose(), a = this.far(from); change(); const to = eye.pose(), c = eye.centre(), d = c ? flight.dot({ x: c.x - to.x, y: c.y - to.y, z: c.z - to.z }, flight.basis(to.yaw, to.pitch).f) : 0; this.start(from, to, a, d > 0.05 ? d : a * (flight.spread(from.fov) / flight.spread(to.fov))); }
  private start(from: Pose, to: Pose, a: number, b: number, then?: () => void) { if (flight.samePose(from, to)) { then?.(); return; } if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) { this.eye.set(to); then?.(); return; } this.eye.set(from); this.trip = { from, to, a, b, at: this.now(), then }; }
  get gliding() { return !!this.trip; }
  /** nach jedem Bild */ frame() { const t = this.trip; if (!t) return; if (!this.eye.ready) { this.trip = null; return; } const k = (this.now() - t.at) / GLIDE; if (k >= 1) this.land(); else this.eye.set(flight.between(t.from, t.to, t.a, t.b, k)); }
  /** Beendet eine Fahrt sofort am Ziel */ land() { const t = this.trip; if (!t) return; this.trip = null; this.eye.set(t.to); t.then?.(); }
  private jump(kind: string, change: () => void) { this.last.at = -1e9; if (!this.begin(kind)) return; this.last.at = -1e9; this.go(change); }
  show(what: 'pick' | 'all') { this.jump('show', () => this.eye.show(what)); }
  side(side: Side) { this.jump('side', () => { const p = this.eye.pose(), c = this.pivot(), d = Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z); this.eye.set(flight.sided(p, c, d, side)); }); }
  get flat() { return this.eye.ready && flight.isFlat(this.eye.pose()); }
  /** Mit und ohne Tiefe; das Gezeigte bleibt gleich groß. */ toggleFlat() { this.jump('flat', () => { const p = this.eye.pose(); this.eye.set(flight.lens(p, this.far(p), flight.isFlat(p) ? flight.WIDE_FOV : flight.FLAT_FOV)); }); }
  to(pose: Pose) { this.jump('to', () => this.eye.set({ ...pose })); }
  /** Zurück zur vorherigen Ansicht; war es die Kamera des Spiels oder Films, übernimmt sie wieder. */
  back(): boolean { const { eye } = this; if (!eye.ready) return false; this.land(); const p = eye.recall(); if (!p) return false; this.last.at = -1e9; const home = eye.home; if (!p.free && home) { home.run(); return true; } if (!eye.free) eye.take(); const from = eye.pose(), a = this.far(from); this.start(from, p.pose, a, a * (flight.spread(from.fov) / flight.spread(p.pose.fov))); return true; }
}
