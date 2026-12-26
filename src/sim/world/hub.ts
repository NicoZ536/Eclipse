/** Laufzeit der Heimatbasis: Trainingspuppen und Neuigkeiten der Bewohner. */
import { markFlag } from '../../data/climb';
import { CAPTAIN_IDS, DOOR_IDS, EXPEDITION_REGIONS, type BuildingId, type DoorId, type PropKind, type RegionId, SMITH_IDS } from '../../contracts/ids';
import { CHAIN_READY, HUNTS_READY } from '../../data/stages';
import { npcById } from '../../data/npcs/book';
import { boardOpen, linksOf } from '../../data/hunts/captains';
import { LAST_FLAG, pickName, pickRegion } from '../../data/hunts/quests';
import type { Actor } from '../../contracts/sim';
import type { World } from '../World';
import { angleTo, clamp, hypot } from '../../core/math';
import { Regions } from '../registry';
import { REGION_FROM } from '../../data/pace';
import { REGION_GATE } from '../../data/regions';
import { EARLY_REGIONS, LIGHT_READY, MORNING_READY, QUEST_GRIT, earlyFlag } from '../../data/stages';
import { BELL_FLAG, BOSS_FLAG, LEARN, buildFlag, sawFlag, toldFlag, waitFlag } from '../../data/story/types';
import { CHAPTERS, doneFlag, dueFlag } from '../../data/chapters';
import { story, storyOf } from './api';
import { pendingDialogs } from './dialogs';
import { openHarbor } from './sea/harbor';
import { arriving, tendHomecoming } from './sea/homecoming';
import { hasNews, openTalk, tellHome } from './talk';
import { placeCats, updateCats } from './cats';
import { shyShots } from './peace';
import { tendPaths } from './pathAltar';
import { placeKeepsake, updateKeepsake } from './keepsake';

/** Plätze der Puppen, Versatz zur Mitte des Sandplatzes; mit höherem Ausbau kommen weitere hinzu. */
const DUMMY_SPOTS = [[0, 4.2], [-4, 3.2], [4, 3.2], [-6.4, 0.6], [6.4, 0.6]] as const;
const NEWS_EVERY = 0.5;
/** s nach der Ankunft, bis Reesa nach der ersten Mission das Wort nimmt */ const WAKE = 1.8;
/** s, die ein Ausbauziel dastehen muss, bis es als gesagt gilt */ const TOLD = 4;
interface HubMem { t: number; /** Ausbau, auf den dieser Besuch hinweist; höchstens einer, nach dem Betreten des Gebäudes erledigt */ build?: { id: BuildingId; t: number; done?: boolean }; wake?: number; /** s bis zum nächsten Läuten, sobald die Glocke hängt */ ring?: number; /** Akteur-IDs, Index = Platz */ dummies: number[] }

