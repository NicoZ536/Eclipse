/**
 * Abbildung Welt → Bildschirm, einmal je Bild aus sechs Stichproben der Kamera bestimmt.
 * `worldToScreen` liest die Fenstergröße; mitten zwischen Stiländerungen erzwingt das im mobilen Browser jedes Mal eine Stilberechnung.
 * Hier liegen alle Lesezugriffe am Anfang des Bildes, danach ist jeder Punkt reine Rechnung.
 */
export interface Point { x: number; y: number; visible: boolean }
export type Project = (x: number, y: number, z: number) => Point;

/** Abstand der Stichproben in Metern */
const S = 5;
export class Projector {
  private x0 = 0; private z0 = 0; private u: [number, number, number, number] = [0, 0, 0, 0]; private v: [number, number, number, number] = [0, 0, 0, 0]; private c: [number, number, number] = [0, 0, 0]; private w = 1; private h = 1;
  /** Bildbreite dieses Bildes */ get wide() { return this.w; }
  /** Kamera um den Punkt (x, z) vermessen; `w`, `h` = Bildgröße. */
  read(to: Project, x: number, z: number, w: number, h: number) {
    this.x0 = x; this.z0 = z; this.w = w; this.h = h;
    const o = to(x, 0, z), a = to(x + S, 0, z), b = to(x, S, z), d = to(x, 0, z + S), g = to(x + S, 0, z + S), k = to(x + S, S, z + S);
    // Bildpunkt = (Zeile · Welt) / (1 + c · Welt). Die Ecke in der Bodenebene liefert cx und cz, die obere Ecke danach cy.
    const m = g.x - a.x, n = g.x - d.x, p = g.y - a.y, q = g.y - d.y, r = a.x + d.x - o.x - g.x, s = a.y + d.y - o.y - g.y, det = m * q - n * p || 1e-9, cx = (r * q - n * s) / det, cz = (m * s - r * p) / det;
    const eu = a.x + b.x + d.x - 2 * o.x - k.x - cx * (k.x - a.x) - cz * (k.x - d.x), ev = a.y + b.y + d.y - 2 * o.y - k.y - cx * (k.y - a.y) - cz * (k.y - d.y), du = k.x - b.x, dv = k.y - b.y, cy = (eu * du + ev * dv) / (du * du + dv * dv || 1e-9);
    this.c = [cx / S, cy / S, cz / S];
    this.u = [(a.x * (1 + cx) - o.x) / S, (b.x * (1 + cy) - o.x) / S, (d.x * (1 + cz) - o.x) / S, o.x]; this.v = [(a.y * (1 + cx) - o.y) / S, (b.y * (1 + cy) - o.y) / S, (d.y * (1 + cz) - o.y) / S, o.y];
  }
  /** `out` nimmt das Ergebnis auf; ohne Angabe entsteht ein neuer Punkt. */
  at(x: number, y: number, z: number, out: Point = { x: 0, y: 0, visible: false }): Point {
    const X = x - this.x0, Z = z - this.z0, { u, v, c } = this, w = 1 + c[0] * X + c[1] * y + c[2] * Z, sx = (u[0] * X + u[1] * y + u[2] * Z + u[3]) / w, sy = (v[0] * X + v[1] * y + v[2] * Z + v[3]) / w;
    out.x = sx; out.y = sy; out.visible = w > 0 && sx > -0.05 * this.w && sx < 1.05 * this.w && sy > -0.05 * this.h && sy < 1.05 * this.h; return out;
  }
}
