import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultSettings } from '../src/meta/profile';
import { reservedKey, type Deck } from '../src/input/deck';
import { KeyMouse } from '../src/input/keyboard';
import { Surface } from '../src/input/touch/surface';
import { atEdge, canPan, type Pan } from '../src/input/pageguard';
import type { Stick } from '../src/input/touch/stick';
import type { TouchLayout } from '../src/input/touch/layout';

type Fn = (e: unknown) => void;
/** Kleinster Ersatz für ein Element mit Zuhörern; Einfangphase zuerst. */
const target = () => { const l: { t: string; f: Fn; c: boolean }[] = []; return { l, addEventListener: (t: string, f: Fn, o?: boolean | { capture?: boolean }) => { l.push({ t, f, c: o === true || (typeof o === 'object' && !!o.capture) }); }, removeEventListener: (t: string, f: Fn) => { const i = l.findIndex((x) => x.t === t && x.f === f); if (i >= 0) l.splice(i, 1); },
  fire(t: string, e: Record<string, unknown> = {}) { let halt = false; const ev = { target: null, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() {}, stopImmediatePropagation() { halt = true; }, ...e }; for (const x of [...l].sort((a, b) => +b.c - +a.c)) if (x.t === t && !halt) x.f(ev); return ev; } }; };
const deckOf = (o: Partial<Deck> = {}) => ({ enabled: true, device: 'mouse', settings: defaultSettings(), used: vi.fn(), button: vi.fn(), menu: vi.fn(), lock: vi.fn(), ping: vi.fn(), ...o }) as unknown as Deck & { menu: ReturnType<typeof vi.fn>; button: ReturnType<typeof vi.fn> };

