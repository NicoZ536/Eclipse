import * as THREE from 'three';
import type { GameSession } from '../contracts/app';
import type { Actor } from '../contracts/sim';
import { damp, smoothstep } from '../core/math';
import { SIGHT_MAX, type WorldUniforms } from './core/world';
import type { Occluders, Shape } from './environment/occluders';
import type { Figure } from './figures';
import type { Steps } from './figures/core/tables';
import { SightContour } from './sightContour';
import { viewActor } from './stage';

interface Win { id: number; /** Anteil verdeckter Prüfpunkte */ hid: number; /** verdeckt, mit Hysterese */ want: boolean; /** Sekunden bis zum erlaubten Schließen */ hold: number; /** 0..1, linear über die Zeit */ open: number; x: number; y: number; z: number; h: number; r: number; seen: number; rank: number; /** Vergrößerung unter ausladenden Kronen, weich nachgeführt; Ziel */ big: number; bigTo: number }

const RISE = 1 / 0.2, FALL = 1 / 0.2, OPEN_AT = 0.25, CLOSE_AT = 0.1, HOLD = 0.15, /** Vorsprung offener Fenster beim Vergeben der Plätze */ STAY = 1.5, RANGE = 14, /** Objekte mit Kontur je Bild */ SHAPES = 8;
/** Prüfpunkte: seitlicher Versatz in Radien, Höhe als Anteil */
const PROBES: readonly (readonly [number, number])[] = [[0, 0.12], [-0.8, 0.35], [0.8, 0.35], [0, 0.55], [-0.6, 0.75], [0.6, 0.75], [0, 0.92]];
/** Reihenfolge beim Vergeben: nach Rang, offene Fenster mit Vorsprung */
const byRank = (a: Win, b: Win) => a.rank - b.rank - (a.open > 0 ? STAY : 0) + (b.open > 0 ? STAY : 0);

/**
 * Sichtfenster: öffnet vor verdeckten Figuren (Held, Partner, nahe Gegner) weich eine Fläche, in der hohe Dinge auf Stichlinien ausgedünnt
 * werden. Hier entsteht nur, wo und wie weit; das Muster steckt im Weltmaterial, der Konturpass liest dieselben Werte.
 */
