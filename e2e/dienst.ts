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
import { FIGHT } from '../src/sim/rules';
import { BTN } from '../src/contracts/sim';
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
interface Wish { do: 'state' | 'calm' | 'boon' | 'foe' | 'fell' | 'gather' | 'end' | 'horde' | 'find' | 'hubs' | 'sea' | 'hop' | 'strike' | 'guard' | 'auto' | 'edda' | 'door' | 'sturdy' | 'weaken' | 'js' | 'quest' | 'pilot'; /** Ziel des Lotsen: part:2 · complete · boss:0.6 (Anteil Leben) · over */ until?: string; /** Schritte je Takt */ speed?: number; /** Lotse als Bilderlauf */ watch?: boolean; at?: { x: number; z: number }; share?: number; /** Sekunden, die eine Horde den Helden nichts anhat: So misst die Probe die Leitung und nicht die Treffer */ hold?: number; /** welche der laufenden Welten, sonst die erste */ world?: number; /** Eingriff als Code: bekommt die Welt `w`, sein Wert kommt zurück */ code?: string; count?: number; name?: string; victory?: boolean; boss?: boolean; seed?: number; item?: Partial<Parameters<typeof generateItem>[1]> }
const config = readConfig(), at = paths(config.home); let rooms!: Rooms; /** Kapitel an, zusammen mit `?debug&kapitel` im Browser; der Helferfaden kennt den Schalter nicht, darum rechnet er dann hier */ const chapters = !!process.env.E2E_KAPITEL; /* `0`: ausdrücklich ohne, wie `&kapitel=0` */ if (chapters) usePace(process.env.E2E_KAPITEL !== '0');
const helper = chapters ? inlineHelper({ db: at.db, backups: at.backups, backupDays: config.backupDays }) : await threadHelper(pathToFileURL(process.env.ECLIPSE_WORKER!), { db: at.db, backups: at.backups, backupDays: config.backupDays }, (e) => { console.error('Helfer', e); process.exit(1); });
const service = await startService({ config, helper, log: fileLog(at.log), createRooms: async (d) => { const r = await openRooms(d); rooms = r.rooms; return r; } });

/** Laufende Welten; der Missionsteil reicht sie nur für diese Prüfungen heraus. */ const worlds = (): World[] => (rooms.expeditions as { worlds?(): World[] }).worlds?.() ?? [];
/**
 * Lotse: spielt alle verbundenen Helden im Zeitraffer bis `until`. So dauert ein Auftrag Sekunden, und was die Browser sehen, kommt trotzdem über die echte Leitung.
 * Die Helden fallen dabei nicht, und Gegner halten weniger aus: Geprüft wird das Zusammenspiel, nicht die Schwierigkeit (die misst tests/quests.groups.ts).
 */
