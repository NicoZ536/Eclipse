import type { Shape } from '../section';
import type { ActionId } from '../../contracts/meta';

/**
 * Abschnitt `controls`: Tasten, Maus, Gamepad, Fingertasten und Kamera. In Eclipse stehen hier neue Vorgaben für die vorhandenen Aktionen (`keys`), zusätzliche Aktionen und auf Wunsch
 * eine andere Kamera. Ein eigenes Spiel nimmt allein `actions` und `camera`. Tasten heißen wie `KeyboardEvent.code`, Maustasten `Mouse0` bis `Mouse4`.
 */
export interface Action {
  id: string; name: string; /** Tasten je Mitspieler an einer Tastatur */ keys: string[][]; /** Knöpfe des Gamepads (Nummer der Gamepad-API) */ pad: number[]; /** Taste für den Daumen; null = keine */ touch: { sign: string; color: string } | null;
}
export const CAMERAS = { iso: ['Schräg von oben', 'Blickt von schräg oben hinab und folgt der Figur'], top: ['Von oben', 'Senkrecht wie auf einem Spielbrett'], side: ['Von der Seite', 'Für Sprung- und Hindernisläufe'], chase: ['Hinter der Figur', 'Dreht sich mit ihr mit'], fixed: ['Fest', 'Steht an einem Ort und blickt auf eine Stelle'] } as const;
export type CameraKind = keyof typeof CAMERAS;
export interface CameraSet { kind: CameraKind; /** m */ far: number; /** Neigung in Grad, 90 = senkrecht */ pitch: number; /** Blickrichtung in Grad */ yaw: number; /** Blickwinkel in Grad */ fov: number; /** Höhe des Blickpunkts über der Figur, m */ lift: number; /** Trägheit, 0 = starr, 1 = sehr weich */ soft: number; /** so weit blickt sie voraus, m */ ahead: number; /** Zoom mit dem Mausrad: kleinstes und größtes Vielfaches */ zoom: [number, number]; /** ohne Perspektive */ flat: boolean; /** feste Kamera: Ort und Blickpunkt */ at: [number, number, number]; to: [number, number, number] }
export interface ControlsData { /** Eclipse: neue Vorgabe je vorhandener Aktion */ keys: Partial<Record<ActionId, string>>; actions: Action[]; /** null = Kamera des Spiels */ camera: CameraSet | null }

/** Aktionen des Laufens: feste Kennungen, frei belegbar */
export const MOVE_ACTIONS = ['up', 'down', 'left', 'right'] as const;
export const presetCamera = (kind: CameraKind): CameraSet => ({ kind, far: { iso: 21, top: 20, side: 15, chase: 7, fixed: 20 }[kind], pitch: { iso: 55, top: 90, side: 8, chase: 24, fixed: 45 }[kind], yaw: kind === 'iso' ? 45 : 0, fov: kind === 'chase' ? 55 : 40, lift: kind === 'chase' ? 1.4 : kind === 'side' ? 1.8 : 0.8, soft: kind === 'chase' ? 0.35 : 0.2, ahead: kind === 'side' ? 2 : 0, zoom: [0.6, 1.6], flat: false, at: [0, 14, 14], to: [0, 0, 0] });
export const presetActions = (more: readonly ('jump' | 'attack' | 'use')[] = ['use']): Action[] => {
  const a = (id: string, name: string, keys: string[][], pad: number[], touch: Action['touch'] = null): Action => ({ id, name, keys, pad, touch });
  return [a('up', 'Hoch', [['KeyW', 'ArrowUp'], ['KeyI']], [12]), a('down', 'Runter', [['KeyS', 'ArrowDown'], ['KeyK']], [13]), a('left', 'Links', [['KeyA', 'ArrowLeft'], ['KeyJ']], [14]), a('right', 'Rechts', [['KeyD', 'ArrowRight'], ['KeyL']], [15]),
    ...(more.includes('jump') ? [a('jump', 'Springen', [['Space'], ['KeyU']], [0], { sign: '↑', color: '#5e9c6e' })] : []), ...(more.includes('attack') ? [a('attack', 'Angreifen', [['Mouse0', 'KeyF'], ['KeyO']], [2], { sign: '✦', color: '#c0483a' })] : []), ...(more.includes('use') ? [a('use', 'Benutzen', [['KeyE'], ['KeyP']], [3], { sign: 'E', color: '#c09a3e' })] : []), a('pause', 'Pause', [['Escape']], [9])];
};
/** Tasten, die Browser oder Betriebssystem gehören und nie verlässlich ankommen */
export const RESERVED = /^(?:Meta|OS|Browser|Audio|Media|Launch|Volume|Fn|Power|Sleep|WakeUp|Eject)|^(?:F5|F11|F12|ContextMenu|PrintScreen|NumLock|ScrollLock|Unidentified)$/;
const CODE = /^(?:Mouse[0-4]|[A-Za-z][A-Za-z0-9]{0,24})$/;
export const goodKey = (c: unknown): c is string => typeof c === 'string' && CODE.test(c) && !RESERVED.test(c);
const KEY_NAMES: Record<string, string> = { Mouse0: 'Maus links', Mouse1: 'Maus Mitte', Mouse2: 'Maus rechts', Mouse3: 'Maus 4', Mouse4: 'Maus 5', Space: 'Leertaste', ShiftLeft: 'Umschalt', ShiftRight: 'Umschalt rechts', ControlLeft: 'Strg', ControlRight: 'Strg rechts', AltLeft: 'Alt', AltRight: 'AltGr', Escape: 'Esc', Tab: 'Tab', Enter: 'Eingabe', Backspace: 'Rücktaste', Delete: 'Entf', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Comma: ',', Period: '.', Slash: '-', Minus: 'ß', Semicolon: 'Ö', Quote: 'Ä', BracketLeft: 'Ü', KeyY: 'Z', KeyZ: 'Y' };
export const keyName = (c: string): string => KEY_NAMES[c] ?? c.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Zahlenblock ');
export const PAD_NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Zurück', 'Start', 'Linker Stick', 'Rechter Stick', 'Kreuz hoch', 'Kreuz runter', 'Kreuz links', 'Kreuz rechts'] as const;

