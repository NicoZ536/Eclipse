/** Veröffentlichen im Hauptfaden: hält fest, welche Fassung gilt, liefert sie aus, lässt neue prüfen und führt jeden Wechsel in fester Reihenfolge aus. Was gespeichert ist, steht im Helfer (./store). */
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { gunzip, gzip } from 'node:zlib';
import { CONTENT_ROOT, type ContentMark, MARK_ID, PROBE_ROOT, RELEASE_LIMITS, RELEASE_TYPES, type ReleaseOverview, type ReleaseType } from '../../src/contracts/release';
import { LATEST_NOTE } from '../../src/data/patchnotes';
import { sha256 } from '../auth/password';
import type { Config } from '../config';
import { FAULT } from '../fault';
import type { Log } from '../log';
import { type Site, known, sendFile } from '../static';
import type { Thread, Threads } from '../threads';
import type { Login } from '../worker/accounts';
import type { Helper } from '../worker/jobs';
import { paths } from '../worker/paths';
import type { CheckReply } from './pruefer';
import type { Served, Verdict } from './store';

const inflate = promisify(gunzip), pack = promisify(gzip), /** so lange darf eine Prüfung dauern (ms) */ CHECK_MS = 150_000, /** Blick auf den Zeitplan (ms) */ LOOK_MS = 5000, /** so lange muss der Dienst mit einer Fassung laufen, ehe sie als verträglich gilt */ STEADY_MS = 60_000, /** Laufende Programmnummer der Neuigkeiten; vor dem ersten Eintrag einer Fassung gelesen */ PROGRAM = Math.floor(LATEST_NOTE);
const FOREVER = 'public, max-age=31536000, immutable', /** Eine Datei aus dem Inhalt darf nur sein, was sie ist: Direkt aufgerufen führt sie nichts aus und lädt nichts nach. */ INERT = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox";
/** Seite einer Fassung, fertig zum Ausliefern */ interface Page { raw: Buffer; gz: Buffer; etag: string }
interface Live extends Served { page: Page; names: Set<string> }
export interface ReleaseDeps { helper: Helper; log: Log; config: Config; site: Site; /** null: Prüfungen laufen im selben Faden, für Tests */ threads: Threads | null; now(): number; backup(kind: 'vor-inhalt'): Promise<unknown>; /** offene Hallen der Missionen */ halls(): number; /** Testfassung zu Ende: ihre Leitungen und Missionen beenden */ endProbe(sum: string): Promise<void>; /** Schritte je Gebiet in der Probe; nur Tests kürzen */ play?: number }

export class ReleaseService {
  private active: Live | null = null; private probe: Live | null = null; private lingering: { sum: string; body: Uint8Array; names: Set<string>; until: number }[] = []; private effect: ReleaseOverview['effect'] = 'on';
  private testers = new Map<number, { accountId: number; publicId: string; name: string }>(); private queue: number[] = []; private checking: { id: number; done: number; of: number } | null = null; private running: Thread | null = null; private lane: Promise<unknown> = Promise.resolve(); private timers: ReturnType<typeof setTimeout>[] = []; private stopped = false; private plan: { id: number; at: number } | null = null;
  constructor(private d: ReleaseDeps) {}

