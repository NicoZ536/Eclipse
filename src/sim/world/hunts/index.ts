/**
 * Jagd auf einen Hauptmann: zwei Spuren lesen, das Lager stürmen, dem Fliehenden ins Versteck folgen, das Kettenglied nehmen.
 * Die Karte bleibt, wie sie ist: Spuren und Lager belegen vorhandene Räume. Gejagt wird, wen der erste Spieler mit passender Wahl am Brett hängen hat.
 */
import { exact as Math } from '../../../core/exact';
import type { CaptainId, SoldierId } from '../../../contracts/ids';
import type { Actor, HuntState, MapRoom } from '../../../contracts/sim';
import { angleTo, dist } from '../../../core/math';
import { hash2 } from '../../../core/rng';
import { CAPTAINS, linkFlag, linksOf, type CaptainDef } from '../../../data/hunts/captains';
import { GUARD_FLOOR, HUNT, HUNTS_READY } from '../../../data/stages';
import { DIFFICULTY } from '../director';
import { attachPassives } from '../../ai/passives';
import { partyOf } from '../../party';
import { InteractableHandlers } from '../../registry';
import type { World } from '../../World';
import type { Carry } from '../carry';
import { whole } from '../events/keep';
import { dropResource, giveXp, healOrb, offerBoons, spawnChest, story, storyOf } from '../api';
import { fightIn, fightsOf, inRoom, roomById, startFight, type Fight } from '../encounters';
import { distances } from '../gen/plan';
import { spotInside } from '../rescue';
import { openHome, tendHome } from './home';
import { initJobs, updateJobs } from './jobs';

/** s nach dem Übergang bei halbem Leben, bis er verschwindet */ const LEAVE = 1.4;
/** s, bis Jorids Rat kommt: erst die Spur zu Ende lesen lassen; ohne Spuren kommt er kurz nach dem Auftritt des Hauptmanns */ const READ = 4.5, MET = 2.6;
interface Hunt { def: CaptainDef; /** Räume der beiden Spuren, des Lagers und des Verstecks */ trail: number[]; camp: number; hide: number; fight: Fight | null; captain: number; gone: number; /** s, bis Jorids Rat erscheint; null = noch nicht fällig oder schon gesagt */ tip: number | null; told: boolean; /** was er ins Versteck mitnimmt */ keep: { hp: number; maxHp: number; power: number; armor: number } | null }
const huntOf = (w: World): Hunt | null => w.mem.hunt ?? null;
const stateOf = (w: World): HuntState | undefined => w.state.run.hunt;

/** Wen die Gruppe jagt: die erste Wahl am Brett, die in dieses Gebiet passt */
export function chosenHunt(w: World): CaptainId | null {
  if (!HUNTS_READY && !w.mem.huntTest) return null;
  for (const p of w.players) { const id = p.setup?.board?.hunt, d = id && CAPTAINS[id]; if (d && d.region === w.state.spec.regionId) return id; } return null;
}
/** Räume, die eine Jagd belegen darf: offen erreichbar, nicht Teil der Handlung, groß genug */
const free = (r: MapRoom) => r.type === 'combat' && !r.tags.some((t) => t === 'annex' || t === 'key');
/** Hat eine Karte zu wenige Kampfräume, tun es auch andere Plätze am Weg. */
const spare = (r: MapRoom) => (r.type === 'path' || r.type === 'treasure' || r.type === 'event' || r.type === 'camp') && r.r >= 6 && !r.tags.some((t) => t === 'annex' || t === 'lock');