export function initHub(w: World) {
  w.state.run.discovered = w.map.rooms.map((r) => r.id); // die eigene Heimat ist bekannt
  w.mem.hub = { t: 0, dummies: [] } satisfies HubMem; placeCats(w); placeKeepsake(w); pointTheWay(w);
}
/** Die ersten Wege nach dem Aufwachen: Jeder zeigt nebenbei, wofür der Ort da ist. */
const FIRST = [['talla', 'Geht zu Talla, ihr seid stärker geworden'], ['brannoc', 'Bringt eure Funde zu Brannoc in die Schmiede']] as const;
/** Nebengebiete, deren Bedingung in der Geschichte noch fehlt, sind kein Ziel. */
const openWay = (w: World, r: RegionId): boolean => { const g = REGION_GATE[r]; const need = !g ? [] : typeof g === 'string' ? [`boss_${g}`] : g.flags; return !need.length || w.players.some((p) => need.every((f) => storyOf(w, p.id).has(f))); };
/** Der erste Ausbau jedes Gebäudes, in der Reihenfolge ihres Nutzens für Anfänger */
export const BUILD_GOAL: readonly (readonly [BuildingId, string])[] = [
  ['smithy', 'Baut bei Brannoc die Schmiede aus'], ['training', 'Baut bei Talla den Trainingsplatz aus'], ['archive', 'Baut bei Ysolde das Archiv aus'],
  ['sanctuary', 'Baut bei Maera das Heiligtum aus'], ['market', 'Baut bei Corvin den Laden aus'], ['portal', 'Baut bei Reesa das Portal aus'],
];
/** Abgeleitete Hinweise gelten nur, solange sie im aktuellen Spielstand stehen: Wer das Gold ausgibt, wird nicht mehr geschickt. */
const hinted = (p: Actor, flag: string) => !!p.setup?.story?.includes(flag);
/** Reicht es zum ersten Mal für einen Ausbau, ist das einmal das Ziel. Zu mehreren gehört die Zuflucht dem, der eingeladen hat, dann schweigt der Hinweis. */
function buildGoal(w: World): readonly [BuildingId, string] | undefined {
  const m = w.mem.hub as HubMem, p = w.players[0]!; if (w.players.length > 1 || m.build?.done) return undefined;
  const now = BUILD_GOAL.find(([id]) => (m.build ? m.build.id === id : !storyOf(w, p.id).has(toldFlag(id))) && w.state.spec.buildings[id] === 0 && hinted(p, buildFlag(id))); if (now) m.build ??= { id: now[0], t: 0 }; return now;
}
/** Ein Gebäude wurde betreten: Der Ausbauhinweis ist erledigt, im Archiv ist nichts mehr neu. */
export function visited(w: World, by: Actor, building: BuildingId) {
  const m = w.mem.hub as HubMem | undefined; if (m?.build?.id === building) { m.build.done = true; story(w, by.id, toldFlag(building)); pointTheWay(w); }
  if (building === 'archive') for (const f of by.setup?.story ?? []) if (f.startsWith(LEARN)) story(w, by.id, sawFlag(f.slice(LEARN.length)));
}
/** Im Archiv gibt es etwas zu lernen, das dieser Held dort noch nicht gesehen hat */
const canLearn = (w: World, p: Actor) => { const known = storyOf(w, p.id); return !!p.setup?.story?.some((f) => f.startsWith(LEARN) && !known.has(sawFlag(f.slice(LEARN.length)))); };
/** In einem laufenden Kapitel nennt das Ziel den Auftrag, denn am Portal stehen mehrere. Zu mehreren wählt nur, wer eingeladen hat. */
function questLine(w: World, region: RegionId): string | null {
  const c = CHAPTERS[region], p = w.players[0]!, known = storyOf(w, p.id); if (!c || w.players.length > 1 || !known.has(`chapter_${region}`)) return null;
  const due = [...c.stages.map((s) => s.story), c.boss].find((q) => known.has(dueFlag(q.id))); if (due) return `Wählt am Portal „${due.name}“`;
  /** Ein neues Gebiet nach dem Ende heißt beim Namen, bis der erste Abschnitt geschafft ist: Am Portal stehen dann schon viele */ const fresh = region in QUEST_GRIT && !known.has(doneFlag(c.stages[0]!.story.id)); return fresh ? `Geht durch das Portal in ${inTo(region)}` : 'Wählt am Portal einen Auftrag aus';
}
/** Das Türen-Kapitel läuft: Das Ziel nennt die Tür, oder dass mehrere zur Wahl stehen. Zu mehreren wählt nur, wer eingeladen hat. */
function doorLine(w: World): string | null {
  const c = CHAPTERS.doors, p = w.players[0]; if (!c || !p) return null; const known = storyOf(w, p.id); if (!known.has('chapter_doors')) return null; if (w.players.length > 1) return 'Geht durch das Portal zu den vereisten Türen';
  const due = [...c.stages.map((s) => s.story), c.boss].filter((q) => known.has(dueFlag(q.id))); return due.length === 1 ? `Wählt am Portal „${due[0]!.name}“` : due.length ? 'Wählt am Portal eine Tür aus Gunnars Buch' : 'Wählt am Portal unter „Türen“ einen Auftrag aus';
}
const JORID = 'guest_lodge', inTo = (r: RegionId) => Regions.get(r).name.replace(/^D/, 'd');
/** Hängt eine Jagd aus, nennt das Ziel sie: Jeder hat seinen eigenen Zettel, der erste mit einer Wahl geht vor (wie in der Mission). */
function huntLine(w: World): string | null {
  if (!HUNTS_READY) return null; for (const p of w.players) { const id = p.setup?.board?.hunt; if (id) return `Geht durch das Portal in ${inTo(pickRegion(id))} und ${id === 'last_camp' ? 'begleitet Jorid' : `jagt ${pickName(id).split(',')[0]}`}`; } return null;
}
/** Was am Jagdbrett als Nächstes ansteht, wenn die Geschichte gerade kein Gebiet nennt. `first`: Bis zum ersten Kettenglied ist das Brett neu und geht allem vor. */
function boardWay(w: World, first: boolean): { text: string; npc?: string } | null {
  const known = w.players.map((p) => ({ p, has: (f: string) => storyOf(w, p.id).has(f) })); if (!HUNTS_READY) return null;
  if (known.some(({ p, has }) => (has('door_lodge') && hasNews(w, p.id, JORID)))) return { text: 'Sprecht mit Jorid, sie weiß etwas Neues', npc: JORID };
  const open = known.filter(({ has }) => boardOpen(has) && linksOf(has) < CAPTAIN_IDS.length && (!first || !linksOf(has))); if (!open.length && !first && known.some(({ has }) => boardOpen(has) && linksOf(has) >= CAPTAIN_IDS.length && has('talk_jorid_eleven') && !has(LAST_FLAG))) return { text: 'Nehmt am Jagdbrett den letzten Zettel ab' }; return open.length ? { text: `Wählt am Jagdbrett ${first ? 'einen' : 'den nächsten'} Hauptmann aus` } : null;
}
/** Erst zu Reesa, solange sie etwas Neues zu sagen hat; danach durch das Portal ins nächste Gebiet. */
function pointTheWay(w: World) {
  if (!w.players.length) { w.state.run.objective = ''; w.state.run.goal = null; return; } // noch niemand da: Der Weg hängt davon ab, wer kommt
  const run = w.state.run, ask = w.players.some((p) => hasNews(w, p.id, 'veyra')), fresh = w.players.every((p) => storyOf(w, p.id).has('prolog_done') && !storyOf(w, p.id).has('boss_hollow_stag')), next1 = !ask && fresh ? FIRST.find(([id]) => w.players.some((p) => hasNews(w, p.id, id))) : undefined, who = ask ? 'veyra' : next1?.[0], build = who ? undefined : buildGoal(w);
  const next = EXPEDITION_REGIONS.filter((id) => openWay(w, id)).map((id) => Regions.get(id)).find((r) => r.boss && w.players.some((p) => !storyOf(w, p.id).has(`boss_${r.boss}`))), climb = !next && CHAIN_READY && openWay(w, 'skychain') && w.players.some((p) => SMITH_IDS.some((b) => !storyOf(w, p.id).has(`boss_${b}`)));
  const early = next && w.players.some((p) => storyOf(w, p.id).has(waitFlag(next.id))), hunt = who || build ? null : huntLine(w), done = !who && !build && !hunt && !next && !climb && w.players.every((p) => storyOf(w, p.id).has(BOSS_FLAG.steward)), /* Alles geschafft: Der Schluss wartet am Feuer, danach die Aufgaben am frühen Morgen */ fire = done && w.players.some((p) => hasNews(w, p.id, 'fire')), board = who || build || hunt || next || fire ? null : boardWay(w, true) ?? (climb ? null : boardWay(w, false)), npc = who ?? board?.npc;
  const to = w.state.interactables.find((i) => (fire ? i.kind === 'campfire' && !!i.data.hub : npc ? i.kind === 'npc' && i.data.npc === npc : board ? i.kind === 'hunt_board' : i.kind === 'building' && i.data.building === (build?.[0] ?? 'portal')));
  const mornings = done && w.players.some((p) => { const k = storyOf(w, p.id); return k.has('talk_veyra_early') && EARLY_REGIONS.some((id) => !k.has(earlyFlag(id))); });
  const doors = who || build || hunt || next || board?.npc ? null : doorLine(w); /* Vor dem Jagdbrett und allem, was danach kommt */
  run.objective = doors ? doors : ask ? 'Sprecht mit Reesa am Portal' : fire ? 'Setzt euch ans Feuer' : next1 ? next1[1] : build ? build[1] : hunt ?? board?.text ?? (early ? `Sammelt Erfahrung: Ab Level ${REGION_FROM[next.id]} geht es in ${inTo(next.id)}` : next ? questLine(w, next.id) ?? `Geht durch das Portal in ${inTo(next.id)}` : climb ? questLine(w, 'skychain') ?? (w.players.every((p) => SMITH_IDS.every((s) => !storyOf(w, p.id).has(`boss_${s}`))) ? 'Geht durch das Portal und steigt die Kette hinauf' : 'Steigt die Kette hinauf bis zu Arnulf am zweiten Amboss') : mornings ? 'Wählt am Portal ein altes Gebiet „Am frühen Morgen“' : /* bis zur ersten Höhenmarke (data/climb) */ CHAIN_READY && openWay(w, 'skychain') && w.players.some((p) => !storyOf(w, p.id).has(markFlag('rope'))) ? 'Geht durch das Portal und steigt die Kette hinauf' : 'Geht durch das Portal und besiegt die Bosse noch einmal');
  if (!to) run.goal = null; else if (run.goal?.x !== to.x || run.goal.z !== to.z) run.goal = { x: to.x, z: to.z };
}

