/**
 * Abläufe: Was an einem Ziel geschieht, bevor es dem Helden gehört (docs/MISSIONEN.md). Umsetzungen in data/quests/beats, je Ablauf eine Datei.
 *
 * Die Auftragsarten müssen fast nichts davon wissen: Dieses Modul stellt beim Kartenbau die Dinge auf, startet den Ablauf beim Betreten, lässt ihn laufen,
 * sperrt das Ziel, bis es nutzbar ist (`data.wait`), und führt die Auftragszeile. Eine Auftragsart fragt höchstens `beatAt(w, n)`:
 *  - null → sie besetzt den Raum selbst wie gewohnt (`guard`, kein Eintrag oder Ablauf fehlt),
 *  - sonst → keine eigenen Wachen; ist `phase` gleich 'done', gehört das Ziel den Helden.
 */
import { looksOf, type BeatLooks } from '../../../data/quests/beats/looks';
import type { Actor, Gate, Interactable, MapRoom, QuestSpec, QuestState } from '../../../contracts/sim';
import { questText, type BeatOpts } from '../../../data/chapters';
import { dist } from '../../../core/math';
import { Registry } from '../../registry';
import type { World } from '../../World';
import { fightIn, inRoom } from '../encounters';
import type { Stage } from '../gen/stage';
import { freeCompanion, order } from '../orders';
import { WAY, hold } from '../shared';
import type { QuestAim } from './registry';

export type { BeatOpts } from '../../../data/chapters';

/** Beim Kartenbau: der Ablauf an Ziel `n` und sein Raum */
export interface BeatPlan { id: string; n: number; /** Auftragsart */ kind?: string; opts: BeatOpts; looks: BeatLooks; room: { id: number; x: number; z: number; r: number }; /** wo die Helden hereinkommen, am Rand des Raums */ entry: { x: number; z: number }; /** Bühne des Ziels: (0, 0) ist das Ziel, vorn liegt die Raummitte */ s: Stage; hunt: boolean; /** Wüste: Fuß des Leuchtturms */ tower?: { x: number; z: number } }
/** Im Lauf */
export interface Beat {
  id: string; n: number; opts: BeatOpts; looks: BeatLooks; room: MapRoom;
  /** wartet auf die Helden · läuft · vorbei, das Ziel ist frei */ phase: 'wait' | 'run' | 'done'; /** Zeit seit Beginn, s */ t: number;
  /** Fortschritt als Zahl von 0 bis 90. Zieht als Einziges mit um, alles in `mem` beginnt drüben neu */ step: number;
  /** Jagd: Kennung der Beute, sonst 0. Der Ablauf stellt dann keine eigenen Wellen, sondern gestaltet nur das Gelände */ quarry: number;
  mem: Record<string, any>;
  /** nur im Aufstieg ohne Ende (climb/links): Trupps kommen aus einem eigenen Würfel mit dieser Zahl, dazu mehr Gegner und Eliten durch Lasten */ deal?: { n: number; crowd: number; chiefs: number };
}
export interface BeatDef {
  /** Kartenbau: Dinge aufstellen, am besten mit `beatThing` und `spots` */ place?(p: BeatPlan): void;
  /** Kartenbau: Tor auf dem Weg zum nächsten Ziel, das erst mit dem Ende des Ablaufs aufgeht. Fehlt ein eigener Weg nach vorn, entfällt es */ way?: Gate['look'] | ((p: Pick<BeatPlan, 'opts' | 'looks'>) => Gate['look'] | null);
  /** So weit vor dem Raum beginnt er schon (m, negativ = erst drinnen) */ near?: number;
  /** Meldung zu Beginn; `opts.call` geht vor */ call?: string;
  start(w: World, b: Beat): void;
  update?(w: World, b: Beat, dt: number): void;
  /** Das Ziel ist schon nutzbar, während der Ablauf noch läuft */ open?(w: World, b: Beat): boolean;
  /** Knopf am Ziel, wenn die Auftragsart selbst keinen hat (Siegel, Geleit). Benutzt es jemand, ist der Ablauf vorbei */ touch?: string;
  /** läuft nach dem Ende weiter bis zum Schluss des Auftrags, etwa für einen Verbündeten */ after?(w: World, b: Beat, dt: number): void;
  /** Zeile und Richtung; null = wie die Auftragsart */ aim?(w: World, b: Beat): QuestAim | null;
  /** Dinge des Ablaufs benutzen */ can?(w: World, b: Beat, i: Interactable, by: Actor): boolean; use?(w: World, b: Beat, i: Interactable, by: Actor): void;
  /** aufräumen; läuft genau einmal, auch wenn das Ziel schon früher erledigt war (`quiet`) */ end?(w: World, b: Beat, quiet: boolean): void;
  /** Umzug: `step` und `phase` stehen schon, jetzt den Rest danach ausrichten */ resume?(w: World, b: Beat): void;
  /** Währenddessen darf jemand dazukommen, solange keine Gegner in Sicht sind. Sonst wartet der Beitritt bis zum Ende */ calm?: boolean;
  /** Was ein kluger Begleiter gerade tun sollte: dorthin gehen, dort bleiben. null = wie immer */ help?(w: World, b: Beat, a: Actor): { x: number; z: number } | null;
}
export const QuestBeats = new Registry<BeatDef>('Ablauf');
export const addBeat = (id: string, d: BeatDef) => QuestBeats.add(id, d);

