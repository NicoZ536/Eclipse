/** Laufzeit der Heimatbasis: Trainingspuppen und Neuigkeiten der Bewohner. */
import { DOOR_IDS, EXPEDITION_REGIONS, type BuildingId, type RegionId } from '../../contracts/ids';
import { npcById } from '../../data/npcs';
import { boardOpen, linksOf } from '../../data/hunts/captains';
import type { Actor } from '../../contracts/sim';
import type { World } from '../World';
import { angleTo, clamp } from '../../core/math';
import { Regions } from '../registry';
import { REGION_FROM } from '../../data/pace';
import { LEARN, buildFlag, sawFlag, toldFlag, waitFlag } from '../../data/story/types';
import { CHAPTERS, dueFlag } from '../../data/chapters';
import { story, storyOf } from './api';
import { pendingDialogs } from './dialogs';
import { hasNews, openTalk } from './talk';

/** Plätze der Puppen, Versatz zur Mitte des Sandplatzes; mit höherem Ausbau kommen weitere hinzu. */
const DUMMY_SPOTS = [[0, 4.2], [-4, 3.2], [4, 3.2], [-6.4, 0.6], [6.4, 0.6]] as const;
const NEWS_EVERY = 0.5;
/** s nach der Ankunft, bis Reesa nach der ersten Mission das Wort nimmt */ const WAKE = 1.8;
/** s, die ein Ausbauziel dastehen muss, bis es als gesagt gilt */ const TOLD = 4;
interface HubMem { t: number; /** Ausbau, auf den dieser Besuch hinweist; höchstens einer, nach dem Betreten des Gebäudes erledigt */ build?: { id: BuildingId; t: number; done?: boolean }; wake?: number; /** Akteur-IDs, Index = Platz */ dummies: number[] }

export function initHub(w: World) {
  w.state.run.discovered = w.map.rooms.map((r) => r.id); // die eigene Heimat ist bekannt
  w.mem.hub = { t: 0, dummies: [] } satisfies HubMem; pointTheWay(w);
}
/** Die ersten Wege nach dem Aufwachen: Jeder zeigt nebenbei, wofür der Ort da ist. */
const FIRST = [['talla', 'Geht zu Talla, ihr seid stärker geworden'], ['brannoc', 'Bringt eure Funde zu Brannoc in die Schmiede']] as const;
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
  const due = [...c.stages.map((s) => s.story), c.boss].find((q) => known.has(dueFlag(q.id))); return due ? `Wählt am Portal „${due.name}“` : 'Wählt am Portal einen Auftrag aus';
}
/** Erst zu Reesa, solange sie etwas Neues zu sagen hat; danach durch das Portal ins nächste Gebiet. */
function pointTheWay(w: World) {
  if (!w.players.length) { w.state.run.objective = ''; w.state.run.goal = null; return; } // noch niemand da: Der Weg hängt davon ab, wer kommt
  const run = w.state.run, ask = w.players.some((p) => hasNews(w, p.id, 'veyra')), fresh = w.players.every((p) => storyOf(w, p.id).has('prolog_done') && !storyOf(w, p.id).has('boss_hollow_stag')), next1 = !ask && fresh ? FIRST.find(([id]) => w.players.some((p) => hasNews(w, p.id, id))) : undefined, who = ask ? 'veyra' : next1?.[0], build = who ? undefined : buildGoal(w);
  const to = w.state.interactables.find((i) => (who ? i.kind === 'npc' && i.data.npc === who : i.kind === 'building' && i.data.building === (build?.[0] ?? 'portal')));
  const next = EXPEDITION_REGIONS.map((id) => Regions.get(id)).find((r) => w.players.some((p) => !storyOf(w, p.id).has(`boss_${r.boss}`)));
  const early = next && w.players.some((p) => storyOf(w, p.id).has(waitFlag(next.id)));
  run.objective = ask ? 'Sprecht mit Reesa am Portal' : next1 ? next1[1] : build ? build[1] : early ? `Sammelt Erfahrung: Ab Level ${REGION_FROM[next.id]} geht es in ${next.name.replace(/^D/, 'd')}` : next ? questLine(w, next.id) ?? `Geht durch das Portal in ${next.name.replace(/^D/, 'd')}` : 'Geht durch das Portal und besiegt die Bosse noch einmal';
  if (!to) run.goal = null; else if (run.goal?.x !== to.x || run.goal.z !== to.z) run.goal = { x: to.x, z: to.z };
}

/** Plätze der Geretteten, Versatz zum Feuer: in Sichtweite, aber nie auf den Wegen. Reihenfolge wie DOOR_IDS. */
const GUEST_SPOTS = [[6.6, -5.2], [-8.6, 3.4], [-17.2, -6.4], [3.4, 11.6], [-7.2, 9.6], [6.2, 22.4], [14.2, -16.2], [10.6, 3.6]] as const;
/** Wen einer der Spieler befreit hat, der wohnt jetzt hier. */
function seatGuests(w: World) {
  const c = w.map.rooms[0]!; DOOR_IDS.forEach((d, k) => {
    const id = `guest_${d}`; if (w.state.interactables.some((i) => i.data.npc === id) || !w.players.some((p) => storyOf(w, p.id).has(`door_${d}`))) return;
    const at = GUEST_SPOTS[k]!, p = w.freeSpot(c.x + at[0], c.z + at[1], 0.6); w.addInteractable({ kind: 'npc', x: p.x, z: p.z, rot: angleTo(p.x, p.z, c.x, c.z), radius: 0.7, state: 0, prompt: `Mit ${npcById(id)!.name} sprechen`, hold: 0, roomId: w.room(p.x, p.z), data: { npc: id } });
  });
}
/** Jagdbrett neben der Schmiede. `links` = eingeschmolzene Glieder, höchster Stand der Anwesenden. */
const BOARD_AT = [3.2, -18.2] as const;
function hangBoard(w: World) {
  const flags = w.players.map((p) => storyOf(w, p.id)).filter((s) => boardOpen((f) => s.has(f))); if (!flags.length) return; const links = Math.max(...flags.map((s) => linksOf((f) => s.has(f)))), old = w.state.interactables.find((i) => i.kind === 'hunt_board');
  if (old) { if (old.data.links !== links) old.data = { ...old.data, links }; return; }
  const c = w.map.rooms[0]!, p = w.freeSpot(c.x + BOARD_AT[0], c.z + BOARD_AT[1], 1); w.addInteractable({ kind: 'hunt_board', x: p.x, z: p.z, rot: angleTo(p.x, p.z, c.x, c.z), radius: 1.1, state: 0, prompt: 'Jagdbrett ansehen', hold: 0, roomId: w.room(p.x, p.z), data: { links } });
}
export function updateHub(w: World, dt: number) {
  const m = w.mem.hub as HubMem;
  tendDummies(w, m, dt); if (w.mem.wake && (m.wake = (m.wake ?? 0) + dt) > WAKE) { w.mem.wake = false; const p = w.players[0]; if (p && hasNews(w, p.id, 'veyra')) openTalk(w, p.id, 'veyra'); }
  if ((m.t -= dt) > 0) return; m.t = NEWS_EVERY; seatGuests(w); hangBoard(w);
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