/** Plätze der Geretteten, Versatz zum Feuer: in Sichtweite, aber nie auf den Wegen. Reihenfolge wie DOOR_IDS. */
const GUEST_SPOTS = [[5.6, -4], [-8.6, 0.4], [-15, -1.8], [4, 8.4], [-3.4, 8.4], [5.2, 20.2], [7, -16], [9.6, 4]] as const;
/** Tarik, der Lampenmacher, nach dem Sieg über Nesrin */ const TARIK_SPOT = [8.8, 8.4] as const;
/** Schäferin aus dem Land im Morgen */ const SHEPHERD_SPOT = [-13.4, 13.6] as const;
/** Wen einer der Spieler befreit hat, der wohnt jetzt hier. */
function seatGuests(w: World) {
  DOOR_IDS.forEach((d, k) => { seat(w, `guest_${d}`, [`door_${d}`], GUEST_SPOTS[k]!); settle(w, d, GUEST_SPOTS[k]!); }); if (LIGHT_READY) seat(w, 'tarik', [BOSS_FLAG.keeper], TARIK_SPOT); if (MORNING_READY) seat(w, 'guest_shepherd', [BOSS_FLAG.heart, BOSS_FLAG.steward], SHEPHERD_SPOT);
}
/** Was sich jeder Gerettete neben seinem Platz eingerichtet hat: [Requisit, Versatz zum Platz, Drehung, Größe] */
const CORNER: Record<DoorId, readonly [PropKind, number, number, number, number]> = {
  mill: ['flour_sacks', 2.12, -1.12, 0.4, 0.9], lodge: ['pelt_rack', -2.04, -1.27, 0.5, 0.9], archive: ['book_pile', -2.02, -1.3, 0.3, 1], belfry: ['straw_mat', 2.23, 0.89, 0.2, 0.9],
  bath: ['bath_tub', -2.22, 0.91, 0.8, 0.9], boathouse: ['boat', 2.3, 0.69, 0.9, 0.9], chainforge: ['anvil', -2.21, 0.95, 0.6, 0.9], kiln: ['firewood', 2.25, -0.84, 0.4, 0.9],
};
/** Stellt die Ecke eines Geretteten auf, sobald er da ist. Nur Zierde: nichts zum Benutzen, kein Körper. */
function settle(w: World, d: DoorId, at: readonly [number, number]) {
  if (w.state.interactables.some((i) => i.data.corner === d) || !w.state.interactables.some((i) => i.data.npc === `guest_${d}`)) return; const c = w.map.rooms[0]!, [look, dx, dz, rot, scale] = CORNER[d], p = w.freeSpot(c.x + at[0] + dx, c.z + at[1] + dz, 0.8);
  w.addInteractable({ kind: 'quest', x: p.x, z: p.z, rot, radius: 0.1, state: 2, prompt: '', hold: 0, roomId: w.room(p.x, p.z), data: { look, corner: d, scale } });
}
function seat(w: World, id: string, flags: readonly string[], at: readonly [number, number]) {
  if (w.state.interactables.some((i) => i.data.npc === id) || !w.players.some((p) => flags.every((f) => storyOf(w, p.id).has(f)))) return;
  const c = w.map.rooms[0]!, p = w.freeSpot(c.x + at[0], c.z + at[1], 0.6); w.addInteractable({ kind: 'npc', x: p.x, z: p.z, rot: angleTo(p.x, p.z, c.x, c.z), radius: 0.7, state: 0, prompt: `Mit ${npcById(id)!.name} sprechen`, hold: 0, roomId: w.room(p.x, p.z), data: { npc: id } });
}
/** Jagdbrett neben der Schmiede. `links` = eingeschmolzene Glieder, höchster Stand der Anwesenden. */
const BOARD_AT = [3.2, -18.2] as const;
function hangBoard(w: World) {
  const flags = w.players.map((p) => storyOf(w, p.id)).filter((s) => boardOpen((f) => s.has(f))); if (!flags.length) return; const links = Math.max(...flags.map((s) => linksOf((f) => s.has(f)))), old = w.state.interactables.find((i) => i.kind === 'hunt_board');
  if (old) { if (old.data.links !== links) old.data = { ...old.data, links }; return; }
  const c = w.map.rooms[0]!, p = w.freeSpot(c.x + BOARD_AT[0], c.z + BOARD_AT[1], 1); w.addInteractable({ kind: 'hunt_board', x: p.x, z: p.z, rot: angleTo(p.x, p.z, c.x, c.z), radius: 1.1, state: 0, prompt: 'Jagdbrett ansehen', hold: 0, roomId: w.room(p.x, p.z), data: { links } });
}
/** Die Glocke aus den Kettengliedern steht am Rand des Platzes. Sie läutet, wenn jemand heimkommt, und danach alle paar Minuten. */
const BELL_AT = [7.6, 12.4] as const, BELL_R = 1.5, FIRST_RING = 4, NEXT_RING = 240;
function tendBell(w: World, m: HubMem, dt: number) {
  const b = w.state.interactables.find((i) => i.data.bell); if (!b) return; m.ring = (m.ring ?? FIRST_RING) - dt; if (m.ring <= 0) { m.ring = NEXT_RING; w.emit({ type: 'fx', fx: 'home_bell', x: b.x, z: b.z, r: 5, element: 'physical' }); }
  for (const h of w.heroes) { const d = hypot(h.x - b.x, h.z - b.z), deep = BELL_R - d; if (deep > 0) w.push(h, d > 0.05 ? angleTo(b.x, b.z, h.x, h.z) : 0, Math.min(6, 2 + deep * 8) * dt); }
}
function hangBell(w: World) {
  if (!LIGHT_READY || w.state.interactables.some((i) => i.data.bell) || !w.players.some((p) => storyOf(w, p.id).has(BELL_FLAG))) return;
  const c = w.map.rooms[0]!, p = w.freeSpot(c.x + BELL_AT[0], c.z + BELL_AT[1], BELL_R); w.addInteractable({ kind: 'quest', x: p.x, z: p.z, rot: angleTo(p.x, p.z, c.x, c.z), radius: BELL_R, state: 2, prompt: '', hold: 0, roomId: w.room(p.x, p.z), data: { look: 'bell_frame', bell: true, scale: 0.9 } });
}
export function updateHub(w: World, dt: number) {
  const m = w.mem.hub as HubMem;
  tendDummies(w, m, dt); tendBell(w, m, dt); updateCats(w, dt); shyShots(w); updateKeepsake(w, dt); tendPaths(w, dt); tendHomecoming(w, dt, (id) => tellHome(w, id)); if (w.mem.wake && (m.wake = (m.wake ?? 0) + dt) > WAKE) { w.mem.wake = false; const p = w.players[0]; if (p && hasNews(w, p.id, 'veyra')) openTalk(w, p.id, 'veyra'); }
  if ((m.t -= dt) > 0) return; m.t = NEWS_EVERY; seatGuests(w); hangBoard(w); hangBell(w); if (!arriving(w)) openHarbor(w);
  for (const i of w.state.interactables) {
    const topic = i.kind === 'npc' ? (i.data.npc as string) : i.kind === 'campfire' ? 'fire' : null, learn = i.kind === 'building' && i.data.building === 'archive'; if (!topic && !learn) continue;
    const news = w.players.filter((p) => (learn ? canLearn(w, p) : hasNews(w, p.id, topic!))).map((p) => p.id), old = i.data.news as number[] | undefined; if (!old || old.join() !== news.join()) i.data.news = news; // Kennungen derer, für die es etwas Neues gibt
  }
  pointTheWay(w);
  const b = m.build, now = BUILD_GOAL.find(([id]) => id === b?.id); if (b && !b.done && w.state.run.objective === now?.[1] && !pendingDialogs(w) && (b.t += NEWS_EVERY) >= TOLD) story(w, w.players[0]!.id, toldFlag(b.id));
}

