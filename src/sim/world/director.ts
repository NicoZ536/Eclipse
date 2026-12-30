/** Regie des Laufs: Begegnungsrhythmus, Siegel, Wegweiser, Bossauftritt, Belohnungen, Stimmung. */
import { gathered, hushed, updateChoosing, updateMeets } from './together';
import { MINI_BOSS_IDS, STORY_BOSSES, type CompanionId, type DifficultyId, type MiniBossId, type SmithId } from '../../contracts/ids';
import type { Actor, MapRoom, SimEvent } from '../../contracts/sim';
import type { World } from '../World';
import { damp, dist2, hypot } from '../../core/math';
import { Enemies, Regions } from '../registry';
import { rollDrops } from '../loot';
import { raiseFallen, reviveActor } from '../combat/downed';
import { alike, leadPlayer, partyOf, partyXp, isGroup, untended } from '../party';
import { updateDialogs } from './dialogs';
import { keepRunEffects } from './effects';
import { compose, fightIn, gatherHeroes, fightsOf, inRoom, lockRoom, roomById, setRoomGates, startFight, updateFights, waveBudget, type Spawn } from './encounters';
import { giveXp, healOrb, offerBoons, spawnChest, story, storyAll, storyOf } from './api';
import { LANDS, landFlag } from '../../data/lands';
import { GRIT, GUARD_FLOOR, HUNT, QUEST_GRIT, easeFlag, gritFor } from '../../data/stages';
import { easeOf, questScale } from '../../data/pace';
import { COMPANION_LINES } from '../../data/story/companions';
import { REGION_TEXT, bossLine, type BossMoment } from '../../data/story/regions';
import { initHub, updateHub } from './hub';
import { midbossReward } from './midboss';
import { navOf } from '../ai/nav';
import { openGround, updateRescue } from './rescue';
import { updateOrders } from './orders';
import { arrivalLine, ownArrival, sceneAfter, tellsAfter } from './talk';
import { sandPerks } from './sands';
import { keepSeated, seatNesrin } from './lightEnd';
import { cellarCamp, openCellar } from './underEnd';
import { calls } from './calls';
import { updateQuiet } from './quiet';
import { initProlog, updateProlog } from './prolog';
import { initBeam, updateBeam } from './beam';
import { isCold, updateCold } from './cold';
import { updateEarly } from './early';
import { isMorning, updateLight } from './light';
import { isStill, updateNoise } from './noise';
import { slipPast } from './stealth';
import { openTunnel, tunnelLevel } from './tunnel';
import { doorObjective, updateDoors } from './doors';
import { huntRun, updateHunts } from './hunts';
import { climbObjective, initClimb, isClimb, updateClimb } from './climb';
import { packForChain } from './climb/perks';
import { onChain, updateTugs } from './climb/pull';
import { serveMeals } from './sea/harbor';
import { isLeg, legGoal } from './sea/legs';
import { aboard, fireFree, initSea, isSea, seaObjective, seaOpen, updateSea } from './sea';
const isMini = (id: string) => MINI_BOSS_IDS.includes(id as MiniBossId);
import { beatRoom } from './quests/beats';
import { QuestKinds, initQuest, questAim, questOver, updateQuest } from './quests';
import { updateSteps } from './quests/moments';

