/** Setzt die bewegte Figur des Films an den Tisch für Teile (modules/parts), solange die Seite „Teile“ offen ist. Zeit, Verlauf und Rollen kommen vom Film. */
import type { PartKey, PartTrack } from '../../../../pack/shape/parts';
import { partsDesk, type PartsDesk, type Seat } from '../../parts/desk';
import { holdName, nameParts } from '../../parts/names';
import * as M from '../model';
import type { Desk } from './desk';
import * as P from './model';

/** So lange vorher beginnt der Weg eines Teils, das noch keinen Schlüssel hat (s) */ const LEAD_IN = 0.5;

/** Platz der Figur, die gerade bewegt wird; null = keine, oder sie ist hier nicht zu sehen */
export function seatOf(desk: Desk): Seat | null {
  const { ed, who, poser } = desk; if (!who || !poser || desk.tab !== 'parts' || !poser.here) return null; const fig = poser.rig(who); if (!fig) return null; const figure = fig.model.key.split('|')[0]!;
  /** Halt an einer Figur des Schauplatzes, die noch keine Rolle hat: Kennung → Verweis */ const guests = new Map<string, string>();
  const parts = (fn: (l: PartTrack[]) => void) => (x: Parameters<Parameters<Desk['change']>[1]>[0], r: Parameters<Parameters<Desk['change']>[1]>[1]) => { fn((x.parts ??= [])); for (const t of x.parts) for (const k of t.keys) { const ref = k.to.who && !r.roles.some((y) => y.id === k.to.who) ? guests.get(k.to.who) : undefined; if (ref) k.to = { ...k.to, who: desk.roleFor(r, ref) }; } if (!x.parts.length) delete x.parts; /* Weg und Haltungen, die noch genau dem Film entsprechen, braucht es für ein Teil nicht; ohne sie bleibt die Figur auf den Punkt die des Films */ if (x.way && JSON.stringify(x.way.keys) === JSON.stringify(x.way.base)) delete x.way; if (x.poses) { x.poses = x.poses.filter((d) => !d.base || JSON.stringify(d.tracks) !== JSON.stringify(d.base)); if (!x.poses.length) delete x.poses; } };
  return {
    key: `film:${ed.id}:${who}`, figure, tracks: () => desk.role()?.parts, time: () => ed.t, near: () => P.EPS, span: (s) => s, from: () => { const x = desk.role(), room = x ? P.roomAt(ed.now(), x, ed.t).from : 0; return M.round(Math.max(room, ed.t - LEAD_IN)); },
    edit: (label, fn, phase, merge) => { if (phase === 'live') desk.preview(parts(fn)); else desk.change(label, parts(fn), merge); }, cancel: () => ed.cancel(), pause: () => { if (ed.playing) ed.play(false); }, others: () => desk.others(), whoOf: (o) => { if (!o.includes('|')) return o; const id = desk.roleFor(structuredClone(ed.now()), o); guests.set(id, o); return id; },
    target: { fig: () => (desk.who === who ? poser.rig(who) : null), motion: poser.motion, fixed: true, tracks: () => desk.role()?.parts, time: () => ed.t, source: 'film', editable: () => !ed.playing, alone: true, hub: () => poser.hub(), picked: () => { if (poser.bone !== null) poser.pick(null); } },
  };
}
/** Hält Platz und Auswahl im Einklang mit „Figur animieren“ */
export function joinParts(desk: Desk): PartsDesk {
  const table = partsDesk(desk.ed.ctx), sit = () => { if (desk.poser) desk.poser.quiet = desk.on && desk.tab === 'parts'; const s = seatOf(desk); if (s) table.sit(s); else table.rise('film:'); }; desk.bus.on('mode', sit); desk.bus.on('change', sit); desk.bus.on('pick', sit); desk.ed.bus.on('time', () => { if (desk.on && desk.tab === 'parts') { sit(); if (table.chosen && !desk.ed.playing) table.bus.emit('change', undefined); } }); return table;
}
const known = new WeakMap<object, Map<string, string>>();
/** Namen für die Zeilen aller Rollen, auch wenn gerade eine andere Figur bewegt wird */
export function partNames(desk: Desk, table: PartsDesk): Required<Pick<P.RowNames, 'part' | 'hold'>> {
  const rig = (x: { id: string; ref: string; kind: string }) => desk.poser?.rig(x.kind === 'part' ? x.ref : x.id) ?? null, all = (x: { id: string; ref: string; kind: string }) => { const f = rig(x); if (!f) return null; let m = known.get(f.model); if (!m) known.set(f.model, (m = nameParts(f.model.key, desk.poser!.partsIn(f)))); return m; };
  const part = (x: { id: string; ref: string; kind: string }, id: string) => { const f = rig(x)?.model.key.split('|')[0], own = f && Object.hasOwn(table.section.data.figures, f) ? table.section.data.figures[f] : null; return (own && Object.hasOwn(own.looks, id) && own.looks[id]!.name) || all(x)?.get(id) || (id === 'wpnR' ? 'Waffe rechts' : id === 'wpnL' ? 'Waffe links' : 'Teil'); };
  return { part, hold: (x, h, id) => holdName(h, { id, bone: '', way: 'bone' }, (q) => part(x, q), (w) => desk.ed.reel?.roles.find((r) => r.id === w)?.name ?? 'andere Figur') };
}
export type { PartKey };
