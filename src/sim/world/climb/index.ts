/**
 * Die Kette hinauf: Aufstieg ohne Ende auf einem Rundweg mit zwei Rastplätzen (docs/KETTE.md).
 * Räume zählen im Kreis (Raum-ID = Platz im Ring). Offen ist nur der Weg nach vorn; am Rastplatz wird die Hälfte hinter der Gruppe neu bestückt.
 */
import { exact } from '../../../core/exact';
import type { Actor, BurdenId, DialogOption, MapRoom } from '../../../contracts/sim';
import type { World } from '../../World';
import type { Carry } from '../carry';
import { CHAIN, FASTEST, DAY_BURDEN_AT, HALF, LEG, RING, TOGETHER, BURDENS, burdenOf, dayBurdens, kindAt, smithAt } from '../../../data/chain';
import { Rng, hash2 } from '../../../core/rng';
import { damp } from '../../../core/math';
import { DialogHandlers } from '../../registry';
import { presentPlayers } from '../../party';
import { raiseFallen } from '../../combat/downed';
import { giveXp, healOrb, offerBoons, spawnChest } from '../api';
import { showDialog } from '../dialogs';
import { gatherHeroes, inRoom, setRoomGates, startFight, waveBudget, compose, type Spawn } from '../encounters';
import { boltsOf, coolDown, dealt, depthOf, loose, taskAt, TASK_TEXT, updateHeat, wavesFor, type Task } from './tasks';
import { scale, take } from './burdens';
import { EVERY, TAUT, firstWarning, slacken, warn, yank } from './pull';

/** Freier Aufstieg oder Kette des Tages; Aufträge auf der Kette haben ihre eigenen Karten */ export const isClimb = (w: World) => w.state.spec.regionId === 'skychain' && !w.state.spec.quest;
interface ClimbMem {
  /** Platz im Ring, auf den es gerade geht */ at: number; /** Rastplätze, die schon hinter der Gruppe liegen */ rests: number; task: Task; phase: 'walk' | 'fight' | 'rest'; /** Weltzeit des nächsten Zugs */ pullAt: number;
  /** Alle Gegner sind besiegt, es fehlen noch Bolzen */ fought?: boolean; heat: Record<string, number>; /** Wahl der Last steht noch aus */ asking?: boolean; /** Bis zu dieser Höhe zieht die Kette nur halb so oft (Pausenglocke) */ lull?: number; restT: number; base: number;
}
const mem = (w: World): ClimbMem => w.mem.climb;
const room = (w: World, k: number): MapRoom => w.map.rooms[((k % RING) + RING) % RING]!;
const has = (w: World, b: BurdenId) => w.state.run.climb!.burdens.includes(b);
export const smithIds = ['chain_father', 'chain_daughter'];

export function initClimb(w: World) {
  const s = w.state, day = s.spec.climb?.day; s.run.climb = { height: 0, ...(day ? { day } : {}), burdens: [], rest: true, smiths: 0 };
  w.mem.climb = { at: 1, rests: 0, task: 'fight', phase: 'walk', pullAt: 0, heat: {}, restT: 0, base: w.mem.level } satisfies ClimbMem; w.mem.rewardBase = w.mem.reward; w.mem.keysLeft = 0;
  for (const i of s.interactables) if (i.kind === 'hold_ring' || i.kind === 'chain_bolt') i.prompt = '';
  for (const r of w.map.rooms) w.mem.spawned[r.id] = true; ways(w);
}
/** Tore: Der nächste Platz steht offen, alles andere ist zu. Am Rastplatz bleibt der eigene Raum ohne Tor. */
function ways(w: World) { const m = mem(w); for (const r of w.map.rooms) setRoomGates(w, r.id, r.id !== m.at % RING); }
/** Bestückt einen Platz neu: Truhen, Bruchzeug und Vorkommen kommen wieder, der Raum zählt nicht mehr als geräumt. */
function renew(w: World, r: MapRoom) {
  const run = w.state.run; run.cleared = run.cleared.filter((id) => id !== r.id); w.state.actors = w.state.actors.filter((a) => !(a.dead && a.team === 'foes' && a.mem.roomId === r.id));
  for (const i of w.state.interactables) if (i.roomId === r.id) { if (i.kind === 'breakable' || i.kind === 'resource' || i.kind === 'campfire') i.state = 0; if (i.kind === 'chain_bolt') { i.state = 0; i.prompt = ''; delete i.data.on; delete i.data.fixing; } }
  for (const i of w.state.interactables) if (i.roomId === r.id && i.data.event) { i.state = 0; i.progress = 0; for (const k of Object.keys(w.mem.events ?? {})) if (k.startsWith(`${i.id}:`)) delete w.mem.events[k]; }
  w.state.interactables = w.state.interactables.filter((i) => !(i.roomId === r.id && (i.kind === 'exit_portal' || (i.kind === 'chest' && !i.data.fixed))));
}