// ------------------------------------------------------------ Umzug einer Mission auf den Server (world/handover)
interface Before { trail: number[]; camp: number; hide: number; read: number[] }
/** Eine begonnene Jagd: wo Spuren, Lager und Versteck liegen und welche Spuren gelesen sind. Auf der Verfolgung zieht niemand um (world/quiet). */
function giveHunt(w: World): Before | undefined {
  const h = huntOf(w), s = stateOf(w); if (!h || !s || (s.step !== 'tracks' && s.step !== 'camp')) return undefined;
  return { trail: [...h.trail], camp: h.camp, hide: h.hide, read: w.state.interactables.filter((i) => i.kind === 'hunt_track' && i.state !== 0).map((i) => i.data.k as number) };
}
/** Der Browser ist nicht vertrauenswürdig: Es gelten nur Räume, die eine Jagd auch sonst belegen dürfte. `begin` stellt sie dann dort wieder auf. */
function takeHunt(w: World, raw: unknown): void {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, id = (v: unknown) => (Number.isInteger(v) ? (v as number) : -1), l = (v: unknown) => (Array.isArray(v) ? v.slice(0, 2).map(id) : []);
  const place = (n: number) => { const r = roomById(w, n); return !!r && (free(r) || spare(r)); }, camp = id(o.camp), hide = id(o.hide), trail = l(o.trail), read = [...new Set(l(o.read))].filter((k) => k === 0 || k === 1);
  if (camp === hide || !place(camp) || !place(hide) || trail.length !== 2 || trail.some((n) => !roomById(w, n))) return; w.mem.huntBefore = { trail, camp, hide, read } satisfies Before;
}

/** Räume, in die man vom Start aus kommt, ohne durch das Lager zu müssen */
function ahead(w: World, camp: MapRoom): Set<number> {
  const seen = new Set(w.map.rooms.filter((r) => r.type === 'start').map((r) => r.id)); for (const id of seen) for (const n of w.map.rooms[id]!.links) if (n !== camp.id) seen.add(n); return seen;
}
/** Beginnt, sobald der erste Spieler da ist: Vorher kennt die Welt keine Wahl. */
function begin(w: World) {
  w.mem.huntReady = true; if (w.players.some((p) => storyOf(w, p.id).has('links_1'))) w.mem.soldiers = true; /* siehe encounters: compose */ initJobs(w); const id = chosenHunt(w); if (w.state.run.hunted) { /* vor einem Umzug beendet: Der Heimweg steht wieder offen */ if (w.mem.huntGate !== undefined) openHome(w, w.mem.huntGate); return; } if (!id) return; const def = CAPTAINS[id], before = w.mem.huntBefore as Before | undefined;
  if (before) return resume(w, def, before); const seen = w.mem.spawned as Record<number, boolean>, open = w.map.rooms.filter((r) => free(r) && !seen[r.id]); if (open.length < 3) open.push(...w.map.rooms.filter((r) => spare(r) && !seen[r.id]).sort((a, b) => b.r - a.r).slice(0, 3 - open.length)); open.sort((a, b) => a.depth - b.depth); if (open.length < 2) return;
  // Lager in der zweiten Hälfte des Wegs, Versteck weit davon entfernt; Spuren davor
  const late = open.slice(Math.floor(open.length / 2)).filter((r) => r.r >= 8), camp = w.rng.pick(late.length ? late : open.slice(1)), rest = open.filter((r) => r !== camp && r.r >= 8), pool = rest.length ? rest : open.filter((r) => r !== camp);
  const hide = [...pool].sort((a, b) => dist(b.x, b.z, camp.x, camp.z) - dist(a.x, a.z, camp.x, camp.z))[w.rng.int(0, Math.min(1, pool.length - 1))]!;
  const outside = ahead(w, camp), near = w.map.rooms.filter((r) => outside.has(r.id) && r !== camp && r !== hide && r.type !== 'start' && r.type !== 'boss' && r.type !== 'secret' && r.type !== 'elite' && !r.tags.some((t) => t === 'annex' || t === 'lock')).sort((a, b) => a.depth - b.depth);
  // Die zweite Spur liegt im letzten Raum vor dem Lager: „ganz in der Nähe“ muss stimmen, und niemand soll quer durchs Gebiet zurück
  const walk = distances(w.map.rooms, camp.id), first = near[0] ?? open[0]!, from = distances(w.map.rooms, first.id), later = near.filter((r) => r !== first).sort((a, b) => walk[a.id]! - walk[b.id]!);
  /* auch der kürzeste Weg von Spur zu Spur soll nicht durch das Lager führen, etwa auf einer Karte im Ring */ const second = later.find((r) => from[camp.id]! + walk[r.id]! > from[r.id]! + 1) ?? later[0] ?? first;
  setUp(w, def, { trail: [first.id, second.id], camp: camp.id, hide: hide.id, read: [] });
}
function setUp(w: World, def: CaptainDef, b: Before) {
  const id = def.id as CaptainId, camp = roomById(w, b.camp)!, hide = roomById(w, b.hide)!, seen = w.mem.spawned as Record<number, boolean>;
  seen[camp.id] = seen[hide.id] = true; // hier stehen seine Leute, keine Wache des Gebiets
  const h: Hunt = (w.mem.hunt = { def, trail: b.trail, camp: camp.id, hide: hide.id, fight: null, captain: 0, gone: 0, tip: null, told: false, keep: null });
  h.trail.forEach((roomId, k) => { const r = roomById(w, roomId)!, a = (hash2(w.state.spec.seed, 0x7ac0 + roomId) / 2 ** 32) * Math.PI * 2 /* nach einem Umzug an derselben Stelle */, p = spotInside(w, roomId, { x: r.x + Math.sin(a) * r.r * 0.5, z: r.z + Math.cos(a) * r.r * 0.5 }, 0.7, 1.5); w.addInteractable({ kind: 'hunt_track', x: p.x, z: p.z, rot: angleTo(p.x, p.z, camp.x, camp.z), radius: 0.9, state: 0, prompt: 'Spur lesen', hold: 0.6, roomId, data: { captain: id, k } }); });
  const edge = angleTo(camp.x, camp.z, camp.x + (camp.x - w.map.spawn.x), camp.z + (camp.z - w.map.spawn.z)), c = spotInside(w, camp.id, { x: camp.x + Math.sin(edge) * (camp.r - 3), z: camp.z + Math.cos(edge) * (camp.r - 3) }, 1.6, 1);
  w.addInteractable({ kind: 'hunt_camp', x: c.x, z: c.z, rot: angleTo(c.x, c.z, camp.x, camp.z), radius: 1.6, state: 0, prompt: '', hold: 0, roomId: camp.id, data: { captain: id } });
  w.state.run.hunt = { id, step: 'tracks', read: 0, goal: null }; aim(w, h); for (const p of w.players) w.toast(p.id, `Jagd: ${def.name}. Sucht die Spuren.`, 'info');
}

