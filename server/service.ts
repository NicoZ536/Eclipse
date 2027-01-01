import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { existsSync, mkdirSync } from 'node:fs';
import { ROOM_PROTOCOL, type ServerInfo } from '../src/contracts/net';
import { SAVE_VERSION } from '../src/contracts/meta';
import { Prover, accountRoutes } from './api/account';
import { devRoutes } from './api/dev';
import { releaseRoutes } from './api/release';
import { saveRoutes } from './api/save';
import type { Clock } from './auth/throttle';
import { newRecoveryCode, recoveryHash } from './auth/password';
import type { Config } from './config';
import { FAULT } from './fault';
import { type Route, createHttp } from './http';
import type { Log } from './log';
import type { CreateRooms, RoomPort } from './ports';
import { ReleaseService } from './release/service';
import { Site } from './static';
import type { Threads } from './threads';
import { freeBytes } from './worker/backup';
import type { Helper } from './worker/jobs';
import { paths } from './worker/paths';

export interface Service { port: number; build: string; rooms: RoomPort; helper: Helper; drain(v: boolean): void; draining(): boolean; info(): ServerInfo; stats(): Promise<Record<string, unknown>>; recoveryCode(name: string): Promise<string>; /** Schreibverbot für so viele Stunden, 0 hebt es auf */ mute(name: string, hours: number): Promise<{ until: number }>; backup(kind: 'taeglich' | 'vor-update' | 'vor-inhalt'): Promise<{ file: string; bytes: number }>; /** veröffentlichter Inhalt */ releases: ReleaseService; /** `orderly`: gewollt angehalten, nicht nach einem Fehler */ stop(orderly?: boolean): Promise<void> }
export interface ServiceDeps { config: Config; helper: Helper; log: Log; createRooms: CreateRooms; now?: Clock; perMinute?: number; /** weitere Fäden; ohne sie (Tests) prüft der Dienst Fassungen selbst und kennt keine Hallen */ threads?: Threads; /** Schritte je Gebiet in der Prüfung einer Fassung, nur für Tests */ play?: number }
/** Unter dieser Grenze nimmt der Dienst keine neuen Konten mehr an und hebt weniger ältere Fassungen auf; Spielstände speichert er weiterhin. */ const TIGHT = 500e6;