/** Puppen stehen immer: Sie flicken sich selbst, kehren an ihren Platz zurück und werden notfalls ersetzt. */
function tendDummies(w: World, m: HubMem, dt: number) {
  const room = w.map.rooms.find((r) => r.tags.includes('training')); if (!room) return;
  const n = 3 + clamp(w.state.spec.buildings.training - 1, 0, DUMMY_SPOTS.length - 3);
  for (let k = 0; k < n; k++) {
    const at = DUMMY_SPOTS[k]!, x = room.x + at[0], z = room.z + at[1], a = w.actor(m.dummies[k] ?? 0);
    if (!a) { m.dummies[k] = raise(w, x, z, room.x, room.z - 4, room.id).id; continue; }
    if (a.dead) continue; // wird nach dem Zusammenbruch neu aufgestellt
    a.hp = Math.min(a.stats.maxHp, a.hp + a.stats.maxHp * 0.1 * dt);
    const pull = Math.min(1, dt * 4); a.x += (a.mem.homeX - a.x) * pull; a.z += (a.mem.homeZ - a.z) * pull;
  }
}
function raise(w: World, x: number, z: number, fx: number, fz: number, roomId: number): Actor {
  const a = w.spawnEnemy('training_dummy', x, z, { level: 1, roomId }); a.facing = a.pf = angleTo(a.x, a.z, fx, fz); return a;
}
