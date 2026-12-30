/**
 * Adressen eingeführter Dateien (Dokumentart `asset`) für die Anwendung der Abschnitte `sounds` und `assets`.
 * Der Editor trägt Blob-Adressen ein, das eingespielte Inhaltspaket die Adressen der mitgelieferten Dateien, beides vor `Pack.set`; spätere Einträge wenden die Abschnitte von selbst neu an.
 */
export class PackFiles {
  private urls = new Map<string, string>(); private ears = new Set<(id: string) => void>();
  /** `id` ist die Kennung des Dokuments; `url` null nimmt den Eintrag zurück */
  set(id: string, url: string | null): void { if ((this.urls.get(id) ?? null) === url) return; if (url) this.urls.set(id, url); else this.urls.delete(id); for (const f of [...this.ears]) f(id); }
  get(id: string): string | undefined { return this.urls.get(id); }
  on(fn: (id: string) => void): () => void { this.ears.add(fn); return () => { this.ears.delete(fn); }; }
}
export const packFiles = new PackFiles();
