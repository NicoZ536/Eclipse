import { type Action, MOVE_ACTIONS } from '../../shape/controls';
import { type PlayerIn, noInput } from '../../game/world';
import { toField } from './rig';

/** Tasten, Maus, Gamepad und Finger eines eigenen Spiels. Welche Taste was tut, steht allein in den Aktionen des Projekts. */
const TRIGGER = 0.35, DEAD = 0.2, isMove = (id: string) => (MOVE_ACTIONS as readonly string[]).includes(id), typing = (t: EventTarget | null) => t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement;
export class Hands {
  private keys = new Set<string>(); private was: Set<string>[] = []; private pads: ReadonlySet<number>[] = []; private stick = { x: 0, y: 0, id: -1, ox: 0, oy: 0 }; private thumbs = new Set<string>(); private mouse: { x: number; y: number } | null = null; private wheel = 0; private off: (() => void)[] = []; private layer: HTMLElement | null = null; /** erst nach dem Loslassen wieder: Der Knopf, der das Spiel startet, soll nicht schon schlagen */ private stale = new Set<string>();
  touch = false; /** letztes Gerät, für die Beschriftung der Hinweise */ device: 'keys' | 'pad' | 'touch' = 'keys'; enabled = false; /** Aktion, die auch in Fenstern gilt */ onAction: ((id: string) => void) | null = null;
  constructor(private root: HTMLElement, private canvas: HTMLElement, private actions: readonly Action[], private players = 1) {
    const on = <K extends keyof WindowEventMap>(t: K, fn: (e: WindowEventMap[K]) => void, o?: AddEventListenerOptions) => { const w = root.ownerDocument.defaultView!; w.addEventListener(t, fn, o); this.off.push(() => w.removeEventListener(t, fn, o)); };
    on('keydown', (e) => { if (typing(e.target) || e.ctrlKey && !this.uses('ControlLeft') || e.metaKey) return; if (this.enabled && this.uses(e.code)) e.preventDefault(); if (e.repeat) return; this.device = 'keys'; this.press(e.code); }); on('keyup', (e) => this.release(e.code)); on('blur', () => this.clear());
    canvas.addEventListener('mousedown', (e) => { this.move(e); this.press(`Mouse${e.button}`); e.preventDefault(); root.ownerDocument.defaultView!.focus(); }); on('mouseup', (e) => this.release(`Mouse${e.button}`)); canvas.addEventListener('contextmenu', (e) => e.preventDefault()); canvas.addEventListener('mousemove', (e) => this.move(e)); canvas.addEventListener('wheel', (e) => { e.preventDefault(); this.wheel += Math.max(-0.15, Math.min(0.15, e.deltaY * 0.001)); }, { passive: false });
    on('pointerdown', (e) => { if (e.pointerType !== 'mouse') this.fingers(); }, { capture: true }); if (matchMedia('(pointer: coarse)').matches) this.fingers();
  }
  use(actions: readonly Action[], players: number) { this.actions = actions; this.players = players; this.clear(); if (this.layer) { this.layer.remove(); this.layer = null; this.touch = false; this.fingers(); } }
  dispose() { for (const f of this.off) f(); this.layer?.remove(); }
  private move(e: MouseEvent) { const r = this.canvas.getBoundingClientRect(); this.mouse = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: 1 - ((e.clientY - r.top) / r.height) * 2 }; }
  private uses(code: string) { return this.actions.some((a) => a.keys.some((l) => l.includes(code))); }
  private press(code: string) { if (this.keys.has(code)) return; this.keys.add(code); for (const a of this.actions) if (!isMove(a.id) && a.keys.some((l) => l.includes(code))) this.onAction?.(a.id); }
  private release(code: string) { this.keys.delete(code); this.stale.delete(code); }
  clear() { this.keys.clear(); this.thumbs.clear(); this.stick.id = -1; this.stick.x = this.stick.y = 0; this.wheel = 0; }
  /** Das Spiel beginnt oder geht weiter: Was gerade gehalten wird, zählt erst nach dem Loslassen */ begin() { for (const k of this.keys) this.stale.add(k); this.enabled = true; this.layer?.classList.remove('off'); } rest() { this.enabled = false; this.thumbs.clear(); this.stick.id = -1; this.stick.x = this.stick.y = 0; this.layer?.classList.add('off'); }
  zoom(): number { const w = this.wheel; this.wheel = 0; return w; }

  /** Knüppel links, Tasten rechts; erscheint mit dem ersten Finger */
  private fingers() {
    this.device = 'touch'; if (this.touch) return; this.touch = true; const doc = this.root.ownerDocument, layer = doc.createElement('div'), ring = doc.createElement('i'), box = doc.createElement('div'); layer.className = `sp-touch${this.enabled ? '' : ' off'}`; ring.className = 'sp-stick'; box.className = 'sp-thumbs'; layer.append(ring, box); this.layer = layer; this.root.append(layer);
    layer.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' || this.stick.id >= 0 || e.target !== layer) return; layer.setPointerCapture(e.pointerId); const r = layer.getBoundingClientRect(); Object.assign(this.stick, { id: e.pointerId, ox: e.clientX, oy: e.clientY }); ring.style.left = `${e.clientX - r.left}px`; ring.style.top = `${e.clientY - r.top}px`; ring.classList.add('on'); });
    layer.addEventListener('pointermove', (e) => { if (e.pointerId !== this.stick.id) return; const size = ring.offsetWidth / 2 || 50, x = (e.clientX - this.stick.ox) / size, y = (e.clientY - this.stick.oy) / size, l = Math.hypot(x, y), k = l > 1 ? 1 / l : 1; this.stick.x = x * k; this.stick.y = -y * k; ring.style.setProperty('--x', `${x * k * 50}%`); ring.style.setProperty('--y', `${y * k * 50}%`); });
    const end = (e: PointerEvent) => { if (e.pointerId !== this.stick.id) return; this.stick.id = -1; this.stick.x = this.stick.y = 0; ring.classList.remove('on'); ring.style.setProperty('--x', '0%'); ring.style.setProperty('--y', '0%'); }; layer.addEventListener('pointerup', end); layer.addEventListener('pointercancel', end);
    for (const a of this.actions) if (a.touch) { const b = doc.createElement('button'); b.type = 'button'; b.textContent = a.touch.sign; b.style.setProperty('--c', a.touch.color); b.setAttribute('aria-label', a.name); b.dataset.action = a.id; b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); this.thumbs.add(a.id); b.classList.add('on'); }); const up = () => { this.thumbs.delete(a.id); b.classList.remove('on'); }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); box.append(b); }
    const p = this.actions.find((a) => a.id === 'pause'); if (p) { const b = doc.createElement('button'); b.type = 'button'; b.className = 'sp-pause'; b.textContent = 'II'; b.setAttribute('aria-label', p.name); b.addEventListener('click', () => this.onAction?.('pause')); layer.append(b); }
  }
  /** Eingabe eines Mitspielers für diesen Schritt. `aim` rechnet den Zeiger in einen Punkt am Boden um. */
  sample(player: number, yaw: number, aim: (x: number, y: number) => { x: number; z: number } | null): PlayerIn {
    if (!this.enabled) { this.was[player] = new Set(); return noInput(); } const alone = this.players === 1, held = new Set<string>(); for (const a of this.actions) if ((alone ? a.keys.flat() : a.keys[player] ?? []).some((k) => this.keys.has(k) && !this.stale.has(k)) || (player === 0 && this.thumbs.has(a.id))) held.add(a.id);
    /* Ein einzelnes Gamepad gehört zu zweit dem Zweiten: Der Erste hat die Tastatur */ const pads = [...(navigator.getGamepads?.() ?? [])].filter((p): p is Gamepad => !!p?.connected), pad = alone ? pads[0] : pads.length >= this.players ? pads[player] : pads[player - 1]; let x = 0, y = 0, rx = 0, ry = 0;
    if (pad) { const down = new Set(pad.buttons.flatMap((b, i) => (b.pressed || b.value > TRIGGER ? [i] : []))), old = this.pads[player] ?? new Set(); for (const a of this.actions) if (a.pad.some((i) => down.has(i))) { held.add(a.id); if (!isMove(a.id) && a.pad.some((i) => down.has(i) && !old.has(i))) this.onAction?.(a.id); } this.pads[player] = down; const [a = 0, b = 0, c = 0, d = 0] = pad.axes; if (Math.hypot(a, b) > DEAD) { x = a; y = -b; this.device = 'pad'; } if (Math.hypot(c, d) > DEAD) { rx = c; ry = -d; } }
    x += +held.has('right') - +held.has('left'); y += +held.has('up') - +held.has('down'); if (player === 0 && this.stick.id >= 0) { x += this.stick.x; y += this.stick.y; } const l = Math.hypot(x, y), k = l > 1 ? 1 / l : 1, m = toField(x * k, y * k, yaw), was = this.was[player] ?? new Set(); this.was[player] = held; const turned = rx || ry ? toField(rx, ry, yaw) : null;
    return { mx: m.x, mz: m.z, aim: turned ? { x: turned.x * 1e3, z: turned.z * 1e3 } : player === 0 && this.device === 'keys' && this.mouse ? aim(this.mouse.x, this.mouse.y) : null, down: [...held].filter((a) => !was.has(a)), up: [...was].filter((a) => !held.has(a)), held: [...held] };
  }
}
