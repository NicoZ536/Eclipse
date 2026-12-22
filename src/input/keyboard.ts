import type { ActionId } from '../contracts/meta';
import { ACTION_BIT, MENU_ACTIONS, isTyping, type Deck } from './deck';

const DRAG_START = 6, ROTATE_PER_PX = 0.006, ROTATE_KEYS = 1.9;
type Capture = (code: string | null) => void;

/** Tastatur und Maus mit freier Belegung. Tasten heißen wie `KeyboardEvent.code`, Maustasten `Mouse0`…`Mouse4`. */
export class KeyMouse {
  x = innerWidth / 2; y = innerHeight / 2; /** Eine Maus wurde schon bewegt */ seen = false;
  /** seit dem letzten Bild angefallene Kamerabewegung */ rotate = 0; zoom = 0;
  private held = new Set<string>(); private capture: Capture | null = null;
  private drag: { x: number; y: number; moved: boolean } | null = null;

  constructor(private canvas: HTMLCanvasElement, private ui: HTMLElement, private deck: Deck) {
    // Die Belegung fängt vor allen anderen Zuhörern ab.
    addEventListener('keydown', this.captureKeyDown, true); addEventListener('pointerdown', this.capturePointer, true);
    addEventListener('keydown', this.keyDown); addEventListener('keyup', this.keyUp);
    addEventListener('blur', () => { this.clear(); this.finishCapture(null); }); document.addEventListener('visibilitychange', () => { if (document.hidden) this.clear(); });
    // Mausereignisse statt Zeigerereignissen: nur sie melden jede Taste einzeln, auch wenn schon eine gehalten wird.
    canvas.addEventListener('mousedown', this.mouseDown); addEventListener('mouseup', this.mouseUp);
    addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; if (e.movementX || e.movementY || !this.seen) this.touchedMouse(); this.moveTo(e); });
    canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (this.deck.enabled) this.zoom += Math.max(-0.12, Math.min(0.12, e.deltaY * (e.deltaMode ? 0.03 : 0.0009))); }, { passive: false });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault()); canvas.addEventListener('auxclick', (e) => e.preventDefault());
  }

  /** Bewegungswunsch im Kameraraum. */
  axis(): { x: number; y: number } {
    const x = +this.on('right') - +this.on('left'), y = +this.on('up') - +this.on('down'), l = Math.hypot(x, y); return l > 1 ? { x: x / l, y: y / l } : { x, y };
  }
  /** Kameradrehung über , und . – sofern die Tasten nicht anders belegt sind. */
  keyRotation(dt: number) { const free = (c: string) => this.held.has(c) && !this.bound(c); return (+free('Comma') - +free('Period')) * ROTATE_KEYS * dt; }
  /** Steuerung wieder frei: Gehaltenes Laufen und Sprinten setzt sich fort, Kampftasten müssen neu gedrückt werden. */
  resume() { const c = this.keys()?.sprint; if (c && this.held.has(c) && !this.deck.settings?.toggleSprint) this.deck.button(ACTION_BIT.sprint!, 'key:' + c, true); }
  /** Menü geöffnet: laufende Kamerabewegung verwerfen */ pause() { this.drag = null; this.rotate = this.zoom = 0; }
  clear() { for (const c of this.held) this.release(c); this.held.clear(); this.drag = null; }
  captureKey(fn: Capture) { this.finishCapture(null); this.clear(); this.capture = fn; }
  get capturing() { return !!this.capture; }

  private keys() { return this.deck.settings?.keys; }
  private on(a: ActionId) { const c = this.keys()?.[a]; return !!c && this.held.has(c); }
  private bound(code: string) { const k = this.keys(); if (k) for (const a in k) if (k[a as ActionId] === code) return true; return false; }

  private press(code: string) {
    const k = this.keys(); if (!k || this.held.has(code)) return; this.held.add(code); let menu = false;
    for (const a in k) {
      if (k[a as ActionId] !== code) continue; const id = a as ActionId, bit = ACTION_BIT[id];
      if ((MENU_ACTIONS as readonly string[]).includes(id)) { menu = true; this.deck.menu(id as typeof MENU_ACTIONS[number]); }
      else if (bit) this.deck.button(bit, 'key:' + code, true);
      else if (id === 'lockTarget') this.deck.lock(true);
      else if (id === 'ping' && code !== 'Mouse1') this.deck.ping(this.x, this.y);
    }
    if (code === 'Escape' && !menu && !this.bound('Escape')) this.deck.menu('menu');
  }
  private release(code: string) {
    const k = this.keys(); if (k) for (const a in k) if (k[a as ActionId] === code) { const bit = ACTION_BIT[a as ActionId]; if (bit) this.deck.button(bit, 'key:' + code, false); else if (a === 'lockTarget') this.deck.lock(false); }
  }

  private keyDown = (e: KeyboardEvent) => {
    if (e.defaultPrevented && e.code !== 'Escape') return; const typing = isTyping(e.target); if (typing && e.code !== 'Escape') return;
    // Browserkürzel (Strg+R, Cmd+C …) bleiben dem Browser, solange die Umschalttaste selbst nicht belegt ist.
    if ((e.ctrlKey && !this.bound('ControlLeft') && !this.bound('ControlRight')) || (e.metaKey && !/^Meta/.test(e.code))) return;
    const playing = this.ui.classList.contains('in-game') && this.deck.enabled;
    if (playing) { const f = document.activeElement; if (f instanceof HTMLElement && f !== document.body) f.blur(); if (this.bound(e.code) || ['Tab', 'Space', 'AltLeft', 'Slash', 'Quote'].includes(e.code) || e.code.startsWith('Arrow')) e.preventDefault(); }
    else if (e.code === 'Tab' && this.keys()?.inventory === 'Tab' && this.ui.classList.contains('in-game')) e.preventDefault();
    if (e.repeat) return; if (!typing) this.deck.used('mouse'); this.press(e.code);
  };
  private keyUp = (e: KeyboardEvent) => {
    if (e.code === 'AltLeft' && this.bound('AltLeft')) e.preventDefault();
    if (/^Meta/.test(e.code)) return this.clear(); // macOS verschluckt keyup-Ereignisse, solange Cmd gehalten wird
    if (this.held.delete(e.code)) this.release(e.code);
  };

  private touchedMouse() { this.seen = true; this.deck.used('mouse'); }
  private moveTo(e: PointerEvent) {
    if (this.drag) { const dx = e.clientX - this.x; if (!this.drag.moved && Math.hypot(e.clientX - this.drag.x, e.clientY - this.drag.y) > DRAG_START) this.drag.moved = true; if (this.drag.moved && this.deck.enabled) this.rotate += dx * ROTATE_PER_PX; }
    this.x = e.clientX; this.y = e.clientY;
    if (!e.buttons && (this.drag || this.held.size)) for (const c of [...this.held]) if (c.startsWith('Mouse')) { this.held.delete(c); this.release(c); if (c === 'Mouse1') this.drag = null; } // außerhalb des Fensters losgelassen
  }
  private mouseDown = (e: MouseEvent) => {
    e.preventDefault(); if (this.capture) return; this.x = e.clientX; this.y = e.clientY; this.touchedMouse(); (document.activeElement as HTMLElement | null)?.blur?.();
    const code = 'Mouse' + e.button; if (e.button === 1 && this.middleRotates()) this.drag = { x: e.clientX, y: e.clientY, moved: false }; this.press(code);
  };
  private mouseUp = (e: MouseEvent) => {
    const code = 'Mouse' + e.button; if (!this.held.delete(code)) return; if (e.button > 2) e.preventDefault(); this.release(code);
    if (e.button === 1 && this.drag) { const click = !this.drag.moved; this.drag = null; if (click && this.keys()?.ping === 'Mouse1') this.deck.ping(e.clientX, e.clientY); }
  };
  /** Die mittlere Taste dreht die Kamera, außer sie trägt eine Kampfaktion. */
  private middleRotates() { const k = this.keys(); if (!k) return true; for (const a in k) if (k[a as ActionId] === 'Mouse1' && a !== 'ping') return false; return true; }

  // ---- Freie Belegung
  private finishCapture(code: string | null) { const f = this.capture; this.capture = null; f?.(code); }
  private captureKeyDown = (e: KeyboardEvent) => {
    if (!this.capture || e.repeat) return; e.preventDefault(); e.stopImmediatePropagation(); this.finishCapture(e.code === 'Escape' || !e.code ? null : e.code);
  };
  private capturePointer = (e: PointerEvent) => {
    if (!this.capture) return; e.preventDefault(); e.stopImmediatePropagation();
    // Folgeereignisse desselben Klicks dürfen nichts in der Oberfläche auslösen.
    const eat = (x: Event) => { x.preventDefault(); x.stopImmediatePropagation(); }, types = ['mousedown', 'mouseup', 'click', 'auxclick', 'contextmenu', 'touchstart'];
    for (const t of types) addEventListener(t, eat, { capture: true, passive: false });
    const done = () => { removeEventListener('pointerup', done, true); removeEventListener('pointercancel', done, true); setTimeout(() => { for (const t of types) removeEventListener(t, eat, true); }, 60); };
    addEventListener('pointerup', done, true); addEventListener('pointercancel', done, true);
    this.finishCapture(e.pointerType === 'mouse' ? 'Mouse' + e.button : null);
  };
}
