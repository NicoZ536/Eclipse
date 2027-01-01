/** Was am Mac anders ist: Zeichen auf den Tasten, F-Tasten, die ohne fn den Rechner steuern, und der Rechtsklick mit ctrl. */
export const onMac = (w?: { navigator?: { platform?: string } }): boolean => /Mac|iPhone|iPad/.test(w?.navigator?.platform ?? '');
export const mac = onMac(typeof window === 'undefined' ? undefined : window);

/** Safari, nicht die anderen Browser, die sich auch so nennen */ export const SAFARI = typeof navigator !== 'undefined' && /^((?!chrome|android|crios|fxios|edg).)*safari/i.test(navigator.userAgent ?? '');

/**
 * Zweite Taste für alles, was auf einer F-Taste oder einer Taste liegt, die ein MacBook nicht hat. Sie gilt überall, auch unter Windows; angezeigt wird sie nur am Mac.
 * Die Schnellplätze haben eine, weil Safari mit Cmd und Ziffer seine Reiter wechselt.
 */
export const TWINS: Readonly<Record<string, string>> = {
  F1: 'Alt+I', 'Shift+F1': 'Alt+Shift+I', F2: 'Alt+E', 'Shift+F3': 'Alt+Shift+H', F4: 'Alt+L', 'Shift+F4': 'Alt+Shift+G', F5: 'Alt+P', F6: 'Alt+H', 'Shift+F6': 'Alt+Shift+P', 'Ctrl+F6': 'Alt+W', 'Ctrl+Shift+F6': 'Alt+Shift+W',
  'Shift+F5': 'Alt+Shift+U', F7: 'Alt+S', 'Ctrl+F7': 'Alt+Shift+S', F8: 'Alt+F', 'Shift+F8': 'Alt+Shift+R', F9: 'Alt+U', F10: 'Alt+D', F11: 'Alt+B', End: 'Alt+ArrowDown', Delete: 'Backspace', ...Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`Ctrl+${i + 1}`, `Alt+Shift+${i + 1}`])),
};
const BACK = new Map(Object.entries(TWINS).map(([a, b]) => [b, a]));
/** Wofür diese Taste einspringt, oder nichts */ export const twinOf = (k: string): string | undefined => BACK.get(k);

const NAMES: Record<string, string> = { Delete: '⌫', Backspace: '⌫', Escape: 'Esc', Space: 'Leertaste', Enter: '↩', Tab: '⇥', Home: 'fn ←', End: 'fn →', PageUp: 'fn ↑', PageDown: 'fn ↓', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' };
/** Kürzel in der Schreibweise des Mac, in der Reihenfolge seiner Menüs: ⌥⇧⌘S */
export function macChord(key: string): string {
  const l = (TWINS[key] ?? key).split(/\+(?=.)/), k = l.pop() ?? '', has = (m: string) => l.includes(m); return `${has('Alt') ? '⌥' : ''}${has('Shift') ? '⇧' : ''}${has('Ctrl') ? '⌘' : ''}${NAMES[k] ?? (/^F\d+$/.test(k) ? `fn ${k}` : k)}`;
}
const WORDS: Record<string, string> = { Strg: 'Ctrl', Ctrl: 'Ctrl', Umschalt: 'Shift', Alt: 'Alt', Entf: 'Delete', Eingabe: 'Enter', Enter: 'Enter', 'Pfeil links': 'ArrowLeft', Pos1: 'Home' };
/** Kürzel mitten in Sätzen („Strg+Z holt es zurück“, „Anhalten (F6)“) */
export function macWords(t: string): string {
  if (!/Strg|Umschalt\+|\bAlt\b|Entf\b|F\d|Pos1/.test(t)) return t;
  return t.replace(/\b(?:Strg|Umschalt|Alt)(?:\+(?:Strg|Umschalt|Alt))*\+(Pfeil links|Eingabe|Enter|Entf|Klick|F\d+|[A-Z0-9](?![\p{L}\d]))(–\d)?/gu, (all, _k, to?: string) => { const l = (to ? all.slice(0, -to.length) : all).split('+').map((x: string) => WORDS[x] ?? x); return l.at(-1) === 'Klick' ? `${macChord([...l.slice(0, -1), 'X'].join('+')).slice(0, -1)} + Klick` : macChord(l.join('+')) + (to ?? ''); })
    .replace(/\((F\d+)\)|(\b(?:mit|Drücke) )(F\d+)\b|^(F\d+)(?=[, ])/g, (_a, a?: string, w?: string, b?: string, c?: string) => (a ? `(${macChord(a)})` : `${w ?? ''}${macChord((b ?? c)!)}`))
    .replace(/\bEntf\b/g, '⌫').replace(/\bPos1\b/g, NAMES.Home!).replace(/\bStrg\b/g, '⌘').replace(/\bAlt-Taste(?: \(Mac: Wahltaste\))?/g, 'Taste ⌥ (Option)').replace(/([Mm]it )Alt\b/g, '$1⌥').replace(/(^|[ ,.] ?)Alt(?= (?:beim|und|fein|macht|geht|zieht)\b)/g, '$1⌥');
}

/**
 * ctrl und Klick ist am Mac der Rechtsklick. Safari meldet ihn als linke Taste mit ctrl und schickt danach `contextmenu`; wer auf die rechte Taste hört oder mit der linken zu ziehen beginnt, läge falsch.
 * Hier kommt er überall als rechte Taste an.
 */
export function ctrlClick(w: Window): void {
  let held = false; for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'] as const) w.addEventListener(type, (e) => {
    if (!e.isTrusted || e.pointerType !== 'mouse') return; if (type === 'pointerdown') held = e.button === 0 && e.ctrlKey && !e.metaKey; if (!held) return; if (type !== 'pointerdown' && type !== 'pointermove') held = false;
    e.stopImmediatePropagation(); const P = (w as unknown as { PointerEvent: typeof PointerEvent }).PointerEvent, { clientX, clientY, screenX, screenY, pointerId, shiftKey, altKey } = e, twin = new P(type, { bubbles: true, cancelable: true, composed: true, view: w, clientX, clientY, screenX, screenY, pointerId, pointerType: 'mouse', isPrimary: true, shiftKey, altKey, button: type === 'pointermove' ? -1 : 2, buttons: /down|move/.test(type) ? 2 : 0 });
    if (e.target && !e.target.dispatchEvent(twin)) e.preventDefault();
  }, { capture: true });
}
