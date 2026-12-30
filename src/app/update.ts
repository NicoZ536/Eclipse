/**
 * Selbstaktualisierung: Erkennt, dass eine neue Fassung veröffentlicht ist. Im Spiel gibt es nur einen Hinweis;
 * heruntergeladen und geladen wird ausschließlich im Hauptmenü.
 * Die Kennung einer Fassung sind die Dateinamen von Programm und Gestaltung in der Startseite; sie ändern sich mit jedem Inhalt.
 */
import { memory } from './install';
import { markOf, releaseSum } from '../pack/release/mark';

export type UpdateSign = 'none' | 'available' | 'loading';
export interface UpdateHost {
  /** Der Spieler ist im Hauptmenü, ohne offenes Fenster und ohne Koop: nur hier wird geladen. */ inMenu(): boolean;
  /** Sichert den Spielstand; false = nicht gelungen, dann nicht neu laden */ flush(): Promise<boolean>;
  /** Hinweis für den Spieler; wird nur bei Änderung gerufen */ sign(s: UpdateSign): void;
}
export interface UpdateEnv {
  /** Kennung der laufenden Fassung, leer = Entwicklungsserver */ current: string;
  /** Holt die veröffentlichte Startseite am Zwischenspeicher vorbei; null = nicht erreichbar */ page(): Promise<string | null>;
  /** Lädt die Dateien der neuen Fassung vor; false = noch nicht vollständig da */ preload(files: string[]): Promise<boolean>;
  reload(): void; now(): number; wait(ms: number): Promise<void>; store: Pick<Storage, 'getItem' | 'setItem'> | null;
}
const TRIED = 'eclipse.update.tried', EVERY = 5 * 60e3, SOON = 30e3, /** so lange steht der Ladehinweis mindestens */ GRACE = 1500;
const named = (html: string, tags: RegExp) => [...new Set([...html.matchAll(tags)].map((m) => m[1]!))].sort();
/**
 * Programm und Gestaltung einer Startseite in fester Reihenfolge, daraus entsteht die Kennung. Der Name des Programms hängt an allen Teilen, die es nennt.
 * Verweise auf solche Teile (`modulepreload`) zählen nicht: Der Browser trägt beim Nachladen selbst welche in die Seite ein, die Kennung der laufenden Fassung wäre sonst nie dieselbe, und die Seite lüde sich neu.
 */
export const filesOf = (html: string) => named(html, /<(?:script|link)\b(?![^>]*\bmodulepreload\b)[^>]*?(?:src|href)="([^"]*assets\/[^"]+\.(?:js|css))"/g);
/** Alles, was die Startseite gleich lädt: vor dem Neuladen schon holen */ export const loadsOf = (html: string) => named(html, /<(?:script|link)\b[^>]*?(?:src|href)="([^"]*assets\/[^"]+\.(?:js|css))"/g);
/** Kennung unabhängig davon, ob die Pfade absolut oder relativ sind */
export const versionOf = (files: string[]) => files.map((f) => f.slice(f.lastIndexOf('/') + 1)).sort().join('+');