  // ------------------------------------------------------------ Was gilt
  /** Fassung für dieses Konto; Testspieler haben Nummern unter null. Leer = das gebaute Spiel */
  sumFor = (accountId: string): string => (Number(accountId) < 0 ? this.probe?.sum ?? '' : this.active?.sum ?? '');
  private get build() { return this.d.site.build; }
  /** Selbstprüfung vor dem Programm-Update: hat genau diesen Inhalt schon mit genau diesem Programm geprüft */
  private vouched(sum: string): boolean { try { const v = JSON.parse(readFileSync(paths(this.d.config.home).checked, 'utf8')) as { sum: string; build: string; good: boolean }; return v.good && v.sum === sum && v.build === this.build; } catch { return false; } }
  async start(): Promise<void> {
    const { helper, log } = this.d; if (!(await helper.relStarting())) log.error('inhalt', new Error('Der veröffentlichte Inhalt ist abgeschaltet: Der Dienst startete damit mehrmals nicht richtig. Wieder an: eclipse inhalt an')); await this.load(); if ((await helper.relStand()).probe === null) await helper.probeEnd(); // Reste eines Tests, den ein Neustart unterbrach
    for (const id of await helper.relUnfinished()) this.enqueue(id); const look = setInterval(() => void this.look().catch((e) => log.error('zeitplan', e)), LOOK_MS), steady = setTimeout(() => void helper.relSteady().catch(() => {}), STEADY_MS); look.unref(); steady.unref(); this.timers.push(look, steady);
  }
  /** Geordnet beendet; nach einem Absturz ruft das niemand */ leaving(): Promise<void> { return this.d.helper.relLeaving(); }
  stop() { this.stopped = true; for (const t of this.timers) clearInterval(t); this.running?.stop(); }
  /** Liest den Stand neu ein und setzt ihn überall durch. Passt eine Fassung nicht zu diesem Programm, läuft das Spiel ohne sie. */
  private async load(): Promise<void> {
    const { helper } = this.d, s = await helper.relStand(); this.plan = s.plan; let live: Live | null = null, effect: ReleaseOverview['effect'] = s.off ? 'off' : 'on';
    if (s.active !== null && !s.off) {
      const r = await helper.relServed(s.active); if (r.build === this.build ? r.state === 'good' : this.vouched(r.sum)) live = await this.live(r, await helper.relNotes()); else if (r.build === this.build) effect = 'unfit'; else { effect = 'checking'; this.enqueue(r.id); }
      if (live && r.build !== this.build) this.enqueue(r.id); // von der Selbstprüfung verbürgt; die eigene folgt in Ruhe
    }
    let probe: Live | null = null; if (s.probe !== null) { const r = await helper.relServed(s.probe, PROGRAM); if (r.build === this.build && r.state === 'good') probe = await this.live({ ...r, nr: r.nr || PROGRAM + 0.99 }, [{ nr: r.nr || PROGRAM + 0.99, date: new Date(this.d.now()).toISOString().slice(0, 10), lines: r.lines.length ? r.lines : ['Testfassung ohne Neuigkeiten.'] }, ...(await helper.relNotes())], await helper.probeToken()); else if (r.build !== this.build) this.enqueue(r.id); }
    this.lingering = (await helper.relLingering()).map((l) => ({ sum: l.sum, body: l.body, names: new Set(l.files), until: l.until })); await helper.relRules({ main: live?.sum ?? '', probe: probe?.sum ?? '' });
    if (live?.sum !== this.active?.sum || effect !== this.effect) this.d.log('inhalt', { fassung: s.active ?? 0, summe: live?.sum ?? '-', stand: effect }); this.active = live; this.probe = probe; this.effect = effect; if (!probe) this.testers.clear();
  }
  private async live(r: Served, notes: ContentMark['notes'], token = ''): Promise<Live> {
    const mark: ContentMark = { sum: r.sum, nr: r.nr, notes: notes.slice(0, 8), ...(token ? { probe: token, ...(r.will ? { will: r.will } : {}) } : {}) }, { html } = this.d.site, text = JSON.stringify(mark).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
    const block = `<script type="application/json" id="${MARK_ID}">${text}</script><link rel="preload" href="./${CONTENT_ROOT}${r.sum}.json" as="fetch" crossorigin>`, at = html.search(/<\/head>|<script\b/i), raw = Buffer.from(at < 0 ? html + block : html.slice(0, at) + block + html.slice(at));
    return { ...r, names: new Set(r.files), page: { raw, gz: await pack(raw), etag: createHash('sha256').update(raw).digest('base64url').slice(0, 22) } };
  }