/** Setzt alles zusammen und lauscht. Bei belegtem Port wirft `listen` (`EADDRINUSE`); ausgewichen wird nie. */
export async function startService(d: ServiceDeps): Promise<Service> {
  const { config, helper, log } = d, site = new Site(config.web, config.oldWeb), from = Date.now(); let draining = false, tight = false, backupFault: string | null = null; let rooms!: RoomPort; if (!existsSync(config.home)) mkdirSync(config.home, { recursive: true, mode: 0o700 });
  const look = async () => { let free = Infinity; try { free = freeBytes(config.home); } catch { /* Dateisystem ohne Auskunft */ } const now = free < TIGHT || (await helper.used()) > config.storageMb * 1e6; if (now !== tight) { log('platz', { knapp: now }); tight = now; await helper.tight(now); } }; await look();
  const open = () => config.registration === 'open' && !tight, routes = new Map<string, Route>();
  const info = (): ServerInfo => { const r = rooms.status(); return { ok: true, build: site.build, protocol: ROOM_PROTOCOL, saveVersion: SAVE_VERSION, registration: open(), draining, rooms: { open: r.open, max: r.max } }; };
  routes.set('GET status', async () => info());
  const prover = new Prover(helper, d.now); let releases!: ReleaseService;
  for (const [k, v] of [...accountRoutes({ helper, prover, registration: open, perDay: config.newAccounts, ended: (ids) => { if (ids.length) rooms.sessionsEnded(ids); }, removed: (id) => rooms.accountGone?.(id), now: d.now }), ...saveRoutes(helper, d.now), ...devRoutes(helper, () => site.build), ...releaseRoutes({ helper, prover, releases: () => releases, dir: paths(config.home).files, now: d.now })]) routes.set(k, v);
  const server: Server = createHttp({ config, log, site, helper, routes, rooms: () => rooms, releases: () => releases, perMinute: d.perMinute });
  // Zuerst der Port: Ist er belegt, soll dieser Start nichts verändern (auch keine offenen Läufe verbuchen).
  await new Promise<void>((ok, no) => { server.once('error', no); server.listen({ port: config.port, host: '127.0.0.1', exclusive: true }, () => { server.off('error', no); ok(); }); });
  rooms = { upgrade: (_q, s) => { s.destroy(); }, sessionsEnded: () => {}, status: () => ({ open: 0, max: 0, players: 0, runs: 0 }), drain: () => {}, stop: async () => {} };
  // Der Inhalt zuerst: Läufe werden mit den Regeln nachgebucht, mit denen sie begannen, und kein Spieler soll eine Seite ohne ihn bekommen.
  const backup = async (kind: 'taeglich' | 'vor-update' | 'vor-inhalt') => { try { const r = await helper.backup(kind); backupFault = null; log('sicherung', { art: kind, bytes: r.bytes }); return r; } catch (e) { backupFault = e instanceof Error ? e.message.split('\n')[0]! : String(e); log.error('sicherung', e); throw e; } };
  releases = new ReleaseService({ helper, log, config, site, threads: d.threads ?? null, now: d.now ?? Date.now, backup, halls: () => rooms.status().halls ?? 0, endProbe: async (sum) => { await rooms.endProbe?.(sum); }, play: d.play }); await releases.start();
  const late = await helper.runRecover(); if (late.booked || late.failed) log('nachgebucht', late); rooms = await d.createRooms({ config, log, build: site.build, helper, content: releases, threads: d.threads }); for (const [k, v] of rooms.routes ?? []) routes.set(k, v);
  /** Täglich 4:17 Uhr; war der Dienst da aus, holt er es nach. */
  let next = 0; const daily = async () => {
    await look(); if (Date.now() < next) return; const now = new Date(), due = new Date(now); due.setHours(4, 17, 0, 0); if (due > now) due.setDate(due.getDate() - 1); const last = (await helper.stats()).lastBackup; if (last && last.at >= due.getTime()) { due.setDate(due.getDate() + 1); next = due.getTime(); return; }
    next = Date.now() + 36e5; await helper.sweep(); await backup('taeglich').catch(() => {}); // nach einem Fehler in einer Stunde erneut
  };
  const timers = [setTimeout(() => void daily().catch((e) => log.error('täglich', e)), 20_000), setInterval(() => void daily().catch((e) => log.error('täglich', e)), 60_000)]; for (const t of timers) t.unref();
  let stopping: Promise<void> | null = null; const port = (server.address() as AddressInfo).port; log('start', { bau: site.build.slice(0, 60), port, basis: config.base });
  return {
    port, build: site.build, releases, get rooms() { return rooms; }, helper, info, draining: () => draining, backup, drain: (v) => { if (v !== draining) { draining = v; rooms.drain(v); log('leerlaufen', { an: v }); } },
    stats: async () => ({ fassung: process.env.ECLIPSE_VERSION ?? null, ...info(), ...rooms.status(), ...(await helper.stats()), seit: from, speicherMB: Math.round(process.memoryUsage().rss / 1e6), freiMB: Math.round(freeBytes(config.home) / 1e6), knapp: tight, grenzeMB: config.storageMb, sicherungFehler: backupFault }),
    recoveryCode: async (name) => { const a = await helper.credentials({ name }); if (!a) throw FAULT.missing(); const code = newRecoveryCode(); await helper.setRecovery(a.id, null, recoveryHash(code)); log('code', { konto: a.id }); return code; },
    mute: async (name, hours) => { const m = await helper.mute(name, hours); rooms.mute?.(m.id, m.until); log('stumm', { konto: m.id, stunden: hours }); return { until: m.until }; },
    /** Reihenfolge: nichts Neues annehmen, Läufe verbuchen, offene Anfragen ausklingen lassen, Datenbank schließen */
    stop: (orderly = false) => (stopping ??= (async () => {
      for (const t of timers) clearTimeout(t); releases.stop(); if (orderly) await releases.leaving().catch((e) => log.error('inhalt', e)); server.close(); try { await rooms.stop(); } catch (e) { log.error('räume anhalten', e); } server.closeIdleConnections();
      for (let i = 0; i < 50 && (await new Promise<number>((ok) => server.getConnections((_e, n) => ok(n)))) > 0; i++) { server.closeIdleConnections(); await new Promise((r) => setTimeout(r, 100)); } server.closeAllConnections(); await d.threads?.close(); await helper.close(); log('ende');
    })()),
  };
}
