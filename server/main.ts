import { ConfigError, readConfig } from './config';
import { fileLog } from './log';
import { existsSync } from 'node:fs';
import { createServer } from 'node:net';
import { askAdmin, startAdmin } from './admin';
import { createRooms } from './rooms';
import { startService } from './service';
import { hasBackups } from './worker/backup';
import { masterThreads } from './threads';
import { threadHelper } from './worker/thread';
import { paths } from './worker/paths';

/** Vor dem Öffnen der Datenbank: Ein zweiter Start darf an ihr nichts verändern. */
const portFree = (port: number) => new Promise<boolean>((ok) => { const s = createServer(); s.once('error', () => ok(false)); s.listen({ port, host: '127.0.0.1', exclusive: true }, () => s.close(() => ok(true))); });
/** Endet mit 78, wenn nur ein Mensch helfen kann (Einstellung falsch, Port belegt): systemd versucht es dann nicht erneut. */
const HOPELESS = 78;
async function main() {
  process.umask(0o077); const config = readConfig(), at = paths(config.home), log = fileLog(process.env.ECLIPSE_LOG === 'stdout' ? null : at.log); let die: (code: number) => void = (c) => process.exit(c);
  const busy = () => new ConfigError(`Port ${config.port} ist belegt. Der Dienst weicht nicht aus: Trage in einstellungen.env einen freien ECLIPSE_PORT ein und passe den Webserver an.`);
  if (!(await portFree(config.port))) throw busy(); if (await askAdmin(at.socket, { cmd: 'status' }).then(() => true, () => false)) throw new ConfigError('In diesem Ordner läuft der Dienst schon.');
  // Ohne diese Prüfung begänne der Dienst still mit einer leeren Datenbank, und deren Sicherungen verdrängten nach und nach die brauchbaren.
  if (!existsSync(at.db) && hasBackups(at.backups)) throw new ConfigError(`${at.db} fehlt, aber es gibt Sicherungen. Stelle die letzte wieder her: eclipse wiederherstellen. Soll alles leer beginnen, benenne zuerst den Ordner ${at.backups} um.`);
  const helper = await threadHelper(new URL('./worker.mjs', import.meta.url), { db: at.db, backups: at.backups, backupDays: config.backupDays, maxBytes: config.storageMb * 1e6 }, (e) => { log.error('helfer', e); die(1); });
  // Gleich danach: Mit dem zweiten Faden gibt der Hauptfaden das Recht ab, weitere zu starten (deploy/schranke.mjs).
  const threads = masterThreads(new URL('./meister.mjs', import.meta.url), (e) => { log.error('werkmeister', e); die(1); });
  const service = await startService({ config, helper, log, createRooms, threads }).catch(async (e: NodeJS.ErrnoException) => {
    await threads.close(); await helper.close().catch(() => {}); throw e.code === 'EADDRINUSE' ? busy() : e;
  });
  const admin = await startAdmin(at.socket, service); let ending = false;
  const end = (code: number) => { if (ending) return; ending = true; admin.close(); setTimeout(() => { log('ende erzwungen'); process.exit(code || 1); }, 45_000).unref(); service.stop(code === 0).then(() => process.exit(code), (e) => { log.error('ende', e); process.exit(1); }); }; die = end;
  for (const s of ['SIGTERM', 'SIGINT'] as const) process.on(s, () => end(0));
  // Ein unerwarteter Fehler reißt nicht alle Räume mit; er steht im Protokoll. Einen zerstörten Zustand erkennt der Raumteil selbst.
  process.on('unhandledRejection', (e) => log.error('unbehandelt', e)); process.on('uncaughtException', (e) => { log.error('absturz', e); end(1); });
  console.log(`Eclipse läuft auf 127.0.0.1:${service.port}${config.base}`);
}
main().catch((e) => { console.error(e instanceof ConfigError ? e.message : e); process.exit(e instanceof ConfigError ? HOPELESS : 1); });
