/**
 * Gemeinsam weiter: Zu mehreren beginnen verschlossene Kämpfe, Boss und Heimkehr erst, wenn alle da sind, die da sein können, und niemand mehr einen Segen wählt.
 * Beides hat eine Frist, danach geht es weiter und Nachzügler werden wie immer geholt. Allein ändert sich nichts.
 */
import { TICK, type Actor, type RunState } from '../../contracts/sim';
import type { World } from '../World';
import { dist } from '../../core/math';
import { choosing } from './dialogs';

/** Frist fürs Dasein und fürs Wählen (s); so lange gilt ein Treffpunkt noch, wenn kurz niemand dort steht */ export const MEET = 25, CHOOSE = 45, LINGER = 1.5;
/** So weit neben dem Rand eines Raums zählt man noch als da; Umkreis des Portals */ const NEAR = 5, PORTAL = 9;
/** Aufträge gegen die Uhr oder mit jemandem, der nicht wartet */ const RUSH = new Set<string>(['dark', 'escort', 'pilot']);
interface Meet { key: string; x: number; z: number; r: number; /** s, seit der Erste da ist */ t: number; /** s, seit niemand mehr fragte */ idle: number; here: number[]; missing: number[]; /** Was danach geschieht; sonst fragt der Ort selbst in jedem Schritt */ run?: () => void }
interface Spot { x: number; z: number; r: number }

/** Auf wen gewartet wird: Wer liegt, tot oder getrennt ist, zählt nicht; auch nicht, wer eben erst dazukommt. Wer mit aufgebrochen ist und noch lädt (`coming`), zählt. */
export const crewOf = (w: World): Actor[] => w.players.filter((p) => w.isAlive(p) && (!p.mem.absent || p.mem.coming) && !w.has(p, 'aboard'));
const meets = (w: World): Meet[] => (w.mem.meets ??= []);
/** Läuft etwas, das nicht wartet? */
function rushed(w: World) { const { quest, hunt } = w.state.run; return (!!quest && !quest.complete && (RUSH.has(quest.kind) || w.mem.chase !== undefined)) || hunt?.step === 'chase'; }

function check(w: World, m: Meet, all: Actor[]): boolean {
  m.idle = 0; m.t += TICK; m.here = []; m.missing = []; for (const p of all) (dist(p.x, p.z, m.x, m.z) < m.r ? m.here : m.missing).push(p.id);
  return (!m.missing.length || m.t >= MEET) && (!choosers(w).length || m.t >= CHOOSE);
}
/** Darf es an diesem Ort losgehen? In jedem Schritt zu fragen, solange jemand dort steht. */
export function gathered(w: World, room: Spot & { id: number }): boolean {
  if (w.players.length < 2) return true; const all = crewOf(w); if (all.length < 2 || rushed(w)) return true;
  const l = meets(w), key = `r${room.id}`; let m = l.find((o) => o.key === key); if (!m) l.push((m = { key, x: room.x, z: room.z, r: room.r + NEAR, t: 0, idle: 0, here: [], missing: [] }));
  if (!check(w, m, all)) return false; w.mem.meets = l.filter((o) => o !== m); return true;
}
/** Für etwas, das jemand auslöst: sofort, wenn alle da sind, sonst sobald sie es sind. Geht am Portal jeder wieder weg (`leave`), ist es abgesagt. */
export function whenTogether(w: World, key: string, at: Spot, run: () => void) {
  const all = crewOf(w); if (w.players.length < 2 || all.length < 2) return run(); const l = meets(w); if (l.some((o) => o.key === key)) return;
  const m: Meet = { key, x: at.x, z: at.z, r: at.r + NEAR, t: 0, idle: 0, here: [], missing: [], run }; if (check(w, m, all)) return run(); l.push(m);
}
/** Heimkehr oder Gang: Umkreis des Portals */ export const goHome = (w: World, key: string, at: { x: number; z: number }, run: () => void) => whenTogether(w, `home_${key}`, { x: at.x, z: at.z, r: PORTAL - NEAR }, run);

/** Wer gerade einen Pflichtdialog offen hat, höchstens `CHOOSE` Sekunden am Stück */
function choosers(w: World): { id: number; boon: boolean }[] { const l = w.mem.choosing as { id: number; boon: boolean }[] | undefined; return l && (w.mem.chooseT as number) < CHOOSE ? l : []; }
/** Solange jemand wählt, weckt niemand schlafende Wachen und kein Hinterhalt springt auf. Wer sie selbst angreift, hat den Kampf gewollt. */
export const hushed = (w: World): boolean => w.players.length > 1 && choosers(w).length > 0 && !rushed(w);

/** Am Anfang jedes Schritts der Regie: wer wählt. Er ist geschützt, solange er dabei nichts anderes tut. */
export function updateChoosing(w: World, dt: number) {
  if (w.players.length < 2) { if (w.mem.choosing) { w.mem.choosing = undefined; tell(w, 'choosing', null); tell(w, 'wait', null); w.mem.meets = []; } return; }
  const all = w.players.filter((p) => !p.mem.absent && !p.dead), l = all.length > 1 ? choosing(w, all) : []; w.mem.chooseT = l.length ? ((w.mem.chooseT as number | undefined) ?? 0) + dt : 0; w.mem.choosing = l; tell(w, 'choosing', l.length ? l : null);
  if (w.state.tick % 15 === 0) for (const { id } of l) { const p = w.actor(id)!, i = w.inputs.get(id); if (w.isAlive(p) && !(i && (i.buttons || i.mx || i.mz))) w.status(p, 'invulnerable', 0.6); }
}
/** Am Ende jedes Schritts: Ausgelöstes nachholen, verlassene Treffpunkte streichen, Anzeige füllen. */
export function updateMeets(w: World, dt: number) {
  const l = w.mem.meets as Meet[] | undefined; if (!l || w.players.length < 2) return; const all = crewOf(w);
  for (const m of [...l]) {
    if (m.run) { const go = check(w, m, all); if (m.key.startsWith('home_') && !m.here.length) { drop(w, m); continue; } if (go) { drop(w, m); m.run(); continue; } }
    else if ((m.idle += dt) > LINGER) drop(w, m);
  }
  const m = meets(w).find((o) => o.missing.length); tell(w, 'wait', m ? { x: m.x, z: m.z, here: m.here, missing: m.missing, left: Math.max(1, Math.ceil(MEET - m.t)) } : null);
}
const drop = (w: World, m: Meet) => { w.mem.meets = meets(w).filter((o) => o !== m); };
/** Schreibt nur Neues; `null` statt Löschen, weil die Leitung nur Gesetztes überträgt. Allein entsteht das Feld nie. */
function tell<K extends 'wait' | 'choosing'>(w: World, k: K, v: RunState[K] | null) { const run = w.state.run; if (v === null && !run[k]) return; if (JSON.stringify(run[k]) !== JSON.stringify(v)) run[k] = v as RunState[K]; }
