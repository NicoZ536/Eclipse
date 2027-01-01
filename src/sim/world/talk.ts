/** Gespräche, Fundstücke, Visionen und das Ende. Inhalte liegen in `data/npcs`, `data/lore` und `data/story`. */
import type { CompanionId, RegionId } from '../../contracts/ids';
import type { DialogSpec, Interactable, PanelId } from '../../contracts/sim';
import { hash2, hashString } from '../../core/rng';
import { LORE, loreOf } from '../../data/lore';
import { allNpcs, npcById } from '../../data/npcs/book';
import { rootQuest } from '../../data/chapters';
import { ARRIVAL } from '../../data/story/arrival';
import { doorsArrival } from '../../data/story/chapters/doors';
import { sandsArrival } from '../../data/story/chapters/lightsands';
import { seaArrival } from '../../data/story/chapters/mistsea';
import { HUNT_ARRIVAL } from '../../data/story/huntArrival';
import { pickOf } from '../../data/hunts/quests';
import { COMPANION_LINES } from '../../data/story/companions';
import { ENDING, ENDING_AGAIN } from '../../data/story/ending';
import { gateOpen, isCore, type TalkDef, type TalkGate, type TalkLine } from '../../data/story/types';
import { CHAIN_TRUTH } from '../../data/story/chain';
import { LIGHT_TRUTH } from '../../data/story/light';
import { HOMECOMING, SEA_TRUTH } from '../../data/story/sea';
import { MORNING_TRUTH, morningArrival } from '../../data/story/morning';
import { UNDER_TRUTH } from '../../data/story/under';
import { cellarArrival } from '../../data/story/chapters/undercity';
import { REST, VISIONS, VISION_TITLE } from '../../data/story/visions';
import { DialogHandlers } from '../registry';
import type { World } from '../World';
import { isGroup } from '../party';
import { story, storyOf } from './api';
import { talkMods } from './talkMods';
import { openOf, showDialog } from './dialogs';
import { eventDef } from './events/registry';

let talks: Map<string, TalkDef> | undefined; /** erst beim ersten Gespräch, dann sind alle Bewohner geladen */
/** Das Inhaltspaket hat Gespräche geändert */ export const renewTalks = (): void => { talks = undefined; };
/** Jedes Gespräch, das ein Bewohner führt oder eine Vision zeigt */ export const allTalks = (): Map<string, TalkDef> => (talks ??= new Map([...allNpcs().flatMap((n) => n.talks), ...VISIONS, ENDING, ENDING_AGAIN, LIGHT_TRUTH, CHAIN_TRUTH, SEA_TRUTH, HOMECOMING, UNDER_TRUTH, MORNING_TRUTH].map((t) => [t.id, t])));
const talkById = (id: string) => talkMods.now?.find(id) ?? allTalks().get(id);
/** Zustand eines laufenden Gesprächs; `marks` sind Antworten, die erst mit dem Kern gelten. */
interface TalkData { talk: string; step: string; title: string; speaker?: string; /** Kennung für den Laut */ who?: string; marks: string[]; read: boolean; /** Ereignis, das nach der letzten Antwort gleich sein Angebot öffnet („Zeig uns deine Ware.“) */ then?: number }

