import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { SAVE_VERSION } from '../src/contracts/meta';
import { newCharacter, newProfile } from '../src/meta/profile';
import { seal } from '../src/meta/saving/envelope';
import type { Config } from './config';
import { fileLog } from './log';
import { createRooms } from './rooms';
import { startService } from './service';
import { unpack } from './worker/backup';
import { threadHelper } from './worker/helper';

/**
 * Selbstprüfung vor dem Umschalten: diese Fassung auf einer Kopie der Datenbank und einem freien örtlichen Port. Legt ein Konto an, speichert,
 * liest zurück, prüft Startseite und Sicherung. Der laufende Dienst und seine Daten bleiben unberührt.
 */
export async function probe(web: string, copyOf: string | null, dir: string): Promise<string> {
  rmSync(dir, { recursive: true, force: true }); const db = join(dir, 'daten', 'spiel.db'), origin = 'http://localhost', config: Config = { home: dir, port: 0, base: '/probe/', origins: [origin], web, oldWeb: [], registration: 'open', newAccounts: 10, maxRooms: 1, roomsPerAddress: 1, storageMb: 1_000_000, backupDays: 1, proxies: 0, secure: false, cookie: 'rogue-duo-eclipse-lokal' };
  const { mkdirSync } = await import('node:fs'); mkdirSync(join(dir, 'daten'), { recursive: true, mode: 0o700 }); if (copyOf) await unpack(copyOf, db);
  const helper = await threadHelper(new URL('./worker.mjs', import.meta.url), { db, backups: join(dir, 'sicherungen'), backupDays: 1 }, (e) => { console.error(e); }), before = await helper.stats(); if (before.format > SAVE_VERSION) { await helper.close(); throw new Error(`In der Datenbank liegen Spielstände der Fassung ${before.format}, dieser Dienst kennt nur ${SAVE_VERSION}.`); }
  const s = await startService({ config, helper, log: fileLog(join(dir, 'probe.log')), createRooms }), at = `http://127.0.0.1:${s.port}/probe/`; let cookie = '';
  const ask = async (path: string, init: RequestInit = {}, want = 200) => { const r = await fetch(at + path, { ...init, headers: { origin, cookie, ...(init.headers as Record<string, string>) }, redirect: 'manual' }); if (r.status !== want) throw new Error(`${init.method ?? 'GET'} ${path || 'Startseite'}: ${r.status} statt ${want} ${(await r.text()).slice(0, 200)}`); const c = r.headers.get('set-cookie'); if (c) cookie = c.split(';')[0]!; return r; };
  try {
    const html = await (await ask('')).text(); for (const f of [...html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)].slice(0, 12)) await (await ask(f[1]!)).arrayBuffer(); const status = (await (await ask('api/status')).json()) as { build: string };
    const json = (b: object): RequestInit => ({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }), name = `Probe${Math.random().toString(36).slice(2, 8)}`; await ask('api/register', json({ name, password: `probe-${Math.random()}` }), 201);
    const p = newProfile(); p.characters.push(newCharacter('Probe', 'guardian')); p.activeCharacter = p.characters[0]!.id; const text = seal(p, 1, 'probe', Date.now());
    await ask('api/save', { method: 'PUT', headers: { 'if-match': '"0"' }, body: text }); if ((await (await ask('api/save')).text()) !== text) throw new Error('Der Spielstand kam verändert zurück.'); await ask('api/save', { method: 'PUT', headers: { 'if-match': '"0"' }, body: text }, 409);
    await s.backup('taeglich'); const after = await helper.stats(); if (after.accounts !== before.accounts + 1) throw new Error('Kontenzahl stimmt nicht.'); return `${status.build} · Schema ${after.schema} · ${before.accounts} Konten`;
  } finally { await s.stop(); rmSync(dir, { recursive: true, force: true }); }
}
