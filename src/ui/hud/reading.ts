/**
 * Beim Lesen des Holzschilds: eine unsichtbare Fläche über dem ganzen Bild. Tippen neben die Bilder führt zurück, Vorleseprogramme bekommen den Text.
 * Wer auf ein Bild tippt, nimmt es ab: Es löst sich von genau der Stelle, an der es hängt, und kommt nah heran. Auf dem Schild bleibt solange eine leere Stelle (`closeUp.print`).
 */
import { KEEPSAKE_TEXT, PRINTS, RIM, SIGN, printFile, takenText, type Print } from '../../data/keepsake';
import { closeUp } from '../../render/closeup';
import type { Ui } from '../core/ctx';
import { h, setFlag, setStyle, setText } from '../core/dom';
import type { Point, Projector } from './project';

/** Dauer des Abnehmens und Zurückhängens, s */ const TAKE = 0.62, HANG = 0.52;
/** Anteil des Bildschirms, den ein abgenommenes Bild höchstens füllt */ const WIDE = 0.9, HIGH = 0.8;
/** Vorderkante der Abzüge vor der Tafelmitte, m */ const FRONT = 0.04;
/** So schnell verschwindet es, wenn man das Lesen mit dem Bild in der Hand beendet, 1/s */ const GONE = 5;
const ease = (k: number) => k * k * (3 - 2 * k), lerp = (a: number, b: number, k: number) => a + (b - a) * k;
interface Place { x: number; y: number; w: number; /** rad, im Uhrzeigersinn */ turn: number }

export class Reading {
  private word = h('span.rd-back'); private hint = h('p.rd-hint', 'Tippe auf ein Bild, um es abzunehmen'); private picture = h('img', { alt: '', draggable: 'false' }) as HTMLImageElement; private taken = h('span.rd-taken'); private photo = h('div.rd-photo', this.picture, this.taken); private shade = h('div.rd-shade');
  private back = h('button.rd-all', { type: 'button', onclick: () => this.leave() }); private picks = PRINTS.map((_, i) => h('button.rd-pick', { type: 'button', 'aria-label': `Bild ${i + 1} von ${PRINTS.length} abnehmen`, onclick: () => void this.take(i) }));
  private el = h('div.reading', this.back, ...this.picks, this.hint, this.shade, this.photo, this.word);
  private on = false; /** abgenommenes Bild oder -1 */ private held = -1; private wish = -1; private k = 0; private hanging = false; private alpha = 1; private readonly home: Place = { x: 0, y: 0, w: 1, turn: 0 }; private readonly corner: Point[] = [0, 1, 2, 3].map(() => ({ x: 0, y: 0, visible: false }));
  constructor(private ui: Ui, /** Beschriftung der Taste zum Benutzen; kommt herein, damit dieser Nachzügler nicht die halbe Anzeige mitzieht */ private keyName: () => string) { ui.root.append(this.el); this.reset(); addEventListener('keydown', this.key, true); }

  show(on: boolean) {
    if (on === this.on) return; this.on = on; setFlag(this.el, 'on', on); if (!on) return;
    this.reset(); this.label(); setFlag(this.el, 'tried', false); void document.fonts?.load("1em 'Caveat Brush'"); for (const p of PRINTS) new Image().src = printFile(p.id); // liegen bereit, bis jemand eines antippt
  }
  /** Je Bild, solange gelesen wird oder ein Bild noch unterwegs ist */
  frame(cam: Projector, sign: { x: number; z: number; rot: number } | undefined, w: number, hgt: number, dt: number) {
    if (!sign || (!this.on && this.held < 0)) return; const ready = this.on && closeUp.read > 0.97; setFlag(this.el, 'ready', ready && this.held < 0);
    if (ready && this.held < 0) PRINTS.forEach((p, i) => { const a = this.place(cam, sign, p), el = this.picks[i]!, t = (a.w * p.h) / p.w; setStyle(el, 'width', `${a.w.toFixed(1)}px`); setStyle(el, 'height', `${t.toFixed(1)}px`); setStyle(el, 'transform', `translate(${(a.x - a.w / 2).toFixed(1)}px,${(a.y - t / 2).toFixed(1)}px) rotate(${a.turn.toFixed(4)}rad)`); });
    if (this.held < 0) return; if (!this.on) { this.alpha -= dt * GONE; if (this.alpha <= 0) return this.reset(); }
    this.k = Math.min(1, Math.max(0, this.k + (this.hanging ? -dt / HANG : dt / TAKE))); if (this.hanging && this.k === 0) return this.reset();
    const p = PRINTS[this.held]!, a = this.place(cam, sign, p), ratio = p.h / p.w, k = ease(this.k), arc = Math.sin(Math.PI * this.k), big = Math.min(w * WIDE, (hgt * HIGH) / ratio), W = lerp(a.w, big, k), cx = lerp(a.x, w / 2, k), cy = lerp(a.y, hgt * 0.47, k) - arc * hgt * 0.03;
    setStyle(this.photo, 'width', `${big.toFixed(1)}px`); setStyle(this.photo, 'height', `${(big * ratio).toFixed(1)}px`); setStyle(this.photo, 'opacity', this.alpha.toFixed(3)); const rim = (big * RIM) / p.w; setStyle(this.taken, 'height', `${rim.toFixed(1)}px`); setStyle(this.taken, 'fontSize', `${(rim * 0.62).toFixed(1)}px`); setStyle(this.taken, 'opacity', Math.max(0, k * 2 - 1).toFixed(3)); setStyle(this.shade, 'opacity', (0.55 * k * this.alpha).toFixed(3));
    // Unterwegs kippt es ein wenig, wie ein Blatt in der Hand
    setStyle(this.photo, 'transform', `translate(${(cx - big / 2).toFixed(1)}px,${(cy - (big * ratio) / 2).toFixed(1)}px) perspective(900px) rotateX(${(arc * 14).toFixed(2)}deg) rotateY(${(arc * (a.x < w / 2 ? -11 : 11)).toFixed(2)}deg) rotate(${lerp(a.turn, a.turn * -0.3, k).toFixed(4)}rad) scale(${(W / big).toFixed(4)})`);
  }
  dispose() { removeEventListener('keydown', this.key, true); this.reset(); this.el.remove(); }