export const DIFFICULTY: Record<DifficultyId, { name: string; hp: number; dmg: number; level: number; reward: number }> = {
  wanderer: { name: 'Wanderer', hp: 1, dmg: 1, level: 0, reward: 1 }, veteran: { name: 'Veteran', hp: 1.5, dmg: 1.35, level: 6, reward: 1.5 },
  nightmare: { name: 'Albtraum', hp: 2.3, dmg: 1.8, level: 14, reward: 2.2 }, eclipse: { name: 'Eclipse', hp: 3.4, dmg: 2.4, level: 24, reward: 3.2 },
};
/** Ist jemand aus der Gruppe hier zuletzt gescheitert? */
const eased = (w: World): boolean => !!GRIT[w.state.spec.regionId] && w.players.some((p) => p.setup?.story?.includes(easeFlag(w.state.spec.regionId)));
/** Zuschlag auf das Leben in diesem Auftrag: der eigene des Kapitels oder keiner. Türen und die Rückwege der Wüste rechnen auch in älteren Gebieten damit, die der Winterburg wie das Gebiet. */
const ownGrit = (w: World): { hp: number; boss?: number } | undefined => { const { quest, regionId } = w.state.spec; if (!quest) return undefined; const away = quest.chapter === undefined ? undefined : quest.chapter === 'doors' ? QUEST_GRIT.doors!.hp : QUEST_GRIT[quest.chapter]?.back; return away ? { hp: 1 + (away - 1) * easeOf(regionId) } : QUEST_GRIT[regionId]; };
/** So viel breiter sind Elitegegner */ export const STOUT = 1.15;
export function scaleEnemy(w: World, a: Actor) {
  const grade = DIFFICULTY[w.state.spec.difficulty], guard = w.mem.door || w.mem.huntSpawn, d = guard ? { hp: Math.max(grade.hp, GUARD_FLOOR.hp), dmg: Math.max(grade.dmg, GUARD_FLOOR.power) } : grade, k = 1 + (a.level - 1) * 0.12, party = partyOf(w), el = a.elite.length ? 2.6 : 1, hunt = huntRun(w), own = hunt ? HUNT.grit : ownGrit(w), more = (own ? own.hp : questScale('foeHp', w.state.spec.quest, w.players.length, w.state.spec.regionId)) - 1, /** Eliten sind zäh genug, Bosse bekommen die Hälfte */ tough = a.elite.length ? 1 : a.boss || a.midboss ? (own as { boss?: number } | undefined)?.boss ?? 1 + more / 2 : 1 + more, grit = hunt ? undefined /* Hauptleute und ihre Leute sind überall gleich zäh */ : gritFor(w.state.spec.regionId, eased(w));
  a.stats.maxHp = Math.round(a.stats.maxHp * k * d.hp * party.foeHp * el * tough); a.stats.power *= k * d.dmg * (a.elite.length ? 1.25 : 1) * (hunt ? (guard ? HUNT.fist : HUNT.grit.power) : 1); a.stats.power *= party.foeDamage * untended(w) * (hunt ? 1 /* steht schon darüber */ : (own as { power?: number } | undefined)?.power ?? 1); a.stats.armor *= k;
  if (grit) { a.stats.maxHp = Math.round(a.stats.maxHp * grit.hp); a.stats.power *= grit.power; }
  if (a.boss && isMini(a.defId) && w.state.spec.quest?.kind === 'boss') a.stats.maxHp = Math.round(a.stats.maxHp * 1.6); // Arnulf am Nagel ist ein ganzes Finale, im freien Aufstieg nur eine Station
  if (a.elite.length) { a.scale *= 1.2; a.radius *= STOUT; a.maxPoise *= 2; a.poise = a.maxPoise; }
  a.mem.partyHp = party.foeHp; a.mem.partyDmg = party.foeDamage * untended(w); a.mem.steady = a.boss || a.midboss ? 1 : party.foePoise; // Bosse: siehe Auftritt in ai/bosses/core
}

const isKey = (r: MapRoom) => r.tags.includes('key');
const bossRoom = (w: World) => w.map.rooms.find((r) => r.type === 'boss');

export function initDirector(w: World) {
  const s = w.state, d = DIFFICULTY[s.spec.difficulty]; w.mem.level = tunnelLevel(w, s.spec.quest?.level ?? Regions.find(s.spec.regionId)?.level ?? 1) + d.level; if (s.spec.tunnel) s.run.through = true; w.mem.reward = d.reward * (GRIT[s.spec.regionId]?.reward ?? 1); w.mem.xpRate = huntRun(w) ? HUNT.grit.xp : (s.spec.quest && QUEST_GRIT[s.spec.quest.chapter ?? s.spec.regionId]?.xp) || 1; w.mem.spawned = {};
  if (s.run.phase === 'hub') { initHub(w); return; } if (w.map.scene === 'prolog') { initProlog(w); return; }
  initBeam(w);
  // Kartenverweise auf Tore (Index) in echte IDs übersetzen; Geheimwände und Rätseltore öffnet kein Raumkampf.
  w.mem.keepGate = {}; for (const i of s.interactables) if (i.data.gate !== undefined) { i.data.gate = s.gates[i.data.gate]!.id; w.mem.keepGate[i.data.gate] = true; }
  w.mem.keysLeft = w.map.rooms.filter(isKey).length; w.mem.goalT = 0; if (isClimb(w)) initClimb(w); if (isSea(w)) initSea(w); if (s.spec.quest) initQuest(w); updateObjective(w);
}