export class Updater {
  /** gefundene neue Fassung */ private next = ''; private files: string[] = []; private loaded = false; private checkedAt = -Infinity; private retryAt = 0; private busy = false; private stopped = false; private shown: UpdateSign = 'none';
  constructor(private host: UpdateHost, private env: UpdateEnv) {}
  /** Regelmäßig aufrufen (etwa jede Sekunde), solange die Seite sichtbar ist. */
  async tick() {
    if (!this.env.current || this.busy || this.stopped) return; this.busy = true;
    try { if (this.env.now() - this.checkedAt >= EVERY) await this.check(); if (this.next) await this.apply(); } finally { this.busy = false; }
  }
  /** Seite wieder sichtbar: bald nachsehen, auch wenn die übliche Wartezeit noch läuft. */
  wake() { if (this.env.now() - this.checkedAt >= SOON) this.checkedAt = -Infinity; }
  /** Der Dienst spricht schon eine neuere Fassung: gleich nachsehen. */
  look() { if (!this.next) this.checkedAt = -Infinity; }
  private async check() {
    this.checkedAt = this.env.now(); const html = await this.env.page(); if (!html) return; const files = filesOf(html), v = withContent(versionOf(files), markOf(html));
    // Hat das Neuladen diese Fassung schon einmal nicht gebracht (Zwischenspeicher), nicht in einer Schleife weiterladen.
    if (!v || v === this.env.current || v === this.next || this.read(TRIED) === v) return; this.next = v; this.files = loadsOf(html); this.loaded = false; this.retryAt = 0;
  }
  private async apply() {
    if (!this.host.inMenu()) return this.sign('available'); if (this.env.now() < this.retryAt) return;
    this.sign('loading'); const from = this.env.now();
    if (!this.loaded && !(this.loaded = await this.env.preload(this.files))) { this.retryAt = this.env.now() + SOON; this.checkedAt = -Infinity; return this.sign('none'); }
    await this.env.wait(Math.max(0, GRACE - (this.env.now() - from)));
    // Inzwischen losgespielt oder Stand nicht gesichert: nicht dazwischenfunken, beim nächsten Mal im Menü geht es weiter.
    if (!this.host.inMenu() || !(await this.host.flush()) || !this.host.inMenu()) { this.retryAt = this.env.now() + (this.host.inMenu() ? SOON : 0); return this.sign(this.host.inMenu() ? 'none' : 'available'); }
    this.stopped = true; this.write(TRIED, this.next); this.env.reload();
  }
  private sign(s: UpdateSign) { if (s !== this.shown) this.host.sign((this.shown = s)); }
  private read(k: string) { try { return this.env.store?.getItem(k) ?? null; } catch { return null; } }
  private write(k: string, v: string) { try { this.env.store?.setItem(k, v); } catch { /* gesperrter Speicher: Schleifenschutz entfällt, die Fassung stimmt danach trotzdem */ } }
}

/** Auch neuer veröffentlichter Inhalt ist eine neue Fassung; ohne ihn bleibt die Kennung, wie sie war. */
export const withContent = (version: string, sum: string) => (version && sum ? `${version}+${sum}` : version);
/** Kennung der laufenden Seite, leer = Entwicklungsserver. Der Spielserver bildet sie genauso aus der ausgelieferten Startseite. */
export const pageBuild = () => (typeof document === 'undefined' ? '' : (built ??= versionOf(filesOf([...document.querySelectorAll('script[src],link[rel="stylesheet"]')].map((e) => e.outerHTML).join('')))));
/** Beim ersten Fragen festgehalten: Nachgeladene Teile hängen eigene Stile an die Seite, die Kennung bliebe sonst nicht dieselbe. */ let built: string | undefined;
/** Anbindung an den Browser */
export function browserEnv(): UpdateEnv {
  const page = location.pathname + location.search; let store: Storage | null = null; try { store = sessionStorage; } catch { /* gesperrt */ }
  return {
    // Was wirklich gilt, nicht was die Seite wollte: Ließ sich der Inhalt nicht laden, holt ihn der nächste Blick nach.
    current: withContent(pageBuild(), releaseSum()), store,
    // cache: 'reload' erneuert zugleich den Zwischenspeicher, aus dem das Neuladen die Seite nimmt
    page: async () => { try { const r = await fetch(page, { cache: 'reload' }); return r.ok ? await r.text() : null; } catch { return null; } },
    preload: async (files) => { try { return (await Promise.all(files.map(async (f) => { const r = await fetch(f); if (!r.ok) return false; await r.arrayBuffer(); return true; }))).every(Boolean); } catch { return false; } },
    reload: () => { memory.carry(); location.reload(); }, now: () => performance.now(), wait: (ms) => new Promise((ok) => setTimeout(ok, ms)),
  };
}
