import type { StatusId } from '../../contracts/ids';
import type { Actor } from '../../contracts/sim';
import type { World } from '../World';
import { TICK } from '../../contracts/sim';
import { Statuses } from '../registry';
import { fv } from './effects';
import { damagePoise } from './damage';
import { hypot } from '../../core/math';

const HARD: StatusId[] = ['stun', 'freeze', 'root'];
const BOSS_IMMUNE: StatusId[] = ['stun', 'root', 'taunt', 'silence'];
/** Wiederholte harte Kontrolle auf dasselbe Ziel wirkt kürzer: 100 %, 60 %, 35 %, dann 6 s immun. */
const DIMINISH = [1, 0.6, 0.35];
/** Wirkung eigener Zustände aus dem Inhaltspaket. Im Spiel leer; dann kostet jede Abfrage einen Vergleich. */
export interface StatusMod { /** Anteil der Kraft je Stapel und Takt */ dot?: number; /** Faktoren je Stapel: Lauftempo, erlittener und verursachter Schaden */ speed?: number; taken?: number; dealt?: number; /** Zustände des Spiels, die er mitbringt */ also?: readonly StatusId[]; on?(w: World, t: Actor, src: Actor | null, stacks: number): void; tick?(w: World, t: Actor, src: Actor | null, stacks: number): void; off?(w: World, t: Actor, src: Actor | null, stacks: number): void }
export const STATUS_MODS = new Map<string, StatusMod>();
/** Produkt der Faktoren aller eigenen Zustände eines Wesens */
export function statusFactor(a: Actor, key: 'speed' | 'taken' | 'dealt'): number { let k = 1; for (const s of a.statuses) { const f = STATUS_MODS.get(s.id)?.[key]; if (f !== undefined) k *= f ** s.stacks; } return k; }
export interface StatusOpts { src?: Actor | null; stacks?: number; value?: number; linkId?: number }

function controlDuration(w: World, t: Actor, dur: number): number {
  const c = (t.mem.cc ??= { n: 0, until: 0 }) as { n: number; until: number };
  if (w.state.time > c.until) c.n = 0;
  const k = DIMINISH[c.n] ?? 0; if (!k) return 0;
  c.n++; c.until = w.state.time + 6 + dur * k;
  return dur * k * (t.kind === 'player' ? 0.6 : t.elite.length ? 0.7 : 1);
}

export function applyStatus(w: World, t: Actor, id: StatusId, dur: number, o: StatusOpts = {}) {
  if (t.dead || t.downed) return;
  const src = o.src;
  if (t.boss || t.midboss) { // Bosse und Zwischengegner widerstehen Kontrolle, verlieren dafür Haltung
    if (id === 'freeze' || id === 'stun') damagePoise(w, t, 40);
    if (id === 'freeze') { id = 'chill'; dur = 2.5; } else if (BOSS_IMMUNE.includes(id)) return;
  }
  const def = Statuses.get(id);
  if (!def.good && id !== 'loud' /* nur eine Anzeige: zu hören ist auch, wer gerade geschützt ist */ && w.has(t, 'invulnerable')) return;
  if (HARD.includes(id)) { dur = controlDuration(w, t, dur); if (dur <= 0) return; }
  dur *= 1 + fv(src, `dur_${id}`) / 100;
  let stacks = o.stacks ?? 1, value = o.value;
  // Wechselwirkungen der Elemente
  if (id === 'chill' && w.has(t, 'freeze')) return;
  if (id === 'chill' && stacks > 0 && w.has(t, 'wet')) stacks++;
  if (id === 'burn') { if (w.has(t, 'wet')) { removeStatus(w, t, 'wet'); dur *= 0.5; } removeStatus(w, t, 'chill'); }
  if (id === 'wet' && w.has(t, 'burn')) { removeStatus(w, t, 'burn'); }
  if (id === 'burn' || id === 'poison' || id === 'bleed') value ??= (src?.stats.power ?? 10) * DOT[id] * (1 + fv(src, `pow_${id}`) / 100);
  const mod = STATUS_MODS.size ? STATUS_MODS.get(id) : undefined; if (mod?.dot) value ??= (src?.stats.power ?? 10) * mod.dot * (1 + fv(src, `pow_${id}`) / 100); for (const x of mod?.also ?? []) applyStatus(w, t, x, dur, { src });
  if (id === 'poison' || id === 'burn') stacks += fv(src, `add_${id}`);

  if (src) givers(t, id)[src.kind === 'summon' ? src.ownerId : src.id] = w.state.time + dur;
  const cur = t.statuses.find((s) => s.id === id);
  if (cur) {
    cur.t = Math.max(cur.t, dur); cur.dur = Math.max(cur.dur, cur.t); cur.stacks = Math.min(def.maxStacks, cur.stacks + stacks);
    if (value !== undefined) cur.value = Math.max(cur.value, value);
    if (src) cur.srcId = src.id; if (o.linkId) cur.linkId = o.linkId;
  } else {
    if (def.tick) dotsOf(t)[id] = w.state.time + def.tick - TICK; // ein Tick Vorlauf, damit der letzte Impuls noch vor dem Ablauf liegt
    t.statuses.push({ id, t: dur, dur, stacks: Math.min(def.maxStacks, stacks), srcId: src?.id ?? 0, value: value ?? 0, ...(o.linkId ? { linkId: o.linkId } : {}) });
    w.emit({ type: 'status', actorId: t.id, status: id, on: true }); mod?.on?.(w, t, src ?? null, Math.min(def.maxStacks, stacks));
  }
  if (id === 'chill' && !t.boss && !t.midboss && t.statuses.find((s) => s.id === 'chill')!.stacks >= def.maxStacks) { removeStatus(w, t, 'chill'); applyStatus(w, t, 'freeze', 1.8, o); }
}
/** Wer diesen Status zuletzt mit aufgetragen hat, bis wann sein Beitrag reicht. Ein Akteur trägt jeden Status nur einmal; ohne dies gälte immer nur der letzte, und zwei Helden derselben Klasse nähmen einander Synergien und Boni weg. */
const givers = (t: Actor, id: StatusId) => ((t.mem.givers ??= {}) as Record<string, Record<number, number>>)[id] ??= {};
/** Hat dieser Held den laufenden Status aufgetragen, allein oder mit anderen? Geister zählen als ihr Rufer. */
export const gaveStatus = (w: World, t: Actor, id: StatusId, heroId: number) => t.statuses.some((s) => s.id === id && (s.srcId === heroId || (givers(t, id)[heroId] ?? 0) > w.state.time));
/** Alle Helden, deren Beitrag zum laufenden Status noch reicht. */
export const statusGivers = (w: World, t: Actor, id: StatusId): number[] => Object.entries(givers(t, id)).filter(([, until]) => until > w.state.time).map(([k]) => +k);
/** Schaden je Stapel und Tick als Anteil der Kraft. */
const DOT = { burn: 0.08, poison: 0.056, bleed: 0.072 } as const;

