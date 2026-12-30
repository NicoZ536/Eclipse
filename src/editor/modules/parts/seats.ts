/** Platz ohne Zeitleiste: Die Änderung gilt immer und für jede Figur dieser Art (Werkstatt, Szene). */
import type { FigureParts, PartTrack, PartsData } from '../../../pack/shape/parts';
import type { RiggedFigure } from '../../../render/figures/figure';
import type { Motion } from '../../../pack/motion/clips';
import type { Ctx } from '../../core/module';
import type { AnimPart } from '../animation/game';
import { type PartsDesk, type Seat, looksAsTracks, tracksIntoLooks } from './desk';

export function lastingSeat(ctx: Ctx, desk: PartsDesk, o: { key: string; figure: string; fig(): RiggedFigure | null | undefined; hub?: Seat['target']['hub']; taken?(x: number, y: number): boolean; picked?(): void; motion?(): Motion; weapon?: Seat['weapon']; /** nach jeder Änderung */ drawn?(): void }): Seat {
  const now = (): FigureParts | undefined => (Object.hasOwn(desk.section.data.figures, o.figure) ? desk.section.data.figures[o.figure] : undefined), motion = () => o.motion?.() ?? ctx.game.need().part<AnimPart>('animation').motion; let draft: PartsData | null = null, memo: { of: unknown; l: PartTrack[] } | null = null;
  const show = (d: PartsData | null) => { motion().outfit((d ?? desk.section.data).figures); o.drawn?.(); };
  return { key: o.key, figure: o.figure, timeless: true, time: () => 0, ...(o.weapon ? { weapon: o.weapon } : {}),
    tracks: () => { const f = (draft ?? desk.section.data).figures[o.figure]; if (memo?.of !== f) memo = { of: f, l: looksAsTracks(f) }; return memo!.l; },
    edit(label, fn, phase, merge) { const l = looksAsTracks(structuredClone(now())) as PartTrack[]; fn(l); if (phase === 'live') { const d = structuredClone(desk.section.data) as PartsData; tracksIntoLooks(d, o.figure, l); draft = d; show(d); return; } draft = null; desk.section.edit(label, (d) => tracksIntoLooks(d, o.figure, l), merge && `${o.figure}/${merge}`); show(null); }, cancel() { draft = null; show(null); },
    target: { fig: () => o.fig() ?? null, get motion() { return motion(); }, fixed: false, tracks: () => { const f = (draft ?? desk.section.data).figures[o.figure]; return looksAsTracks(f); }, time: () => 0, source: 'looks', editable: () => true, ...(o.hub ? { hub: o.hub } : {}), ...(o.taken ? { taken: o.taken } : {}), ...(o.picked ? { picked: o.picked } : {}) } };
}
