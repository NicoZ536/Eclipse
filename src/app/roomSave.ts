import type { ProfileSave } from '../contracts/meta';
import { API_BASE, type AccountInfo, type RunReceipt } from '../contracts/net';
import { checksum, open, restoreRaw, seal } from '../meta/saving/envelope';

/** Was ein Raum vom Kontoabgleich braucht: Der Server rechnet Charaktere und Beute aus dem gespeicherten Stand. */
export interface RoomSave {
  /** Lädt den Stand hoch, falls er sich geändert hat, und nennt seine Fassung. Überschreibt nie einen fremden Stand. */ push(p: ProfileSave): Promise<{ rev: number } | { error: string }>;
  /** Neuester Stand des Kontos nach einer Abrechnung; er gilt danach als gemeinsamer Ausgangspunkt. */ pull(): Promise<ProfileSave>;
  /** Abrechnungen, die noch niemand gesehen hat */ unseen(): Promise<RunReceipt[]>; seen(runIds: string[]): Promise<void>;
  /** Wurde hier seit dem letzten Hochladen weitergespielt? Dann darf ein Stand des Kontos ihn nicht still ersetzen. */ changed(p: ProfileSave): boolean;
  check(): Promise<'ok' | 'unauthorized' | 'offline'>;
}
const BASIS = 'rogue-duo-eclipse:raum-basis', OFFLINE = 'Der Spielserver ist nicht erreichbar. Prüfe deine Internetverbindung.', LOGIN = 'Melde dich an, um gemeinsam zu spielen.';
/** Inhalt ohne den Zeitstempel des Speicherns */ const content = (p: ProfileSave) => JSON.stringify({ ...p, updatedAt: 0 });
/** Was gespielt wurde: ohne Spielzeit, Auswahl und Einstellungen */ const print = (p: ProfileSave) => checksum(JSON.stringify([p.characters.map((c) => ({ ...c, playTime: 0 })), p.resources, p.hub, p.story]));
/** `sent`: unterwegs, die Antwort ging vielleicht mit der Seite verloren */ interface Basis { id: string; rev: number; print: string; sent?: string }

/** Unmittelbar über die Konto-Schnittstelle. Merkt sich je Konto die gemeinsame Fassung; weicht der Server davon ab, wird nichts überschrieben. */
export function httpRoomSave(get: typeof fetch = (u, o) => fetch(u, o), store: Pick<Storage, 'getItem' | 'setItem'> | null = safeStore()): RoomSave {
  const api = (path: string, o: RequestInit = {}) => get(API_BASE + path, { credentials: 'same-origin', cache: 'no-store', ...o }); let basis: Basis = read(), last = '', line: Promise<unknown> = Promise.resolve();
  function read(): Basis { try { const b = JSON.parse(store?.getItem(BASIS) ?? 'null') as Basis | null; if (b?.id && typeof b.rev === 'number') return b; } catch { /* unlesbar: neu abgleichen */ } return { id: '', rev: -1, print: '' }; }
  const write = (b: Basis) => { basis = b; try { store?.setItem(BASIS, JSON.stringify(b)); } catch { /* gesperrt: Der nächste Besuch muss neu abgleichen */ } };
  const keep = (id: string, rev: number, p: ProfileSave) => { write({ id, rev, print: print(p) }); last = content(p); };
  const account = async (): Promise<AccountInfo | 'unauthorized' | 'offline'> => { try { const r = await api('account'); return r.ok ? ((await r.json()) as AccountInfo) : r.status === 401 ? 'unauthorized' : 'offline'; } catch { return 'offline'; } };
  const push = async (p: ProfileSave): Promise<{ rev: number } | { error: string }> => {
    const a = await account(); if (typeof a === 'string') return { error: a === 'offline' ? OFFLINE : LOGIN }; if (a.id !== basis.id) { basis = { id: a.id, rev: -1, print: '' }; last = ''; }
    if (a.saveRev && a.saveRev !== basis.rev) {
      const h = basis.sent ? open(await (await api('save')).text()) : null; // eigene Sendung, deren Antwort mit der Seite verloren ging?
      if (h?.state !== 'ok' || print(h.raw as ProfileSave) !== basis.sent) return { error: 'In deinem Konto liegt ein anderer Stand. Lade die Seite neu und wähle, welcher gelten soll.' }; write({ id: a.id, rev: a.saveRev, print: basis.sent! });
    }
    if (!p.characters.length) return { error: 'Wähle zuerst deinen Wanderer.' }; if (a.saveRev && last === content(p)) return { rev: a.saveRev };
    try {
      const copy = structuredClone(p); write({ ...basis, sent: print(copy) }); const r = await api('save', { method: 'PUT', body: seal(copy, Date.now(), 'raum', Date.now()), headers: { 'If-Match': `"${a.saveRev}"`, 'X-Save-Reason': a.saveRev ? 'client' : 'adopt', 'Content-Type': 'text/plain; charset=utf-8' } }), b = (await r.json().catch(() => null)) as { rev?: number; message?: string } | null;
      if (!r.ok || !b?.rev) return { error: b?.message ?? 'Dein Stand ließ sich nicht hochladen.' }; keep(a.id, b.rev, copy); return { rev: b.rev };
    } catch { return { error: OFFLINE }; }
  };
  const queued = <T>(f: () => Promise<T>): Promise<T> => { const r = line.then(f); line = r.catch(() => {}); return r; };
  return {
    push: (p) => queued(() => push(p)),
    pull: () => queued(async () => {
      const a = await account(); if (typeof a === 'string') throw new Error(OFFLINE); const r = await api('save'), h = r.ok ? open(await r.text()) : null; if (h?.state !== 'ok') throw new Error('Der Stand des Kontos ist nicht lesbar.');
      const p = restoreRaw(h.raw, h.env.version).profile; keep(a.id, Number(/\d+/.exec(r.headers.get('ETag') ?? '')?.[0] ?? a.saveRev), p); return p;
    }),
    changed: (p) => { const now = print(p); return !!basis.id && now !== basis.print && now !== basis.sent; },
    unseen: async () => { try { const r = await api('runs/unseen'); return r.ok ? ((await r.json()) as RunReceipt[]) : []; } catch { return []; } },
    seen: async (runIds) => { try { await api('runs/seen', { method: 'POST', body: JSON.stringify({ runIds }), headers: { 'Content-Type': 'application/json' } }); } catch { /* wird beim nächsten Mal noch einmal gezeigt */ } },
    check: async () => { const a = await account(); return typeof a === 'string' ? a : 'ok'; },
  };
}
function safeStore() { try { return globalThis.localStorage ?? null; } catch { return null; } }
