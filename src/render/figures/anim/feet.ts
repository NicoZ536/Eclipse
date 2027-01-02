/**
 * Füße, die stehen, wo sie stehen. Gang und Clips sagen nur, wo ein Fuß im Figurenraum hingehört. Trägt er Gewicht, bleibt er in der Welt stehen, und der Unterschied sammelt sich als Versatz;
 * beim nächsten Schritt klingt der Versatz über die Schwungphase aus. Im Stand setzt die Figur um, sobald ein Fuß zu weit von seinem Platz steht: So dreht sie sich mit Schritten statt auf Rollen.
 * Alles in Beinlängen; Lagen gelten im Figurenraum vor der Gesamtdrehung.
 */
import { clamp, clamp01 } from '../../../core/math';
import { cos, decay, sin } from './motion';
import type { Pose } from './pose';

/** So schnell verliert ein Fuß den mitgebrachten Schwung (1/s) */ const CARRY = 30;
/** So schnell holt ein schwingender Fuß seinen Versatz höchstens ein (Beinlängen/s) */ const CLOSE = 18;
/** So weit steht ein Fuß höchstens gegen den Leib verdreht (rad) */ const TWIST = 0.8;
const S = (x: number) => x * x * (3 - 2 * x);
/** Ablauf eines einzelnen Fußes: Gang trägt, Gang schwingt, steht frei, setzt um, in der Luft */ const enum M { stance, swing, stand, step, air }

