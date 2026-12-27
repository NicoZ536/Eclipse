import type { UiAction } from '../contracts/app';
import type { ActionId, SettingsSave } from '../contracts/meta';
import { BTN } from '../contracts/sim';

export type Device = 'mouse' | 'touch' | 'gamepad';
export type MenuAction = Exclude<UiAction, 'quickchat' | 'interact'>;
export const MENU_ACTIONS: readonly MenuAction[] = ['inventory', 'character', 'map', 'menu', 'friends', 'chat'];

/** Kampf- und Interaktionstasten mit ihrem Bit in `PlayerInput.buttons`. */
export const ACTION_BIT: Partial<Record<ActionId, number>> = {
  attack: BTN.attack, heavy: BTN.heavy, guard: BTN.guard, dodge: BTN.dodge, sprint: BTN.sprint, ability1: BTN.a1, ability2: BTN.a2, ability3: BTN.a3, ability4: BTN.a4,
  ultimate: BTN.ult, interact: BTN.interact, potion: BTN.potion, special: BTN.special,
};

/** Gemeinsame Anlaufstelle: Geräte melden hier, was der Spieler tut. */
export interface Deck {
  readonly enabled: boolean; readonly settings: SettingsSave | null;
  /** gerade geltendes Gerät */ readonly device: Device;
  /** Dieses Gerät wurde eben benutzt */ used(d: Device): void;
  /** Kampftaste gedrückt/gelöst; berücksichtigt „Umschalten statt Halten“ */ button(bit: number, source: string, down: boolean): void;
  menu(a: MenuAction): void;
  /** Schnellchat: Das Rad steht, solange die Taste gehalten wird */ quick(down: boolean): void;
  /** Zieltaste: antippen wechselt, halten löst */ lock(down: boolean): void;
  /** Markierung an einer Bildschirmposition, ohne Angabe am aktuellen Zielpunkt */ ping(px?: number, py?: number): void;
}

/** Bewegung aus dem Kameraraum (x rechts, y vorwärts) in Weltkoordinaten. Die Kamera blickt entlang (sin yaw, cos yaw). */
export const toWorld = (x: number, y: number, yaw: number) => { const c = Math.cos(yaw), s = Math.sin(yaw); return { x: s * y - c * x, z: c * y + s * x }; };

/** Runde Totzone mit weichem Anlauf bis zum Vollausschlag. */
export function deadzone(x: number, y: number, inner = 0.18, outer = 0.92): { x: number; y: number; len: number } {
  const l = Math.hypot(x, y); if (l <= inner) return { x: 0, y: 0, len: 0 };
  const k = Math.min(1, (l - inner) / (outer - inner)); return { x: (x / l) * k, y: (y / l) * k, len: k };
}
/** Tasten, die Browser oder Betriebssystem gehören: Sie lassen sich nicht belegen, weil sie nie zuverlässig ankommen. */
export const reservedKey = (code: string): boolean => /^(?:Meta|OS|Browser|Audio|Media|Launch|Volume|Fn|Power|Sleep|WakeUp|Eject)|^(?:F5|F11|F12|ContextMenu|PrintScreen|NumLock|ScrollLock|Unidentified)$/.test(code);
export const isTyping = (t: EventTarget | null) => t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement || (t instanceof HTMLInputElement && !['range', 'checkbox', 'radio', 'button'].includes(t.type));
