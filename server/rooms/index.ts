import type { RoomDeps, RoomPort } from '../ports';
import { PROBE_ROOT } from '../../src/contracts/release';
import { expeditionRoutes } from '../api/expedition';
import { sender } from '../auth/throttle';
import { roomSockets } from '../socket';
import type { Missions } from '../social/ports';
import { Halls } from './Halls';
import { missions } from './Expeditions';
import { Rooms } from './Rooms';
import { ServiceBackend } from './service';

/** So lange gelten abgelegte Gruppen: Eine Erneuerung dauert Sekunden, danach wartet niemand mehr. */ const KEEP = 5 * 60_000, /** dasselbe für die laufend abgelegten, die nach einem Absturz gelten; sie werden alle zehn Minuten aufgefrischt */ LIVE = 30 * 60_000;

/** Die Leitung samt allem dahinter. `rooms` ist nur für Prüfungen herausgeführt. */
export async function openRooms({ config, log, build, helper, content, threads }: RoomDeps, part_: Missions = missions): Promise<RoomPort & { rooms: Rooms }> {
  // Mit veröffentlichtem Inhalt verteilt `Halls` die Missionen auf Hallen; solange es keinen gibt, reicht es alles an denselben Missionsteil weiter wie bisher.
  const part: Missions = content && threads && part_ === missions ? { create: (env) => new Halls(env, threads, { sumFor: content.sumFor, sections: (sum) => helper.relSections(sum), backend: (sum) => new ServiceBackend(helper, sum), lost: (l) => helper.runLost(l), room: () => content.room() }), routes: (t, l) => expeditionRoutes(t, l as Halls) } : part_;
  const rooms = new Rooms(new ServiceBackend(helper), helper, (env) => part.create(env), {
    build, ...(content ? { release: content.sumFor } : {}), maxRooms: config.maxRooms, perAddress: config.roomsPerAddress, page: (id) => `${config.origins[0]}${config.base}${Number(id) < 0 ? PROBE_ROOT : ''}`, save: (l) => helper.roomsSave(l, Date.now() + LIVE),
    log: (text, e) => { if (e === undefined) log('leitung', { was: text }); else log.error('leitung', e instanceof Error ? Object.assign(e, { stack: `${text}: ${e.stack}` }) : `${text}: ${String(e)}`); },
  }), sockets = roomSockets();
  try { const kept = (await helper.roomsTake()).map((r) => r.data); if (kept.length) { await rooms.restore(kept); log('gruppen', { wieder: rooms.stats.parties }); } } catch (e) { log.error('gruppen wiederherstellen', e); }
  rooms.start(); let stopped: Promise<void> | null = null;
  return {
    rooms, routes: part.routes(rooms.society.parties, rooms.expeditions),
    upgrade: (req, socket, head, who, ip) => { if (stopped) { socket.destroy(); return; } sockets.accept(req, socket, head, (t) => rooms.accept(t, { id: String(who.accountId), publicId: who.publicId, name: who.name, session: String(who.sessionId), from: sender(ip) }), sender(ip)); },
    sessionsEnded: (ids) => rooms.dismiss(new Set(ids.map(String))), accountGone: (id) => rooms.society.forget(String(id)), mute: (id, until) => rooms.society.mute(String(id), until),
    status: () => { const s = rooms.stats; return { open: s.rooms, max: s.max, players: s.players, runs: s.runs, halls: rooms.expeditions.extra ?? 0 }; },
    endProbe: (sum) => rooms.endProbe(sum),
    drain: (v) => { void rooms.drain(v); },
    stop: () => (stopped ??= (async () => { try { await rooms.halt(); await helper.roomsSave(rooms.dump(), Date.now() + KEEP); } finally { rooms.close(); await sockets.close(); } })()),
  };
}
export const createRooms = (d: RoomDeps): Promise<RoomPort> => openRooms(d);
