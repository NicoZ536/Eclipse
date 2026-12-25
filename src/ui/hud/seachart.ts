/**
 * Seekarte des Nebelmeers: Umrisse der Inseln (auf Seekarten sind sie immer verzeichnet, auch unentdeckt), Sandbänke je nach Ebbe und Flut
 * und der Stand jeder Insel. Kartenfenster, Minimap und Gezeitenleiste lesen dasselbe.
 */
import { ISLE_IDS, SOLID, type IsleId } from '../../contracts/ids';
import type { Interactable, LevelMap, RunState } from '../../contracts/sim';
import { ISLES } from '../../data/sea';
import { traceContours, walkField } from './contour';

export interface SeaShapes { /** Umrisse aller Inseln, x,z in Weltkoordinaten */ land: Float32Array[]; bars: Float32Array[] }
const shapes = new WeakMap<LevelMap, SeaShapes>();
/** Einmal je Karte; null, wenn sie kein Meer hat. */
export function seaShapes(m: LevelMap): SeaShapes | null {
  if (!m.sea) return null; let s = shapes.get(m); if (s) return s; const n = m.w * m.h, dry = new Uint8Array(n), bank = new Uint8Array(n), { bar } = m.sea;
  for (let i = 0; i < n; i++) { dry[i] = bar[i] || (m.solid[i] && m.fill[i] === SOLID.water) ? 1 : 0; bank[i] = bar[i] ? 0 : 1; }
  const trace = (solid: Uint8Array) => traceContours(walkField({ w: m.w, h: m.h, solid }), m.w, m.h); s = { land: trace(dry), bars: trace(bank) }; shapes.set(m, s); return s;
}
/** Umrisse als Pfad; `to` rechnet Weltpunkte in Blattpunkte um. */
export function pathOf(lines: readonly Float32Array[], to: (x: number, z: number) => { x: number; y: number } = (x, z) => ({ x, y: z })): Path2D {
  const p = new Path2D(); for (const l of lines) { for (let i = 0; i < l.length; i += 2) { const q = to(l[i]!, l[i + 1]!); if (i) p.lineTo(q.x, q.y); else p.moveTo(q.x, q.y); } p.closePath(); } return p;
}

export type IsleMark = 'open' | 'lit' | 'fog' | 'won';
export interface IsleRow { id: IsleId; name: string; about: string; hint: string; mark: IsleMark; /** kurz, für Liste und Beschriftung */ note: string; x: number; z: number }
/** Was die Karte über jede Insel sagt. `need`: so viele Feuer heben den Nebel (sim/world/sea, NEED). */
export function isleRows(m: LevelMap, run: Pick<RunState, 'sea' | 'bossDown'>, need = 2): IsleRow[] {
  const sea = run.sea; if (!m.sea || m.sea.quest /* Abschnitt eines Auftrags: Räume statt Inseln */ || !sea) return []; const left = need - sea.lit.length;
  return ISLE_IDS.map((id) => {
    const l = m.sea!.landings.find((q) => q.isle === id)!, d = ISLES[id], mark: IsleMark = id === 'watch' ? (run.bossDown ? 'won' : left > 0 ? 'fog' : 'open') : sea.lit.includes(id) ? 'lit' : 'open';
    const note = mark === 'won' ? 'Runa ist frei' : mark === 'fog' ? (left > 1 ? `im Nebel, ${left} Feuer fehlen` : 'im Nebel, ein Feuer fehlt') : mark === 'lit' ? 'Feuer brennt' : id === 'watch' ? 'Nebel ist weg' : 'Feuer ist aus';
    return { id, name: d.name, about: d.about, hint: d.hint, mark, note, x: l.x, z: l.z };
  });
}
export const ISLE_GLYPH: Record<IsleMark, string> = { open: 'anchor', lit: 'campfire', fog: 'lock', won: 'check' };

export interface Tide { flood: boolean; /** Sekunden bis zum Wechsel */ left: number; /** kündigt sich an */ soon: boolean; text: string }
export function tideOf(run: Pick<RunState, 'sea'>, time: number): Tide | null {
  const s = run.sea; if (!s) return null; const left = Math.max(0, Math.ceil(s.turn - time));
  return { flood: s.flood, left, soon: left <= 8, text: s.flood ? 'Flut' : 'Ebbe' };
}
export const boatOf = (l: readonly Interactable[]): Interactable | undefined => l.find((i) => i.kind === 'boat');
export const barNote = (flood: boolean) => (flood ? 'Sandbänke unter Wasser' : 'Sandbänke begehbar');

const SAND = '#cdb683', TIDE = '#7f9a97', INK = '#160f24';
/** Zeichnet Inselumrisse unter und Sandbänke über die gestochene Karte. Der Maßstab der Leinwand ist schon gesetzt (1 = 1 m); `b` = Strichstärke. */
export function drawChart(g: CanvasRenderingContext2D, land: Path2D, bars: Path2D, flood: boolean, b: number) {
  g.save(); g.lineJoin = 'round';
  g.globalAlpha = flood ? 0.5 : 0.95; g.fillStyle = flood ? TIDE : SAND; g.fill(bars); g.globalAlpha = 0.85; g.strokeStyle = INK; g.lineWidth = 0.22 * b; g.setLineDash(flood ? [0.9, 1.1] : []); g.stroke(bars);
  // Unter allem: das verzeichnete Land mit zwei Wasserlinien
  g.globalCompositeOperation = 'destination-over'; g.setLineDash([]); g.globalAlpha = 0.8; g.lineWidth = 0.3 * b; g.stroke(land); g.globalAlpha = 0.17; g.fillStyle = INK; g.fill(land, 'evenodd');
  g.globalAlpha = 0.3; g.lineWidth = 2.6; g.strokeStyle = '#4c6a72'; g.stroke(land); g.globalAlpha = 0.16; g.lineWidth = 5.4; g.stroke(land); g.restore();
}
/** Minimap: Bei Flut deckt Wasser die Bank zu, bei Ebbe leuchtet sie als Sand. Die Leinwand steht auf Weltmaß, Ursprung beim Betrachter. */
export function drawTide(g: CanvasRenderingContext2D, bars: Path2D, flood: boolean, mx: number, mz: number) {
  g.save(); g.translate(-mx, -mz); g.globalAlpha = flood ? 0.9 : 0.75; g.fillStyle = flood ? '#1d2f3c' : '#b79c63'; g.fill(bars); g.globalAlpha = 0.9; g.strokeStyle = flood ? '#6fa3a6' : '#e8d8a8'; g.lineWidth = 0.45; g.setLineDash(flood ? [1.2, 1.2] : []); g.stroke(bars); g.restore();
}
