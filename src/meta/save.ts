/**
 * Speichern ohne Datenverlust: Jeder Stand geht in IndexedDB und zusätzlich sofort nach localStorage (überlebt das Schließen der Seite).
 * Geladen wird der neueste unversehrte Stand; Sicherungen rücken gestaffelt nach (Minuten, Stunden, Tage).
 */
import type { ProfileSave } from '../contracts/meta';
import { newId } from './common';
import { newProfile } from './profile';
import { type Backend, type Changes, type Entries, browserBackends, memoryBackend } from './saving/backends';
import { type Head, NewerSaveError, exportText, importText, open, restoreRaw, seal } from './saving/envelope';
import { SAVE_VERSION } from '../contracts/meta';

export interface LoadReport { /** Woher der geladene Stand stammt */ source: 'new' | 'main' | 'backup' | 'repaired'; savedAt: number; issues: string[]; /** Hinweis für den Spieler, null = alles in Ordnung */ message: string | null }
export interface BackupInfo { id: string; savedAt: number; /** Kurzfassung, z. B. "Astra (Level 12)" */ summary: string }
/** Schnittstelle des Speichers; ein serverseitiger Speicher kann sie später ebenso erfüllen. */
export interface SaveStore {
  load(): Promise<ProfileSave>; save(p: ProfileSave): Promise<void>; exportText(p: ProfileSave): string; importText(t: string): ProfileSave;
  /** Ergebnis des letzten Ladens */ readonly report: LoadReport;
  /** Ältere Stände zum Wiederherstellen */ backups(): Promise<BackupInfo[]>; restore(id: string): Promise<ProfileSave>;
}

const MINUTE = 60_000, HOUR = 60 * MINUTE, DAY = 24 * HOUR, STEP = [10 * MINUTE, HOUR, DAY] as const;
const BACKUPS = ['backup1', 'backup2', 'backup3'] as const;
type Good = Extract<Head, { raw: unknown }>;
const intact = (t: string | undefined): Good | null => { const h = open(t); return h.state === 'ok' ? h : null; };

/**
 * Bestimmt alle Änderungen eines Speichervorgangs. Der bisherige Hauptstand wird nie ersatzlos überschrieben, wenn er
 * beschädigt ist (→ `broken`), aus einem anderen Fenster stammt (→ `conflict`) oder eine Sicherung fällig ist.
 */
export function planSave(now: Entries, text: string, o: { writer: string; seen: number; time: number; force?: boolean }): Changes {
  const out: Changes = { main: text }; if (now.main === undefined) return out;
  const main = intact(now.main); if (!main) return { ...out, broken: now.main };
  if (main.env.version > SAVE_VERSION) throw new NewerSaveError();
  if (main.env.writer !== o.writer && main.env.rev > o.seen) out.conflict = now.main;
  const b = BACKUPS.map((k) => ({ text: now[k], t: intact(now[k])?.env.savedAt ?? null })), age = (a: number, c: number) => Math.abs(a - c);
  if (o.force || b[0]!.t === null || age(o.time, b[0]!.t) >= STEP[0]) {
    if (b[0]!.t !== null && (b[1]!.t === null || o.force || age(b[0]!.t, b[1]!.t) >= STEP[1])) {
      if (b[1]!.t !== null && (b[2]!.t === null || age(b[1]!.t, b[2]!.t) >= STEP[2])) out.backup3 = b[1]!.text!;
      out.backup2 = b[0]!.text!;
    }
    out.backup1 = now.main;
  }
  return out;
}

const summary = (raw: unknown): string => { const l = (raw as ProfileSave | null)?.characters; return Array.isArray(l) && l.length ? l.map((c) => `${c?.name ?? '?'} (Level ${c?.level ?? 1})`).join(', ') : 'Ohne Charakter'; };

