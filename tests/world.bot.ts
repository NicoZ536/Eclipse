/** Spielt einen ganzen Lauf: folgt dem Wegweiser, kämpft mit dem Kampf-Bot, öffnet Truhen, wählt den ersten Segen. */
import type { Actor, DoorSpec, PlayerSetup, QuestSpec, SimEvent } from '../src/contracts/sim';
import { BTN } from '../src/contracts/sim';
import type { ClassId, CompanionId, DifficultyId, RegionId } from '../src/contracts/ids';
import { World } from '../src/sim/World';
import { Regions } from '../src/sim/registry';
import { navOf } from '../src/sim/ai/nav';
import { nextRoom } from '../src/sim/world/director';
import { walkMask } from '../src/sim/world/gen/validate';
import { distances } from '../src/sim/world/gen/plan';
import { calm } from '../src/sim/world/api';
import { fightsOf } from '../src/sim/world/encounters';
import { angleTo, dist } from '../src/core/math';
import { bowls, isCold, stageOf } from '../src/sim/world/cold';
import { drive, hero, type BotOpts } from './ai.bot';
import { currentOrder } from '../src/sim/ai/orders';
import { lamps } from '../src/sim/world/doors/archive';
import { InteractableHandlers } from '../src/sim/registry';
import { isleOf } from '../src/sim/world/gen/sea';
import { spec } from './helpers';
import { sailTo } from './sea.bot';