// ------------------------------------------------------------ Welcher Ablauf gilt?
/** Ablauf an Ziel `n`; undefined = die Auftragsart macht es selbst */
export function beatId(q: QuestSpec, n: number): string | undefined {
  if (q.kind === 'boss' || (q.kind === 'hold' && n > 1)) return undefined; // die letzte Stelle beim Halten ist selbst schon ein Ablauf
  const id = (q.beats ?? questText(q.id)?.beats)?.[n]; return id && id !== 'guard' && QuestBeats.find(id) ? id : undefined;
}
/** Angaben des Auftrags zu diesem Ziel. Sie gelten nur für den Ablauf, für den sie geschrieben sind: Prüfungen setzen andere ein */
export function optsOf(q: QuestSpec, n: number): BeatOpts { const t = questText(q.id); return !q.beats || q.beats[n] === t?.beats?.[n] ? t?.acts?.[n] ?? {} : {}; }
const memo = (w: World): (Beat | null)[] => w.mem.beats ?? [];
/** Der Ablauf an Ziel `n` oder null, wenn die Auftragsart den Raum selbst besetzt */
export const beatAt = (w: World, n: number): Beat | null => memo(w)[n] ?? null;
/** Ist Ziel `n` frei? Ohne Ablauf immer. */
export const beatOver = (w: World, n: number): boolean => { const b = beatAt(w, n); return !b || b.phase === 'done'; };
/** Gehört dieser Raum einem Ablauf? Dann setzt die Regie dort niemanden hin. */
export const beatRoom = (w: World, roomId: number): Beat | undefined => memo(w).find((b) => b?.room.id === roomId) ?? undefined;
/** Der laufende Ablauf, in dessen Raum gerade jemand steht */
export const beatHere = (w: World): Beat | undefined => memo(w).find((b): b is Beat => b?.phase === 'run' && (w.mem.here === b.room.id || w.players.some((p) => inRoom(b.room, p, Math.max(1, defOf(b).near ?? 0)))));

// ------------------------------------------------------------ Lauf
const questOf = (w: World): QuestState => w.state.run.quest!;
/** Ding eines Ablaufs nach seiner Aufgabe */
export const thingsOf = (w: World, b: Beat, role?: string): Interactable[] => w.state.interactables.filter((i) => i.kind === 'beat' && i.data.beat === b.n && (role === undefined || i.data.role === role));
/** Das Ziel, um das es geht; bei der Jagd gibt es keins */
export const targetOf = (w: World, b: Beat): Interactable | undefined => w.state.interactables.find((i) => i.kind === 'quest' && i.data.n === b.n);
const defOf = (b: Beat) => QuestBeats.get(b.id);