export function updateDirector(w: World, dt: number) {
  const s = w.state;
  if (!w.map.scene) readEvents(w); if (s.run.phase === 'hub' || s.run.phase === 'active') updateDialogs(w); // nach Laufende nichts mehr nachreichen
  if (s.run.phase === 'hub') { updateHub(w, dt); updateScenes(w, dt); return; }
  const rowing = isSea(w) && w.players.some(aboard); // vom Boot aus betritt niemand einen Raum und weckt niemanden
  if (!rowing) for (const p of w.players) { const r = w.room(p.x, p.z); if (r >= 0 && !s.run.discovered.includes(r)) { s.run.discovered.push(r); w.emit({ type: 'room', roomId: r, what: 'enter' }); } }
  if (w.map.scene === 'prolog') { if (s.run.phase === 'active') { keepRunEffects(w); updateProlog(w, dt); updateRescue(w, dt); } s.run.enemiesLeft = s.actors.reduce((n, a) => n + (a.team === 'foes' && !a.dead ? 1 : 0), 0); updateOrders(w, dt); updateMood(w, dt); return; } // die erste Mission führt sich selbst
  if (s.run.phase === 'active') { updateChoosing(w, dt); serveMeals(w); keepRunEffects(w); if (isCold(w)) updateCold(w, dt); updateBeam(w, dt); if (isStill(w)) { updateNoise(w, dt); slipPast(w); } if (isMorning(w)) { updateEarly(w); updateLight(w, dt); } if (isSea(w)) updateSea(w, dt); if (onChain(w)) { packForChain(w); if (s.run.quest) updateTugs(w); } if (w.mem.climb) updateClimb(w, dt); else if (!rowing) triggerRooms(w); updateFights(w, dt); updateDoors(w, dt); updateHunts(w, dt); updateRescue(w, dt); updateBoss(w, dt); updateQuiet(w, dt); openExit(w, dt); if (s.run.quest) updateQuest(w, dt); updateMeets(w, dt); if ((w.mem.goalT -= dt) <= 0) { w.mem.goalT = 0.5; updateObjective(w); } }
  s.run.enemiesLeft = s.actors.reduce((n, a) => n + (a.team === 'foes' && !a.dead ? 1 : 0), 0);
  updateOrders(w, dt); updateMood(w, dt); updateScenes(w, dt);
}

/** Der Begleiter, der für die Gruppe spricht */
const mateOf = (w: World) => w.state.actors.find((a) => a.kind === 'companion');
/** Mindestabstand zwischen zwei Ermahnungen des Begleiters, in Sekunden */
const CARE = 40;
/** Erzählmomente mit Verzögerung: Ankunft, Sorge des Begleiters, Kampfworte und Ende. */
function updateScenes(w: World, dt: number) {
  if (!w.mem.arrived && w.players.length && w.state.time > 1.2) { w.mem.arrived = true; if (eased(w)) for (const p of w.players) w.toast(p.id, 'Beim letzten Mal war es hier zu schwer. Bis zu eurem nächsten Sieg sind die Gegner schwächer.', 'info'); const mate = mateOf(w), been = `been_${ownArrival(w) ? w.state.spec.quest!.id : w.state.spec.regionId}`, /* Aufträge führen ein Dutzend Mal ins selbe Gebiet: Dort fällt der Satz nur beim ersten Mal. In der Wüste hat jeder Auftrag seinen eigenen */ again = !!w.state.spec.quest && w.players.every((p) => storyOf(w, p.id).has(been)), t = again ? null : arrivalLine(w, mate?.defId as CompanionId | undefined); if (w.state.spec.quest) storyAll(w, been); if (t) w.emit({ type: 'bark', actorId: (mate ?? w.players[0]!).id, text: t.text, tone: t.tone ?? 'neutral' }); }
  if ((w.mem.careT = (w.mem.careT ?? CARE) - dt) <= 0) { const mate = mateOf(w), p = w.state.run.phase === 'active' && mate && w.isAlive(mate) ? w.players.find((o) => w.isAlive(o) && o.potions > 0 && o.hp < o.stats.maxHp * 0.3) : undefined; w.mem.careT = p ? CARE : 1; if (p) { const l = COMPANION_LINES[mate!.defId as CompanionId]?.hurt; if (l) w.emit({ type: 'bark', actorId: mate!.id, text: l.text, tone: l.tone }); } }
  if (w.mem.lines?.length) { for (const l of w.mem.lines) if ((l.t -= dt) <= 0) w.emit({ type: 'bark', actorId: l.actorId, text: l.text, ...(l.voice ? { voice: l.voice } : {}), tone: l.tone }); w.mem.lines = w.mem.lines.filter((l: { t: number }) => l.t > 0); }
  keepSeated(w); if (w.mem.endingT > 0 && (w.mem.endingT -= dt) <= 0) { if (w.state.spec.regionId === 'lightsands') seatNesrin(w); for (const p of w.players) sceneAfter(w, p.id); }
  calls(w, dt); sandPerks(w); cellarCamp(w); openCellar(w, dt); updateSteps(w, dt);
}