export function updateClimb(w: World, dt: number) {
  const m = mem(w), c = w.state.run.climb!, r = room(w, m.at), here = w.players.filter((p) => w.isAlive(p) && !p.away);
  if (m.phase === 'walk') {
    if (c.rest && here.length && here.some((p) => !inRoom(room(w, m.at - 1), p, 1.5))) c.rest = false;
    if (kindAt(r.id) === 'rest') { if (here.some((p) => inRoom(r, p, -2))) arrive(w, r); } else if (here.some((p) => inRoom(r, p, -r.r * 0.4))) begin(w, r);
  } else if (m.phase === 'fight') {
    pulling(w, r); if (m.task === 'heat' && !m.fought) updateHeat(w, r, m.heat);
    if (m.fought && (m.task !== 'bolts' || loose(boltsOf(w, r.id)) === boltsOf(w, r.id).length)) solved(w, r); else if (m.fought) gatherHeroes(w, r.id, dt);
  } else if (m.phase === 'rest') {
    m.restT += dt; if (!m.asking && m.restT > 0.5) leave(w);
  }
  w.state.mood.eclipse = damp(w.state.mood.eclipse, Math.max(0, 0.3 - c.height * 0.01), 0.25, dt);
}

// ------------------------------------------------------------ Kämpfe
/** Lasten, die Gegner stärker machen; läuft für jeden, der erscheint. */
function weigh(w: World, a: Actor) {
  const up = Math.max(0, w.state.run.climb!.height - CHAIN.steep.from); if (up) { a.stats.maxHp = Math.round(a.stats.maxHp * (1 + up * CHAIN.steep.hp)); a.hp = a.stats.maxHp; a.stats.power *= 1 + up * CHAIN.steep.power; }
  if (has(w, 'heavy')) { a.stats.maxHp = Math.round(a.stats.maxHp * 1.2); a.hp = a.stats.maxHp; } if (has(w, 'sharp')) a.stats.power *= 1.15;
}
function begin(w: World, r: MapRoom) {
  const m = mem(w), c = w.state.run.climb!, forge = kindAt(r.id) === 'forge'; scale(w); m.phase = 'fight'; m.fought = false; m.heat = {}; m.task = forge ? 'fight' : taskAt(w.state.spec.seed, c.height); m.pullAt = w.state.time + (forge ? 1e9 : 9);
  const crowd = has(w, 'crowd') ? 1.25 : 1, chiefs = has(w, 'chiefs') ? 1 : 0, waves = forge ? forgeWaves(w, crowd, chiefs) : wavesFor(w, c.height, m.task, crowd, chiefs), duo = forge && c.height >= TOGETHER;
  if (m.task === 'bolts') for (const b of boltsOf(w, r.id)) { b.data.on = true; b.state = 0; b.prompt = 'Bolzen lösen'; }
  startFight(w, r.id, { kind: forge ? 'key' : 'arena', lock: true, waves, onSpawn: (_w, a, k) => { weigh(w, a); if (duo && a.boss && k > 0) { a.hp = a.stats.maxHp * 0.5; a.mem.awakened = true; } }, onDone: () => { m.fought = true; slacken(w); coolDown(w); if (m.task === 'bolts' && loose(boltsOf(w, r.id)) < boltsOf(w, r.id).length) { setRoomGates(w, r.id, true); w.state.run.cleared = w.state.run.cleared.filter((id) => id !== r.id); } } });
}
function forgeWaves(w: World, crowd: number, chiefs: number): Spawn[][] {
  const c = w.state.run.climb!, d = depthOf(c.height), leg = Math.floor(c.height / LEG), who = smithAt(leg), first = dealt(w, c.height, () => compose(w, waveBudget(w, d, 0.7 * crowd), d, chiefs));
  return [first, c.height >= TOGETHER ? [{ id: who }, { id: smithAt(leg + 1) }] : [{ id: who }]];
}
/** Kettenzug im laufenden Kampf. Am Amboss ziehen die Schmiede selbst (sim/ai/bosses/chain_*). */
function pulling(w: World, r: MapRoom) {
  const m = mem(w), c = w.state.run.climb!;
  if (c.pull) { if (w.state.time < c.pull.at) return; const held = yank(w); w.mem.pulled = { t: w.state.time, held }; return; }
  if (m.fought || w.state.time < m.pullAt) return; const sides = r.links.map((id) => exact.atan2(w.map.rooms[id]!.x - r.x, w.map.rooms[id]!.z - r.z)), n = (m.heat.pulls = (m.heat.pulls ?? 0) + 1);
  warn(w, r, sides[n % sides.length]!, firstWarning(w)); m.pullAt = w.state.time + (has(w, 'taut') ? TAUT : EVERY) * (c.height < (m.lull ?? 0) ? 2 : 1);
}
function solved(w: World, r: MapRoom) {
  const m = mem(w), c = w.state.run.climb!, forge = kindAt(r.id) === 'forge', run = w.state.run; c.height++; if (forge) c.smiths += c.height > TOGETHER ? 2 : 1; if (!run.cleared.includes(r.id)) run.cleared.push(r.id); raiseFallen(w, r); healOrb(w, r.x, r.z, forge ? 0.3 : 0.15);
  for (const p of w.players) giveXp(w, p.id, CHAIN.xp * (1 + ((w.mem.level as number) - 1) * 0.14) * (forge ? 2 : 1)); w.emit({ type: 'fx', fx: 'link_break', x: r.x, z: r.z, r: r.r, element: 'physical' }); w.emit({ type: 'shake', x: r.x, z: r.z, power: 0.5 });
  if (m.task === 'watch' && !forge) spawnChest(w, r.id, r.x, r.z + 2, 2);
  if (forge || c.height % 2) for (const p of w.players) offerBoons(w, p.id, { title: forge ? 'Der Amboss ist still' : 'Ein Glied weniger' }); for (const p of w.players) w.toast(p.id, `${c.height} ${c.height === 1 ? 'Glied' : 'Glieder'} gelöst`, 'epic');
  m.at++; m.phase = 'walk'; ways(w); setRoomGates(w, r.id, false); scale(w);
}

