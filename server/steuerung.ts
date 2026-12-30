import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { askAdmin } from './admin';
import { DEV_NAME } from './auth/dev';
import { cleanBase } from './config';
import { probe } from './selbsttest';
import type { ReleaseOverview } from '../src/contracts/release';
import type { ReleaseService } from './release/service';
import { prepareRestore, unpack } from './worker/backup';
import { inlineHelper } from './worker/helper';
import { paths } from './worker/jobs';
import type { ReportRow } from './worker/social';

/** Werkzeug hinter `eclipse` (server/deploy/eclipse): alles, was die Datenbank oder den laufenden Dienst betrifft. */
const [cmd, ...args] = process.argv.slice(2), home = resolve(process.env.ECLIPSE_HOME ?? '.'), at = paths(home), running = () => existsSync(at.socket);
const when = (t: number) => new Date(t).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' });
/** Was von Spielern stammt, darf das Terminal nicht steuern. */ const plain = (s: string) => String(s).replace(/[\p{C}\p{Zl}\p{Zp}]/gu, ' ');
const REASON: Record<string, string> = { insult: 'Beleidigung', spam: 'Spam', name: 'Name', other: 'Sonstiges' }, CHANNEL: Record<string, string> = { near: 'Umgebung', party: 'Gruppe', friend: 'Freunde' };
async function main(): Promise<number> {
  switch (cmd) {
    case 'status': {
      const s = await askAdmin<Record<string, any>>(at.socket, { cmd: 'status' }); if (args[0] === '--json') { console.log(JSON.stringify(s)); return 0; }
      console.log([`Bau             ${s.build}`, `Läuft seit      ${when(s.seit)}${s.draining ? ' (wartet auf das Ende laufender Expeditionen)' : ''}`, `Verbunden       ${s.players} Spieler, ${s.runs} von ${s.max} gemeinsamen Missionen`, `Konten          ${s.accounts}, heute neu ${s.neueKonten}${s.registration ? '' : ' (keine neuen)'}`,
        `Speicher        ${s.speicherMB} MB, Datenbank ${(s.dbBytes / 1e6).toFixed(1)} MB (Schema ${s.schema}), frei ${s.freiMB} MB`, `Belegt          ${Math.round(s.belegt / 1e6)} von ${s.grenzeMB} MB mit Sicherungen${s.knapp ? ' – KNAPP: keine neuen Konten, weniger ältere Fassungen' : ''}`, `Letzte Sicherung ${s.lastBackup ? `${when(s.lastBackup.at)}, ${(s.lastBackup.bytes / 1e6).toFixed(2)} MB` : 'noch keine'}${s.sicherungFehler ? ` – FEHLER: ${s.sicherungFehler}` : ''}`].join('\n')); return s.sicherungFehler ? 2 : 0;
    }
    case 'sichern': {
      const art = args[0] === 'vor-update' ? 'vor-update' : 'taeglich'; if (running()) { try { console.log((await askAdmin<{ file: string }>(at.socket, { cmd: 'sichern', art })).file); return 0; } catch (e) { if (!/antwortet nicht/.test(String(e))) throw e; } }
      if (!existsSync(at.db)) throw new Error('Noch keine Datenbank vorhanden.'); const h = inlineHelper({ db: at.db, backups: at.backups, backupDays: Number(process.env.ECLIPSE_BACKUP_DAYS) || 14, maxBytes: (Number(process.env.ECLIPSE_MAX_STORAGE_MB) || 2048) * 1e6 }); try { console.log((await h.backup(art)).file); } finally { await h.close(); } return 0;
    }
    case 'code': { if (!args[0]) throw new Error('Aufruf: eclipse code <Name>'); console.log((await askAdmin<{ code: string }>(at.socket, { cmd: 'code', name: args[0] })).code); return 0; }
    case 'meldungen': {
      const l = await askAdmin<ReportRow[]>(at.socket, { cmd: 'meldungen' }); if (!l.length) { console.log('Keine Meldungen.'); return 0; }
      for (const r of l) console.log([`Nr. ${r.id} · ${when(r.at)} · ${plain(r.name)} (${REASON[r.reason] ?? plain(r.reason)}, insgesamt ${r.total}) · gemeldet von ${plain(r.by)}${r.mutedUntil ? ` · stumm bis ${when(r.mutedUntil)}` : ''}`, ...(r.lines.length ? r.lines.map((x) => `    ${when(x.at)} [${CHANNEL[x.ch] ?? plain(x.ch)}] ${plain(x.text)}`) : ['    (keine Nachrichten)'])].join('\n')); return 0;
    }
    case 'stumm': { if (args.length !== 2) throw new Error('Aufruf: eclipse stumm <Name> <Stunden>, 0 hebt es auf'); const { until } = await askAdmin<{ until: number }>(at.socket, { cmd: 'stumm', name: args[0]!, stunden: Number(args[1]) }); console.log(until ? `Darf bis ${when(until)} nichts schreiben. Schnellnachrichten gehen weiterhin.` : 'Darf wieder schreiben.'); return 0; }
    /** Entwicklerrolle für den Debugging-Modus: ohne Angabe nur nachsehen */
    case 'entwickler': {
      if (args.length > 1 || (args[0] !== undefined && args[0] !== 'an' && args[0] !== 'aus')) throw new Error('Aufruf: eclipse entwickler [an|aus]'); const r = await askAdmin<{ account: boolean; createdAt: number; granted: boolean }>(at.socket, { cmd: 'entwickler', ...(args[0] ? { an: args[0] === 'an' } : {}) });
      console.log(r.account ? `Konto ${DEV_NAME}, angelegt ${when(r.createdAt)}: Entwicklerrolle ${r.granted ? 'vergeben' : 'nicht vergeben'}.` : `Es gibt kein Konto mit dem Namen ${DEV_NAME}.`); return 0;
    }
    /**
     * Veröffentlichter Inhalt: nachsehen, notfalls abschalten, wieder einschalten. Läuft der Dienst nicht, etwa weil ihn der Inhalt umwirft, geht es unmittelbar in der Datenbank: Er startet danach ohne ihn.
     */
    case 'inhalt': {
      const what = args[0] ?? 'stand'; if (args.length > 1 || !['an', 'aus', 'stand'].includes(what)) throw new Error('Aufruf: eclipse inhalt [stand|aus|an]'); const on = what === 'stand' ? undefined : what === 'an';
      const EFFECT: Record<ReleaseOverview['effect'], string> = { on: 'eingeschaltet', off: 'ABGESCHALTET, alle spielen ohne ihn. Wieder an: eclipse inhalt an', unfit: 'passt nicht mehr zum Programm, alle spielen ohne ihn. Was zu tun ist, steht im Editor unter „Veröffentlichen“', checking: 'wird nach dem Programm-Update erst geprüft' };
      const tell = (s: Awaited<ReturnType<ReleaseService['brief']>>) => console.log([s.active === null ? 'Inhalt          keine veröffentlichte Fassung' : `Inhalt          Fassung ${s.active} „${plain(s.name ?? '')}“ seit ${when(s.since)}`, ...(s.active === null ? [] : [`Stand           ${EFFECT[s.effect]}`, `Davor           ${s.before === null ? 'das Spiel ohne Inhalt' : `Fassung ${s.before}`}`]), `Testfassung     ${s.probe === null ? 'keine' : `Fassung ${s.probe}`}`, `Geplant         ${s.plan ? `Fassung ${s.plan.id} am ${when(s.plan.at)}` : 'nichts'}`, `Dateien         ${(s.stored / 1e6).toFixed(1)} MB`, ...s.log.map((l) => `  ${when(l.at)}  ${plain(l.who)}: ${l.what}${l.release === null ? '' : ` (Fassung ${l.release})`}${l.text ? ` · ${plain(l.text)}` : ''}`)].join('\n'));
      if (running()) try { tell(await askAdmin(at.socket, { cmd: 'inhalt', ...(on === undefined ? {} : { an: on }) })); return 0; } catch (e) { if (!/antwortet nicht/.test(String(e))) throw e; }
      if (!existsSync(at.db)) throw new Error('Noch keine Datenbank vorhanden.'); const h = inlineHelper({ db: at.db, backups: at.backups, backupDays: 14 });
      try { if (on !== undefined) await h.relPower(on, 'Betreiber'); const [s, l, log, stored] = await Promise.all([h.relStand(), h.relList(), h.relLogs(), h.relUsed()]), a = l.find((r) => r.id === s.active); tell({ active: s.active, name: a?.name ?? null, since: a?.lastAt ?? 0, before: s.before, effect: s.off ? 'off' : 'on', probe: s.probe, plan: s.plan, stored, log: log.slice(0, 5) }); console.log('(Der Dienst läuft gerade nicht.)'); } finally { await h.close(); } return 0;
    }
    case 'leerlaufen': { console.log((await askAdmin<{ runs: number }>(at.socket, { cmd: 'leerlaufen', an: args[0] !== 'aus' })).runs); return 0; }
    /** wartet höchstens args[0] Sekunden auf einen Moment ohne Expedition; `halten` sperrt solange neue und gibt sie frei, wenn daraus nichts wird */
    case 'ruhe': {
      const hold = args[1] === 'halten', end = Date.now() + Number(args[0] ?? 0) * 1000, parent = process.ppid, ask = () => askAdmin<{ runs: number }>(at.socket, hold ? { cmd: 'leerlaufen', an: true } : { cmd: 'status' });
      const free = async (code: number) => { if (hold) await askAdmin(at.socket, { cmd: 'leerlaufen', an: false }).catch(() => {}); return code; }; for (const s of ['SIGHUP', 'SIGTERM', 'SIGINT'] as const) process.on(s, () => void free(130).then((c) => process.exit(c)));
      for (;;) { if (!(await ask()).runs) return 0; if (Date.now() >= end) return free(3); await new Promise((r) => setTimeout(r, 2000)); if (process.ppid !== parent) return free(130); } // das Skript, das darauf wartet, gibt es nicht mehr
    }
    case 'auspacken': { if (args.length < 2) throw new Error('Aufruf: auspacken <Sicherung> <Ziel>'); const to = resolve(args[1]!), n = await unpack(resolve(args[0]!), to); prepareRestore(to); console.log(`${n} Konten`); return 0; }
    case 'probe': { console.log(await probe(resolve(args[0]!), args[1] ? resolve(args[1]) : null, join(home, 'lauf', 'probe'), { files: at.files, checked: at.checked })); return 0; }
    case 'basis': { console.log(cleanBase(args[0])); return 0; }
    default: throw new Error(`Unbekannter Befehl: ${cmd ?? ''}`);
  }
}
main().then((c) => process.exit(c), (e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