// ---------------------------------------------------------------- Räume
/** Auftragsarten, die ihre Zielräume selbst besetzen */ const OWN_ROOMS = new Set<string>(['free', 'seals', 'hunt', 'captain', 'escort', 'hold', 'dark', 'light', 'pilot', 'bell', 'dawn']);
function triggerRooms(w: World) {
  const seen = w.mem.spawned as Record<number, boolean>, own = OWN_ROOMS.has(w.state.spec.quest?.kind ?? ''), over = questOver(w);
  for (const r of w.map.rooms) {
    if (seen[r.id] || (w.state.spec.quest?.kind === 'door' && r.tags.includes('end')) /* Vor der Tür ist es still */ || (marked(r) && (own || beatRoom(w, r.id)))) continue; const locked = r.tags.includes('lock');
    if (r.type === 'boss') { if (near(w, r, -3, true) && gathered(w, r)) enterBoss(w, r); continue; }
    if (r.type === 'elite') { if (near(w, r, -1, true) && gathered(w, r)) keyFight(w, r); continue; }
    if (r.type === 'treasure' && r.tags.includes('guarded')) { if (near(w, r, 12)) startFight(w, r.id, { kind: 'guard', waves: [compose(w, waveBudget(w, r.depth, 0.6), r.depth, r.depth > 0.6 ? 1 : 0)] }); continue; }
    if (r.type !== 'combat') continue;
    // Drei Rhythmen: sichtbare Wache, Hinterhalt, versperrte Arena. Der erste Kampf ist immer eine Wache.
    const ambush = !locked && r.depth > 0.2 && w.mem.lastKind !== 'ambush' && hash(w, r.id) < 0.45;
    if (ambush && over) continue; // Der Auftrag ist erfüllt: Auf dem Heimweg lauert niemand mehr
    /* Im Nebelmeer sind die Zwischenräume breit: Wer am Rand entlangläuft, liefe sonst am Hinterhalt vorbei */ const deep = w.state.spec.regionId === 'mistsea' ? 0.12 : 0.45;
    if (locked || ambush ? !near(w, r, -r.r * deep, true) : !near(w, r, 15)) continue;
    if (locked ? !gathered(w, r) : ambush && hushed(w)) continue;
    const kind = locked ? 'arena' : ambush ? 'ambush' : 'guard', first = w.state.run.cleared.length === 0, waves = [compose(w, waveBudget(w, r.depth, first ? 0.75 : 1), r.depth, !first && r.depth > 0.4 && w.rng.chance(0.4) ? 1 : 0)];
    if (!first || locked) waves.push(compose(w, waveBudget(w, r.depth, 0.8), r.depth)); if (locked) waves.push(compose(w, waveBudget(w, r.depth, 0.7), r.depth, r.depth > 0.5 ? 1 : 0));
    w.mem.lastKind = kind; if (ambush) { w.emit({ type: 'shake', x: r.x, z: r.z, power: 0.4 }); for (const p of w.players) w.toast(p.id, 'Hinterhalt!', 'bad'); }
    startFight(w, r.id, { kind, waves: waves.map((l) => lured(w, l)), lock: locked, onDone: () => { if (locked) for (const p of w.players) offerBoons(w, p.id, { title: 'Lohn des Kampfes' }); healOrb(w, r.x, r.z, 0.15); } });
  }
}
const near = (w: World, r: MapRoom, pad: number, alive = false) => { for (const p of w.players) if ((!alive || w.isAlive(p)) && inRoom(r, p, pad)) return true; return false; };
/** Ort eines Auftragsziels: Dort setzt der Auftrag seine Gegner selbst */ const marked = (r: MapRoom) => { for (const t of r.tags) if (t.startsWith('mark:')) return true; return false; };
/** Wer einen Stein in den Brunnenschacht der Unterstadt warf (data/events/under), trifft danach in jeder Wache auf ein Viertel weniger: Die sind schon hineingestürzt. Eliten fallen auf nichts herein. */
export function lured(w: World, l: Spawn[]): Spawn[] {
  if (!w.state.interactables.some((i) => i.data.stone)) return l; let gone = Math.round(l.length / 4); return l.filter((s) => s.elite?.length || gone-- <= 0);
}
/** Fester Zufallswert je Raum, unabhängig vom Spielverlauf */
const hash = (w: World, id: number) => ((w.state.spec.seed * 31 + id * 7919) % 997) / 997;