  // ------------------------------------------------------------ Ausliefern
  /** Startseite mit Vermerk; false = es gibt nichts zu vermerken, die gewöhnliche Seite gilt */
  serveIndex(probe: boolean, req: IncomingMessage, res: ServerResponse): boolean {
    const p = (probe ? this.probe : this.active)?.page; if (!p) return false; const zip = /\bgzip\b(?!\s*;\s*q=0(?:\.0*)?(?:,|$))/.test(String(req.headers['accept-encoding'] ?? '')), b = zip ? p.gz : p.raw;
    res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.setHeader('Cache-Control', probe ? 'private, no-cache' : 'no-cache'); res.setHeader('Vary', 'Accept-Encoding'); res.setHeader('ETag', `"${p.etag}${zip ? '-gz' : ''}"`); if (known(req, p.etag)) { res.writeHead(304).end(); return true; }
    if (zip) res.setHeader('Content-Encoding', 'gzip'); res.setHeader('Content-Length', b.length); res.writeHead(200); res.end(req.method === 'HEAD' ? undefined : b); return true;
  }
  /** Inhalt und Dateien. Öffentlich ist die laufende Fassung und für einige Stunden die eben abgelöste, die offene Seiten noch spielen. Alles andere gibt es hier nicht. */
  async serveFile(name: string, probe: boolean, req: IncomingMessage, res: ServerResponse): Promise<boolean> {
    const now = this.d.now(), shown: { sum: string; body: Uint8Array; names: Set<string> }[] = [...(probe && this.probe ? [this.probe] : []), ...(this.active ? [this.active] : []), ...this.lingering.filter((l) => l.until > now)], cache = probe ? 'private, max-age=31536000, immutable' : FOREVER;
    const inert = () => { res.setHeader('Content-Security-Policy', INERT); };
    const json = /^([0-9a-f]{16})\.json$/.exec(name); if (json) {
      const f = shown.find((x) => x.sum === json[1]); if (!f) return false; const zip = /\bgzip\b/.test(String(req.headers['accept-encoding'] ?? '')), b = zip ? f.body : await inflate(f.body); inert(); res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', cache); res.setHeader('Vary', 'Accept-Encoding'); res.setHeader('ETag', `"${f.sum}"`); if (known(req, f.sum)) { res.writeHead(304).end(); return true; }
      if (zip) res.setHeader('Content-Encoding', 'gzip'); res.setHeader('Content-Length', b.byteLength); res.writeHead(200); res.end(req.method === 'HEAD' ? undefined : b); return true;
    }
    const file = /^([0-9a-f]{64})\.(\w{2,5})$/.exec(name), type = file && Object.hasOwn(RELEASE_TYPES, file[2]!) ? RELEASE_TYPES[file[2] as ReleaseType] : null; if (!file || !type || !shown.some((x) => x.names.has(name))) return false;
    const path = join(paths(this.d.config.home).files, file[1]!); if (!existsSync(path)) return false; inert(); sendFile(req, res, { path, size: statSync(path).size, type, packed: {} }, file[1]!.slice(0, 32), cache); return true;
  }

  // ------------------------------------------------------------ Prüfen
  /** Der Speicher wird für eine weitere Halle gebraucht: Die laufende Prüfung bricht ab und beginnt später von vorn. */ room = (): void => { this.yielded = !!this.running; this.running?.stop(); }; private yielded = false;
  /** Neu eingereicht */ submitted(id: number) { this.enqueue(id); }
  private enqueue(id: number) { if (this.stopped || this.queue.includes(id) || this.checking?.id === id) return; this.queue.push(id); if (!this.checking) void this.work().catch((e) => this.d.log.error('prüfung', e)); }
  private async work() {
    while (this.queue.length && !this.stopped) {
      // Prüfung und zwei Hallen zugleich passen nicht in den Speicher des Dienstes: Das Spiel geht vor.
      if (this.d.threads && this.d.halls() > 1) { await new Promise((ok) => setTimeout(ok, 3000).unref()); continue; }
      const id = this.queue.shift()!; this.yielded = false; this.checking = { id, done: 0, of: 1 };
      try {
        const job = await this.d.helper.relForCheck(id).catch(() => null); if (!job) continue; const from = performance.now(), v = await this.verdict({ ...job, play: this.d.play }); if (this.stopped) return; /* beim nächsten Start noch einmal */ if (this.yielded) { this.queue.push(id); continue; }
        const r = await this.d.helper.relChecked(id, v, this.build).catch(() => null); this.d.log('prüfung', { fassung: id, ergebnis: r?.state ?? 'fort', ms: Math.round(performance.now() - from) }); const s = await this.d.helper.relStand(); if (r && [s.active, s.probe].includes(id)) await this.serial(() => this.load());
      } finally { this.checking = null; }
    }
  }
  /** Im eigenen Faden, mit Zeit- und Speichergrenze: Fremder Inhalt kann ihn umwerfen, den Dienst nicht. */
  private async verdict(job: object): Promise<Verdict> {
    const no = (text: string): Verdict => ({ sum: '', body: null, findings: [{ level: 'error', text }], counts: {}, files: [], bytes: 0, maps: [] }); if (!this.d.threads) return (await import('./pruefer')).runCheck(job as never);
    const t = (this.running = this.d.threads.start('pruefer', job)); let late = false; const limit = setTimeout(() => { late = true; t.stop(); }, CHECK_MS);
    try {
      return await new Promise<Verdict>((ok) => { t.port.on('message', (m: CheckReply) => { if ('verdict' in m) ok(m.verdict); else if (this.checking) Object.assign(this.checking, m); }); void t.gone.then((why) => setTimeout(() => ok(no(late ? `Die Prüfung war nach ${CHECK_MS / 1000} Sekunden nicht fertig. Irgendetwas darin rechnet zu lange, meist ein Ablauf ohne Ende.` : why === 'speicher' ? 'Der Inhalt braucht mehr Arbeitsspeicher, als der Server dafür hergibt.' : 'Die Prüfung ist abgebrochen.')), 50)); });
    } finally { clearTimeout(limit); t.stop(); this.running = null; }
  }

