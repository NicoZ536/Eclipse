/**
 * Der echte Dienst für die Browserprüfungen: Konten, Datenbank, Helferfaden, Seite und Räume sind dieselben wie im Paket.
 * Dazu Eingriffe in die laufende Welt (Gegner setzen, Lauf beenden). Sie kommen nur vom Elternprozess, nie übers Netz; ins Paket gelangt diese Datei nicht.
 */
import { pathToFileURL } from 'node:url';
import { readConfig } from '../server/config';
import { fileLog } from '../server/log';
import { openRooms } from '../server/rooms';
import type { Rooms } from '../server/rooms/Rooms';
import type { RoomWorld } from '../server/rooms/RoomWorld';
import type { World } from '../src/sim/World';
import { reviveActor } from '../src/sim/combat/downed';
import { act as drivePlayer } from '../tests/world.bot';
import { startService } from '../server/service';
import { Rng } from '../src/core/rng';
import { generateItem } from '../src/data/items';
import { offerBoons } from '../src/sim/world/api';
import { inlineHelper, threadHelper } from '../server/worker/helper';
import { usePace } from '../src/data/pace';
import { paths } from '../server/worker/jobs';

/** Woran man dieselbe Karte erkennt, auf Zentimeter (die letzte Stelle rechnen Browser und Node verschieden); kapitel-gemeinsam.mjs rechnet im Browser dasselbe */
const mapNote = (m: World['map']) => JSON.stringify([m.seed, m.rooms.map((r) => [r.x, r.z]), m.interactables.map((i) => [i.kind, i.x.toFixed(2), i.z.toFixed(2)]), m.gates.length, m.props.length]);
interface Wish { do: 'state' | 'calm' | 'boon' | 'foe' | 'fell' | 'gather' | 'end' | 'horde' | 'find' | 'hubs' | 'quest' | 'pilot'; /** Ziel des Lotsen: part:2 · complete · boss:0.6 (Anteil Leben) · over */ until?: string; /** Schritte je Takt */ speed?: number; count?: number; name?: string; victory?: boolean; seed?: number; item?: Partial<Parameters<typeof generateItem>[1]> }
const config = readConfig(), at = paths(config.home); let rooms!: Rooms; /** Kapitel an, zusammen mit `?debug&kapitel` im Browser; der Helferfaden kennt den Schalter nicht, darum rechnet er dann hier */ const chapters = !!process.env.E2E_KAPITEL; if (chapters) usePace(true);
const helper = chapters ? inlineHelper({ db: at.db, backups: at.backups, backupDays: config.backupDays }) : await threadHelper(pathToFileURL(process.env.ECLIPSE_WORKER!), { db: at.db, backups: at.backups, backupDays: config.backupDays }, (e) => { console.error('Helfer', e); process.exit(1); });
const service = await startService({ config, helper, log: fileLog(at.log), createRooms: async (d) => { const r = await openRooms(d); rooms = r.rooms; return r; } });

/** Laufende Welten; der Missionsteil reicht sie nur für diese Prüfungen heraus. */ const worlds = (): World[] => (rooms.expeditions as { worlds?(): World[] }).worlds?.() ?? [];
/**
 * Lotse: spielt alle verbundenen Helden im Zeitraffer bis `until`. So dauert ein Auftrag Sekunden, und was die Browser sehen, kommt trotzdem über die echte Leitung.
 * Die Helden fallen dabei nicht, und Gegner halten weniger aus: Geprüft wird das Zusammenspiel, nicht die Schwierigkeit (die misst tests/quests.groups.ts).
 */