export interface RunReport { region: RegionId; phase: string; minutes: number; bossAt: number; kills: number; downs: number; rooms: string; xp: number; items: number; boons: number; fights: { room: string; kind: string; sec: number }[]; stuck: string; /** Verblutete */ deaths: number; /** meiste Gegner zugleich */ most: number; /** Erfahrung je Kopf */ xps: number[]; /** Prozessorzeit je Tick in ms */ tick: number; w: World }
export function playRun(o: { /** vereiste Tür dieser Karte, siehe MapSpec */ door?: DoorSpec; /** Auftrag statt freier Expedition */ quest?: QuestSpec; /** altes Gebiet am frühen Morgen */ early?: boolean; region: RegionId; seed: number; cls?: ClassId; cls2?: ClassId; /** ganze Gruppe, ersetzt cls und cls2 */ party?: ClassId[]; level?: number; boost?: number; /** öffnet Truhen am Weg */ explore?: boolean; /** besucht vor dem Boss jeden bekannten Raum */ full?: boolean; /** geht nach dem Boss zum Start zurück und wieder zum Portal */ back?: boolean; difficulty?: DifficultyId; maxMin?: number; /** fertige Helden aus Spielständen, ersetzen Klasse, Level und boost */ setups?: PlayerSetup[]; companion?: CompanionId; /** Reaktion und Eigenheiten des Bots */ bot?: BotOpts; /** nach jedem Tick, mit dessen Ereignissen */ watch?: (w: World, me: Actor, events: SimEvent[]) => void; /** wechselt mitten im Lauf in eine andere Welt */ move?: (w: World, me: Actor) => { w: World; heroes: Actor[] } | null }): RunReport {
  let w = new World({ ...spec(o.region, o.seed), difficulty: o.difficulty ?? 'wanderer', ...(o.quest ? { quest: o.quest } : {}), ...(o.early ? { early: true as const } : {}), ...(o.door ? { door: o.door } : {}) }); const level = o.level ?? o.quest?.level ?? Regions.get(o.region).level, list = o.party ?? [o.cls ?? 'guardian', ...(o.cls2 ? [o.cls2] : [])]; let heroes = o.setups ? o.setups.map((s) => w.addPlayer(structuredClone(s))) : list.map((c) => hero(w, c, level, o.boost ?? 1)), p = heroes[0]!; if (heroes.length < 2) w.addCompanion(p.id, o.companion ?? 'c_healer', o.setups ? p.level : level);
  const began = new Map<number, number>(), fights: RunReport['fights'] = [], skip = new Set<number>(); let bossAt = 0, still = 0, lx = 0, lz = 0, stuck = '', downs = 0, boons = 0, deaths = 0, most = 0, cpu = 0, ticks = 0; const max = (o.maxMin ?? 25) * 3600;
  for (let i = 0; i < max && w.state.run.phase === 'active'; i++) {
    for (const f of fightsOf(w)) if (f.active && !began.has(f.roomId)) began.set(f.roomId, w.state.time);
    if (w.map.sea) sail(w, heroes); huntWay(w, heroes);
    for (const h of heroes) act(w, h, o.explore ?? true, !!o.full, !!o.back, skip, o.bot); if (isCold(w)) heroes.forEach((h, k) => hearth(w, h, heroes.slice(0, k), skip)); const c0 = process.cpuUsage(); w.step(); const c = process.cpuUsage(c0); cpu += c.user + c.system; ticks++; most = Math.max(most, w.state.run.enemiesLeft);
    const events = w.drain(); o.watch?.(w, p, events); const other = o.move?.(w, p); if (other) { ({ w, heroes } = other); p = heroes[0]!; began.clear(); continue; }
    for (const e of events) {
      if (e.type === 'room' && e.what === 'cleared') { const r = w.map.rooms.find((x) => x.id === e.roomId)!; fights.push({ room: r.name, kind: r.type, sec: Math.round(w.state.time - (began.get(r.id) ?? w.state.time)) }); }
      if (e.type === 'bossIntro') bossAt = w.state.run.time; if (e.type === 'downed' && heroes.some((h) => h.id === e.actorId)) downs++; if (e.type === 'death' && heroes.some((h) => h.id === e.actorId)) deaths++; if (e.type === 'boon') boons++;
      if (e.type === 'dialog') { const d = e.dialog; w.command(e.playerId, { cmd: 'dialog', dialogId: d.id, option: d.kind === 'boon' ? d.options[0]!.id : o.bot?.stages && d.id.startsWith('door_') && !d.options[0]!.disabled ? 'enter' : 'close' }); }
    }
    // Festhängen erkennen
    if (i % 600 === 0) { const foes = w.state.actors.some((a) => a.team === 'foes' && !a.dead && a.mem.alert); if (!foes && dist(lx, lz, p.x, p.z) < 1.5 && !p.downed) { if (++still > 2) { stuck = `${p.x.toFixed(1)},${p.z.toFixed(1)} Ziel ${JSON.stringify(w.state.run.goal)} ${w.state.run.objective}`; break; } } else still = 0; lx = p.x; lz = p.z; }
  }
  const l = w.lootOf(p.id), r = w.state.run; return { region: o.region, phase: r.phase, minutes: +(r.time / 60).toFixed(1), bossAt: +(bossAt / 60).toFixed(1), kills: l.kills, downs, rooms: `${r.discovered.length}/${w.map.rooms.length}`, xp: l.xp, items: l.items.length, boons, fights, stuck, deaths, most, xps: heroes.map((h) => w.lootOf(h.id).xp), tick: cpu / 1000 / ticks, w };
}
/** Nebelmeer: Feuer anzünden, einsteigen, zur nächsten offenen Insel rudern und anlegen. Den Weg an Land geht der Laufbot selbst. */
function sail(w: World, heroes: Actor[]) {
  const boat = w.state.interactables.find((i) => i.kind === 'boat')!, sea = w.state.run.sea!, L = w.map.sea!.landings, use = (kind: 'boat' | 'landing' | 'signal_fire', i: { id: number }) => { const o = w.state.interactables.find((q) => q.id === i.id)!, h = InteractableHandlers.get(kind), by = heroes.find((q) => !q.dead && !q.downed) ?? heroes[0]!; if (h.canUse!(w, o, by)) h.use(w, o, by); };
  for (const f of w.state.interactables) if (f.kind === 'signal_fire' && f.state === 1 && heroes.some((h) => dist(h.x, h.z, f.x, f.z) < 3)) use('signal_fire', f);
  const g = w.state.run.goal; if (boat.state === 0 && g && dist(g.x, g.z, boat.x, boat.z) < 0.2 && heroes.every((h) => h.dead || dist(h.x, h.z, boat.x, boat.z) < 9)) use('boat', boat);
  if (boat.state !== 1) return; const goal = w.state.run.goal, open = L.map((l, n) => ({ l, n })).filter(({ l }) => (sea.lit.length >= 2 ? l.isle === 'watch' : l.isle !== 'watch' && l.isle !== 'pier' && !sea.lit.includes(l.isle))).sort((a, b) => dist(a.l.bx, a.l.bz, goal?.x ?? boat.x, goal?.z ?? boat.z) - dist(b.l.bx, b.l.bz, goal?.x ?? boat.x, goal?.z ?? boat.z))[0]; if (!open) return;
  if (sailTo(w, open.n) >= 0) { for (let i = 0; i < 12; i++) w.step(); const l = w.state.interactables.find((i) => i.kind === 'landing' && i.data.n === open.n)!; use('landing', l); }
}
/** Frostkrone: Wie ein Mensch geht er zum Aufwärmen an die nächste Feuerschale und zündet im Bosskampf die Schalen an, die das Wiegenlied oder den Sturm brechen. */
export function hearth(w: World, h: Actor, before: Actor[], skip: Set<number>) {
  h.mem.botBowl = 0; if (!w.isAlive(h)) return; const inp = w.inputs.get(h.id)!, all = bowls(w).filter((i) => !skip.has(i.id)), boss = w.state.actors.find((a) => a.team === 'foes' && !a.dead && !!a.boss && !!a.mem.alert), near = (l: typeof all, r: number) => l.map((i) => ({ i, d: dist(i.x, i.z, h.x, h.z) })).filter((q) => q.d < r).sort((p, q) => p.d - q.d)[0]?.i;
  const dark = all.filter((i) => i.state === 0), song = !!boss?.mem.song, storm = !!boss?.mem.storm, fight = !!w.nearest(h.x, h.z, 12, (a) => a.team === 'foes' && !!a.mem.alert); let goal: (typeof all)[number] | undefined;
  if (song) goal = near(dark.filter((i) => !before.some((o) => o.mem.botBowl === i.id)), 40) ?? near(dark, 40);
  else if (boss && ((storm && !all.some((i) => i.state === 1 && dist(i.x, i.z, boss.x, boss.z) < 30)) || (!boss.action && !before.length && all.every((i) => i.state === 0 || dist(i.x, i.z, boss.x, boss.z) > 30)))) goal = near(dark, 30);
  // Aufwärmen, bis nichts mehr übrig ist; mitten im Kampf erst, wenn die Kälte wirklich stört
  else if (h.mem.botWarm || stageOf(h) >= (fight ? 4 : 2)) { goal = near(all, fight ? 14 : 26); h.mem.botWarm = !!goal && (h.mem.cold ?? 0) > 0; if (!h.mem.botWarm) goal = undefined; }
  if (!goal || (inp.buttons & BTN.dodge)) return; h.mem.botBowl = goal.id; const d = dist(goal.x, goal.z, h.x, h.z);
  if (goal.state === 0 && d <= 1.5) { inp.mx = inp.mz = 0; inp.buttons = BTN.interact; if ((h.mem.botLight = (h.mem.botLight ?? 0) + 1) > 600 && !boss) { h.mem.botLight = 0; skip.add(goal.id); } /* etwas anderes liegt näher und fängt die Taste ab */ return; }
  if (goal.state === 1 && d < 3.5) { if (!fight) inp.mx = inp.mz = 0; return; }
  const to = way(w, h, goal, true); if (!to) { skip.add(goal.id); return; } const a = angleTo(h.x, h.z, to.x, to.z); inp.mx = Math.sin(a); inp.mz = Math.cos(a);
}
/** Die Regel des Ortes: Wer im Dunkeln an einer Lampe oder im dichten Rauch an einem Blasebalg steht, benutzt sie. Allein tut es sonst der Begleiter. */
export function useRule(w: World, p: Actor): boolean {
  const id = w.mem.door?.id; if ((id !== 'archive' && id !== 'kiln') || !w.isAlive(p) || (id === 'archive' && lamps(w).some((i) => i.state === 1)) || (id === 'kiln' && currentOrder(w)?.kind !== 'hold')) return false;
  const it = w.state.interactables.find((i) => i.data.door === id && i.state === 0 && (i.kind === 'firebowl' || i.kind === 'lever') && dist(i.x, i.z, p.x, p.z) < 2); if (!it) return false; const inp = w.inputs.get(p.id)!; inp.mx = inp.mz = 0; inp.buttons = BTN.interact; return true;
}
/** Unterstadt: Lauscht ein Boss, bleibt der Bot stehen. Sollen Glocken klingen, läutet jeder die ihm nächste freie. */
function underRule(w: World, h: Actor): boolean {
  if (!w.isAlive(h)) return false; const b = w.state.actors.find((a) => !a.dead && (a.defId === 'councilman' || a.defId === 'town_crier')); if (!b) return false; const inp = w.inputs.get(h.id)!, c = b.action, stop = () => { inp.mx = inp.mz = inp.buttons = 0; };
  if (c && (c.id === 'os_hush' || c.id === 'wz_proclaim') && (c.phase === 'active' || (c.phase === 'windup' && c.t > c.windup - 0.5))) { stop(); return true; }
  const shut = !!b.mem.shut, all = w.state.interactables.filter((i) => i.kind === 'chime' && dist(i.x, i.z, b.x, b.z) < 20), l = all.filter((i) => i.state === 0); if (!l.length || !(shut || (c?.id === 'os_crowd' && c.phase === 'windup' && !all.some((i) => i.state === 1)))) return false;
  const free = w.players.filter((p) => w.isAlive(p) && !p.mem.absent); let mine: (typeof l)[number] | undefined; for (const i of [...l]) { if (!free.length) break; const p = free.reduce((q, o) => (dist(o.x, o.z, i.x, i.z) < dist(q.x, q.z, i.x, i.z) ? o : q)); if (p === h) { mine = i; break; } if (!shut) break; free.splice(free.indexOf(p), 1); }
  if (!mine || inp.buttons & BTN.dodge) return false; const d = dist(mine.x, mine.z, h.x, h.z); if (d <= 1.5) { stop(); inp.buttons = BTN.interact; return true; } const to = way(w, h, mine, false) ?? mine, a = angleTo(h.x, h.z, to.x, to.z); inp.mx = Math.sin(a); inp.mz = Math.cos(a); inp.buttons = 0; return true;
}
/** Jagd vom Brett: Bis das Glied geholt ist, geht der Bot ihren Orten nach statt dem Gebietsziel und liest Spuren im Vorbeigehen. Jeden Tick vor `act` rufen. */
export function huntWay(w: World, heroes: Actor[]) {
  const s = w.state.run.hunt; if (!s || s.step === 'done' || !s.goal || w.mem.door) return; w.state.run.goal = { ...s.goal }; const track = InteractableHandlers.get('hunt_track');
  for (const i of w.state.interactables) if (i.kind === 'hunt_track') for (const h of heroes) if (w.isAlive(h) && dist(i.x, i.z, h.x, h.z) < i.radius + 1 && track.canUse!(w, i, h)) track.use(w, i, h);
}
/** Ein Schritt des Laufbots, auch für den Dauerlauf im Browser (e2e/dauerlauf.mjs) */
export function act(w: World, h: Actor, explore: boolean, full: boolean, back: boolean, skip: Set<number>, bot?: BotOpts) {
  const foe = w.nearest(h.x, h.z, 16, (a) => a.team === 'foes' && !!a.mem.alert && !!navOf(w).waypoint(h.x, h.z, a.x, a.z, h.radius)), partner = w.heroes.find((o) => o.kind === 'player' && o !== h && o.downed && !o.dead); drive(w, h, { ...bot, seed: h.id }); if (bot?.rules && (underRule(w, h) || useRule(w, h))) return; const run = w.mem.chase !== undefined && !w.state.run.quest?.complete; if ((foe && !run) || h.downed || partner) return;
  const inp = w.inputs.get(h.id)!; inp.buttons = 0; inp.mx = inp.mz = 0;
  const quest = w.state.run.quest, up = w.state.run.climb, won = up ? !w.mem.botClimbs && up.rest && up.height > 0 : quest ? quest.complete && (quest.kind !== 'dark' || !!bot?.home || quest.done >= quest.need) : w.state.run.bossDown, things = explore && !run ? w.state.interactables.filter((i) => i.state === 0 && !!i.prompt && !skip.has(i.id) && ['chest', 'resource', 'shrine', 'campfire', 'exit_portal', 'quest', 'chain_bolt', 'sun_cloth', 'sun_shutter', ...(bot?.stages ? ['ice_door', 'hunt_track'] : [])].includes(i.kind) && (i.kind !== 'ice_door' || (!i.data.shut && !!InteractableHandlers.get('ice_door').canUse!(w, i, h))) && (!i.kind.startsWith('sun_') || !i.data.arena) && (i.kind !== 'quest' || calm(w, i.roomId)) && (i.id === h.mem.botThing || dist(i.x, i.z, h.x, h.z) < 22) && (i.kind !== 'exit_portal' || w.state.run.phase !== 'active')) : [];
  // Ein einmal gewähltes Objekt bleibt Ziel, sonst pendelt der Bot zwischen zweien
  const near = things.find((i) => i.id === h.mem.botThing) ?? things.sort((a, b) => dist(a.x, a.z, h.x, h.z) - dist(b.x, b.z, h.x, h.z))[0]; h.mem.botThing = near?.id;
  // Rundgang: der nächste unbesuchte Raum bleibt Ziel, bis er betreten ist
  let tour: { x: number; z: number } | null = null; if (full && !w.state.run.bossDown && w.mem.here !== undefined) {
    const left = w.map.rooms.filter((r) => r.type !== 'secret' && r.type !== 'boss' && !w.state.run.discovered.includes(r.id) && (!w.map.sea || isleOf(r) === isleOf(w.map.rooms.find((q) => q.id === w.mem.here)!))).map((r) => r.id); if (!left.includes(w.mem.botRoom)) { let best = Infinity; for (const id of left) { const d = distances(w.map.rooms, w.mem.here)[id]!; if (d < best) { best = d; w.mem.botRoom = id; } } }
    const n = left.length ? nextRoom(w, w.mem.here, [w.mem.botRoom]) : null; if (n) tour = { x: n.x, z: n.z };
  }
  // Rückweg: erst wieder zum Start, dann durch das Portal
  const home = w.map.rooms.find((r) => r.type === 'start')!; if (back && w.mem.bossDown && !w.mem.botHome) { if (dist(h.x, h.z, home.x, home.z) < 4) w.mem.botHome = true; else { const n = nextRoom(w, w.mem.here ?? home.id, [home.id]); tour = n ? { x: n.x, z: n.z } : home; } }
  // Jagd: ins Lager und dem Fliehenden nach; hinter einer Tür gibt es nur den Wärter und den Ausgang
  const hunt = w.state.run.hunt; if (bot?.stages && !w.mem.door && hunt?.goal && (hunt.step === 'camp' || hunt.step === 'chase')) tour = hunt.goal; const ice = bot?.stages ? w.state.interactables.find((i) => i.kind === 'ice_door' && !i.data.exit && !i.data.shut && i.state === 0 && !skip.has(i.id) && w.state.run.discovered.includes(i.roomId)) : undefined; if (ice && !w.mem.door && tour !== hunt?.goal && !w.state.run.bossDown) tour = ice;
  const out = w.mem.door?.won ? w.state.interactables.find((i) => i.kind === 'ice_door' && i.data.exit && i.prompt) : undefined; if (out && dist(h.x, h.z, out.x, out.z) < 2 && InteractableHandlers.get('ice_door').canUse!(w, out, h)) { InteractableHandlers.get('ice_door').use(w, out, h); return; } if (w.mem.door) { tour = null; if (w.mem.door.id === 'archive') for (const l of w.state.interactables) if (l.kind === 'firebowl' && l.data.lamp && l.state === 0 && dist(l.x, l.z, h.x, h.z) < 2) inp.buttons |= BTN.interact; }
  const portal = won && !(bot?.stages && hunt && hunt.step !== 'done' && hunt.step !== 'tracks') && !w.mem.door && (!back || w.mem.botHome) ? w.state.interactables.find((i) => i.kind === 'exit_portal') : undefined, t = near ?? portal ?? tour ?? w.state.run.goal; if (!t) return;
  const thing = near ?? portal, d = dist(h.x, h.z, t.x, t.z); if (thing && d < thing.radius + 1.35) { if (h.mem.botUsed !== thing.id) { h.mem.botUsed = thing.id; return; } /* erst loslassen */ h.mem.botHold = (h.mem.botHold ?? 0) + 1; inp.buttons = h.mem.botHold % 150 ? BTN.interact : 0; if (h.mem.botHold > 240 && thing.kind !== 'quest' && thing.kind !== 'chain_bolt' && thing.kind !== 'exit_portal') { skip.add(thing.id); h.mem.botHold = 0; } return; }
  // Ein Wegpunkt gilt, bis er erreicht ist: Auf der Scheitellinie zweier gleich langer Wege pendelt der Bot sonst.
  const key = `${t.x},${t.z}`, old = h.mem.botWp as { key: string; x: number; z: number; until: number } | undefined, wp = old && old.key === key && w.state.tick < old.until && dist(h.x, h.z, old.x, old.z) > 0.4 ? old : way(w, h, t, !thing) ?? (thing?.kind === 'quest' ? way(w, h, t, true) : null) /* Die nächste freie Stelle kann eine umstellte Nische hinter dem Ziel sein */; if (!wp) { if (near && near.kind !== 'quest' && near.kind !== 'chain_bolt') skip.add(near.id); const push = angleTo(h.x, h.z, t.x, t.z); inp.mx = Math.sin(push); inp.mz = Math.cos(push); return; } // ohne Weg drückt er wie ein Mensch Richtung Ziel
  if (wp !== old) h.mem.botWp = { key, x: wp.x, z: wp.z, until: w.state.tick + 50 };
  // Aus einer Nische neben dem Weg kennt das Raster keinen Ausgang: Wer fünf Sekunden lang nicht von der Stelle kommt, läuft kurz in eine andere Richtung.
  const spot = h.mem.botSpot as { x: number; z: number; t: number } | undefined; if (!spot || dist(h.x, h.z, spot.x, spot.z) > 1.5) h.mem.botSpot = { x: h.x, z: h.z, t: w.state.tick }; else if (w.state.tick - spot.t > 300) { const k = Math.floor((w.state.tick - spot.t) / 60) * 2.4; inp.mx = Math.sin(k); inp.mz = Math.cos(k); return; }
  if (Math.hypot(h.x - h.px, h.z - h.pz) < 0.02) h.mem.botJam = (h.mem.botJam ?? 0) + 1; else if (h.mem.botJam > 0 && h.mem.botJam < 20) h.mem.botJam = 0; if (h.mem.botJam > 60) h.mem.botJam = 0;
  const a = angleTo(h.x, h.z, wp.x, wp.z) + (h.mem.botJam >= 20 ? (Math.floor(w.state.tick / 90) % 2 ? 1.3 : -1.3) : 0); if (h.mem.botJam >= 20) h.mem.botJam++; inp.mx = Math.sin(a); inp.mz = Math.cos(a); inp.aimX = wp.x; inp.aimZ = wp.z;
}

