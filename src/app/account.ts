import type { AccountApi, AccountResult, AccountState, SaveChoice } from '../contracts/app';
import type { ProfileSave } from '../contracts/meta';
import type { AccountInfo, RunReceipt, SaveBrief } from '../contracts/net';
import { StaleSaveError, type SaveStore } from '../meta/save';
import { briefOf, contentSum, meantFor, ownerMark } from '../meta/saving/compare';
import { saveFormat, stampFormat } from '../meta/saving/format';
import { activate } from '../meta/worlds';
import { carryGear } from '../meta/saving/gear';
import { NewerSaveError, checksum, importText, open, seal, wrap } from '../meta/saving/envelope';
import { ApiFault, type ApiClient, OFFLINE } from '../net/api';
import type { Handover } from '../contracts/social';
import type { RoomSave } from './roomSave';

/** Konto ohne Spielserver: Entwicklung und Tests. Alles Lokale funktioniert, jede Kontoaktion wird freundlich abgelehnt. */
export function noAccount(): AccountApi & RoomSave {
  const state: AccountState = { status: 'unavailable', name: null, registration: false, sync: 'offline', syncedAt: 0, choice: null };
  const no = async (): Promise<Extract<AccountResult, { ok: false }>> => ({ ok: false, code: 'offline', message: OFFLINE });
  return {
    state, register: no, login: no, recover: no, logout: no, logoutAll: no, changePassword: no, newRecoveryCode: no, deleteAccount: no,
    devices: no, choose: no, offerLocal: () => false, syncNow: no, versions: no, restoreVersion: no,
    ready: no, adoptBooked: no, catchUp: no, unseenRuns: async () => [], seenRuns: async () => {}, setRoom: () => {}, check: async () => 'offline',
  };
}

/** Was das Konto vom Spiel braucht */
export interface AccountHost {
  readonly profile: ProfileSave;
  /** Einen anderen Stand einsetzen und speichern. `quiet`: Welt und Bildschirm bleiben, wie sie sind (nach einer Abrechnung im Raum) */ useProfile(p: ProfileSave, quiet?: boolean): void;
  /** keine Welt und kein Raum offen: Der Stand darf gewechselt werden */ readonly idle: boolean;
  /** offene Änderungen aufs Gerät schreiben */ flush(): Promise<boolean>;
  /** Eine offene Welt abrechnen und verlassen, wie der Weg zum Titel */ leave?(): void;
  changed(): void; toast(text: string, tone: 'info' | 'good' | 'bad'): void;
}
export interface AccountDeps {
  api: ApiClient; /** Ablage je Besitzer; null = Gast */ stores(owner: string | null): SaveStore; forget(owner: string): Promise<void>;
  /** kleiner Speicher für Merkzettel; null = gesperrt */ local: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;
  /** Abstand zwischen zwei gewöhnlichen Übertragungen, ms */ every?: number; /** Wartezeit nach einem Fehlschlag */ retry?: number; /** im Raum gebündelt */ roomEvery?: number;
}
/**
 * Merkzettel neben der Hülle. `base`/`sum`: Fassung und Inhalt, die der Server zuletzt bestätigt hat. `local`: Inhalt, der dazu auf dem Gerät liegt.
 * Passt `local` nicht zum gefundenen Stand (anderes Fenster, abgebrochenes Schreiben), gilt die Herkunft als unbekannt und nichts wird überschrieben.
 */
interface Note { base: number; sum: string; local: string; at: number; /** Inhalte, die unterwegs waren und deren Antwort fehlt: Liegt einer davon auf dem Server, stammt er von hier */ sent?: string[]; /** Kennzeichen der Datenbank, der `base` entstammt (AccountInfo.line) */ line?: string; /** davon der Inhalt einer Fassung, die zurückgeholt werden sollte */ back?: string; /** Das Löschen des Kontos ging hinaus, die Antwort fehlt */ erased?: boolean; /** Gaststand wurde schon angeboten */ asked?: boolean }
interface Snap { readonly text: string; sum: string; full: string }
const NOTE = 'rogue-duo-eclipse-sync:', WHO = 'rogue-duo-eclipse-konto', BYE = 'rogue-duo-eclipse-abmelden', MOVE = 'rogue-duo-eclipse-umzug', LEFT = 'rogue-duo-eclipse-verwaist';
/** So viele unbestätigte Übertragungen merkt sich ein Gerät; bei einem Versuch je halbe Minute über anderthalb Stunden */ const SENT_MAX = 200;
/** wie der Server Namen vergleicht (server/auth/names.ts) */ const nameKey = (n: string) => n.trim().normalize('NFC').toLowerCase().replace(/ß/g, 'ss'); const ID = /^[\w-]{4,64}$/;
type Fail = Extract<AccountResult, { ok: false }>;
const failed = (e: unknown): Fail => (e instanceof ApiFault ? { ok: false, code: e.code, message: e.message, ...(e.retryAfter ? { retryAfter: e.retryAfter } : {}) } : (console.error('Konto', e), { ok: false, code: 'internal', message: 'Das hat nicht geklappt. Versuche es noch einmal.' }));
/** In einem anderen Fenster hat sich jemand anders angemeldet: wie eine erloschene Anmeldung behandeln */ const FOREIGN = () => new ApiFault('unauthorized', 'In einem anderen Fenster ist ein anderes Konto angemeldet. Melde dich hier neu an.');
/** Vermerkt das Konto außen auf einer fremden Hülle; ihr Inhalt samt Prüfsumme bleibt unberührt. */ const addressed = (text: string, owner: string): string => { const h = open(text); return h.state === 'broken' ? text : JSON.stringify({ ...h.env, writer: ownerMark(owner) }); };
/** Der Server nimmt diesen Stand grundsätzlich nicht an: Das darf keine Wahl versperren. */ const unfit = (e: unknown) => e instanceof ApiFault && /^save_(invalid|too_large|newer)$/.test(e.code);
const CONFLICT: Fail = { ok: false, code: 'save_conflict', message: 'Auf zwei Geräten wurde weitergespielt. Entscheide zuerst, welcher Stand gilt.' };

/**
 * Konto und Abgleich. Regeln: Gespeichert wird immer zuerst auf dem Gerät. Der Server vergibt die Fassungen; weicht seine ab und der Inhalt auch,
 * entscheidet der Spieler. Es werden nur ganze Stände bewegt, und der verdrängte bleibt immer irgendwo liegen.
 */
