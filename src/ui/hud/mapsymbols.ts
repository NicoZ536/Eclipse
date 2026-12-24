/** Kleine Kartenzeichen im Stil alter Kupferstiche. Einheit: etwa ein Meter, Ursprung am Fußpunkt, y nach oben negativ. */
import { GROUND } from '../../contracts/ids';

export type SymbolId = 'tree' | 'pine' | 'deadtree' | 'rock' | 'house' | 'tower' | 'tent' | 'stele' | 'pillar' | 'grave' | 'arch' | 'crystal';
interface MapSymbol { /** Fläche, deckt dahinter Liegendes ab */ body: Path2D | null; line: Path2D; /** Schraffur der Schattenseite */ shade: Path2D; tint?: string }
const make = (body: string | null, line: string, shade: string, tint?: string): (() => MapSymbol) => { let s: MapSymbol | null = null; return () => (s ??= { body: body ? new Path2D(body) : null, line: new Path2D(line), shade: new Path2D(shade), tint }); };
const CROWN = 'M-.55-.55C-.95-.6-.95-1.150-.6-1.2-.65-1.700-.05-1.900.15-1.550.6-1.650.9-1.150.65-.95.95-.6.5-.35.2-.5.05-.35-.35-.35-.55-.55Z';
const HOUSE = 'M-.9 0V-.7L-.1-1.300.9-.95V-.1L0 .1Z';
export const SYMBOLS: Record<SymbolId, () => MapSymbol> = {
  tree: make(CROWN, CROWN + 'M0-.42V0M.12-.45V0', 'M.2-1.400.62-1.050M.12-1.150.62-.72M.1-.9.45-.6M-.15-.75.12-.52', '#a7a581'),
  pine: make('M0-1.900.6-.4H-.6Z', 'M0-1.900.28-1.250.14-1.250.45-.8.28-.8.62-.35H-.62L-.28-.8H-.45L-.14-1.250H-.28ZM0-.35V0', 'M.05-1.500.2-1.300M.05-1.150.35-.85M.05-.8.5-.42M.05-.55.22-.4', '#9c9f80'),
  deadtree: make(null, 'M0 0C.05-.5-.05-.8 0-1.150M0-.7-.4-1.200-.38-1.500M-.4-1.200-.65-1.300M0-.9.35-1.300.3-1.600M.35-1.300.65-1.400M0-1.150.08-1.650', 'M.09 0C.14-.5.04-.7.09-1'),
  rock: make('M-.7 0-.5-.55 0-.8.55-.5.75 0Z', 'M-.7 0-.5-.55 0-.8.55-.5.75 0ZM0-.8.1-.4-.1 0', 'M.2-.62.5-.1M.12-.35.3-.05M.36-.52.62-.12', '#b1a588'),
  house: make(HOUSE, HOUSE + 'M-.9-.7 0-.5V.1M0-.5.9-.95M-.55-.25V.0', 'M.15-.45V.02M.32-.52V-.02M.5-.62V-.04M.68-.72V-.07', '#b7a582'),
  tower: make('M-.5 0V-1.500H.5V0Z', 'M-.5 0V-1.500H-.3V-1.300H-.1V-1.550H.12V-1.300H.3V-1.450H.5V0ZM-.12 0V-.35H.1V0', 'M.2-1.200V-.02M.32-1.250V-.02M.42-1.300V-.02', '#b2a58a'),
  tent: make('M-.85 0 0-1.050.85 0Z', 'M-.85 0 0-1.050.85 0ZM0-1.050.2 0M0-1.050-.1-1.200', 'M.12-.85.35-.02M.2-.8.52-.02M.3-.7.68-.02', '#baa47e'),
  stele: make('M-.22 0-.16-1.150 0-1.350.18-1.150.24 0Z', 'M-.22 0-.16-1.150 0-1.350.18-1.150.24 0ZM-.4 0H.42', 'M.06-1.200V-.03M.14-1.100.16-.03', '#b7ad94'),
  pillar: make('M-.3-.3A.3.3 0 1 0 .3-.3.3.3 0 1 0-.3-.3Z', 'M-.3-.3A.3.3 0 1 0 .3-.3.3.3 0 1 0-.3-.3Z', 'M0-.05.25-.38M.1-.02.3-.25M-.08-.12.12-.48', '#b7ad94'),
  grave: make('M-.24 0V-.55A.24.24 0 0 1 .24-.55V0Z', 'M-.24 0V-.55A.24.24 0 0 1 .24-.55V0ZM0-.6V-.25M-.12-.47H.12', 'M.14-.55V0', '#b7ad94'),
  arch: make('M-.75 0V-.75A.75.75 0 0 1 .75-.75V0H.45V-.7A.45.45 0 0 0-.45-.7V0Z', 'M-.75 0V-.75A.75.75 0 0 1 .75-.75V0H.45V-.7A.45.45 0 0 0-.45-.7V0Z', 'M.53 0V-.8M.65 0V-.8M.3-1.150.5-1.100', '#b3a7c4'),
  crystal: make('M-.3-.1-.35-.8 0-1.500.35-.9.28-.05Z', 'M-.3-.1-.35-.8 0-1.500.35-.9.28-.05ZM0-1.500.04-.05', 'M.12-1.150.14-.1M.22-1 .22-.1', '#a28fc2'),
};
export function drawSymbol(g: CanvasRenderingContext2D, get: () => MapSymbol, u: number, v: number, s: number, bold: number) {
  const m = get(); g.save(); g.translate(u, v); g.scale(s, s); if (m.body) { g.fillStyle = m.tint ?? '#ada083'; g.fill(m.body); } g.strokeStyle = '#160f24'; g.lineWidth = (0.11 * bold) / s; g.stroke(m.shade); g.lineWidth = (0.15 * bold) / s; g.stroke(m.line); g.restore();
}