describe('Freie Belegung', () => {
  let win: ReturnType<typeof target>, keys: KeyMouse, deck: ReturnType<typeof deckOf>, classes: Set<string>, panel: string | null;
  beforeEach(() => {
    win = target(); classes = new Set(['in-game']); panel = null; class None {} for (const n of ['HTMLTextAreaElement', 'HTMLSelectElement', 'HTMLInputElement', 'HTMLElement']) vi.stubGlobal(n, None);
    for (const k of ['addEventListener', 'removeEventListener'] as const) vi.stubGlobal(k, win[k]); vi.stubGlobal('innerWidth', 800); vi.stubGlobal('innerHeight', 400); vi.stubGlobal('document', { ...target(), activeElement: null, body: null, hidden: false });
    deck = deckOf(); keys = new KeyMouse(target() as unknown as HTMLCanvasElement, { classList: { contains: (c: string) => classes.has(c) }, querySelector: (s: string) => (s.includes('inventory') ? panel === 'inventory' : panel === 'ask') || null } as unknown as HTMLElement, deck);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('kennt die Tasten von Browser und System', () => {
    for (const c of ['MetaLeft', 'MetaRight', 'F5', 'F11', 'F12', 'ContextMenu', 'BrowserBack', 'AudioVolumeUp', 'MediaPlayPause', 'PrintScreen']) expect(reservedKey(c), c).toBe(true);
    for (const c of ['F1', 'F4', 'KeyF', 'Delete', 'Space', 'ShiftLeft', 'Tab', 'NumpadEnter', 'Mouse3']) expect(reservedKey(c), c).toBe(false);
  });
  it('ein ruhender Mauszeiger beim Laden macht aus dem Smartphone keinen PC, eine bewegte Maus schon', () => {
    const still = { pointerType: 'mouse', movementX: 0, movementY: 0, clientX: 0, clientY: 0, buttons: 0 };
    Object.assign(deck, { device: 'touch' }); win.fire('pointermove', still); expect(deck.used).not.toHaveBeenCalled(); expect(keys.seen).toBe(false);
    win.fire('pointermove', { ...still, movementX: 3, clientX: 40 }); expect(deck.used).toHaveBeenCalledWith('mouse'); expect(keys.x).toBe(40);
  });
  it('am PC gilt schon die ruhende Maus, damit der Held in ihre Richtung schaut', () => { win.fire('pointermove', { pointerType: 'mouse', movementX: 0, movementY: 0, clientX: 90, clientY: 30, buttons: 0 }); expect(keys.seen).toBe(true); expect(keys.x).toBe(90); });
  it('nimmt eine freie Taste an und meldet eine reservierte als abgelehnt', () => {
    const got = vi.fn(); keys.captureKey(got); win.fire('keydown', { code: 'F5' }); expect(got).toHaveBeenLastCalledWith(null, 'F5'); expect(keys.capturing).toBe(false);
    keys.captureKey(got); win.fire('keydown', { code: 'Delete' }); expect(got).toHaveBeenLastCalledWith('Delete', undefined); keys.captureKey(got); win.fire('keydown', { code: 'Escape' }); expect(got).toHaveBeenLastCalledWith(null, undefined);
  });
  it('bricht mit null ab, die nächste Taste spielt wieder normal', () => {
    const got = vi.fn(); keys.captureKey(got); keys.captureKey(null); expect(got).toHaveBeenCalledTimes(1); expect(got).toHaveBeenLastCalledWith(null, undefined); expect(keys.capturing).toBe(false);
    win.fire('keydown', { code: 'KeyW' }); expect(got).toHaveBeenCalledTimes(1); expect(keys.axis()).toEqual({ x: 0, y: 1 });
  });
  it('Tab schließt nur das Inventar, sonst wandert der Fokus', () => {
    (deck as { enabled: boolean }).enabled = false; panel = 'pause'; expect(win.fire('keydown', { code: 'Tab' }).defaultPrevented).toBe(false); expect(deck.menu).not.toHaveBeenCalled();
    panel = 'inventory'; expect(win.fire('keydown', { code: 'Tab' }).defaultPrevented).toBe(true); expect(deck.menu).toHaveBeenCalledWith('inventory');
  });
  it('Enter öffnet im Spiel den Chat, in einem Fenster gehört es dem gewählten Knopf', () => {
    win.fire('keydown', { code: 'Enter' }); expect(deck.menu).toHaveBeenLastCalledWith('chat'); win.fire('keyup', { code: 'Enter' }); deck.menu.mockClear();
    (deck as { enabled: boolean }).enabled = false; panel = 'inventory'; for (const code of ['Enter', 'NumpadEnter', 'Space']) expect(win.fire('keydown', { code }).defaultPrevented, code).toBe(false); expect(deck.menu).not.toHaveBeenCalled();
    win.fire('keydown', { code: 'Escape' }); expect(deck.menu).toHaveBeenCalledWith('menu');
  });
});

describe('Finger auf der Spielfläche', () => {
  let canvas: ReturnType<typeof target>, stick: { pointer: number | null; at: [number, number, boolean]; begin(id: number, x: number, y: number, here?: boolean): void; end(): void; move(): void; shift: ReturnType<typeof vi.fn> }, s: Surface, t: number, deck: { enabled: boolean };
  const finger = (type: string, pointerId: number, clientX = 0, clientY = 0) => canvas.fire(type, { pointerId, clientX, clientY, pointerType: 'touch', timeStamp: t });
  beforeEach(() => {
    vi.stubGlobal('window', { setTimeout: () => 0 }); canvas = Object.assign(target(), { setPointerCapture() {} }); t = 1000; stick = { pointer: null, at: [0, 0, false], begin(id, x, y, here = false) { this.pointer = id; this.at = [x, y, here]; }, end() { this.pointer = null; }, move() {}, shift: vi.fn() }; deck = deckOf() as unknown as { enabled: boolean };
    s = new Surface(canvas as unknown as HTMLCanvasElement, deck as unknown as Deck, stick as unknown as Stick, () => ({ stickZone: { x: 0, y: 94, w: 383, h: 299 }, cluster: { x: 560, y: 115, w: 288, h: 278 } }) as TouchLayout);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('ein Tipp daneben nimmt dem frischen Daumen den Joystick nicht weg', () => {
    finger('pointerdown', 11, 150, 290); t += 60; finger('pointerdown', 12, 470, 200); expect(stick.pointer).toBe(11); t += 80; finger('pointerup', 12, 470, 200); expect(stick.pointer).toBe(11); expect(s.taps).toEqual([{ x: 470, y: 200, soft: false }]);
  });
  it('auch der Daumen nach dem Tipp bekommt den Joystick', () => { finger('pointerdown', 1, 470, 200); t += 60; finger('pointerdown', 2, 150, 290); expect(stick.pointer).toBe(2); });
  it('zwei Finger rechts zoomen, während der Joystick läuft', () => { finger('pointerdown', 1, 150, 290); t += 500; finger('pointerdown', 2, 420, 60); finger('pointerdown', 3, 520, 60); finger('pointermove', 3, 560, 60); expect(s.zoom).toBeLessThan(0); expect(stick.pointer).toBe(1); });
  it('eine Geste in der Joystickfläche gibt den Daumen danach wieder frei', () => {
    finger('pointerdown', 1, 120, 290); t += 40; finger('pointerdown', 2, 220, 250); expect(stick.pointer).toBeNull(); finger('pointermove', 2, 250, 230); expect(s.zoom).not.toBe(0); finger('pointerup', 2, 250, 230); expect(stick.pointer).toBe(1);
  });
  it('ein Daumen, der unter einem Fenster liegen bleibt, lenkt danach weiter, mit neuer Mitte', () => {
    finger('pointerdown', 1, 150, 290); finger('pointerdown', 2, 470, 200); deck.enabled = false; s.suspend(); expect(stick.pointer).toBeNull(); expect(s.count).toBe(1); finger('pointermove', 1, 190, 260); expect(stick.pointer).toBeNull();
    deck.enabled = true; s.resume(); expect(stick.pointer).toBe(1); expect(stick.at).toEqual([190, 260, true]); t += 40; finger('pointerup', 1, 190, 260); expect(stick.pointer).toBeNull(); expect(s.taps).toEqual([]);
  });
  it('vergisst ihn, sobald er abhebt, abbricht oder das Fenster den Blick verliert', () => {
    for (const end of [() => finger('pointerup', 1), () => finger('pointercancel', 1), () => s.lift()]) { finger('pointerdown', 1, 150, 290); s.suspend(); end(); s.resume(); expect(stick.pointer).toBeNull(); expect(s.count).toBe(0); }
  });
  it('Fenster während einer Geste: Nur der Daumen kehrt zurück', () => { finger('pointerdown', 1, 120, 290); t += 40; finger('pointerdown', 2, 220, 250); s.suspend(); expect(s.count).toBe(1); s.resume(); expect(stick.pointer).toBe(1); });
  it('nach dem Drehen setzt er erst bei der nächsten Bewegung neu an', () => { finger('pointerdown', 1, 150, 290); s.turned(); expect(stick.pointer).toBeNull(); finger('pointermove', 1, 90, 600); expect(stick.at).toEqual([90, 600, true]); });
  it('schiebt die Adressleiste das Bild, wandert die Mitte mit', () => { finger('pointerdown', 1, 150, 290); s.shifted(); finger('pointermove', 1, 151, 240); expect(stick.shift).toHaveBeenCalledWith(1, -50); finger('pointermove', 1, 160, 240); expect(stick.shift).toHaveBeenCalledTimes(1); });
  it('weit auseinander liegende Finger in der Fläche sind keine Geste', () => { finger('pointerdown', 1, 60, 300); t += 40; finger('pointerdown', 2, 370, 120); expect(stick.pointer).toBe(1); });
});

describe('Seite hält still', () => {
  const list = (o: Partial<Pan> = {}): Pan => ({ x: false, y: true, left: 0, top: 50, maxLeft: 0, maxTop: 200, ...o });
  it('lässt rollen, was in dieser Richtung etwas zu rollen hat', () => {
    expect(canPan([list()], 2, -20, true)).toBe(true); expect(canPan([list()], 20, 3, true)).toBe(false); expect(canPan([list({ x: true, maxLeft: 90 })], -20, 3, true)).toBe(true);
    expect(canPan([], 0, 20, true)).toBe(false); expect(canPan([list({ maxTop: 0, top: 0 })], 0, -20, true)).toBe(false); expect(canPan([list({ maxTop: 0 }), list()], 0, -20, true)).toBe(true);
  });
  it('am Ende eines Bereichs federt ohne `overscroll-behavior` nichts weiter', () => { const end = list({ top: 200 }), top = list({ top: 0 }); expect(canPan([end], 0, -20, false)).toBe(false); expect(canPan([end], 0, 20, false)).toBe(true); expect(canPan([top], 0, 20, false)).toBe(false); expect(canPan([end], 0, -20, true)).toBe(true); });
  it('kennt die Ränder, an denen Safari blättert', () => { expect(atEdge(6, 852)).toBe(true); expect(atEdge(846, 852)).toBe(true); expect(atEdge(60, 852)).toBe(false); });
});