  // ------------------------------------------------------------ Wechseln
  /** Ein Wechsel nach dem anderen */ private serial<T>(work: () => Promise<T>): Promise<T> { const r = this.lane.then(work, work); this.lane = r.catch(() => {}); return r; }
  /** Darf diese Fassung mit diesem Programm hinaus? Sonst wird sie neu geprüft. */
  private async fit(id: number) { const r = await this.d.helper.relOne(id); if (r.state === 'checking' || (r.state === 'good' && r.build !== this.build)) { this.enqueue(id); throw FAULT.says('Diese Fassung wird gerade geprüft. Versuche es gleich noch einmal.'); } if (r.state !== 'good') throw FAULT.says('Diese Fassung hat Fehler. Behebe sie im Projekt und reiche sie neu ein.'); return r; }
  private async change(who: string, id: number | null, what: () => Promise<unknown>) {
    try { await this.d.backup('vor-inhalt'); } catch (e) { const why = e instanceof Error ? e.message.split('\n')[0]! : String(e); await this.d.helper.relNote(who, 'gescheitert', id, `Sicherung: ${why}`); throw FAULT.says(`Ohne Sicherung kein Wechsel: ${why} Es bleibt alles, wie es ist.`, 503); }
    await what(); await this.load();
  }
  publish(id: number, who: string) { return this.serial(async () => { await this.fit(id); const s = await this.d.helper.relStand(); if (s.active === id && !s.off) throw FAULT.says('Diese Fassung läuft schon.'); await this.leaveProbe(id, who); await this.change(who, id, async () => { await this.d.helper.relPublish(id, who, PROGRAM); if ((await this.d.helper.relStand()).off) await this.d.helper.relPower(true, who); }); }); }
  back(who: string) { return this.serial(async () => { const s = await this.d.helper.relStand(); if (s.active === null) throw FAULT.says('Es läuft keine veröffentlichte Fassung.'); await this.change(who, s.active, () => this.d.helper.relBack(who)); }); }
  power(on: boolean, who = 'Betreiber') { return this.serial(async () => { await this.d.helper.relPower(on, who); await this.load(); return this.brief(); }); }
  async schedule(id: number, at: number, who: string) { const now = this.d.now(); if (!Number.isFinite(at) || at < now + 60_000 || at > now + RELEASE_LIMITS.days * 864e5) throw FAULT.says(`Der Zeitpunkt muss mindestens eine Minute und höchstens ${RELEASE_LIMITS.days} Tage in der Zukunft liegen.`, 400); await this.serial(async () => { await this.fit(id); await this.d.helper.relPlan(id, at, who); this.plan = { id, at }; }); }
  async unschedule(who: string) { await this.serial(async () => { await this.d.helper.relPlan(null, 0, who); this.plan = null; }); }
  /** Zeitplan. Scheitert der Wechsel, ist der Plan verbraucht: Sonst versuchte er es alle paar Sekunden wieder und legte jedes Mal eine Sicherung an. */
  private async look() {
    const p = this.plan; if (!p || p.at > this.d.now() || this.stopped) return; const r = await this.d.helper.relOne(p.id).catch(() => null); if (r && r.build !== this.build) { this.enqueue(p.id); return; } this.plan = null;
    try { await this.publish(p.id, 'Zeitplan'); } catch (e) { await this.d.helper.relPlan(null, 0, 'Zeitplan'); await this.d.helper.relNote('Zeitplan', 'gescheitert', p.id, e instanceof Error ? e.message : String(e)); this.d.log.error('zeitplan', e); }
  }

