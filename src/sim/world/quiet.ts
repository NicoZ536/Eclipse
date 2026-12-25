/**
 * Ruhe: Darf jetzt jemand dazukommen? Browser (vor der Übergabe) und Server (vor jedem Beitritt) fragen dieselbe Funktion.
 * Regeln in docs/ZUSAMMENSPIEL.md, Abschnitt „Dazukommen“.
 */
import type { Actor, RunState } from '../../contracts/sim';
import { SOCIAL } from '../../contracts/social';
import type { World } from '../World';
import { dist2 } from '../../core/math';
import { pendingDialogs } from './dialogs';
import { fightsOf, roomById } from './encounters';
import { QuestKinds } from './quests/registry';
import { beatBusy } from './quests/beats';

/** Worauf gewartet wird: Gegner in Sicht · verschlossene Tore · Boss · Pflichtdialog · jemand liegt am Boden */
export type Unrest = 'foes' | 'locked' | 'boss' | 'dialog' | 'fallen';
/** Nachzügler: so viele höchstens, so lange (s) ohne einen einzigen Treffer. Dieselbe Regel wie in encounters.ts, dort holt sie Verirrte ab 9 m heran; hier zählt sie auch für die, die näher feststecken. */
const STRAYS = 3, STILL = 18, EVERY = 0.5;
interface Calm { t: number; /** Zahl und Leben beim letzten Blick */ n: number; hp: number; next: number }

/** Niemand kommt mehr dazu: Der Boss ist gefallen oder der Lauf vorbei. */
export const joinClosed = (w: World) => w.state.run.phase !== 'active' || isDone(w.state.run);
/** Geschafft, auch wenn noch niemand durch das Portal ging: Wer jetzt geht oder die Verbindung verliert, hat gewonnen. Das Portal erscheint erst einige Sekunden nach dem Sieg. */
export const isWin = (run: Pick<RunState, 'bossDown' | 'quest' | 'hunted'> & { phase?: string }) => isDone(run) || (run.phase !== 'failed' && huntOnly(run));
/** Gebiet oder Auftrag geschafft */
const isDone = (run: Pick<RunState, 'bossDown' | 'quest'> & { phase?: string }) => run.phase === 'victory' || (run.phase !== 'failed' && (!!run.bossDown || !!run.quest?.complete));
/** Das Kettenglied ist geholt, der Boss des Gebiets steht noch: Die Jagd zählt als Sieg, das Gebiet nicht. In einem Kapitelauftrag zählt nur der Auftrag. */
export const huntOnly = (run: Pick<RunState, 'bossDown' | 'quest' | 'hunted'>) => !!run.hunted && !run.bossDown && !run.quest;

/** Um wen es geht: Stehende und Verbundene. Getrennte sind geschützt und stünden sonst ewig zwischen ihren Gegnern. */
function watchers(w: World): Actor[] { const up = w.players.filter((p) => !p.dead && !p.downed), here = up.filter((p) => !p.mem.absent); return here.length ? here : up; }
function foesInSight(w: World): Actor[] {
  const eyes = watchers(w), r = SOCIAL.quietRange; return w.state.actors.filter((a) => a.team === 'foes' && !a.dead && eyes.some((p) => dist2(a.x, a.z, p.x, p.z) < (r + a.radius) ** 2));
}
/** Was dem Beitritt gerade im Weg steht, null = Ruhe. */
export function unrest(w: World): Unrest | null {
  const boss = w.actor(w.state.run.bossId), waits = w.mem.hunt?.leg === 'wait'; if (boss && !boss.dead && !waits) return 'boss'; const quest = w.state.run.quest; if (quest && QuestKinds.find(quest.kind)?.finale?.(w)) return 'boss';
  if (quest && beatBusy(w)) return 'locked'; if (w.mem.door || w.mem.thaw) return 'locked'; // hinter einer vereisten Tür oder gerade dabei, hineinzugehen
  if (fightsOf(w).some((f) => !f.done && (f.locked || (!!f.lock && f.active)))) return 'locked';
  /* mitten in einem Kettenglied, auf der Verfolgung eines Hauptmanns, bis er im Versteck wartet */ if (w.mem.climb && w.mem.climb.phase !== 'walk') return 'locked'; if (w.state.run.hunt?.step === 'chase' && !waits) return 'boss';
  if (w.players.some((p) => p.downed && !p.dead)) return 'fallen'; if (pendingDialogs(w)) return 'dialog';
  const foes = foesInSight(w); if (foes.length && !strayed(w, foes)) return 'foes';
  // Zwischen zwei Wellen oder solange welche auf Platz warten, ist der Kampf nicht vorbei, auch wenn gerade niemand zu sehen ist.
  if (foes.length) return null; const eyes = watchers(w);
  return fightsOf(w).some((f) => { if (f.done || !f.active || !(f.waiting.length || f.wave < f.waves.length)) return false; const r = roomById(w, f.roomId); return !!r && eyes.some((p) => dist2(p.x, p.z, r.x, r.z) < (r.r + SOCIAL.quietRange) ** 2); }) ? 'foes' : null;
}
/** Jetzt darf jemand dazukommen. */
export const quiet = (w: World) => !joinClosed(w) && unrest(w) === null;

const strayed = (w: World, foes: Actor[]) => foes.length <= STRAYS && ((w.mem.calm as Calm | undefined)?.t ?? 0) >= STILL && foes.every((a) => a.mem.alert && !a.boss);
/** Misst, wie lange in Sichtweite nichts mehr geschieht. Schlafende Gegner zählen nie als verirrt: An ihnen kann man vorbeigehen. */
export function updateQuiet(w: World, dt: number) {
  const m = (w.mem.calm ??= { t: 0, n: 0, hp: 0, next: 0 }) as Calm; if ((m.next -= dt) > 0) return; m.next = EVERY;
  const foes = foesInSight(w), n = foes.length, hp = foes.reduce((v, a) => v + a.hp + a.shield, 0), hurt = w.players.some((p) => p.hp < ((p.mem.calmHp as number | undefined) ?? p.hp) - 0.5); for (const p of w.players) p.mem.calmHp = p.hp;
  m.t = !n || n > STRAYS || n !== m.n || hurt || Math.abs(hp - m.hp) > 0.5 || foes.some((a) => !a.mem.alert) ? 0 : m.t + EVERY; m.n = n; m.hp = hp;
}
