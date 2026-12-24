/**
 * Der echte Dienst für die Browserprüfungen: Konten, Datenbank, Helferfaden, Seite und Räume sind dieselben wie im Paket.
 * Dazu Eingriffe in die laufende Welt (Gegner setzen, Lauf beenden). Sie kommen nur vom Elternprozess, nie übers Netz; ins Paket gelangt diese Datei nicht.
 */
import { pathToFileURL } from 'node:url';
import { readConfig } from '../server/config';
import { fileLog } from '../server/log';
import { openRooms } from '../server/rooms';
import type { Rooms } from '../server/rooms/Rooms';
import type { World } from '../src/sim/World';
import { startService } from '../server/service';
import { Rng } from '../src/core/rng';
import { generateItem } from '../src/data/items';
import { offerBoons } from '../src/sim/world/api';
import { inlineHelper, threadHelper } from '../server/worker/helper';
import { usePace } from '../src/data/pace';
import { paths } from '../server/worker/jobs';

interface Wish { do: 'state' | 'calm' | 'boon' | 'foe' | 'fell' | 'gather' | 'end' | 'horde' | 'find' | 'hubs' | 'sea' | 'hop' | 'strike' | 'guard'; at?: { x: number; z: number }; share?: number; count?: number; name?: string; victory?: boolean; seed?: number; item?: Partial<Parameters<typeof generateItem>[1]> }
const config = readConfig(), at = paths(config.home); let rooms!: Rooms; /** Kapitel an, zusammen mit `?debug&kapitel` im Browser; der Helferfaden kennt den Schalter nicht, darum rechnet er dann hier */ const chapters = !!process.env.E2E_KAPITEL; if (chapters) usePace(true);
const helper = chapters ? inlineHelper({ db: at.db, backups: at.backups, backupDays: config.backupDays }) : await threadHelper(pathToFileURL(process.env.ECLIPSE_WORKER!), { db: at.db, backups: at.backups, backupDays: config.backupDays }, (e) => { console.error('Helfer', e); process.exit(1); });
const service = await startService({ config, helper, log: fileLog(at.log), createRooms: async (d) => { const r = await openRooms(d); rooms = r.rooms; return r; } });

/** Laufende Welten; der Missionsteil reicht sie nur für diese Prüfungen heraus. */ const worlds = (): World[] => (rooms.expeditions as { worlds?(): World[] }).worlds?.() ?? [];
function act(x: Wish) {
  if (x.do === 'hubs') return { hubs: rooms.society.hubs.list.map((h) => ({ no: h.no, size: h.size })) };
  const w = worlds()[0]; if (!w) return { rooms: rooms.stats.rooms }; const p = w.players.find((a) => a.name === x.name); let id = 0;
  if (x.do === 'calm') { w.mem.spawned = Object.fromEntries(w.map.rooms.map((q) => [q.id, true])); for (const e of w.state.actors.filter((a) => a.kind === 'enemy')) w.removeActor(e.id); for (const a of w.players) { const l = w.lootOf(a.id); l.xp ||= 100; l.resources.gold ||= 300; } }
  if (x.do === 'boon' && p) offerBoons(w, p.id, { title: 'Lohn des Kampfes' });
  if (x.do === 'foe' && p) { const e = w.spawnEnemy('cursed_knight', p.x + 2, p.z, { level: 1 }); e.stats.moveSpeed = 0; id = e.id; for (const a of w.players) w.status(a, 'invulnerable', 600); /* auch er: Bei einem Bild je Sekunde gewänne sonst der Ritter */ }
  if (x.do === 'fell' && p) { p.statuses = p.statuses.filter((q) => q.id !== 'invulnerable'); w.damage(null, p, { amount: 1e7, flat: true, element: 'physical' }); }
  if (x.do === 'gather' && p) w.players.filter((a) => a !== p).forEach((a, i) => { const f = w.freeSpot(p.x + 1 - i * 2, p.z, a.radius); a.x = a.px = f.x; a.z = a.pz = f.z; });
  // Dichter Kampf zum Messen: füllt die Gegner um die Gruppe auf `count` auf; die Helden halten durch
  if (x.do === 'horde') { const kinds = ['lost', 'thorn_beast', 'shadow_hunter', 'mist_witch'] as const, foes = w.state.actors.filter((a) => a.kind === 'enemy' && !a.dead); for (const a of w.players) { a.hp = a.stats.maxHp; w.status(a, 'invulnerable', 5); } for (let i = foes.length; i < (x.count ?? 22); i++) { const h = w.players[i % w.players.length]!, e = w.spawnEnemy(kinds[i % kinds.length]!, h.x + Math.sin(i * 2.4) * 6, h.z + Math.cos(i * 2.4) * 6, { level: 6 }); e.stats.maxHp *= 20; e.hp *= 20; e.mem.alert = true; } }
  // Fund in die Beute, wie aufgehoben; `item` darf Angaben zu generateItem enthalten
  if (x.do === 'find' && p) { const it = generateItem(new Rng(x.seed ?? 1), { itemLevel: 12, classId: p.setup!.classId, ...x.item }); w.lootOf(p.id).items.push(it); return { item: it }; }
  // Nebelmeer: Alle an einen Ort (`name` am nächsten), alle Gegner um einen Anteil schwächen, alle Helden unverwundbar, Stand der Fahrt
  if (x.do === 'hop' && x.at) [...w.players].sort((a, b) => Number(b.name === x.name) - Number(a.name === x.name)).forEach((a, i) => { const f = w.freeSpot(x.at!.x + i * 1.1, x.at!.z, a.radius); a.x = a.px = f.x; a.z = a.pz = f.z; });
  if (x.do === 'strike') { const by = p ?? w.players[0]!; for (const e of w.state.actors.filter((a) => a.kind === 'enemy' && !a.dead && a.team === 'foes')) w.damage(by, e, { amount: e.stats.maxHp * (x.share ?? 1), flat: true, element: 'physical' }); }
  if (x.do === 'guard') for (const a of w.players) w.status(a, 'invulnerable', x.count ?? 600);
  if (x.do === 'sea') { const b = w.state.interactables.find((i) => i.kind === 'boat'), r = w.state.run; return { sea: r.sea, objective: r.objective, goal: r.goal, boss: r.bossId, bossDown: r.bossDown, phase: r.phase, sail: b?.state === 1, boat: b && { x: b.x, z: b.z, ...b.data }, landings: w.map.sea?.landings, foes: w.state.actors.filter((a) => a.kind === 'enemy' && !a.dead).map((a) => [a.defId, Math.round(a.hp)]), crew: w.players.map((a) => ({ name: a.name, x: a.x, z: a.z, seat: a.statuses.find((q) => q.id === 'aboard')?.value ?? null, away: !!a.mem.absent, potions: a.potions })) }; }
  if (x.do === 'end') w.endRun(!!x.victory);
  return { id, ...rooms.stats, phase: w.state.run.phase, region: w.state.spec.regionId, actors: w.state.actors.map((a) => ({ id: a.id, kind: a.kind, name: a.name, x: a.x, z: a.z, hp: a.hp, max: a.stats.maxHp, downed: a.downed, dead: a.dead })) };
}
process.on('message', (m: { id: number; wish: Wish }) => process.send?.({ id: m.id, answer: act(m.wish) }));
const end = () => void service.stop().finally(() => process.exit(0)); process.on('SIGTERM', end); process.on('disconnect', end);
process.send?.({ ready: service.port });