/** Nach dem Aufbau des Auftrags: die Abläufe dieser Karte */
export function initBeats(w: World) {
  const q = questOf(w), rooms = q.kind === 'boss' ? [] : w.map.rooms, looks = looksOf(w.state.spec.regionId);
  w.mem.beats = q.marks.map((_, n): Beat | null => { const id = beatId(q, n), room = rooms.find((r) => r.tags.includes(`mark:${n}`)); return id && room ? { id, n, opts: optsOf(q, n), looks, room, phase: 'wait', t: 0, step: 0, quarry: 0, mem: {} } : null; });
  settleBeats(w);
}
/** Kein Ziel mehr offen? Die Dunkle Stunde gilt schon nach dem ersten Riss als erfüllt; wer bleibt, findet an den übrigen ihre Abläufe vor */
const closed = (q: QuestState): boolean => q.complete && (q.kind !== 'dark' || q.done >= q.need);
/** Ziele, die schon erledigt sind (frühere Versuche, Umzug), brauchen keinen Ablauf mehr. */
function settleBeats(w: World) { const q = questOf(w); for (const b of memo(w)) { if (!b) continue; if (b.phase !== 'done' && (closed(q) || q.marks[b.n]?.done)) endBeat(w, b, true); const t = targetOf(w, b); if (t) lockTarget(w, b, t); } }
/** Steht an diesem Ziel die Beute? Dann gestaltet der Ablauf nur das Gelände und beginnt mit ihr. Bei einem Hauptmann liegt am ersten Ziel nur eine Spur */
export const preyAt = (kind: string, n: number): boolean => kind === 'hunt' || (kind === 'captain' && n > 0);
/** Auftragsarten, deren Ziel von sich aus niemand benutzt */ const TOUCHED = new Set<string>(['seals', 'escort', 'light', 'bell', 'dawn']);
/** Beginnt den Ablauf; `quarry` = Beute einer Jagd */
export function startBeat(w: World, b: Beat, quarry = 0) {
  if (b.phase !== 'wait') return; b.phase = 'run'; b.t = 0; b.quarry = quarry; b.mem = {}; (w.mem.spawned ??= {})[b.room.id] = true; const d = defOf(b), text = b.opts.call ?? d.call;
  if (text && !quarry) for (const p of w.players) w.toast(p.id, text, 'info'); d.start(w, b);
  const t = d.touch && !quarry ? targetOf(w, b) : undefined; if (t && TOUCHED.has(questOf(w).kind)) Object.assign(t, { prompt: b.opts.prompt ?? d.touch, hold: 1.2, state: 0 }).data.touch = true;
}
/** Schließt ihn ab: Weg frei, Ziel frei. `quiet` = ohne Meldung, das Ziel war schon erledigt. */
export function endBeat(w: World, b: Beat, quiet = false) {
  if (b.phase === 'done') return; const seal = targetOf(w, b); if (seal?.data.touch) { delete seal.data.touch; seal.prompt = ''; seal.progress = 0; } const ran = b.phase === 'run'; b.phase = 'done'; defOf(b).end?.(w, b, quiet);
  for (const i of thingsOf(w, b)) { if (i.data.role === 'way') openWay(w, i); i.state = 2; i.prompt = ''; i.progress = 0; }
  const run = w.state.run; if (!quiet && ran && !fightIn(w, b.room.id) && !run.cleared.includes(b.room.id)) run.cleared.push(b.room.id);
  if (!quiet && b.opts.done) for (const p of w.players) w.toast(p.id, b.opts.done, 'good'); const t = targetOf(w, b); if (t) lockTarget(w, b, t);
}
/** Öffnet das Tor nach vorn */
export function openWay(w: World, i: Interactable) { const g = w.state.gates.find((o) => o.id === i.data.gate); if (g) hold(w, g, WAY, false); }
export const targetOpen = (w: World, b: Beat): boolean => b.phase === 'done' || (b.phase === 'run' && !!defOf(b).open?.(w, b));
function lockTarget(w: World, b: Beat, t: Interactable) { const wait = !targetOpen(w, b); if (!!t.data.wait !== wait) { if (wait) t.data.wait = true; else delete t.data.wait; } }

