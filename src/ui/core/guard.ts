/**
 * Schutz vor ungewollten und Rettung verlorener Tastendrücke – einmal für die ganze Oberfläche.
 * 1. Browser erzeugen nur dann ein `click`, wenn ein einziger Finger aufliegt. Mit dem Daumen auf dem Joystick wären alle Knöpfe tot;
 *    sobald mehrere Finger beteiligt sind, lösen wir den Klick deshalb selbst aus.
 * 2. Nach einer ausgeführten Spielstand-Aktion (`settle`) ruht die Stelle, an der getippt wurde: Ein Doppeltipp träfe sonst, was nach
 *    dem Neuzeichnen dort liegt. Der Rest der Oberfläche bleibt frei. Ausgenommen ist `data-rapid` (z. B. Attributpunkte).
 *    Dasselbe gilt, wenn ein Tipp Bildschirm, Fenster oder Blatt wechselt (`cover`): Unter dem Kreuz liegt im Spiel die Karte.
 * 3. Wechselt die Ansicht, während ein Finger aufliegt (die Gruppe bricht auf, ein Hinweis kommt), gilt das Abheben nicht der neuen: Chrome löst
 *    den Klick dort aus, wo der Finger abhebt; Safari verwirft ihn von selbst.
 *    Ebenso in Listen: Verschwindet die angetippte Zeile, rückt die nächste unter den Finger. Der zweite Tipp eines Doppeltipps gilt nie einem anderen Knopf als der erste (`slipped`).
 * 4. Gehaltenes Enter oder Leertaste löst einen Knopf nur einmal aus.
 */
const SLOP = 14, QUIET_MS = 380, SEEN_MS = 220, HOLD_MS = 900, NEAR = 56, ECHO_MS = 350;
const PRESSABLE = 'button,a[href],[role="button"],summary,label';
/** Ansichten im Ganzen: Zeichnet sich eine nur neu, bleibt ihr Rahmen im Baum, und der Tipp zählt weiter. */ const HOME = '.screen,.window,.ask,.dialog-veil>*';

/** Ort eines Klicks; `key` = ohne Ort, also Tastatur oder Gamepad. */
export interface Spot { x: number; y: number; key: boolean }
/** Kurze Ruhe an der Stelle des letzten Klicks. Sie endet frühestens, wenn das Ergebnis zu sehen war: Baut die Aktion die Welt neu auf, dauert das länger. */
export class Calm {
  private until = 0; private hold = 0; private at: Spot | null = null;
  start(now: number, at: Spot | null, ms = QUIET_MS) { this.at = at; this.until = now + ms; this.hold = now + Math.max(ms, HOLD_MS); }
  /** Das Ergebnis steht auf dem Bildschirm. */
  seen(now: number) { if (this.hold > now) this.until = Math.max(this.until, Math.min(this.hold, now + SEEN_MS)); this.hold = 0; }
  /** `t` = Zeitpunkt der Berührung, nicht der Verarbeitung */
  blocks(t: number, s: Spot) { const a = this.at; return !!a && t < Math.max(this.until, this.hold) && a.key === s.key && (a.key || Math.hypot(a.x - s.x, a.y - s.y) < NEAR); }
}

/** Ein Tipp auf einen Knopf; `id` = woran man ihn nach dem Neuzeichnen wiedererkennt */
export interface Press { x: number; y: number; t: number; id: string }
/** Liegt an derselben Stelle gleich darauf ein anderer Knopf? */
export const slipped = (a: Press | null, b: Press): boolean => !!a && b.t - a.t < QUIET_MS && Math.hypot(a.x - b.x, a.y - b.y) < SLOP && a.id !== b.id;

interface Finger { el: HTMLElement | null; x: number; y: number; moved: boolean; many: boolean }

export class PressGuard {
  private calm = new Calm(); private last: (Spot & { t: number }) | null = null; private fingers = new Map<number, Finger>();
  /** gerade selbst ausgelöst: Schickt der Browser doch noch ein eigenes `click`, zählt es nicht doppelt */ private echo: { el: HTMLElement; until: number } | null = null; private own = 0;
  private press: (Press & { el: Element }) | null = null;
  /** Ansicht unter dem zuletzt aufgelegten Finger */ private home: Element | null = null;