/** Nach einem Umzug: dieselben Orte, gelesene Spuren bleiben gelesen */
function resume(w: World, def: CaptainDef, b: Before) {
  setUp(w, def, b); const s = stateOf(w)!; for (const i of w.state.interactables) if (i.kind === 'hunt_track' && b.read.includes(i.data.k as number)) { i.state = 2; i.prompt = ''; s.read++; }
  if (s.read >= 2) s.step = 'camp'; if (s.read) w.state.run.tracks = Math.max(w.state.run.tracks ?? 0, s.read); aim(w, huntOf(w)!);
}

/** Ort, an dem die Jagd weitergeht */
function aim(w: World, h: Hunt) {
  const s = stateOf(w)!, at = (id: number) => { const r = roomById(w, id)!; return { x: r.x, z: r.z }; }, body = w.actor(h.captain);
  const track = w.state.interactables.find((i) => i.kind === 'hunt_track' && i.state === 0), to = s.step === 'done' ? null : body && !body.dead ? { x: body.x, z: body.z } : s.step === 'tracks' ? (track ? { x: track.x, z: track.z } : at(h.camp)) : at(s.step === 'chase' ? h.hide : h.camp);
  if (!to) s.goal = null; else if (!s.goal || Math.abs(s.goal.x - to.x) + Math.abs(s.goal.z - to.z) > 0.5) s.goal = to;
}
InteractableHandlers.add('hunt_track', {
  canUse: (w, i) => i.state === 0 && !fightIn(w, i.roomId),
  use(w, i) {
    const h = huntOf(w), s = stateOf(w); if (!h || !s || i.state) return; i.state = 2; i.prompt = ''; s.read++; const last = !w.state.interactables.some((o) => o.kind === 'hunt_track' && o.state === 0);
    for (const p of w.players) w.toast(p.id, h.def.tracks[i.data.k as 0 | 1], 'info'); w.state.run.tracks = (w.state.run.tracks ?? 0) + 1; w.emit({ type: 'fx', fx: 'track_read', x: i.x, z: i.z, r: 1.4, element: 'physical' });
    if (last && s.step === 'tracks') { s.step = 'camp'; h.tip = READ; } aim(w, h);
  },
});
InteractableHandlers.add('hunt_camp', { canUse: () => false, use() {} });
InteractableHandlers.add('hunt_board', { use(w, i, by) { w.emit({ type: 'panel', playerId: by.id, panel: 'board' }); } });