/** Zurückhaltende Zeichen für die Bodenart; Glut und Verderbnis in Farbe. */
export function groundMark(kind: number, u: number, v: number, r: number, ink: Path2D, hot: Path2D) {
  const dot = (x: number, y: number) => { ink.moveTo(u + x, v + y); ink.lineTo(u + x + 0.06, v + y); };
  if (kind === GROUND.grass) { ink.moveTo(u - 0.3, v); ink.lineTo(u - 0.42, v - 0.4); ink.moveTo(u, v); ink.lineTo(u + 0.03, v - 0.55); ink.moveTo(u + 0.3, v); ink.lineTo(u + 0.45, v - 0.38); }
  else if (kind === GROUND.shallow) { ink.moveTo(u - 0.8, v); ink.quadraticCurveTo(u - 0.4, v - 0.35, u, v); ink.quadraticCurveTo(u + 0.4, v + 0.35, u + 0.8, v); }
  else if (kind === GROUND.stone || kind === GROUND.tile) { const s = kind === GROUND.tile ? 0.55 : 0.4 + r * 0.25; ink.moveTo(u - s, v); ink.lineTo(u, v - s * 0.62); ink.lineTo(u + s, v); ink.moveTo(u, v - s * 0.62); ink.lineTo(u + s * 0.9, v - s * 1.2); }
  else if (kind === GROUND.wood) { ink.moveTo(u - 0.7, v - 0.1); ink.lineTo(u + 0.7, v - 0.1); ink.moveTo(u - 0.45, v + 0.2); ink.lineTo(u + 0.8, v + 0.2); }
  else if (kind === GROUND.field) for (const q of [-0.22, 0.12]) { ink.moveTo(u - 0.65, v + q); ink.lineTo(u + 0.65, v + q); }
  else if (kind === GROUND.ember) { hot.moveTo(u - 0.5, v); hot.lineTo(u - 0.15, v - 0.4); hot.lineTo(u + 0.1, v); hot.lineTo(u + 0.5, v - 0.35); }
  else if (kind === GROUND.corrupted) { ink.moveTo(u - 0.4, v - 0.4); ink.lineTo(u + 0.4, v + 0.1); ink.moveTo(u + 0.3, v - 0.45); ink.lineTo(u - 0.3, v + 0.2); }
  else { dot(-0.4, 0); dot(0.05, -0.3); dot(0.4, 0.08); if (r > 0.5) dot(0.1, 0.3); }
}