function keyFight(w: World, r: MapRoom) {
  // Zwischenboss: eine Welle zum Aufwärmen, dann er allein
  const mini = r.tags.find((t) => t.startsWith('mini:'))?.slice(5) as MiniBossId | undefined;
  const waves = mini ? [compose(w, waveBudget(w, r.depth, 0.7), r.depth), [{ id: mini }]] : [compose(w, waveBudget(w, r.depth, 0.9), r.depth), compose(w, waveBudget(w, r.depth, 0.9), r.depth), compose(w, waveBudget(w, r.depth, 1.15), r.depth, partyOf(w).keyElites)];
  startFight(w, r.id, {
    kind: 'key', lock: true, waves,
    onDone: () => {
      if (isSea(w)) { fireFree(w, r); spawnChest(w, r.id, r.x, r.z + 2.5, mini ? 3 : 2); healOrb(w, r.x, r.z, 0.3); raiseFallen(w, r); updateObjective(w); return; }
      w.mem.keysLeft--; spawnChest(w, r.id, r.x, r.z + 2.5, mini ? 3 : 2); healOrb(w, r.x, r.z, 0.3); raiseFallen(w, r); const t = REGION_TEXT[w.state.spec.regionId]!;
      w.emit({ type: 'fx', fx: 'seal_break', x: r.x, z: r.z, r: 6, element: 'arcane' }); w.emit({ type: 'shake', x: r.x, z: r.z, power: 0.7 });
      for (const p of w.players) { w.toast(p.id, w.mem.keysLeft > 0 ? t.sealBroken : t.bossOpen, 'epic'); offerBoons(w, p.id, { title: 'Das Siegel bricht' }); }
      if (w.mem.keysLeft <= 0) { const b = bossRoom(w); if (b) setRoomGates(w, b.id, false); } updateObjective(w);
    },
  });
}

