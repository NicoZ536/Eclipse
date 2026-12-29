import type { BusName, Prio } from './desk';

/** Feste Plätze statt eines Topfs (docs/SOUNDDESIGN.md, 5.3): Fremdes kann Eigenes und Gefahr nie verdrängen. */
export type Group = 'danger' | 'own' | 'boss' | 'foe' | 'ally' | 'world' | 'score' | /** Herzschlag des letzten Bosses: Er darf nie zufällig ausfallen, denn seine Pause heißt „Schadensfenster offen“. */ 'pulse';
export const GROUP_OF: Record<BusName, Group> = { danger: 'danger', own: 'own', boss: 'boss', foe: 'foe', ally: 'ally', world: 'world', air: 'world', ui: 'world', score: 'score' };
/** Reihenfolge nur zum Vergleichen */ export const BUSES = Object.keys(GROUP_OF) as BusName[];
export const SLOTS: Record<Group, number> = { danger: 6, own: 10, boss: 4, foe: 5, ally: 3, world: 4, score: 1, pulse: 2 };
/** Handy */ export const SLOTS_SMALL: Record<Group, number> = { danger: 5, own: 8, boss: 3, foe: 3, ally: 2, world: 3, score: 1, pulse: 2 };
/** Einzelklänge zusammen; musikalischer Akzent und Herzschlag (nur beim letzten Boss, selten zwei zugleich) zählen wie die Schleifen für sich */ export const total = (s: Record<Group, number>) => Object.values(s).reduce((a, b) => a + b, 0) - s.score - s.pulse;
/** So lange ist ein Klang unantastbar: Ein abgehackter Anschlag fällt mehr auf als ein fehlender. */ export const SAFE = 0.08;
/** Ausblenden eines verdrängten Klangs in s */ export const FADE = 0.025;
/** Derselbe Klang liegt höchstens so oft übereinander */ const SAME = 4;

export interface Running { name: string; group: Group; prio: Prio; /** Lautheit am Ohr, linear */ vol: number; /** Entfernung in m */ dist: number; start: number }
type Wish = Omit<Running, 'start'>;

/** Darf ein neuer Klang spielen? true, false oder die Stimme, die dafür weichen muss. Aus fremden Gruppen weicht nie jemand. */
export function admit<T extends Running>(running: readonly T[], c: Wish, slots: Record<Group, number>, now: number): T | boolean {
  let same = 0, used = 0; for (const v of running) { if (v.group === c.group) used++; if (v.name === c.name) same++; } if (same < SAME && used < slots[c.group]) return true;
  const free = (v: T) => now - v.start >= SAFE || v.start > now, /* Geplantes weicht lautlos */ pick = (ok: (v: T) => boolean, worse: (a: T, b: T) => boolean) => running.reduce<T | null>((m, v) => (free(v) && ok(v) && (!m || worse(v, m)) ? v : m), null);
  const older = (a: T, b: T) => a.start < b.start;
  if (same >= SAME) return pick((v) => v.name === c.name && v.group === c.group && v.prio <= c.prio && v.vol <= c.vol * 1.5, older) ?? false;
  const mine = (v: T) => v.group === c.group;
  if (c.group === 'danger') return pick((v) => mine(v) && v.dist >= c.dist, (a, b) => a.dist > b.dist || (a.dist === b.dist && older(a, b))) ?? false;
  // Eigenes: erst Beiwerk (Element, Material, Schritte), unter Gleichen das älteste. Übrige: das leiseste.
  if (c.group === 'own') return pick((v) => mine(v) && v.prio <= c.prio, (a, b) => a.prio < b.prio || (a.prio === b.prio && older(a, b))) ?? /* Alles eben erst bestellt, etwa drei Synergien im selben Bild wie der Treffer: Beiwerk dieses Bildes ist noch nicht erklungen und weicht lautlos */ running.reduce<T | null>((m, v) => (mine(v) && v.start >= now && v.prio < c.prio && (!m || v.prio < m.prio) ? v : m), null) ?? false;
  return pick((v) => mine(v) && (v.prio < c.prio || (v.prio === c.prio && v.vol <= c.vol)), (a, b) => a.prio < b.prio || (a.prio === b.prio && a.vol < b.vol)) ?? false;
}
