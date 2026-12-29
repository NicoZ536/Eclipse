import { crownOf } from './crowns';
import * as THREE from 'three';
import type { GameSession } from '../contracts/app';
import type { Actor } from '../contracts/sim';
import { viewActor } from './stage';
import { closeUp } from './closeup';
import { HOLD, TALK, hush, meet, talk } from './talkcam';
import { FACE, SIGN, VIEW } from '../data/keepsake';
import { standNow, standOff } from './core/size';
import { clamp, damp, lerp, smoothstep } from '../core/math';

/** Abstand beim Streicheln in m */ const LOW = 3.4;
/** Tempo der Nachführung (1/s): gewöhnlich, und nach einem Wechsel der Sicht */ const FOLLOW = 14, GLIDE = 4.5, /** ab diesem Weg in einem Bild (m) ist es kein Laufen mehr, sondern ein Versetzen */ HOP = 1.5, /** so weit springt das Bild lieber, als zu gleiten */ CUT = 25;
/** Gefährten: Wer so weit außen steht (Bildanteil), für den öffnet sich der Ausschnitt, höchstens um OPEN; Boss: höchstens um REACH, quer und hochkant */ const MATE = 0.92, OPEN = 0.36, REACH = [1.05, 0.88] as const;
/** Weicher Weg 0..1 ohne Ruck an beiden Enden */ const ease = (k: number) => k * k * k * (k * (k * 6 - 15) + 10);
/** Weg der Kamera, solange sie auf das feinste Netz wartet: im Gespräch, aber noch nicht losgefahren */ const WAIT = 1e-4;
/** Verfolgerkamera nach docs/GRAFIKSTIL.md: 55° Neigung, 35° Bildwinkel, dreht sich nie; zoombar, Erschütterung.
 * Der eigene Held steht beim Spielen immer in der Bildmitte, allein wie zu mehreren: Niemand zieht am Ausschnitt, weder Gefährte noch Boss noch Landmarke, und er eilt nicht voraus.
 * Wer etwas zeigen will, darf ihn nur weiter öffnen (`wide`). Nach dem eigenen Tod gilt dasselbe für den, dem man zusieht.
 */
