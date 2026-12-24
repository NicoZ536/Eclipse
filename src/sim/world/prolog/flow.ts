/** Werkzeug der ersten Mission: Zustand, Orte in Straßenmaßen, Gegner, Zurufe und Sperren. Die Schritte stehen in steps.ts. */
import { exact as Math } from '../../../core/exact';
import type { Actor, PrologState } from '../../../contracts/sim';
import type { World } from '../../World';
import type { TalkLine } from '../../../data/story/types';
import { FOES, type FoeId } from '../../../data/prolog/foes';
import { prologLines, type LineId } from '../../../data/prolog/lines';
import { dist } from '../../../core/math';
import { at, barIndex, type BarId } from '../gen/prolog_sites';
import { moveTo } from '../rescue';

/** Was der Spieler gerade gebrauchen könnte; die Namen sind die Hinweise der Oberfläche. */
export type Lesson = 'move' | 'attack' | 'heavy' | 'dodge' | 'block' | 'abilities' | 'potion' | 'interact' | 'revive' | 'ultimate' | 'inventory' | 'map' | 'target';
export interface Flow {
  /** laufender Schritt */ i: number; /** Zeit im Schritt */ t: number; /** Zeit seit dem Auslöser */ on: number; /** eigener Speicher des Schritts */ s: Record<string, any>;
  /** Anläufe je Schritt: Beim zweiten sind die Gegner schwächer */ tries: Record<string, number>; rest: number; foes: number[];
  /** gekonnte Handlungen: wie oft */ did: Partial<Record<Lesson, number>>; /** gleiche Lage ohne Fortschritt, s */ need: Lesson | null; idle: number; shown: number;
  lines: { t: number; actorId: number; line: TalkLine }[]; /** frühester nächster Zuruf */ free: number; said: Record<string, true>;
  /** Zeit seit dem Sturz */ down: number; quiet: number; hpSum: number; potions: number; weapon: string; /** schon einmal geschafft: keine zweite Belohnung */ again: boolean; over: boolean;
}
export interface Ctx { w: World; f: Flow; dt: number; p: Actor; mate: Actor | null; /** Ort des Spielers in Straßenmaßen */ u: number; v: number }

const O = 196, D = Math.SQRT1_2;
/** Welt -> Straßenmaß (Umkehrung von `at`) */
export const roadOf = (x: number, z: number) => ({ u: (2 * O - x - z) * D, v: (x - z) * D });
export const flowOf = (w: World) => w.mem.prolog as Flow;
export const view = (w: World): PrologState => (w.state.run.prolog ??= { step: 'road', rest: 0, hint: null, dark: false });
export const newFlow = (): Flow => ({ i: 0, t: 0, on: -1, s: {}, tries: {}, rest: 0, foes: [], did: {}, need: null, idle: 0, shown: 0, lines: [], free: 0, said: {}, down: 0, quiet: 0, hpSum: 0, potions: -1, weapon: '', again: false, over: false });

// ---------------------------------------------------------------- Sperren
export function bar(w: World, id: BarId, closed: boolean) {
  const g = w.state.gates[barIndex(id)]!; if (g.closed === closed) return; g.closed = closed; if (g.look !== 'hidden') w.emit({ type: 'gate', gateId: g.id, closed });
}
export const isShut = (w: World, id: BarId) => w.state.gates[barIndex(id)]!.closed;

