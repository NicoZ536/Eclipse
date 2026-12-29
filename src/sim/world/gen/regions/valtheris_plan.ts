/**
 * Valtheris: Grundriss-Sprache der Orte. Ergänzt die Zeichnung der Requisiten (`draw`) um zusammengesetzte Raumformen, Bodenbilder, Innenmauern und Becken.
 * Maße in Metern ab der Raummitte (bei `Look.world` ab der Kartenecke); hinten im Bild liegt -u und -v. Bodenränder franst die Darstellung um gut einen Meter aus: Muster unter 3 m Breite verschwimmen.
 */
import { exact } from '../../../../core/exact';
import { GROUND, SOLID, sdBox, sdCircle, type MapCanvas, type Sdf } from '../canvas';
import type { GenRoom } from '../plan';
import { flipped, isFlipped, isFree } from './free_kit';
import type { Foot } from './valtheris_draw';

// ------------------------------------------------------------ Raumformen
/** Verschiebt eine Form aus der Raummitte */
export const at = (f: Foot, u: number, v: number): Foot => ({ sd: (x, z) => f.sd(x + u, z + v), reach: f.reach + Math.max(Math.abs(u), Math.abs(v)), rough: f.rough });
/** Mehrere Flächen wachsen zu einem Raum zusammen: Winkel, Seitenschiffe, Buchten */
export const plus = (...l: Foot[]): Foot => ({ sd: (x, z) => { const s = l.map((f) => f.sd(x, z)); return (a, b) => s.reduce((m, f) => Math.min(m, f(a, b)), Infinity); }, reach: Math.max(...l.map((f) => f.reach)), rough: Math.max(...l.map((f) => f.rough)) });
/** Rechteck, dem hinten im Bild die Ecke fehlt: Die Rückwand steht quer zur Kamera und bleibt im Bild. `back` = ihr Abstand von der Mitte */
export const facing = (hw: number, hd: number, back: number, rough = 0): Foot => ({ sd: (x, z) => { const b = sdBox(x, z, hw, hd); return (a, c) => Math.max(b(a, c), -(a - x + c - z) * Math.SQRT1_2 - back); }, reach: Math.max(hw, hd), rough });

// ------------------------------------------------------------ Boden, Mauern, Becken
interface Brush { ground(sd: Sdf, x: number, z: number, reach: number, g: number): void; solid(sd: Sdf, x: number, z: number, reach: number, f: number): void }
const RAD = Math.PI / 180;
/**
 * Zeichnet Boden und Gelände, Befehle getrennt durch `;`. `art` ist eine Bodenart (tile, wood …) oder mit `#` eine Füllung (#wall, #ruin, #water, #void, #forest, #cliff), die den Platz sperrt; Laufwege bleiben immer offen.
 * `rect art u v hw hd [Grad]` · `disc art u v r` · `ring art u v innen außen` · `line art halb u v u v …` · `check art u v hw hd feld` (Schachbrett)
 */
export function pave(text: string, ox: number, oz: number, b: Brush) {
  for (const part of text.split(';')) {
    const [cmd, art, ...rest] = part.trim().split(/\s+/); if (!cmd) continue; const n = rest.map(Number), block = art![0] === '#', key = (block ? art!.slice(1) : art!) as keyof typeof GROUND & keyof typeof SOLID, kind = block ? SOLID[key] : GROUND[key];
    if (kind === undefined || n.some(Number.isNaN)) throw new Error(`Unbekannter Boden: ${part.trim()}`);
    const put = (sd: Sdf, u: number, v: number, reach: number) => (block ? b.solid : b.ground)(sd, ox + u, oz + v, reach, kind), [u = 0, v = 0, p = 0, q = 0, o = 0] = n, x = ox + u, z = oz + v;
    if (cmd === 'rect') put(sdBox(x, z, p, q, o * RAD), u, v, p + q);
    else if (cmd === 'disc') put(sdCircle(x, z, p), u, v, p);
    else if (cmd === 'ring') { const c = sdCircle(x, z, 0); put((a, d) => { const r = c(a, d); return Math.max(p - r, r - q); }, u, v, q); }
    else if (cmd === 'check') { const s = sdBox(x, z, p, q), f = o || 3; put((a, d) => ((Math.floor((a - x + 60 * f) / f) + Math.floor((d - z + 60 * f) / f)) % 2 ? 1 : s(a, d)), u, v, p + q); }
    else if (cmd === 'line') for (let i = 1; i + 3 < n.length; i += 2) { const [au, av, bu, bv] = n.slice(i, i + 4) as [number, number, number, number], len = exact.hypot(bu - au, bv - av) / 2, mu = (au + bu) / 2, mv = (av + bv) / 2; put(sdBox(ox + mu, oz + mv, u, len + u, exact.atan2(bu - au, bv - av)), mu, mv, len + u * 2); }
    else throw new Error(`Unbekannter Befehl: ${cmd}`);
  }
}
/** Pinsel für eine Zeichenfläche; `owner` = nur Zellen dieses Raums, 0 = überall außer in Räumen. `r` = Raum: In freien Expeditionen malt er manchmal spiegelverkehrt, und Löcher, die ein Weg bis auf einen Rest auffräße, entfallen. */
export const brush = (c: MapCanvas, owner: number, r?: GenRoom): Brush => {
  const free = !!r && isFree(r), turn = !!r && isFlipped(r), form = (sd: Sdf) => (turn ? flipped(r, sd) : sd), mid = (x: number, z: number) => (turn ? { x: r.x + z - r.z, z: r.z + x - r.x } : { x, z });
  return {
    ground: (sd, x, z, reach, g) => c.each(form(sd), mid(x, z), reach + 1, 0, (i) => { if (!c.solid[i] && (c.owner[i] ?? 0) === owner) c.ground[i] = g; }),
    solid: (sd, x, z, reach, f) => {
      if (free) { let all = 0, lane = 0; c.each(form(sd), mid(x, z), reach + 1, 0, (i) => { if (c.solid[i] || c.owner[i] !== owner) return; all++; if (c.lane[i]) lane++; }); if (lane > all * 0.34) return; }
      c.each(form(sd), mid(x, z), reach + 1, 0, (i) => { if (c.solid[i]) { if (!owner) c.fill[i] = f; return; } if (c.lane[i] || (c.owner[i] ?? 0) !== owner) return; c.solid[i] = 1; c.fill[i] = f; });
    },
  };
};
