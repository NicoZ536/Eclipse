import { Ladder } from './ladder';
import type { MapSpec } from '../../src/contracts/sim';
import { generateLevel } from '../../src/sim/world/generator';
import '../../src/pack/content/rules'; // eingespielter Inhalt des Editors
import { useRules } from '../../src/pack/release/rules';
import { prepareNav } from '../../src/sim/ai/nav';
import { prepareTerrain } from '../../src/sim/world/rescue';
import { randomBytes } from 'node:crypto';
import { existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { heroOf } from '../rooms/hero';
import { Releases } from '../release/store';
import { ProbePeople } from '../release/people';
import { Accounts } from './accounts';
import { type BackupKind, backupBytes, backupDb, lastBackup } from './backup';
import { Booking, type RunStart } from './booking';
import { Db } from './db';
import { Dev } from './dev';
import { Saves } from './saves';
import { Social } from './social';

export interface JobOptions { db: string; backups: string; backupDays: number; /** Datenbank und Sicherungen zusammen */ maxBytes?: number; now?: () => number }
/** Alles, was an Konten hängt, auf einer Datenbank. Es gibt sie zweimal: im echten Spiel und, sobald eine Testfassung läuft, für deren eigene Spielstände. */
function sideOf(db: Db, now?: () => number) { const saves = new Saves(db, now), accounts = new Accounts(db, saves, now), ladder = new Ladder(db, now); return { db, saves, accounts, booking: new Booking(db, saves, now, ladder), social: new Social(db, now), ladder }; }
type Side = ReturnType<typeof sideOf>;
/** Alle Aufträge des Helfers. Gewöhnliche Funktionen: Tests rufen sie direkt, der Dienst über einen eigenen Faden. */
export function createJobs(o: JobOptions) {
  const db = new Db(o.db), main = sideOf(db, o.now), { saves, accounts, booking, social, ladder } = main, dev = new Dev(db, o.now), memory = o.db === ':memory:', releases = new Releases(db, memory ? '' : join(dirname(o.db), 'inhalt'), memory ? null : join(o.backups, 'inhalt'), o.now); let backing: Promise<unknown> = Promise.resolve();
  const own = <T extends object, K extends keyof T>(t: T, ...k: K[]) => Object.fromEntries(k.map((x) => [x, (t[x] as (...a: unknown[]) => unknown).bind(t)])) as Pick<T, K>;

  // ---- Testfassung: Kontonummern unter null gehören ihr und liegen in einer eigenen Datei. Kein Auftrag erreicht über sie einen echten Spielstand.
  const probeAt = memory ? ':memory:' : join(dirname(o.db), 'probe.db'); let probe_: Side | null = null;
  const probe = (): Side => { if (!probe_) { probe_ = sideOf(new Db(probeAt), o.now); if (!probe_.db.line) probe_.db.run("INSERT INTO meta (key,value) VALUES ('line',?)", randomBytes(6).toString('hex')); } return probe_; }, side = (id: number): Side => (id < 0 ? probe() : main);
  const people = new ProbePeople(main, probe);

  // ---- Regeln der veröffentlichten Fassung. Es gilt immer genau eine; gewechselt wird nur, wenn ein Auftrag eine andere braucht.
  let using = ''; const known = new Map<string, Record<string, object> | null>(), standard = { main: '', probe: '' };
  const use = (sum: string) => {
    if (sum === using) return; let s: Record<string, object> | null = null; if (sum) { if (!known.has(sum)) { known.set(sum, releases.sections(sum)); while (known.size > 3) known.delete(known.keys().next().value!); } s = known.get(sum)!; }
    try { useRules(s); using = sum; } catch (e) { using = ''; known.set(sum, null); console.error(`Fassung ${sum} lässt sich im Helfer nicht anwenden`, e); }
  };
  const sumOf = (id: number) => (id < 0 ? standard.probe : standard.main), withRules = <T>(sum: string, f: () => T): T => { use(sum); return f(); };
  /** Führt einen Auftrag auf der Seite des Kontos und mit deren Regeln aus */ const at = <A extends unknown[], R>(f: (s: Side, id: number, ...a: A) => R) => (id: number, ...a: A): R => withRules(sumOf(id), () => f(side(id), id, ...a));
  /** Dasselbe für einen Lauf: Es zählt die Fassung, mit der er begann. */ const inRun = <R>(runId: string, id: number, f: (s: Side) => R): R => withRules(releases.runSum(runId) ?? sumOf(id), () => f(side(id)));
  const begun = (r: RunStart, sum?: string) => { const id = r.players[0]?.accountId ?? 0, own = sum ?? sumOf(id); releases.runWith(r.id, own); return [id, own] as const; };
  /** Bucht Liegengebliebenes nach, jeden Lauf mit seinen Regeln */
  const recover = (only?: (runId: string) => boolean) => { const sum = { booked: 0, failed: 0 }; for (const s of probe_ || (!memory && existsSync(probeAt)) ? [main, probe()] : [main]) { const r = s.booking.recover((id, work) => withRules(releases.runSum(id) ?? (s === main ? standard.main : standard.probe), work), only); sum.booked += r.booked; sum.failed += r.failed; } return sum; };
  return {
    /** Vor der Auskunft Gescheitertes nachbuchen: Der Browser gleicht gleich danach mit der hier genannten Fassung ab. */ info: at((s, id) => { s.booking.retry(id, (run, work) => withRules(releases.runSum(run) ?? sumOf(id), work)); use(sumOf(id)); return { ...s.accounts.info(id), ...(id > 0 && dev.is(id) ? { dev: true as const } : {}) }; }),
    ...own(accounts, 'create', 'taken', 'credentials', 'login', 'session', 'logout', 'logoutOthers', 'setPassword', 'recover', 'setRecovery', 'devices'), remove: (id: number, pwHash: string) => { const r = accounts.remove(id, pwHash); social.forget(id); if (probe_ || (!memory && existsSync(probeAt))) people.forget(id); return r; }, /** Tägliches Aufräumen */ sweep: () => { social.sweep(); ladder.prune(); if (!memory) releases.sweep(); return accounts.sweep(); },
    saveRead: at((s, id, rev?: number) => s.saves.read(id, rev)), savePut: at((s, id, ...a: Tail<Saves['put']>) => s.saves.put(id, ...a)), saveKeep: at((s, id, ...a: Tail<Saves['keep']>) => s.saves.keep(id, ...a)), saveList: at((s, id) => s.saves.list(id)), saveRestore: at((s, id, ...a: Tail<Saves['restore']>) => s.saves.restore(id, ...a)), profile: at((s, id, rev?: number) => s.saves.profile(id, rev)),
    runOpen: (r: RunStart, sum?: string) => { const [id, own] = begun(r, sum); return withRules(own, () => side(id).booking.open(r)); }, runAdopt: (r: RunStart, from: Parameters<Booking['adopt']>[1], sum?: string) => { const [id, own] = begun(r, sum); return withRules(own, () => side(id).booking.adopt(r, from)); }, runKnown: (runId: string, id: number) => side(id).booking.known(runId, id),
    runCheckpoint: (runId: string, l: Parameters<Booking['checkpoint']>[1]) => side(l[0]?.accountId ?? 0).booking.checkpoint(runId, l), runBook: (runId: string, id: number, end: Parameters<Booking['book']>[2]) => inRun(runId, id, (s) => s.booking.book(runId, id, end)), runWear: (runId: string, id: number, ...a: Tail<Tail_<Booking['wear']>>) => inRun(runId, id, (s) => s.booking.wear(runId, id, ...a)),
    runCancel: (runId: string, id?: number) => { side(id ?? 0).booking.cancel(runId, id); }, runRecover: () => recover(), /** Eine Halle ist ausgefallen: Ihre Missionen mit dem letzten Zwischenstand verbuchen */ runLost: (missions: string[]) => recover((id) => missions.some((m) => id === m || id.startsWith(`${m}.`))), runUnseen: at((s, id) => s.booking.unseen(id)), runSeen: at((s, id, runIds: string[]) => s.booking.seen(id, runIds)),
    /** Charakter für einen Raum. Hier gerechnet, damit kein ganzer Stand in den Hauptfaden wandert; die Fassung zuerst, denn das Prüfen kostet. */ hero: (accountId: number, characterId: string, rev?: number, sum?: string) => withRules(sum ?? sumOf(accountId), () => { const x = side(accountId); if (x.saves.rev(accountId) < (rev ?? 0)) return 'no_save' as const; const s = x.saves.profile(accountId), h = heroOf(s.profile, characterId, s.rev); return typeof h === 'string' ? h : { ...h, claims: x.saves.claims(accountId, characterId) }; }),
    socialLoad: at((s, id) => s.social.load(id)), socialSeen: at((s, id) => s.social.seen(id)), friendAsk: at((s, id, ...a: Tail<Social['ask']>) => s.social.ask(id, ...a)), friendAnswer: at((s, id, ...a: Tail<Social['answer']>) => s.social.answer(id, ...a)), friendDrop: at((s, id, ...a: Tail<Social['drop']>) => s.social.drop(id, ...a)), friendBlock: at((s, id, ...a: Tail<Social['block']>) => s.social.block(id, ...a)),
    dmSay: at((s, id, ...a: Tail<Social['say']>) => s.social.say(id, ...a)), dmHistory: at((s, id, ...a: Tail<Social['history']>) => s.social.history(id, ...a)), dmRead: at((s, id, ...a: Tail<Social['read']>) => s.social.read(id, ...a)), report: at((s, id, ...a: Tail<Social['report']>) => s.social.report(id, ...a)), reports: social.reports.bind(social), mute: social.mute.bind(social),
    /** Kette des Tages */ ladderTop: (day: string, me: number) => side(me).ladder.top(day, { me }),
    /** Entwicklerrolle und Ablage des Editors, siehe worker/dev */ devIs: dev.is.bind(dev), devGrant: dev.grant.bind(dev), devRole: dev.role.bind(dev), devList: dev.list.bind(dev), devRevs: dev.revs.bind(dev), devRead: dev.read.bind(dev), devPut: dev.put.bind(dev), devDrop: dev.drop.bind(dev),
    roomsSave: booking.saveRooms.bind(booking), roomsTake: booking.takeRooms.bind(booking),
    /** Kartenerzeugung dauert bis zu einer Drittelsekunde und darf keinen Raum anhalten. `sum`: Fassung, zu der die Karte gehört */ map: (spec: MapSpec, sum?: string) => { if (spec.scene) throw new Error('Szenen gibt es nur allein im Browser'); return withRules(sum ?? standard.main, () => { const map = generateLevel(spec); return { map, nav: prepareNav(map), land: prepareTerrain(map) }; }); },
    /** nie zwei Sicherungen zugleich */ backup: (kind: BackupKind) => { const p = backing.then(() => backupDb(db, o.backups, kind, o.backupDays, new Date(), o.maxBytes)); backing = p.catch(() => {}); return p; },
    newAccounts: () => accounts.recent(), /** belegte Bytes: Datenbank, Sicherungen und die Dateien veröffentlichter Fassungen samt ihrer Kopie */ used: () => db.bytes + backupBytes(o.backups) + 2 * releases.used(), tight: (v: boolean) => { saves.tight = v; },
    /** Veröffentlichte Fassungen, siehe release/store. `relRules`: Diese Summen gelten ab jetzt im echten Spiel und in der Testfassung */ relRules: (s: { main: string; probe: string }) => { Object.assign(standard, s); if (!s.main && !s.probe) use(''); }, relSections: releases.sections.bind(releases),
    relStand: releases.stand.bind(releases), relList: releases.list.bind(releases), relLogs: releases.logs.bind(releases), relNote: releases.note.bind(releases), relOne: releases.one.bind(releases), relCreate: releases.create.bind(releases), relForCheck: releases.forCheck.bind(releases), relChecked: releases.checked.bind(releases), relUnfinished: releases.unfinished.bind(releases), relContent: releases.content.bind(releases), relServed: releases.served.bind(releases), relLingering: releases.lingering.bind(releases), relNotes: releases.notes.bind(releases), relRename: releases.rename.bind(releases),
    relPublish: releases.publish.bind(releases), relBack: releases.back.bind(releases), relPlan: releases.plan.bind(releases), relProbe: releases.probe.bind(releases), relPower: releases.power.bind(releases), relStarting: releases.starting.bind(releases), relSteady: releases.steady.bind(releases), relRemove: releases.remove.bind(releases), relInvite: releases.invite.bind(releases), relAccept: releases.accept.bind(releases), relGuests: releases.guests.bind(releases), relMissing: releases.missing.bind(releases), relUsed: releases.used.bind(releases), relRoom: releases.room.bind(releases), relAdd: releases.add.bind(releases),
    /** Testspieler: legt das Ebenbild eines Kontos in der Testdatenbank an */ probeEnter: people.enter.bind(people), /** Kennzeichen der laufenden Testdatenbank */ probeToken: () => probe().db.line, probeCopy: (id: number) => withRules(standard.probe, () => people.copy(id)), probeEnd: () => { const p = probe_; probe_ = null; p?.db.close(); if (!memory) people.wipe(probeAt); },
    stats: () => ({ accounts: accounts.count(), neueKonten: accounts.recent(), belegt: db.bytes + backupBytes(o.backups) + 2 * releases.used(), schema: db.version, dbBytes: memory ? 0 : statSync(o.db).size, setbacks: saves.setbacks, /** höchste Formatfassung unter den aktuellen Ständen: Ein Dienst, der sie nicht kennt, darf nicht übernehmen */ format: db.get<{ f: number | null }>('SELECT max(s.format) f FROM saves s JOIN accounts a ON a.id=s.account_id AND a.save_rev=s.rev')!.f ?? 0, lastBackup: lastBackup(o.backups) }),
    close: async () => { await backing; probe_?.db.close(); db.close(); },
  };
}
/** Argumente nach der Kontonummer */ type Tail<F extends (...a: never[]) => unknown> = Parameters<F> extends [unknown, ...infer R] ? R : never;
/** Funktion ohne ihr erstes Argument */ type Tail_<F extends (...a: never[]) => unknown> = (...a: Tail<F>) => ReturnType<F>;
export type Jobs = ReturnType<typeof createJobs>;
/** Dieselben Aufträge von außerhalb des Fadens: immer als Versprechen */
export type Helper = { [K in keyof Jobs]: (...a: Parameters<Jobs[K]>) => Promise<Awaited<ReturnType<Jobs[K]>>> };
export const paths = (home: string) => ({ db: join(home, 'daten', 'spiel.db'), backups: join(home, 'sicherungen'), log: join(home, 'logs', 'dienst.log'), socket: join(home, 'lauf', 'steuerung.sock'), /** Dateien veröffentlichter Fassungen */ files: join(home, 'daten', 'inhalt'), /** Ergebnis der Selbstprüfung vor einem Programm-Update (steuerung.ts, `probe`) */ checked: join(home, 'lauf', 'inhalt-geprueft.json') });