// ---------------------------------------------------------------- Boss
function enterBoss(w: World, r: MapRoom) {
  /* Die Kette hat keinen Gebietsboss: Dort nennt ihn der Auftrag */ const id = Regions.get(w.state.spec.regionId).boss ?? (w.state.spec.quest?.foe as SmithId | undefined); if (!id) return;
  const boss = w.spawnEnemy(id, r.x, r.z, { level: w.mem.level, look: 'emerge', roomId: r.id }), p = leadPlayer(w, [boss])!; boss.facing = boss.pf = Math.atan2(p.x - boss.x, p.z - boss.z);
  w.mem.spawned[r.id] = true; w.state.run.bossId = boss.id; w.mem.introT = 0; w.mem.intro = false; w.mem.bossPhase = 1; w.mem.bossLock = r.id; lockRoom(w, r.id); updateObjective(w);
}
/** So lange bleibt der Blick beim Fallenden: Das Rückkehrportal öffnet sich erst, wenn der Boss sichtbar zerfällt. */
const EXIT_DELAY = 4.2;
function openExit(w: World, dt: number) {
  const e = w.mem.exit as { t: number; x: number; z: number; roomId: number } | undefined; if (!e || (e.t -= dt) > 0) return;
  w.mem.exit = undefined; const p = openGround(w, w.freeSpot(e.x, e.z, 1), 1);
  /* In eigenen Gebieten kann der Auftrag mit dem Boss enden und hat sein Portal dann schon geöffnet */ if (!LANDS.has(w.state.spec.regionId) || !w.state.interactables.some((i) => i.kind === 'exit_portal')) w.addInteractable({ kind: 'exit_portal', x: p.x, z: p.z, rot: 0, radius: 1.1, state: 0, prompt: 'Heimkehren', hold: 1, roomId: e.roomId, data: {} }); openTunnel(w, e.x + 1.5, e.z + 3.6, e.roomId); updateObjective(w);
}
function updateBoss(w: World, dt: number) {
  const b = w.actor(w.state.run.bossId); if (!b?.boss || b.dead) return;
  // Das Hirn inszeniert Auftritt und Kampfrufe; bleibt der Auftritt aus, übernimmt die Regie. Die Geschichte antwortet versetzt.
  if ((w.mem.bossCheckT = (w.mem.bossCheckT ?? 0) - dt) <= 0) { w.mem.bossCheckT = 0.5; if (w.mem.bossLock !== undefined) gatherHeroes(w, w.mem.bossLock, 0.5); }
  w.mem.introT += dt; if (!w.mem.intro && w.mem.introT > 0.25) { w.mem.intro = true; w.emit({ type: 'bossIntro', actorId: b.id, bossId: b.boss.id }); }
  if (w.mem.intro && !w.mem.introLine) { w.mem.introLine = true; say(w, b, 'intro', 4.2); }
  if (b.boss.phase > w.mem.bossPhase) { w.mem.bossPhase = b.boss.phase; say(w, b, b.boss.phase === 2 ? 'phase2' : 'phase3', b.boss.phase === 2 ? 4.5 : 8); }
}
function say(w: World, b: Actor, when: BossMoment, delay: number) { if (b.mem.ownLines) return; const l = bossLine(w, b.boss!.id, when); if (l) (w.mem.lines ??= []).push({ t: delay, actorId: b.id, text: l.text, tone: l.tone, voice: b.boss!.id }); }
function bossFallen(w: World, e: Extract<SimEvent, { type: 'death' }>) {
  const def = Enemies.get(e.defId).boss!, room = bossRoom(w), x = room?.x ?? e.x, z = room?.z ?? e.z, s = w.state;
  const body = w.actor(e.actorId), won = LANDS.has(s.spec.regionId) ? landFlag(s.spec.regionId) : `boss_${def.id}`; w.mem.lines = []; if (body) say(w, body, 'death', 2.8);
  // Wer den Splitter zum ersten Mal gewinnt, hört, wie es weitergeht; spätere Siege klingen anders.
  w.mem.firstWin = !w.players.length || w.players.some((p) => !storyOf(w, p.id).has(won)); const text = REGION_TEXT[s.spec.regionId]!, mate = mateOf(w); if (w.mem.firstWin) s.run.firstWin = true;
  const said = mate && COMPANION_LINES[mate.defId as CompanionId], words = said && (def.id === 'fleet_captain' ? said.sea : said.won[s.spec.regionId] ?? (STORY_BOSSES.includes(def.id) && def.id !== 'eclipse_heart' ? said.shard : null)); if (w.mem.firstWin && words) w.mem.lines.push({ t: 10, actorId: mate!.id, ...words });
  w.emit({ type: 'bossDown', bossId: def.id }); storyAll(w, won); s.mood.arena = 0;
  for (const a of [...s.actors]) if (a.team === 'foes' && !a.dead && a.mem.roomId !== undefined && room && inRoom(room, a, 4)) w.damage(null, a, { amount: 1e9, flat: true, element: 'arcane', secondary: true });
  s.zones = s.zones.filter((q) => q.team !== 'foes'); s.projectiles = s.projectiles.filter((q) => q.team !== 'foes');
  raiseFallen(w, room ?? { x, z }); for (const p of w.players) { if (p.downed && !p.dead) reviveActor(w, p, 0, 0.4); w.toast(p.id, w.mem.firstWin ? text.bossDown : text.again.bossDown, 'epic'); }
  if (room) { setRoomGates(w, room.id, false); if (!s.run.cleared.includes(room.id)) s.run.cleared.push(room.id); w.emit({ type: 'room', roomId: room.id, what: 'cleared' }); }
  spawnChest(w, room?.id ?? -1, x - 2.5, z + 1, 4); w.mem.exit = { t: EXIT_DELAY, x: x + 2.5, z: z + 1, roomId: room?.id ?? -1 };
  healOrb(w, x, z + 3, 0.5); w.mem.bossDown = s.run.bossDown = true; if (s.run.quest && s.run.quest.kind !== 'own' /* zählt dort höchstens als Schritt */) { s.run.quest.complete = true; s.run.quest.done = s.run.quest.need; } if (!LANDS.has(s.spec.regionId) && tellsAfter(w, def.id)) w.mem.endingT = 6; updateObjective(w);
}

/** Kasimirs Kettenglied, das zwölfte: Brannoc gießt daraus den Klöppel der Glocke. */
function lastLink(w: World) { for (const p of w.players) if (!storyOf(w, p.id).has('links_12')) { story(w, p.id, 'links_12'); w.toast(p.id, 'Ihr habt das zwölfte Kettenglied! Bringt es Brannoc in die Schmiede.', 'epic'); } }

