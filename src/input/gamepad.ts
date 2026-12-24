import { BTN } from '../contracts/sim';
import { deadzone, type Deck, type MenuAction } from './deck';

/** Belegung zum Anzeigen; `button` nach Xbox-, `ps` nach PlayStation-Beschriftung. */
export const GAMEPAD_HELP: readonly { button: string; ps: string; text: string }[] = [
  { button: 'Linker Stick', ps: 'Linker Stick', text: 'Bewegen' }, { button: 'Rechter Stick', ps: 'Rechter Stick', text: 'Zielen' },
  { button: 'X', ps: '□', text: 'Angriff' }, { button: 'Y', ps: '△', text: 'Schwerer Angriff' }, { button: 'A', ps: '×', text: 'Ausweichen' }, { button: 'B', ps: '○', text: 'Interagieren, Aufrichten' },
  { button: 'LB + X / Y / A / B', ps: 'L1 + □ / △ / × / ○', text: 'Fähigkeit 1 bis 4' }, { button: 'RB', ps: 'R1', text: 'Ultimative Fähigkeit' },
  { button: 'LT', ps: 'L2', text: 'Blocken und Parieren' }, { button: 'RT', ps: 'R2', text: 'Sprinten' },
  { button: 'Steuerkreuz hoch', ps: 'Steuerkreuz hoch', text: 'Heiltrank' }, { button: 'Steuerkreuz rechts', ps: 'Steuerkreuz rechts', text: 'Spezialgegenstand' },
  { button: 'Steuerkreuz links', ps: 'Steuerkreuz links', text: 'Ziel festlegen, halten löst' }, { button: 'Steuerkreuz runter', ps: 'Steuerkreuz runter', text: 'Stelle markieren' },
  { button: 'LB + Steuerkreuz runter', ps: 'L1 + Steuerkreuz runter', text: 'Schnellchat: halten, mit dem rechten Stick wählen' }, { button: 'LB + Steuerkreuz hoch', ps: 'L1 + Steuerkreuz hoch', text: 'Freunde' },
  { button: 'LB + rechter Stick ↑↓', ps: 'L1 + rechter Stick ↑↓', text: 'Kamera näher, weiter weg' },
  { button: 'Start', ps: 'Options', text: 'Rast' }, { button: 'Zurück', ps: 'Create', text: 'Gepäck' }, { button: 'Rechter Stick drücken', ps: 'R3', text: 'Karte' },
];

type Slot = { bit: number } | { menu: MenuAction } | 'lock' | 'ping' | 'quick';
/** Standardbelegung (Index der Gamepad-API); 4 = LB ist die Umschalttaste für Fähigkeiten. */
const PLAIN: Record<number, Slot> = {
  0: { bit: BTN.dodge }, 1: { bit: BTN.interact }, 2: { bit: BTN.attack }, 3: { bit: BTN.heavy }, 5: { bit: BTN.ult }, 6: { bit: BTN.guard }, 7: { bit: BTN.sprint },
  8: { menu: 'inventory' }, 9: { menu: 'menu' }, 11: { menu: 'map' }, 12: { bit: BTN.potion }, 13: 'ping', 14: 'lock', 15: { bit: BTN.special },
};
const SHIFTED: Record<number, Slot> = { ...PLAIN, 2: { bit: BTN.a1 }, 3: { bit: BTN.a2 }, 0: { bit: BTN.a3 }, 1: { bit: BTN.a4 }, 12: { menu: 'friends' }, 13: 'quick' };
const SHIFT = 4, TRIGGER = 0.35;

export interface PadState { axes: readonly number[]; buttons: readonly { pressed: boolean; value: number }[] }

export class PadReader {
  move = { x: 0, y: 0, len: 0 }; aim = { x: 0, y: 0, len: 0 }; /** Abstand der Kamera: LB + rechter Stick, 1 = heran */ zoom = 0;
  /** gedrückte Knöpfe mit der Aktion, die beim Drücken galt */ private active = new Map<number, Slot | null>();
  constructor(private deck: Deck) {}

  /** Je Bild. Knöpfe, die schon vor dem Freigeben gehalten wurden, bleiben bis zum Loslassen stumm. */
  read(p: PadState) {
    const d = this.deck, z = { x: 0, y: 0, len: 0 }, down = (i: number) => { const b = p.buttons[i]; return !!b && (b.pressed || b.value > TRIGGER); };
    const left = deadzone(p.axes[0] ?? 0, -(p.axes[1] ?? 0)), right = deadzone(p.axes[2] ?? 0, -(p.axes[3] ?? 0), 0.22), shift = down(SHIFT);
    if (left.len || right.len) d.used('gamepad'); this.move = d.enabled ? left : z; this.aim = d.enabled && !shift ? right : z; const choosing = this.active.get(13) === 'quick'; this.zoom = d.enabled && shift && !choosing && Math.abs(right.y) > Math.abs(right.x) ? right.y : 0; if (choosing) this.aim = z;
    for (let i = 0; i < 16; i++) {
      const on = down(i), was = this.active.has(i); if (on === was) continue;
      if (!on) { const s = this.active.get(i); this.active.delete(i); if (s === 'lock') d.lock(false); else if (s === 'quick') d.quick(false); else if (s && typeof s === 'object' && 'bit' in s) d.button(s.bit, 'pad:' + i, false); continue; }
      d.used('gamepad'); const s = choosing && i > 11 ? null : (shift ? SHIFTED : PLAIN)[i] ?? null; // solange das Rad steht, blättert das Steuerkreuz darin
      if (s && typeof s === 'object' && 'menu' in s) { this.active.set(i, s); d.menu(s.menu); continue; }
      this.active.set(i, d.enabled ? s : null); if (!d.enabled || !s) continue;
      if (s === 'lock') d.lock(true); else if (s === 'ping') d.ping(); else if (s === 'quick') d.quick(true); else if ('bit' in s) d.button(s.bit, 'pad:' + i, true);
    }
  }
  /** Beim Sperren und Freigeben: Alles gerade Gehaltene verliert seine Aktion, auch wenn es hier noch nicht gelesen wurde. */
  mute(p?: PadState | null) { p?.buttons.forEach((b, i) => { if (b.pressed || b.value > TRIGGER) this.active.set(i, null); }); for (const i of this.active.keys()) this.active.set(i, null); this.move = this.aim = { x: 0, y: 0, len: 0 }; this.zoom = 0; }
  idle() { this.active.clear(); this.move = this.aim = { x: 0, y: 0, len: 0 }; this.zoom = 0; }
}
/** Ohne Gamepad fragt höchstens alle halbe Sekunde jemand nach: Die Abfrage selbst kostet in jedem Bild messbar Zeit. Ein neues meldet der Browser. */
const ASK_MS = 500; let askAt = 0;
if (typeof addEventListener !== 'undefined') addEventListener('gamepadconnected', () => { askAt = 0; });
/** Erstes angeschlossenes Gamepad mit Standardbelegung. */
export function currentPad(): Gamepad | null {
  const now = performance.now(); if (now < askAt) return null;
  const list = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : []; for (const g of list) if (g?.connected && g.mapping === 'standard') return g; askAt = now + ASK_MS; return null;
}
