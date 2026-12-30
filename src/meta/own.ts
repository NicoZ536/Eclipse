/**
 * Dauerhafte Werte der Blaupausen (`StorySave.own`). Sie reisen wie Geschichts-Merker als Ereignis `story`: `x=<Name>=<Wert als JSON>`.
 * So bucht sie allein der Browser und in der Gruppe der Spielserver, beide mit dieser Prüfung. Ohne Inhaltspaket kommt keiner davon vor.
 */
import type { ProfileSave } from '../contracts/meta';

export type OwnValue = string | number | boolean;
export type OwnValues = Record<string, OwnValue>;
/** Höchstzahl der Werte je Spielstand, Länge von Name und Text */ export const OWN_LIMITS = { count: 200, name: 40, text: 200 } as const;
const MARK = 'x=', NAME = /^[\p{L}\p{N}_ .-]{1,40}$/u, BLOCKED = ['__proto__', 'constructor', 'prototype'];

export const ownName = (n: string): boolean => NAME.test(n) && !BLOCKED.includes(n);
const ownValue = (v: unknown): v is OwnValue => typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v)) || (typeof v === 'string' && v.length <= OWN_LIMITS.text);
export const isOwnFlag = (flag: string): boolean => flag.startsWith(MARK);
/** Teil des Merkers bis zum Wert: Von zweien mit demselben gilt der spätere */ export const ownKey = (flag: string): string => flag.slice(0, flag.indexOf('=', MARK.length) + 1);
export const ownFlag = (name: string, v: OwnValue): string => `${MARK}${name}=${JSON.stringify(v)}`;
export function readOwn(flag: string): { name: string; value: OwnValue } | null {
  const i = flag.indexOf('=', MARK.length); if (!isOwnFlag(flag) || i < 0) return null;
  try { const name = flag.slice(MARK.length, i), value: unknown = JSON.parse(flag.slice(i + 1)); return ownName(name) && ownValue(value) ? { name, value } : null; } catch { return null; }
}
/** Trägt einen Wert in den Spielstand ein. Ist er voll, bleibt das Vorhandene. */
export function recordOwn(p: Pick<ProfileSave, 'story'>, flag: string): void {
  const o = readOwn(flag); if (!o) return; const own = (p.story.own ??= {}); if (!Object.hasOwn(own, o.name) && Object.keys(own).length >= OWN_LIMITS.count) return; own[o.name] = o.value;
}
/** Nur Brauchbares, für den Weg in eine Welt */
export function cleanOwn(raw: unknown): OwnValues | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined; const l = Object.entries(raw).filter(([k, v]) => ownName(k) && ownValue(v)).slice(0, OWN_LIMITS.count); return l.length ? (Object.fromEntries(l) as OwnValues) : undefined;
}
