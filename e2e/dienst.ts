/**
 * Der echte Dienst für die Browserprüfungen: Konten, Datenbank, Helferfaden, Seite und Räume sind dieselben wie im Paket.
 * Dazu Eingriffe in die laufende Welt (Gegner setzen, Lauf beenden). Sie kommen nur vom Elternprozess, nie übers Netz; ins Paket gelangt diese Datei nicht.
 */
import { pathToFileURL } from 'node:url';
import { readConfig } from '../server/config';
import { fileLog } from '../server/log';
import { openRooms } from '../server/rooms';
import type { Rooms } from '../server/rooms/Rooms';
import { startService } from '../server/service';
import { Rng } from '../src/core/rng';
import { generateItem } from '../src/data/items';
import { offerBoons } from '../src/sim/world/api';
import { threadHelper } from '../server/worker/helper';
import { paths } from '../server/worker/jobs';

interface Wish { do: 'state' | 'calm' | 'boon' | 'foe' | 'fell' | 'gather' | 'end' | 'horde' | 'find'; count?: number; name?: string; victory?: boolean; boss?: boolean; seed?: number; item?: Partial<Parameters<typeof generateItem>[1]> }
const config = readConfig(), at = paths(config.home); let rooms!: Rooms;
const helper = await threadHelper(pathToFileURL(process.env.ECLIPSE_WORKER!), { db: at.db, backups: at.backups, backupDays: config.backupDays }, (e) => { console.error('Helfer', e); process.exit(1); });
const service = await startService({ config, helper, log: fileLog(at.log), createRooms: async (d) => { const r = await openRooms(d); rooms = r.rooms; return r; } });

function act(x: Wish) {
  const w = [...rooms.rooms.values()][0]?.world?.world; if (!w) return { rooms: rooms.rooms.size }; const p = w.players.find((a) => a.name === x.name); let id = 0;
  if (x.do === 'calm') { w.mem.spawned = Object.fromEntries(w.map.rooms.map((q) => [q.id, true])); for (const e of w.state.actors.filter((a) => a.kind === 'enemy')) w.removeActor(e.id); for (const a of w.players) { const l = w.lootOf(a.id); l.xp ||= 100; l.resources.gold ||= 300; } }
  if (x.do === 'boon' && p) offerBoons(w, p.id, { title: 'Lohn des Kampfes' });
  if (x.do === 'foe' && p) { const e = w.spawnEnemy('cursed_knight', p.x + 2, p.z, { level: 1 }); e.stats.moveSpeed = 0; id = e.id; for (const a of w.players) if (a !== p) w.status(a, 'invulnerable', 600); }
  if (x.do === 'fell' && p) { p.statuses = p.statuses.filter((q) => q.id !== 'invulnerable'); w.damage(null, p, { amount: 1e7, flat: true, element: 'physical' }); }
  // Alle in Reichweite zum Aufrichten (2,2 m), gleich in welcher Reihenfolge sie beigetreten sind
  if (x.do === 'gather' && p) w.players.filter((a) => a !== p).forEach((a, i) => { const f = w.freeSpot(p.x + [1, -1, 0][i % 3]!, p.z + (i % 3 === 2 ? 1 : 0), a.radius); a.x = a.px = f.x; a.z = a.pz = f.z; });
  // Dichter Kampf zum Messen: füllt die Gegner um die Gruppe auf `count` auf; die Helden halten durch
  if (x.do === 'horde') { const kinds = ['lost', 'thorn_beast', 'shadow_hunter', 'mist_witch'] as const, foes = w.state.actors.filter((a) => a.kind === 'enemy' && !a.dead); for (const a of w.players) { a.hp = a.stats.maxHp; w.status(a, 'invulnerable', 5); } for (let i = foes.length; i < (x.count ?? 22); i++) { const h = w.players[i % w.players.length]!, e = w.spawnEnemy(kinds[i % kinds.length]!, h.x + Math.sin(i * 2.4) * 6, h.z + Math.cos(i * 2.4) * 6, { level: 6 }); e.stats.maxHp *= 20; e.hp *= 20; e.mem.alert = true; } }
  // Fund in die Beute, wie aufgehoben; `item` darf Angaben zu generateItem enthalten
  if (x.do === 'find' && p) { const it = generateItem(new Rng(x.seed ?? 1), { itemLevel: 12, classId: p.setup!.classId, ...x.item }); w.lootOf(p.id).items.push(it); return { item: it }; }
  // `boss`: als wäre es der Kampf am Ende des Kapitels gewesen, danach folgt der Kapitelfilm
  if (x.do === 'end') { const q = w.state.run.quest; if (x.boss && q) Object.assign(q, { step: 'boss', done: q.need, complete: true }); w.endRun(!!x.victory); }
  return { id, ...rooms.stats, phase: w.state.run.phase, region: w.state.spec.regionId, actors: w.state.actors.map((a) => ({ id: a.id, kind: a.kind, name: a.name, x: a.x, z: a.z, hp: a.hp, max: a.stats.maxHp, downed: a.downed, dead: a.dead })) };
}
process.on('message', (m: { id: number; wish: Wish }) => process.send?.({ id: m.id, answer: act(m.wish) }));
const end = () => void service.stop().finally(() => process.exit(0)); process.on('SIGTERM', end); process.on('disconnect', end);
process.send?.({ ready: service.port });