export class Account implements AccountApi, RoomSave {
  private s: { -readonly [K in keyof AccountState]: AccountState[K] } = { status: 'checking', name: null, registration: false, sync: 'saved', syncedAt: 0, choice: null };
  /** öffentliche Kennung des Kontos, dessen Ablage gerade gilt; null = Gast */ private owner: string | null = null; private store_: SaveStore; private host: AccountHost | null = null;
  private note: Note = { base: 0, sum: '', local: '', at: 0 }; /** Herkunft des örtlichen Stands ist belegt */ private trusted = false; /** Abgleich mit dem Server hat stattgefunden, ab jetzt darf übertragen werden */ private settled = false;
  /** zuletzt aufs Gerät geschriebener Stand; nur er wird übertragen */ private latest: Snap | null = null; private sentFull = ''; private urgent: string | null = null; private replaced = false;
  private packing: ReturnType<typeof setTimeout> | null = null; /** liegt fertig gepackt bereit */ private packed: Snap | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null; private lastSend = -Infinity; private lane: Promise<unknown> = Promise.resolve(); private busy = 0; private later: (() => Promise<void>) | null = null; private lastCheck = 0;
  /** Gaststand dieses Geräts, solange ein Konto gilt */ private guest: ProfileSave | null = null; /** Stand von der bisherigen Seite */ private moved: string | null = null;
  /** Stand des Servers, über den gerade entschieden wird */ private rival: { rev: number; text: string } | null = null; private room = false;
  /** steigt mit jedem An- und Abmelden: Antworten von davor gelten nicht mehr */ private turn = 0; /** Kennzeichen der Datenbank laut letzter Auskunft */ private line = ''; /** Ablage eines erloschenen Kontos, in der der Gaststand wohnt, solange er sich am eigenen Ort nicht schreiben lässt */ private left: string | null = null;
  /** letztes Schreiben aufs Gerät */ private saving: Promise<void> = Promise.resolve(); /** ein anderes Fenster hat den neueren Stand: nichts übertragen */ private stale = false; /** läuft gerade: den Stand eines gelöschten Kontos umziehen */ private erasing: Promise<void> | null = null;
  constructor(private d: AccountDeps) { const who = this.readJson<{ id: string; name: string }>(WHO); this.owner = typeof who?.id === 'string' && ID.test(who.id) ? who.id : null; this.s.name = this.owner ? String(who!.name) : null; const left = this.read(LEFT); this.left = left && ID.test(left) ? left : null; this.store_ = d.stores(this.owner ?? this.left); }
  get state(): AccountState { return this.s; } get id() { return this.owner; }
  /** Fassung, auf der der Stand dieses Geräts beruht */ get rev() { return this.note.base; }
  /** Räume brauchen ein Konto und einen unstrittigen Stand */ get roomReady(): boolean { return this.s.status === 'active' && this.settled && !this.stale && !this.s.choice && this.s.sync !== 'blocked'; }

  // ---------------------------------------------------------------- Ablage für das Spiel
  /** Diese Ablage erhält die App. Sie wechselt mit dem Konto und merkt jede Änderung zum Übertragen vor. */
  readonly store: SaveStore = ((me: Account): SaveStore => ({
    load: () => me.store_.load(), save: (p) => me.save(p), exportText: (p) => me.store_.exportText(p), importText: (t, c) => { const p = me.store_.importText(t, c); me.replaced = true; return p; },
    get report() { return me.store_.report; }, backups: () => me.store_.backups(), restore: async (id, c) => { const p = await me.store_.restore(id, c); me.replaced = true; return p; }, get storage() { return me.store_.storage; }, takeOver: () => me.takeOver(), adjusted: (p) => me.store_.adjusted(p), get volatile() { return me.store_.volatile; },
  }))(this);
  private save(p: ProfileSave): Promise<void> {
    const done = this.store_.save(p), owner = this.owner; if (!owner) { if (this.left) this.write(LEFT, this.left); return done; } // localStorage ist an dieser Stelle schon geschrieben, der Merkzettel folgt sofort
    const sum = contentSum(p), before = this.read(NOTE + owner); this.note.local = sum; this.writeNote();
    // Ein anderes Fenster hat weitergespielt: Hier wurde nichts gespeichert, also gilt dessen Merkzettel weiter und nichts geht zum Server
    this.saving = done.catch((e) => { if (!(e instanceof StaleSaveError) || this.owner !== owner) return; this.stale = true; this.halt(); this.write(NOTE + owner, before); });
    // Eine Vorabkopie einer Laufabrechnung bleibt auf dem Gerät; ein Zwischenstand (`openRun`) enthält dagegen den gültigen Stand
    if (this.host && p !== this.host.profile && !p.openRun) { if (this.s.sync === 'saved') this.set({ sync: 'pending' }); return done; }
    this.latest = this.snap(p, sum); const key = p.characters.map((c) => `${c.id}:${c.stats.runs}`).join(); const now = this.urgent !== null && key !== this.urgent; this.urgent = key; if (this.open(this.latest)) { this.plan(now); this.pack(); } return done;
  }
  /** Hier weiterspielen: ab der Fassung, die das andere Fenster zuletzt übertrug. Sie bleibt als Fassung im Konto. */
  private takeOver() {
    this.store_.takeOver(); if (!this.stale) return; this.stale = false; const n = this.readJson<Note>(NOTE + this.owner); if (n && Number.isSafeInteger(n.base)) { this.note.base = n.base; this.note.sum = String(n.sum); this.note.line = n.line; } this.replaced = true;
  }
  /** Gibt es etwas, das der Server noch nicht hat? */
  private open(s: Snap | null) { return !!s && (s.sum !== this.note.sum || (s.full !== this.sentFull && !!this.sentFull)) && !(this.note.base === 0 && !this.hasHeroes); }
  private get hasHeroes() { return !!this.host?.profile.characters.length; }
  private get dirty() { const p = this.host?.profile; return !!p && contentSum(p) !== this.note.sum; }

