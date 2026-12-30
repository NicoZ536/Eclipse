import { type Server, connect, createServer } from 'node:net';
import { chmodSync, mkdirSync, rmSync } from 'node:fs';
import { dirname } from 'node:path';
import type { Service } from './service';
import { Fault } from './fault';

/** so lange gilt eine Sperre neuer Expeditionen ohne Erneuerung */ const LEASE = 60_000;
/** Örtliche Steuerung über einen Socket, den nur der Nutzer des Dienstes erreicht. Eine Zeile JSON hin, eine zurück. */
export type AdminCommand = { cmd: 'status' } | { cmd: 'sichern'; art: 'taeglich' | 'vor-update' } | { cmd: 'code'; name: string } | { cmd: 'leerlaufen'; an: boolean } | { cmd: 'meldungen' } | { cmd: 'stumm'; name: string; stunden: number } | /** Entwicklerrolle; `an` fehlt = nur nachsehen */ { cmd: 'entwickler'; an?: boolean } | /** veröffentlichter Inhalt; `an` fehlt = nur nachsehen */ { cmd: 'inhalt'; an?: boolean };
export function startAdmin(path: string, s: Service, hold = LEASE): Promise<Server> {
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 }); rmSync(path, { force: true }); // Rest eines Absturzes; der Port war zu diesem Zeitpunkt schon unser
  // Die Sperre gilt nur auf Zeit: Bricht das Skript ab (Verbindung weg, Rechner zu), nimmt der Dienst sie von selbst zurück.
  let lease: ReturnType<typeof setTimeout> | null = null; const drain = (v: boolean) => { if (lease) clearTimeout(lease); lease = v ? setTimeout(() => s.drain(false), hold) : null; lease?.unref(); s.drain(v); };
  const run = async (c: AdminCommand): Promise<unknown> => {
    switch (c.cmd) { case 'status': return s.stats(); case 'sichern': return s.backup(c.art === 'vor-update' ? 'vor-update' : 'taeglich'); case 'code': return { code: await s.recoveryCode(String(c.name)) }; case 'leerlaufen': drain(!!c.an); return { runs: s.rooms.status().runs }; case 'meldungen': return s.helper.reports(); case 'entwickler': if (typeof c.an === 'boolean') await s.helper.devGrant(c.an); return s.helper.devRole(); case 'inhalt': return typeof c.an === 'boolean' ? s.releases.power(c.an) : s.releases.brief(); case 'stumm': { const h = Number(c.stunden); if (!Number.isFinite(h) || h < 0 || h > 8760) throw new Error('Die Dauer ist eine Zahl von 0 bis 8760 Stunden.'); return s.mute(String(c.name), h); } default: throw new Error('Unbekannter Befehl'); }
  };
  const server = createServer((c) => { let text = '', done = false; c.setTimeout(120_000, () => c.destroy()); c.on('error', () => c.destroy()); c.on('data', async (d) => {
    text += d; if (done || (!text.includes('\n') && text.length < 4096)) return; done = true; let out: object; try { out = { ok: true, value: await run(JSON.parse(text)) }; } catch (e) { out = { ok: false, message: e instanceof Fault && e.code === 'not_found' ? 'Kein Konto mit diesem Namen.' : e instanceof Error ? e.message.split('\n')[0] : String(e) }; } c.end(`${JSON.stringify(out)}\n`);
  }); });
  return new Promise((ok, no) => { server.once('error', no); server.listen(path, () => { chmodSync(path, 0o600); ok(server); }); });
}
export function askAdmin<T>(path: string, c: AdminCommand): Promise<T> {
  return new Promise((ok, no) => { let text = ''; const s = connect(path, () => s.write(`${JSON.stringify(c)}\n`)); s.setEncoding('utf8'); s.on('data', (d) => { text += d; }); s.on('error', () => no(new Error('Der Dienst antwortet nicht. Läuft er?'))); s.on('end', () => { try { const r = JSON.parse(text) as { ok: boolean; value: T; message?: string }; if (r.ok) ok(r.value); else no(new Error(r.message)); } catch { no(new Error('Unverständliche Antwort des Dienstes.')); } }); });
}
