import type { RoomDeps, RoomPort } from '../ports';
import { sender } from '../auth/throttle';
import { roomSockets } from '../socket';
import { noMissions } from '../social/missions';
import type { Missions } from '../social/ports';
import { Rooms } from './Rooms';
import { ServiceBackend } from './service';

/** So lange gelten abgelegte Gruppen: Eine Erneuerung dauert Sekunden, danach wartet niemand mehr. */ const KEEP = 5 * 60_000, /** dasselbe für die laufend abgelegten, die nach einem Absturz gelten; sie werden alle zehn Minuten aufgefrischt */ LIVE = 30 * 60_000;
/** Der Missionsteil. Hier, und nur hier, wird der echte eingesetzt. */ export const missions: Missions = noMissions;

/** Die Leitung samt allem dahinter. `rooms` ist nur für Prüfungen herausgeführt. */
export async function openRooms({ config, log, build, helper }: RoomDeps, part: Missions = missions): Promise<RoomPort & { rooms: Rooms }> {
  const rooms = new Rooms(new ServiceBackend(helper), helper, (env) => part.create(env), {
    build, maxRooms: config.maxRooms, perAddress: config.roomsPerAddress, page: `${config.origins[0]}${config.base}`, save: (l) => helper.roomsSave(l, Date.now() + LIVE),
    log: (text, e) => { if (e === undefined) log('leitung', { was: text }); else log.error('leitung', e instanceof Error ? Object.assign(e, { stack: `${text}: ${e.stack}` }) : `${text}: ${String(e)}`); },
  }), sockets = roomSockets();
  try { const kept = (await helper.roomsTake()).map((r) => r.data); if (kept.length) { await rooms.restore(kept); log('gruppen', { wieder: rooms.stats.parties }); } } catch (e) { log.error('gruppen wiederherstellen', e); }
  rooms.start(); let stopped: Promise<void> | null = null;
  return {
    rooms, routes: part.routes(rooms.society.parties, rooms.expeditions),
    upgrade: (req, socket, head, who, ip) => { if (stopped) { socket.destroy(); return; } sockets.accept(req, socket, head, (t) => rooms.accept(t, { id: String(who.accountId), publicId: who.publicId, name: who.name, session: String(who.sessionId), from: sender(ip) }), sender(ip)); },
    sessionsEnded: (ids) => rooms.dismiss(new Set(ids.map(String))), accountGone: (id) => rooms.society.forget(String(id)), mute: (id, until) => rooms.society.mute(String(id), until),
    status: () => { const s = rooms.stats; return { open: s.rooms, max: s.max, players: s.players, runs: s.runs }; },
    drain: (v) => { void rooms.drain(v); },
    stop: () => (stopped ??= (async () => { try { await rooms.halt(); await helper.roomsSave(rooms.dump(), Date.now() + KEEP); } finally { rooms.close(); await sockets.close(); } })()),
  };
}
export const createRooms = (d: RoomDeps): Promise<RoomPort> => openRooms(d);