// ---------------------------------------------------------------- Gegner
/** Je Anlauf ein Fünftel schwächer, höchstens auf die Hälfte */
const ease = (n: number) => Math.max(0.5, 1 - 0.2 * n);
export function spawn(c: Ctx, id: FoeId, u: number, v: number, o: { calm?: boolean; k?: number } = {}): Actor {
  const { w, f } = c, d = FOES[id], q = at(u, v), k = ease(f.tries[f.s.id] ?? 0), a = w.spawnEnemy(d.def, q.x, q.z, { level: 1, look: o.calm ? 'none' : 'emerge' });
  a.name = d.name; a.scale *= d.scale ?? 1; a.radius *= Math.sqrt(d.scale ?? 1); a.stats.maxHp = Math.round(d.hp * k * (o.k ?? 1)); a.hp = a.stats.maxHp; a.stats.power = d.power * (0.5 + k / 2);
  if (d.poise) a.maxPoise = a.poise = d.poise; if (d.speed) a.stats.moveSpeed = d.speed; if (d.brain) a.mem.brain = d.brain; a.mem.alert = !o.calm; a.mem.homeX = a.x; a.mem.homeZ = a.z; a.mem.prolog = id;
  a.facing = a.pf = Math.atan2(c.p.x - a.x, c.p.z - a.z); f.foes.push(a.id); return a;
}
export const alive = (c: Ctx): Actor[] => c.f.foes.map((id) => c.w.actor(id)).filter((a): a is Actor => !!a && !a.dead);
export const wake = (c: Ctx) => { for (const a of alive(c)) a.mem.alert = true; };
/** Räumt den Kampf ab: für einen neuen Anlauf */
export function clearFoes(c: Ctx) {
  const { w, f } = c; for (const a of [...w.state.actors]) if (a.team === 'foes') w.removeActor(a.id); f.foes = [];
  w.state.zones = w.state.zones.filter((q) => q.team !== 'foes'); w.state.projectiles = w.state.projectiles.filter((q) => q.team !== 'foes');
}
/** Niemand läuft einem versprengten Gegner hinterher: Nach langer Stille kommen Ferne näher. */
export function fetchStrays(c: Ctx, still = true) {
  const { w, f, p, dt } = c, list = alive(c); if (!list.length) { f.quiet = 0; return; } const sum = list.reduce((n, a) => n + a.hp, 0) + p.hp; f.quiet = Math.abs(sum - f.hpSum) > 0.01 ? 0 : f.quiet + dt; f.hpSum = sum;
  if (!still || f.quiet < 14) return; f.quiet = 6; for (const a of list) if (dist(a.x, a.z, p.x, p.z) > 5) { const an = Math.atan2(a.x - p.x, a.z - p.z), q = w.freeSpot(p.x + Math.sin(an) * 4.5, p.z + Math.cos(an) * 4.5, a.radius, p); moveTo(w, a, q, 'portal_pull'); a.mem.alert = true; }
}

// ---------------------------------------------------------------- Worte
/** Mindestabstand zweier Zurufe, damit jeder gelesen werden kann */ const GAP = 3.4;
export function speak(c: Ctx, actorId: number, line: TalkLine, delay = 0) { c.f.lines.push({ t: delay, actorId, line }); }
/** So lange (s) darf ein Zuruf hinter anderen warten, danach passt er nicht mehr zur Lage */ const LATE = 7;
/** Zuruf des Gefährten, je Anlauf höchstens einmal */
export function say(c: Ctx, id: LineId, delay = 0) { if (c.f.said[id] || !c.mate) return; c.f.said[id] = true; speak(c, c.mate.id, prologLines(c.mate.defId)[id], delay); }
export function updateLines(c: Ctx) {
  const { w, f, dt } = c; for (const l of f.lines) l.t -= dt; if (f.lines.some((l) => l.t < -LATE)) f.lines = f.lines.filter((l) => l.t >= -LATE); if (w.state.time < f.free) return; const k = f.lines.findIndex((l) => l.t <= 0); if (k < 0) return;
  const [l] = f.lines.splice(k, 1), a = w.actor(l!.actorId); if (!a) return; f.free = w.state.time + GAP; w.emit({ type: 'bark', actorId: a.id, text: l!.line.text, tone: l!.line.tone ?? 'neutral' });
}
/** Was noch nicht gesagt ist, passt nach einem Sprung nicht mehr. */
export const hush = (c: Ctx) => { c.f.lines = []; };