/** Eigene Wegsuche über die ganze Karte (die der KI reicht nur 90 m): Entfernungsfeld je Ziel, Halbmeterraster. */
interface Way { key: string; dist: Int32Array }
const ways = new WeakMap<World, Way[]>();
export function way(w: World, h: Actor, t: { x: number; z: number }, /** Raum statt Gegenstand: ungefähr dorthin genügt */ about: boolean): { x: number; z: number } | null {
  const W = w.map.w * 2, sig = w.state.gates.map((g) => (g.closed ? 1 : 0)).join(''), cell = (x: number, z: number) => Math.floor(z * 2) * W + Math.floor(x * 2), key = `${cell(t.x, t.z)}|${sig}|${about}`; let l = ways.get(w); if (!l) ways.set(w, (l = []));
  let f = l.find((o) => o.key === key);
  if (!f) {
    const mask = walkMask({ w: w.map.w, h: w.map.h, solid: w.map.solid, props: w.map.props }, h.radius + 0.03, w.state.gates.filter((g) => g.closed)), d = new Int32Array(mask.length).fill(-1), q: number[] = [];
    // Liegt das Ziel in einer umstellten Lücke (Lagerfeuer), zählt die nächste Stelle, von der aus man weiterkommt
    for (let r = 0, k = 0; r < 16 && q.length < (about ? 400 : 1); r++) {
      for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { const i = cell(t.x, t.z) + dz * W + dx; if (mask[i] === 0 && d[i] === -1) { d[i] = 0; q.push(i); } }
      for (; k < q.length; k++) for (const o of [1, -1, W, -W]) { const n = q[k]! + o; if (n >= 0 && n < mask.length && !mask[n] && d[n] === -1) { d[n] = d[q[k]!]! + 1; q.push(n); } }
    }
    f = { key, dist: d }; l.push(f); if (l.length > 6) l.shift();
  }
  let at = cell(h.x, h.z); if (f.dist[at]! < 0) { const here = at; let best = -1; for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) { const i = here + dz * W + dx, v = f.dist[i] ?? -1; if (v >= 0 && (best < 0 || Math.abs(dx) + Math.abs(dz) < best)) { best = Math.abs(dx) + Math.abs(dz); at = i; } } if (best < 0) return null; }
  for (let k = 0; k < 4; k++) { let n = at; for (const o of [1, -1, W, -W]) if (f.dist[at + o]! >= 0 && f.dist[at + o]! < f.dist[n]!) n = at + o; if (n === at) break; at = n; }
  return f.dist[at] === 0 ? { x: t.x, z: t.z } : { x: ((at % W) + 0.5) / 2, z: (Math.floor(at / W) + 0.5) / 2 };
}