export class Feet {
  /** Ist-Lage */ readonly x: Float64Array; readonly z: Float64Array; readonly w: Float64Array;
  private ox: Float64Array; private oz: Float64Array; private ow: Float64Array; private lx: Float64Array; private lz: Float64Array; private ly: Float64Array; private lp: Float64Array; private ry: Float64Array; private rp: Float64Array; private at: Float64Array; private mode: Uint8Array; /** Schwung, den der Fuß beim Wechsel seines Ziels mitbringt, seine Lage und sein Ziel im Bild davor; Bilder, bis der Schwung bestimmt ist */ private ux: Float64Array; private uz: Float64Array; private vx: Float64Array; private vz: Float64Array; private tx: Float64Array; private tz: Float64Array; private due: Uint8Array; /** so weit eilt der umsetzende Fuß der Drehung voraus */ private ew: Float64Array; private rate = 0; /** Fuß wird ohne Halt über den Boden gezogen: Er hebt ab */ private skim: Float64Array; /** so schnell zieht ihn der Leib mit, weil das Bein am Ende ist */ private tow: Float64Array; private wait = 0; /** So lange nach dem Gang bewegt noch dessen Ausklang die Wunschlage und kein Clip */ private hush = 0; private fresh = true; /** im Bild davor führte der Gang */ private led = false;
  /** Clipwechsel in diesem Bild: die Wunschlage springt, der Fuß nicht */ cut = false;
  /** Die Laufrichtung ist in diesem Bild umgeschlagen */ flip = false;
  /** vom Gang gesetzt: Fuß trägt; Stand der Schwungphase 0..1 */ readonly planted: Uint8Array; readonly swing: Float64Array;
  /** Mittlerer Versatz der tragenden Füße: Das Becken folgt ihnen */ cx = 0; cz = 0; /** Seite, die gerade umsetzt, und wie weit: −1..1 */ shift = 0;
  /** `ch` = erster Kanal je Fuß (x, y, z, Neigung, Drehung); `rx`, `rz` = Ruhelage; ohne `turns` haben die Füße keine eigenen Winkelkanäle */
  constructor(private ch: readonly number[], private rx: readonly number[], private rz: readonly number[], private turns: boolean) {
    const n = ch.length, f = () => new Float64Array(n); this.x = f(); this.z = f(); this.w = f(); this.ox = f(); this.oz = f(); this.ow = f(); this.lx = f(); this.lz = f(); this.ly = f(); this.lp = f(); this.ry = f(); this.rp = f(); this.at = f(); this.swing = f(); this.ux = f(); this.uz = f(); this.vx = f(); this.vz = f(); this.tx = f(); this.tz = f(); this.due = new Uint8Array(n); this.ew = f(); this.skim = f(); this.tow = f(); this.mode = new Uint8Array(n).fill(M.stand); this.planted = new Uint8Array(n).fill(1);
  }
  /** Abstand des Ballens vor der Fußlage (Beinlängen) */ ball = 0; /** Kurze Beine heben den Fuß verhältnismäßig höher, sonst bliebe vom Schritt nichts zu sehen */ hub = 1; /** Versetzt ein Clip im Stand den Fuß, tritt die Figur über, statt zu schleifen. Bei Gegnern bestimmt der Clip den Fuß allein: Der Tritt verschöbe sonst ihre Hiebe */ steps = false;
  /** wie weit sich ein Fuß gegen den Leib verdrehen darf (rad). Unter einem langen Rock wenig: Der Rock hängt an den Beinen und soll sich mit dem Leib drehen */ twist = TWIST;
  /** Drehtempo des Leibs auf der Stelle (rad/s): Dabei wandern auch ruhende Füße */ spin = 0;
  mx = 0; mz = 0; turn = 0; lag = 0; gait = 0; slack = 0; bx = 0; bz = 0;
  /** nach Sprung oder Neuaufbau: ohne Versatz beginnen */ reset() { this.fresh = true; }
  /** Welcher Fuß steht in Richtung (dx, dz) weiter hinten? Er macht den ersten Schritt. */ rear(dx: number, dz: number): number { let b = 0; for (let i = 1; i < this.x.length; i++) if (this.x[i]! * dx + this.z[i]! * dz < this.x[b]! * dx + this.z[b]! * dz) b = i; return b; }
  /**
   * Vorher zu setzen (als Felder, Zahlen als Argumente legten je Aufruf Müll an): `mx`, `mz`, `turn`: Weg und Drehung der Figur seit dem letzten Bild im neuen Figurenraum; `lag`: um so viel steht der Leib hinter der Blickrichtung zurück; `gait`: Anteil der Gangart;
   * `free`: nichts festhalten (Sprung, Sturz, gedrehter Leib); `roll`: Ausweichen, nur ein Fuß in der Luft ist frei; `slack`: ab diesem Versatz wird im Stand umgesetzt; `bx`, `bz`: Auffangschritt in Laufrichtung.
   */
  step(P: Pose, dt: number, free: boolean, roll: boolean) {
    const { mx, mz, turn, lag, gait, slack, bx, bz } = this, soft = decay(20 * dt), fade = decay(CARRY * dt), glide = (1 - fade) / CARRY, n = this.ch.length, ct = cos(turn), st = sin(turn), cl = cos(lag), sl = sin(lag), walk = gait > 0.5, { ox, oz, ow, mode, at } = this; let stepping = 0, busy = -1, sx = 0, sz = 0, down = 0, worst = -1, bad = slack; this.wait -= dt; this.shift = 0; if (this.cut) this.hush = 0; else if (walk) this.hush = 0.3; else this.hush -= dt;
    if (dt > 0) this.rate += (turn / dt - this.rate) * (1 - decay(18 * dt));
    const quick = n === 2 && !walk ? Math.abs(this.rate) : 0, soon = quick > 3 ? 0.4 : 0.62;
    for (let i = 0; i < n; i++) if (mode[i] === M.step && at[i]! < soon) { stepping++; busy = i; }
    for (let i = 0; i < n; i++) {
      const c = this.ch[i]!, px = P[c]!, pz = P[c + 2]!, X = this.rx[i]! + px + (walk ? 0 : bx), Z = this.rz[i]! + pz + (walk ? 0 : bz), dx = X * cl + Z * sl, dz = Z * cl - X * sl, dw = (this.turns ? P[c + 4]! : 0) + lag, y = P[c + 1]!, pitch = this.turns ? P[c + 3]! : 0;
      if (this.fresh) { this.x[i] = dx; this.z[i] = dz; this.w[i] = dw; ox[i] = oz[i] = ow[i] = this.ry[i] = this.rp[i] = 0; this.lx[i] = px; this.lz[i] = pz; this.ly[i] = y; this.lp[i] = pitch; mode[i] = M.stand; this.due[i] = 0; this.ux[i] = this.uz[i] = this.vx[i] = this.vz[i] = 0; this.tx[i] = dx; this.tz[i] = dz; continue; }
      // Alles Gemerkte in den neuen Figurenraum: Wirft sich die Figur herum, bleibt auch ein Fuß in der Luft, wo er war, statt in einem Bild auf die andere Seite zu springen
      if (turn && mode[i] !== M.air /* in der Rolle trägt ihn der Leib */) { this.turned(this.x, this.z, i, ct, st); this.turned(ox, oz, i, ct, st); this.turned(this.ux, this.uz, i, ct, st); this.turned(this.vx, this.vz, i, ct, st); this.turned(this.tx, this.tz, i, ct, st); }
      // Wo steht der Fuß, wenn er in der Welt geblieben ist?
      const air = mode[i] === M.air, wx = (air ? this.x[i]! * ct - this.z[i]! * st : this.x[i]!) - mx, wz = (air ? this.x[i]! * st + this.z[i]! * ct : this.z[i]!) - mz, ww = this.w[i]! - turn, jx = px - this.lx[i]!, jz = pz - this.lz[i]!; this.lx[i] = px; this.lz[i] = pz;
      const was = mode[i]!; const taken = was === M.step && walk && !this.planted[i]; /* der Gang hebt denselben Fuß: Der Schritt geht in ihm auf */ let now: number = was === M.step && !taken ? M.step : walk ? (this.planted[i] ? M.stance : M.swing) : M.stand; if (free || (roll && y > 0.02 && !walk)) now = M.air; let lift = 0, tip = 0; const turned = now === M.swing && was !== M.stance && (was !== M.swing || this.flip);
      if (now === M.stand && (was === M.swing || was === M.air) && this.ly[i]! > 0.03) { now = M.step; this.ew[i] = 0; at[i] = clamp(was === M.swing ? this.swing[i]! : 0.4, 0.3, 0.7); ox[i] = this.x[i]! - dx; oz[i] = this.z[i]! - dz; ow[i] = ww - dw; } // mitten im Schritt angehalten: Der Fuß kommt noch auf
      if (this.cut && now !== M.stand && now !== M.stance) { ox[i] = this.x[i]! - dx; oz[i] = this.z[i]! - dz; ow[i] = this.w[i]! - turn - dw; if (now === M.step) at[i] = Math.min(at[i]!, 0.55); } // neues Ziel: Der Schritt braucht noch Zeit dorthin
      { // Schleift ein Fuß ohne Halt oder zieht ihn der Clip am Boden nach, hebt er ab
        const v = dt <= 0 || y > 0.03 ? 0 : now === M.air ? Math.hypot(wx - this.x[i]! - dx + this.tx[i]!, wz - this.z[i]! - dz + this.tz[i]!) / dt + Math.abs(this.spin) : now === M.stand && !roll && this.hush <= 0 && !this.cut ? Math.max(Math.sqrt(jx * jx + jz * jz) / dt, this.tow[i]!) : now === M.swing || now === M.stance ? this.pace[i]! : now === M.step && !walk ? Math.sqrt(mx * mx + mz * mz) / dt : 0; // auch wer im Sturm umsetzt, streift nicht den Boden
        this.skim[i]! += ((this.steps && now === M.stand ? clamp01((v - 0.45) / 1.3) : clamp01((v - 1.6) / 3)) * (n === 4 ? 0.1 : 0.055 * this.hub) - this.skim[i]!) * (1 - decay(30 * dt)); lift = this.skim[i]!; }
      if (now === M.air) { const k = decay(16 * dt); ox[i]! *= k; oz[i]! *= k; ow[i]! *= k; }
      else if (now === M.swing) { const s1 = this.swing[i]!; if (was !== M.swing || this.flip || s1 < at[i]! - 0.1) { at[i] = this.flip ? s1 : was === M.swing || was === M.stance ? 0 : s1; /* auch, wenn eine Kehrtwende die Schwungphase von vorn beginnt */ ox[i] = wx - dx; oz[i] = wz - dz; ow[i] = ww - dw; if (turned) { ox[i] = this.x[i]! + this.vx[i]! * dt - dx; oz[i] = this.z[i]! + this.vz[i]! * dt - dz; this.due[i] = 2; } } const k = s1 > at[i]! ? (1 - S(s1)) / Math.max(1e-6, 1 - S(at[i]!)) : 1; at[i] = Math.max(at[i]!, s1); const c0 = (1 - k) * Math.sqrt(ox[i]! ** 2 + oz[i]! ** 2), most = CLOSE * dt, cut = c0 > most ? 1 - ((1 - k) * most) / c0 : k; /* Ist die Schwungphase fast vorbei, reicht ein Bild nicht für den ganzen Weg: Der Fuß setzt dann auf, wo er ist */ ox[i]! *= cut; oz[i]! *= cut; ow[i]! *= cut; }
      else if (now === M.step) {
        const far = Math.sqrt(ox[i]! ** 2 + oz[i]! ** 2), T = clamp(0.3 - far * 0.18 - Math.abs(ow[i]!) * 0.05 - quick * 0.012, 0.13, 0.3), s0 = at[i]!, s1 = Math.min(1, s0 + dt / T), k = (1 - S(s1)) / Math.max(1e-6, 1 - S(s0)); at[i] = s1; { const e = this.ew[i]!, a = Math.cos(e) - 1, b = Math.sin(e), ex = this.rx[i]! * a + this.rz[i]! * b, ez = this.rz[i]! * a - this.rx[i]! * b; ox[i] = ex + (ox[i]! - ex) * k; oz[i] = ez + (oz[i]! - ez) * k; ow[i] = e + (ow[i]! - e) * k; }
        const e = 2 * s1 - 1, a = n === 4 ? S(Math.min(1, s1 / 0.36)) * S(Math.min(1, (1 - s1) / 0.36)) : 1 - e * e * e * e; /* schnell vom Boden, spät wieder hin: am Boden ruht der Fuß; Vierbeiner klappen dabei den Mittelfuß ein, darum ohne Ruck */ lift += a * this.high[i]! * this.hub; tip = sin(Math.PI * Math.min(1, s1 * 1.5)) * this.high[i]! * 3.2; this.shift += (this.rx[i]! > 0 ? 1 : -1) * a; if (s1 >= 1) { now = M.stand; this.wait = 0.04; }
      } else {
        // Steht: Bewegt der Clip den Fuß selbst, geht er mit und der Versatz verschwindet dabei
        ox[i] = wx - dx; oz[i] = wz - dz; ow[i] = ww - dw; const go = walk || roll || dt <= 0 || this.hush > 0 ? 0 : clamp01((Math.sqrt(jx * jx + jz * jz) / dt - 0.35) * 1.2 + y * 20); if (go > 0) { const k = decay(11 * go * dt); ox[i]! *= k; oz[i]! *= k; ow[i]! *= k; }
        const a = ox[i]!, b = oz[i]!, d2 = a * a + b * b, top = 0.42, far = d2 > 1e-10 && (!walk || d2 > 0.1) ? Math.sqrt(d2) : 0; this.tow[i] = far > top && dt > 0 ? (far - top) / dt : 0; if (far > top) { const k = (top + (far - top) * decay(45 * dt)) / far; ox[i]! *= k; oz[i]! *= k; } /* zieht weich nach, statt den Fuß in einem Bild zu versetzen */ const held = ow[i]!; ow[i] = clamp(held, -this.twist, this.twist); if (held !== ow[i] && this.ball) { const w1 = dw + ow[i]!; ox[i]! += (sin(ww) - sin(w1)) * this.ball; oz[i]! += (cos(ww) - cos(w1)) * this.ball; } // weiter dreht sich kein Bein: Er dreht auf dem Ballen mit
        if (walk && far > 0.34 && n === 2 && busy < 0) { now = M.step; this.ew[i] = 0; at[i] = 0; busy = i; this.high[i] = 0.1; } // nach einer Kehrtwende steht er zu weit weg: umsetzen statt schleifen
        if (now === M.stand && go < 0.4 && (busy < 0 || (n === 4 && busy + i === 3))) { const e = far + 0.3 * Math.abs(ow[i]!); if (e > bad) { bad = e; worst = i; } }
      }
      // Der Schwung aus der alten Bewegung läuft aus, statt in einem Bild zu verschwinden
      if (this.due[i] && --this.due[i]! === 0 && dt > 0 && now !== M.stand && now !== M.stance) { this.ux[i] = clamp(this.vx[i]! - (dx - this.tx[i]!) / dt, -24, 24); this.uz[i] = clamp(this.vz[i]! - (dz - this.tz[i]!) / dt, -24, 24); }
      if (now === M.stand || now === M.stance) this.ux[i] = this.uz[i] = 0; else { ox[i]! += this.ux[i]! * glide; oz[i]! += this.uz[i]! * glide; this.ux[i]! *= fade; this.uz[i]! *= fade; } this.tx[i] = dx; this.tz[i] = dz; if (dt > 0) { this.vx[i] = (dx + ox[i]! - this.x[i]!) / dt; this.vz[i] = (dz + oz[i]! - this.z[i]!) / dt; }
      if (turned || this.flip || (this.cut && now === M.step) || walk !== this.led || (now === M.air) !== (was === M.air)) { this.ry[i] = this.ly[i]! - y - lift; this.rp[i] = this.lp[i]! - pitch - tip; } else { this.ry[i]! *= soft; this.rp[i]! *= soft; }
      mode[i] = now; this.x[i] = dx + ox[i]!; this.z[i] = dz + oz[i]!; this.w[i] = dw + ow[i]!; if (dt > 0) this.pace[i] = Math.sqrt((this.x[i]! - wx) ** 2 + (this.z[i]! - wz) ** 2) / dt; P[c] = this.x[i]! - this.rx[i]!; P[c + 2] = this.z[i]! - this.rz[i]!; P[c + 1] = this.ly[i] = Math.max(0, y + lift + this.ry[i]!); if (this.turns) { P[c + 3] = this.lp[i] = pitch + tip + this.rp[i]!; P[c + 4] = this.w[i]!; }
      if (now !== M.swing && now !== M.air) { const k = now === M.step ? at[i]! : 1; sx += ox[i]! * k; sz += oz[i]! * k; down++; }
    }
    this.fresh = this.cut = this.flip = false; this.led = walk; this.cx = sx / Math.max(1, down); this.cz = sz / Math.max(1, down);
    if (worst >= 0 && (n === 4 ? stepping < 2 && (busy < 0 ? this.wait <= 0 : at[busy]! > 0.2) : !stepping && (this.wait <= 0 || quick > 3)) && !walk && !free) { mode[worst] = M.step; at[worst] = 0; this.ew[worst] = n === 2 ? clamp(this.rate * 0.11, -0.55, 0.55) : 0; this.high[worst] = clamp(0.035 + 0.22 * Math.hypot(ox[worst]!, oz[worst]!) + 0.03 * Math.abs(ow[worst]!), 0.04, 0.13); }
  }
  private turned(x: Float64Array, z: Float64Array, i: number, c: number, s: number) { const a = x[i]!, b = z[i]!; x[i] = a * c - b * s; z[i] = a * s + b * c; }
  private high = new Float64Array(4).fill(0.06); /** Tempo jedes Fußes über den Boden im letzten Bild */ private pace = new Float64Array(4);
}
