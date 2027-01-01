import type { DocHead, Docs } from './docs';
import type { Project, ProjectBody } from './project';

/**
 * Ungespeicherte Arbeit auch auf dem Server. Safari löscht den Speicher einer Seite, die sieben Tage nicht besucht wurde; die Sicherung im Browser alle paar Sekunden wäre dann fort.
 * Je Projekt gibt es dafür höchstens ein Dokument der Art „Stand“. Solange es da ist, ist etwas noch nicht gespeichert; Speichern räumt es weg. Ältere Fassungen des Projekts verdrängt es nicht.
 */
interface Open { project: string; projectName: string; auto: true; body: ProjectBody }
export const openId = (project: string): string => `offen-${project}`.slice(0, 48);
/** Abstand zweier Sicherungen auf dem Server (ms) */ export const EVERY = 120_000;

export class Rescue {
  private last = ''; private at = 0; private busy: Promise<void> | null = null; /** Projekte, von denen hier ein Stand liegt */ private held = new Set<string>(); /** einmal sagen genügt */ private told = false;
  constructor(private docs: Docs, private project: Project, private warn: (text: string) => void, private now: () => number = Date.now) {
    /* Ist gerade eine Sicherung unterwegs, räumt sie am Ende selbst auf: Löschen liefe sonst ins Leere und stünde rot in der Konsole */
    project.bus.on('state', () => { if (!project.dirty && !this.busy && this.held.has(project.id)) void this.clear(project.id); });
    /* Vor dem Ersetzen legt das Projekt einen eigenen Stand an; der hier hat dann ausgedient */ project.replacing.add(() => { if (!this.busy && this.held.has(project.id)) void this.clear(project.id); });
  }
  /** Sichert, wenn etwas offen ist und die letzte Sicherung lange genug her ist; `now` = sofort (die Seite geht gerade in den Hintergrund). */
  tick(now = false): Promise<void> {
    const { project } = this; if (!this.docs.remote || !project.dirty || this.busy || (!now && this.now() - this.at < EVERY)) return this.busy ?? Promise.resolve();
    const body = project.toJSON(), text = JSON.stringify(body), { id, name } = project; this.at = this.now(); if (text === this.last) return Promise.resolve();
    return (this.busy = (async () => {
      try { this.held.add(id); await this.docs.save(openId(id), 'snapshot', `Automatisch: ungespeichert, ${name}`.slice(0, 80), { project: id, projectName: name, auto: true, body } satisfies Open, { force: true }); this.last = text; this.told = false; }
      catch (e) { if (!this.told) { this.told = true; this.warn(`Ungespeicherte Änderungen ließen sich nicht auf dem Server sichern: ${(e as Error).message} Speichere selbst oder sichere das Projekt als Datei.`); } }
      finally { this.busy = null; if ((!project.dirty || project.id !== id) && this.held.has(id)) await this.clear(id); }
    })());
  }
  async clear(id: string): Promise<void> { this.held.delete(id); if (this.project.id === id) { this.last = ''; this.at = this.now(); } await this.docs.remove(openId(id)).catch(() => { this.held.add(id); }); }
  /** Liegt auf dem Server ungespeicherte Arbeit, die dieser Rechner nicht (mehr) hat? Die jüngste. */
  async find(): Promise<{ head: DocHead; id: string; name: string; body: ProjectBody } | null> {
    if (!this.docs.remote) return null; const all = await this.docs.list(), by = new Map(all.map((d) => [d.id, d]));
    for (const head of all.filter((d) => d.kind === 'snapshot' && d.id.startsWith('offen-'))) {
      const s = await this.docs.read<Open>(head.id); if (!s?.body?.project || !s.body.body) continue; const { project: id, projectName: name, body } = s.body, mine = by.get(id);
      /* Gespeichert oder hier schon neuer gesichert: nichts zu retten */ if (mine && mine.savedAt >= head.savedAt - 1000) { if (!mine.dirty) await this.docs.remove(head.id).catch(() => {}); continue; } this.held.add(id); /* Erst lesen: Sonst wüsste die Ablage nicht, auf welcher Fassung das Speichern danach beruht */ await this.docs.read(id).catch(() => null); return { head, id, name, body };
    } return null;
  }
  /** Was ohne Verbindung nur hier gespeichert wurde, holt der Server nach. Ergebnis: Zahl der hochgeladenen Dokumente */
  async upload(): Promise<number> { if (!this.docs.remote) return 0; let n = 0; for (const d of await this.docs.list()) { if (!d.wait || !d.dirty || d.id === this.project.id || d.id.startsWith('offen-')) continue; const x = await this.docs.read<unknown>(d.id); if (!x) continue; try { const r = await this.docs.save(d.id, d.kind, d.name, x.body); if (r.dirty) break; /* keine Verbindung */ n++; } catch { /* dort liegt Neueres oder kein Platz: Der Stand hier bleibt unberührt */ } } return n; }
}
