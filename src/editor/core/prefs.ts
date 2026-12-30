import { Bus } from './bus';

/** Kamera und Anfasser im Bild: Eingabegerät, Tempo, Empfindlichkeit, Raster. Für die Szene stehen Raster und Achsen in ihren eigenen Einstellungen. */
export interface NavPrefs { /** Wer schiebt, wer zoomt: Mausrad oder zwei Finger */ device: 'auto' | 'mouse' | 'trackpad'; /** Tempo der Kamera */ speed: number; /** Rad und Kneifen andersherum */ flip: boolean; /** Leiste und Würfel im Bild */ bar: boolean; /** Hinweis zur Kamera gesehen */ hinted: boolean; /** Anteil des Mauswegs, der beim Ziehen an Anfassern zählt */ pull: number; snap: boolean; turn: number; space: Record<'bone' | 'film' | 'shape', 'own' | 'world' | 'view'>; grid: Record<'bone' | 'film' | 'shape', number> }
export const NAV: Readonly<NavPrefs> = { device: 'auto', speed: 1, flip: false, bar: true, hinted: false, pull: 1, snap: false, turn: 15, space: { bone: 'own', film: 'world', shape: 'own' }, grid: { bone: 0.05, film: 0.25, shape: 0.1 } };

/** Vorlieben des Editors auf diesem Rechner. Sie gelten für jedes Projekt und gehen nie ins Spiel. */
export interface Prefs { /** Sekunden zwischen zwei Sicherungen auf diesem Rechner */ backup: number; /** zuletzt gespeichertes Projekt beim Start wieder öffnen */ reopen: boolean; /** Startszene des Projekts beim Öffnen starten */ autostart: boolean; /** eigene Tastenkürzel: Befehl → Kürzel, leer = keines */ keys: Record<string, string>; /** selbsttätige Stände je Projekt, die aufgehoben werden */ autoKeep: number; /** Kennung des zuletzt benutzten Projekts */ last: string; /** Startseite beim Öffnen zeigen */ welcome: boolean; /** Rundgang gesehen oder übersprungen */ toured: boolean; /** Anzeige des Spiels beim Bearbeiten und beim Spielen */ uiEdit: boolean; uiPlay: boolean; nav: NavPrefs }
export const DEFAULTS: Readonly<Prefs> = { backup: 20, reopen: true, autostart: true, keys: {}, autoKeep: 10, last: '', welcome: true, toured: false, uiEdit: false, uiPlay: true, nav: NAV };
const KEY = 'eclipse-editor-vorlieben', within = (v: unknown, d: number, min: number, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : d);
function cleanNav(raw: unknown): NavPrefs {
  const o = (typeof raw === 'object' && raw ? raw : {}) as Partial<NavPrefs>, one = <T extends string>(v: unknown, all: readonly T[], d: T) => (all.includes(v as T) ? (v as T) : d), kinds = ['bone', 'film', 'shape'] as const, each = <T>(f: (k: (typeof kinds)[number]) => T) => Object.fromEntries(kinds.map((k) => [k, f(k)])) as Record<(typeof kinds)[number], T>;
  return { device: one(o.device, ['auto', 'mouse', 'trackpad'], NAV.device), speed: within(o.speed, NAV.speed, 0.1, 4), flip: o.flip === true, bar: o.bar !== false, hinted: o.hinted === true, pull: within(o.pull, NAV.pull, 0.05, 2), snap: o.snap === true, turn: within(o.turn, NAV.turn, 0.1, 180), space: each((k) => one(o.space?.[k], ['own', 'world', 'view'], NAV.space[k])), grid: each((k) => within(o.grid?.[k], NAV.grid[k], 0.001, 100)) };
}
export function cleanPrefs(raw: unknown): Prefs {
  const o = (typeof raw === 'object' && raw ? raw : {}) as Partial<Prefs>, keys: Record<string, string> = {}; for (const [k, v] of Object.entries(o.keys ?? {})) if (/^[a-z][\w-]*(\.[a-zA-Z][\w-]*)+$/.test(k) && typeof v === 'string' && v.length < 40) keys[k] = v;
  return { backup: within(o.backup, DEFAULTS.backup, 5, 600), reopen: o.reopen !== false, autostart: o.autostart !== false, keys, autoKeep: within(o.autoKeep, DEFAULTS.autoKeep, 0, 50), last: typeof o.last === 'string' ? o.last : '', welcome: o.welcome !== false, toured: o.toured === true, uiEdit: o.uiEdit === true, uiPlay: o.uiPlay !== false, nav: cleanNav(o.nav) };
}
class Store {
  readonly bus = new Bus<{ change: void }>(); now: Prefs;
  constructor() { let raw: unknown = null; try { raw = JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { /* unlesbar oder gesperrt: Vorgaben */ } this.now = cleanPrefs(raw); }
  /** ändert nur Angaben zu Kamera und Anfassern */ nav(p: Partial<NavPrefs>): void { this.set({ nav: { ...this.now.nav, ...p } }); }
  set(p: Partial<Prefs>): void { this.now = cleanPrefs({ ...this.now, ...p }); try { localStorage.setItem(KEY, JSON.stringify(this.now)); } catch { /* gilt dann nur bis zum Schließen */ } this.bus.emit('change', undefined); }
}
export const prefs = new Store();