type Raw = Record<string, unknown>;
const fail = (t: string): never => { throw new Error(t); }, obj = (v: unknown, what: string): Raw => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : fail(`${what} ist unlesbar.`));
const num = (v: unknown, or: number, min: number, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : or), trio = (v: unknown, or: [number, number, number]): [number, number, number] => { const l = Array.isArray(v) ? v : or; return [0, 1, 2].map((i) => num(l[i], or[i]!, -400, 400)) as [number, number, number]; };
export function checkCamera(v: unknown): CameraSet | null {
  if (v === null || v === undefined) return null; const r = obj(v, 'Die Kamera'), kind = (typeof r.kind === 'string' && Object.hasOwn(CAMERAS, r.kind) ? r.kind : fail('Diese Kameraart gibt es nicht.')) as CameraKind, p = presetCamera(kind), z = Array.isArray(r.zoom) ? r.zoom : p.zoom, lo = num(z[0], p.zoom[0], 0.2, 1);
  return { kind, far: num(r.far, p.far, 2, 120), pitch: num(r.pitch, p.pitch, -10, 90), yaw: num(r.yaw, p.yaw, -360, 360), fov: num(r.fov, p.fov, 10, 100), lift: num(r.lift, p.lift, -5, 20), soft: num(r.soft, p.soft, 0, 1), ahead: num(r.ahead, p.ahead, 0, 20), zoom: [lo, Math.max(lo, num(z[1], p.zoom[1], 1, 5))], flat: !!r.flat, at: trio(r.at, p.at), to: trio(r.to, p.to) };
}
const KEYS: readonly ActionId[] = ['up', 'down', 'left', 'right', 'attack', 'heavy', 'guard', 'dodge', 'sprint', 'ability1', 'ability2', 'ability3', 'ability4', 'ultimate', 'interact', 'potion', 'special', 'inventory', 'character', 'map', 'menu', 'lockTarget', 'ping', 'friends', 'chat', 'quickchat'];
export const ACTION_IDS = KEYS;
export const shape: Shape<ControlsData> = {
  id: 'controls', title: 'Steuerung und Kamera', empty: () => ({ keys: {}, actions: [], camera: null }),
  check(raw) {
    const r = obj(raw, 'Die Steuerung'), keys: ControlsData['keys'] = {}; for (const [a, c] of Object.entries(obj(r.keys ?? {}, 'Die Tastenvorgaben'))) { if (!KEYS.includes(a as ActionId)) fail(`Die Aktion „${a.slice(0, 40)}“ gibt es nicht.`); if (!goodKey(c)) fail(`Die Taste für „${a}“ lässt sich nicht belegen.`); keys[a as ActionId] = c as string; }
    const l = r.actions ?? [], seen = new Set<string>(); if (!Array.isArray(l) || l.length > 40) fail('Die Liste der Aktionen ist unlesbar.');
    const actions = (l as unknown[]).map((x): Action => {
      const a = obj(x, 'Eine Aktion'), id = typeof a.id === 'string' && /^[a-z][\w-]{0,29}$/.test(a.id) && !(a.id in Object.prototype) ? a.id : fail('Eine Aktion hat keine brauchbare Kennung.'); if (seen.has(id)) fail(`Die Aktion „${id}“ gibt es doppelt.`); seen.add(id); const t = a.touch ? obj(a.touch, 'Eine Fingertaste') : null;
      return { id, name: (typeof a.name === 'string' && a.name.slice(0, 40)) || id, keys: (Array.isArray(a.keys) ? a.keys : []).slice(0, 4).map((k) => (Array.isArray(k) ? k : []).filter(goodKey).slice(0, 6)), pad: (Array.isArray(a.pad) ? a.pad : []).filter((n): n is number => Number.isInteger(n) && n >= 0 && n < 16).slice(0, 6), touch: t && { sign: typeof t.sign === 'string' ? t.sign.slice(0, 3) : '•', color: typeof t.color === 'string' && /^#[0-9a-f]{6}$/i.test(t.color) ? t.color : '#4a77bd' } };
    });
    return { keys, actions, camera: checkCamera(r.camera) };
  },
  count: (d) => Object.keys(d.keys).length + d.actions.length + (d.camera ? 1 : 0),
};
/** Tasten, die derselbe Mitspieler für zwei Aktionen benutzt */
export function clashes(actions: readonly Pick<Action, 'id' | 'name' | 'keys'>[], /** So viele spielen höchstens an diesem Gerät: Tasten weiterer Mitspieler ruhen */ players = 4): { key: string; names: string[] }[] { const by = new Map<string, string[]>(); for (const a of actions) for (const k of new Set(a.keys.slice(0, players).flat())) by.set(k, [...(by.get(k) ?? []), a.name]); return [...by].filter(([, l]) => l.length > 1).map(([key, names]) => ({ key, names })); }
