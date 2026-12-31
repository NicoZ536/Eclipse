/** Reine Regeln und Texte rund ums Konto: ohne DOM, ohne Netz, vollständig geprüft in tests/ui.account.test.ts. */
import type { AccountState, SaveChoice, SyncStatus } from '../../contracts/app';
import type { ClassId } from '../../contracts/ids';
import { LIMITS, NAME_PATTERN, type ApiErrorCode, type SaveBrief, type SaveVersion } from '../../contracts/net';
import { nbsp, playtime } from '../core/format';

export const NO_SERVER = 'Der Spielserver ist nicht erreichbar.';
const N = '\u00a0';

// ---------------------------------------------------------------- Eingaben prüfen
/** So geht der Name an den Server: ohne Rand, zusammengesetzte Umlaute (macOS fügt sie zerlegt ein). */
export const cleanName = (raw: string) => raw.normalize('NFC').trim();
export function nameProblem(raw: string): string | null {
  const n = cleanName(raw); if (!n) return 'Gib deinen Namen ein.'; if (NAME_PATTERN.test(n)) return null;
  if (!/^[A-Za-zÄÖÜäöüß]/.test(n)) return 'Der Name beginnt mit einem Buchstaben.'; if (/[^A-Za-zÄÖÜäöüß0-9_-]/.test(n)) return 'Nur Buchstaben, Ziffern, _ und - sind erlaubt.';
  return n.length < LIMITS.nameMin ? `Mindestens ${LIMITS.nameMin}${N}Zeichen.` : `Höchstens ${LIMITS.nameMax}${N}Zeichen.`;
}
const fold = (s: string) => s.normalize('NFKC').toLowerCase().replace(/ß/g, 'ss');
/** Beim Setzen eines Passworts. Häufige Passwörter erkennt erst der Server. */
export function newPasswordProblem(pw: string, name = ''): string | null {
  if (!pw) return 'Wähle ein Passwort.'; const len = pw.normalize('NFKC').length;
  if (len < LIMITS.passwordMin) return `Mindestens ${LIMITS.passwordMin}${N}Zeichen.`; if (len > LIMITS.passwordMax) return `Höchstens ${LIMITS.passwordMax}${N}Zeichen.`;
  return cleanName(name) && fold(pw) === fold(cleanName(name)) ? 'Nimm nicht deinen Namen als Passwort.' : null;
}
/** Beim Eingeben eines vorhandenen Passworts: Was nie eines gewesen sein kann, kostet keinen Versuch. */
export function passwordProblem(pw: string): string | null { const len = pw.normalize('NFKC').length; return !len ? 'Gib dein Passwort ein.' : len < LIMITS.passwordMin ? `Dein Passwort hat mindestens ${LIMITS.passwordMin}${N}Zeichen.` : len > LIMITS.passwordMax ? `Höchstens ${LIMITS.passwordMax}${N}Zeichen.` : null; }

export const CODE_CHARS = 20; const CODE_GROUPS = 4;
/** Leerzeichen, Striche und Groß/Klein zählen nicht. */
export const cleanRecovery = (raw: string) => raw.normalize('NFKC').toUpperCase().replace(/[^A-Z0-9]/g, '');
/** Vier gleich lange Gruppen; Überzähliges bleibt stehen, damit nichts still verschwindet. */
export function codeGroups(raw: string): string[] {
  const c = cleanRecovery(raw), size = Math.ceil(Math.max(CODE_CHARS, c.length) / CODE_GROUPS), out: string[] = []; for (let i = 0; i < c.length; i += size) out.push(c.slice(i, i + size)); return out;
}
export const formatRecovery = (raw: string) => codeGroups(raw).join('-');
export function recoveryProblem(raw: string): string | null {
  const n = cleanRecovery(raw).length; if (!n) return 'Gib deinen Wiederherstellungscode ein.'; if (n === CODE_CHARS) return null;
  return `Der Code hat ${CODE_CHARS}${N}Zeichen, hier ${n === 1 ? 'steht' : 'stehen'}${N}${n}.`;
}