  // ---------------------------------------------------------------- Start
  /** Vor dem Start des Spiels: Stand des zuletzt angemeldeten Kontos oder des Gasts, ohne auf den Server zu warten. */
  async start(moved: string | null = null): Promise<ProfileSave> {
    if (moved) this.write(MOVE, moved); this.moved = moved ?? this.read(MOVE); if (this.left) await this.bringHome(this.left); const p = await this.store_.load(); if (this.owner) this.trust(); return p;
  }
  attach(host: AccountHost) { this.host = host; }
  /** Prüft, ob es einen Spielserver und eine gültige Anmeldung gibt, und gleicht dann ab. `quiet`: auf dem Weg in einen Raum, der Bildschirm bleibt */
  async connect(quiet = false): Promise<void> {
    const first = !this.lastCheck, turn = this.turn; this.lastCheck = Date.now(); if (first) this.set({ status: 'checking' });
    try {
      const info = await this.d.api.call('GET status'); this.s.registration = info.registration; if (this.read(BYE)) { await this.d.api.call('POST logout'); this.write(BYE, null); }
      const a = await this.d.api.call('GET account'); if (turn !== this.turn) return; if (quiet && a.id === this.owner) await this.enter(a, true); else await this.whenIdle(() => this.enter(a)); // ein laufendes Spiel wird nicht unterbrochen
    } catch (e) {
      if (turn !== this.turn) return; if (e instanceof ApiFault && e.code === 'unauthorized') { if (this.owner) await this.lapsed(); else this.set({ status: 'guest', sync: 'saved' }); } else { if (!(e instanceof ApiFault)) console.error('Konto', e); this.set(this.owner ? { status: 'active', sync: 'offline' } : { status: 'unavailable', sync: 'offline' }); }
      this.offerMoved();
    }
  }
  /** Regelmäßig und beim Zurückkehren rufen: holt eine verlorene Verbindung nach und bemerkt, wenn ein anderes Gerät weitergespielt hat. */
  async wake(now = false): Promise<void> {
    if (this.later && this.host?.idle) { const f = this.later; this.later = null; await f().catch((e) => console.error('Konto', e)); return; }
    const gap = Date.now() - this.lastCheck; if (this.busy || this.s.status === 'checking' || gap < (now ? 5_000 : 60_000)) return; if (this.s.status === 'unavailable' || (this.s.status === 'active' && !this.settled)) return this.connect();
    if (this.s.status !== 'active' || !now || this.s.choice || this.room || !this.host?.idle) return; this.lastCheck = Date.now();
    try { const a = await this.whoami(), owner = this.owner; if (owner && a.id !== owner) throw FOREIGN(); if ((a.saveRev !== this.note.base || (a.line ?? '') !== (this.note.line ?? '')) && this.host.idle) await this.exclusive(() => this.compare(a)); } catch (e) { this.trouble(e); }
  }
  /** Seite wird verdeckt oder geschlossen: das Letzte noch hinüberreichen. Gelingt es nicht, holt es der nächste Start nach. */
  leaving() { if (this.owner && !this.busy && this.canSend && this.open(this.latest)) void this.exclusive(() => this.send('client', true)).catch(() => {}); }

