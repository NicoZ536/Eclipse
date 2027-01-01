import type { Command, Commands } from './commands';
import { mac, macChord, twinOf } from './mac';

/** Einheitliche Schreibweise: `Ctrl+Shift+Z`. Cmd auf dem Mac zählt als Ctrl. */
export function chord(e: Pick<KeyboardEvent, 'ctrlKey' | 'metaKey' | 'shiftKey' | 'altKey' | 'key' | 'code'>): string {
  const k = /^Key[A-Z]$/.test(e.code) ? e.code.slice(3) : /^Digit\d$/.test(e.code) ? e.code.slice(5) : e.key === ' ' ? 'Space' : e.key.length === 1 ? e.key.toUpperCase() : e.key;
  return [e.ctrlKey || e.metaKey ? 'Ctrl' : '', e.altKey ? 'Alt' : '', e.shiftKey ? 'Shift' : '', k].filter(Boolean).join('+');
}
/** Auf deutscher Tastatur liegt Z auf KeyY: Maßgeblich ist der Buchstabe, nicht die Lage. */
export function chordOf(e: KeyboardEvent): string { return /^[a-z]$/i.test(e.key) ? chord({ ctrlKey: e.ctrlKey, metaKey: e.metaKey, shiftKey: e.shiftKey, altKey: e.altKey, key: e.key, code: '' }) : chord(e); }
/** Kürzel, wie es auf einer deutschen Tastatur steht, am Mac mit dessen Zeichen */ export const chordText = (k: string): string => (mac ? k && macChord(k) : k.replace('Ctrl+', 'Strg+').replace('Shift+', 'Umschalt+').replace(/Delete$/, 'Entf').replace(/Escape$/, 'Esc').replace(/Space$/, 'Leertaste').replace(/Enter$/, 'Eingabe').replace(/Home$/, 'Pos1').replace(/End$/, 'Ende').replace(/PageUp$/, 'Bild↑').replace(/PageDown$/, 'Bild↓').replace(/ArrowLeft$/, '←').replace(/ArrowRight$/, '→').replace(/ArrowUp$/, '↑').replace(/ArrowDown$/, '↓'));
/** Kürzel, die der Browser selbst behält (neues Fenster, Reiter schließen …): Sie kommen im Editor nie an. */ export const kept = (k: string): boolean => /^Ctrl\+(Shift\+)?[NTW]$|^Ctrl\+(Shift\+)?(Tab|PageUp|PageDown)$|^Alt\+(F4|Tab)$/.test(k) || (mac && /^Ctrl\+(Shift\+)?([QWMH]|Space)$/.test(k));
/** Ist das diese Taste oder die, die auf einem MacBook für sie einspringt (⌫ für Entf, ⌥E für F2)? */ export const isKey = (e: KeyboardEvent, key: string): boolean => { const k = chordOf(e); return k === key || twinOf(k) === key; };
const typing = (t: EventTarget | null) => { const el = t as HTMLElement | null; return !!el?.closest && !!el.closest('input:not([type=checkbox]):not([type=range]), textarea, select, [contenteditable=true]'); };

