/**
 * Dialoge je Spieler nacheinander. Die Oberfläche zeigt genau einen Dialog; ohne Reihe ginge der verdrängte verloren.
 * Belohnungen und Erzählmomente (`must`) warten nach einem Kampf, bis der letzte Gegner sichtbar gefallen ist, und bleiben, bis sie beantwortet sind. Angeklicktes ersetzt anderes Angeklicktes.
 */
import type { Actor, DialogSpec } from '../../contracts/sim';
import type { World } from '../World';
import { presentPlayers } from '../party';

interface Item { spec: DialogSpec; handler: string; data: unknown; must: boolean; /** frühestens zu dieser Weltzeit zeigen */ at: number }
interface Line { open: (Item & { since: number }) | null; queue: Item[] }
/** Nach dieser Zeit ohne Antwort gilt ein Pflichtdialog als geschlossen (Spieler abwesend). */
const PATIENCE = 180, /** … und so früh, wenn noch jemand mitspielt: Bis dahin kann niemand heimkehren und niemand dazukommen */ WAITED = 45;
/** So lange nach dem letzten gefallenen Gegner bleibt das Bild frei: Man soll ihn stürzen und zerfallen sehen, bevor sich ein Fenster davorschiebt (s) */
export const AFTERMATH = 1.8;
const clearAt = (w: World): number => { let last = Infinity; for (const a of w.state.actors) if (a.dead && a.team === 'foes' && !a.ownerId) last = Math.min(last, a.deadT); return w.state.time + Math.max(0, AFTERMATH - last); };
const lineOf = (w: World, playerId: number): Line => ((w.mem.dialogLines ??= {}) as Record<number, Line>)[playerId] ??= { open: null, queue: [] };
const answered = (w: World, playerId: number, id: string) => !w.mem.dialogs?.[`${playerId}:${id}`];
const send = (w: World, playerId: number, l: Line, i: Item) => { l.open = { ...i, since: w.state.time }; w.openDialog(playerId, i.spec, i.handler, i.data); };

/** Offener, noch nicht beantworteter Dialog; ändert nichts */ export const openOf = (w: World, playerId: number): { handler: string; data: unknown } | null => { const o = (w.mem.dialogLines as Record<number, Line> | undefined)?.[playerId]?.open; return o && !answered(w, playerId, o.spec.id) ? o : null; };
export function showDialog(w: World, playerId: number, spec: DialogSpec, handler: string, data: unknown = {}, must = false) {
  const l = lineOf(w, playerId), i: Item = { spec, handler, data, must, at: must ? clearAt(w) : 0 }; if (l.open && answered(w, playerId, l.open.spec.id)) l.open = null;
  if (i.at > w.state.time || l.open && (must || l.open.must)) { l.queue.push(i); return; }
  if (l.open) { delete w.mem.dialogs[`${playerId}:${l.open.spec.id}`]; w.emit({ type: 'dialogClose', playerId, id: l.open.spec.id }); }
  send(w, playerId, l, i);
}
/** Reicht den nächsten Dialog nach, sobald der vorige beantwortet ist. */
export function updateDialogs(w: World) {
  const here = presentPlayers(w), many = here.length > 1; if (w.players.length > 1 && w.state.tick % 15 === 0) nameWaiting(w, here);
  for (const p of w.players) {
    const l = w.mem.dialogLines?.[p.id] as Line | undefined; if (!l) continue;
    // Zu mehreren geht der Kampf weiter: Wer beim Reden zu Boden geht, muss sehen, was mit ihm geschieht
    if ((p.downed || p.dead) && l.open && !l.open.must && !answered(w, p.id, l.open.spec.id)) { delete w.mem.dialogs[`${p.id}:${l.open.spec.id}`]; w.emit({ type: 'dialogClose', playerId: p.id, id: l.open.spec.id }); l.open = null; }
    const slow = many && !p.mem.absent && !p.dead; if (l.open?.must && w.state.time - l.open.since > (slow ? WAITED : PATIENCE)) {
      if (slow) w.toast(p.id, l.open.spec.kind === 'boon' ? 'Die anderen warten. Du bekommst den ersten Segen.' : 'Die anderen warten. Es geht weiter.', 'info'); w.command(p.id, { cmd: 'dialog', dialogId: l.open.spec.id, option: 'close' });
    }
    if (l.open && answered(w, p.id, l.open.spec.id)) l.open = null; if (!l.open && l.queue.length && l.queue[0]!.at <= w.state.time) send(w, p.id, l, l.queue.shift()!);
  }
}
/** So heißt er für die anderen: Zu mehreren kennt man sich unter dem Kontonamen, den der Server mitgibt. */
export const calledName = (p: Actor): string => (p.mem.called as string | undefined) || p.name;
/** Offenen Dialog erneut senden, z. B. nach einer Wiederverbindung. */
export function resendDialog(w: World, playerId: number) { const l = w.mem.dialogLines?.[playerId] as Line | undefined; if (l?.open && !answered(w, playerId, l.open.spec.id)) w.emit({ type: 'dialog', playerId, dialog: l.open.spec }); }
/** Liest oder wählt dieser Spieler noch? Ein Getrennter hält niemanden auf. */
const busy = (w: World, p: Actor) => { if (p.mem.absent) return false; const l = w.mem.dialogLines?.[p.id] as Line | undefined; return !!l && (l.queue.some((i) => i.must) || (!!l.open?.must && !answered(w, p.id, l.open.spec.id))); };
/** Wer davon noch wählt (Segen) oder liest */
export const choosing = (w: World, l: Actor[]) => l.filter((p) => busy(w, p)).map((p) => { const q = w.mem.dialogLines[p.id] as Line; return { id: p.id, boon: (q.open ?? q.queue[0])?.spec.kind === 'boon' }; });
/** Wartet irgendein Spieler noch auf einen Pflichtdialog? */
export const pendingDialogs = (w: World) => presentPlayers(w).some((p) => busy(w, p));
/** Das Portal sagt, auf wen es wartet, statt stumm zu bleiben. Ist es selbst noch gesperrt (leere Aufschrift, etwa beim Halten), redet ihm niemand hinein. */
function nameWaiting(w: World, here: Actor[]) {
  const l = here.filter((p) => busy(w, p)).map(calledName); for (const i of w.state.interactables) {
    if (i.kind !== 'exit_portal' || i.state !== 0) continue; const was = i.data.waits as string | undefined;
    if (l.length && (was || i.prompt)) { i.data.waits = was ?? i.prompt; i.prompt = `Warte auf ${l.join(' und ')}`; } else if (was) { i.prompt = was; delete i.data.waits; }
  }
}