interface Pilot { on: boolean; speed: number; done(): boolean; /** Bilderlauf: hält an sehenswerten Stellen auf echtes Tempo, lässt Segen nacheinander wählen und Gestürzte von den anderen aufrichten */ watch?: Watch }
interface Watch { n: number; name: string; /** bis dahin echtes Tempo */ slow: number; last: number; seen: Set<string>; /** seit wann ein Fenster offen ist */ open: Map<number, number>; /** darf stürzen */ weak: number; /** bis hierher ist fotografiert */ ack: number; /** Wichtiges, das kam, während noch fotografiert wurde */ next: string[] }
/** Offene Fenster je Spieler */ const askOf = (w: World) => Object.fromEntries(Object.values((w.mem.dialogs ?? {}) as Record<string, { playerId: number; dialog: { id: string; kind?: string } }>).map((d) => [d.playerId, d.dialog]));
const once = (k: string, v: Watch) => !v.seen.has(k) && !!v.seen.add(k);
/** Was sofort ins Bild gehört */
function loudOf(w: World, v: Watch): string | undefined {
  for (const e of w.events) { if (e.type === 'bossIntro') return 'boss-auftritt'; if (e.type === 'death' && (e.boss || w.actor(e.actorId)?.midboss)) return `ende-${e.defId}`; }
  if (w.players.some((h) => h.downed) && once('sturz', v)) return 'sturz'; if (Object.values(askOf(w)).some((d) => d.kind === 'boon') && once('segen', v)) return 'segen';
  return undefined;
}
/** Was ist gerade zu sehen? Wie in augen.mjs, nur für die ganze Gruppe */
function sightOf(w: World, v: Watch): string {
  const t = w.state.time, near = (o: { x: number; z: number }, r: number) => w.players.some((h) => Math.hypot(o.x - h.x, o.z - h.z) < r), once = (k: string, name = k) => (v.seen.has(k) ? '' : (v.seen.add(k), name)), run = w.state.run;
  if (t - v.last < 2) return ''; const boss = w.state.actors.find((o) => (o.boss || o.midboss) && !o.dead && (o.boss || o.mem.alert) && near(o, 14)), part = boss && (boss.boss ?? boss.midboss)!;
  if (boss && part!.transition > 0.3) { const s = once(`w${part!.phase}`, `wandel${part!.phase}`); if (s) return s; } if (boss?.action) { const s = once(`b${part!.phase}${boss.action.id}`, `boss-p${part!.phase}-${boss.action.id}`); if (s) return s; }
  for (const d of Object.values(askOf(w))) if (d.kind !== 'boon') { const s = once(`g${d.id}`, 'gespraech'); if (s) return s; }
  if (run.wait) { const s = once('warten'); if (s) return s; } if (run.quest?.done && once(`z${run.quest.done}`)) return `ziel${run.quest.done}`;
  const foes = w.state.actors.filter((o) => o.team === 'foes' && !o.dead && o.mem.alert && near(o, 6)); if (!boss && foes.length > 1 && foes.some((o) => o.action)) { const s = once('k1', 'kampf1') || (t - v.last > 25 ? once('k2', 'kampf2') || once('k3', 'kampf3') : ''); if (s) return s; }
  if (w.state.interactables.some((i) => i.kind === 'exit_portal' && near(i, 5))) return once('portal'); return '';
}
const pilots = new WeakMap<World, Pilot>();
function pilot(w: World): Pilot {
  const have = pilots.get(w); if (have) return have; const p: Pilot = { on: false, speed: 1, done: () => true }, skip = new Set<number>(), bowls = new Set<number>(), step = w.step.bind(w), room = [...(rooms.expeditions as unknown as { list: Set<{ world: RoomWorld }> }).list].find((m) => m.world.world === w)!.world, tick = room.step.bind(room); pilots.set(w, p);
  w.step = () => {
    if (p.on) w.held.clear(); // er spielt sie selbst, im Zeitraffer: Auf Eingaben der Browser wartet hier niemand
    const afloat = p.on && w.state.run.phase === 'active' && helm(w, w.players.filter((h) => !h.mem.absent)); // Nebelmeer: alle rudern
    const v = p.on ? p.watch : undefined, asks = askOf(w);
    for (const h of w.players) if (w.state.run.phase === 'active') { if (v && v.weak === h.id) { if (h.downed) { v.seen.add('lag'); h.hp = Math.max(h.hp, 1); } else if (v.seen.has('lag')) v.weak = 0; } else { if (h.downed) reviveActor(w, h, h.id, 1); h.hp = v ? Math.max(h.hp, h.stats.maxHp * 0.45) : h.stats.maxHp; } if (v && (asks[h.id] || h.downed)) { w.inputs.delete(h.id); continue; } /* nach fünf Sekunden hilft der Nächste auf */ const low = v && w.players.find((q) => q.downed && v.weak === q.id); if (low && low.bleedout < FIGHT.bleedout - 5 && w.players.filter((q) => !q.downed && !q.mem.absent).sort((a, b) => Math.hypot(a.x - low.x, a.z - low.z) - Math.hypot(b.x - low.x, b.z - low.z))[0] === h) { const d = Math.hypot(low.x - h.x, low.z - h.z), k = d > 1.5 ? 1 / d : 0; w.inputs.set(h.id, { seq: w.inputs.get(h.id)?.seq ?? 0, mx: (low.x - h.x) * k, mz: (low.z - h.z) * k, aimX: low.x, aimZ: low.z, buttons: k ? 0 : BTN.interact, targetId: 0 }); continue; }
      if (p.on && !afloat && !h.mem.absent) drivePlayer(w, h, true, false, false, skip); }
    if (p.on && isCold(w) && w.state.run.phase === 'active') { const l = w.players.filter((h) => !h.mem.absent); l.forEach((h, k) => hearth(w, h, l.slice(0, k), bowls)); } // Frostkrone: aufwärmen und auftauen
    for (const e of w.state.actors) if (e.team === 'foes' && !e.mem.thinned) { e.mem.thinned = true; e.stats.maxHp *= 0.35; e.hp *= 0.35; } step();
    if (v && w.state.run.phase === 'active') { const busy = v.n > v.ack, big = loudOf(w, v), s = busy ? '' : (v.next.shift() ?? big ?? '') || sightOf(w, v); if (busy && big) v.next.push(big); else if (s) { v.n++; v.name = s; v.last = w.state.time; if (big && big !== s) v.next.push(big); } v.slow = v.n > v.ack || v.next.length ? Infinity : 0; for (const h of w.players) if (!asks[h.id]) v.open.delete(h.id); else if (!v.open.has(h.id)) v.open.set(h.id, w.state.time); }
    if (p.on) for (const d of Object.values((w.mem.dialogs ?? {}) as Record<string, { playerId: number; dialog: { id: string; kind?: string; options: { id: string; disabled?: boolean }[] } }>)) if (!v || /* einer nach dem anderen */ w.state.time - (v.open.get(d.playerId) ?? w.state.time) > 4 + 5 * w.players.findIndex((h) => h.id === d.playerId)) w.command(d.playerId, { cmd: 'dialog', dialogId: d.dialog.id, option: d.dialog.kind === 'boon' ? d.dialog.options[0]!.id : /* Türen-Auftrag: hinein, sobald sie sich auftauen lässt */ w.state.run.quest?.kind === 'door' && d.dialog.id.startsWith('door_') && !d.dialog.options[0]!.disabled ? 'enter' : 'close' });
  };
  room.step = () => { for (let i = 0; i < (p.on && !(p.watch && p.watch.slow > Date.now()) ? p.speed : 1); i++) { if (p.on && p.done()) p.on = false; tick(); if (!p.on) return; } }; return p;
}
function goalOf(w: World, until: string): () => boolean {
  const [what, n] = until.split(':'), { run } = w.state; if (what === 'part') return () => run.quest!.done >= Number(n) || run.phase !== 'active'; if (what === 'complete') return () => !!run.quest?.complete || !!run.bossDown || run.phase !== 'active';
  if (what === 'boss') return () => { const b = run.bossId ? w.actor(run.bossId) : null; return (!!b && b.hp < b.stats.maxHp * Number(n)) || !!run.bossDown || run.phase !== 'active'; }; return () => run.phase !== 'active';
}
function act(x: Wish) {
  if (x.do === 'hubs') return { hubs: rooms.society.hubs.list.map((h) => ({ no: h.no, size: h.size })) };
  const w = worlds()[x.world ?? 0]; if (!w) return { rooms: rooms.stats.rooms }; const p = w.players.find((a) => a.name === x.name); let id = 0;
  if (x.do === 'js') return { got: new Function('w', x.code!)(w) ?? null };
  if (x.do === 'pilot') { const q = pilot(w); q.done = goalOf(w, x.until!); q.speed = x.speed ?? 8; q.watch = x.watch ? (q.watch ?? { n: 0, name: '', slow: 0, last: -9, seen: new Set(), open: new Map(), weak: 0, ack: 0, next: [] }) : undefined; q.on = true; return {}; }
  if (x.do === 'quest') { const { run } = w.state; const seen = pilots.get(w)?.watch; if (seen && x.count !== undefined) seen.ack = x.count; return { on: pilots.get(w)?.on ?? false, sight: pilots.get(w)?.watch ? { n: pilots.get(w)!.watch!.n, name: pilots.get(w)!.watch!.name } : null, map: mapNote(w.map), phase: run.phase, quest: run.quest, objective: run.objective, bossDown: run.bossDown, boss: run.bossId ? w.actor(run.bossId)?.hp : 0, time: w.state.time, players: w.players.map((a) => ({ id: a.id, name: a.name, x: a.x, z: a.z, away: !!a.mem.absent, xp: w.lootOf(a.id).xp, items: w.lootOf(a.id).items.length, resources: w.lootOf(a.id).resources })), helper: w.state.actors.filter((a) => a.kind === 'companion').length, /* wenn es nicht weitergeht */ dialogs: Object.keys(w.mem.dialogs ?? {}), exits: w.state.interactables.filter((i) => i.kind === 'exit_portal').map((i) => [i.x, i.z, i.state, i.prompt, i.progress]), hands: w.players.map((a) => [w.inputs.get(a.id)?.buttons, !!a.mem.interactLock, a.mem.botThing, a.mem.botHold]) }; }
  if (x.do === 'calm') { w.mem.spawned = Object.fromEntries(w.map.rooms.map((q) => [q.id, true])); for (const e of w.state.actors.filter((a) => a.kind === 'enemy')) w.removeActor(e.id); for (const a of w.players) { const l = w.lootOf(a.id); l.xp ||= 100; l.resources.gold ||= 300; } }
  if (x.do === 'boon' && p) offerBoons(w, p.id, { title: 'Lohn des Kampfes' });
  if (x.do === 'foe' && p) { const e = w.spawnEnemy('cursed_knight', p.x + 2, p.z, { level: 1 }); e.stats.moveSpeed = 0; id = e.id; for (const a of w.players) w.status(a, 'invulnerable', 600); /* auch er: Bei einem Bild je Sekunde gewänne sonst der Ritter */ }
  if (x.do === 'fell' && p) { const v = pilots.get(w)?.watch; if (v) v.weak = p.id; p.statuses = p.statuses.filter((q) => q.id !== 'invulnerable'); w.damage(null, p, { amount: 1e7, flat: true, element: 'physical' }); }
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
