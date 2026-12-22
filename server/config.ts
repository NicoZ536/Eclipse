import { existsSync, realpathSync } from 'node:fs';
import { join, resolve } from 'node:path';

export interface Config {
  /** Ordner des Dienstes: Daten, Sicherungen, Protokoll, Steuersockel */ home: string;
  /** lauscht nur auf 127.0.0.1; davor steht der vorhandene Webserver */ port: number;
  /** Unterpfad der Webseite, beginnt und endet mit `/` */ base: string;
  /** erlaubte Ursprünge, z. B. `https://spiel.example.org` */ origins: string[];
  /** gebaute Spielseite */ web: string; /** Seiten älterer Fassungen: deren `assets/` bleiben für offene Seiten abrufbar */ oldWeb: string[];
  registration: 'open' | 'closed'; /** neue Konten in 24 Stunden, über alle Anschlüsse */ newAccounts: number; maxRooms: number; /** Räume, die von einem Anschluss aus zugleich offen sein dürfen */ roomsPerAddress: number; backupDays: number;
  /** Datenbank und Sicherungen zusammen; darüber gibt es keine neuen Konten und weniger ältere Fassungen */ storageMb: number;
  /** Zahl eigener Weiterleiter vor dem Dienst; `X-Forwarded-For` zählt nur von 127.0.0.1 */ proxies: number;
  /** Cookie nur über HTTPS; aus nur bei einem Ursprung auf dem eigenen Rechner */ secure: boolean; cookie: string;
}
export class ConfigError extends Error {}

const whole = (env: NodeJS.ProcessEnv, key: string, d: number, lo: number, hi: number) => {
  const raw = env[key]?.trim(); if (!raw) return d; const n = Number(raw); if (!Number.isInteger(n) || n < lo || n > hi) throw new ConfigError(`${key} muss eine ganze Zahl von ${lo} bis ${hi} sein, nicht „${raw}“.`); return n;
};
/** `/Eclipse`, `Eclipse/`, leer … → `/Eclipse/` oder `/` */
export function cleanBase(raw: string | undefined): string {
  const parts = (raw ?? '').trim().split('/').filter(Boolean); if (parts.some((p) => !/^[A-Za-z0-9._~-]+$/.test(p) || /^\.+$/.test(p))) throw new ConfigError('ECLIPSE_BASE darf nur Buchstaben, Ziffern, Punkt, Strich und Schrägstrich enthalten, z. B. /Eclipse/.');
  return parts.length ? `/${parts.join('/')}/` : '/';
}
/** Verweise einmal beim Start auflösen: Beim Umschalten zeigt `aktuell` schon auf die neue Fassung, während dieser Dienst noch die alte ausliefert. */
const real = (p: string) => { try { return realpathSync(resolve(p)); } catch { return resolve(p); } };
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/;
/** Liest die Einstellungen aus der Umgebung; `<home>/einstellungen.env` ergänzt, was dort fehlt. */
export function readConfig(env: NodeJS.ProcessEnv = process.env, here = process.cwd()): Config {
  const home = resolve(env.ECLIPSE_HOME?.trim() || here), file = join(home, 'einstellungen.env'); if (env === process.env && existsSync(file)) process.loadEnvFile(file);
  const base = cleanBase(env.ECLIPSE_BASE), port = whole(env, 'ECLIPSE_PORT', 8790, 0, 65535);
  const origins = (env.ECLIPSE_ORIGIN ?? '').split(',').map((s) => s.trim()).filter(Boolean).map((s) => {
    let u: URL; try { u = new URL(s); } catch { throw new ConfigError(`ECLIPSE_ORIGIN: „${s}“ ist keine Adresse wie https://spiel.example.org.`); }
    if (u.protocol !== 'https:' && !LOCAL.test(u.hostname)) throw new ConfigError('ECLIPSE_ORIGIN muss mit https:// beginnen. Ohne Verschlüsselung gingen Passwörter lesbar über die Leitung.'); return u.origin;
  });
  if (!origins.length) throw new ConfigError('ECLIPSE_ORIGIN fehlt: die öffentliche Adresse der Webseite, z. B. https://spiel.example.org.');
  const secure = origins.some((o) => o.startsWith('https:')), registration = env.ECLIPSE_REGISTRATION?.trim() || 'open'; if (registration !== 'open' && registration !== 'closed') throw new ConfigError('ECLIPSE_REGISTRATION ist open oder closed.');
  return {
    home, port, base, origins, web: real(env.ECLIPSE_WEB?.trim() || join(home, 'aktuell', 'web')), oldWeb: (env.ECLIPSE_OLD_WEB ?? join(home, 'vorige', 'web')).split(',').map((s) => s.trim()).filter(Boolean).map(real),
    registration, newAccounts: whole(env, 'ECLIPSE_NEW_ACCOUNTS_PER_DAY', 100, 0, 100_000), storageMb: whole(env, 'ECLIPSE_MAX_STORAGE_MB', 2048, 100, 1_000_000), roomsPerAddress: whole(env, 'ECLIPSE_ROOMS_PER_ADDRESS', 2, 1, 64), maxRooms: whole(env, 'ECLIPSE_MAX_ROOMS', 4, 0, 64), backupDays: whole(env, 'ECLIPSE_BACKUP_DAYS', 14, 1, 365), proxies: whole(env, 'ECLIPSE_PROXIES', 1, 0, 5), secure,
    // Eindeutig, weil derselbe Ursprung andere Seiten trägt. `__Host-` verlangt Path=/, im Unterpfad gilt `__Secure-`.
    cookie: secure ? (base === '/' ? '__Host-rogue-duo-eclipse' : '__Secure-rogue-duo-eclipse') : 'rogue-duo-eclipse-lokal',
  };
}