// ---------------------------------------------------------------- Ereignisse der übrigen Systeme
function readEvents(w: World) {
  if (w.mem.eventList !== w.events) { w.mem.eventList = w.events; w.mem.seen = 0; } // drain() tauscht das Feld aus
  for (; w.mem.seen < w.events.length; w.mem.seen++) {
    const e = w.events[w.mem.seen]!; if (e.type === 'bossIntro') w.mem.intro = true;
    if (e.type !== 'death' || e.kind !== 'enemy' || w.actor(e.actorId)?.ownerId || w.actor(e.actorId)?.mem.risen) continue; // Beschwörungen und Aufgerichtete zählen nicht
    const d = Enemies.get(e.defId), lvl = w.mem.level as number;
    /** Ein Schmied, um den es im ganzen Auftrag geht, zählt wie ein Gebietsboss */ const lord = e.boss && w.state.spec.quest?.kind === 'boss' && w.state.run.bossId === e.actorId;
    if (d.xp > 0 && w.state.run.phase === 'active') { for (const p of w.players) giveXp(w, p.id, d.xp * (1 + (lvl - 1) * 0.14) * (e.elite ? 2.5 : 1) * (e.boss || d.midboss ? 1 : partyXp(w.players.length) / alike(w))); if (d.midboss) midbossReward(w, e); else rollDrops(w, e.defId, e.x, e.z, e.boss && (lord || !isMini(e.defId)) ? 'boss' : e.elite || e.boss ? 'elite' : 'normal'); }
    if (e.boss && d.boss && !w.actor(e.actorId)?.mem.visitor /* steht nur für einen Schritt eines eigenen Auftrags da */) { if (isMini(d.boss.id) && !lord) { storyAll(w, `boss_${d.boss.id}`); if (d.boss.id === 'chain_marshal') lastLink(w); } else bossFallen(w, e); }
  }
}

// ---------------------------------------------------------------- Ziel und Wegweiser
/** Nächster Raum auf dem kürzesten Weg von `from` zu einem der Ziele. */
export function nextRoom(w: World, from: number, targets: number[]): MapRoom | null {
  const rooms = w.map.rooms, prev = new Map<number, number>(), d = new Map<number, number>([[from, 0]]), open = new Set([from]);
  while (open.size) {
    let cur = -1, best = Infinity; for (const o of open) if (d.get(o)! < best) { best = d.get(o)!; cur = o; } open.delete(cur); const a = roomById(w, cur)!;
    if (targets.includes(cur)) { while (prev.has(cur) && prev.get(cur) !== from) cur = prev.get(cur)!; return roomById(w, cur)!; }
    for (const n of a.links) { const b = rooms.find((r) => r.id === n)!; if (b.type === 'secret') continue; const v = best + hypot(a.x - b.x, a.z - b.z) + (b.type === 'boss' && !targets.includes(n) ? 500 : 0); if (v < (d.get(n) ?? Infinity)) { d.set(n, v); prev.set(n, cur); open.add(n); } }
  }
  return null;
}
/** Wer der Gruppe den Weg weist: der nächste Lebende zum Ziel. Ein Getrennter steht still und führt nur, wenn sonst keiner steht. */
function guide(w: World, aim: MapRoom[]): Actor | undefined {
  const here = w.players.filter((p) => w.isAlive(p) && !p.mem.absent); if (!here.length) return leadPlayer(w, aim); const far = (p: Actor) => Math.min(Infinity, ...aim.map((r) => dist2(p.x, p.z, r.x, r.z))); return here.reduce((b, p) => (far(p) < far(b) ? p : b));
}
/** Auf einer Insel führt der Wegweiser wie überall von Raum zu Raum statt quer durch die Felsen. */
function byRooms(w: World) {
  const g = w.state.run.goal, p = w.players.find((o) => w.isAlive(o)); if (!g || !p || aboard(p)) return; const near = (q: { x: number; z: number }) => w.map.rooms.reduce((m, r) => (hypot(r.x - q.x, r.z - q.z) - r.r < hypot(m.x - q.x, m.z - q.z) - m.r ? r : m)), from = near(p), to = near(g);
  if (from.id === to.id) return; const r = nextRoom(w, from.id, [to.id]); if (r && r.id !== to.id) w.state.run.goal = { x: r.x, z: r.z };
}
/**
 * Führt der Weg am Rand einer Seitenkammer entlang, gilt man kurz als dort, und der Pfeil zeigte zurück in den Raum, aus dem man kommt: vor, zurück, vor, ohne Ende.
 * Er bleibt darum beim nächsten Raum, solange der wirkliche Weg dorthin klar kürzer ist als der Umweg zurück.
 */