  constructor(private root: HTMLElement) {
    const on = <K extends keyof WindowEventMap>(t: K, fn: (e: WindowEventMap[K]) => void) => addEventListener(t, fn, true);
    on('pointerdown', (e) => {
      this.echo = null; this.home = e.pointerType === 'touch' && e.target instanceof Element ? e.target.closest(HOME) : null; if (e.pointerType !== 'touch') return; if (e.isPrimary) this.fingers.clear(); // ein erster Finger heißt: kein anderer liegt mehr auf
      const t = e.target instanceof Element && root.contains(e.target) && !e.target.closest('.touch-layer') ? e.target.closest<HTMLElement>(PRESSABLE) : null, many = this.fingers.size > 0;
      if (many) for (const f of this.fingers.values()) f.many = true; this.fingers.set(e.pointerId, { el: t, x: e.clientX, y: e.clientY, moved: false, many: many || !e.isPrimary });
    });
    on('pointermove', (e) => { const f = this.fingers.get(e.pointerId); if (f && !f.moved && Math.hypot(e.clientX - f.x, e.clientY - f.y) > SLOP) f.moved = true; });
    on('pointerup', (e) => this.lift(e, true)); on('pointercancel', (e) => this.lift(e, false)); on('blur', () => this.fingers.clear());
    root.addEventListener('click', this.click, true);
    on('keydown', (e) => { if (e.repeat && (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') && (e.target as Element | null)?.closest?.(PRESSABLE)) e.preventDefault(); });
  }
  /** Nach einer Aktion mit Folgen aufrufen. `within`: Nur wenn der letzte Klick so kurz zurückliegt, war er der Auslöser. */
  settle(ms = QUIET_MS, within = 1500) {
    const now = performance.now(), l = this.last; this.calm.start(now, l && now - l.t < within ? l : null, ms);
    requestAnimationFrame(() => requestAnimationFrame(() => this.calm.seen(performance.now())));
  }

  /** Eine andere Ansicht liegt jetzt unter dem Finger: Der zweite Tipp eines Doppeltipps gilt noch der alten. Tasten bleiben frei, dort wandert der Fokus mit. */
  cover() { if (!this.last?.key) this.settle(300, 80); }

  private lift(e: PointerEvent, clean: boolean) {
    const f = this.fingers.get(e.pointerId); if (!f) return; this.fingers.delete(e.pointerId); const el = f.el;
    if (!clean || !f.many || !el || f.moved || Math.hypot(e.clientX - f.x, e.clientY - f.y) > SLOP || !this.usable(el)) return;
    this.echo = { el, until: performance.now() + ECHO_MS }; this.own = e.timeStamp;
    try { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, view: window, detail: 1, clientX: e.clientX, clientY: e.clientY })); } finally { this.own = 0; }
  }
  /** Zwischen Auflegen und Abheben kann sich ein Fenster darübergelegt haben. */
  private usable(el: HTMLElement) { return el.isConnected && this.root.contains(el) && !el.matches(':disabled') && !el.closest('[inert]'); }
  private click = (e: MouseEvent) => {
    const t = e.target as Element, now = performance.now(), at = this.own || e.timeStamp || now, spot: Spot = { x: e.clientX, y: e.clientY, key: e.detail === 0 };
    const twice = e.isTrusted && e.detail > 0 && !!this.echo && now < this.echo.until && this.echo.el.contains(t);
    const left = e.isTrusted && !spot.key && !!this.home && (!this.home.isConnected || !!this.home.closest('[inert]'));
    const el = t.closest<HTMLElement>(PRESSABLE), press = el && !spot.key ? { x: spot.x, y: spot.y, t: at, el, id: el.dataset.fk ?? el.textContent! } : null, slip = !!press && press.el !== this.press?.el && slipped(this.press, press);
    if (twice || left || slip || (!t.closest('[data-rapid]') && this.calm.blocks(at, spot))) { e.stopImmediatePropagation(); e.preventDefault(); return; }
    if (press) this.press = press;
    // Ein Klick auf ein Etikett erzeugt gleich darauf einen zweiten ohne Ort für das Eingabefeld; er gehört dazu.
    if (!(spot.key && this.last && now - this.last.t < 4)) this.last = { ...spot, t: now };
  };
}