/** Trupp nach Gruppengröße: allein zwei, zu viert alle */
const squad = (w: World, l: SoldierId[]) => l.slice(0, Math.min(l.length, 1 + Math.max(1, w.players.length)));
function stage(w: World, h: Hunt, roomId: number, last: boolean) {
  const old = w.mem.level as number; w.mem.level = Math.max(old, Math.round(w.players.reduce((n, p) => n + p.level, 0) / Math.max(1, w.players.length)) + HUNT.above);
  w.mem.huntSpawn = true; h.fight = startFight(w, roomId, {
    kind: 'arena', lock: true, waves: [[{ id: h.def.id }, ...squad(w, last ? h.def.hide : h.def.camp).map((id) => ({ id }))]],
    onSpawn: (w2, a) => { if (a.defId !== h.def.id) return; h.captain = a.id; const s = stateOf(w2)!; if (!last) { /* die Mindesthärte alter Gebiete (GUARD_FLOOR) zählt schon mit */ const hp = DIFFICULTY[w2.state.spec.difficulty].hp; a.stats.maxHp = Math.round(a.stats.maxHp * Math.max(1, (HUNT.tough * hp) / Math.max(hp, GUARD_FLOOR.hp))); a.hp = Math.round(a.stats.maxHp * (1 - HUNT.insight * s.read)); a.mem.insight = s.read; if (!h.told && h.tip === null) h.tip = MET; } else settle(w2, h, a); },
    /* fällt er schon im Lager auf einen Schlag, ist die Jagd ebenso gewonnen */ onDone: (w2) => { if (last || stateOf(w2)!.step === 'camp') win(w2, h, roomId); },
  }); w.mem.huntLevel = w.mem.level; w.mem.level = old; w.mem.huntSpawn = false;
}
/** Im Versteck ist er derselbe wie im Lager: gleiche Wunden, zweite Kampfphase, kein zweiter Auftritt. */
function settle(w: World, h: Hunt, a: Actor) {
  const k = h.keep; if (!k) return; Object.assign(a.stats, { maxHp: k.maxHp, power: k.power, armor: k.armor }); a.hp = k.hp; a.boss!.phase = 2;
  attachPassives(w, a); Object.assign(a.mem, { /* seine Werte stehen schon fest, das Erwachen (ai/index) rechnete sie sonst noch einmal hoch */ awakened: true, introAt: w.state.time - 2, introLine: true, alert: true, alarmed: true, queue: [], next: w.state.time + 1.6, mood0: { ...w.state.mood }, steady: partyOf(w).bossPoise, partyHp: partyOf(w).foeHp * partyOf(w).bossHp }); w.status(a, 'invulnerable', 0.8);
}
/** Nach dem Übergang bei halbem Leben setzt er sich ab. Seine Leute im Lager kämpfen weiter. */
function flee(w: World, h: Hunt, a: Actor) {
  h.keep = { hp: a.hp, maxHp: a.stats.maxHp, power: a.stats.power, armor: a.stats.armor }; const r = roomById(w, h.hide)!;
  w.emit({ type: 'fx', fx: 'captain_flee', x: a.x, z: a.z, r: 2.4, element: 'shadow', dir: angleTo(a.x, a.z, r.x, r.z), x2: r.x, z2: r.z }); w.state.zones = w.state.zones.filter((z) => z.ownerId !== a.id); w.state.projectiles = w.state.projectiles.filter((p) => p.ownerId !== a.id);
  for (const m of w.state.actors.filter((b) => b.ownerId === a.id && b.team === 'foes')) w.removeActor(m.id); w.removeActor(a.id); h.captain = 0;
  const s = stateOf(w)!; s.step = 'chase'; for (const i of w.state.interactables) if (i.kind === 'hunt_camp') i.state = 2; else if (i.kind === 'hunt_track' && i.state === 0) { i.state = 2; i.prompt = ''; }
  w.mem.huntLevel = undefined; for (const p of w.players) w.toast(p.id, h.def.flees, 'epic'); aim(w, h);
}
function win(w: World, h: Hunt, roomId: number) {
  const r = roomById(w, roomId)!, s = stateOf(w)!, flag = linkFlag(h.def.id); s.step = 'done'; s.goal = null; w.state.run.hunted = true; h.captain = 0; w.emit({ type: 'fx', fx: 'chain_link', x: r.x, z: r.z, r: 2, element: 'fire' }); spawnChest(w, roomId, r.x, r.z, 3); healOrb(w, r.x, r.z + 1.5, 0.4);
  for (const p of w.players) {
    const has = storyOf(w, p.id), first = !has.has(flag), k = first ? 1 : HUNT.again; for (const [res, n] of Object.entries(HUNT.link)) dropResource(w, p.id, res as 'gold', n * k, r.x, r.z);
    if (first) { story(w, p.id, flag); story(w, p.id, `links_${linksOf((f) => has.has(f))}`); if (p.level) w.toast(p.id, 'Ihr habt das Kettenglied. Brannoc schmilzt es ein.', 'epic'); } else w.toast(p.id, 'Das Glied war über Nacht wieder weg. Jetzt habt ihr es zurück.', 'epic');
    giveXp(w, p.id, HUNT.xp); offerBoons(w, p.id, { title: 'Die Jagd ist zu Ende' });
  }
  openHome(w, roomId);
}