// ------------------------------------------------------------ Rastplatz
function arrive(w: World, r: MapRoom) {
  const m = mem(w), c = w.state.run.climb!; m.phase = 'rest'; m.rests++; m.restT = 0; c.rest = true; gatherAll(w, r); raiseFallen(w, r);
  // Die Hälfte hinter der Gruppe wächst nach, samt dem alten Rastplatz
  for (let k = 1; k <= HALF; k++) renew(w, room(w, m.at - k)); for (const q of w.map.rooms) if (q.id !== r.id) setRoomGates(w, q.id, true);
  if (has(w, 'thirst')) for (const i of w.state.interactables) if (i.kind === 'campfire' && i.roomId === r.id) i.data.dry = true;
  spawnChest(w, r.id, r.x - 3, r.z + 1.5, restTier(c.height)); homeGate(w, r);
  w.emit({ type: 'room', roomId: r.id, what: 'cleared' }); for (const o of w.players) w.toast(o.id, `Rastplatz auf ${c.height} Gliedern Höhe`, 'epic'); burden(w);
}
function homeGate(w: World, r: MapRoom) { const p = w.freeSpot(r.x + 3.4, r.z + 1.5, 1); w.addInteractable({ kind: 'exit_portal', x: p.x, z: p.z, rot: 0, radius: 1.1, state: 0, prompt: 'Heimkehren', hold: 1, roomId: r.id, data: {} }); }
/** Truhenstufe am Rastplatz dieser Höhe */ const restTier = (h: number) => (h >= 20 ? 4 : h >= 10 ? 3 : 2);
/** Holt alle an den Rastplatz: Hinter ihnen schließt sich der Weg. */
function gatherAll(w: World, r: MapRoom) { for (let i = 0; i < 3; i++) gatherHeroes(w, r.id, 0.6); }
/** Nächste Last: am festen Tag vorgegeben, sonst wählt, wer die Gruppe anführt. */
function burden(w: World) {
  const m = mem(w), c = w.state.run.climb!, day = c.day; m.asking = false;
  if (day) { const k = DAY_BURDEN_AT.indexOf(m.rests), b = k >= 0 ? dayBurdens(day)[k] : undefined; if (b) take(w, b); return; }
  const open = BURDENS.filter((b) => !c.burdens.includes(b.id)), p = presentPlayers(w)[0]; if (!open.length || !p) return; const two = new Rng(hash2(w.state.spec.seed, 0xb4d + m.rests)).shuffle([...open]).slice(0, 2);
  m.asking = true; const pct = Math.round(CHAIN.burden * 100), options: DialogOption[] = [...two.map((b) => ({ id: b.id, label: b.name, desc: `${b.text} Dafür bekommt ihr ${pct} % mehr Gold, Vorräte und Erfahrung.`, tone: 'bad' as const })), { id: 'none', label: 'Keine neue Last', tone: 'neutral' as const }];
  showDialog(w, p.id, { id: `burden_${m.rests}`, kind: 'choice', title: 'Der nächste Abschnitt', text: `${c.smiths === 1 ? 'Am nächsten Amboss steht Arnulf, der zweite Schmied. ' : ''}Neben euch öffnet sich das Portal: Ihr könnt heimkehren und alles behalten. Wollt ihr weiter, dann ladet euch eine Last auf, wenn ihr mögt. Sie macht den Weg bis zum Ende schwerer und bringt mehr Lohn.`, options }, 'burden', { rest: m.rests }, true);
  // Die anderen wählen nicht, sollen aber mitreden können: Sie lesen dieselben Lasten
  for (const o of w.players) if (o !== p) { w.toast(o.id, `${p.name} entscheidet, wie es weitergeht.`, 'info'); for (const b of two) w.toast(o.id, `Zur Wahl: ${b.name}. ${b.text}`, 'info'); }
}
DialogHandlers.add('burden', (w, _pid, option, data) => { const m = mem(w); if (!m?.asking || data.rest !== m.rests) return; m.asking = false; if (BURDENS.some((b) => b.id === option)) take(w, option as BurdenId); });
/** Die Wahl ist getroffen: Der Weg nach vorn geht auf. */
function leave(w: World) { const m = mem(w); m.phase = 'walk'; m.at++; ways(w); setRoomGates(w, room(w, m.at - 1).id, false); }

