/** Kennung des Inhalts, den diese Seite spielt. Klein, denn das lädt mit dem Titel; alles Übrige kommt erst, wenn es veröffentlichten Inhalt gibt (./load). */
import { type ContentMark, MARK_ID, SUM } from '../../contracts/release';
import { PACK } from '../content/sum';

const BLOCK = new RegExp(`<script type="application/json" id="${MARK_ID}">([^<]*)</script>`);
const read = (text: string | null | undefined): ContentMark | null => { try { const m = JSON.parse(text ?? '') as ContentMark; return SUM.test(m?.sum) ? { ...m, notes: Array.isArray(m.notes) ? m.notes : [] } : null; } catch { return null; } };
/** Vermerk der laufenden Seite; null = das Spiel, wie es gebaut ist */
export const pageMark = (): ContentMark | null => (typeof document === 'undefined' ? null : read(document.getElementById(MARK_ID)?.textContent));
/** Kennung aus einer frisch geholten Startseite, leer = keiner */ export const markOf = (html: string): string => read(BLOCK.exec(html)?.[1])?.sum ?? '';

let applied: string | null = null;
/** Diese Fassung gilt jetzt im Programm; null = wieder nur das Gebaute */ export const markApplied = (sum: string | null): void => { applied = sum; };
/** Kennung der Regeln, mit denen hier gespielt wird: veröffentlichte Fassung, sonst der eingebaute Inhalt */ export const contentSum = (): string => applied ?? PACK;
/** Kennung der veröffentlichten Fassung, leer = keine */ export const releaseSum = (): string => applied ?? '';