// ------------------------------------------------------------ Hilfen
/** Nach der ersten Mission führt das Kennenlernen gleich zu dem, wofür man kam: neue Punkte verteilen, Fund verstärken. */
const LEADS: Record<string, PanelId> = { talk_talla_start: 'character', talk_brannoc_start: 'smithy' };
const dialogId = (w: World, name: string) => `${name}_${(w.mem.talkSerial = (w.mem.talkSerial ?? 0) + 1)}`;
/** Flags beim Betreten dieser Welt: Was hier erst geschah, zählt für `later` noch nicht. */
function flagsBefore(w: World, playerId: number): Set<string> {
  const m = (w.mem.storyBefore ??= {}) as Record<number, Set<string>>;
  return (m[playerId] ??= new Set(w.actor(playerId)?.setup?.story ?? []));
}
const open = (w: World, playerId: number, g: TalkGate) => gateOpen(g, storyOf(w, playerId), flagsBefore(w, playerId));
const nextTalk = (w: World, playerId: number, list: TalkDef[]) => { const known = storyOf(w, playerId); return list.find((t) => !known.has(t.id) && open(w, playerId, t) && (talkMods.now?.fits(w, playerId, t) ?? true)); };
/** Reihum durch die passenden Zeilen; der Einstieg hängt am Startwert der Karte. */
function turn<T>(w: World, playerId: number, key: string, list: T[]): T {
  const m = (w.mem.talkTurn ??= {}) as Record<string, number>, k = `${playerId}:${key}`, n = (m[k] ??= hash2(w.state.spec.seed, hashString(key)) % list.length);
  m[k] = n + 1; return list[n % list.length]!;
}
function say(w: World, playerId: number, name: string, d: Omit<DialogSpec, 'id' | 'options'>, bye: string) {
  showDialog(w, playerId, { id: dialogId(w, name), ...d, options: [{ id: 'end', label: bye }] }, 'story_line');
}
DialogHandlers.add('story_line', () => {});

/** Erzählmomente nach einem Sieg: bleiben, bis sie gelesen sind, und halten das Portal so lange zurück */ const SCENES = new Set([ENDING.id, ENDING_AGAIN.id, LIGHT_TRUTH.id, CHAIN_TRUTH.id, SEA_TRUTH.id, HOMECOMING.id, UNDER_TRUTH.id, MORNING_TRUTH.id]);

// ------------------------------------------------------------ Mehrstufige Gespräche
function openStep(w: World, playerId: number, data: TalkData) {
  const s = talkById(data.talk)!.steps[data.step]!, g = isGroup(w) ? s.group : undefined, known = storyOf(w, playerId), alt = s.alt?.find((a) => known.has(a[0])), who = s.who === undefined ? data.who : s.sound, mods = talkMods.now; mods?.shown(w, playerId, s);
  const options = s.options.map(([label, to], k) => ({ id: to === 'close' ? 'close' : `o${k}`, label: g?.labels?.[k] ?? label })), free = mods ? options.filter((_, k) => mods.allows(w, playerId, s, k)) : options;
  showDialog(w, playerId, {
    id: dialogId(w, data.talk), kind: 'talk', title: data.title, speaker: (s.who ?? data.speaker) || undefined, text: alt?.[1] ?? g?.text ?? s.text,
    ...(who ? { who, tone: (alt ? alt[2] : g?.tone) ?? s.tone ?? 'neutral' } : {}),
    options: free.length ? free : [{ id: 'close', label: 'Weiter' }],
  }, 'story_talk', data, SCENES.has(data.talk));
}
/** Beginnt ein bestimmtes Gespräch, auch ein schon gelesenes (Inhaltspaket, src/pack/sim/story) */ export const startTalk = (w: World, playerId: number, id: string, npcId?: string): boolean => { const t = talkById(id), n = npcId ? npcById(npcId) : undefined; if (!t) return false; begin(w, playerId, t, n?.role ?? t.title ?? '', n?.name, n?.id); return true; };
/** Gespräch, das dieser Spieler gerade offen hat */ export const talkOpen = (w: World, playerId: number): string | undefined => { const o = openOf(w, playerId); return o?.handler === 'story_talk' ? (o.data as TalkData).talk : undefined; };
const begin = (w: World, playerId: number, t: TalkDef, title: string, speaker?: string, who?: string, then?: number) => openStep(w, playerId, { talk: t.id, step: t.start, title, speaker, who, marks: [], read: false, ...(then ? { then } : {}) });
DialogHandlers.add('story_talk', (w, playerId, option, raw) => {
  const d = raw as TalkData, t = talkById(d.talk), step = t?.steps[d.step]; if (!t || !step) return; /* im Editor inzwischen entfernt */ const o = option === 'close' ? undefined : step.options[Number(option.slice(1))];
  const read = d.read || isCore(step), marks = o?.[2] ? [...d.marks, o[2]] : d.marks;
  // Dasselbe Gespräch kann doppelt offen sein: Nur der erste Abschluss zählt.
  if (read && t !== ENDING_AGAIN && (d.read || !storyOf(w, playerId).has(t.id))) { story(w, playerId, t.id); for (const m of marks) story(w, playerId, m); }
  talkMods.now?.picked(w, playerId, t, step, option === 'close' ? step.options.findIndex((x) => x[1] === 'close') : Number(option.slice(1)), !o?.[1], read);
  if (o?.[1]) return openStep(w, playerId, { ...d, step: o[1], marks: read ? [] : marks, read });
  const p = read && !isGroup(w) && storyOf(w, playerId).has('prolog_done') ? LEADS[t.id] : undefined; if (p) w.emit({ type: 'panel', playerId, panel: p });
  const i = o && d.then ? w.state.interactables.find((x) => x.id === d.then) : undefined, a = w.actor(playerId); if (i && i.state !== 2 && a && w.isAlive(a)) eventDef(i.data.event)?.use(w, i, a);
});