/** Tastenkürzel für Befehle. Belegungen lassen sich in den Projekteinstellungen ändern. */
export class Keys {
  /** eigene Belegung: Befehl → Kürzel, leer = keines */ custom: Record<string, string> = {}; /** bekommt das Spiel gerade die Tasten? */ playing: () => boolean = () => false;
  /** Mac: Option schreibt Zeichen */ mac = mac;
  constructor(private commands: Commands, private failed: (e: unknown) => void) {}
  of(c: Command): string { return this.custom[c.id] ?? c.key ?? ''; }
  /** Befehle, die sich ein Kürzel teilen, sodass nur einer zum Zug kommt */
  private groups(): Command[][] { const by = new Map<string, Command[]>(); for (const c of this.commands.all) { const k = this.of(c); if (k && !c.local) by.set(k, [...(by.get(k) ?? []), c]); } return [...by.values()].filter((l) => l.length > 1); }
  /** Steht vor `l[i]` ein Befehl, der immer möglich ist, kommt `l[i]` nie an die Reihe. */
  private dead(l: Command[]): boolean { return l.some((c, i) => l.slice(0, i).some((x) => !x.when && (x.always || !c.always))); }
  /** Echte Doppelbelegungen: Ein Befehl ist mit seiner Taste nie zu erreichen, oder der Benutzer hat eine vergebene Taste gewählt. */
  clashes(): string[][] { return this.groups().filter((l) => this.dead(l) || l.some((c) => this.custom[c.id])).map((l) => l.map((c) => c.id)); }
  /** Gewollt geteilt: Je nach Fenster und Auswahl tut die Taste etwas anderes. */
  shared(): string[][] { const real = new Set(this.clashes().map((l) => l[0])); return this.groups().map((l) => l.map((c) => c.id)).filter((l) => !real.has(l[0]!)); }
  private escapes: (() => void)[] = [];
  /** Esc bricht ab, was gerade auf einen Klick wartet, auch wenn das Spielbild den Fokus hat: Dessen Tasten kommen nur hier an. In Safari bleibt er dort, denn ein Klick auf einen Knopf nimmt ihn nicht weg. Die Rückgabe meldet wieder ab. */
  onEscape(run: () => void): () => void { this.escapes.push(run); return () => { const i = this.escapes.lastIndexOf(run); if (i >= 0) this.escapes.splice(i, 1); }; }
  handle = (e: KeyboardEvent): boolean => {
    /* Ein offener Dialog hat das Wort: Dahinter soll keine Taste etwas auswählen oder löschen, das man gar nicht sieht. */ if (typeof document !== 'undefined' && document.querySelector?.('dialog:modal')) return false;
    const waits = e.key === 'Escape' ? this.escapes.at(-1) : undefined; if (waits) { waits(); return true; }
    const k = chordOf(e), plain = !/^(Ctrl|Alt)\+/.test(k) && !/^(Shift\+)?F\d+$/.test(k); /* Eine Zahl ist mit Enter fertig: Danach wählt W wieder das Werkzeug, statt im Feld zu landen. */ const done = !!(e.target as HTMLElement | null)?.matches?.('input[data-done]'), settled = done && /^(Shift\+)?[A-Z]$/.test(k); if (plain && typing(e.target) && !settled) return false;
    /* Am Mac schreibt Option Zeichen: ⌥L ist das @, ⌥5 die eckige Klammer. Im Textfeld gehört sie dem Text; ein Zahlenfeld kann damit nichts anfangen, dort gilt das Kürzel. */ if (this.mac && typing(e.target) && !(e.target as HTMLElement).matches?.('input[inputmode=decimal], input[type=number]') && /^Alt\+/.test(k) && (e.key.length === 1 || e.key === 'Dead')) return false;
    const stand = twinOf(k);
    // Fenster mit eigenen Tasten (Knotenfläche, Tabelle) nennen sie selbst, `*` heißt alle: Dort meint „Entf“ ihren Inhalt, nicht das Objekt in der Szene.
    const own = (e.target as Element | null)?.closest?.('[data-own-keys]')?.getAttribute('data-own-keys'); if (own === '*' || own?.split(' ').some((x) => x === k || x === stand)) return false;
    // In Textfeldern behalten die gewohnten Kürzel (Kopieren, Rückgängig) ihre übliche Bedeutung.
    /* Nach Enter, in einem unberührten Zahlenfeld und in einer Auswahl gilt Strg+Z der Änderung, nicht dem Text im Feld */ const calm = done || !!(e.target as HTMLElement | null)?.matches?.('select, input.num:not([data-dirty])'); if (typing(e.target) && /^Ctrl\+(Shift\+)?[ACVXZY]$/.test(k) && !(calm && /[ZY]$/.test(k))) return false;
    /* „Spielen“ heißt nur, dass das Spielbild die Tasten bekommt: In den Fenstern des Editors wirken Strg+S und Strg+Z weiter. */ const view = (e as Partial<KeyboardEvent>).view, mine = /^(Ctrl|Alt)\+/.test(k) && typeof window !== 'undefined' && (!view || view === window), busy = !mine && this.playing();
    const find = (key: string) => this.commands.listed.filter((x) => this.of(x) === key && (x.always || !busy) && (!x.when || x.when())); /* Strg+Y ist unter Windows das gewohnte Wiederholen */ let fits = find(k); if (!fits.length && k === 'Ctrl+Y') fits = find('Ctrl+Shift+Z'); if (!fits.length && stand) fits = find(stand); const c = fits.find((x) => x.local) ?? fits[0]; if (!c) return false; e.preventDefault(); e.stopPropagation(); this.commands.run(c.id).catch(this.failed); return true;
  };
  attach(w: Window): () => void { w.addEventListener('keydown', this.handle, true); return () => w.removeEventListener('keydown', this.handle, true); }
}