  // ------------------------------------------------------------ Testfassung
  private async leaveProbe(next: number | null, who: string) { const s = await this.d.helper.relStand(); if (s.probe === null || (next !== null && s.probe !== next)) return; await this.quitProbe(who); }
  private async quitProbe(who: string) { const sum = this.probe?.sum; this.probe = null; this.testers.clear(); if (sum) await this.d.endProbe(sum).catch((e) => this.d.log.error('testfassung', e)); await this.d.helper.relProbe(null, who); await this.d.helper.probeEnd(); await this.d.helper.relRules({ main: this.active?.sum ?? '', probe: '' }); }
  setProbe(id: number | null, who: string) { return this.serial(async () => { if (id !== null) await this.fit(id); const s = await this.d.helper.relStand(); if (id === null) { if (s.probe !== null) await this.quitProbe(who); return; } if (s.probe !== null && s.probe !== id && this.probe) await this.d.endProbe(this.probe.sum); await this.d.helper.relProbe(id, who); await this.load(); }); }
  /** Neuer Einladungslink für einen Freund. Er gilt einen Tag, für höchstens drei Leute. */
  async invite(who: string): Promise<{ url: string }> { if (!this.probe) throw FAULT.says('Schalte zuerst eine Testfassung ein.'); const code = randomBytes(18).toString('base64url'); await this.d.helper.relInvite(sha256(code)); await this.d.helper.relNote(who, 'eingeladen', this.probe.id); return { url: `${this.d.config.origins[0]}${this.d.config.base}${PROBE_ROOT}?gast=${code}` }; }
  accept(code: string, l: Login): Promise<boolean> { return /^[\w-]{24}$/.test(code) && this.probe ? this.d.helper.relAccept(sha256(code), l.accountId, l.name) : Promise.resolve(false); }
  /** Das Ebenbild dieses Kontos in der Testfassung, oder null, wenn es sie nicht spielen darf. Die Zulassung wird jedes Mal geprüft. */
  async tester(l: Login): Promise<Login | null> {
    if (!this.probe) return null; const { helper } = this.d; if (!(await helper.devIs(l.accountId)) && !(await helper.relGuests()).some((g) => g.id === l.accountId)) return null;
    let t = this.testers.get(l.accountId); if (!t) { t = await helper.probeEnter(l.accountId); if (!this.probe) return null; this.testers.set(l.accountId, t); } return { ...t, sessionId: l.sessionId };
  }
  async copySave(l: Login): Promise<boolean> { if (!this.probe || !(await this.tester(l))) throw FAULT.says('Schalte zuerst eine Testfassung ein.'); return this.d.helper.probeCopy(l.accountId); }

  // ------------------------------------------------------------ Auskunft
  async overview(): Promise<ReleaseOverview & { checking: { id: number; done: number; of: number } | null }> {
    const { helper } = this.d, [s, list, log, guests, stored] = await Promise.all([helper.relStand(), helper.relList(), helper.relLogs(), helper.relGuests(), helper.relUsed()]);
    return { active: s.active, before: s.before, effect: this.effect, probe: s.probe === null ? null : { id: s.probe, guests: guests.map((g) => g.name) }, plan: s.plan, build: this.build, list, log, stored, limits: RELEASE_LIMITS, checking: this.checking };
  }
  /** eine Zeile für `eclipse inhalt stand` */
  async brief() { const o = await this.overview(), a = o.list.find((r) => r.id === o.active); return { active: o.active, name: a?.name ?? null, since: a?.lastAt ?? 0, before: o.before, effect: o.effect, probe: o.probe?.id ?? null, plan: o.plan, stored: o.stored, log: o.log.slice(0, 5) }; }
}
