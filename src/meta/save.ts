/**
 * Speichern ohne Datenverlust: Jeder Stand geht in IndexedDB und zusätzlich sofort nach localStorage (überlebt das Schließen der Seite).
 * Geladen wird der neueste unversehrte Stand; Sicherungen rücken gestaffelt nach (Minuten, Stunden, Tage).
 */
import type { ProfileSave, BackupInfo, StorageState } from '../contracts/meta';
import { newId } from './common';
import { newProfile } from './profile';
import { type Backend, type Changes, type Entries, browserBackends, memoryBackend } from './saving/backends';
import { type Envelope, type Head, NewerSaveError, exportText, importText, open, restoreRaw, seal, wrap } from './saving/envelope';
import { SAVE_VERSION } from '../contracts/meta';
import { contentSum } from './saving/compare';
import { stampFormat } from './saving/format';

export interface LoadReport { /** Woher der geladene Stand stammt */ source: 'new' | 'main' | 'backup' | 'repaired'; savedAt: number; issues: string[]; /** Hinweis für den Spieler, null = alles in Ordnung */ message: string | null; /** Kennung des Inhalts, wie er auf dem Gerät lag (vor der Prüfung); für den Abgleich mit dem Konto */ sum?: string }
export type { BackupInfo, StorageState } from '../contracts/meta';
/**
 * In einem anderen Fenster wurde weitergespielt. Nur wenn die App `onConflict` übergibt, hält das Speichern hier an, bis sie neu lädt
 * oder `takeOver()` aufruft; sonst wird wie gewohnt gespeichert und der fremde Stand als Sicherung aufgehoben.
 */
export class StaleSaveError extends Error { constructor() { super('In einem anderen Fenster wurde weitergespielt. Lade die Seite neu, um dort fortzufahren.'); this.name = 'StaleSaveError'; } }
export interface SaveOptions { onConflict?(message: string): void }
/** Schnittstelle des Speichers; ein serverseitiger Speicher kann sie später ebenso erfüllen. */
export interface SaveStore {
  load(): Promise<ProfileSave>; save(p: ProfileSave): Promise<void>; exportText(p: ProfileSave): string;
  /** `current` = laufender Stand; er wird beim nächsten Speichern gesondert gesichert, bevor der Import ihn ersetzt */ importText(t: string, current?: ProfileSave): ProfileSave;
  /** Ergebnis des letzten Ladens */ readonly report: LoadReport;
  /** Ältere Stände zum Wiederherstellen */ backups(): Promise<BackupInfo[]>; restore(id: string, current?: ProfileSave): Promise<ProfileSave>;
  /** Wie sicher der Browser den Stand aufbewahrt; die Antwort kommt kurz nach dem ersten Laden oder Speichern */ readonly storage: StorageState;
  /** Der übernommene Import wurde sofort verrechnet (offene Expedition): Auch dieser Inhalt gilt als importiert und verdrängt beim nächsten Import nicht den eigenen Stand */ adjusted(p: ProfileSave): void;
  /** Nach `onConflict`: hier weiterspielen und den fremden Stand als Sicherung behalten; nach dem nächsten Speichern wacht der Schutz wieder */ takeOver(): void;
  /** Es gibt gar keine dauerhafte Ablage: Der Stand gilt nur bis zum Schließen der Seite */ readonly volatile?: boolean;
}

const MINUTE = 60_000, HOUR = 60 * MINUTE, DAY = 24 * HOUR, STEP = [10 * MINUTE, HOUR, DAY] as const;
const BACKUPS = ['backup1', 'backup2', 'backup3'] as const;
/** Stände außerhalb der Staffelung: andere Fenster (gemeldet wird `conflict`, `conflict2` wartet, `conflictOld` ist gemeldet) und vor dem letzten Import */
const EXTRA = ['conflict', 'conflict2', 'conflictOld', 'beforeImport'] as const;
const MAIN: unique symbol = Symbol('Hauptstand');
/** Vergleichbarer Inhalt ohne Zeitstempel des Speicherns */
const content = (p: unknown): string => JSON.stringify({ ...(p as ProfileSave), updatedAt: 0 });
type Good = Extract<Head, { raw: unknown }>;
const intact = (t: string | undefined): Good | null => { const h = open(t); return h.state === 'ok' ? h : null; };
/** Kopf eines heilen Standes ohne den Inhalt */
type Label = Pick<Envelope, 'version' | 'rev' | 'savedAt' | 'writer' | 'checksum'>;
/**
 * Beim Speichern liegen in jeder Ablage dieselben Texte wie zuletzt: Hauptstand und drei Sicherungen. Jeden davon jedes Mal zu zerlegen und
 * nachzurechnen kostete mitten im Spiel mehrere Millisekunden. Gemerkt wird je ganzem Text; ein auch nur um ein Zeichen anderer wird neu geprüft.
 */