interface Pilot { on: boolean; speed: number; done(): boolean }
const pilots = new WeakMap<World, Pilot>();
function pilot(w: World): Pilot {
  const have = pilots.get(w); if (have) return have; const p: Pilot = { on: false, speed: 1, done: () => true }, skip = new Set<number>(), step = w.step.bind(w), room = [...(rooms.expeditions as unknown as { list: Set<{ world: RoomWorld }> }).list].find((m) => m.world.world === w)!.world, tick = room.step.bind(room); pilots.set(w, p);
  w.step = () => {
    for (const h of w.players) if (w.state.run.phase === 'active') { if (h.downed) reviveActor(w, h, h.id, 1); h.hp = h.stats.maxHp; if (p.on && !h.mem.absent) drivePlayer(w, h, true, false, false, skip); }
    for (const e of w.state.actors) if (e.team === 'foes' && !e.mem.thinned) { e.mem.thinned = true; e.stats.maxHp *= 0.35; e.hp *= 0.35; } step();
    if (p.on) for (const d of Object.values((w.mem.dialogs ?? {}) as Record<string, { playerId: number; dialog: { id: string; kind?: string; options: { id: string }[] } }>)) w.command(d.playerId, { cmd: 'dialog', dialogId: d.dialog.id, option: d.dialog.kind === 'boon' ? d.dialog.options[0]!.id : 'close' });
  };
  room.step = () => { for (let i = 0; i < (p.on ? p.speed : 1); i++) { if (p.on && p.done()) p.on = false; tick(); if (!p.on) return; } }; return p;
}
function goalOf(w: World, until: string): () => boolean {
  const [what, n] = until.split(':'), { run } = w.state; if (what === 'part') return () => run.quest!.done >= Number(n) || run.phase !== 'active'; if (what === 'complete') return () => !!run.quest?.complete || !!run.bossDown || run.phase !== 'active';
  if (what === 'boss') return () => { const b = run.bossId ? w.actor(run.bossId) : null; return (!!b && b.hp < b.stats.maxHp * Number(n)) || !!run.bossDown || run.phase !== 'active'; }; return () => run.phase !== 'active';
}
function act(x: Wish) {
  if (x.do === 'hubs') return { hubs: rooms.society.hubs.list.map((h) => ({ no: h.no, size: h.size })) };
  const w = worlds()[0]; if (!w) return { rooms: rooms.stats.rooms }; const p = w.players.find((a) => a.name === x.name); let id = 0;
  if (x.do === 'pilot') { const q = pilot(w); q.done = goalOf(w, x.until!); q.speed = x.speed ?? 8; q.on = true; return {}; }
  if (x.do === 'quest') { const { run } = w.state; return { on: pilots.get(w)?.on ?? false, map: mapNote(w.map), phase: run.phase, quest: run.quest, objective: run.objective, bossDown: run.bossDown, boss: run.bossId ? w.actor(run.bossId)?.hp : 0, time: w.state.time, players: w.players.map((a) => ({ id: a.id, name: a.name, x: a.x, z: a.z, away: !!a.mem.absent, xp: w.lootOf(a.id).xp, items: w.lootOf(a.id).items.length, resources: w.lootOf(a.id).resources })), helper: w.state.actors.filter((a) => a.kind === 'companion').length, /* wenn es nicht weitergeht */ dialogs: Object.keys(w.mem.dialogs ?? {}), exits: w.state.interactables.filter((i) => i.kind === 'exit_portal').map((i) => [i.x, i.z, i.state, i.prompt, i.progress]), hands: w.players.map((a) => [w.inputs.get(a.id)?.buttons, !!a.mem.interactLock, a.mem.botThing, a.mem.botHold]) }; }
  if (x.do === 'calm') { w.mem.spawned = Object.fromEntries(w.map.rooms.map((q) => [q.id, true])); for (const e of w.state.actors.filter((a) => a.kind === 'enemy')) w.removeActor(e.id); for (const a of w.players) { const l = w.lootOf(a.id); l.xp ||= 100; l.resources.gold ||= 300; } }
  if (x.do === 'boon' && p) offerBoons(w, p.id, { title: 'Lohn des Kampfes' });
  if (x.do === 'foe' && p) { const e = w.spawnEnemy('cursed_knight', p.x + 2, p.z, { level: 1 }); e.stats.moveSpeed = 0; id = e.id; for (const a of w.players) w.status(a, 'invulnerable', 600); /* auch er: Bei einem Bild je Sekunde gewänne sonst der Ritter */ }
  if (x.do === 'fell' && p) { p.statuses = p.statuses.filter((q) => q.id !== 'invulnerable'); w.damage(null, p, { amount: 1e7, flat: true, element: 'physical' }); }
  if (x.do === 'gather' && p) w.players.filter((a) => a !== p).forEach((a, i) => { const f = w.freeSpot(p.x + 1 - i * 2, p.z, a.radius); a.x = a.px = f.x; a.z = a.pz = f.z; });
  // Dichter Kampf zum Messen: füllt die Gegner um die Gruppe auf `count` auf; die Helden halten durch
  if (x.do === 'horde') { const kinds = ['lost', 'thorn_beast', 'shadow_hunter', 'mist_witch'] as const, foes = w.state.actors.filter((a) => a.kind === 'enemy' && !a.dead); for (const a of w.players) { a.hp = a.stats.maxHp; w.status(a, 'invulnerable', 5); } for (let i = foes.length; i < (x.count ?? 22); i++) { const h = w.players[i % w.players.length]!, e = w.spawnEnemy(kinds[i % kinds.length]!, h.x + Math.sin(i * 2.4) * 6, h.z + Math.cos(i * 2.4) * 6, { level: 6 }); e.stats.maxHp *= 20; e.hp *= 20; e.mem.alert = true; } }
  // Fund in die Beute, wie aufgehoben; `item` darf Angaben zu generateItem enthalten
  if (x.do === 'find' && p) { const it = generateItem(new Rng(x.seed ?? 1), { itemLevel: 12, classId: p.setup!.classId, ...x.item }); w.lootOf(p.id).items.push(it); return { item: it }; }
  if (x.do === 'end') w.endRun(!!x.victory);
  return { id, ...rooms.stats, phase: w.state.run.phase, region: w.state.spec.regionId, actors: w.state.actors.map((a) => ({ id: a.id, kind: a.kind, name: a.name, x: a.x, z: a.z, hp: a.hp, max: a.stats.maxHp, downed: a.downed, dead: a.dead })) };
}
process.on('message', (m: { id: number; wish: Wish }) => process.send?.({ id: m.id, answer: act(m.wish) }));
const end = () => void service.stop().finally(() => process.exit(0)); process.on('SIGTERM', end); process.on('disconnect', end);
process.send?.({ ready: service.port });