  /** Anmeldung gilt: Ablage des Kontos einsetzen und abgleichen. */
  private async enter(a: AccountInfo, quiet = false): Promise<void> {
    await this.exclusive(async () => {
      const h = this.host!, was = this.owner, same = was === a.id; let gone = false, kept = false; if (!same) { await h.flush(); if (!was) this.guest = structuredClone(h.profile);
        // Derselbe Name, ein anderes Konto: Das vorige wurde anderswo gelöscht. Sein Stand liegt nur noch hier, wird zum Gaststand und dem neuen angeboten.
        else if (this.s.name && nameKey(this.s.name) === nameKey(a.name) && h.profile.characters.length) { gone = true; kept = await this.inherit(was); this.guest = structuredClone(h.profile); } }
      if (!same) {
        this.halt(); const settings = h.profile.settings; this.owner = a.id; this.store_ = this.d.stores(a.id); const p = await this.store_.load(); this.trust(); if (this.store_.report.source === 'new') p.settings = structuredClone(settings); this.latest = null; this.sentFull = ''; this.urgent = null; h.useProfile(p); await h.flush();
        if (gone) await this.drop(was!, kept); if (this.store_.report.message) h.toast(this.store_.report.message, 'info');
      }
      if (this.guest === null) { const g = this.d.stores(this.left), p = await g.load().catch(() => null); this.guest = p; }
      this.write(WHO, JSON.stringify({ id: a.id, name: a.name })); this.s.name = a.name; this.s.dev = a.dev === true; this.set({ status: 'active', sync: 'pending' }); /* gesichert heißt es erst nach dem Abgleich */ await this.compare(a, quiet);
    });
    if (!this.s.choice) this.offerMoved(); if (!this.s.choice && !this.note.asked) this.offerLocal();
  }
  /** Schreibt den laufenden Stand als Gaststand; der frühere liegt danach bei den Sicherungen. false = nicht sicher auf dem Gerät */
  private async asGuest(p: ProfileSave): Promise<boolean> { try { const g = this.d.stores(this.left), old = await g.load(); await g.save(g.importText(g.exportText(p), old)); return true; } catch (e) { console.error('Gaststand', e); return false; } }
  /** Der laufende Stand soll ohne Konto weiter gelten; nach dem nächsten Anmelden wird er wieder angeboten. Fail = nicht sicher geschrieben, alles bleibt, wie es ist */
  private async copyToGuest(): Promise<Fail | null> { if (!(await this.asGuest(this.host!.profile))) return { ok: false, code: 'internal', message: 'Dein Spielstand lässt sich gerade nicht vom Konto lösen. Es bleibt alles, wie es ist.' }; this.note.asked = false; this.writeNote(); return null; }
  /** Das Konto `id` gibt es nicht mehr, sein Stand wird Gaststand. Lässt er sich nicht schreiben, wohnt der Gaststand vorerst in der Ablage des Kontos; der Zettel führt auch nach dem Neuladen dorthin. */
  private async inherit(id: string): Promise<boolean> { const kept = await this.asGuest(this.host!.profile); if (!kept) { this.left = id; this.write(LEFT, id); } return kept; }
  private async drop(id: string, kept: boolean) { this.write(NOTE + id, null); if (kept) await this.d.forget(id); }
  /** Start: den verwaisten Stand an den Ort des Gaststands holen, sobald er sich dort schreiben lässt */
  private async bringHome(id: string) {
    const s = this.d.stores(id), p = await s.load().catch(() => null), none = !p || s.report.source === 'new'; this.left = null; // nichts da: ohne ihn weiter; schweigt nur der Speicher, bleibt der Zettel für den nächsten Start
    if (none ? !p || s.report.message : !(await this.asGuest(p))) { if (!none) this.left = id; } else { this.write(LEFT, null); await this.d.forget(id); } if (!this.owner) this.store_ = this.d.stores(this.left);
  }
  /** Merkzettel lesen und entscheiden, ob er zum gefundenen Stand gehört. */
  private trust() {
    const n = this.readJson<Note>(NOTE + this.owner), r = this.store_.report; this.trusted = !!n && Number.isSafeInteger(n.base) && r.source === 'main' && n.local === r.sum;
    this.note = { base: 0, sum: '', local: r.sum ?? '', at: Number(n?.at) || 0, asked: !!n?.asked }; if (this.trusted) { this.note.base = n!.base; this.note.sum = String(n!.sum); if (n!.line) this.note.line = String(n!.line); if (Array.isArray(n!.sent)) this.note.sent = n!.sent.map(String); if (n!.back) this.note.back = String(n!.back); } if (n?.erased) this.note.erased = true; this.s.syncedAt = this.note.at; this.settled = false;
  }
  /** Start und Rückkehr: Tabelle aus docs/SERVER.md 2.4 */
  private async compare(a: AccountInfo, quiet = false): Promise<void> { try { await this.match(a, quiet); } catch (e) { this.settled = false; throw e; } } // nicht abgeglichen: `wake` und „Jetzt sichern“ holen es nach
  private async match(a: AccountInfo, quiet: boolean): Promise<void> {
    const h = this.host!, p = h.profile, rev = a.saveRev; this.settled = true; this.line = a.line ?? ''; this.lives();
    if (rev === 0) { this.note.base = 0; this.note.sum = ''; this.note.line = this.line; this.trusted = true; this.writeNote(); this.latest = this.snap(p, contentSum(p)); if (p.characters.length) await this.send('client'); else this.set({ sync: 'saved' }); return; }
    if (this.trusted && rev === this.note.base) { if ((this.note.line ?? '') !== this.line) { this.note.line = this.line; this.writeNote(); } /* Nummern kehren nie wieder: Dieselbe Fassung ist auch in der Sicherung dieselbe */ this.latest = this.snap(p, contentSum(p)); if (this.dirty) await this.send('client'); else { this.sentFull = this.latest.full; this.set({ sync: 'saved' }); } return; }
    await this.meet(a.save, quiet);
  }
  /** Der Server hat eine andere Fassung: gleicher Inhalt, stille Übernahme oder Entscheidung. */
  private async meet(brief: SaveBrief | null, quiet = false): Promise<void> {
    const h = this.host!; let s: { rev: number; text: string }, theirs: ProfileSave; try { s = await this.load(); theirs = importText(s.text).profile; } catch (e) { if (e instanceof NewerSaveError) { this.set({ sync: 'blocked' }); h.toast('Dein Stand stammt aus einer neueren Version des Spiels. Lade die Seite neu.', 'bad'); return; } throw e; }
    const mine = contentSum(h.profile), sum = contentSum(theirs);
    if (mine === sum) { this.note = { ...this.note, base: s.rev, sum: mine, at: Date.now(), sent: undefined, back: undefined, line: this.line }; this.trusted = true; this.sentFull = ''; this.writeNote(); this.set({ sync: 'saved', syncedAt: this.note.at }); return; }
    // Wurde inzwischen eine Sicherung zurückgespielt, kann der hiesige Stand der neuere sein, auch wenn hier nichts offen ist: dann nie still übernehmen
    const untouched = this.trusted && (this.note.line ?? '') === this.line && mine === this.note.sum && s.rev > this.note.base;
    // Der Server trägt noch den Inhalt, auf dem dieser Stand beruht (ein anderes Gerät änderte nur Einstellungen oder Spielzeit), oder einen von hier, dessen Bestätigung verloren ging: einfach weiterschreiben
    if (this.trusted && (sum === this.note.sum || this.note.sent?.includes(sum)) && s.rev > this.note.base && !(untouched && sum === this.note.back)) { this.note.base = s.rev; this.note.sum = sum; this.note.line = this.line; this.writeNote(); this.latest = this.snap(h.profile, mine); this.set({ sync: 'pending' }); this.plan(true, 0); return; }
    if (untouched || !h.profile.characters.length && (!this.trusted || !this.note.base || this.store_.report.source === 'new')) {
      if (quiet || h.idle) return this.take(s, quiet); // mitten in einer Reise wird die Welt nicht ausgetauscht
      this.settled = false; this.set({ sync: 'pending' }); this.later = async () => { const a = await this.d.api.call('GET account'); await this.exclusive(() => this.compare(a)); }; return;
    }
    // Hier wurde nur umgerüstet, der Server verbuchte derweil einen Lauf oder einen angelegten Fund: beides gilt, es gibt nichts zu entscheiden
    if (this.trusted && (this.note.line ?? '') === this.line && s.rev > this.note.base && h.profile.characters.length) {
      const base = await this.basis(), carry = (p: ProfileSave) => base && carryGear(base, h.profile, p);
      if (carry(theirs)) { if (quiet || h.idle) return this.take(s, true, carry); this.settled = false; this.set({ sync: 'pending' }); this.later = async () => { const a = await this.d.api.call('GET account'); await this.exclusive(() => this.compare(a)); }; return; }
    }
    this.halt(); this.rival = s; const env = open(s.text); this.set({ sync: 'conflict', choice: { kind: 'conflict', local: briefOf(h.profile, { rev: null, savedAt: h.profile.updatedAt, device: null }), server: brief?.rev === s.rev ? brief : briefOf(theirs, { rev: s.rev, savedAt: env.state === 'broken' ? 0 : env.env.savedAt, device: null }) } });
  }
  /** Der Stand, auf dem dieses Gerät aufbaut. Ältere Fassungen dünnt der Server aus: Dann fragt das Spiel eben. */
  private async basis(): Promise<ProfileSave | null> { try { const p = importText((await this.load(this.note.base)).text).profile; return contentSum(p) === this.note.sum ? p : null; } catch { return null; } }
  /** Übernimmt einen Stand des Servers. Der bisherige liegt danach bei den örtlichen Sicherungen, die Einstellungen des Geräts bleiben. `carry` überträgt hiesige Griffe darauf, sie gehen dann gleich wieder hinüber. */
  private async take(s: { rev: number; text: string }, quiet = false, carry?: (p: ProfileSave) => ProfileSave | null): Promise<void> {
    const h = this.host!, fresh = this.store_.report.source === 'new' && !h.profile.characters.length && !this.trusted && !this.guestSettings, settings = h.profile.settings, told = this.store_.importText(s.text, h.profile), p = carry?.(told) ?? told; if (!fresh) p.settings = structuredClone(settings);
    if (quiet) { const old = h.profile; if (p.characters.some((c) => c.id === old.activeCharacter)) activate(p, old.activeCharacter); for (const c of p.characters) c.playTime = Math.max(c.playTime, old.characters.find((x) => x.id === c.id)?.playTime ?? 0); } // beides zählt nicht zum Inhalt
    const sum = contentSum(told); this.note = { ...this.note, base: s.rev, sum, local: sum, at: Date.now(), sent: undefined, back: undefined, line: this.line }; this.trusted = true; this.settled = true; this.rival = null; this.latest = null; this.sentFull = ''; h.useProfile(p, quiet); await h.flush(); this.sentFull = (this.latest as Snap | null)?.full ?? ''; this.writeNote(); this.set({ sync: 'saved', syncedAt: this.note.at, choice: this.s.choice?.kind === 'conflict' ? null : this.s.choice }); if (carry) { this.sentFull = ''; if (this.open(this.latest)) { this.set({ sync: 'pending' }); this.plan(true, 0); } }
  }
  /** Hat dieses Gerät schon eigene Einstellungen? Als Gast gespielt oder verstellt */ private get guestSettings() { return !!this.guest && (this.guest.characters.length > 0 || this.guest.updatedAt > this.guest.createdAt + 1000); }

