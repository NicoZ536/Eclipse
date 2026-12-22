import * as THREE from 'three';
import type { GameSession } from '../../../contracts/app';
import type { Element } from '../../../contracts/ids';
import type { Actor } from '../../../contracts/sim';
import { Crowd } from '../pool';
import type { FxKit } from '../types';

export const TAU = Math.PI * 2;
export const rnd = (a: number, b: number) => a + (b - a) * Math.random();
/** Startgeschwindigkeit, mit der ein gebremstes Teilchen in `life` Sekunden die Strecke `dist` schafft */
export const reach = (dist: number, life: number, drag: number) => (dist * drag) / (1 - Math.exp(-drag * life));

/** Umgebung eines Ereignisses: Werkzeuge, Sitzung, verzögerte Folgeeffekte. */
export class Stage {
  s: GameSession | null = null; time = 0; private queue: { t: number; fn: () => void }[] = []; private v = new THREE.Vector3(); private crowd = new Crowd();
  constructor(readonly k: FxKit) {}
  later(delay: number, fn: () => void) { if (delay <= 0.01) fn(); else if (this.queue.length < 160) this.queue.push({ t: this.time + delay, fn }); }
  /** mehrere Schläge in gleichem Abstand */ repeat(n: number, gap: number, fn: (i: number) => void) { for (let i = 0; i < n; i++) this.later(i * gap, () => fn(i)); }
  update(dt: number) { this.time += dt; const q = this.queue; for (let i = 0; i < q.length; ) { if (q[i]!.t <= this.time) { const f = q[i]!.fn; q[i] = q[q.length - 1]!; q.pop(); f(); } else i++; } }
  reset() { this.queue.length = 0; this.crowd.clear(); this.time = 0; }
  private hitAt = -1; private hits = 0;
  /** Wievielter Treffer in diesem Bild (ab 0): Zusätze zeichnet nur der erste, ab dem vierten bleibt es beim Funken */ nth(): number { if (this.hitAt !== this.time) { this.hitAt = this.time; this.hits = 0; } return this.hits++; }
  /** Platz für eine große Entladung: höchstens `max` gleichzeitig je 3-m-Kreis */ room(x: number, z: number, life: number, max = 1) { return this.crowd.take(0, x, z, this.time, life, max); }
  /** Bildtönung, bewusst nur ein Hauch: das Licht macht die Punktlampe */ flash(color: string, strength = 0.06, dur = 0.12) { this.k.ctx.flash(color, Math.min(0.08, strength), Math.min(0.12, dur)); }
  actor(id: number): Actor | undefined { return id ? this.s?.state.actors.find((a) => a.id === id) : undefined; }
  local(id: number) { return !!this.s && id === this.s.localId; }
  /** Weltpunkt eines Sockels, ohne Figur geschätzt; der Vektor gilt bis zum nächsten Aufruf */
  socket(a: Actor, name: 'hand' | 'offhand' | 'weaponTip' | 'chest' | 'head'): THREE.Vector3 {
    const f = this.k.ctx.figure(a.id); if (f) return f.socket(name, this.v); const h = tall(a);
    return name === 'chest' ? this.v.set(a.x, h * 0.6, a.z) : name === 'head' ? this.v.set(a.x, h * 0.95, a.z) : this.v.set(a.x + Math.sin(a.facing) * 0.6, h * 0.6, a.z + Math.cos(a.facing) * 0.6);
  }
  light(x: number, y: number, z: number, color: string, power: number, range = 8, dur = 0.3) { this.k.ctx.lights.flash(x, y, z, color, power, range, dur); }
}
/** Höhe und Brusthöhe eines Akteurs */
export const tall = (a: Actor) => 1.8 * a.scale;
export const chest = (a: Actor) => 1.05 * a.scale + a.y;
export const isElement = (e: string): e is Element => ['physical', 'fire', 'ice', 'lightning', 'shadow', 'arcane', 'poison', 'spirit'].includes(e);