export function updateHunts(w: World, dt: number) {
  if (!w.mem.huntReady) { if (w.players.length && w.state.time > 2.5) begin(w); return; }
  updateJobs(w, dt); tendHome(w); const h = huntOf(w), s = stateOf(w); if (!h || !s || s.step === 'done') return;
  if (h.tip !== null && (h.tip -= dt) <= 0) { h.tip = null; h.told = true; for (const p of w.players) w.toast(p.id, h.def.habit, 'good'); }
  // Solange anderswo hinter verschlossenen Toren gekämpft wird, wartet er
  const busy = fightsOf(w).some((f) => f.locked && !f.done) || !!w.mem.door || (!!w.state.run.bossId && !w.mem.bossDown), inside = (id: number) => { const r = roomById(w, id)!; return w.players.some((p) => w.isAlive(p) && inRoom(r, p, -2.5)); };
  if (!h.fight && !busy && inside(h.camp)) { s.step = 'camp'; stage(w, h, h.camp, false); }
  const a = w.actor(h.captain);
  if (s.step === 'camp' && a?.boss && !a.dead && a.boss.phase > 1 && !a.mem.transEnd) { if ((h.gone += dt) > LEAVE) flee(w, h, a); }
  if (s.step === 'chase' && !busy && !fightIn(w, h.hide) && !h.captain && inside(h.hide)) stage(w, h, h.hide, true);
  if ((w.mem.huntAimT = (w.mem.huntAimT ?? 0) - dt) <= 0) { w.mem.huntAimT = 0.5; aim(w, h); }
}
/** Umzug der Mission: Eine begonnene Jagd geht an denselben Orten weiter, eine beendete bleibt beendet. Sie zählt nur, wenn sie am Brett hing. */
export const huntCarry: Carry = {
  id: 'hunt', run: ['hunt', 'tracks', 'hunted'], mem: ['hunt', 'huntBefore', 'huntReady', 'huntGate', 'soldiers'],
  give: (w) => { const r = w.state.run; const gate = w.state.interactables.find((i) => i.kind === 'exit_portal' && i.data.hunt); return r.hunt || r.tracks || r.hunted ? { tracks: r.tracks ?? 0, done: !!r.hunted, at: giveHunt(w), ...(gate ? { gate: gate.roomId } : null) } : null; },
  take(w, _a, raw, time) {
    const r = w.state.run, id = chosenHunt(w); if (!id) return; const tracks = whole(raw.tracks, 2); if (tracks) r.tracks = tracks;
    if (raw.done === true && time > 60) { r.hunted = true; r.tracks ??= 2; r.hunt = { id, step: 'done', read: 2, goal: null }; if (Number.isInteger(raw.gate) && w.map.rooms.some((q) => q.id === raw.gate && (free(q) || spare(q)))) w.mem.huntGate = raw.gate; } else takeHunt(w, raw.at);
  },
};