// ------------------------------------------------------------ Ziel und Ende
export function climbObjective(w: World) {
  const m = mem(w), run = w.state.run, c = run.climb!, r = room(w, m.at); run.goal = { x: r.x, z: r.z };
  if (m.phase === 'fight') {
    if (m.task === 'bolts') { const l = boltsOf(w, r.id), n = loose(l); if (n < l.length || !m.fought) { const next = l.find((b) => b.state === 0); if (next) run.goal = { x: next.x, z: next.z }; run.objective = `${TASK_TEXT.bolts} (${n}/${l.length})`; return; } }
    const boss = w.state.actors.find((a) => !a.dead && a.boss && smithIds.includes(a.defId)); if (boss) run.goal = { x: boss.x, z: boss.z }; run.objective = boss ? `Besiegt ${boss.name.split(',')[0]}` : kindAt(r.id) === 'forge' ? 'Macht den Weg zum Amboss frei' : TASK_TEXT[m.task]; return;
  }
  const rest = c.rest && m.rests > 0; run.objective = m.phase === 'rest' ? 'Ruht euch aus und entscheidet, wie es weitergeht' : rest ? (c.smiths === 1 ? 'Steigt weiter zu Arnulf oder kehrt heim' : 'Steigt weiter oder kehrt heim') : kindAt(r.id) === 'rest' ? `Geht zum Rastplatz` : kindAt(r.id) === 'forge' ? `Geht zum Amboss` : `Steigt zum nächsten Kettenglied`;
}
// ------------------------------------------------------------ Umzug auf den Server (../carry), nur in Ruhe
/** Höhe, Lasten und ob die Gruppe seit dem letzten Glied schon gerastet hat; alles Übrige folgt daraus. */
function giveClimb(w: World) { const m = mem(w), c = w.state.run.climb!; return { height: c.height, burdens: [...c.burdens], rested: c.height > 0 && c.height % LEG === 0 && kindAt((m.at - (m.phase === 'rest' ? 0 : 1)) % RING) === 'rest', smiths: c.smiths, lull: m.lull ?? 0, told: w.mem.fixTold === true }; }
function takeClimb(w: World, raw: Record<string, unknown>, time: number) {
  const m = mem(w), c = w.state.run.climb!, n = (v: unknown, max: number) => (Number.isInteger(v) && (v as number) >= 0 ? Math.min(max, v as number) : 0); c.height = n(raw.height, Math.floor(time / FASTEST));
  const legs = Math.floor(c.height / LEG), rested = raw.rested === true && c.height > 0 && c.height % LEG === 0; m.rests = legs - (c.height > 0 && c.height % LEG === 0 && !rested ? 1 : 0); m.at = c.height + m.rests + 1; c.rest = rested || c.height === 0; c.smiths = n(raw.smiths, legs * 2);
  // Am festen Tag stehen die Lasten fest, sonst höchstens eine je Rastplatz und eine je Winde dort
  const given = Array.isArray(raw.burdens) ? raw.burdens : []; c.burdens = c.day ? dayBurdens(c.day).filter((_, k) => m.rests >= DAY_BURDEN_AT[k]!) : BURDENS.map((b) => b.id).filter((b) => given.includes(b)).slice(0, m.rests * 2);
  m.lull = n(raw.lull, c.height + LEG); if (raw.told === true) w.mem.fixTold = true; m.phase = 'walk'; w.mem.keysLeft = 0; const from = m.rests * HALF; w.state.run.cleared = Array.from({ length: m.at - 1 - from }, (_, k) => room(w, from + 1 + k).id); // nur der Abschnitt seit dem letzten Rastplatz
  scale(w); ways(w); const back = room(w, m.at - 1); setRoomGates(w, back.id, false); if (rested) { homeGate(w, back); if (has(w, 'thirst')) for (const i of w.state.interactables) if (i.kind === 'campfire' && i.roomId === back.id) i.data.dry = true; }
}
/** Truhe eines Rastplatzes, die beim Umzug mitkommt */
export const restChest = (w: World, roomId: number, tier: number): boolean => { const c = w.state.run.climb; return !!c?.rest && c.height > 0 && room(w, mem(w).at - 1).id === roomId && tier === restTier(c.height); };
/** Nächster Raum für Wegweiser und Bots */
export const climbTarget = (w: World): number => room(w, mem(w).at).id;
export const climbCarry: Carry = {
  id: 'climb', run: ['climb'], mem: ['climb', 'rewardBase', 'fixTold'], hero: ['chainKit'],
  give: (w, a) => (w.state.run.climb || a.mem.chainKit ? { ...(w.state.run.climb ? giveClimb(w) : null), ...(a.mem.chainKit ? { kit: true } : null) } : null),
  take(w, a, raw, time) { if (raw.kit === true) a.mem.chainKit = true; if (w.state.run.climb) takeClimb(w, raw, time); },
};