  // ---------------------------------------------------------------- Übertragen
  private get canSend() { return !this.stale && this.s.status === 'active' && this.settled && !this.s.choice && this.s.sync !== 'blocked'; }
  private halt() { if (this.timer) clearTimeout(this.timer); this.timer = null; }
  private plan(now = false, wait?: number) {
    if (!this.owner) return; if (this.s.sync === 'saved') this.set({ sync: 'pending' }); if (!this.canSend) return; if (this.timer && !now) return; this.halt();
    const every = this.room ? this.d.roomEvery ?? 1000 : this.d.every ?? 20_000, ms = wait ?? (now ? 0 : this.room ? every : Math.max(0, this.lastSend + every - Date.now()));
    this.timer = setTimeout(() => { this.timer = null; void this.exclusive(() => this.send('client')).catch((e) => console.error('Abgleich', e)); }, ms);
  }
  /** Den offenen Stand kurz nach der Änderung packen. Beim Schließen geht er sofort hinaus; Spielzeit und Einstellungen dürfen dann ein paar Sekunden alt sein. */
  private pack() { this.packing ??= setTimeout(() => { this.packing = null; const s = this.latest; if (s && this.open(s) && s.sum !== this.packed?.sum) void this.d.api.prepare(s.text).then(() => { this.packed = s; }); }, 300); }
  /** Ein Vorgang nach dem anderen; währenddessen zählt nur der neueste Stand. */
  private exclusive<T>(work: () => Promise<T>): Promise<T> { this.busy++; const r = this.lane.then(work, work).finally(() => { this.busy--; }); this.lane = r.catch(() => {}); return r; }
  /** Nur innerhalb von `exclusive`. null = erledigt */
  private async send(reason: 'client' | 'adopt' | 'resolve', leaving = false, again = false): Promise<Fail | null> {
    this.halt(); if (!leaving) await this.saving; let s = this.latest; if (leaving && s && s.sum === this.packed?.sum) s = this.packed; if (!this.canSend) return this.s.choice ? CONFLICT : this.s.sync === 'blocked' ? { ok: false, code: 'save_invalid', message: 'Der Server nimmt diesen Stand nicht an.' } : { ok: false, code: 'offline', message: OFFLINE }; if (!s || !this.open(s)) { this.set({ sync: 'saved' }); return null; }
    this.set({ sync: 'sending' }); this.lastSend = Date.now(); const why = this.replaced && reason === 'client' ? 'adopt' : reason;
    this.sending(s.sum); const doubt = this.note.erased && !this.deleting; try { const { rev } = await this.d.api.store(this.note.base, why, s.text, leaving); this.replaced = false; if (doubt) this.lives(); this.confirmed(rev, s); return null; }
    catch (e) { if (e instanceof ApiFault && e.code === 'save_conflict') { try { await this.meet(e.server ?? null); } catch (e2) { return this.trouble(e2); } if (this.s.choice) return CONFLICT; return !again && this.canSend && this.open(this.latest) ? this.send(reason, leaving, true) : null; } return this.trouble(e); }
  }
  private sending(sum: string) { this.note.sent = [...(this.note.sent ?? []).filter((x) => x !== sum), sum].slice(-SENT_MAX); this.writeNote(); }
  private snap(p: ProfileSave, sum: string): Snap { return snap(p, sum, this.owner); }
  /** Stand des Servers, sofern er zum Konto dieses Fensters gehört */
  private async load(rev?: number): Promise<{ rev: number; text: string }> { const s = await this.d.api.load(rev), h = open(s.text); if (h.state !== 'broken' && this.owner && !meantFor(h.env.writer, this.owner)) throw FOREIGN(); return s; }
  private confirmed(rev: number, s: Snap) { this.note = { ...this.note, base: rev, sum: s.sum, at: Date.now(), sent: undefined, back: undefined, line: this.line }; this.trusted = true; this.sentFull = s.full; this.writeNote(); this.set({ sync: 'saved', syncedAt: this.note.at }); if (this.latest !== s && this.open(this.latest)) this.plan(); }
  private trouble(e: unknown): Fail {
    const f = failed(e); if (f.code === 'unauthorized') void this.lapsed();
    else if (f.code === 'save_invalid' || f.code === 'save_too_large' || f.code === 'save_newer') this.set({ sync: 'blocked' });
    else { this.set({ sync: 'offline' }); if (this.open(this.latest)) this.plan(true, Math.max((f.retryAfter ?? 0) * 1000, this.d.retry ?? 30_000)); } return f;
  }
  async syncNow(quiet = false): Promise<AccountResult> {
    if (!this.owner || !this.host || this.s.status === 'expired') return { ok: false, code: 'unauthorized', message: this.owner ? 'Deine Anmeldung ist abgelaufen. Melde dich neu an.' : 'Du bist nicht angemeldet.' }; await this.host.flush(); if (this.stale) return { ok: false, code: 'save_conflict', message: 'In einem anderen Fenster wurde weitergespielt. Entscheide zuerst, wo es weitergeht.' };
    if (this.s.sync === 'blocked') this.s.sync = 'pending'; if (!this.settled && !this.s.choice) await this.connect(quiet); const f = await this.exclusive(() => this.send('client')); return f ?? { ok: true };
  }