// ------------------------------------------------------------ Bewohner und Reisende
/** Öffnet das nächste ungeführte Gespräch, sonst eine Alltagszeile. */
export function openTalk(w: World, playerId: number, npcId: string, _i?: Interactable, /** nach dem Gespräch gleich das Angebot dieses Ereignisses */ then?: number): void {
  if (npcId === 'fire') return openVision(w, playerId);
  const n = npcById(npcId); if (!n) return;
  const t = nextTalk(w, playerId, n.talks); if (t) return begin(w, playerId, t, n.role, n.name, n.id, then); if (talkMods.now?.idle(w, playerId, n)) return;
  const line = turn(w, playerId, n.id, n.idle.filter((l) => open(w, playerId, l)));
  say(w, playerId, `idle_${n.id}`, { kind: 'talk', title: n.role, speaker: n.name, text: line.text, who: n.id, tone: line.tone ?? 'neutral' }, n.bye);
}
export function hasNews(w: World, playerId: number, npcId: string): boolean {
  const list = npcId === 'fire' ? VISIONS : npcById(npcId)?.talks; return !!list && !!nextTalk(w, playerId, list);
}
/** Feuer der Basis: nächste ungesehene Vision, sonst eine kurze Ruheszene. */
export function openVision(w: World, playerId: number): void {
  const t = nextTalk(w, playerId, VISIONS); if (t) return begin(w, playerId, t, t.title ?? VISION_TITLE);
  const text = turn(w, playerId, 'fire', REST.filter((l) => open(w, playerId, l))).text;
  if (isGroup(w) || !storyOf(w, playerId).has('prolog_done')) return say(w, playerId, 'rest', { kind: 'talk', title: VISION_TITLE, text }, 'Aufstehen.');
  showDialog(w, playerId, { id: dialogId(w, 'rest'), kind: 'talk', title: VISION_TITLE, text, options: [{ id: 'end', label: 'Aufstehen.' }, { id: 'film', label: 'Den Anfangsfilm ansehen.' }, { id: 'prolog', label: 'Noch einmal die alte Straße spielen.' }] }, 'story_begin');
}
/** Den Anfang noch einmal erleben; das übernimmt die Ablaufsteuerung (app/prolog.ts). */
DialogHandlers.add('story_begin', (w, playerId, option) => { if (option === 'film' || option === 'prolog') w.emit({ type: 'scene', playerId, scene: option }); });

// ------------------------------------------------------------ Fundstücke
/** Zeigt das nächste ungelesene Fundstück der Region. false = alles gelesen, ein bekanntes wird erneut gezeigt. */
export function readLore(w: World, playerId: number, region: RegionId): boolean {
  const list = loreOf(region), known = storyOf(w, playerId), fresh = list.find((l) => !known.has(`lore_${l.id}`)), l = fresh ?? turn(w, playerId, `lore_${region}`, list.length ? list : LORE);
  if (fresh) story(w, playerId, `lore_${l.id}`);
  say(w, playerId, `lore_${l.id}`, { kind: 'lore', title: l.title, speaker: fresh ? undefined : 'Schon gelesen', text: l.text }, fresh ? 'Einstecken.' : 'Zurücklegen.');
  return !!fresh;
}

