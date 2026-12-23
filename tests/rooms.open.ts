import type { RoomDeps, RoomPort } from '../server/ports';
import { sender } from '../server/auth/throttle';
import { roomSockets } from '../server/socket';
import type { RoomRecord } from '../server/rooms/backend';
import { Rooms } from './rooms.host';
import { ServiceBackend } from '../server/rooms/service';

/** So lange gelten abgelegte Räume: Eine Erneuerung dauert Sekunden, danach wartet niemand mehr. */ const KEEP = 5 * 60_000, /** dasselbe für die laufend abgelegten, die nach einem Absturz gelten; sie werden alle zehn Minuten aufgefrischt */ LIVE = 30 * 60_000;

/** Prüfwirt für `Room` im echten Dienst (rooms.host.ts). Entfällt, sobald die Mission ihre eigenen Prüfungen hat. */
export async function openRooms({ config, log, build, helper }: RoomDeps): Promise<RoomPort & { rooms: Rooms }> {
  const rooms = new Rooms(new ServiceBackend(helper), { build, maxRooms: config.maxRooms, perAddress: config.roomsPerAddress, save: (l) => helper.roomsSave(l.map((r) => ({ code: r.code, data: r })), Date.now() + LIVE), log: (text, e) => { if (e === undefined) log('raum', { was: text }); else log.error('raum', e instanceof Error ? Object.assign(e, { stack: `${text}: ${e.stack}` }) : `${text}: ${String(e)}`); } }), sockets = roomSockets();
  try { const kept = (await helper.roomsTake()).map((r) => r.data as RoomRecord); if (kept.length) { await rooms.restore(kept); log('räume', { wieder: rooms.rooms.size }); } } catch (e) { log.error('räume wiederherstellen', e); }
  rooms.start(); let stopped: Promise<void> | null = null;
  return {
    rooms,
    upgrade: (req, socket, head, who, ip) => { if (stopped) { socket.destroy(); return; } sockets.accept(req, socket, head, (t) => rooms.accept(t, { id: String(who.accountId), publicId: who.publicId, name: who.name, session: String(who.sessionId), from: sender(ip) }), sender(ip)); },
    sessionsEnded: (ids) => rooms.dismiss(new Set(ids.map(String))),
    status: () => { const s = rooms.stats; return { open: s.rooms, max: s.max, players: s.players, runs: s.runs }; },
    drain: (v) => { void rooms.drain(v); },
    stop: () => (stopped ??= (async () => {
      try { await rooms.halt(); const list = rooms.dump(); await helper.roomsSave(list.map((r) => ({ code: r.code, data: r })), Date.now() + KEEP); } finally { rooms.close(); await sockets.close(); }
    })()),
  };
}