export class CameraRig {
  readonly cam = new THREE.PerspectiveCamera(35, 1, 1, 160); readonly focus = new THREE.Vector3(); readonly yaw = Math.PI * 1.25; zoom = 1; shakeScale = 1; reduced = false;
  /** Ort des Gezeigten im letzten Bild, Rückstand und Tempo des Ausschnitts */ private own = new THREE.Vector2(); private lag = new THREE.Vector2(); private vel = new THREE.Vector2(); private fresh = true; private viewId = 0; /** 1 = Sicht eben gewechselt, klingt aus */ private turn = 0; private width = 1280;
  private vzoom = 1; private wide = 0; private v = new THREE.Vector3(); private lift = 0; private a = new THREE.Vector2(); private b = new THREE.Vector2(); private trauma = 0; private strain = 0; private kx = 0; private kz = 0; private t = 0;
  snap(x: number, z: number) { hush(); this.kneel = this.study = this.join = 0; this.focus.set(x, 0, z); this.lag.set(0, 0); this.vel.set(0, 0); this.turn = 0; this.vzoom = this.zoom; this.wide = 0; this.lift = 0; this.trauma = this.strain = 0; this.kx = this.kz = 0; this.fresh = true; }
  zoomBy(d: number) { this.zoom = clamp(this.zoom + d, 0.7, 1.4); }
  /** Dauerfeuer ermüdet: Der einzelne Schlag sitzt voll, zu viert mit einem Zauber nach dem anderen bliebe das Bild sonst nie ruhig */
  shake(x: number, z: number, p: number) { const d = Math.hypot(x - this.focus.x, z - this.focus.z), k = p * clamp(1.15 - d / 24, 0, 1); this.trauma = Math.min(1, this.trauma + k / (1 + this.strain * 0.9)); this.strain = Math.min(2, this.strain + k); }
  kick(dir: number, a: number) { const k = a * this.shakeScale * (this.reduced ? 0.3 : 1); this.kx += Math.sin(dir) * k; this.kz += Math.cos(dir) * k; const l = Math.hypot(this.kx, this.kz); if (l > 0.7) { this.kx *= 0.7 / l; this.kz *= 0.7 / l; } }
  resize(w: number, h: number) { this.width = w; this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  private pos(a: Actor, al: number, o: THREE.Vector2) { return o.set(lerp(a.px, a.x, al), lerp(a.pz, a.z, al)); }
  /** Große Bosse ganz zeigen: Ragt der Kopf unter die Bossleiste, der Fuß unter den unteren Rand oder der Boss seitlich hinaus, öffnet sich der Ausschnitt nach und nach. Regelt langsam, damit nichts pumpt. */
  private frameBoss(boss: Actor, me: THREE.Vector2, al: number, dt: number) {
    this.pos(boss, al, this.b); const h = crownOf(boss), head = this.v.set(this.b.x, h, this.b.y).project(this.cam), top = head.y - 0.64, side = Math.abs(head.x) - 0.82, low = -this.v.set(this.b.x, 0, this.b.y).project(this.cam).y - 0.8, over = Math.max(top, side, low), far = this.b.distanceTo(me) > 26;
    const want = far ? -1 : over > 0 ? over * 2.5 : Math.min(0, over + 0.14); this.lift = clamp(this.lift + clamp(want, -0.8, 1) * dt * 1.1, 0, 1);
  }
  /** Um so viel muss sich der Ausschnitt öffnen, damit ein Gefährte im Abstand x, z vom Gezeigten noch im Bild steht; wer weit weg ist, zählt nach und nach nicht mehr */
  private room(x: number, z: number): number {
    const sn = Math.sin(this.yaw), cs = Math.cos(this.yaw), T = Math.tan((35 / 360) * Math.PI) * MATE, p = (55 / 180) * Math.PI, up = x * sn + z * cs, side = z * sn - x * cs;
    return clamp((Math.max((Math.abs(up) * Math.sin(p)) / T, Math.abs(side) / (T * this.cam.aspect)) - up * Math.cos(p)) / (21 * this.near) - 1, 0, OPEN) * (1 - smoothstep((Math.hypot(x, z) - 14) / 9));
  }
  /**
   * Führt den Ausschnitt dem Gezeigten nach: eine kritisch gedämpfte Feder, die dessen Tempo mitnimmt. Bei gleichmäßigem Lauf bleibt darum kein Rückstand, Anlaufen, Rolle und Rückstoß
   * kommen weich an. Der Schritt ist geschlossen gelöst: Er rechnet bei jeder Bildrate dasselbe.
   */
  private follow(x: number, z: number, dt: number) {
    const { own, lag, vel } = this, dx = x - own.x, dz = z - own.y, hop = Math.hypot(dx, dz) > Math.max(HOP, 40 * dt); own.set(x, z); if (dt <= 0) return; if (hop) { lag.x -= dx; lag.y -= dz; } // versetzt: Der Rest klingt aus
    const vx = hop ? 0 : dx / dt, vz = hop ? 0 : dz / dt, w = lerp(FOLLOW, GLIDE, smoothstep(this.turn)), k = Math.exp(-w * dt), bx = vel.x - vx + w * lag.x, bz = vel.y - vz + w * lag.y; this.turn = Math.max(0, this.turn - dt / 1.2);
    lag.set((lag.x + bx * dt) * k, (lag.y + bz * dt) * k); vel.set(vx + bx * k - w * lag.x, vz + bz * k - w * lag.y);
  }
  /** Unruhe der Erschütterung */ private wobble(f: number, o: number) { return Math.sin(this.t * f + o) * 0.6 + Math.sin(this.t * f * 1.73 + o * 2.1) * 0.4; }
  /** Nähe zu den Katern am Feuer, 0..1: Das Bild rückt etwas heran */ private cosy = 0;
  /** Beim Streicheln fährt die Kamera hinab, zwischen die Augenhöhe des Helden und die der Kater: Weg 0..1, ob es gerade gilt, und wohin sie sieht */ private kneel = 0; private kneels = false; private pets = new THREE.Vector2();
  /** Wie weit die Kamera unten ist, 0..1 */ get down() { return ease(this.kneel); }
  /** Beim Lesen fährt sie gerade vor das Holzschild: Weg 0..1, ob es gilt, Ort und Blickrichtung des Schilds */ private study = 0; private studies = false; private sign = new THREE.Vector3(); private from = new THREE.Vector3(); private to = new THREE.Vector3(); /** 0..1: Die Kater sind da, das Bild macht ihnen Platz */ private join = 0; private joins = 0; /** s, seit alle im Bild sind: Hochkant rückt sie danach wieder näher */ private held = 0;
  /** Im Gespräch: Blick auf das Gegenüber, der Kopf gedämpft */ private face = new THREE.Vector3();
  /** Um so viel weiter weg als quer; in der Nahaufnahme gilt das nicht */ get stand() { return standNow(this.cam.aspect); }
  /**
   * Abstand der Kamera. Hochkant steht sie so weit weg, dass Figuren gleich groß sind wie quer (`standOff`). Das zeigt schon mehr als der frühere Ausschnitt zu viert; Boss und
   * Gefährten schieben sie darum erst weiter hinaus, wenn ihr Bedarf (`wide`) auch den früheren Grundabstand (1,5) darüber hinaus brächte. So bleibt der Held auf dem schmalen Bild groß genug.
   */
  private away(wide: number) { return 21 * this.vzoom * Math.max(this.stand0, this.near * (1 + wide)) * (1 - 0.25 * this.cosy); }
  private get stand0() { return standOff(this.cam.aspect); }
  private get near() { return this.stand0 > 1 ? Math.min(1.5, (1.25 / this.cam.aspect) ** 0.55) : 1; }
  update(s: GameSession | null, dt: number) {
    this.t += dt; const { a, b } = this, me = s ? viewActor(s) : undefined; let wide = 0;
    if (s && me) {
      this.pos(me, s.alpha, a); let boss: Actor | undefined;
      for (const x of s.state.actors) {
        if (x.dead) continue; if (x.id === s.state.run.bossId || (!boss && (x.boss || x.midboss) && x.team === 'foes' && (x.hp < x.stats.maxHp || x.action?.id === 'intro'))) boss = x; /* Türwärter, Meister und Hauptleute sind Bosse ohne `bossId`, wie in der Bossleiste */
        if (x.kind === 'player' && x.id !== me.id) { this.pos(x, s.alpha, b); wide = Math.max(wide, this.room(b.x - a.x, b.y - a.y)); }
      }
      if (boss) { this.frameBoss(boss, a, s.alpha, dt); const d = this.pos(boss, s.alpha, b).distanceTo(a), w = 1 - smoothstep((d - 17) / 9); wide = Math.max(wide, Math.min(REACH[this.cam.aspect > 1 ? 0 : 1], (0.2 + clamp((d - 8) / 16, 0, 1) * 0.14) * w + this.lift * (this.cam.aspect > 1 ? 0.86 : 0.68))); } else this.lift = damp(this.lift, 0, 1.5, dt);
      // Leuchtturm: Wer sich seinem Fuß nähert, sieht ihn aufragen; im Kampf gibt der Boss den Ausschnitt vor
      const t = s.map?.tower; if (t) wide = Math.max(wide, 0.46 * (1 - smoothstep((Math.hypot(t.x - a.x, t.z - a.y) - 13) / 13)) * (boss ? 0.45 : 1));
      let pet = 0; const read = this.studies && Math.hypot(me.vx, me.vz) < 0.5; this.kneels = this.studies = false; this.joins = 0; if (s.state.run?.phase === 'hub' && !me.dead) for (const i of s.state.interactables) if (i.kind === 'keepsake') { if (i.data.read?.includes(me.id)) { this.studies = true; this.sign.set(i.x, i.rot, i.z); } } else if (i.kind === 'cat' && i.data.cat) { if (read && i.data.rest) this.studies = true; /* wer stehen bleibt, sieht noch, wie sich die Flügel auflösen */ if (Math.hypot(i.x - this.sign.x, i.z - this.sign.z) < 1.1) this.joins++; pet = Math.max(pet, 1 - smoothstep((Math.hypot(i.x - a.x, i.z - a.y) - 1.8) / 1.8)); if (i.data.pat?.includes(me.id)) { this.kneels = true; if (this.kneel < 0.02) this.pets.set(i.x, i.z); else this.pets.set(damp(this.pets.x, i.x, 3, dt), damp(this.pets.y, i.z, 3, dt)); } } this.cosy = damp(this.cosy, pet, 1.9, dt);
      // Nach dem eigenen Tod wechselt die Sicht: in der Nähe gleitet das Bild hinüber, in die Ferne springt es
      if (Number.isFinite(a.x + a.y)) { // ungültige Lage (z. B. defektes Netzpaket) lässt das Bild stehen
        if (this.fresh) { this.own.copy(a); this.fresh = false; } else if (me.id !== this.viewId) { this.lag.add(this.own).sub(a); this.own.copy(a); this.turn = 1; } this.viewId = me.id;
        this.follow(a.x, a.y, dt); if (!(this.lag.length() <= CUT)) this.snap(a.x, a.y); this.focus.x = a.x + this.lag.x; this.focus.z = a.y + this.lag.y;
      }
    }
    this.wide = damp(this.wide, wide, wide > this.wide ? 1.6 : 0.8, dt); /* langsamer zurück als hinaus: Es pumpt nicht, wenn einer am Rand hin und her läuft */ this.vzoom = damp(this.vzoom, this.zoom, 8, dt); this.trauma = Math.max(0, this.trauma - dt * 1.7); this.strain = Math.max(0, this.strain - dt * 0.5); this.kx = damp(this.kx, 0, 11, dt); this.kz = damp(this.kz, 0, 11, dt);
    this.kneel = clamp(this.kneel + (this.kneels ? dt / 1.5 : -dt / 1.15), 0, 1); this.study = clamp(this.study + (this.studies ? dt / 1.35 : -dt / 1.05), 0, 1); this.held = this.join === 1 && this.studies ? this.held + dt : this.study === 0 ? 0 : this.held; if (this.study === 0) this.join = 0; else if (this.studies) this.join = clamp(this.join + (this.joins > 1 ? dt : -dt) / 1.8, 0, 1); const e = this.down, near = ease(this.study); closeUp.read = near; closeUp.k = Math.max(e, near); closeUp.x = near > 0 ? this.sign.x : this.pets.x; closeUp.z = near > 0 ? this.sign.z : this.pets.y; closeUp.dx = -Math.sin(this.yaw); closeUp.dz = -Math.cos(this.yaw); closeUp.me = me?.id ?? 0; const T = Math.tan((35 / 360) * Math.PI), chat = this.converse(s, me, dt);
    // Unten passen beide Kater und der hockende Held gerade ins Bild. Hochkant öffnet sich dafür der Blick: Wiche die Kamera zurück, stünde der halbe Hof davor.
    const low = LOW, open = lerp(T, Math.max(T, 1.16 / (this.cam.aspect * low)), e), eye = lerp(0.7, 0.72, e), d = lerp(this.away(this.wide), low, e), p = lerp((55 / 180) * Math.PI, Math.asin(0.52 / low), e), q = this.trauma ** 2 * this.shakeScale * (this.reduced ? 0.25 : 1);
    const fx = lerp(this.focus.x, this.pets.x, e) + this.kx + this.wobble(47, 1) * q * 0.4, fz = lerp(this.focus.z, this.pets.y, e) + this.kz + this.wobble(43, 4) * q * 0.4; this.cam.position.set(fx - Math.sin(this.yaw) * Math.cos(p) * d, Math.sin(p) * d + (eye - 0.7 * (1 - e)) * e + this.wobble(51, 2) * q * 0.35, fz - Math.cos(this.yaw) * Math.cos(p) * d); this.cam.up.set(0, 1, 0); if (near > 0) this.cam.lookAt(this.lean(near, fx, eye, fz, open)); else if (chat > 0) this.cam.lookAt(this.approach(chat, fx, eye, fz, open)); else { this.cam.lookAt(fx, eye, fz); this.lens(open); } this.cam.rotateZ(this.wobble(37, 6) * q * 0.012); this.cam.updateMatrixWorld();
  }
  /** Führt das Gespräch weiter: Weg 0..1 zum Gegenüber, und wohin die Nahaufnahme gerade sieht */
  private converse(s: GameSession | null, me: Actor | undefined, dt: number): number {
    const on = !!s && !!me && me.id === s.localId && this.kneel === 0 && this.study === 0 && meet(s, me); if (on && talk.k === 0) this.face.copy(talk.head); else this.face.lerp(talk.head, 1 - Math.exp(-5 * dt));
    // Erst das feinste Netz, dann die Fahrt: Sonst sähe man unterwegs, wie die Figur ihr Netz wechselt
    if (talk.k <= 0) { talk.held = 0; talk.ready = false; } else if (on && talk.k <= WAIT) talk.held += dt;
    if (on && talk.k <= WAIT && !talk.ready && talk.held < HOLD) { talk.k = WAIT; return 0; }
    talk.k = clamp(talk.k + (on ? dt / 1.1 : -dt / 0.9) / Math.min(1.45, this.stand0) /* hochkant ist der Weg länger */, 0, 1); const k = (closeUp.talk = ease(talk.k)); if (k <= 0) return 0;
    closeUp.k = k; closeUp.x = this.face.x; closeUp.z = this.face.z; closeUp.dx = Math.sin(talk.side); closeUp.dz = Math.cos(talk.side); closeUp.guest = talk.actor; return k;
  }
  /** Rückt die Kamera um `k` vor das Gegenüber, etwas über dessen Augenhöhe, und gibt den Blickpunkt zurück. Große Gestalten brauchen Abstand, schmale Bilder einen weiteren Blick. */
  private approach(k: number, x: number, y: number, z: number, open: number): THREE.Vector3 {
    const { face, from, to } = this, big = Math.max(1, face.y / 1.5), far = TALK.far * big, tan = Math.max(Math.tan((35 / 360) * Math.PI), TALK.half / (this.cam.aspect * TALK.far));
    from.set(face.x + Math.sin(talk.side) * far, face.y + (TALK.up + talk.rise * 1.4) * big, face.z + Math.cos(talk.side) * far); this.cam.position.lerp(from, k); this.lens(lerp(open, tan, k)); return to.set(x, y, z).lerp(from.set(face.x, face.y - TALK.low * tan * far, face.z), k);
  }
  /** Blickwinkel über seinen halben Tangens */ private lens(t: number) { const fov = (Math.atan(t) * 360) / Math.PI; if (this.cam.fov !== fov) { this.cam.fov = fov; this.cam.updateProjectionMatrix(); } }
  /** Rückt die Kamera um `k` vor das Schild und gibt den Blickpunkt zurück; hochkant wie quer passt das ganze Brett ins Bild, danach auch die beiden davor */
  private lean(k: number, x: number, y: number, z: number, open: number): THREE.Vector3 {
    const T = Math.tan((35 / 360) * Math.PI), asp = this.cam.aspect, q = ease(this.join), half = clamp(VIEW.both[1] + (this.width / asp - 400) * 4e-4, VIEW.both[1], VIEW.tall), side = lerp(VIEW.both[0], VIEW.last, ease(clamp((this.held - 4.2) / 3, 0, 1))), tall = lerp(Math.max(VIEW.near[1], VIEW.near[0] / asp), Math.max(half, side / asp), q), /* hochkant öffnet sich der Blick, statt weit in den Hof zurückzuweichen */ D = Math.min(tall / T, VIEW.far), drop = q * (half - FACE.h * SIGN.size / 2 - 0.065), { sign, from, to } = this, out = Math.cos(SIGN.lean), sx = Math.sin(sign.y), sz = Math.cos(sign.y), mid = SIGN.mid * SIGN.size - drop;
    to.set(sign.x - sx * Math.sin(SIGN.lean) * mid, out * mid, sign.z - sz * Math.sin(SIGN.lean) * mid); from.set(to.x + sx * out * D, to.y + Math.sin(SIGN.lean) * D, to.z + sz * out * D); this.cam.position.lerp(from, k); this.lens(lerp(open, tall / D, k)); return from.set(x, y, z).lerp(to, k);
  }
}