// ------------------------------------------------------------ Ankunft und Ende
/** Steht mit diesem Spieler noch das Gespräch aus, auf das der Satz anspielt: beim ersten das Kennenlernen, sonst das zum selben Sieg? */
function reesaOwes(w: World, playerId: number, line: TalkLine): boolean {
  const talks = npcById('veyra')?.talks ?? [], known = storyOf(w, playerId), won = line.needs?.at(-1); return talks.some((t) => !known.has(t.id) && (won ? !!t.needs?.includes(won) && !t.later : t === talks[0]));
}
/** Hat dieser Auftrag einen eigenen Ankunftssatz, der auch beim zweiten Besuch des Gebiets neu ist? */
const byQuest = (own = ''): TalkLine | undefined => { const id = rootQuest(own); return sandsArrival[id] ?? seaArrival[id] ?? cellarArrival[id] ?? morningArrival[id]; };
export const ownArrival = (w: World): boolean => !!byQuest(w.state.spec.quest?.id);
/** Ein Satz beim Betreten der Region; ein Begleiter hat eigene Worte. Es zählt nur, was alle Spieler schon erlebt haben. */
export function arrivalLine(w: World, companion?: CompanionId): TalkLine | null {
  const players = w.players, fits = (l: TalkLine) => (l.needs ?? []).every((f) => players.length > 0 && players.every((p) => storyOf(w, p.id).has(f)));
  const hunt = pickOf(w.state.spec.quest?.id); if (hunt) return HUNT_ARRIVAL[hunt];
  const line = ARRIVAL[w.state.spec.regionId].filter(fits).at(-1), own = companion && COMPANION_LINES[companion]?.arrival[w.state.spec.regionId];
  const task = w.state.spec.quest; if (task?.chapter === 'doors') return doorsArrival[task.id] ?? null; const said = byQuest(task?.id); if (said) return said;
  // In der Zuflucht verweist der Satz auf Reesa: Er kommt, solange ihr Gespräch dazu noch aussteht, nicht bei jeder Heimkehr des Kapitels und nicht, wenn sie gleich selbst spricht
  if (line && w.state.spec.regionId === 'hub' && players.length && (w.mem.wake || !players.some((p) => reesaOwes(w, p.id, line)))) return null;
  return own && line === ARRIVAL[w.state.spec.regionId][0] ? own : line ?? null;
}
/** Nach dem Sieg über das Herz: beim ersten Mal das ganze Ende, später die kurze Fassung. */
export function endingFor(w: World, playerId: number): void {
  const t = storyOf(w, playerId).has(ENDING.id) ? ENDING_AGAIN : ENDING; begin(w, playerId, t, t.title!);
}
/** Die ersten Boote der Inseln sind da (sea/homecoming) */ export const tellHome = (w: World, playerId: number) => begin(w, playerId, HOMECOMING, HOMECOMING.title!);
/** Was ein Boss beim ersten Mal nach seinem Sieg noch zu erzählen hat */ const TRUTH: Partial<Record<string, TalkDef>> = { light_keeper: LIGHT_TRUTH, chain_father: CHAIN_TRUTH, fleet_captain: SEA_TRUTH, councilman: UNDER_TRUTH, house_steward: MORNING_TRUTH };
/** Hat der Boss dieses Gebiets nach dem Sieg noch etwas zu erzählen? Nesrin, Arnulf und Runa nur beim ersten Mal, Runa nur in ihrem Auftrag: Dort ist auch Swantje dabei. */
export const tellsAfter = (w: World, boss: string): boolean => boss === 'eclipse_heart' || (!!TRUTH[boss] && (boss !== 'fleet_captain' || w.state.spec.quest?.kind === 'boss') && w.players.some((p) => !storyOf(w, p.id).has(TRUTH[boss]!.id)));
export function sceneAfter(w: World, playerId: number): void { const { regionId } = w.state.spec, t = regionId === 'lightsands' ? LIGHT_TRUTH : regionId === 'skychain' ? CHAIN_TRUTH : regionId === 'mistsea' ? SEA_TRUTH : regionId === 'undercity' ? UNDER_TRUTH : regionId === 'morningland' ? MORNING_TRUTH : null; if (!t) return endingFor(w, playerId); if (!storyOf(w, playerId).has(t.id)) begin(w, playerId, t, t.title!); }
