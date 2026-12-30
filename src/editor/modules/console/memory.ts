/** Gedächtnis der Konsole: Verlauf und Kurzbefehle, beides auf diesem Rechner. */
export interface Shortcut { /** ein Wort, ohne Punkt */ name: string; /** ein oder mehrere Befehle, je Zeile einer; `$1` … `$9`, `$*` stehen für Angaben */ text: string; /** Tastenkürzel, etwa `Ctrl+Shift+1` */ key?: string }
interface Saved { past: string[]; shortcuts: Shortcut[] }
const KEY = 'eclipse-editor-konsole', MOST = 300;
export const SHORTCUT_NAME = /^[a-zäöüß][\wäöüß-]{0,29}$/i;

export class Memory {
  past: string[] = []; shortcuts: Shortcut[] = [];
  constructor(private store: Pick<Storage, 'getItem' | 'setItem'> | null) {
    try {
      const raw = JSON.parse(store?.getItem(KEY) ?? 'null') as Partial<Saved> | null;
      this.past = (Array.isArray(raw?.past) ? raw.past : []).filter((x) => typeof x === 'string').slice(-MOST);
      this.shortcuts = readShortcuts(raw?.shortcuts);
    } catch { /* unlesbar: leer anfangen */ }
  }
  private save() { try { this.store?.setItem(KEY, JSON.stringify({ past: this.past, shortcuts: this.shortcuts } satisfies Saved)); } catch { /* Speicher voll: gilt dann bis zum Schließen */ } }
  /** Merkt eine Eingabe; dieselbe rückt nach hinten, statt doppelt zu stehen. */
  add(line: string) { const t = line.trim(); if (!t) return; this.past = [...this.past.filter((x) => x !== t), t].slice(-MOST); this.save(); }
  forget() { this.past = []; this.save(); }
  find(name: string) { return this.shortcuts.find((s) => s.name.toLowerCase() === name.toLowerCase()); }
  put(s: Shortcut, was?: string) { this.shortcuts = [...this.shortcuts.filter((x) => x.name !== was && x.name.toLowerCase() !== s.name.toLowerCase()), s].sort((a, b) => a.name.localeCompare(b.name, 'de')); this.save(); }
  drop(name: string) { this.shortcuts = this.shortcuts.filter((s) => s.name !== name); this.save(); }
}
/** Prüft fremde Kurzbefehle (Einfuhr, Speicher). */
export function readShortcuts(raw: unknown): Shortcut[] {
  return (Array.isArray(raw) ? raw : []).flatMap((s): Shortcut[] => (s && typeof s.name === 'string' && SHORTCUT_NAME.test(s.name) && typeof s.text === 'string' && s.text.trim() ? [{ name: s.name, text: s.text, ...(typeof s.key === 'string' && s.key ? { key: s.key } : {}) }] : []));
}