const labels = new Map<string, Label | null>(), LABELS = 12;
function note(text: string, l: Label | null): Label | null { labels.delete(text); labels.set(text, l && { version: l.version, rev: l.rev, savedAt: l.savedAt, writer: l.writer, checksum: l.checksum }); if (labels.size > LABELS) labels.delete(labels.keys().next().value!); return l; }
const label = (t: string | undefined): Label | null => { if (t === undefined) return null; const l = labels.get(t); return l !== undefined ? note(t, l) : note(t, intact(t)?.env ?? null); };

interface SaveContext {
  writer: string; /** Prüfsummen der beim Laden gelesenen Hauptstände: alles andere von fremder Hand kam danach */ known: ReadonlySet<string>; /** davon der tatsächlich geladene */ loaded?: string; /** sein Zähler: Nur höhere kamen danach */ since?: number; time: number;
  /** Stand vor einem Import, eigenes Fach; `MAIN` = der bisherige Hauptstand */ keep?: string | typeof MAIN | null;
  /** Inhalte dieser Sitzung, die aus Importen stammen: werden nicht selbst als „vorher“ abgelegt */ imported?: ReadonlySet<string>;
  /** gemeldeten Konflikt ablegen */ settled?: boolean;
  /** bei fremdem Stand anhalten */ guard?: boolean
}
/**
 * Bestimmt alle Änderungen eines Speichervorgangs. Der bisherige Hauptstand wird nie ersatzlos überschrieben, wenn er
 * beschädigt ist (→ `broken`), aus einem anderen Fenster stammt (→ `conflict`), aus der anderen Ablage abweicht (→ `conflictOld`)
 * oder eine Sicherung fällig ist.
 */
export function planSave(now: Entries, text: string, o: SaveContext): Changes {
  const out: Changes = { main: text }; if (o.keep && o.keep !== MAIN) out.beforeImport = o.keep;
  if (o.settled && now.conflict !== undefined) { out.conflictOld = now.conflict; out.conflict = now.conflict2 ?? null; if (now.conflict2 !== undefined) out.conflict2 = null; }
  if (now.main === undefined) return out;
  const main = label(now.main); if (!main) return { ...out, broken: now.main };
  if (o.keep === MAIN && !o.imported?.has(content(intact(now.main)!.raw))) out.beforeImport = now.main;
  if (main.version > SAVE_VERSION) throw new NewerSaveError();
  // Der Zähler steigt über den vorgefundenen Stand hinaus, auch wenn die Uhr zurückgestellt wurde
  if (label(text)!.rev <= main.rev) out.main = JSON.stringify({ ...JSON.parse(text) as Envelope, rev: main.rev + 1 });
  if (main.writer !== o.writer) {
    // Unbekannt, aber nicht neuer als der geladene Stand: kein anderes Fenster, sondern eine Ablage, die beim Laden schwieg oder zurückhing
    const unknown = !o.known.has(main.checksum); if (unknown && (o.since === undefined || main.rev > o.since)) {
      if (o.guard) throw new StaleSaveError();
      const waiting = o.settled ? null : label(now.conflict); if (waiting && waiting.writer !== main.writer && waiting.writer !== o.writer) out.conflict2 = now.conflict!; // drittes Fenster
      out.conflict = now.main;
    } else if (unknown || (o.loaded && main.checksum !== o.loaded)) out.conflictOld ??= now.main; // die andere Ablage hatte einen neueren Stand
  }
  const b = BACKUPS.map((k) => ({ text: now[k], t: label(now[k])?.savedAt ?? null })), age = (a: number, c: number) => Math.abs(a - c);
  if (b[0]!.t === null || age(o.time, b[0]!.t) >= STEP[0]) {
    if (b[0]!.t !== null && (b[1]!.t === null || age(b[0]!.t, b[1]!.t) >= STEP[1])) {
      if (b[1]!.t !== null && (b[2]!.t === null || age(b[1]!.t, b[2]!.t) >= STEP[2])) out.backup3 = b[1]!.text!;
      out.backup2 = b[0]!.text!;
    }
    out.backup1 = now.main;
  }
  return out;
}

const summary = (raw: unknown): string => { const l = (raw as ProfileSave | null)?.characters; return Array.isArray(l) && l.length ? l.map((c) => `${c?.name ?? '?'} (Level ${c?.level ?? 1})`).join(', ') : 'Ohne Wanderer'; };

