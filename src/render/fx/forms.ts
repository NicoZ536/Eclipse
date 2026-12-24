/**
 * Große gezeichnete Körper für Rezepte (Wassersäule, Wellenwand, Sichel, Staubwand, Nebelschwade, Dorn, Steinplatte).
 * Fester Vorrat ohne Zuteilung je Bild; gezeichnet wird in den vorhandenen Stapeln der Zonen, also ohne eigenen Zeichenaufruf.
 */
import type { Shape } from '../../contracts/sim';
import { palIndex, type Pal } from './zonesGl';
import { FORM } from './zonesUpright';
import { ZONE_SOLID } from './zonesModels';

export type FormKind = keyof typeof FORM;
export type SolidKind = keyof typeof ZONE_SOLID;
/** Aufrechte Zeichnung: w, h in Metern, yaw = Blickrichtung der Fläche (Wand, Sichel, Staub, Schwade), Strahl: Länge h und Gefälle drop */
export interface Form { kind: FormKind; x: number; y?: number; z: number; w: number; h: number; yaw?: number; pal: Pal; life: number; delay?: number; /** Zeit bis zur vollen Größe */ rise?: number; /** waagrechte Geschwindigkeit */ vx?: number; vz?: number; /** Endgröße als Faktor */ grow?: number; /** Endbreite als Faktor, gleichmäßig mit der Zeit (Ringstücke bleiben geschlossen) */ spread?: number; hdr?: number; alpha?: number; drop?: number; /* Welle: freies Ende links 1, rechts 2, beide 3 */ /** Ringstück einer Welle: laufende Nummer, damit das Muster über die Fugen hinweg weiterläuft */ arc?: number }
/** Körper im Modellstapel: schießt hoch, bleibt, sinkt zurück */
export interface Rise { kind: SolidKind; x: number; y?: number; z: number; yaw?: number; /** Neigung nach vorn (yaw) */ tilt?: number; /** Anfangsneigung, aus der er aufklappt */ from?: number; s: number; sy?: number; life: number; delay?: number; rise?: number }

const outBack = (t: number) => { t = Math.min(1, Math.max(0, t)) - 1; return 1 + t * t * (2.7 * t + 1.7); };
/** Ringstücke überlappen, damit zwischen den nach außen geneigten Wänden oben kein Keil offen bleibt; 1,03 steckt schon in der Breite aus dem Rezept */
const LAP = 1.14;
interface Slot { on: boolean; solid: boolean; kind: number; t: number; x: number; y: number; z: number; w: number; h: number; yaw: number; pal: number; life: number; rise: number; vx: number; vz: number; grow: number; spread: number; hdr: number; alpha: number; tilt: number; from: number; seed: number; arc: number }
export type DrawForm = (kind: number, x: number, y: number, z: number, w: number, h: number, seed: number, a: number, pal: number, phase: number, lean: number, hdr: number) => void;
export type DrawSolid = (kind: number, x: number, y: number, z: number, ry: number, rx: number, rz: number, s: number, sy: number) => void;