/** Vor der Auftragsart: Abläufe beginnen, weiterführen und beenden */
export function updateBeats(w: World, dt: number) {
  const q = questOf(w); for (const b of memo(w)) {
    if (!b) continue; if (b.phase === 'done') { defOf(b).after?.(w, b, dt); continue; } if (closed(q) || q.marks[b.n]?.done) { endBeat(w, b, true); continue; }
    if (b.phase === 'wait') { fromBehind(w, b); if (!preyAt(q.kind, b.n) && w.players.some((p) => w.isAlive(p) && inRoom(b.room, p, defOf(b).near ?? -1))) startBeat(w, b); continue; }
    tickBeat(w, b, dt);
  }
}
/** Ein Takt eines laufenden Ablaufs. Allein packt der Begleiter mit an, in Gruppen teilen sich die Spieler die Aufgaben. */
export function tickBeat(w: World, b: Beat, dt: number) {
  b.t += dt; const d = defOf(b); d.update?.(w, b, dt); if (b.phase === 'done' || !d.help) return;
  const c = w.players.length < 2 ? freeCompanion(w) : undefined, to = c && inRoom(b.room, c, 6) ? d.help(w, b, c) : null; if (c && to) order(c, to.x, to.z);
}
/** Auf Rundkarten kommt man auch von der anderen Seite an die Sperre: Wer schon an einem späteren Ziel war oder dahintersteht, findet sie offen. Niemand muss umkehren. */
function fromBehind(w: World, b: Beat) { const past = memo(w).some((o) => !!o && o.n > b.n && w.state.run.discovered.includes(o.room.id)); for (const i of thingsOf(w, b, 'way')) if (past || w.players.some((p) => w.isAlive(p) && dist(p.x, p.z, i.x, i.z) < 4 && dist(p.x, p.z, b.room.x, b.room.z) > dist(i.x, i.z, b.room.x, b.room.z) + 0.3)) openWay(w, i); }
/** Nach der Auftragsart: Ziele bleiben gesperrt, bis ihr Ablauf sie freigibt */
export function lockTargets(w: World) { for (const b of memo(w)) if (b) { const t = targetOf(w, b); if (t) lockTarget(w, b, t); } }
/** Darf dieses Ziel gerade benutzt werden? null = kein Ablauf, es gilt die übliche Regel */
export function targetGate(w: World, i: Interactable): boolean | null { const b = beatAt(w, i.data.n); return b && b.phase !== 'done' ? targetOpen(w, b) : null; }
/** Ziele ohne eigenen Knopf, die ein Ablauf benutzbar macht */ export function touchTarget(w: World, i: Interactable) { const b = beatAt(w, i.data.n); if (b?.phase === 'run') endBeat(w, b); }
export function beatCan(w: World, i: Interactable, by: Actor): boolean { const b = beatAt(w, i.data.beat), d = b && defOf(b); return !!d?.use && b!.phase === 'run' && i.state !== 2 && (d.can?.(w, b!, i, by) ?? true); }
export function beatUse(w: World, i: Interactable, by: Actor) { const b = beatAt(w, i.data.beat); if (b) defOf(b).use?.(w, b, i, by); }
/** Was der laufende Ablauf in der Auftragszeile sagt */
export function beatAim(w: World): QuestAim | null { const b = beatHere(w); if (b && targetOf(w, b)?.state === 1) return null; /* Die Last wird schon getragen: Jetzt führt die Bergung zum Wagen */ const a = b && defOf(b).aim?.(w, b); return a ? { ...a, own: true } : null; }
/** Läuft hier etwas, in das niemand hineinplatzen sollte? (world/quiet.ts) */
export const beatBusy = (w: World): boolean => memo(w).some((b) => b?.phase === 'run' && !defOf(b).calm && w.players.some((p) => w.isAlive(p) && inRoom(b.room, p, 8)));

// ------------------------------------------------------------ Umzug
/** Stand je Ziel: 0 = nicht begonnen, 1 bis 91 = läuft mit `step`, 99 = vorbei */
export const giveBeats = (w: World): number[] | undefined => { const l = memo(w).map((b) => (!b || b.phase === 'wait' ? (b?.step ? b.step + 1 : 0) : b.phase === 'done' ? 99 : Math.min(90, Math.max(0, Math.round(b.step))) + 1)); return l.some((v) => v) ? l : undefined; };
/** Server: glaubt nur Zahlen für besuchte Räume. Ein laufender Ablauf beginnt beim nächsten Schritt von vorn, behält aber `step`. */
export function resumeBeats(w: World, raw: unknown, seen: (roomId: number) => boolean) {
  settleBeats(w); if (!Array.isArray(raw)) return;
  for (const b of memo(w)) { const v = b && raw[b.n]; if (!b || !Number.isInteger(v) || v < 1 || !seen(b.room.id) || (b.phase === 'done' && v !== 99)) continue; if (v === 99) { endBeat(w, b, true); w.mem.spawned[b.room.id] = true; defOf(b).resume?.(w, b); } else if (v <= 91) { b.step = v - 1; defOf(b).resume?.(w, b); } }
  settleBeats(w);
}