export class SightWindows {
  private wins = new Map<number, Win>(); private tick = 0; private o = new THREE.Vector3(); private d = new THREE.Vector3(); private v = new THREE.Vector3(); private list: Win[] = []; private turn = 0; private shapes: Shape[] = []; private cuts: Shape[] = []; /** noch nicht vermessen */ private maybe: Shape[] = []; private contour: SightContour;
  constructor(scene: THREE.Scene, private u: WorldUniforms) { this.contour = new SightContour(scene, u); this.contour.cut.patient = true; }
  clear() { this.wins.clear(); this.shapes.length = this.cuts.length = 0; this.contour.clear(); this.u.uWinB.value.forEach((b) => b.set(0, 0, 0, 0)); }
  private probe(w: Win, cam: THREE.Camera, occ: Occluders) {
    let n = 0, wide = 0; const c = cam.position, dx = c.x - w.x, dz = c.z - w.z, l = Math.sqrt(dx * dx + dz * dz) || 1; occ.aim(w.x, w.z, this.d.set(dx, 0, dz), w.r + 0.2);
    for (let i = 0; i < PROBES.length; i++) { const q = PROBES[i]!, s = q[0], h = q[1]; this.o.set(w.x - (dz / l) * s * w.r, w.y + h * w.h, w.z + (dx / l) * s * w.r); if (occ.blocked(this.o, this.d.copy(c).sub(this.o).normalize())) { n++; wide = Math.max(wide, occ.hitR); } }
    if (n) w.bigTo = 1 + 0.6 * smoothstep((wide - 3.2) / 2.5); return n / PROBES.length;
  }
  /** Mitspieler außerhalb des Bilds bekommen keinen Platz, sonst fehlt er vor den Augen */
  private inView(a: Actor, cam: THREE.Camera) { const v = this.v.set(a.x, 1, a.z).project(cam); return Math.abs(v.x) < 1.12 && Math.abs(v.y) < 1.2; }
  /** Figur für ein Fenster vormerken und reihum prüfen, ob sie verdeckt ist */
  private take(a: Actor, rank: number, figs: ReadonlyMap<number, Figure>, cam: THREE.Camera, dt: number, occ: Occluders) {
    const f = figs.get(a.id), t = this.tick; if (!f) return; const p = f.root.position; let w = this.wins.get(a.id); if (!w) this.wins.set(a.id, (w = { id: a.id, hid: 0, want: false, hold: 0, open: 0, x: 0, y: 0, z: 0, h: 0, r: 0, seen: 0, rank: 0, big: 1, bigTo: 1 }));
    w.x = p.x; w.y = p.y; w.z = p.z; w.h = 1.8 * a.scale; w.r = Math.max(0.45, a.radius); w.seen = t; w.rank = rank;
    if ((t + this.turn++) % (dt < 0.01 ? 6 : 3) === 0) w.hid = this.probe(w, cam, occ); // reihum, je Figur jedes dritte Bild (bei 120 Bildern jedes sechste): 20-mal je Sekunde
    if (w.hid >= OPEN_AT) { w.want = true; w.hold = HOLD; } else if (w.hid <= CLOSE_AT && (w.hold -= dt) <= 0) w.want = false;
  }
  /** Mitte eines Fensters nach o, Richtung von dort zur Kamera nach d; wählt die Dinge dazwischen vor */
  private sightLine(w: Win, cam: THREE.Camera, occ: Occluders, wide: number) { this.d.copy(cam.position).sub(this.o.set(w.x, w.y + w.h * 0.5, w.z)).normalize(); occ.aim(w.x, w.z, this.d, wide); }
  update(s: GameSession, figs: ReadonlyMap<number, Figure>, cam: THREE.PerspectiveCamera, dt: number, occ: Occluders) {
    const t = ++this.tick, me = viewActor(s), { wins, list } = this; this.turn = 0;
    if (me) for (const a of s.state.actors) {
      if (a.dead) continue; if (a.id === me.id) this.take(a, 0, figs, cam, dt, occ); else if (a.kind === 'player') { if (this.inView(a, cam)) this.take(a, 1, figs, cam, dt, occ); }
      else if (a.team === 'foes') { const x = a.x - me.x, z = a.z - me.z, d = Math.sqrt(x * x + z * z) - (a.boss ? 8 : 0); if (d < RANGE) this.take(a, a.boss ? 2 : 3 + d, figs, cam, dt, occ); }
    }
    // Plätze nach Rang: Held und Partner zuerst, dann Boss und die nächsten Gegner; wer keinen bekommt, schließt weich, bevor ein anderer nachrückt
    list.length = 0; for (const w of wins.values()) { if (w.seen !== t) w.want = false; if (w.want || w.open > 0) list.push(w); }
    if (list.length > 1) list.sort(byRank); let want = 0, busy = 0, n = 0; for (const w of list) if (w.open > 0) busy++;
    for (const w of list) { const on = w.want && want < SIGHT_MAX && (w.open > 0 || busy < SIGHT_MAX); if (w.want) want++; if (on && w.open <= 0) busy++; if (w.open <= 0) w.big = w.bigTo; else w.big = damp(w.big, w.bigTo, 5, dt); w.open = Math.min(1, Math.max(0, w.open + dt * (on ? RISE : -FALL))); }
    for (const w of wins.values()) if (w.open <= 0 && w.seen !== t) wins.delete(w.id);
    for (const w of list) if (w.open > 0) list[n++] = w; list.length = n; this.write(cam); this.choose(cam, occ); this.contour.cut.ahead(occ.around);
  }
  /** Welche Dinge bekommen eine Kontur, welche das Material mit Ausdünnung? */
  private choose(cam: THREE.PerspectiveCamera, occ: Occluders) {
    const { list, shapes, cuts } = this, n = list.length;
    // Konturen gerecht verteilt: erst jedem Fenster sein Anteil, dann der Rest der Reihe nach
    shapes.length = 0; for (let round = n > 1 ? 0 : 1; round < 2; round++) { const share = round ? SHAPES : Math.ceil(SHAPES / n); for (const w of list) { if (shapes.length >= SHAPES) break; this.sightLine(w, cam, occ, w.r + 0.5); occ.along(this.o, this.d, w.r + 0.5, shapes, Math.min(SHAPES, shapes.length + share)); } } this.contour.show(shapes, cam);
    // Alles, was in den Bildbereich eines Fensters ragen kann, bekommt das Material mit Ausdünnung
    cuts.length = 0; for (const w of list) { const wide = (w.r + 1.65) * w.big + 0.4; this.sightLine(w, cam, occ, wide); occ.along(this.o, this.d, wide, cuts, 40, true); }
    // Davon bleibt übrig, was wirklich hineinragt: Alles andere sähe gleich aus und zeichnete sich nur unnötig einzeln
    this.contour.cut.extra = occ.survey; const { maybe } = this; maybe.length = 0; let m = 0; for (const c of cuts) { (c as Shape & { mesh?: THREE.Mesh }).mesh?.updateWorldMatrix(true, false); if (this.contour.cut.touches(c.geo, c.matrix, cam, occ.isCut(c), occ.fine(this.u, cam, c))) { if (this.contour.cut.sure) cuts[m++] = c; else maybe.push(c); } } for (const c of maybe) cuts[m++] = c; /* hinten an: Die Plätze gehören zuerst dem, was sicher verdeckt */ cuts.length = m; occ.cut(cuts, cam);
  }
  /** Generalprobe hinter dem Ladebild: Einmal geht ein Fenster hinter dem nächsten hohen Ding auf. Sonst übersetzte der Browser all das erst beim ersten verdeckten Gegner, 10 bis 30 ms mitten im Kampf. Was ringsum steht, vermessen danach die ersten Bilder (`ahead`) */
  *rehearse(cam: THREE.PerspectiveCamera, occ: Occluders): Steps {
    yield* this.contour.cut.readying(occ.moving); const i = occ.around.find((o) => o.geo.index && o.geo.boundingBox!.max.y > 2); if (!i || this.list.length) return; yield* this.contour.cut.readying([i]); const e = i.matrix.elements, dx = cam.position.x - e[12]!, dz = cam.position.z - e[14]!, l = Math.hypot(dx, dz) || 1;
    const w: Win = { id: -1, hid: 1, want: true, hold: 0, open: 1, x: e[12]! - (dx / l) * 1.5, y: e[13]!, z: e[14]! - (dz / l) * 1.5, h: 1.8, r: 0.45, seen: 0, rank: 0, big: 1, bigTo: 1 }; this.probe(w, cam, occ); w.big = w.bigTo = 1; yield; this.list.push(w); this.write(cam); this.choose(cam, occ); this.list.length = 0; occ.cut([], cam); this.clear();
  }
  /** Bildlage als Tangenten des Sehwinkels: unabhängig von Auflösung und Seitenverhältnis */
  private write(cam: THREE.PerspectiveCamera) {
    const { uWinA, uWinB } = this.u, tilt = this.v.set(0, 1, 0).transformDirection(cam.matrixWorldInverse), up = Math.max(0.2, tilt.y), side = Math.sqrt(1 - up * up);
    for (let i = 0; i < SIGHT_MAX; i++) {
      const w = this.list[i], b = uWinB.value[i]!; if (!w) { b.set(0, 0, 0, 0); continue; }
      const c = this.v.set(w.x, w.y + w.h * 0.5, w.z).applyMatrix4(cam.matrixWorldInverse), z = Math.max(1, -c.z), dx = cam.position.x - w.x, dz = cam.position.z - w.z, l = Math.sqrt(dx * dx + dz * dz) || 1;
      uWinA.value[i]!.set(c.x / z, c.y / z, z / ((w.r + 1.65) * w.big), z / ((w.h * 0.5 * up + w.r * side + 1.45) * w.big)); b.set(dx / l, dz / l, (dx * w.x + dz * w.z) / l + 0.14, smoothstep(w.open));
    }
  }
}
