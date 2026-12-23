/**
 * Füße, die stehen, wo sie stehen. Gang und Clips sagen nur, wo ein Fuß im Figurenraum hingehört. Trägt er Gewicht, bleibt er in der Welt stehen, und der Unterschied sammelt sich als Versatz;
 * beim nächsten Schritt klingt der Versatz über die Schwungphase aus. Im Stand setzt die Figur um, sobald ein Fuß zu weit von seinem Platz steht: So dreht sie sich mit Schritten statt auf Rollen.
 * Alles in Beinlängen; Lagen gelten im Figurenraum vor der Gesamtdrehung.
 */
import { clamp, clamp01 } from '../../../core/math';
import { cos, decay, sin } from './motion';
import type { Pose } from './pose';

const S = (x: number) => x * x * (3 - 2 * x);
/** Ablauf eines einzelnen Fußes: Gang trägt, Gang schwingt, steht frei, setzt um, in der Luft */ const enum M { stance, swing, stand, step, air }

export class Feet {
  /** Ist-Lage */ readonly x: Float64Array; readonly z: Float64Array; readonly w: Float64Array;
  private ox: Float64Array; private oz: Float64Array; private ow: Float64Array; private lx: Float64Array; private lz: Float64Array; private ly: Float64Array; private lp: Float64Array; private ry: Float64Array; private rp: Float64Array; private at: Float64Array; private mode: Uint8Array; private wait = 0; /** So lange nach dem Gang bewegt noch dessen Ausklang die Wunschlage und kein Clip */ private hush = 0; private fresh = true;
  /** Clipwechsel in diesem Bild: die Wunschlage springt, der Fuß nicht */ cut = false;
  /** Die Laufrichtung ist in diesem Bild umgeschlagen */ flip = false;
  /** vom Gang gesetzt: Fuß trägt; Stand der Schwungphase 0..1 */ readonly planted: Uint8Array; readonly swing: Float64Array;
  /** Mittlerer Versatz der tragenden Füße: Das Becken folgt ihnen */ cx = 0; cz = 0; /** Seite, die gerade umsetzt, und wie weit: −1..1 */ shift = 0;
  /** `ch` = erster Kanal je Fuß (x, y, z, Neigung, Drehung); `rx`, `rz` = Ruhelage; ohne `turns` haben die Füße keine eigenen Winkelkanäle */
  constructor(private ch: readonly number[], private rx: readonly number[], private rz: readonly number[], private turns: boolean) {
    const n = ch.length, f = () => new Float64Array(n); this.x = f(); this.z = f(); this.w = f(); this.ox = f(); this.oz = f(); this.ow = f(); this.lx = f(); this.lz = f(); this.ly = f(); this.lp = f(); this.ry = f(); this.rp = f(); this.at = f(); this.swing = f(); this.mode = new Uint8Array(n).fill(M.stand); this.planted = new Uint8Array(n).fill(1);
  }
  /** nach Sprung oder Neuaufbau: ohne Versatz beginnen */ reset() { this.fresh = true; }
  /** Welcher Fuß steht in Richtung (dx, dz) weiter hinten? Er macht den ersten Schritt. */ rear(dx: number, dz: number): number { let b = 0; for (let i = 1; i < this.x.length; i++) if (this.x[i]! * dx + this.z[i]! * dz < this.x[b]! * dx + this.z[b]! * dz) b = i; return b; }
  /**
   * `mx`, `mz`, `turn`: Weg und Drehung der Figur seit dem letzten Bild im neuen Figurenraum; `lag`: um so viel steht der Leib hinter der Blickrichtung zurück; `gait`: Anteil der Gangart;
   * `free`: nichts festhalten (Rolle, Sprung, Sturz); `slack`: ab diesem Versatz wird im Stand umgesetzt; `bx`, `bz`: Auffangschritt in Laufrichtung.
   */
  step(P: Pose, dt: number, mx: number, mz: number, turn: number, lag: number, gait: number, free: boolean, slack: number, bx: number, bz: number) {
    const soft = decay(20 * dt), n = this.ch.length, ct = cos(turn), st = sin(turn), cl = cos(lag), sl = sin(lag), walk = gait > 0.5, { ox, oz, ow, mode, at } = this; let stepping = 0, busy = -1, sx = 0, sz = 0, down = 0, worst = -1, bad = slack; this.wait -= dt; this.shift = 0; if (this.cut) this.hush = 0; else if (walk) this.hush = 0.3; else this.hush -= dt;
    for (let i = 0; i < n; i++) if (mode[i] === M.step && at[i]! < 0.62) { stepping++; busy = i; }
    for (let i = 0; i < n; i++) {
      const c = this.ch[i]!, px = P[c]!, pz = P[c + 2]!, X = this.rx[i]! + px + (walk ? 0 : bx), Z = this.rz[i]! + pz + (walk ? 0 : bz), dx = X * cl + Z * sl, dz = Z * cl - X * sl, dw = (this.turns ? P[c + 4]! : 0) + lag, y = P[c + 1]!, pitch = this.turns ? P[c + 3]! : 0;
      if (this.fresh) { this.x[i] = dx; this.z[i] = dz; this.w[i] = dw; ox[i] = oz[i] = ow[i] = this.ry[i] = this.rp[i] = 0; this.lx[i] = px; this.lz[i] = pz; this.ly[i] = y; this.lp[i] = pitch; mode[i] = M.stand; continue; }
      // Wo steht der Fuß, wenn er in der Welt geblieben ist?
      const wx = this.x[i]! * ct - this.z[i]! * st - mx, wz = this.x[i]! * st + this.z[i]! * ct - mz, ww = this.w[i]! - turn, jx = px - this.lx[i]!, jz = pz - this.lz[i]!; this.lx[i] = px; this.lz[i] = pz;
      const was = mode[i]!; let now: number = was === M.step ? M.step : walk ? (this.planted[i] ? M.stance : M.swing) : M.stand; if (free) now = M.air; let lift = 0, tip = 0;
      if (now === M.stand && (was === M.swing || was === M.air) && this.ly[i]! > 0.03) { now = M.step; at[i] = clamp(was === M.swing ? this.swing[i]! : 0.4, 0.3, 0.7); ox[i] = this.x[i]! - dx; oz[i] = this.z[i]! - dz; ow[i] = ww - dw; } // mitten im Schritt angehalten: Der Fuß kommt noch auf
      if (this.cut && now !== M.stand && now !== M.stance) { ox[i] = this.x[i]! - dx; oz[i] = this.z[i]! - dz; ow[i] = this.w[i]! - turn - dw; if (now === M.step) at[i] = Math.min(at[i]!, 0.55); } // neues Ziel: Der Schritt braucht noch Zeit dorthin
      if (now === M.air) { const k = decay(16 * dt); ox[i]! *= k; oz[i]! *= k; ow[i]! *= k; }
      else if (now === M.swing) { const s1 = this.swing[i]!; if (was !== M.swing || this.flip || s1 < at[i]! - 0.1) { at[i] = this.flip ? s1 : was === M.swing || was === M.stance ? 0 : s1; /* auch, wenn eine Kehrtwende die Schwungphase von vorn beginnt */ ox[i] = wx - dx; oz[i] = wz - dz; ow[i] = ww - dw; } const k = s1 > at[i]! ? (1 - S(s1)) / Math.max(1e-6, 1 - S(at[i]!)) : 1; at[i] = Math.max(at[i]!, s1); ox[i]! *= k; oz[i]! *= k; ow[i]! *= k; }
      else if (now === M.step) {
        const far = Math.sqrt(ox[i]! ** 2 + oz[i]! ** 2), T = clamp(0.3 - far * 0.18 - Math.abs(ow[i]!) * 0.05, 0.17, 0.3), s0 = at[i]!, s1 = Math.min(1, s0 + dt / T), k = (1 - S(s1)) / Math.max(1e-6, 1 - S(s0)); at[i] = s1; ox[i]! *= k; oz[i]! *= k; ow[i]! *= k;
        const e = 2 * s1 - 1, a = 1 - e * e * e * e; /* schnell vom Boden, spät wieder hin: am Boden ruht der Fuß */ lift = a * this.high[i]!; tip = sin(Math.PI * Math.min(1, s1 * 1.5)) * this.high[i]! * 3.2; this.shift += (this.rx[i]! > 0 ? 1 : -1) * a; if (s1 >= 1) { now = M.stand; this.wait = 0.04; }
      } else {
        // Steht: Bewegt der Clip den Fuß selbst, geht er mit und der Versatz verschwindet dabei
        ox[i] = wx - dx; oz[i] = wz - dz; ow[i] = ww - dw; const go = walk || dt <= 0 || this.hush > 0 ? 0 : clamp01((Math.sqrt(jx * jx + jz * jz) / dt - 0.35) * 1.2 + y * 20); if (go > 0) { const k = decay(11 * go * dt); ox[i]! *= k; oz[i]! *= k; ow[i]! *= k; }
        const a = ox[i]!, b = oz[i]!, d2 = a * a + b * b, top = 0.42, far = d2 > 1e-10 && (!walk || d2 > 0.1) ? Math.sqrt(d2) : 0; if (far > top) { ox[i]! *= top / far; oz[i]! *= top / far; } ow[i] = clamp(ow[i]!, -0.75, 0.75);
        if (walk && far > 0.34 && n === 2 && busy < 0) { now = M.step; at[i] = 0; busy = i; this.high[i] = 0.1; } // nach einer Kehrtwende steht er zu weit weg: umsetzen statt schleifen
        if (now === M.stand && go < 0.4 && (busy < 0 || (n === 4 && busy + i === 3))) { const e = far + 0.3 * Math.abs(ow[i]!); if (e > bad) { bad = e; worst = i; } }
      }
      if (walk !== (was === M.stance || was === M.swing) || (now === M.air) !== (was === M.air)) { this.ry[i] = this.ly[i]! - y - lift; this.rp[i] = this.lp[i]! - pitch - tip; } else { this.ry[i]! *= soft; this.rp[i]! *= soft; }
      mode[i] = now; this.x[i] = dx + ox[i]!; this.z[i] = dz + oz[i]!; this.w[i] = dw + ow[i]!; P[c] = this.x[i]! - this.rx[i]!; P[c + 2] = this.z[i]! - this.rz[i]!; P[c + 1] = this.ly[i] = Math.max(0, y + lift + this.ry[i]!); if (this.turns) { P[c + 3] = this.lp[i] = pitch + tip + this.rp[i]!; P[c + 4] = this.w[i]!; }
      if (now !== M.swing && now !== M.air) { const k = now === M.step ? at[i]! : 1; sx += ox[i]! * k; sz += oz[i]! * k; down++; }
    }
    this.fresh = this.cut = this.flip = false; this.cx = sx / Math.max(1, down); this.cz = sz / Math.max(1, down);
    if (worst >= 0 && (n === 4 ? stepping < 2 && (busy < 0 ? this.wait <= 0 : at[busy]! > 0.2) : !stepping && this.wait <= 0) && !walk && !free) { mode[worst] = M.step; at[worst] = 0; this.high[worst] = clamp(0.035 + 0.22 * Math.hypot(ox[worst]!, oz[worst]!) + 0.03 * Math.abs(ow[worst]!), 0.04, 0.13); }
  }
  private high = new Float64Array(4).fill(0.06);
}
