import type { CameraSet } from '../../shape/controls';

/** Rechnet eine Kameraart in Ort und Blickpunkt um. Reine Rechnung ohne Bild: Eigene Spiele, Eclipse (../controls) und die Vorschau im Editor benutzen dieselbe. */
export interface Eye { /** Ort */ x: number; y: number; z: number; /** Blickpunkt */ tx: number; ty: number; tz: number; /** Blickrichtung am Boden, rad */ yaw: number }
/** Was sie zeigt: Mitte der Figuren, Blickrichtung der ersten, wie weit sie auseinanderstehen */
export interface Seen { x: number; y: number; z: number; /** Grad */ rot: number; spread: number }
const RAD = Math.PI / 180, wrap = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

export class Rig {
  zoom = 1; readonly eye: Eye = { x: 0, y: 10, z: 10, tx: 0, ty: 0, tz: 0, yaw: 0 }; private at = { x: 0, y: 0, z: 0 }; private turn = 0; private lead = { x: 0, z: 0 }; private fresh = true; private shook = 0; private t = 0;
  snap() { this.fresh = true; } shake(p: number) { this.shook = Math.min(1.2, Math.max(this.shook, p)); }
  zoomBy(d: number, c: CameraSet) { this.zoom = Math.min(c.zoom[1], Math.max(c.zoom[0], this.zoom * (1 + d))); }
  /** `calm`: ohne Beben */
  update(c: CameraSet, s: Seen, dt: number, calm = false): Eye {
    const e = this.eye, k = this.fresh ? 1 : 1 - Math.exp(-dt / Math.max(0.001, c.soft * 0.35)), a = this.at; this.t += dt; const face = s.rot * RAD, ahead = c.ahead;
    this.lead.x += (Math.sin(face) * ahead - this.lead.x) * (this.fresh ? 1 : Math.min(1, dt * 2)); this.lead.z += (Math.cos(face) * ahead - this.lead.z) * (this.fresh ? 1 : Math.min(1, dt * 2));
    a.x += (s.x + this.lead.x - a.x) * k; a.y += (s.y - a.y) * (this.fresh ? 1 : Math.min(1, k * 0.8)); a.z += (s.z + this.lead.z - a.z) * k; const zoom = Math.min(c.zoom[1], Math.max(c.zoom[0], this.zoom)), far = c.far * zoom + s.spread * 0.8;
    /* Blickrichtung 0 sieht nach −z; hinter der Figur folgt sie deren Drehung */ const want = c.kind === 'chase' ? s.rot + 180 + c.yaw : c.yaw; this.turn += this.fresh ? want - this.turn : wrap(want - this.turn) * Math.min(1, dt * 3); const yaw = this.turn * RAD, p = Math.min(89.9, c.pitch) * RAD; this.fresh = false;
    if (c.kind === 'fixed') { [e.x, e.y, e.z] = c.at; [e.tx, e.ty, e.tz] = c.to; e.yaw = Math.atan2(-(c.to[0] - c.at[0]), -(c.to[2] - c.at[2])) || 0; } else { e.tx = a.x; e.ty = a.y + c.lift; e.tz = a.z; e.x = a.x + Math.sin(yaw) * Math.cos(p) * far; e.y = e.ty + Math.sin(p) * far; e.z = a.z + Math.cos(yaw) * Math.cos(p) * far; e.yaw = yaw; }
    if (this.shook > 0 && !calm) { const q = this.shook ** 2 * 0.35; e.x += Math.sin(this.t * 71) * q; e.y += Math.sin(this.t * 83 + 1) * q; e.z += Math.sin(this.t * 67 + 2) * q; } this.shook = Math.max(0, this.shook - dt * 2); return e;
  }
}
/** Bewegung aus der Sicht der Kamera (x rechts, y vorwärts) in die Welt */
export const toField = (x: number, y: number, yaw: number): { x: number; z: number } => ({ x: Math.cos(yaw) * x - Math.sin(yaw) * y, z: -Math.sin(yaw) * x - Math.cos(yaw) * y });
