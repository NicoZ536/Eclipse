import { Bus } from './bus';

/** Vorlieben des Editors auf diesem Rechner. Sie gelten für jedes Projekt und gehen nie ins Spiel. */
export interface Prefs { /** Sekunden zwischen zwei Sicherungen auf diesem Rechner */ backup: number; /** zuletzt gespeichertes Projekt beim Start wieder öffnen */ reopen: boolean; /** Startszene des Projekts beim Öffnen starten */ autostart: boolean; /** eigene Tastenkürzel: Befehl → Kürzel, leer = keines */ keys: Record<string, string>; /** selbsttätige Stände je Projekt, die aufgehoben werden */ autoKeep: number; /** Kennung des zuletzt benutzten Projekts */ last: string; /** Startseite beim Öffnen zeigen */ welcome: boolean; /** Rundgang gesehen oder übersprungen */ toured: boolean; /** Anzeige des Spiels beim Bearbeiten und beim Spielen */ uiEdit: boolean; uiPlay: boolean }
export const DEFAULTS: Readonly<Prefs> = { backup: 20, reopen: true, autostart: true, keys: {}, autoKeep: 10, last: '', welcome: true, toured: false, uiEdit: false, uiPlay: true };
const KEY = 'eclipse-editor-vorlieben', within = (v: unknown, d: number, min: number, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : d);
export function cleanPrefs(raw: unknown): Prefs {
  const o = (typeof raw === 'object' && raw ? raw : {}) as Partial<Prefs>, keys: Record<string, string> = {}; for (const [k, v] of Object.entries(o.keys ?? {})) if (/^[a-z][\w-]*(\.[a-zA-Z][\w-]*)+$/.test(k) && typeof v === 'string' && v.length < 40) keys[k] = v;
  return { backup: within(o.backup, DEFAULTS.backup, 5, 600), reopen: o.reopen !== false, autostart: o.autostart !== false, keys, autoKeep: within(o.autoKeep, DEFAULTS.autoKeep, 0, 50), last: typeof o.last === 'string' ? o.last : '', welcome: o.welcome !== false, toured: o.toured === true, uiEdit: o.uiEdit === true, uiPlay: o.uiPlay !== false };
}
class Store {
  readonly bus = new Bus<{ change: void }>(); now: Prefs;
  constructor() { let raw: unknown = null; try { raw = JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { /* unlesbar oder gesperrt: Vorgaben */ } this.now = cleanPrefs(raw); }
  set(p: Partial<Prefs>): void { this.now = cleanPrefs({ ...this.now, ...p }); try { localStorage.setItem(KEY, JSON.stringify(this.now)); } catch { /* gilt dann nur bis zum Schließen */ } this.bus.emit('change', undefined); }
}
export const prefs = new Store();
