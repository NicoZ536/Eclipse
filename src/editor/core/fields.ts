import type { Control } from '../ui/controls';
import type { PickItem } from '../ui/picker';
import type { Vec3 } from './scene';

/** Beschreibt ein bearbeitbares Feld. Inspektor, Projekteinstellungen, Konsole und Vergleiche zeichnen daraus dieselben Bedienelemente. */
interface Base<K extends string, T> { kind: K; /** eindeutig innerhalb des Objekts */ key: string; label: string; /** Abschnitt im Inspektor */ group?: string; hint?: string; get(): T; /** fehlt: nur lesen */ set?(v: T): void; /** Weicht der Wert vom Spiel ab, zeigt die Zeile einen Knopf zurück */ reset?: { on(): boolean; run(): void }; /** eigener Verlauf: Dann legt `set` selbst Schritte an, sonst übernimmt es der Inspektor */ own?: boolean; /** Mehrfachauswahl: haben die gewählten Objekte hier verschiedene Werte? */ mixed?(): boolean; /** Wert erst beim Loslassen setzen, ohne Vorschau beim Ziehen */ still?: boolean }
export interface NumberField extends Base<'number', number> { min?: number; max?: number; step?: number; unit?: string; /** Regler statt nur Zahl; braucht min und max */ slider?: boolean; /** Feld geleert: die Angabe entfällt, statt dass eine Zahl fehlt */ empty?(): void }
export interface TextField extends Base<'text', string> { lines?: number; placeholder?: string }
export interface BoolField extends Base<'bool', boolean> {}
export interface SelectField extends Base<'select', string> { options: readonly { value: string; label: string }[] | (() => readonly { value: string; label: string }[]) }
/** `#rrggbb` */ export interface ColorField extends Base<'color', string> {}
export interface VecField extends Base<'vec', Vec3> { step?: number; unit?: string; /** gesperrte Achsen, z. B. die Höhe von Figuren */ locked?: readonly ('x' | 'y' | 'z')[] }
/** Mehrere Kennzeichen, etwa Tags */ export interface TagsField extends Base<'tags', readonly string[]> { suggestions?: readonly string[] }
/** Verweis auf ein Objekt der Szene; nimmt es auch per Ziehen an */ export interface RefField extends Base<'ref', string | null> { accepts?(ref: string): boolean }
/** Beliebiger JSON-Wert als Baum */ export interface JsonField extends Base<'json', unknown> {}
/** Suchbare Auswahl aus einer langen Liste */ export interface PickField extends Base<'pick', string> { items(): readonly PickItem[]; empty?: string }
/** Eigenes Bedienelement; `wide` nimmt die ganze Breite */ export interface CustomField { kind: 'custom'; key: string; label: string; group?: string; hint?: string; wide?: boolean; make(): Control }
export interface ActionField { kind: 'action'; key: string; label: string; group?: string; hint?: string; danger?: boolean; enabled?(): boolean; run(): void | Promise<void> }
export type Field = NumberField | TextField | BoolField | SelectField | ColorField | VecField | TagsField | RefField | JsonField | PickField | CustomField | ActionField;
export type ValueField = Exclude<Field, ActionField | CustomField>;
