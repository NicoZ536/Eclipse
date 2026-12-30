import type { DevInfo } from '../../contracts/dev';
import { type Remote, RemoteFault, serverRemote } from '../core/docs';

export type Access = { ok: true; remote: Remote | null; info: DevInfo | null } | { ok: false; why: string };
/** Darf dieses Konto den Editor benutzen? Entscheiden kann das nur der Server; er liefert auch diese Seite nur dem Entwickler aus. */
export async function checkAccess(desk: boolean): Promise<Access> {
  if (!desk) return { ok: false, why: 'Der Debugging-Modus läuft nur am Computer mit Maus und Tastatur.' };
  const remote = serverRemote();
  try { return { ok: true, remote, info: await remote.info() }; }
  catch (e) {
    if (import.meta.env.DEV) return { ok: true, remote: null, info: null }; // beim Entwickeln ohne Spielserver: nur örtliche Ablage
    return { ok: false, why: e instanceof RemoteFault && e.status === 0 ? 'Der Server ist gerade nicht erreichbar.' : 'Diese Seite gibt es nicht.' };
  }
}
