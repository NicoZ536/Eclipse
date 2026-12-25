import * as THREE from 'three';
import type { GameSession } from '../contracts/app';
import type { Actor } from '../contracts/sim';
import { viewActor } from './stage';
import { closeUp } from './closeup';
import { FACE, SIGN, VIEW } from '../data/keepsake';
import { standNow, standOff } from './core/size';
import { clamp, damp, lerp, smoothstep } from '../core/math';

/** Freier Bildteil für den eigenen Helden (Bildkoordinaten -1..1): Füße nach unten, Kopf nach oben, seitlich; DIAL und STICK = Breite von Tastenfeld und Stick samt Leiste in Bildpunkten */
const FEET = 0.62, HEAD = 0.6, SIDE = 0.55, DIAL = 304, STICK = 208, /** so weit draußen darf ein naher Gefährte noch stehen */ MATE = 0.84, /** Abstand beim Streicheln in m */ LOW = 3.4;
/** Weicher Weg 0..1 ohne Ruck an beiden Enden */ const ease = (k: number) => k * k * k * (k * (k * 6 - 15) + 10);
/** Verfolgerkamera nach docs/GRAFIKSTIL.md: 55° Neigung, 35° Bildwinkel, dreht sich nie; sanft, zoombar, Boss- und Koop-Rahmung, Erschütterung. */
export class CameraRig {
  readonly cam = new THREE.PerspectiveCamera(35, 1, 1, 160); readonly focus = new THREE.Vector3(); readonly yaw = Math.PI * 1.25; zoom = 1; shakeScale = 1; reduced = false; /** Fingerbedienung: seitlich bleibt der Held zwischen Stick und Tasten */ touch = false; /** Tasten links, Stick rechts */ mirrored = false;
  /** Zug von Gefährten und Boss im letzten Bild, was davon nach einem Ereignis noch ausklingt, und wer gerade zieht */ private pull = new THREE.Vector2(); private rest = new THREE.Vector2(); private who = 0; /** Ort des Bosses im letzten Bild */ private foe = new THREE.Vector2(); private fresh = true; private viewId = 0; private own = new THREE.Vector2(); private width = 1280; /** Gefährten relativ zum Helden (x, z, Gewicht) */ private mates = [0, 1, 2, 3].map(() => new THREE.Vector3()); private near = 0; /** seitlich gekappter Zug (Bildanteil): So viel weiter außen darf der Boss stehen, bevor es weiter hinausgeht */ private cut = 0;
  private vzoom = 1; private wide = 0; private look = new THREE.Vector2(); private v = new THREE.Vector3(); private lift = 0; private a = new THREE.Vector2(); private b = new THREE.Vector2(); private trauma = 0; private strain = 0; private kx = 0; private kz = 0; private t = 0;
  snap(x: number, z: number) { this.kneel = this.study = this.join = 0; this.focus.set(x, 0, z); this.look.set(0, 0); this.vzoom = this.zoom; this.wide = 0; this.lift = 0; this.trauma = this.strain = 0; this.kx = this.kz = 0; this.fresh = true; }
  zoomBy(d: number) { this.zoom = clamp(this.zoom + d, 0.7, 1.4); }
  /** Dauerfeuer ermüdet: Der einzelne Schlag sitzt voll, zu viert mit einem Zauber nach dem anderen bliebe das Bild sonst nie ruhig */
  shake(x: number, z: number, p: number) { const d = Math.hypot(x - this.focus.x, z - this.focus.z), k = p * clamp(1.15 - d / 24, 0, 1); this.trauma = Math.min(1, this.trauma + k / (1 + this.strain * 0.9)); this.strain = Math.min(2, this.strain + k); }
  kick(dir: number, a: number) { const k = a * this.shakeScale * (this.reduced ? 0.3 : 1); this.kx += Math.sin(dir) * k; this.kz += Math.cos(dir) * k; const l = Math.hypot(this.kx, this.kz); if (l > 0.7) { this.kx *= 0.7 / l; this.kz *= 0.7 / l; } }
  resize(w: number, h: number) { this.width = w; this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  private pos(a: Actor, al: number, o: THREE.Vector2) { return o.set(lerp(a.px, a.x, al), lerp(a.pz, a.z, al)); }
  /**
   * Große Bosse ganz zeigen: Ragt der Kopf unter die Bossleiste oder aus dem Bild, rückt der Ausschnitt nach und nach zum Boss und etwas heraus,
   * solange der Held selbst noch bequem im Bild bleibt. Regelt langsam, damit nichts pumpt.
   */
  private frameBoss(boss: Actor, me: THREE.Vector2, al: number, dt: number) {
    this.pos(boss, al, this.b); const h = clamp(boss.scale * 2.3, 2, 7), head = this.v.set(this.b.x, h, this.b.y).project(this.cam), cut = clamp(this.cut * Math.sign(head.x), 0, 0.22), over = Math.max(head.y - 0.6, Math.abs(head.x) - 0.82 - Math.min(cut, 0.14)), slack = Math.max(head.y - 0.6, Math.abs(head.x) - 0.82 - cut) + 0.14, far = this.b.distanceTo(me) > 26;
    const own = this.v.set(me.x, 0, me.y).project(this.cam), room = Math.min(own.y + 0.74, 0.86 - Math.abs(own.x)); // > 0: der Held hat noch Luft zum Rand
    const want = far ? -1 : room < 0 ? room * 4 : over > 0 ? Math.min(over * 2.5, room * 4) : slack < 0 ? slack : 0; this.lift = clamp(this.lift + clamp(want, -0.8, 1) * dt * 1.1, 0, 1);
  }
  /**
   * Begrenzt den Zug von Gefährten und Boss (Versatz o vom Helden am Boden) so, dass der Held selbst im freien Teil des Bilds bleibt: Füße über dem
   * unteren Rand, Kopf unter den Leisten, seitlich nicht am Rand und auf dem Telefon nicht unter Stick und Tasten. D = Abstand, auf den die Kamera zuläuft: Mit dem
   * augenblicklichen zöge der Ausschnitt während des Zoomens nach.
   */
  private hold(o: THREE.Vector2, D: number) {
    const sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), T = Math.tan((35 / 360) * Math.PI), p = (55 / 180) * Math.PI, asp = this.cam.aspect; let up = o.x * sn + o.y * cs, side = -o.x * cs + o.y * sn;
    // Wer trotz des gemeinsamen Schwerpunkts aus dem Bild ragte, zieht es das fehlende Stück nach (gewichtet nach Nähe); stehen zwei auf entgegengesetzten Seiten, teilen sie sich den Weg
    const top = (MATE * T * D) / (Math.sin(p) - MATE * T * Math.cos(p)) - 1, low = (MATE * T * D) / (Math.sin(p) + MATE * T * Math.cos(p)), wide = MATE * T * asp * D; let u0 = 0, u1 = 0, s0 = 0, s1 = 0;
    for (let i = 0; i < this.near; i++) { const m = this.mates[i]!, mu = m.x * sn + m.y * cs, ms = -m.x * cs + m.y * sn; u1 = Math.max(u1, Math.min(3, mu - top - up) * m.z); u0 = Math.max(u0, Math.min(3, up - low - mu) * m.z); s1 = Math.max(s1, Math.min(3, ms - wide - side) * m.z); s0 = Math.max(s0, Math.min(3, side - wide - ms) * m.z); } up += u1 - u0; side += s1 - s0;
    up = clamp(up, (-HEAD * T * D + 1.9 * 0.57) / (Math.sin(p) - HEAD * T * Math.cos(p)), (FEET * T * D) / (Math.sin(p) + FEET * T * Math.cos(p))); // Zug nach oben schiebt den Helden nach unten und umgekehrt
    // Zug nach rechts schiebt den Helden nach links zum Stick (dort ist mehr Platz), Zug nach links zu den Tasten
    const span = T * asp * (D - up * Math.cos(p)), s = side; side = clamp(side, -this.edge(this.mirrored ? STICK : DIAL) * span, this.edge(this.mirrored ? DIAL : STICK) * span); this.cut = (s - side) / (T * asp * D); o.set(up * sn - side * cs, up * cs + side * sn);
  }
  /** Freier Bildanteil neben px Bildpunkten Bedienfeld */ private edge(px: number) { return this.touch && this.cam.aspect > 1.25 ? clamp(1 - 2 * px / this.width, 0.08, SIDE) : SIDE; }
  /** Unruhe der Erschütterung */ private wobble(f: number, o: number) { return Math.sin(this.t * f + o) * 0.6 + Math.sin(this.t * f * 1.73 + o * 2.1) * 0.4; }
  /** Nähe zu den Katern am Feuer, 0..1: Das Bild rückt etwas heran */ private cosy = 0;
  /** Beim Streicheln fährt die Kamera hinab, zwischen die Augenhöhe des Helden und die der Kater: Weg 0..1, ob es gerade gilt, und wohin sie sieht */ private kneel = 0; private kneels = false; private pets = new THREE.Vector2();
  /** Wie weit die Kamera unten ist, 0..1 */ get down() { return ease(this.kneel); }
  /** Beim Lesen fährt sie gerade vor das Holzschild: Weg 0..1, ob es gilt, Ort und Blickrichtung des Schilds */ private study = 0; private studies = false; private sign = new THREE.Vector3(); private from = new THREE.Vector3(); private to = new THREE.Vector3(); /** 0..1: Die Kater sind da, das Bild macht ihnen Platz */ private join = 0; private joins = 0; /** s, seit alle im Bild sind: Hochkant rückt sie danach wieder näher */ private held = 0;
  /** Um so viel weiter weg als quer; in der Nahaufnahme gilt das nicht */ get stand() { return standNow(this.cam.aspect); }
  /**
   * Abstand der Kamera. Hochkant steht sie so weit weg, dass Figuren gleich groß sind wie quer (`standOff`). Das zeigt schon mehr als der frühere Ausschnitt zu viert; Boss und
   * Gefährten schieben sie darum erst weiter hinaus, wenn ihr Zug (`wide`) auch den früheren Grundabstand (1,5) darüber hinaus brächte. So bleibt der Held auf dem schmalen Bild groß genug.
   */
  private away(wide: number) { const asp = this.cam.aspect, k = standOff(asp), near = k > 1 ? Math.min(1.5, (1.25 / asp) ** 0.55) : 1; return 21 * this.vzoom * Math.max(k, near * (1 + wide)) * (1 - 0.25 * this.cosy); }
  update(s: GameSession | null, dt: number) {
    this.t += dt; const { a, b, pull, rest, own } = this, me = s ? viewActor(s) : undefined; let wide = 0;
    if (s && me) {
      this.pos(me, s.alpha, a); let tx = a.x, tz = a.y, boss: Actor | undefined, mx = 0, mz = 0, mw = 0, who = 0, leap = false; this.near = 0; const sp = me.dead || me.downed ? 0 : 0.22;
      for (const x of s.state.actors) { if (x.dead) continue; if (x.id === s.state.run.bossId || (!boss && x.midboss && (x.hp < x.stats.maxHp || x.action?.id === 'intro'))) { boss = x; who += x.id * x.id; } if (x.kind !== 'player' || x.id === me.id) continue; who += x.id * x.id;
        this.pos(x, s.alpha, b); const d = b.distanceTo(a), w = 1 - smoothstep((d - 16) / 11); mx += (b.x - a.x) * w; mz += (b.y - a.y) * w; mw += w; if (w > 0 && this.near < 4) this.mates[this.near++]!.set(b.x - a.x, b.y - a.y, 1 - smoothstep((d - 11) / 9)); wide = Math.max(wide, clamp((d - 9) / 14, 0, 1) * 0.3 * w); }
      // Die Gefährten (ihr Schwerpunkt, nach Nähe gewichtet) und der Boss ziehen den Ausschnitt zu sich; jenseits der Sichtweite blendet der Zug stetig aus, damit nichts springt
      if (mw > 0) { const x = mx / mw, z = mz / mw, d = Math.hypot(x, z), k = (Math.min(5.5, d * 0.5) * Math.min(1, mw)) / Math.max(d, 0.01); tx += x * k; tz += z * k; }
      // Läuft der Boss durch den Helden hindurch, schlägt die Zugrichtung um: nah am Helden wirkt der Regler darum nur anteilig
      if (boss) { this.frameBoss(boss, a, s.alpha, dt); const d = this.pos(boss, s.alpha, b).distanceTo(a); leap = b.distanceTo(this.foe) > 2.5; this.foe.copy(b); const w = 1 - smoothstep((d - 17) / 9), k = (Math.min(4, d * 0.32) * w + this.lift * 3.4 * Math.min(1, d / 5)) / Math.max(d, 0.01); tx += (b.x - a.x) * k; tz += (b.y - a.y) * k; wide = Math.max(wide, (0.2 + clamp((d - 8) / 16, 0, 1) * 0.14) * w) + this.lift * 0.54; } else this.lift = damp(this.lift, 0, 1.5, dt);
      // Leuchtturm: Wer sich seinem Fuß nähert, sieht ihn aufragen; im Kampf gibt der Boss den Ausschnitt vor
      const t = s.map?.tower; if (t) { const x = t.x - a.x, z = t.z - a.y, d = Math.hypot(x, z), k = (1 - smoothstep((d - 13) / 13)) * (boss ? 0.45 : 1); if (k > 0) { tx += (x / Math.max(d, 1)) * 5.5 * k; tz += (z / Math.max(d, 1)) * 5.5 * k; wide = Math.max(wide, 0.46 * k); } }
      let pet = 0; const read = this.studies && Math.hypot(me.vx, me.vz) < 0.5; this.kneels = this.studies = false; this.joins = 0; if (s.state.run?.phase === 'hub' && !me.dead) for (const i of s.state.interactables) if (i.kind === 'keepsake') { if (i.data.read?.includes(me.id)) { this.studies = true; this.sign.set(i.x, i.rot, i.z); } } else if (i.kind === 'cat' && i.data.cat) { if (read && i.data.rest) this.studies = true; /* wer stehen bleibt, sieht noch, wie sich die Flügel auflösen */ if (Math.hypot(i.x - this.sign.x, i.z - this.sign.z) < 1.1) this.joins++; pet = Math.max(pet, 1 - smoothstep((Math.hypot(i.x - a.x, i.z - a.y) - 1.8) / 1.8)); if (i.data.pat?.includes(me.id)) { this.kneels = true; if (this.kneel < 0.02) this.pets.set(i.x, i.z); else this.pets.set(damp(this.pets.x, i.x, 3, dt), damp(this.pets.y, i.z, 3, dt)); } } this.cosy = damp(this.cosy, pet, 1.9, dt);
      this.look.x = damp(this.look.x, clamp(me.vx * sp, -1.6, 1.6), 2.4, dt); this.look.y = damp(this.look.y, clamp(me.vz * sp, -1.6, 1.6), 2.4, dt); this.hold(b.set(tx - a.x, tz - a.y), this.away(wide));
      // Der Zug gilt sofort, sonst schwänge das Bild nach jeder eigenen Rolle zurück. Nur was bei einem Ereignis springt (einer fällt oder stößt dazu, der Boss
      // erscheint, versetzt sich oder stirbt, die Sicht wechselt nach dem eigenen Tod), bleibt als Rest stehen und klingt aus
      const turn = me.id !== this.viewId; if (turn && this.viewId && own.distanceTo(a) > 25) this.snap(a.x, a.y); this.viewId = me.id;
      if (Number.isFinite(b.x + b.y)) { if (this.fresh) { rest.set(0, 0); this.fresh = false; } else if (turn) rest.add(own).add(pull).sub(a).sub(b); else if (leap || who !== this.who) rest.add(pull).sub(b); this.who = who; rest.set(damp(rest.x, 0, 2.6, dt), damp(rest.y, 0, 2.6, dt)); pull.copy(b); own.copy(a); } tx = a.x + b.x + rest.x + this.look.x; tz = a.y + b.y + rest.y + this.look.y;
      if (!Number.isFinite(tx + tz)) { tx = Number.isFinite(this.focus.x) ? this.focus.x : 0; tz = Number.isFinite(this.focus.z) ? this.focus.z : 0; this.look.set(0, 0); this.fresh = true; } // ungültige Lage (z. B. defektes Netzpaket) darf die Kamera nicht dauerhaft verlieren
      if (!(Math.hypot(tx - this.focus.x, tz - this.focus.z) <= 25)) { this.snap(tx, tz); } this.focus.x = damp(this.focus.x, tx, 7, dt); this.focus.z = damp(this.focus.z, tz, 7, dt);
    }
    this.wide = damp(this.wide, wide, 1.6, dt); this.vzoom = damp(this.vzoom, this.zoom, 8, dt); this.trauma = Math.max(0, this.trauma - dt * 1.7); this.strain = Math.max(0, this.strain - dt * 0.5); this.kx = damp(this.kx, 0, 11, dt); this.kz = damp(this.kz, 0, 11, dt);
    this.kneel = clamp(this.kneel + (this.kneels ? dt / 1.5 : -dt / 1.15), 0, 1); this.study = clamp(this.study + (this.studies ? dt / 1.35 : -dt / 1.05), 0, 1); this.held = this.join === 1 && this.studies ? this.held + dt : this.study === 0 ? 0 : this.held; if (this.study === 0) this.join = 0; else if (this.studies) this.join = clamp(this.join + (this.joins > 1 ? dt : -dt) / 1.8, 0, 1); const e = this.down, near = ease(this.study); closeUp.read = near; closeUp.k = Math.max(e, near); closeUp.x = near > 0 ? this.sign.x : this.pets.x; closeUp.z = near > 0 ? this.sign.z : this.pets.y; closeUp.dx = -Math.sin(this.yaw); closeUp.dz = -Math.cos(this.yaw); closeUp.me = me?.id ?? 0; const T = Math.tan((35 / 360) * Math.PI);
    // Unten passen beide Kater und der hockende Held gerade ins Bild. Hochkant öffnet sich dafür der Blick: Wiche die Kamera zurück, stünde der halbe Hof davor.
    const low = LOW, open = lerp(T, Math.max(T, 1.16 / (this.cam.aspect * low)), e), eye = lerp(0.7, 0.72, e), d = lerp(this.away(this.wide), low, e), p = lerp((55 / 180) * Math.PI, Math.asin(0.52 / low), e), q = this.trauma ** 2 * this.shakeScale * (this.reduced ? 0.25 : 1);
    const fx = lerp(this.focus.x, this.pets.x, e) + this.kx + this.wobble(47, 1) * q * 0.4, fz = lerp(this.focus.z, this.pets.y, e) + this.kz + this.wobble(43, 4) * q * 0.4; this.cam.position.set(fx - Math.sin(this.yaw) * Math.cos(p) * d, Math.sin(p) * d + (eye - 0.7 * (1 - e)) * e + this.wobble(51, 2) * q * 0.35, fz - Math.cos(this.yaw) * Math.cos(p) * d); this.cam.up.set(0, 1, 0); if (near > 0) this.cam.lookAt(this.lean(near, fx, eye, fz, open)); else { this.cam.lookAt(fx, eye, fz); this.lens(open); } this.cam.rotateZ(this.wobble(37, 6) * q * 0.012); this.cam.updateMatrixWorld();
  }
  /** Blickwinkel über seinen halben Tangens */ private lens(t: number) { const fov = (Math.atan(t) * 360) / Math.PI; if (this.cam.fov !== fov) { this.cam.fov = fov; this.cam.updateProjectionMatrix(); } }
  /** Rückt die Kamera um `k` vor das Schild und gibt den Blickpunkt zurück; hochkant wie quer passt das ganze Brett ins Bild, danach auch die beiden davor */
  private lean(k: number, x: number, y: number, z: number, open: number): THREE.Vector3 {
    const T = Math.tan((35 / 360) * Math.PI), asp = this.cam.aspect, q = ease(this.join), half = clamp(VIEW.both[1] + (this.width / asp - 400) * 4e-4, VIEW.both[1], VIEW.tall), side = lerp(VIEW.both[0], VIEW.last, ease(clamp((this.held - 4.2) / 3, 0, 1))), tall = lerp(Math.max(VIEW.near[1], VIEW.near[0] / asp), Math.max(half, side / asp), q), /* hochkant öffnet sich der Blick, statt weit in den Hof zurückzuweichen */ D = Math.min(tall / T, VIEW.far), drop = q * (half - FACE.h * SIGN.size / 2 - 0.065), { sign, from, to } = this, out = Math.cos(SIGN.lean), sx = Math.sin(sign.y), sz = Math.cos(sign.y), mid = SIGN.mid * SIGN.size - drop;
    to.set(sign.x - sx * Math.sin(SIGN.lean) * mid, out * mid, sign.z - sz * Math.sin(SIGN.lean) * mid); from.set(to.x + sx * out * D, to.y + Math.sin(SIGN.lean) * D, to.z + sz * out * D); this.cam.position.lerp(from, k); this.lens(lerp(open, tall / D, k)); return from.set(x, y, z).lerp(to, k);
  }
}