export class Forms {
  readonly cap = 120; private slots: Slot[] = []; private next = 0; private n = 0;
  constructor(private heightAt: (x: number, z: number) => number) { for (let i = 0; i < this.cap; i++) this.slots.push({ on: false, solid: false, kind: 0, t: 0, x: 0, y: 0, z: 0, w: 0, h: 0, yaw: 0, pal: 0, life: 1, rise: 0.1, vx: 0, vz: 0, grow: 1, spread: 1, hdr: 1, alpha: 1, tilt: 0, from: 0, seed: 0, arc: -1 }); }
  /** Stellen, die frei bleiben: erst Helden, dann Gegner außer Bossen (nur für Nebel). Dort laufen die Formen flach vorbei. */ readonly heroes = new Float32Array(48); private seen = 0; private all = 0;
  /** ladende Gefahrenflächen: Mitte, Richtung, halbe Breite, halbe Länge (Kreis: Halbmesser, 0) */ private danger = new Float32Array(48 * 6); private nd = 0;
  spare(actors: Iterable<{ kind: string; team?: string; boss?: unknown; dead: boolean; x: number; z: number }>, zones?: Iterable<{ team: string; t: number; arm: number; x: number; z: number; rot: number; shape: Shape }>) {
    const H = this.heroes, D = this.danger; let n = 0; for (const a of actors) if (a.kind === 'player' && !a.dead && n < 8) { H[n * 2] = a.x; H[n * 2 + 1] = a.z; n++; } this.seen = n; for (const a of actors) if (a.kind !== 'player' && !a.boss && !a.dead && n < 24) { H[n * 2] = a.x; H[n * 2 + 1] = a.z; n++; } this.all = n;
    this.nd = 0; if (zones) for (const z of zones) { if (z.team !== 'foes' || z.t >= z.arm || this.nd >= 48) continue; const o = this.nd++ * 6, s = z.shape, c = s.k === 'rect' ? (s.offset ?? 0) + s.l / 2 : s.k === 'circle' ? s.offset ?? 0 : 0; D[o] = z.x + Math.sin(z.rot) * c; D[o + 1] = z.z + Math.cos(z.rot) * c; D[o + 2] = Math.sin(z.rot); D[o + 3] = Math.cos(z.rot); D[o + 4] = s.k === 'rect' ? s.w / 2 : s.r; D[o + 5] = s.k === 'rect' ? s.l / 2 : 0; }
  }
  private room(x: number, z: number, mist: boolean) { const H = this.heroes; let d2 = 81; for (let i = 0, n = mist ? this.all : this.seen; i < n; i++) { const dx = x - H[i * 2]!, dz = z - H[i * 2 + 1]!, q = dx * dx + dz * dz; if (q < d2) d2 = q; } return d2 >= 8.41 ? 1 : Math.max(0, (Math.sqrt(d2) - 1.5) / 1.4); }
  /** Steht hier ein Held oder gewöhnlicher Gegner? */
  crowded(x: number, z: number, r: number) { const H = this.heroes; for (let i = 0; i < this.all; i++) { const dx = x - H[i * 2]!, dz = z - H[i * 2 + 1]!; if (dx * dx + dz * dz < r * r) return true; } return false; }
  /** Lädt hier eine Gefahrenfläche? Dann bleibt alles am Boden, die Warnung ist wichtiger */
  private warned(x: number, z: number) { const D = this.danger; for (let i = 0; i < this.nd; i++) { const o = i * 6, dx = x - D[o]!, dz = z - D[o + 1]!, w = D[o + 4]!, l = D[o + 5]!; if (l > 0 ? Math.abs(dx * D[o + 3]! - dz * D[o + 2]!) < w + 0.6 && Math.abs(dx * D[o + 2]! + dz * D[o + 3]!) < l + 0.6 : dx * dx + dz * dz < (w + 0.6) * (w + 0.6)) return true; } return false; }
  /** laufende Einträge (Prüfungen, Messung) */ get count() { let c = 0; for (const s of this.slots) if (s.on) c++; return c; }
  private take(): Slot { for (let i = 0; i < this.cap; i++) { const s = this.slots[(this.next + i) % this.cap]!; if (!s.on) { this.next = (this.next + i + 1) % this.cap; return s; } } const s = this.slots[this.next]!; this.next = (this.next + 1) % this.cap; return s; }
  add(f: Form) {
    const s = this.take(); s.on = true; s.solid = false; s.kind = FORM[f.kind]; s.t = -(f.delay ?? 0); s.x = f.x; s.z = f.z; s.y = this.heightAt(f.x, f.z) + (f.y ?? 0); s.w = f.w; s.h = f.h; s.yaw = f.yaw ?? 0; s.pal = palIndex(f.pal); s.life = f.life; s.rise = f.rise ?? 0.12; s.spread = f.spread ?? 1; s.vx = f.vx ?? 0; s.vz = f.vz ?? 0; s.grow = f.grow ?? 1; s.hdr = f.hdr ?? 1; s.alpha = f.alpha ?? 1; s.tilt = f.drop ?? 0; s.arc = f.arc ?? -1; s.seed = (this.n++ * 0.618) % 1;
  }
  solid(f: Rise) {
    const s = this.take(); s.on = true; s.solid = true; s.kind = ZONE_SOLID[f.kind]; s.t = -(f.delay ?? 0); s.x = f.x; s.z = f.z; s.y = this.heightAt(f.x, f.z) + (f.y ?? 0); s.w = f.s; s.h = f.sy ?? f.s; s.yaw = f.yaw ?? 0; s.tilt = f.tilt ?? 0; s.from = f.from ?? s.tilt; s.life = f.life; s.rise = f.rise ?? 0.14; s.seed = (this.n++ * 0.618) % 1;
  }
  /** zeichnet alle laufenden Einträge in die Stapel der Zonen */
  update(dt: number, draw: DrawForm, put: DrawSolid) {
    for (const s of this.slots) {
      if (!s.on) continue; s.t += dt; if (s.t < 0) continue; const k = s.t / s.life; if (k >= 1) { s.on = false; continue; }
      if (s.solid) { const up = outBack(s.t / s.rise), sink = Math.min(1, (1 - k) * 3.2), q = Math.min(1, s.t / (s.rise * 1.6)), tilt = s.from + (s.tilt - s.from) * outBack(q), low = this.warned(s.x, s.z) ? 0.5 : 1; put(s.kind, s.x, s.y - 0.05 - (1 - sink) * 0.5 * s.h, s.z, s.yaw, tilt * low, (s.seed - 0.5) * 0.24, s.w * low * (0.7 + 0.3 * sink), s.h * low * Math.max(0.02, up * (0.25 + 0.75 * sink))); continue; }
      const up = s.rise > 0 ? outBack(s.t / s.rise) : 1, g = 1 + (s.grow - 1) * (1 - (1 - k) * (1 - k)); s.x += s.vx * dt; s.z += s.vz * dt;
      const wall = s.kind === FORM.wave, mist = s.kind === FORM.swath || s.kind === FORM.banner, soft = mist || wall || s.kind === FORM.crest, free = soft ? this.room(s.x, s.z, mist) * (this.warned(s.x, s.z) ? 0.2 : 1) : 1, w = s.w * (1 + (s.spread - 1) * k) * (s.arc >= 0 ? LAP : g * (0.5 + 0.5 * Math.min(1, up))), low = soft && free < 0.25 && !wall ? 0.35 + 2.6 * free : 1;
      draw(s.kind, s.x, s.y, s.z, w, s.h * g * Math.max(0.02, up) * (0.3 + 0.7 * free), s.arc >= 0 ? (s.arc * w) / (LAP * 1.03) : s.seed, s.alpha * (mist ? 0.15 + 0.85 * free : low) * Math.min(1, (1 - k) * 6), s.pal, s.kind === FORM.ray ? s.tilt : wall ? s.tilt : k, s.yaw, s.hdr);
    }
  }
  clear() { for (const s of this.slots) s.on = false; }
}
