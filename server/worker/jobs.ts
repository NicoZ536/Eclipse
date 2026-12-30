import { Ladder } from './ladder';
import type { MapSpec } from '../../src/contracts/sim';
import { generateLevel } from '../../src/sim/world/generator';
import '../../src/pack/content/rules'; // eingespielter Inhalt des Editors
import { prepareNav } from '../../src/sim/ai/nav';
import { prepareTerrain } from '../../src/sim/world/rescue';
import { statSync } from 'node:fs';
import { join } from 'node:path';
import { heroOf } from '../rooms/hero';
import { Accounts } from './accounts';
import { type BackupKind, backupBytes, backupDb, lastBackup } from './backup';
import { Booking } from './booking';
import { Db } from './db';
import { Dev } from './dev';
import { Saves } from './saves';
import { Social } from './social';

export interface JobOptions { db: string; backups: string; backupDays: number; /** Datenbank und Sicherungen zusammen */ maxBytes?: number; now?: () => number }
/** Alle Aufträge des Helfers. Gewöhnliche Funktionen: Tests rufen sie direkt, der Dienst über einen eigenen Faden. */
export function createJobs(o: JobOptions) {
  const db = new Db(o.db), saves = new Saves(db, o.now), accounts = new Accounts(db, saves, o.now), booking = new Booking(db, saves, o.now), social = new Social(db, o.now), ladder = new Ladder(db, o.now), dev = new Dev(db, o.now); let backing: Promise<unknown> = Promise.resolve();
  const own = <T extends object, K extends keyof T>(t: T, ...k: K[]) => Object.fromEntries(k.map((x) => [x, (t[x] as (...a: unknown[]) => unknown).bind(t)])) as Pick<T, K>;
  return {
    /** Vor der Auskunft Gescheitertes nachbuchen: Der Browser gleicht gleich danach mit der hier genannten Fassung ab. */ info: (id: number) => { booking.retry(id); return { ...accounts.info(id), ...(dev.is(id) ? { dev: true as const } : {}) }; },
    ...own(accounts, 'create', 'taken', 'credentials', 'login', 'session', 'logout', 'logoutOthers', 'setPassword', 'recover', 'setRecovery', 'devices'), remove: (id: number, pwHash: string) => { const r = accounts.remove(id, pwHash); social.forget(id); return r; }, /** Tägliches Aufräumen */ sweep: () => { social.sweep(); ladder.prune(); return accounts.sweep(); },
    saveRead: saves.read.bind(saves), savePut: saves.put.bind(saves), saveKeep: saves.keep.bind(saves), saveList: saves.list.bind(saves), saveRestore: saves.restore.bind(saves), profile: saves.profile.bind(saves),
    runOpen: booking.open.bind(booking), runAdopt: booking.adopt.bind(booking), runKnown: booking.known.bind(booking), runCheckpoint: booking.checkpoint.bind(booking), runBook: booking.book.bind(booking), runWear: booking.wear.bind(booking), runCancel: booking.cancel.bind(booking), runRecover: booking.recover.bind(booking), runUnseen: booking.unseen.bind(booking), runSeen: booking.seen.bind(booking),
    /** Charakter für einen Raum. Hier gerechnet, damit kein ganzer Stand in den Hauptfaden wandert; die Fassung zuerst, denn das Prüfen kostet. */ hero: (accountId: number, characterId: string, rev = 0) => { if (saves.rev(accountId) < rev) return 'no_save' as const; const s = saves.profile(accountId), h = heroOf(s.profile, characterId, s.rev); return typeof h === 'string' ? h : { ...h, claims: saves.claims(accountId, characterId) }; },
    socialLoad: social.load.bind(social), socialSeen: social.seen.bind(social), friendAsk: social.ask.bind(social), friendAnswer: social.answer.bind(social), friendDrop: social.drop.bind(social), friendBlock: social.block.bind(social),
    dmSay: social.say.bind(social), dmHistory: social.history.bind(social), dmRead: social.read.bind(social), report: social.report.bind(social), reports: social.reports.bind(social), mute: social.mute.bind(social),
    /** Kette des Tages */ ladderTop: (day: string, me: number) => ladder.top(day, { me }),
    /** Entwicklerrolle und Ablage des Editors, siehe worker/dev */ devIs: dev.is.bind(dev), devGrant: dev.grant.bind(dev), devRole: dev.role.bind(dev), devList: dev.list.bind(dev), devRevs: dev.revs.bind(dev), devRead: dev.read.bind(dev), devPut: dev.put.bind(dev), devDrop: dev.drop.bind(dev),
    roomsSave: booking.saveRooms.bind(booking), roomsTake: booking.takeRooms.bind(booking),
    /** Kartenerzeugung dauert bis zu einer Drittelsekunde und darf keinen Raum anhalten */ map: (spec: MapSpec) => { if (spec.scene) throw new Error('Szenen gibt es nur allein im Browser'); const map = generateLevel(spec); return { map, nav: prepareNav(map), land: prepareTerrain(map) }; },
    /** nie zwei Sicherungen zugleich */ backup: (kind: BackupKind) => { const p = backing.then(() => backupDb(db, o.backups, kind, o.backupDays, new Date(), o.maxBytes)); backing = p.catch(() => {}); return p; },
    newAccounts: () => accounts.recent(), /** belegte Bytes: Datenbank und Sicherungen */ used: () => db.bytes + backupBytes(o.backups), tight: (v: boolean) => { saves.tight = v; },
    stats: () => ({ accounts: accounts.count(), neueKonten: accounts.recent(), belegt: db.bytes + backupBytes(o.backups), schema: db.version, dbBytes: o.db === ':memory:' ? 0 : statSync(o.db).size, setbacks: saves.setbacks, /** höchste Formatfassung unter den aktuellen Ständen: Ein Dienst, der sie nicht kennt, darf nicht übernehmen */ format: db.get<{ f: number | null }>('SELECT max(s.format) f FROM saves s JOIN accounts a ON a.id=s.account_id AND a.save_rev=s.rev')!.f ?? 0, lastBackup: lastBackup(o.backups) }),
    close: async () => { await backing; db.close(); },
  };
}
export type Jobs = ReturnType<typeof createJobs>;
/** Dieselben Aufträge von außerhalb des Fadens: immer als Versprechen */
export type Helper = { [K in keyof Jobs]: (...a: Parameters<Jobs[K]>) => Promise<Awaited<ReturnType<Jobs[K]>>> };
export const paths = (home: string) => ({ db: join(home, 'daten', 'spiel.db'), backups: join(home, 'sicherungen'), log: join(home, 'logs', 'dienst.log'), socket: join(home, 'lauf', 'steuerung.sock') });