/** `navigator.standalone` gibt es nur in Safari; `true` heißt: vom Home-Bildschirm gestartet, mit eigenem Speicher. */
const inSafariTab = (): boolean => { const n = globalThis.navigator as (Navigator & { standalone?: boolean }) | undefined; return typeof n?.standalone === 'boolean' && !n.standalone; };

export function createSaveStore(backends: Backend[] = browserBackends(), options: SaveOptions = {}): SaveStore {
  const stores = backends.length ? backends : [memoryBackend()], writer = newId();
  let known: ReadonlySet<string> = new Set(), loaded: string | undefined, since: number | undefined, rev = 0, keep: string | typeof MAIN | null = null, settled = false, guard = !!options.onConflict, report: LoadReport = { source: 'new', savedAt: 0, issues: [], message: null };

  /** Liest alle Ablagen, jede mit einem zweiten Versuch. */
  async function readAll(): Promise<{ entries: Entries[]; failed: boolean }> {
    let failed = false; const entries = await Promise.all(stores.map((s) => s.read().catch(() => s.read()).catch((e) => { console.warn(`Speicher ${s.name} nicht lesbar`, e); failed = true; return {} as Entries; })));
    return { entries, failed };
  }

  async function load(): Promise<ProfileSave> {
    if (!asked) void askPersistence(false); // schon früher gewährt?
    const { entries, failed } = await readAll(), heads = (keys: readonly string[]) => entries.flatMap((e) => keys.filter((k) => e[k] !== undefined).map((k) => open(e[k])));
    const newest = (l: Head[], state: 'ok' | 'damaged') => (l.filter((h) => h.state === state) as Good[]).sort((a, b) => b.env.rev - a.env.rev || b.env.savedAt - a.env.savedAt);
    const mains = heads(['main']), backups = heads(BACKUPS), extra = heads(EXTRA), conflict = heads(['conflict']), all = [...mains, ...backups, ...extra];
    settled = false; loaded = since = undefined; if ([...mains, ...backups].some((h) => h.state === 'ok' && h.env.version > SAVE_VERSION)) throw new NewerSaveError();
    known = new Set([...newest(mains, 'ok'), ...newest(mains, 'damaged')].map((h) => h.env.checksum)); rev = Math.max(0, ...newest(all, 'ok').map((h) => h.env.rev));
    const from = (l: Good[], source: LoadReport['source']) => l.map((h) => ({ h, source }));
    // Der neueste heile Stand gewinnt; Stände anderer Fenster zählen nur, wenn kein Hauptstand heil ist
    const good = [...from(newest(mains, 'ok'), 'main'), ...from(newest(newest(mains, 'ok').length ? backups : [...backups, ...extra], 'ok'), 'backup')].sort((a, b) => b.h.env.rev - a.h.env.rev || b.h.env.savedAt - a.h.env.savedAt);
    const candidates = [...good, ...from(newest([...mains, ...backups], 'damaged'), 'repaired')];
    for (const { h, source } of [...candidates]) {
      try {
        const { profile, issues } = restoreRaw(h.raw, h.env.version), when = new Date(h.env.savedAt).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' });
        const other = source === 'main' && newest(conflict, 'ok').find((x) => x.env.checksum !== h.env.checksum); settled = !!other;
        const message = source === 'backup' ? `Der letzte Spielstand war beschädigt. Geladen wurde die Sicherung vom ${when}.` : source === 'repaired' ? 'Dein Spielstand war beschädigt und wurde so weit wie möglich repariert.' : other ? `In einem anderen Fenster gab es einen eigenen Spielstand: ${summary(other.raw)}. Du findest ihn unter „Frühere Spielstände“.` : issues.length ? `Spielstand geprüft: ${issues.join(' ')}` : null;
        loaded = h.env.checksum; since = h.env.rev; report = { source, savedAt: h.env.savedAt, issues, message, sum: contentSum(h.raw) }; return profile;
      } catch (e) { console.warn('Spielstand nicht verwendbar', e); }
    }
    report = { source: 'new', savedAt: 0, issues: [], message: !backends.length ? 'Dieser Browser speichert nichts. Sichere deinen Spielstand in den Einstellungen unter „Spielstand“ als Datei.' : all.length ? 'Der vorhandene Spielstand ist unlesbar. Eine Kopie bleibt erhalten.' : failed ? 'Der Speicher des Browsers antwortet nicht. Lade die Seite neu, falls dein Spielstand fehlt.' : null };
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
  /** Merkt den laufenden Stand vor, bevor Import oder Wiederherstellung ihn ersetzen. Mehrere Importe nacheinander behalten den ersten. */
  function replaceBy(next: ProfileSave, current?: ProfileSave): ProfileSave {
    if (!keep) keep = !current ? MAIN : imported.has(content(current)) ? null : seal(current, rev, writer, Date.now());
    imported.add(content(next)); return next;
  }
  /** Sichert den Stand in allen Ablagen; Erfolg, sobald mindestens eine ihn bestätigt. */
  const imported = new Set<string>();
  let asked = backends.every((b) => b.name === 'memory'), persistence: StorageState['persistence'] = 'unknown';
  /** Fragt den Browser nach dauerhaftem Speicher. Fehlt die Schnittstelle oder scheitert sie, bleibt die Antwort offen. */
  async function askPersistence(request: boolean): Promise<void> {
    try { const s = globalThis.navigator?.storage, yes = request ? await s?.persist?.() : await s?.persisted?.(); if (yes) persistence = 'granted'; else if (yes === false && request) persistence = 'denied'; } catch (e) { console.warn('Dauerhafter Speicher nicht abfragbar', e); }
  }
  async function save(p: ProfileSave): Promise<void> {
    // Ab dem ersten Charakter darum bitten, dass der Browser den Speicher nicht von sich aus räumt
    if (!asked && p.characters.length) { asked = true; void askPersistence(true); }
    const time = Date.now(); rev = Math.max(rev + 1, time); // fensterübergreifend steigend
    const { text, env } = wrap(JSON.stringify(stampFormat(p)), p.version, rev, writer, time); note(text, env); const o: SaveContext = { writer, known, loaded, since, time, keep, imported, settled, guard }; // sofort festhalten: das Profil ändert sich weiter
    const plan = (now: Entries) => planSave(now, text, o), first = guard ? stores.findIndex((s) => s.name === 'localstorage') : -1;
    // Mit `onConflict` entscheidet zuerst localStorage (sofort): Hält es an, schreibt auch keine andere Ablage
    const results: PromiseSettledResult<void>[] = []; if (first >= 0) { const [r] = await Promise.allSettled([lanes[first]!(plan)]); if (r!.status === 'rejected' && r!.reason instanceof StaleSaveError) { options.onConflict?.(r!.reason.message); throw r!.reason; } results[first] = r!; }
    await Promise.all(lanes.map(async (write, i) => { if (i !== first) results[i] = (await Promise.allSettled([write(plan)]))[0]!; }));
    const bad = results.flatMap((r, i) => (r.status === 'rejected' ? [{ name: stores[i]!.name, reason: r.reason as unknown }] : [])), stop = bad.find((b) => b.reason instanceof NewerSaveError || b.reason instanceof StaleSaveError);
    if (stop) { if (stop.reason instanceof StaleSaveError) options.onConflict?.(stop.reason.message); throw stop.reason; } if (bad.length === stores.length) throw bad[0]!.reason;
    if (keep === o.keep) keep = null; settled = false; if (!bad.length) guard = !!options.onConflict; for (const b of bad) console.warn(`Speicher ${b.name} nicht beschreibbar`, b.reason);
  }
  return {
    load, save, exportText, get report() { return report; }, get storage() { return { persistence, mayExpire: inSafariTab() }; }, volatile: !backends.length,
    takeOver() { guard = false; }, adjusted(p) { imported.add(content(p)); },
    importText(t, current) { const { profile, issues } = importText(t); replaceBy(profile, current); report = { source: 'main', savedAt: Date.now(), issues, message: issues.length ? `Spielstand geprüft: ${issues.join(' ')}` : null }; return profile; },
    async backups() {
      const seen = new Set<string>(), out: BackupInfo[] = [];
      for (const e of (await readAll()).entries) for (const k of [...BACKUPS, ...EXTRA]) { const h = intact(e[k]); if (!h || seen.has(h.env.checksum)) continue; seen.add(h.env.checksum); out.push({ id: h.env.checksum, savedAt: h.env.savedAt, summary: summary(h.raw) }); }
      return out.sort((a, b) => b.savedAt - a.savedAt);
    },
    async restore(id, current) {
      for (const e of (await readAll()).entries) for (const k of [...BACKUPS, ...EXTRA]) { const h = intact(e[k]); if (h?.env.checksum === id) return replaceBy(restoreRaw(h.raw, h.env.version).profile, current); }
      throw new Error('Diese Sicherung ist nicht mehr vorhanden.');
    },
  };
}