function keepHop(w: World, p: { x: number; z: number }, from: number, r: MapRoom, targets: number[]): MapRoom {
  const key = targets.join(), m = w.mem.signpost as { at: number; hop: number; key: string } | undefined;
  if (m && m.key === key && m.at !== from && m.at === r.id && m.hop !== from) { const hop = roomById(w, m.hop); if (hop) { const n = navOf(w), len = (o: MapRoom) => n.pathLength(p.x, p.z, o.x, o.z, 0.45); if (len(hop) < len(r) + hypot(r.x - hop.x, r.z - hop.z) * 0.5) return hop; } }
  w.mem.signpost = { at: from, hop: r.id, key }; return r;
}
function updateObjective(w: World) {
  if (w.mem.climb) { if (w.state.run.phase === 'active') climbObjective(w); return; }
  const run = w.state.run, t = REGION_TEXT[w.state.spec.regionId]; if (!t || run.phase !== 'active' || doorObjective(w)) return; if (isSea(w) && seaObjective(w)) { byRooms(w); /* auch solange ein Feuer wartet, wissen alle, in welchem Raum die Gruppe steht */ const p = w.players.find((o) => !o.dead), here = p ? w.room(p.x, p.z) : -1; if (here >= 0) w.mem.here = here; return; } const boss = bossRoom(w), keys = w.map.rooms.filter(isKey), open = seaOpen(w) || isLeg(w) ? [] : keys.filter((r) => !run.cleared.includes(r.id));
  const quest = run.quest && run.quest.kind !== 'boss' ? questAim(w) : null;
  const aim = quest ? w.map.rooms.filter((r) => quest.rooms?.includes(r.id)) : w.mem.bossDown || run.bossId ? [] : open.length ? open : boss ? [boss] : [];
  const p = (isGroup(w) ? guide(w, aim) : null) ?? w.players.find((o) => !o.dead) ?? w.map.spawn, here = w.room(p.x, p.z); if (here >= 0) w.mem.here = here; const from = w.mem.here ?? w.map.rooms.find((r) => r.type === 'start')?.id ?? 0;
  const point = (targets: number[]) => { const r = nextRoom(w, from, targets), h = r && keepHop(w, p, from, r, targets); return h ? { x: h.x, z: h.z } : null; };
  const fight = fightsOf(w).find((f) => f.locked && !f.done);
  const wave = fight && fight.waves.length > 1 ? `Welle ${fight.wave} von ${fight.waves.length}` : '';
  if (quest && (!fight || run.bossId || quest.own)) { run.objective = quest.text; run.goal = quest.at ? { x: quest.at.x, z: quest.at.z } : aim.length ? point(aim.map((r) => r.id)) : null; }
  else if (w.mem.bossDown) { const portal = w.state.interactables.find((i) => i.kind === 'exit_portal'); run.objective = w.mem.firstWin === false ? t.again.leave : t.leave; run.goal = portal ? { x: portal.x, z: portal.z } : null; }
  else if (run.bossId && !quest) { const b = w.actor(run.bossId); run.objective = `Bezwingt: ${b?.name ?? 'den Boss des Gebiets'}`; run.goal = b ? { x: b.x, z: b.z } : null; }
  else if (fight) { const r = roomById(w, fight.roomId)!; /* Bei einem Auftrag bleibt stehen, wofür man hier kämpft */ const at = run.quest && QuestKinds.find(run.quest.kind)?.waves?.(w); const why = quest?.text.replace(/ \(\d+\/\d+\)$/, ''); /* Steht jemand mit Namen da, geht es um ihn; auf den Inseln geht es um das Feuer */ const lead = w.state.actors.find((q) => q.team === 'foes' && !q.dead && (q.boss || q.midboss) && q.mem.roomId === r.id);
    run.objective = lead ? `Bezwingt: ${lead.name}` : !run.quest && isSea(w) ? `Macht den Weg zum Signalfeuer frei${wave ? ` · ${wave}` : ''}` : wave ? `${at ? `${at}:` : why ? `${why} ·` : 'Überlebt –'} ${wave}` : 'Besiegt alle Gegner'; run.goal = { x: r.x, z: r.z }; }
  else if (open.length) { run.objective = `${t.seals} (${keys.length - open.length}/${keys.length})`; run.goal = point(open.map((r) => r.id)); }
  else { run.objective = t.toBoss; run.goal = boss ? point([boss.id]) : null; }
  if (isSea(w) && isLeg(w)) legGoal(w);
}

function updateMood(w: World, dt: number) {
  const m = w.state.mood, boss = w.actor(w.state.run.bossId), bossUp = !!boss && !boss.dead, engaged = w.state.actors.reduce((n, a) => n + (a.team === 'foes' && !a.dead && a.mem.alert ? (a.elite.length ? 2 : a.midboss ? 5 : 1) : 0), 0);
  m.danger = damp(m.danger, bossUp ? 1 : Math.min(0.85, engaged * 0.12), bossUp ? 2 : 0.9, dt);
  if (bossUp || isClimb(w)) return; // während des Bosskampfs führt sein Hirn die Finsternis
  const here = roomById(w, w.mem.here ?? 0); m.eclipse = damp(m.eclipse, w.mem.bossDown ? 0 : (REGION_TEXT[w.state.spec.regionId]?.gloom ?? 0.2) * (0.35 + 0.65 * (here?.depth ?? 0)), 0.25, dt);
}
export { fightIn };
