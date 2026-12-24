import type { AffixStat, ItemInstance, ItemSlotType } from '../../contracts/meta';
import type { DifficultyId, EquipSlot, WeaponType } from '../../contracts/ids';
import type { StatBlock } from '../../contracts/sim';
import { findBase } from '../../data/items';
import { ELEMENT_NAME } from '../icons/icon';

const nf = new Intl.NumberFormat('de-DE'), nf1 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 });
export const num = (v: number) => nf.format(Math.round(v));
export const num1 = (v: number) => nf1.format(v);
/** Kompakt für Schadenszahlen und kleine Flächen: 12.400 → 12,4k */
export const short = (v: number) => (v >= 1e6 ? nf1.format(v / 1e6) + 'M' : v >= 1e4 ? nf1.format(v / 1e3) + 'k' : String(Math.round(v)));
export const clock = (sec: number) => { const s = Math.max(0, Math.floor(sec)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${m}:${String(s % 60).padStart(2, '0')}`; };
/**
 * Einziger Helfer gegen falsche Umbrüche in Spieltexten: „30 %“, „4 s“, „4 Schläge“, „Stufe 3“ und eine einzelne Zahl am Satzende („übrig: 3.“)
 * bleiben in einer Zeile. Mehrfaches Anwenden ändert nichts.
 */
export const nbsp = (s: string): string => s.replace(/(\d) (?=%|(?:s|m|h|Min|Std|Sek)(?![\p{L}\d])|\p{Lu}\p{L})/gu, '$1\u00a0')
  .replace(/(?<![\p{L}\d])(Level|Stufe|Rang|Platz) (?=\d)/gu, '$1\u00a0').replace(/: (?=[\d.,]*\d(?:[.,;!?)]|$))/g, ':\u00a0');
export const playtime = (sec: number) => { const m = Math.floor(sec / 60); return m < 60 ? `${m} Min.` : `${Math.floor(m / 60)} Std. ${m % 60} Min.`; };

export const SLOT_NAME: Record<EquipSlot | 'ring', string> = {
  weapon: 'Waffe', offhand: 'Nebenhand', helm: 'Helm', chest: 'Brust', gloves: 'Handschuhe', legs: 'Beinschutz', boots: 'Stiefel', amulet: 'Amulett', ring: 'Ring', ring1: 'Ring I', ring2: 'Ring II',
};
export const WEAPON_NAME: Record<WeaponType, string> = {
  sword_shield: 'Schwert und Schild', hammer: 'Zweihandhammer', greatsword: 'Großschwert', daggers: 'Dolche', shortsword: 'Kurzschwert', shadowblades: 'Schattenklingen',
  staff: 'Stab', runefocus: 'Runenfokus', crystal: 'Arkaner Kristall', soulstaff: 'Seelenstab', totem: 'Beschwörungsfokus', cursedbook: 'Verfluchtes Buch',
};
export const DIFFICULTY_NAME: Record<DifficultyId, string> = { wanderer: 'Wanderer', veteran: 'Veteran', nightmare: 'Albtraum', eclipse: 'Eclipse' };
export const DIFFICULTY_TEXT: Record<DifficultyId, string> = {
  wanderer: 'Genau richtig für den ersten Besuch.', veteran: 'Gegner sind zäher und schlagen härter zu.', nightmare: 'Fehler sind teuer, dafür ist die Beute besser.', eclipse: 'Die härtesten Gegner und die beste Beute.',
};
const BASE_STAT: Record<string, string> = {
  strength: 'Stärke', dexterity: 'Geschicklichkeit', intelligence: 'Intelligenz', vitality: 'Vitalität', critChance: 'Kritische Trefferchance', critDamage: 'Kritischer Schaden', attackSpeed: 'Angriffstempo',
  moveSpeed: 'Lauftempo', armor: 'Rüstung', cdr: 'Abklingzeitverkürzung', hpRegen: 'Lebensregeneration', maxHp: 'Leben', maxEnergy: 'Energie', maxStamina: 'Ausdauer', energyRegen: 'Energieregeneration', staminaRegen: 'Ausdauerregeneration',
  healPower: 'Heilkraft', lifesteal: 'Lebensraub', resist: 'Widerstand', power: 'Kraft',
};
export const statName = (s: AffixStat | keyof StatBlock): string => (s.startsWith('elem_') ? `${ELEMENT_NAME[s.slice(5) as keyof typeof ELEMENT_NAME]}schaden` : BASE_STAT[s] ?? s);
const PERCENT = new Set(['critChance', 'critDamage', 'attackSpeed', 'moveSpeed', 'cdr', 'healPower', 'lifesteal', 'resist']);
export const isPercent = (s: string) => PERCENT.has(s) || s.startsWith('elem_');
/** Affixwerte sind Anteile (0,05 = 5 %) bei Prozentwerten, sonst absolute Zahlen. */
export const affixValue = (s: AffixStat, v: number, sign = true) => `${v < 0 ? '−' : sign ? '+' : ''}${isPercent(s) ? num1(Math.abs(v) * 100) + ' %' : num1(Math.abs(v))}`;

export const slotsFor = (t: ItemSlotType): EquipSlot[] => (t === 'ring' ? ['ring1', 'ring2'] : [t]);
/** Zeichen eines Stücks: Was eine eigene Gestalt hat, bringt sein Zeichen als `gear:<Kennung>` mit; sonst Waffen nach Waffenart, Nebenhände nach ihrer Art (o_shield, o_horn …), sonst der Platz. */
export const itemIcon = (it: Pick<ItemInstance, 'slot' | 'weapon'> & { baseId?: string }) => (it.baseId && findBase(it.baseId)?.look ? `gear:${it.baseId}` : it.slot === 'weapon' && it.weapon ? it.weapon : it.slot === 'offhand' && it.baseId ? it.baseId.replace(/_\d+$/, '') : it.slot);

/** Tastenbezeichnung für Anzeige und Belegung. */
const KEY: Record<string, string> = {
  Mouse0: 'LMT', Mouse1: 'MMT', Mouse2: 'RMT', Mouse3: 'M4', Mouse4: 'M5', Space: 'Leer', ShiftLeft: 'Umsch', ShiftRight: 'Umsch R', ControlLeft: 'Strg', ControlRight: 'Strg R', AltLeft: 'Alt', AltRight: 'AltGr', Escape: 'Esc', Tab: 'Tab', Enter: 'Enter', Backspace: 'Rück', CapsLock: 'Feststell',
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Comma: ',', Period: '.', Minus: 'ß', Slash: '-', Backquote: '^', BracketLeft: 'Ü', BracketRight: '+', Semicolon: 'Ö', Quote: 'Ä', Backslash: '#', IntlBackslash: '<', Equal: '´',
  Delete: 'Entf', Insert: 'Einfg', Home: 'Pos1', End: 'Ende', PageUp: 'Bild ↑', PageDown: 'Bild ↓', NumLock: 'Num', ScrollLock: 'Rollen', PrintScreen: 'Druck', ContextMenu: 'Menü', MetaLeft: 'Systemtaste', MetaRight: 'Systemtaste',
  NumpadAdd: 'Num +', NumpadSubtract: 'Num −', NumpadMultiply: 'Num ×', NumpadDivide: 'Num ÷', NumpadDecimal: 'Num ,', NumpadComma: 'Num ,', NumpadEqual: 'Num =', NumpadEnter: 'Num Enter',
};
/** KeyboardEvent.code beschreibt die Lage der Taste; auf deutscher Tastatur sind Z und Y vertauscht. */
export const keyLabel = (code: string | undefined): string => (!code ? '–' : KEY[code] ?? (code === 'KeyY' ? 'Z' : code === 'KeyZ' ? 'Y' : code.replace(/^Key|^Digit/, '').replace('Numpad', 'Num ')));
/** So lange steht eine Meldung (ms): kurze wie bisher, längere so lange, wie man zum Lesen braucht (rund 15 Zeichen je Sekunde und ein Augenblick zum Hinsehen) */
export const toastMs = (text: string): number => Math.min(11000, Math.max(2500, 900 + text.length * 75));
/** Ein Beiname hinter dem Komma braucht im Satz auch danach eins: „Albrecht, der Haushofmeister, ist besiegt.“ */
export const asSubject = (name: string) => (name.includes(', ') ? `${name},` : name);
