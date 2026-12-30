import { clues, detect } from './install';

/** Reicht dieses Gerät für den Editor? Nur Rechner mit Maus oder Trackpad und genug Platz; Telefone und Tablets nie, auch nicht mit „Desktop-Website“. */
export function isDesk(): boolean { const d = detect(clues()).device; return !['iphone', 'ipad', 'android'].includes(d) && matchMedia('(any-pointer: fine) and (any-hover: hover)').matches && Math.min(screen.width, screen.height) >= 600; }
