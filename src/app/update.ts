/**
 * Selbstaktualisierung: Erkennt, dass eine neue Fassung veröffentlicht ist, und lädt sie an einer ruhigen Stelle nach.
 * Die Kennung einer Fassung sind die Dateinamen von Programm und Gestaltung in der Startseite; sie ändern sich mit jedem Inhalt.
 */
export interface UpdateHost {
  /** Darf das Spiel jetzt neu laden, ohne jemanden zu unterbrechen? Wenn ja: Wo geht es danach weiter? */ calm(): false | 'title' | 'hub';
  /** Sichert den Spielstand; false = nicht gelungen, dann nicht neu laden */ flush(): Promise<boolean>;
  notice(text: string): void;
}
export interface UpdateEnv {
  /** Kennung der laufenden Fassung, leer = Entwicklungsserver */ current: string;
  /** Holt die veröffentlichte Startseite am Zwischenspeicher vorbei; null = nicht erreichbar */ page(): Promise<string | null>;
  /** Lädt die Dateien der neuen Fassung vor; false = noch nicht vollständig da */ preload(files: string[]): Promise<boolean>;
  reload(): void; now(): number; store: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;
}
const TRIED = 'eclipse.update.tried', RESUME = 'eclipse.update.resume', EVERY = 5 * 60e3, SOON = 30e3, GRACE = 2500;
/** Programm- und Gestaltungsdateien einer Startseite in fester Reihenfolge */
export const filesOf = (html: string) => [...new Set([...html.matchAll(/<(?:script|link)\b[^>]*?(?:src|href)="([^"]*assets\/[^"]+\.(?:js|css))"/g)].map((m) => m[1]!))].sort();
/** Kennung unabhängig davon, ob die Pfade absolut oder relativ sind */
export const versionOf = (files: string[]) => files.map((f) => f.slice(f.lastIndexOf('/') + 1)).sort().join('+');

export class Updater {
  /** gefundene neue Fassung */ private next = ''; private checkedAt = -Infinity; private busy = false; private announced = false; /** seit wann ruhig, −1 = gerade nicht */ private calmSince = -1; private stopped = false;
  constructor(private host: UpdateHost, private env: UpdateEnv) {}
  /** Regelmäßig aufrufen (etwa jede Sekunde), solange die Seite sichtbar ist. */
  async tick() {
    if (!this.env.current || this.busy || this.stopped) return; this.busy = true;
    try { if (!this.next && this.env.now() - this.checkedAt >= EVERY) await this.check(); if (this.next) await this.apply(); } finally { this.busy = false; }
  }
  /** Seite wieder sichtbar: bald nachsehen, auch wenn die übliche Wartezeit noch läuft. */
  wake() { if (this.env.now() - this.checkedAt >= SOON) this.checkedAt = -Infinity; }
  private async check() {
    this.checkedAt = this.env.now(); const html = await this.env.page(); if (!html) return; const files = filesOf(html), v = versionOf(files);
    // Hat das Neuladen diese Fassung schon einmal nicht gebracht (Zwischenspeicher), nicht in einer Schleife weiterladen.
    if (!v || v === this.env.current || this.read(TRIED) === v || !(await this.env.preload(files))) return; this.next = v;
  }
  private async apply() {
    const at = this.host.calm();
    if (!at) { this.calmSince = -1; if (!this.announced) { this.announced = true; this.host.notice('Eine neue Fassung ist da. Sie lädt von selbst, sobald du im Hauptmenü oder in der Basis bist.'); } return; }
    if (this.calmSince < 0) { this.calmSince = this.env.now(); this.host.notice('Neue Fassung wird geladen …'); return; }
    if (this.env.now() - this.calmSince < GRACE || !(await this.host.flush())) return;
    if (this.host.calm() !== at) { this.calmSince = -1; return; } // während des Speicherns aufgebrochen
    this.stopped = true; this.write(TRIED, this.next); if (at === 'hub') this.write(RESUME, '1'); this.env.reload();
  }
  private read(k: string) { try { return this.env.store?.getItem(k) ?? null; } catch { return null; } }
  private write(k: string, v: string) { try { this.env.store?.setItem(k, v); } catch { /* gesperrter Speicher: dann ohne Rückkehr in die Basis */ } }
}
/** Nach einer Aktualisierung in der Basis geht es dort weiter; gilt genau einmal. */
export function takeResume(store: UpdateEnv['store']): boolean { try { const r = store?.getItem(RESUME) === '1'; if (r) store!.removeItem(RESUME); return r; } catch { return false; } }

/** Anbindung an den Browser */
export function browserEnv(): UpdateEnv {
  const page = location.pathname + location.search; let store: Storage | null = null; try { store = sessionStorage; } catch { /* gesperrt */ }
  return {
    current: versionOf(filesOf([...document.querySelectorAll('script[src],link[rel="stylesheet"]')].map((e) => e.outerHTML).join(''))), store,
    // cache: 'reload' erneuert zugleich den Zwischenspeicher, aus dem das Neuladen die Seite nimmt
    page: async () => { try { const r = await fetch(page, { cache: 'reload' }); return r.ok ? await r.text() : null; } catch { return null; } },
    preload: async (files) => { try { return (await Promise.all(files.map(async (f) => { const r = await fetch(f); if (!r.ok) return false; await r.arrayBuffer(); return true; }))).every(Boolean); } catch { return false; } },
    reload: () => location.reload(), now: () => performance.now(),
  };
}