export function createSaveStore(backends: Backend[] = browserBackends()): SaveStore {
  const stores = backends.length ? backends : [memoryBackend()], writer = newId();
  /** höchster Zählerstand beim Laden: Alles Neuere von fremder Hand stammt aus einem gleichzeitig offenen Fenster */
  let loadedRev = 0, rev = 0, force = false, report: LoadReport = { source: 'new', savedAt: 0, issues: [], message: null };

  /** Liest alle Ablagen, jede mit einem zweiten Versuch. */
  async function readAll(): Promise<{ entries: Entries[]; failed: boolean }> {
    let failed = false; const entries = await Promise.all(stores.map((s) => s.read().catch(() => s.read()).catch((e) => { console.warn(`Speicher ${s.name} nicht lesbar`, e); failed = true; return {} as Entries; })));
    return { entries, failed };
  }

  async function load(): Promise<ProfileSave> {
    const { entries, failed } = await readAll(), heads = (keys: readonly string[]) => entries.flatMap((e) => keys.filter((k) => e[k] !== undefined).map((k) => open(e[k])));
    const newest = (l: Head[], state: 'ok' | 'damaged') => (l.filter((h) => h.state === state) as Good[]).sort((a, b) => b.env.rev - a.env.rev || b.env.savedAt - a.env.savedAt);
    const mains = heads(['main']), backups = heads(BACKUPS), all = [...mains, ...backups, ...heads(['conflict'])];
    if ([...mains, ...backups].some((h) => h.state === 'ok' && h.env.version > SAVE_VERSION)) throw new NewerSaveError();
    rev = loadedRev = Math.max(0, ...newest(all, 'ok').map((h) => h.env.rev));
    const from = (l: Good[], source: LoadReport['source']) => l.map((h) => ({ h, source }));
    for (const { h, source } of [...from(newest(mains, 'ok'), 'main'), ...from(newest(backups, 'ok'), 'backup'), ...from(newest([...mains, ...backups], 'damaged'), 'repaired')]) {
      try {
        const { profile, issues } = restoreRaw(h.raw, h.env.version), when = new Date(h.env.savedAt).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' });
        const message = source === 'backup' ? `Der letzte Spielstand war beschädigt. Geladen wurde die Sicherung vom ${when}.` : source === 'repaired' ? 'Dein Spielstand war beschädigt und wurde so weit wie möglich repariert.' : issues.length ? `Spielstand geprüft: ${issues.join(' ')}` : null;
        report = { source, savedAt: h.env.savedAt, issues, message }; return profile;
      } catch (e) { console.warn('Spielstand nicht verwendbar', e); }
    }
    report = { source: 'new', savedAt: 0, issues: [], message: all.length ? 'Der vorhandene Spielstand ist unlesbar. Eine Kopie bleibt erhalten.' : failed ? 'Der Speicher des Browsers antwortet nicht. Lade die Seite neu, falls dein Spielstand fehlt.' : null };
    return newProfile();
  }

  /** Je Ablage läuft höchstens ein Schreibvorgang; währenddessen zählt nur der jeweils neueste wartende Stand. */
  const lanes = stores.map((s) => {
    let running: Promise<void> | null = null, waiting: { plan: (now: Entries) => Changes; done: Promise<void> } | null = null;
    const start = (plan: (now: Entries) => Changes): Promise<void> => (running = s.commit(plan).finally(() => { running = null; }));
    return (plan: (now: Entries) => Changes): Promise<void> => {
      if (s.name === 'localstorage' || !running) return start(plan); // localStorage schreibt sofort, auch beim Verlassen der Seite
      if (waiting) { waiting.plan = plan; return waiting.done; }
      const w = { plan, done: Promise.resolve() }; w.done = running.catch(() => {}).then(() => { waiting = null; return start(w.plan); }); waiting = w; return w.done;
    };
  });
  /** Sichert den Stand in allen Ablagen; Erfolg, sobald mindestens eine ihn bestätigt. */
  let asked = backends.every((b) => b.name === 'memory');
  async function save(p: ProfileSave): Promise<void> {
    // Ab dem ersten Charakter darum bitten, dass der Browser den Speicher nicht von sich aus räumt
    if (!asked && p.characters.length) { asked = true; void globalThis.navigator?.storage?.persist?.().catch(() => false); }
    const time = Date.now(), text = seal(p, ++rev, writer, time), o = { writer, seen: loadedRev, time, force }; // sofort festhalten: das Profil ändert sich weiter
    const results = await Promise.allSettled(lanes.map((write) => write((now) => planSave(now, text, o))));
    const bad = results.flatMap((r, i) => (r.status === 'rejected' ? [{ name: stores[i]!.name, reason: r.reason as unknown }] : [])), newer = bad.find((b) => b.reason instanceof NewerSaveError);
    if (newer) throw newer.reason; if (bad.length === stores.length) throw bad[0]!.reason;
    if (o.force) force = false; for (const b of bad) console.warn(`Speicher ${b.name} nicht beschreibbar`, b.reason);
  }
  return {
    load, save, exportText, get report() { return report; },
    importText(t) { const { profile, issues } = importText(t); force = true; report = { source: 'main', savedAt: Date.now(), issues, message: issues.length ? `Spielstand geprüft: ${issues.join(' ')}` : null }; return profile; },
    async backups() {
      const seen = new Set<string>(), out: BackupInfo[] = [];
      for (const e of (await readAll()).entries) for (const k of [...BACKUPS, 'conflict']) { const h = intact(e[k]); if (!h || seen.has(h.env.checksum)) continue; seen.add(h.env.checksum); out.push({ id: h.env.checksum, savedAt: h.env.savedAt, summary: summary(h.raw) }); }
      return out.sort((a, b) => b.savedAt - a.savedAt);
    },
    async restore(id) {
      for (const e of (await readAll()).entries) for (const k of [...BACKUPS, 'conflict']) { const h = intact(e[k]); if (h?.env.checksum === id) { force = true; return restoreRaw(h.raw, h.env.version).profile; } }
      throw new Error('Diese Sicherung ist nicht mehr vorhanden.');
    },
  };
}
