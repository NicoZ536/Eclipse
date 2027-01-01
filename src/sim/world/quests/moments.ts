/**
 * Höhepunkte: Was es nur in einem einzigen Auftrag gibt (docs/MISSIONEN.md, Regel 6). Umsetzungen in data/quests/moments, je Gebiet eine Datei.
 * Sie laufen neben Auftragsart und Abläufen her und entscheiden nichts: Fällt einer aus, lässt sich der Auftrag trotzdem zu Ende spielen.
 * `mem` zieht nicht mit um. Was vor einem Umzug oder früheren Versuch erledigt war, löst nichts mehr aus.
 */
import { rootQuest } from '../../../data/chapters';
import type { World } from '../../World';
import { Registry } from '../../registry';

export interface MomentMem { /** Ziele, die beim ersten Blick schon erledigt waren oder schon gemeldet sind */ seen: boolean[]; /** Zeit seit Beginn, s */ t: number; over: boolean; [k: string]: any }
export interface MomentDef {
  /** Ziel `n` ist gerade erledigt worden */ mark?(w: World, n: number, m: MomentMem): void;
  /** jeden Takt, solange der Auftrag läuft */ tick?(w: World, dt: number, m: MomentMem): void;
  /** jeden Takt bis zur Heimkehr, auch nach dem Erfolg */ always?(w: World, dt: number, m: MomentMem): void;
  /** einmal, sobald der Auftrag erfüllt ist */ won?(w: World, m: MomentMem): void;
}
export const Moments = new Registry<MomentDef>('Höhepunkt');
/** Kurzform: wartet auf eine Lage, geschieht genau einmal und kann danach noch eine Weile laufen */
export interface Moment { /** Lage, auf die er wartet */ when(w: World): boolean; run(w: World): void; /** danach, bis `for` Sekunden um sind; t = Zeit seit Beginn */ tick?(w: World, t: number, dt: number): void; for?: number }
export const addScene = (quest: string, d: Moment) => Scenes.add(quest, d);
const Scenes = new Registry<Moment>('Höhepunkt');
function updateScene(w: World, d: Moment, dt: number) {
  const m: { /** -1 = wartet */ t: number; look: number } = (w.mem.scene ??= { t: -1, look: 0 });
  if (m.t < 0) { if ((m.look -= dt) > 0) return; m.look = 0.2; if (!w.players.some((p) => w.isAlive(p)) /* Liegt der Held gerade am Boden, wartet die Szene, bis ihm jemand aufhilft: Viele brauchen jemanden, um den herum sie spielen */ || !d.when(w)) return; m.t = 0; d.run(w); return; }
  if (d.tick && m.t < (d.for ?? 0)) { m.t += dt; d.tick(w, m.t, dt); }
}
/** Läuft jeden Takt, in jedem Lauf und auch nach dem Sieg: Schlussszene und Rastplatz im Land im Morgen. Lädt mit den Höhepunkten, damit der Titel klein bleibt. */
const Steps: ((w: World, dt: number) => void)[] = [];
export const addStep = (f: (w: World, dt: number) => void) => { Steps.push(f); };
export const updateSteps = (w: World, dt: number) => { for (const f of Steps) f(w, dt); };
export const addMoment = (quest: string, d: MomentDef) => Moments.add(quest, d);

export function updateMoments(w: World, dt: number) {
  const q = w.state.run.quest; if (!q) return; const scene = Scenes.find(rootQuest(q.id)); if (scene && !(q.complete && q.done >= q.need)) updateScene(w, scene, dt);
  const d = Moments.find(rootQuest(q.id)); if (!d) return;
  const m: MomentMem = (w.mem.moment ??= { seen: q.marks.map((k) => k.done), t: 0, over: q.complete }); m.t += dt;
  q.marks.forEach((k, n) => { if (k.done && !m.seen[n]) { m.seen[n] = true; d.mark?.(w, n, m); } });
  d.always?.(w, dt, m); if (m.over) return; if (q.complete) { m.over = true; d.won?.(w, m); return; } d.tick?.(w, dt, m);
}