export function removeStatus(w: World, t: Actor, id: StatusId) {
  if (!w.has(t, id)) return; const own = STATUS_MODS.size ? STATUS_MODS.get(id) : undefined, gone = own && t.statuses.find((s) => s.id === id);
  t.statuses = t.statuses.filter((s) => s.id !== id); delete (t.mem.givers as Record<string, unknown> | undefined)?.[id]; w.emit({ type: 'status', actorId: t.id, status: id, on: false }); if (gone) own.off?.(w, t, w.actor(gone.srcId) ?? null, gone.stacks);
}
/** Nächster Impuls je tickendem Status als Simulationszeit. */
const dotsOf = (a: Actor): Partial<Record<StatusId, number>> => (a.mem.dots ??= {});
/** Lässt Status ablaufen. Der Takt (mem.dots) läuft unabhängig von Auffrischungen: 4 s Verbrennung sind acht Impulse, egal wie oft sie erneuert wird. */
export function updateStatuses(w: World, dt: number) {
  for (const a of w.state.actors) {
    if (!a.statuses.length) continue;
    if (a.dead) { a.statuses = []; continue; }
    // removeStatus ersetzt die Liste, neue Einträge hängen hinten an: `list` bis `n` bleibt während des Durchlaufs stabil.
    const list = a.statuses;
    for (let i = 0, n = list.length; i < n; i++) {
      const s = list[i]!, d = Statuses.get(s.id); if (a.statuses !== list && !a.statuses.includes(s)) continue;
      s.t -= dt;
      if (d.tick && w.state.time >= (dotsOf(a)[s.id] ??= w.state.time + d.tick) - 1e-6) {
        dotsOf(a)[s.id]! += d.tick;
        const src = w.actor(s.srcId) ?? null, base = s.value || (src?.stats.power ?? 10) * 0.07;
        // Blutung reißt in Bewegung stärker auf.
        const k = s.id === 'bleed' && hypot(a.vx, a.vz) > 1 ? 1.5 : 1;
        const mod = STATUS_MODS.size ? STATUS_MODS.get(s.id) : undefined; if (mod) mod.tick?.(w, a, src, s.stacks);
        if (mod && !mod.dot) { /* nur sein Ablauf wirkt */ } else if (d.good) w.heal(null, a, base * s.stacks);
        else w.damage(src, a, { amount: base * s.stacks * k, flat: true, element: d.element, dot: true, secondary: true });
      }
      if (s.t <= 1e-6 && a.statuses.includes(s)) removeStatus(w, a, s.id);
    }
  }
}
export const stacksOf = (a: Actor, id: StatusId) => a.statuses.find((s) => s.id === id)?.stacks ?? 0;
