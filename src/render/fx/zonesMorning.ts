/**
 * Helle Plätze im Land im Morgen: Kreis unter einem heruntergerissenen Tuch, Streifen hinter einem offenen Laden. Sie bleiben den ganzen Lauf liegen und es können 25 sein,
 * darum trägt ein einziges Bodenbild fast alles; darüber stehen wenige schräge Strahlen. Papierweiß mit Goldrand, nie gefülltes Rot: Man hält sie für Schutz, nicht für Gefahr.
 */
import type { Shape } from '../../contracts/sim';
import { SPR, type FxKit } from './types';
import type { MorningForm } from './zonesMorningGl';
import { FORM } from './zonesUpright';

interface Vis { x: number; y: number; z: number; rot: number; shape: Shape; seed: number; reach: number; age: number }
type Upright = (kind: number, x: number, y: number, z: number, w: number, h: number, seed: number, a: number, pal: number, phase?: number, lean?: number, hdr?: number) => void;
/** Weiter weg liegt sicher nichts mehr davon im Bild */ const SIGHT = 26;
export const inView = (v: Pick<Vis, 'x' | 'z' | 'reach'>, f: { x: number; z: number }) => Math.hypot(v.x - f.x, v.z - f.z) < SIGHT + v.reach;
const frac = (n: number) => n - Math.floor(n);
export function drawMorning(v: Vis, form: MorningForm, env: number, pal: number, upright: Upright) {
  const n = form === 'pool' ? 4 : 3, a = env * Math.min(1, v.age * 2.5), sn = Math.sin(v.rot), cs = Math.cos(v.rot), s = v.shape;
  for (let i = 0; i < n; i++) {
    const r = frac(i * 0.618 + v.seed), q = (i + 0.5) / n; let x = v.x, z = v.z;
    if (s.k === 'rect') { const d = s.l * (0.12 + 0.72 * q), o = (r - 0.5) * s.w * 0.5; x += sn * d + cs * o; z += cs * d - sn * o; } else if (s.k !== 'ring') { const o = (q - 0.5) * 2 * s.r * 0.72, b = (r - 0.5) * s.r * 0.8; x += (o - b) * Math.SQRT1_2; z += (-o - b) * Math.SQRT1_2; }
    upright(FORM.shaft, x, v.y + 0.02, z, 1.3 + r * 1.3, 6 + r * 2.4, frac(v.seed + i * 0.37), a, pal);
  }
}
/** Staub im Licht: ein Stäubchen je Stoß */
export function streamMorning(kit: FxKit, v: Vis) {
  if (Math.random() > 0.4) return; const s = v.shape, rect = s.k === 'rect', off = rect ? s.l * (0.2 + 0.6 * Math.random()) : 0; kit.emit({ sprite: SPR.glow, n: 1, x: v.x + Math.sin(v.rot) * off, y: 0.3, z: v.z + Math.cos(v.rot) * off, r: rect ? s.w * 0.4 : s.k === 'ring' ? 1 : s.r * 0.8, speed: [0, 0.12], up: [0.12, 0.4], life: [1.6, 2.6], size: [0.05, 0.1], color: '#fff0c4', color2: '#ffd27a', hdr: 1.5 });
}
