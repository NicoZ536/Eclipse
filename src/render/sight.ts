import * as THREE from 'three';
import type { GameSession } from '../contracts/app';
import type { Actor } from '../contracts/sim';
import { damp, smoothstep } from '../core/math';
import { SIGHT_MAX, type WorldUniforms } from './core/world';
import type { Occluders, Shape } from './environment/occluders';
import type { Figure } from './figures';
import { SightContour } from './sightContour';
import { viewActor } from './stage';

interface Win { /** Anteil verdeckter Prüfpunkte */ hid: number; /** verdeckt, mit Hysterese */ want: boolean; /** Sekunden bis zum erlaubten Schließen */ hold: number; /** 0..1, linear über die Zeit */ open: number; x: number; y: number; z: number; h: number; r: number; seen: number; rank: number; /** Vergrößerung unter ausladenden Kronen, weich nachgeführt; Ziel */ big: number; bigTo: number }

const RISE = 1 / 0.2, FALL = 1 / 0.2, OPEN_AT = 0.25, CLOSE_AT = 0.1, HOLD = 0.15, /** Vorsprung offener Fenster beim Vergeben der Plätze */ STAY = 1.5, RANGE = 14, /** Objekte mit Kontur je Bild */ SHAPES = 8;
/** Prüfpunkte: seitlicher Versatz in Radien, Höhe als Anteil */
const PROBES: readonly (readonly [number, number])[] = [[0, 0.12], [-0.8, 0.35], [0.8, 0.35], [0, 0.55], [-0.6, 0.75], [0.6, 0.75], [0, 0.92]];

/**
 * Sichtfenster: öffnet vor verdeckten Figuren (Held, Partner, nahe Gegner) weich eine Fläche, in der hohe Dinge auf Stichlinien ausgedünnt
 * werden. Hier entsteht nur, wo und wie weit; das Muster steckt im Weltmaterial, der Konturpass liest dieselben Werte.
 */