  // ---------------------------------------------------------------- Für Räume
  /** Vor dem Betreten eines Raums und nach jeder Änderung am Charakter: Der Server kennt danach diesen Stand. */
  async ready(): Promise<AccountResult<{ rev: number }>> { let r = await this.syncNow(true); if (r.ok && !this.settled) r = await this.syncNow(true); /* der Abgleich wurde eben aufgeschoben: hier darf er still geschehen */ return r.ok ? { ok: true, rev: this.note.base } : r; }
  /** Im Raum wird gebündelt nach einer Sekunde übertragen. */ setRoom(v: boolean) { this.room = v; if (v && this.open(this.latest)) this.plan(true, this.d.roomEvery ?? 1000); }
  /** Der Server hat einen Lauf verbucht: seine Fassung übernehmen, bevor wieder gespeichert wird. Welt und Bildschirm bleiben. */
  adoptBooked(r: RunReceipt): Promise<AccountResult> { return this.catchUp(r.rev); }
  async catchUp(rev?: number): Promise<AccountResult> {
    try { await this.exclusive(async () => { const now = rev ?? (await this.d.api.call('GET account')).saveRev; if (this.note.base >= now && this.trusted) return; await this.meet(null, true); }); } catch (e) { return this.trouble(e); } return this.s.choice ? CONFLICT : { ok: true };
  }
  async check(): Promise<'ok' | 'unauthorized' | 'offline'> { try { const a = await this.whoami(); return !this.owner || a.id === this.owner ? 'ok' : 'unauthorized'; } catch (e) { return e instanceof ApiFault && e.code === 'unauthorized' ? 'unauthorized' : 'offline'; } }
  /** Ohne Rückfrage, wer angemeldet ist: Das Ticket gilt nur für das Konto, dem der Server es gab. */
  async handOver(h: Handover): Promise<AccountResult<{ runId: string }>> { try { return { ok: true, ...(await this.d.api.call('POST expedition', h)) }; } catch (e) { const f = failed(e); return f.code === 'internal' && !(e instanceof ApiFault) ? { ...f, code: 'offline' } : f; } }
  async knows(ticket: string, run: string): Promise<boolean | null> { try { return (await this.d.api.call('GET expedition', { ticket, run })).known; } catch (e) { return e instanceof ApiFault && e.code === 'not_found' ? false : null; } }
  async unseenRuns(): Promise<RunReceipt[]> { try { return await this.mine(() => this.d.api.call('GET runs/unseen')); } catch { return []; } }
  /** Quittieren. Kommt es nicht an (der Server startet gerade neu), folgen noch ein paar Versuche: sonst erschiene dasselbe Ergebnis beim nächsten Start wieder. */
  async seenRuns(runIds: string[], tries = 4): Promise<void> {
    if (!runIds.length) return;
    try { await this.mine(() => this.d.api.call('POST runs/seen', { runIds })); }
    catch (e) { if (tries > 0 && (!(e instanceof ApiFault) || !['unauthorized', 'bad_request'].includes(e.code))) setTimeout(() => void this.seenRuns(runIds, tries - 1), Math.min(3000, this.d.retry ?? 3000)); }
  }