// ---------------------------------------------------------------- Antworten des Servers
export type FormId = 'login' | 'register' | 'recover' | 'password' | 'code' | 'delete';
export type FieldId = 'name' | 'password' | 'code' | 'current' | 'next';
/** Zu welchem Feld eine Ablehnung gehört; null = betrifft den ganzen Vorgang. */
export function blamed(form: FormId, code: ApiErrorCode): FieldId | null {
  if (code === 'name_taken' || code === 'name_invalid') return form === 'register' || form === 'recover' || form === 'login' ? 'name' : null;
  if (code === 'password_weak') return form === 'password' ? 'next' : 'password';
  if (code === 'wrong_credentials') return form === 'recover' ? 'code' : form === 'password' ? 'current' : 'password';
  return null;
}
/** Restliche Wartezeit für den Knopf: „28 s“, „14:59“ */
export const waitText = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return s < 100 ? `${s}${N}s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// ---------------------------------------------------------------- Zeit
const MIN = 60_000, HOUR = 60 * MIN, midnight = (t: number) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const days = (at: number, now: number) => Math.round((midnight(now) - midnight(at)) / 864e5), clockOf = (t: number) => { const d = new Date(t); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
/** „gerade eben“, „vor 2 Minuten“, „vor 3 Stunden“, „gestern“, „vor 5 Tagen“, sonst das Datum. Uhren, die vorgehen, zählen als jetzt. */
export function ago(at: number, now: number): string {
  const d = now - at; if (d < MIN) return 'gerade eben'; const m = Math.floor(d / MIN), h = Math.floor(d / HOUR), n = days(at, now);
  if (m < 60) return `vor ${m}${N}${m === 1 ? 'Minute' : 'Minuten'}`; if (h < 12 || n === 0) return `vor ${h}${N}${h === 1 ? 'Stunde' : 'Stunden'}`;
  if (n === 1) return 'gestern'; return n < 30 ? `vor ${n}${N}Tagen` : `am ${dateOf(at)}`;
}
export const dateOf = (at: number) => { const d = new Date(at); return `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`; };
/** Zeitpunkt zum Vergleichen: „heute, 14:05“, „gestern, 9:12“, „3.12.2026, 18:40“ */
export function moment(at: number, now: number): string { const n = days(at, now); return `${n === 0 ? 'heute' : n === 1 ? 'gestern' : dateOf(at)}, ${clockOf(at)}`; }

// ---------------------------------------------------------------- Abgleich in Worten
export function syncText(s: Pick<AccountState, 'sync' | 'syncedAt'>, now: number): string {
  switch (s.sync) {
    case 'saved': return s.syncedAt ? `Gesichert, ${ago(s.syncedAt, now)}` : 'Gesichert';
    case 'pending': case 'sending': return 'Wird gesichert …';
    case 'offline': return 'Nur auf diesem Gerät. Der Server antwortet nicht.';
    case 'conflict': return 'Zwei Stände. Wähle einen aus.';
    case 'blocked': return 'Der Server nimmt diesen Stand nicht an.';
  }
}
/** Zeichen und Ton; `call` = verlangt etwas vom Spieler */
export const SYNC_SIGN: Record<SyncStatus, { glyph: string; tone: 'calm' | 'wait' | 'call' }> = {
  saved: { glyph: 'check', tone: 'calm' }, pending: { glyph: 'refresh', tone: 'wait' }, sending: { glyph: 'refresh', tone: 'wait' }, offline: { glyph: 'signal', tone: 'wait' }, conflict: { glyph: 'swap', tone: 'call' }, blocked: { glyph: 'warn', tone: 'call' },
};
/** Eine offene Entscheidung wiegt schwerer als der Abgleich, der so lange ruht. */
export const shownSync = (s: Pick<AccountState, 'sync' | 'choice'>): SyncStatus => (s.choice ? 'conflict' : s.sync);

// ---------------------------------------------------------------- Zugang auf dem Titel
export type Access = { kind: 'none' } | { kind: 'checking'; text: string } | { kind: 'signin' } | { kind: 'expired'; text: string } | { kind: 'account'; name: string; sync: SyncStatus; /** nur wenn etwas zu tun oder zu wissen ist */ note: string | null };
/** `waited` = Millisekunden seit Beginn der Prüfung; vorher bleibt die Stelle leer, damit nichts flackert. */
export const CHECK_QUIET_MS = 1000;
export function accessOf(s: AccountState, waited: number): Access {
  switch (s.status) {
    case 'checking': return waited >= CHECK_QUIET_MS ? { kind: 'checking', text: 'Konto wird geprüft …' } : { kind: 'none' };
    case 'unavailable': return { kind: 'none' };
    case 'guest': return { kind: 'signin' };
    case 'expired': return { kind: 'expired', text: 'Deine Anmeldung ist abgelaufen. Dein Spielstand liegt auf diesem Gerät.' };
    case 'active': { const sync = shownSync(s); return { kind: 'account', name: s.name ?? 'Konto', sync, note: s.choice && s.choice.kind !== 'conflict' ? 'Ein Stand wartet auf dich.' : SYNC_SIGN[sync].tone === 'call' ? syncText({ sync, syncedAt: 0 }, 0) : sync === 'offline' ? 'Nur auf diesem Gerät' : null }; }
  }
}
/** Was dem gemeinsamen Spiel im Weg steht, in der Reihenfolge, in der es gelöst wird. */
export type RoomGate = 'open' | 'wait' | 'closed' | 'signin' | 'choice';
export const roomGate = (s: AccountState): RoomGate => (s.status === 'unavailable' ? 'closed' : s.status === 'checking' ? 'wait' : s.status !== 'active' ? 'signin' : s.choice ? 'choice' : 'open');

// ---------------------------------------------------------------- Stände
export interface Brief { device: string; when: string; since: string; play: string; regions: string; heroes: { name: string; classId: ClassId; level: number }[] }
export function brief(b: SaveBrief, now: number): Brief {
  return { device: b.device ?? 'Unbekanntes Gerät', when: moment(b.savedAt, now), since: ago(b.savedAt, now), play: nbsp(playtime(b.playTime)), regions: b.regions === 1 ? `1${N}Gebiet` : `${b.regions}${N}Gebiete`, heroes: [...b.characters].sort((x, y) => y.level - x.level) };
}
/** „Nyx (Level 12), Torvald (Level 7) und 2 weitere“ */
export function heroLine(b: Pick<SaveBrief, 'characters'>, max = 2): string {
  const l = [...b.characters].sort((x, y) => y.level - x.level), rest = l.length - max; if (!l.length) return 'Ohne Wanderer';
  return l.slice(0, max).map((c) => `${c.name} (Level${N}${c.level})`).join(', ') + (rest > 0 ? ` und ${rest}${N}${rest === 1 ? 'weiterer' : 'weitere'}` : '');
}
const SOURCE: Partial<Record<SaveVersion['source'], string>> = { run: 'nach einer Expedition', conflict: 'nicht gewählter Stand', adopt: 'übernommen', resolve: 'nach einer Entscheidung', restore: 'zurückgeholt' };
export const versionNote = (v: SaveVersion, now: number) => [moment(v.savedAt, now), v.device, SOURCE[v.source]].filter(Boolean).join('\u00a0· ');

export interface ChoiceText { title: string; text: string; local: { head: string; pick: string }; server: { head: string; pick: string }; /** null = kein Aufschub */ later: string | null }
export function choiceText(kind: SaveChoice['kind']): ChoiceText {
  if (kind === 'conflict') return { title: 'Zwei Spielstände', text: `Auf zwei Geräten wurde weitergespielt. Wähle, welcher Stand gilt. Der andere bleibt 30${N}Tage erhalten.`, local: { head: 'Auf diesem Gerät', pick: 'Diesen nehmen' }, server: { head: 'In deinem Konto', pick: 'Diesen nehmen' }, later: null };
  const moved = kind === 'transfer';
  return { title: moved ? 'Stand von der alten Seite' : 'Hier liegt schon ein Stand', text: moved ? 'Soll der mitgebrachte Stand in dein Konto?' : 'Du hast hier ohne Konto gespielt. Soll der Stand in dein Konto?', local: { head: moved ? 'Von der alten Seite' : 'Auf diesem Gerät', pick: 'Übernehmen' }, server: { head: 'In deinem Konto', pick: 'Kontostand behalten' }, later: 'Später' };
}
/**
 * Erkennt dieselbe offene Entscheidung wieder: Einmal beiseitegelegt, drängt sie sich nicht erneut auf. Der örtliche Stand zählt nicht mit,
 * denn er wird währenddessen weiter gesichert; nur ein mitgebrachter (`transfer`) ist jedes Mal ein anderer.
 */
export const choiceKey = (c: SaveChoice) => [c.kind, c.server?.rev ?? '-', ...(c.kind === 'transfer' ? [c.local.savedAt, c.local.playTime] : [])].join('|');
/** Alles, was die Karten zeigen: Ändert es sich, müssen sie neu gezeichnet werden. */
export const choiceFace = (c: SaveChoice) => JSON.stringify([c.kind, c.local, c.server]);

/** Inhalt der Datei mit dem Wiederherstellungscode */
export const codeFile = (name: string, code: string, at: number) => `ROGUE DUO – ECLIPSE\nWiederherstellungscode für ${name}\n\n${formatRecovery(code)}\n\nAusgestellt am ${dateOf(at)}. Damit kannst du einmal ein neues Passwort setzen.\nWer den Code kennt, kommt in dein Konto.\n`;
export const safeFile = (name: string) => name.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9_-]/g, '');
