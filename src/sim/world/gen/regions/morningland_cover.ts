/** Tuch, Laden, Bauernhaus und der freie Platz davor: was auch Ereignisse aufstellen (data/events/morning). Klein halten, der Titel lädt es mit; alles Übrige steht in `morningland_light`. */
import type { PropPlacement } from '../../../../contracts/sim';
import { GROUND as G, SOLID, sdBox, sdCircle, type MapCanvas, type Pt } from '../canvas';
import type { Stage } from '../stage';
import { around } from './around';

export const CLOTH = { prompt: 'Tuch herunterreißen', hold: 0.8, radius: 0.9, state: 0 } as const, SHUTTER = { prompt: 'Laden öffnen', hold: 0.5, radius: 0.9, state: 0 } as const;
/** So weit vor dem Laden steht, wer ihn öffnet */ export const STEP = 1.25;
export const isCover = (i: { kind: string }) => i.kind === 'sun_cloth' || i.kind === 'sun_shutter';

export function hang(c: MapCanvas, p: Pt, roomId: number, rot: number, data = {}) { const i = c.thing('sun_cloth', p.x, p.z, { ...CLOTH, rot, roomId, data }); c.keep(sdCircle(p.x, p.z, 2.1), p, 3); return i; }
export function pane(c: MapCanvas, p: Pt, roomId: number, rot: number, data = {}) { const i = c.thing('sun_shutter', p.x, p.z, { ...SHUTTER, rot, roomId, data }), f = around(p, rot, STEP); c.keep(sdCircle(f.x, f.z, 1.7), f, 3); return i; }
/** Stellt ein Haus an den Raumrand und rückt es nach hinten, bis der Platz davor frei bleibt. */
export function house(s: Stage, o: { lx?: number; scale?: number; back?: number; ground?: number } = {}): PropPlacement | null {
  const c = s.c, id = s.roomId + 1, k = o.scale ?? 1, lx = o.lx ?? 0;
  for (const back of [0, 0.8, 1.6, 2.4, 3.2]) {
    const z = (o.back ?? -1.6) - back, p = s.w(lx, z), reach = 3.4 * k; if (!c.inside(p.x, p.z, reach + 3)) continue; let ok = true;
    const box = sdBox(p.x, p.z, 3.4 * k, 2.9 * k, s.rot); if (c.interactables.some((i) => { const q = i.kind === 'sun_shutter' ? around(i, i.rot, STEP) : i; return isCover(i) && box(q.x, q.z) < 1.5; })) continue; /* nie vor einen anderen Lichtplatz */ c.each(sdCircle(p.x, p.z, reach + 1.2), p, reach + 2, 0, (i) => { if (!c.solid[i] && c.owner[i] !== id) ok = false; }); if (!ok) continue;
    c.each(box, p, reach + 2, 0, (i) => { if (c.solid[i]) { c.solid[i] = 0; c.fill[i] = SOLID.none; c.ground[i] = o.ground ?? G.dirt; c.owner[i] = id; } });
    const q = s.put('farmhouse', lx, z, 0, { scale: k }); if (q?.kind === 'farmhouse') return q; if (q) return null;
  }
  return null;
}
/** Macht vor einem Laden Platz, wo nur Hecke steht */
export function apron(c: MapCanvas, p: Pt, rot: number, roomId: number) { const at = around(p, rot, 2), id = roomId + 1; let ok = c.inside(at.x, at.z, 5); c.each(sdCircle(at.x, at.z, 3.6), at, 5, 0, (i) => { if (!c.solid[i] && c.owner[i] !== id) ok = false; }); if (ok) c.each(sdCircle(at.x, at.z, 2.3), at, 4, 0, (i) => { if (c.solid[i]) { c.solid[i] = 0; c.fill[i] = SOLID.none; c.ground[i] = G.grass; c.owner[i] = id; } }); }