  // ---------------------------------------------------------------- Anmelden
  private async sign<T extends { account: AccountInfo }>(ask: () => Promise<T>): Promise<AccountResult<Omit<T, 'account'>>> {
    if (this.host && !this.host.idle) return { ok: false, code: 'invalid_request', message: 'Beende zuerst dein laufendes Spiel.' };
    this.turn++; try { const { account, ...rest } = await ask(); this.turn++; this.write(BYE, null); this.later = null; try { await this.enter(account); } catch (e) { this.trouble(e); } return { ok: true, ...rest } as AccountResult<Omit<T, 'account'>>; } catch (e) { return failed(e); }
  }
  register(name: string, password: string) { return this.sign(() => this.d.api.call('POST register', { name, password })); }
  login(name: string, password: string): Promise<AccountResult> { return this.sign(() => this.d.api.call('POST login', { name, password })); }
  recover(name: string, code: string, password: string) { return this.sign(() => this.d.api.call('POST recover', { name, code, password })); }
  async logout(force = false): Promise<AccountResult> {
    const id = this.owner; if (!id) return { ok: true }; this.host?.leave?.(); // die Beute einer laufenden Reise gehört noch in dieses Konto
    const r: AccountResult = this.trusted && !this.dirty ? { ok: true } : this.s.status !== 'expired' ? await this.syncNow() : this.dirty ? { ok: false, code: 'offline', message: 'Noch nicht alles ist gesichert.' } : { ok: true };
    // Vielleicht ist das Konto gelöscht. Dann läge sein Stand nach dem Abmelden nur noch in einer Ablage, zu der nichts mehr führt
    if (this.note.erased && (this.state.status === 'expired' || (await this.check()) === 'unauthorized') && this.owner === id) await this.bury(id);
    if (this.owner !== id) return { ok: true }; if (!r.ok && !force) return r.code === 'save_conflict' ? r : { ...r, code: 'offline' };
    const own = !!this.note.erased && this.hasHeroes; if (own) { const f = await this.copyToGuest(); if (f) return f; this.host!.toast('Dein Spielstand bleibt als Gast auf diesem Gerät.', 'info'); } // weiter offen: sicherheitshalber beides behalten
    // Das Cookie kann nur der Server löschen. Ist er nicht erreichbar, holt es der nächste Start nach.
    try { await this.d.api.call('POST logout'); } catch { this.write(BYE, '1'); } await this.toGuest(own); return { ok: true };
  }
  /** Erloschene Anmeldung: ohne Konto weiterspielen. Der Stand wird Gaststand, der frühere liegt bei den Sicherungen. Die Ablage des Kontos bleibt, falls es das Konto noch gibt. */
  async playAsGuest(): Promise<AccountResult> {
    const id = this.owner, h = this.host; if (!id || !h) return { ok: true }; if (this.s.status !== 'expired') return { ok: false, code: 'invalid_request', message: 'Du bist noch angemeldet. Melde dich zuerst ab.' }; h.leave?.(); await h.flush();
    const own = this.hasHeroes, f = own ? await this.copyToGuest() : null; if (f) return f; await this.toGuest(own); return { ok: true };
  }
  /** `own`: Der laufende Stand ist der Gaststand (schon geschrieben, siehe `asGuest`); sonst gilt der, der auf dem Gerät liegt */
  private async toGuest(own = false): Promise<void> {
    this.turn++; await this.exclusive(async () => { this.halt(); this.stale = false; this.write(WHO, null); this.owner = null; this.store_ = this.d.stores(this.left); const g = await this.store_.load(); this.guest = null; this.latest = null; this.rival = null; this.settled = false; this.later = null; this.note = { base: 0, sum: '', local: '', at: 0 }; Object.assign(this.s, { status: 'guest', name: null, dev: false, sync: 'saved', syncedAt: 0, choice: null });
      this.host!.useProfile(own ? this.host!.profile : g); await this.host!.flush(); this.set({}); });
  }
  async logoutAll(): Promise<AccountResult<{ ended: number }>> { try { return { ok: true, ...(await this.mine(() => this.d.api.call('POST logout-all'))) }; } catch (e) { return this.asked(e); } }
  async changePassword(current: string, next: string): Promise<AccountResult> { try { await this.mine(() => this.d.api.call('POST password', { current, next })); return { ok: true }; } catch (e) { return this.asked(e); } }
  async newRecoveryCode(password: string): Promise<AccountResult<{ recoveryCode: string }>> { try { return { ok: true, ...(await this.mine(() => this.d.api.call('POST recovery-code', { password }))) }; } catch (e) { return this.asked(e); } }
  async deleteAccount(password: string): Promise<AccountResult> {
    const id = this.owner; if (!id || !this.host) return { ok: false, code: 'unauthorized', message: 'Du bist nicht angemeldet.' }; await this.host.flush();
    // Ging die Antwort auf einen früheren Versuch verloren, war er erfolgreich: Die Anmeldung gilt danach nicht mehr. Der Vermerk übersteht auch das Neuladen.
    try { await this.mine(() => { this.note.erased = true; this.writeNote(); this.deleting++; return this.d.api.call('POST delete-account', { password }).finally(() => { this.deleting--; }); }); }
    catch (e) { const { code } = failed(e); if (code !== 'unauthorized' || !this.note.erased) { if (code !== 'offline') this.lives(); return this.asked(e); } }
    if (this.owner === id) await this.erase(id); return { ok: true };
  }
  /** Das Konto ist gelöscht. Seine Ablage weicht erst, wenn der Gaststand sicher geschrieben ist; ein früherer Gaststand liegt danach bei den Sicherungen. */
  private erase(id: string): Promise<void> {
    return this.erasing ??= (async () => { const h = this.host!; h.leave?.(); await h.flush(); const own = this.hasHeroes, kept = !own || (await this.inherit(id)); await this.toGuest(own); await this.drop(id, kept); })().finally(() => { this.erasing = null; });
  }
  /** Erst jetzt ist klar, dass das Löschen gelang. */
  private async bury(id: string) { await this.erase(id); this.host!.toast('Dein Konto ist gelöscht. Der Spielstand auf diesem Gerät bleibt.', 'info'); }
  /** Der Server hat nach dem Löschversuch noch für dieses Konto geantwortet: Es besteht. */
  private lives() { if (!this.note.erased) return; this.note.erased = undefined; if (!this.stale) this.writeNote(); }
  /** Wer ist angemeldet? Eine Antwort auf eine Frage von vor dem Löschversuch sagt über ihn nichts. */
  /** Das Löschen ist unterwegs: Was jetzt noch für das Konto antwortet, kann davor beantwortet worden sein. */ private deleting = 0;
  private async whoami(): Promise<AccountInfo> { const doubt = this.note.erased && !this.deleting, a = await this.d.api.call('GET account'); if (doubt && a.id === this.owner) this.lives(); return a; }
  /** Die Anmeldung gilt nicht mehr. Fehlt noch die Antwort auf das Löschen, ist damit klar: Es gelang. */
  private async lapsed() {
    this.set({ status: 'expired', sync: 'offline' }); const id = this.owner; if (!id || !this.note.erased) return;
    const work = async () => { if (this.owner !== id || this.s.status !== 'expired') return; await this.bury(id); }; if (this.host!.idle) await work().catch((e) => console.error('Konto', e)); else this.later = work;
  }
  /** Meldet ab und löscht den Stand dieses Kontos vom Gerät; im Konto bleibt er. Ist das Konto gelöscht oder das noch offen, bleibt er als Gaststand; wohnt der in der Ablage des Kontos (siehe `inherit`), bleibt sie. */
  async forgetDevice(): Promise<AccountResult> { const id = this.owner; if (!id) return { ok: true }; const r = await this.logout(); if (!r.ok) return r; if (this.left !== id) { this.write(NOTE + id, null); await this.d.forget(id); } return { ok: true }; }
  /** Kontoaktion nur, wenn die gemeinsame Anmeldung noch zu diesem Fenster gehört: sonst träfe sie das Konto eines anderen */
  private async mine<T>(work: () => Promise<T>): Promise<T> { if (this.owner && (await this.whoami()).id !== this.owner) throw FOREIGN(); return work(); }
  private asked(e: unknown): Fail { const f = failed(e); if (f.code === 'unauthorized') void this.lapsed(); return f; }
  async devices() { try { return { ok: true as const, devices: await this.mine(() => this.d.api.call('GET devices')) }; } catch (e) { return this.asked(e); } }
  /** Bestenliste der Kette des Tages; null = gerade nicht zu haben */ async ladder(day: string) { try { return await this.mine(() => this.d.api.call('GET ladder', { day })); } catch { return null; } }
  async versions() { try { return { ok: true as const, versions: await this.mine(() => this.d.api.call('GET saves')) }; } catch (e) { return this.asked(e); } }
  async restoreVersion(rev: number): Promise<AccountResult> {
    this.host?.leave?.(); if (this.host && !this.host.idle) return { ok: false, code: 'invalid_request', message: 'Beende zuerst dein laufendes Spiel.' }; const r = await this.syncNow(); if (!r.ok) return r; // der jetzige Stand liegt danach als Fassung im Konto
    try { await this.exclusive(async () => {
      const { text } = await this.load(rev), sum = contentSum(importText(text).profile); this.note.back = sum; this.sending(sum); // geht nur die Antwort verloren, ist der zurückgeholte Stand kein fremder
      const { rev: now } = await this.d.api.call('POST saves/restore', { rev, base: this.note.base, account: this.owner! }); await this.take({ rev: now, text });
    }); return { ok: true }; } catch (e) { const f = this.asked(e); if (f.code !== 'offline' && this.note.back) { this.note.sent = this.note.sent?.filter((x) => x !== this.note.back); this.note.back = undefined; this.writeNote(); } return f; }
  }