  /** Wo und wie groß der Abzug gerade am Schild zu sehen ist */
  private place(cam: Projector, s: { x: number; z: number; rot: number }, p: Print): Place {
    const c = Math.cos(p.turn), n = Math.sin(p.turn), cl = Math.cos(SIGN.lean), sl = Math.sin(SIGN.lean), cr = Math.cos(s.rot), sr = Math.sin(s.rot), q = this.corner, o = this.home;
    for (let i = 0; i < 4; i++) { const u = (i % 2 ? 0.5 : -0.5) * p.w, v = (i < 2 ? 0.5 : -0.5) * p.h, x = (p.x + u * c - v * n) * SIGN.size, y = (SIGN.mid + p.y + u * n + v * c) * SIGN.size, z = FRONT * SIGN.size, up = y * cl + z * sl, out = z * cl - y * sl; cam.at(s.x + x * cr + out * sr, up, s.z - x * sr + out * cr, q[i]!); }
    o.x = (q[0]!.x + q[1]!.x + q[2]!.x + q[3]!.x) / 4; o.y = (q[0]!.y + q[1]!.y + q[2]!.y + q[3]!.y) / 4; const dx = q[1]!.x - q[0]!.x + q[3]!.x - q[2]!.x, dy = q[1]!.y - q[0]!.y + q[3]!.y - q[2]!.y; o.w = Math.max(1, Math.hypot(dx, dy) / 2); o.turn = Math.atan2(dy, dx); return o;
  }
  private async take(i: number) {
    if (this.held >= 0 || !this.on) return; this.wish = i; this.picture.src = printFile(PRINTS[i]!.id); setText(this.taken, takenText(PRINTS[i]!)); setStyle(this.photo, 'opacity', '0'); try { await this.picture.decode(); } catch { if (this.wish === i) this.ui.audio.ui('error'); return; }
    if (this.wish !== i || !this.on || this.held >= 0) return; this.held = i; closeUp.print = i; this.k = 0; this.alpha = 1; this.hanging = false; setFlag(this.el, 'held', true); setFlag(this.el, 'tried', true); this.label(); this.ui.audio.ui('ui_map_slip'); this.back.focus({ preventScroll: true });
  }
  private hang() { if (this.hanging) return; this.hanging = true; this.ui.audio.ui('ui_pick'); }
  private leave() { if (this.held >= 0) this.hang(); else this.ui.input.useOnce?.(); }
  /** Mit einem Bild in der Hand hängt dieselbe Taste erst das Bild zurück */
  private key = (e: KeyboardEvent) => { if (!this.on || this.held < 0 || (e.code !== this.ui.app.settings.keys.interact && e.code !== 'Escape')) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) this.hang(); };
  private label() { const t = this.held >= 0 ? 'Zurückhängen' : 'Zurück'; setText(this.word, this.ui.root.classList.contains('touch') ? t : `${t} (${this.keyName()})`); this.back.setAttribute('aria-label', this.held >= 0 ? 'Bild zurückhängen' : `${KEEPSAKE_TEXT}. Zurück`); }
  private reset() { this.held = this.wish = -1; closeUp.print = -1; this.k = 0; this.hanging = false; setFlag(this.el, 'held', false); setStyle(this.photo, 'opacity', '0'); setStyle(this.shade, 'opacity', '0'); this.label(); }
}
