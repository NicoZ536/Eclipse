/** Setzt die offene Figur an den Tisch für Teile (modules/parts): Zeit, Verlauf und Bühne kommen vom Animation Editor. */
import { type PartsDesk, type Seat, partsDesk } from '../parts/desk';
import * as PM from '../parts/model';
import type { TimeRow } from '../../ui/timeline';
import type { Editor } from './editor';
import * as M from './model';
import * as P from './poses';

/** Waffen eines Helden, wie sie an den Teilen heißen */
export function heldNames(weapon: string | null | undefined, name: (w: string) => string): (h: 'R' | 'L') => string | undefined { return (h) => { if (!weapon || weapon === 'none') return undefined; if (weapon === 'sword_shield') return h === 'R' ? 'Schwert' : 'Schild'; if (weapon === 'bow') return h === 'L' ? 'Bogen' : 'Pfeil'; const n = name(weapon); return /dagger|blades/.test(weapon) ? `${n} ${h === 'R' ? 'rechts' : 'links'}` : h === 'R' ? n : undefined; }; }

export function seatOf(ed: Editor): Seat | null {
  const part = ed.part, s = part?.showing; if (!part || !s || ed.thing || !ed.pick) return null;
  return { key: `clip:${s.figure}:${s.where}:${s.weapon ?? ''}`, figure: s.figure, tracks: () => ed.shown?.parts, time: () => ed.at, span: (sec) => { const c = ed.clock, t = ed.t, d = t > sec ? c.from(t) - c.from(t - sec) : c.from(t + sec) - c.from(t); return Math.max(1e-3, Math.abs(d)); }, near: () => (ed.shown ? P.near(ed.shown) : PM.NEAR),
    from: () => { const d = ed.shown, at = ed.at; return d ? P.posesOf(d).map((x) => x.t).filter((t) => t < at - P.near(d)).pop() ?? 0 : 0; }, edit: (label, fn, phase, merge, pin) => ed.parts(label, fn, phase, merge, pin), cancel: () => ed.cancel(), pause: () => { if (ed.playing) ed.play(false); }, strike: () => (s.marks ? ed.clock.from(s.marks.strike) : null), weapon: heldNames(s.weapon, (w) => part.weaponName(w)),
    target: { fig: () => part.rigged(), motion: part.motion, fixed: false, tracks: () => ed.shown?.parts, time: () => ed.at, source: ed.pick.move ? ed.id ?? '' : 'forced0', editable: () => !ed.playing, taken: (x, y) => part.jointAt(x, y), hub: () => part.hub(), picked: () => { if (part.bone !== null) part.pick(null); } } };
}
/** Hält Platz und Auswahl im Einklang mit dem Fenster */
export function joinParts(ed: Editor): PartsDesk {
  const desk = partsDesk(ed.ctx), sit = () => { const s = seatOf(ed); if (s) desk.sit(s); else desk.rise('clip:'); }; ed.bus.on('change', sit); ed.bus.on('bone', () => { const b = ed.part?.bone; if (b !== null && b !== undefined && desk.seat?.key.startsWith('clip:') && desk.chosen) desk.choose(null); }); ed.bus.on('time', () => { if (desk.chosen && !ed.playing) desk.bus.emit('change', undefined); }); return desk;
}
/** Zeilen der Teile unter den Haltungen */
export function partRows(ed: Editor, desk: PartsDesk, folds: ReadonlySet<string>): TimeRow[] { const l = ed.shown?.parts, c = ed.clock; return PM.rows(l, { name: (id) => desk.name(id), hold: (h, id) => desk.holdName(h, id), to: (t) => c.to(t) }, folds.has(PM.PARTS_ROW)); }
export { M };