export class SightWindows {
  private wins = new Map<number, Win>(); private tick = 0; private o = new THREE.Vector3(); private d = new THREE.Vector3(); private v = new THREE.Vector3(); private list: Win[] = []; private shapes: Shape[] = []; private cuts: Shape[] = []; private contour: SightContour;
  constructor(scene: THREE.Scene, private u: WorldUniforms) { this.contour = new SightContour(scene, u); }
  clear() { this.wins.clear(); this.contour.show([]); this.u.uWinB.value.forEach((b) => b.set(0, 0, 0, 0)); }
  private probe(w: Win, cam: THREE.Camera, occ: Occluders) {
    let n = 0, wide = 0; const dx = cam.position.x - w.x, dz = cam.position.z - w.z, l = Math.hypot(dx, dz) || 1; occ.aim(w.x, w.z, this.d.set(dx, 0, dz), w.r + 0.2);
    for (const [s, h] of PROBES) { this.o.set(w.x - (dz / l) * s * w.r, w.y + h * w.h, w.z + (dx / l) * s * w.r); if (occ.blocked(this.o, this.d.copy(cam.position).sub(this.o).normalize())) { n++; wide = Math.max(wide, occ.hitR); } }
    if (n) w.bigTo = 1 + 0.6 * smoothstep((wide - 3.2) / 2.5); return n / PROBES.length;
  }
  /** Mitspieler außerhalb des Bilds bekommen keinen Platz, sonst fehlt er vor den Augen */
  private inView(a: Actor, cam: THREE.Camera) { const v = this.v.set(a.x, 1, a.z).project(cam); return Math.abs(v.x) < 1.12 && Math.abs(v.y) < 1.2; }
  update(s: GameSession, figs: ReadonlyMap<number, Figure>, cam: THREE.PerspectiveCamera, dt: number, occ: Occluders) {
    const t = ++this.tick, me = viewActor(s), { wins, list } = this; let i = 0;
    const take = (a: Actor, rank: number) => {
      const f = figs.get(a.id); if (!f) return; const p = f.root.position; let w = wins.get(a.id); if (!w) wins.set(a.id, (w = { hid: 0, want: false, hold: 0, open: 0, x: 0, y: 0, z: 0, h: 0, r: 0, seen: 0, rank: 0, big: 1, bigTo: 1 }));
      w.x = p.x; w.y = p.y; w.z = p.z; w.h = 1.8 * a.scale; w.r = Math.max(0.45, a.radius); w.seen = t; w.rank = rank;
      if ((t + i++) % 3 === 0) w.hid = this.probe(w, cam, occ); // reihum, je Figur jedes dritte Bild
      if (w.hid >= OPEN_AT) { w.want = true; w.hold = HOLD; } else if (w.hid <= CLOSE_AT && (w.hold -= dt) <= 0) w.want = false;
    };
    if (me) for (const a of s.state.actors) { if (a.dead) continue; if (a.id === me.id) take(a, 0); else if (a.kind === 'player') { if (this.inView(a, cam)) take(a, 1); } else if (a.team === 'foes') { const d = Math.hypot(a.x - me.x, a.z - me.z) - (a.boss ? 8 : 0); if (d < RANGE) take(a, a.boss ? 2 : 3 + d); } }
    // Plätze nach Rang: Held und Partner zuerst, dann Boss und die nächsten Gegner; wer keinen bekommt, schließt weich, bevor ein anderer nachrückt
    list.length = 0; for (const w of wins.values()) { if (w.seen !== t) w.want = false; if (w.want || w.open > 0) list.push(w); }
    list.sort((a, b) => a.rank - b.rank - (a.open > 0 ? STAY : 0) + (b.open > 0 ? STAY : 0)); let want = 0, busy = 0; for (const w of list) if (w.open > 0) busy++;
    for (const w of list) { const on = w.want && want < SIGHT_MAX && (w.open > 0 || busy < SIGHT_MAX); if (w.want) want++; if (on && w.open <= 0) busy++; if (w.open <= 0) w.big = w.bigTo; else w.big = damp(w.big, w.bigTo, 5, dt); w.open = Math.min(1, Math.max(0, w.open + dt * (on ? RISE : -FALL))); }
    for (const [id, w] of wins) if (w.open <= 0 && w.seen !== t) wins.delete(id);
    this.list = list.filter((w) => w.open > 0); this.write(cam);
    const { shapes } = this, n = this.list.length; shapes.length = 0; // Konturen gerecht verteilt: erst jedem Fenster sein Anteil, dann der Rest der Reihe nach
    for (const share of n > 1 ? [Math.ceil(SHAPES / n), SHAPES] : [SHAPES]) for (const w of this.list) { if (shapes.length >= SHAPES) break; this.d.copy(cam.position).sub(this.o.set(w.x, w.y + w.h * 0.5, w.z)).normalize(); occ.aim(w.x, w.z, this.d, w.r + 0.5); occ.along(this.o, this.d, w.r + 0.5, shapes, Math.min(SHAPES, shapes.length + share)); } this.contour.show(shapes);
    // Alles, was in den Bildbereich eines Fensters ragen kann, bekommt das Material mit Ausdünnung
    const { cuts } = this; cuts.length = 0; for (const w of this.list) { const wide = (w.r + 1.65) * w.big + 0.4; this.d.copy(cam.position).sub(this.o.set(w.x, w.y + w.h * 0.5, w.z)).normalize(); occ.aim(w.x, w.z, this.d, wide); occ.along(this.o, this.d, wide, cuts, 40); } occ.cut(cuts);
  }
  /** Bildlage als Tangenten des Sehwinkels: unabhängig von Auflösung und Seitenverhältnis */
  private write(cam: THREE.PerspectiveCamera) {
    const { uWinA, uWinB } = this.u, tilt = this.v.set(0, 1, 0).transformDirection(cam.matrixWorldInverse), up = Math.max(0.2, tilt.y), side = Math.sqrt(1 - up * up);
    for (let i = 0; i < SIGHT_MAX; i++) {
      const w = this.list[i], b = uWinB.value[i]!; if (!w) { b.set(0, 0, 0, 0); continue; }
      const c = this.v.set(w.x, w.y + w.h * 0.5, w.z).applyMatrix4(cam.matrixWorldInverse), z = Math.max(1, -c.z), dx = cam.position.x - w.x, dz = cam.position.z - w.z, l = Math.hypot(dx, dz) || 1;
      uWinA.value[i]!.set(c.x / z, c.y / z, z / ((w.r + 1.65) * w.big), z / ((w.h * 0.5 * up + w.r * side + 1.45) * w.big)); b.set(dx / l, dz / l, (dx * w.x + dz * w.z) / l + 0.14, smoothstep(w.open));
    }
  }
}