  // ---------------------------------------------------------------- Entscheidungen
  offerLocal(): boolean {
    if (this.s.choice) return this.s.choice.kind !== 'conflict'; if (this.offerMoved()) return true; const g = this.guest; if (!this.owner || !g?.characters.length || this.s.status !== 'active' || !this.settled) return false;
    if (contentSum(g) === contentSum(this.host!.profile)) { this.markAsked(); return false; } this.set({ choice: { kind: 'adopt', local: briefOf(g, { rev: null, savedAt: g.updatedAt, device: null }), server: this.current() } }); return true;
  }
  private current(): SaveBrief | null { const p = this.host!.profile; return p.characters.length ? briefOf(p, { rev: this.owner ? this.note.base || null : null, savedAt: p.updatedAt, device: null }) : null; }
  private offerMoved(): boolean {
    if (!this.moved || !this.host || this.s.choice || this.s.status === 'checking') return false; let p: ProfileSave; try { p = importText(this.moved).profile; } catch { this.dropMoved(); return false; }
    if (contentSum(p) === contentSum(this.host.profile)) { this.dropMoved(); return false; } const env = open(this.moved); this.set({ choice: { kind: 'transfer', local: briefOf(p, { rev: null, savedAt: env.state === 'broken' ? p.updatedAt : env.env.savedAt, device: null }), server: this.current() } }); return true;
  }
  private dropMoved() { this.moved = null; this.write(MOVE, null); }
  private markAsked() { this.note.asked = true; this.writeNote(); }
  async choose(pick: 'local' | 'server' | 'later'): Promise<AccountResult> {
    const c: SaveChoice | null = this.s.choice, h = this.host; if (!c || !h) return { ok: false, code: 'not_found', message: 'Es gibt nichts zu entscheiden.' }; if (!h.idle && c.kind !== 'conflict') return { ok: false, code: 'invalid_request', message: 'Beende zuerst dein laufendes Spiel.' };
    if (c.kind === 'conflict') { if (pick === 'later') return CONFLICT; await h.flush(); try { return (await this.exclusive(() => this.decide(pick))) ?? { ok: true }; } catch (e) { return this.asked(e); } }
    let again = false; const text = c.kind === 'transfer' ? this.moved! : seal(stampFormat(this.guest!), 1, 'gast', this.guest!.updatedAt);
    try {
      if (pick === 'local') {
        const p = importText(text).profile; p.settings = structuredClone(h.profile.settings);
        await this.exclusive(async () => {
          if (this.owner) {
            await h.flush(); if (this.dirty && h.profile.characters.length) await this.d.api.keep(this.snap(h.profile, '').text).catch((e) => { if (!unfit(e)) throw e; }); // was der Server noch nicht hat, bleibt als Fassung im Konto; nimmt er es grundsätzlich nicht an, darf das den Ausweg nicht versperren
            const s = this.snap(p, contentSum(p)); let rev: number; try { ({ rev } = await this.d.api.store(this.note.base, 'adopt', s.text)); } catch (e) { if (e instanceof ApiFault && e.code === 'save_conflict') { this.set({ choice: null }); await this.meet(e.server ?? null); if (!this.s.choice) { again = true; this.set({ choice: { ...c, server: this.current() } }); } return; } throw e; }
            this.note = { ...this.note, base: rev, sum: s.sum, at: Date.now(), sent: undefined, back: undefined, line: this.line }; this.trusted = true; this.settled = true; this.sentFull = s.full;
          }
          this.store_.importText(text, h.profile); this.set({ choice: null }); h.useProfile(p); await h.flush(); this.writeNote(); if (this.owner) this.set({ sync: 'saved', syncedAt: this.note.at });
        }); if (again) return { ok: false, code: 'save_conflict', message: 'Auf einem anderen Gerät wurde gerade weitergespielt. Sieh dir beide Stände noch einmal an.' }; if (this.s.choice) return CONFLICT;
      } else if (c.kind === 'transfer' && pick === 'server' && this.owner) await this.d.api.keep(addressed(text, this.owner));
    } catch (e) { return this.asked(e); }
    this.set({ choice: null }); if (c.kind === 'transfer') { if (pick === 'later') this.moved = null; /* liegt weiter bereit und kommt beim nächsten Start wieder */ else this.dropMoved(); } else this.markAsked();
    if (this.owner && c.kind === 'transfer' && !this.note.asked) this.offerLocal(); if (!this.s.choice && this.open(this.latest)) this.plan(); return { ok: true };
  }
  /** Konflikt: Der gewählte Stand gilt, der andere bleibt 30 Tage als Fassung im Konto. */
  private async decide(pick: 'local' | 'server'): Promise<Fail | null> {
    const h = this.host!, r = this.rival!, p = h.profile, s = this.snap(p, contentSum(p));
    if (pick === 'local') { this.latest = s; this.sending(s.sum); let rev: number; try { ({ rev } = await this.d.api.store(r.rev, 'resolve', s.text)); } catch (e) { if (e instanceof ApiFault && e.code === 'save_conflict') { this.set({ choice: null }); await this.meet(e.server ?? null); return this.s.choice ? CONFLICT : null; } throw e; } this.rival = null; this.s.choice = null; this.confirmed(rev, s); return null; } // `latest` nicht zurücksetzen: Währenddessen kann weitergespielt worden sein
    if (!h.idle) return { ok: false, code: 'invalid_request', message: 'Beende zuerst dein laufendes Spiel.' }; const l = await this.load(); /* erst laden: Jeder gescheiterte Versuch legte sonst eine weitere Fassung an */ let kept = true; await this.d.api.keep(s.text).catch((e) => { if (!unfit(e)) throw e; kept = false; }); this.s.choice = null; await this.take(l); if (!kept) h.toast('Den bisherigen Stand nimmt der Server nicht an. Er liegt nur auf diesem Gerät unter „Frühere Spielstände“.', 'info'); return null;
  }

  // ---------------------------------------------------------------- Kleinkram
  /** Führt aus, sobald keine Welt und kein Raum offen ist; `wake` holt es nach. */
  private async whenIdle(work: () => Promise<void>) { if (this.host!.idle) return work(); this.later = work; if (this.s.status === 'checking') this.set({ status: this.owner ? 'active' : 'guest', sync: this.owner ? 'pending' : 'saved' }); }
  private set(o: Partial<AccountState>) { const before = JSON.stringify(this.s); Object.assign(this.s, o); if (JSON.stringify(this.s) !== before || !Object.keys(o).length) this.host?.changed(); }
  private read(k: string): string | null { try { return this.d.local?.getItem(k) ?? null; } catch { return null; } }
  private readJson<T>(k: string): T | null { try { return JSON.parse(this.read(k) ?? 'null') as T | null; } catch { return null; } }
  private write(k: string, v: string | null) { try { if (v === null) this.d.local?.removeItem(k); else this.d.local?.setItem(k, v); } catch { /* voll oder gesperrt: Der nächste Start fragt dann lieber einmal zu viel */ } }
  private writeNote() { if (this.owner) this.write(NOTE + this.owner, JSON.stringify(this.note)); }
}
/** Zum Übertragen: ohne laufende Expedition, die rechnet nur das Gerät ab, auf dem sie begann */
/** Hält den Inhalt sofort fest, denn das Profil ändert sich weiter; die Hülle entsteht erst, wenn sie gebraucht wird (beim Speichern im Kampf meist gar nicht). */
const snap = ({ openRun: _, updatedAt, ...rest }: ProfileSave, sum: string, owner: string | null): Snap => {
  const version = saveFormat(rest), body = JSON.stringify({ ...rest, version }); let text = '';
  return { sum, full: checksum(body), get text() { return text ||= wrap(`${body.slice(0, -1)},"updatedAt":${JSON.stringify(updatedAt)}}`, version, 1, owner ? ownerMark(owner) : 'gast', updatedAt).text; } };
};
