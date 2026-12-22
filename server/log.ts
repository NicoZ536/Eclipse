import { appendFileSync, existsSync, mkdirSync, renameSync, statSync, unlinkSync } from 'node:fs';
import { dirname } from 'node:path';

/** Protokoll: Vorgang, Kontonummer, Ergebnis, Dauer. Nie Passwort, Code, Cookie, Anfragekörper oder eingegebener Name. */
export interface Log { (event: string, fields?: Record<string, string | number | boolean | null | undefined>): void; error(event: string, e: unknown): void }
const FILES = 5, BYTES = 5_000_000;
export function fileLog(path: string | null, now: () => number = Date.now): Log {
  if (path) mkdirSync(dirname(path), { recursive: true, mode: 0o700 }); let size = path && existsSync(path) ? statSync(path).size : 0;
  const line = (s: string) => {
    if (!path) return void console.log(s); const text = `${s}\n`;
    try {
      if (size + text.length > BYTES) { for (let i = FILES - 1; i >= 1; i--) { const from = i === 1 ? path : `${path}.${i - 1}`; if (existsSync(from)) renameSync(from, `${path}.${i}`); } if (existsSync(`${path}.${FILES}`)) unlinkSync(`${path}.${FILES}`); size = 0; }
      appendFileSync(path, text, { mode: 0o600 }); size += Buffer.byteLength(text);
    } catch (e) { console.error('Protokoll nicht beschreibbar', e); }
  };
  const log = ((event, fields = {}) => line(`${new Date(now()).toISOString()} ${event}${Object.entries(fields).filter(([, v]) => v !== undefined).map(([k, v]) => ` ${k}=${String(v).replace(/[\r\n]/g, ' ')}`).join('')}`)) as Log;
  log.error = (event, e) => line(`${new Date(now()).toISOString()} FEHLER ${event} ${e instanceof Error ? (e.stack ?? e.message).replace(/\n\s*/g, ' | ') : String(e)}`); return log;
}
/** Adresse nur gekürzt: IPv4 /24, IPv6 /48 */
export const shortIp = (ip: string) => (ip.includes(':') ? `${ip.split(':').slice(0, 3).join(':')}::` : ip.replace(/\.\d+$/, '.x'));
