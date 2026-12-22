/**
 * Große gezeichnete Körper für Rezepte (Wassersäule, Wellenwand, Sichel, Staubwand, Nebelschwade, Dorn, Steinplatte).
 * Fester Vorrat ohne Zuteilung je Bild; gezeichnet wird in den vorhandenen Stapeln der Zonen, also ohne eigenen Zeichenaufruf.
 */
import { palIndex, type Pal } from './zonesGl';
import { FORM } from './zonesUpright';
import { ZONE_SOLID } from './zonesModels';

export type FormKind = keyof typeof FORM;
export type SolidKind = keyof typeof ZONE_SOLID;
/** Aufrechte Zeichnung: w, h in Metern, yaw = Blickrichtung der Fläche (Wand, Sichel, Staub, Schwade), Strahl: Länge h und Gefälle drop */
export interface Form { kind: FormKind; x: number; y?: number; z: number; w: number; h: number; yaw?: number; pal: Pal; life: number; delay?: number; /** Zeit bis zur vollen Größe */ rise?: number; /** waagrechte Geschwindigkeit */ vx?: number; vz?: number; /** Endgröße als Faktor */ grow?: number; /** Endbreite als Faktor, gleichmäßig mit der Zeit (Ringstücke bleiben geschlossen) */ spread?: number; hdr?: number; alpha?: number; drop?: number }
/** Körper im Modellstapel: schießt hoch, bleibt, sinkt zurück */
export interface Rise { kind: SolidKind; x: number; y?: number; z: number; yaw?: number; /** Neigung nach vorn (yaw) */ tilt?: number; /** Anfangsneigung, aus der er aufklappt */ from?: number; s: number; sy?: number; life: number; delay?: number; rise?: number }

const outBack = (t: number) => { t = Math.min(1, Math.max(0, t)) - 1; return 1 + t * t * (2.7 * t + 1.7); };
interface Slot { on: boolean; solid: boolean; kind: number; t: number; x: number; y: number; z: number; w: number; h: number; yaw: number; pal: number; life: number; rise: number; vx: number; vz: number; grow: number; spread: number; hdr: number; alpha: number; tilt: number; from: number; seed: number }
export type DrawForm = (kind: number, x: number, y: number, z: number, w: number, h: number, seed: number, a: number, pal: number, phase: number, lean: number, hdr: number) => void;
export type DrawSolid = (kind: number, x: number, y: number, z: number, ry: number, rx: number, rz: number, s: number, sy: number) => void;

export class Forms {
  readonly cap = 120; private slots: Slot[] = []; private next = 0; private n = 0;
  constructor(private heightAt: (x: number, z: number) => number) { for (let i = 0; i < this.cap; i++) this.slots.push({ on: false, solid: false, kind: 0, t: 0, x: 0, y: 0, z: 0, w: 0, h: 0, yaw: 0, pal: 0, life: 1, rise: 0.1, vx: 0, vz: 0, grow: 1, spread: 1, hdr: 1, alpha: 1, tilt: 0, from: 0, seed: 0 }); }
  /** Stellen der Helden: Nebel, Staub und Wellen laufen dort flach vorbei, Figuren bleiben sichtbar */ readonly heroes = new Float32Array(16); private seen = 0;
  spare(actors: Iterable<{ kind: string; dead: boolean; x: number; z: number }>) { this.seen = 0; for (const a of actors) if (a.kind === 'player' && !a.dead && this.seen < 8) { this.heroes[this.seen * 2] = a.x; this.heroes[this.seen * 2 + 1] = a.z; this.seen++; } }
  private room(x: number, z: number) { let d = 9; for (let i = 0; i < this.seen; i++) d = Math.min(d, Math.hypot(x - this.heroes[i * 2]!, z - this.heroes[i * 2 + 1]!)); return Math.min(1, Math.max(0, (d - 1.5) / 1.4)); }
  /** laufende Einträge (Prüfungen, Messung) */ get count() { let c = 0; for (const s of this.slots) if (s.on) c++; return c; }
  private take(): Slot { for (let i = 0; i < this.cap; i++) { const s = this.slots[(this.next + i) % this.cap]!; if (!s.on) { this.next = (this.next + i + 1) % this.cap; return s; } } const s = this.slots[this.next]!; this.next = (this.next + 1) % this.cap; return s; }
  add(f: Form) {
    const s = this.take(); s.on = true; s.solid = false; s.kind = FORM[f.kind]; s.t = -(f.delay ?? 0); s.x = f.x; s.z = f.z; s.y = this.heightAt(f.x, f.z) + (f.y ?? 0); s.w = f.w; s.h = f.h; s.yaw = f.yaw ?? 0; s.pal = palIndex(f.pal); s.life = f.life; s.rise = f.rise ?? 0.12; s.spread = f.spread ?? 1; s.vx = f.vx ?? 0; s.vz = f.vz ?? 0; s.grow = f.grow ?? 1; s.hdr = f.hdr ?? 1; s.alpha = f.alpha ?? 1; s.tilt = f.drop ?? 0; s.seed = (this.n++ * 0.618) % 1;
  }
  solid(f: Rise) {
    const s = this.take(); s.on = true; s.solid = true; s.kind = ZONE_SOLID[f.kind]; s.t = -(f.delay ?? 0); s.x = f.x; s.z = f.z; s.y = this.heightAt(f.x, f.z) + (f.y ?? 0); s.w = f.s; s.h = f.sy ?? f.s; s.yaw = f.yaw ?? 0; s.tilt = f.tilt ?? 0; s.from = f.from ?? s.tilt; s.life = f.life; s.rise = f.rise ?? 0.14; s.seed = (this.n++ * 0.618) % 1;
  }
  /** zeichnet alle laufenden Einträge in die Stapel der Zonen */
  update(dt: number, draw: DrawForm, put: DrawSolid) {
    for (const s of this.slots) {
      if (!s.on) continue; s.t += dt; if (s.t < 0) continue; const k = s.t / s.life; if (k >= 1) { s.on = false; continue; }
      if (s.solid) { const up = outBack(s.t / s.rise), sink = Math.min(1, (1 - k) * 3.2), q = Math.min(1, s.t / (s.rise * 1.6)), tilt = s.from + (s.tilt - s.from) * outBack(q); put(s.kind, s.x, s.y - 0.05 - (1 - sink) * 0.5 * s.h, s.z, s.yaw, tilt, (s.seed - 0.5) * 0.24, s.w * (0.7 + 0.3 * sink), s.h * Math.max(0.02, up * (0.25 + 0.75 * sink))); continue; }
      const up = s.rise > 0 ? outBack(s.t / s.rise) : 1, g = 1 + (s.grow - 1) * (1 - (1 - k) * (1 - k)); s.x += s.vx * dt; s.z += s.vz * dt;
      const free = s.kind === FORM.swath || s.kind === FORM.wave || s.kind === FORM.crest ? this.room(s.x, s.z) : 1; draw(s.kind, s.x, s.y, s.z, s.w * g * (1 + (s.spread - 1) * k) * (0.5 + 0.5 * Math.min(1, up)), s.h * g * Math.max(0.02, up) * (0.45 + 0.55 * free), s.seed, s.alpha * (s.kind === FORM.swath ? 0.3 + 0.7 * free : 1) * Math.min(1, (1 - k) * 6), s.pal, s.kind === FORM.ray ? s.tilt : k, s.yaw, s.hdr);
    }
  }
  clear() { for (const s of this.slots) s.on = false; }
}
