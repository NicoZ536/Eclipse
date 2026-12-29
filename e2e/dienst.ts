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
import { setLamp } from '../src/sim/world/doors/archive';
import { offerBoons } from '../src/sim/world/api';
import { inlineHelper, threadHelper } from '../server/worker/helper';
import { usePace } from '../src/data/pace';
import { act as act_, hearth, helm, huntWay } from '../tests/world.bot';
import { isCold } from '../src/sim/world/cold';
import { covers } from '../src/sim/world/light';
import { paths } from '../server/worker/jobs';

/** Woran man dieselbe Karte erkennt, auf Zentimeter (die letzte Stelle rechnen Browser und Node verschieden); kapitel-gemeinsam.mjs rechnet im Browser dasselbe */
const mapNote = (m: World['map']) => JSON.stringify([m.seed, m.rooms.map((r) => [r.x, r.z]), m.interactables.map((i) => [i.kind, i.x.toFixed(2), i.z.toFixed(2)]), m.gates.length, m.props.length]);
interface Wish { do: 'state' | 'calm' | 'boon' | 'foe' | 'fell' | 'gather' | 'end' | 'horde' | 'find' | 'hubs' | 'sea' | 'hop' | 'strike' | 'guard' | 'auto' | 'edda' | 'door' | 'sturdy' | 'weaken' | 'js' | 'quest' | 'pilot'; /** Ziel des Lotsen: part:2 · complete · boss:0.6 (Anteil Leben) · over */ until?: string; /** Schritte je Takt */ speed?: number; at?: { x: number; z: number }; share?: number; /** Sekunden, die eine Horde den Helden nichts anhat: So misst die Probe die Leitung und nicht die Treffer */ hold?: number; /** welche der laufenden Welten, sonst die erste */ world?: number; /** Eingriff als Code: bekommt die Welt `w`, sein Wert kommt zurück */ code?: string; count?: number; name?: string; victory?: boolean; boss?: boolean; seed?: number; item?: Partial<Parameters<typeof generateItem>[1]> }
const config = readConfig(), at = paths(config.home); let rooms!: Rooms; /** Kapitel an, zusammen mit `?debug&kapitel` im Browser; der Helferfaden kennt den Schalter nicht, darum rechnet er dann hier */ const chapters = !!process.env.E2E_KAPITEL; /* `0`: ausdrücklich ohne, wie `&kapitel=0` */ if (chapters) usePace(process.env.E2E_KAPITEL !== '0');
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
  const have = pilots.get(w); if (have) return have; const p: Pilot = { on: false, speed: 1, done: () => true }, skip = new Set<number>(), bowls = new Set<number>(), step = w.step.bind(w), room = [...(rooms.expeditions as unknown as { list: Set<{ world: RoomWorld }> }).list].find((m) => m.world.world === w)!.world, tick = room.step.bind(room); pilots.set(w, p);
  w.step = () => {
    if (p.on) w.held.clear(); // er spielt sie selbst, im Zeitraffer: Auf Eingaben der Browser wartet hier niemand
    const afloat = p.on && w.state.run.phase === 'active' && helm(w, w.players.filter((h) => !h.mem.absent)); // Nebelmeer: alle rudern
    for (const h of w.players) if (w.state.run.phase === 'active') { if (h.downed) reviveActor(w, h, h.id, 1); h.hp = h.stats.maxHp; if (p.on && !afloat && !h.mem.absent) drivePlayer(w, h, true, false, false, skip); }
    if (p.on && isCold(w) && w.state.run.phase === 'active') { const l = w.players.filter((h) => !h.mem.absent); l.forEach((h, k) => hearth(w, h, l.slice(0, k), bowls)); } // Frostkrone: aufwärmen und auftauen
    for (const e of w.state.actors) if (e.team === 'foes' && !e.mem.thinned) { e.mem.thinned = true; e.stats.maxHp *= 0.35; e.hp *= 0.35; } step();
    if (p.on) for (const d of Object.values((w.mem.dialogs ?? {}) as Record<string, { playerId: number; dialog: { id: string; kind?: string; options: { id: string; disabled?: boolean }[] } }>)) w.command(d.playerId, { cmd: 'dialog', dialogId: d.dialog.id, option: d.dialog.kind === 'boon' ? d.dialog.options[0]!.id : /* Türen-Auftrag: hinein, sobald sie sich auftauen lässt */ w.state.run.quest?.kind === 'door' && d.dialog.id.startsWith('door_') && !d.dialog.options[0]!.disabled ? 'enter' : 'close' });
  };
  room.step = () => { for (let i = 0; i < (p.on ? p.speed : 1); i++) { if (p.on && p.done()) p.on = false; tick(); if (!p.on) return; } }; return p;
}
function goalOf(w: World, until: string): () => boolean {
  const [what, n] = until.split(':'), { run } = w.state; if (what === 'part') return () => run.quest!.done >= Number(n) || run.phase !== 'active'; if (what === 'complete') return () => !!run.quest?.complete || !!run.bossDown || run.phase !== 'active';
  if (what === 'boss') return () => { const b = run.bossId ? w.actor(run.bossId) : null; return (!!b && b.hp < b.stats.maxHp * Number(n)) || !!run.bossDown || run.phase !== 'active'; }; return () => run.phase !== 'active';
}
function act(x: Wish) {
  if (x.do === 'hubs') return { hubs: rooms.society.hubs.list.map((h) => ({ no: h.no, size: h.size })) };
  const w = worlds()[x.world ?? 0]; if (!w) return { rooms: rooms.stats.rooms }; const p = w.players.find((a) => a.name === x.name); let id = 0;
  if (x.do === 'js') return { got: new Function('w', x.code!)(w) ?? null };
  if (x.do === 'pilot') { const q = pilot(w); q.done = goalOf(w, x.until!); q.speed = x.speed ?? 8; q.on = true; return {}; }
  if (x.do === 'quest') { const { run } = w.state; return { on: pilots.get(w)?.on ?? false, map: mapNote(w.map), phase: run.phase, quest: run.quest, objective: run.objective, bossDown: run.bossDown, boss: run.bossId ? w.actor(run.bossId)?.hp : 0, time: w.state.time, players: w.players.map((a) => ({ id: a.id, name: a.name, x: a.x, z: a.z, away: !!a.mem.absent, xp: w.lootOf(a.id).xp, items: w.lootOf(a.id).items.length, resources: w.lootOf(a.id).resources })), helper: w.state.actors.filter((a) => a.kind === 'companion').length, /* wenn es nicht weitergeht */ dialogs: Object.keys(w.mem.dialogs ?? {}), exits: w.state.interactables.filter((i) => i.kind === 'exit_portal').map((i) => [i.x, i.z, i.state, i.prompt, i.progress]), hands: w.players.map((a) => [w.inputs.get(a.id)?.buttons, !!a.mem.interactLock, a.mem.botThing, a.mem.botHold]) }; }
  if (x.do === 'calm') { w.mem.spawned = Object.fromEntries(w.map.rooms.map((q) => [q.id, true])); for (const e of w.state.actors.filter((a) => a.kind === 'enemy')) w.removeActor(e.id); for (const a of w.players) { const l = w.lootOf(a.id); l.xp ||= 100; l.resources.gold ||= 300; } }
  if (x.do === 'boon' && p) offerBoons(w, p.id, { title: 'Lohn des Kampfes' });
  if (x.do === 'foe' && p) { const e = w.spawnEnemy('cursed_knight', p.x + 2, p.z, { level: 1 }); e.stats.moveSpeed = 0; id = e.id; for (const a of w.players) w.status(a, 'invulnerable', 600); /* auch er: Bei einem Bild je Sekunde gewänne sonst der Ritter */ }
  if (x.do === 'fell' && p) { p.statuses = p.statuses.filter((q) => q.id !== 'invulnerable'); w.damage(null, p, { amount: 1e7, flat: true, element: 'physical' }); }
  // Alle in Reichweite zum Aufrichten (2,2 m), gleich in welcher Reihenfolge sie beigetreten sind
  if (x.do === 'gather' && p) w.players.filter((a) => a !== p).forEach((a, i) => { const f = w.freeSpot(p.x + [1, -1, 0][i % 3]!, p.z + (i % 3 === 2 ? 1 : 0), a.radius); a.x = a.px = f.x; a.z = a.pz = f.z; });
  // Dichter Kampf zum Messen: füllt die Gegner um die Gruppe auf `count` auf; die Helden halten durch
  if (x.do === 'horde') { const kinds = ['lost', 'thorn_beast', 'shadow_hunter', 'mist_witch'] as const, foes = w.state.actors.filter((a) => a.kind === 'enemy' && !a.dead); for (const a of w.players) { a.hp = a.stats.maxHp; w.status(a, 'invulnerable', x.hold ?? 5); } for (let i = foes.length; i < (x.count ?? 22); i++) { const h = w.players[i % w.players.length]!, e = w.spawnEnemy(kinds[i % kinds.length]!, h.x + Math.sin(i * 2.4) * 6, h.z + Math.cos(i * 2.4) * 6, { level: 6 }); e.stats.maxHp *= 20; e.hp *= 20; e.mem.alert = true; } }
  // Fund in die Beute, wie aufgehoben; `item` darf Angaben zu generateItem enthalten
  if (x.do === 'find' && p) { const it = generateItem(new Rng(x.seed ?? 1), { itemLevel: 12, classId: p.setup!.classId, ...x.item }); w.lootOf(p.id).items.push(it); return { item: it }; }
  // Nebelmeer: Alle an einen Ort (`name` am nächsten), alle Gegner um einen Anteil schwächen, alle Helden unverwundbar, Stand der Fahrt
  if (x.do === 'hop' && x.at) [...w.players].sort((a, b) => Number(b.name === x.name) - Number(a.name === x.name)).forEach((a, i) => { const f = w.freeSpot(x.at!.x + i * 1.1, x.at!.z, a.radius); a.x = a.px = f.x; a.z = a.pz = f.z; });
  if (x.do === 'strike') { const by = p ?? w.players[0]!; for (const e of w.state.actors.filter((a) => a.kind === 'enemy' && !a.dead && a.team === 'foes')) w.damage(by, e, { amount: e.stats.maxHp * (x.share ?? 1), flat: true, element: 'physical' }); }
  if (x.do === 'guard') for (const a of w.players) w.status(a, 'invulnerable', x.count ?? 600);
  if (x.do === 'sea') { const b = w.state.interactables.find((i) => i.kind === 'boat'), r = w.state.run; return { sea: r.sea, objective: r.objective, goal: r.goal, boss: r.bossId, bossDown: r.bossDown, phase: r.phase, sail: b?.state === 1, boat: b && { x: b.x, z: b.z, ...b.data }, landings: w.map.sea?.landings, foes: w.state.actors.filter((a) => a.kind === 'enemy' && !a.dead).map((a) => [a.defId, Math.round(a.hp)]), crew: w.players.map((a) => ({ name: a.name, x: a.x, z: a.z, seat: a.statuses.find((q) => q.id === 'aboard')?.value ?? null, away: !!a.mem.absent, potions: a.potions })) }; }
  // Der Laufbot führt alle Helden: So wird eine Mission über das echte Netz wirklich zu Ende gespielt
  if (x.do === 'auto') { const step = w.step.bind(w), skip = new Set<number>(); let n = 0; w.step = () => { w.held.clear(); if (w.state.run.phase === 'active') { const l = w.players.filter((a) => !a.mem.absent); huntWay(w, l); if (!helm(w, l)) for (const a of l) act_(w, a, true, false, false, skip); if (isCold(w)) l.forEach((a, k) => hearth(w, a, l.slice(0, k), skip)); if (n++ % 30 === 0) for (const a of l) a.hp = Math.max(a.hp, a.stats.maxHp * 0.4); } step(); }; }
  // Gleich vor den Boss: alle Siegel gebrochen
  if (x.do === 'edda') { for (const r of w.map.rooms) if (r.type !== 'boss') { w.mem.spawned[r.id] = true; if (!w.state.run.cleared.includes(r.id)) w.state.run.cleared.push(r.id); } w.mem.keysLeft = 0; for (const e of w.state.actors.filter((a) => a.kind === 'enemy')) w.removeActor(e.id); for (const g of w.state.gates) g.closed = false; const b = w.map.rooms.find((r) => r.type === 'boss')!; for (const a of w.players) { const f = w.freeSpot(b.x, b.z + b.r * 0.6, a.radius); a.x = a.px = f.x; a.z = a.pz = f.z; } }
  // Vereiste Türen: Gruppe vor die Tür (nach dem Sieg vor den Ausgang), Helden halten durch, Wärter fällt bald
  if (x.do === 'door') { const v = w.mem.door, i = w.state.interactables.find((q) => q.kind === 'ice_door' && !!q.data.exit === !!v); w.mem.spawned = Object.fromEntries(w.map.rooms.map((q) => [q.id, true])); if (i && (!v || v.won)) for (const a of w.heroes) { const f = w.freeSpot(i.x + Math.sin(i.rot) * 1.5, i.z + Math.cos(i.rot) * 1.5, a.radius); a.x = a.px = f.x; a.z = a.pz = f.z; } }
  if (x.do === 'sturdy') for (const a of w.heroes) if (a.stats.maxHp < 20000) a.stats.maxHp = a.hp = 20000; else if (!a.downed) a.hp = Math.max(a.hp, a.stats.maxHp * 0.7); else if (!a.dead) reviveActor(w, a, 0, 0.7);
  if (x.do === 'weaken') for (const a of w.state.actors) if (a.boss && !a.dead) { a.hp = Math.min(a.hp, a.stats.maxHp * 0.03); /* Im Archiv ist er nur im Licht zu treffen */ if (w.mem.door?.id === 'archive') for (const i of w.state.interactables) if (i.data.lamp && i.state === 0) setLamp(w, i, true); }
  // `boss`: als wäre es der Kampf am Ende des Kapitels gewesen, danach folgt der Kapitelfilm
  if (x.do === 'end') { const q = w.state.run.quest; if (x.boss && q) { Object.assign(q, { step: 'boss', done: q.need, complete: true }); w.state.run.bossDown = true; } w.endRun(!!x.victory); }
  const run = w.state.run; return { id, ...rooms.stats, door: w.mem.door ? { id: w.mem.door.id, won: w.mem.door.won } : null, doors: run.doors ?? [], tricked: run.tricked ?? 0, zones: w.state.zones.map((z) => z.look), ice: w.state.interactables.filter((i) => i.kind === 'ice_door' && !i.data.exit).map((i) => i.state), run: { objective: run.objective, cleared: run.cleared, fires: run.fires, frozen: run.frozen, firstWin: run.firstWin, bossDown: run.bossDown, time: run.time, sun: run.sun, opened: run.opened, rested: run.rested, early: run.early, jobs: run.jobs, hunt: run.hunt, tracks: run.tracks, hunted: run.hunted, beam: run.beam }, bowls: w.state.interactables.filter((i) => i.kind === 'firebowl').map((i) => i.state), heat: Object.fromEntries(w.players.map((a) => [a.name, a.mem.sun ?? 0])), cold: Object.fromEntries(w.players.map((a) => [a.name, a.mem.cold ?? 0])), light: covers(w).map((i) => i.state), phase: w.state.run.phase, region: w.state.spec.regionId, actors: w.state.actors.map((a) => ({ id: a.id, kind: a.kind, name: a.name, x: a.x, z: a.z, hp: a.hp, max: a.stats.maxHp, downed: a.downed, dead: a.dead })) };
}
process.on('message', (m: { id: number; wish: Wish }) => process.send?.({ id: m.id, answer: act(m.wish) }));
const end = () => void service.stop().finally(() => process.exit(0)); process.on('SIGTERM', end); process.on('disconnect', end);
process.send?.({ ready: service.port });
