/** Auslösung einer Zone in ihrem Stoff: Wasser steigt als Säule, Wurzeln stechen, Stein kippt, Feuer lodert, Leere fällt in sich zusammen. Füllt genau die Trefferform, nie darüber hinaus. */
import type { Shape } from '../../contracts/sim';
import { MATTER, TINT } from './palette';
import { SPR, type FxKit, type SolidShape } from './types';
import { palHex } from './zonesGl';
import type { ZoneLook } from './zonesLooks';

export type Release = 'stone' | 'root' | 'water' | 'fire' | 'ice' | 'void' | 'storm' | 'rune' | 'soul' | 'none';
/** Stoff aus Zeichenstil und Farbe */
export function releaseOf(l: ZoneLook): Release {
  switch (l.ground) {
    case 'quake': return l.pal === 'poison' ? 'root' : l.pal === 'physical' ? 'stone' : 'void';
    case 'plain': return 'stone'; case 'water': return 'water'; case 'fire': return 'fire'; case 'frost': return l.pal === 'water' ? 'water' : 'ice';
    case 'shadow': case 'void': case 'vortex': return l.pal === 'water' ? 'water' : l.pal === 'spirit' ? 'soul' : 'void'; case 'storm': return 'storm'; case 'soul': return 'soul';
    case 'rune': return l.pal === 'arcane' || l.pal === 'gold' ? 'rune' : l.pal === 'water' || l.pal === 'ice' ? 'ice' : 'void';
    case 'wave': return l.pal === 'water' ? 'water' : l.pal === 'physical' ? 'stone' : l.pal === 'fire' ? 'fire' : 'void';
    default: return 'none';
  }
}
/** Zeichnet die Säule selbst? (zones.ts stellt dafür eine aufrechte Zeichnung) */
export const hasColumn = (l: ZoneLook) => releaseOf(l) === 'water' && l.ground !== 'wave';
export interface Place { x: number; z: number; rot: number; shape: Shape; area: number; reach: number }
/** i-ter von n Punkten in der Form, dazu Abstand 0..1 vom Ursprung (Reihenfolge der Front) */
const SPOT = { x: 0, z: 0, far: 0 }; // wiederverwendet: gleich auslesen, nicht aufheben
export function spot(p: Place, i: number, n: number, edge = 0.3): { x: number; z: number; far: number } {
  const s = p.shape, u = (i * 0.618034 + p.x * 0.37) % 1, U = u < 0 ? u + 1 : u, j = (i + 0.5) / n; let lx: number, lz: number, far: number;
  if (s.k === 'rect') { const w = Math.max(0, s.w / 2 - edge), len = Math.max(0.1, s.l - edge * 2); lx = (i % 2 ? 1 : -1) * w * (0.25 + 0.75 * U); lz = (s.offset ?? 0) + edge + len * j; far = j; }
  else { const inner = s.k === 'ring' ? s.inner + edge * 0.5 : 0, R = Math.max(inner, s.r - edge), r = s.k === 'ring' ? inner + (R - inner) * U : R * Math.sqrt(j), a = s.k === 'cone' ? (U - 0.5) * s.arc * 0.86 : s.k === 'ring' ? j * 6.283 : i * 2.39996 + p.z; lx = Math.sin(a) * r; lz = Math.cos(a) * r + (s.k === 'circle' ? s.offset ?? 0 : 0); far = r / Math.max(0.1, s.r); }
  const sn = Math.sin(p.rot), cs = Math.cos(p.rot); SPOT.x = p.x + cs * lx + sn * lz; SPOT.z = p.z - sn * lx + cs * lz; SPOT.far = far; return SPOT;
}

/** Feuert der Boden an vielen Stellen zugleich, trägt nur jede dritte Fläche den vollen Stoff */
export function createRelease(kit: FxKit) {
  let stamp = -9, busy = 0;
  /* bare: der Körper der Zone wird schon gezeichnet, hier fliegt nur loses Zeug */ return (p: Place, l: ZoneLook, now: number, burst: boolean, bare = false) => {
    const kind = releaseOf(l); if (kind === 'none') return; if (now - stamp > 0.12 || now < stamp) { stamp = now; busy = 0; } const nth = busy++, share = nth < 3 ? 1 : nth % 3 === 0 ? 0.8 : 0.3, [core, main, dark] = palHex(l.pal);
    const n = Math.max(2, Math.min(9, Math.round((3 + p.area * 0.45) * share * (burst ? 1 : 0.7)))), small = p.shape.k === 'rect' ? Math.min(1, 0.55 + p.shape.w * 0.2) : p.shape.k === 'ring' ? 0.9 : Math.min(1.35, 0.6 + p.shape.r * 0.24);
    const grow = (shape: SolidShape, m: number, size: [number, number], width: number, lean: [number, number], color: string, lo: string, o: { life?: number; travel?: number; hdr?: number } = {}) => { if (bare) return; for (let i = 0; i < m; i++) { const q = spot(p, i, m); if (kit.forms?.crowded(q.x, q.z, 0.8)) continue; kit.rise({ shape, n: 1, x: q.x, z: q.z, dir: p.shape.k === 'rect' ? p.rot + (i % 2 ? 1.3 : -1.3) : undefined, lean, delay: q.far * (o.travel ?? 0.1), time: 0.08, life: [(o.life ?? 0.85) * 0.85, (o.life ?? 0.85) * 1.2], size: [size[0] * small, size[1] * small], width, color, lo, hdr: o.hdr }); } };
    const fly = (shape: SolidShape, m: number, up: [number, number], size: [number, number], color: string, lo: string, hdr = 1, g = 14) => { const c = Math.max(1, Math.round(m * share / 2)); for (let i = 0; i < c; i++) { const q = spot(p, i * 2 + 1, c * 2); kit.debris({ shape, n: 2, x: q.x, y: 0.2, z: q.z, r: 0.2, speed: [0.5, 2.2], up, gravity: g, delay: q.far * 0.1, life: [0.75, 1.15], size, color, lo, hdr }); } };
    const cloud = (m: number, color: string, color2: string, size: [number, number], up: [number, number] = [0.3, 1]) => { const c = Math.max(1, Math.round(m * share / 2)); for (let i = 0; i < c; i++) { const q = spot(p, i * 2, c * 2); kit.emit({ sprite: SPR.smoke, n: 2, x: q.x, y: 0.3, z: q.z, r: 0.35, speed: [0.5, 1.6], up, drag: 2.6, delay: q.far * 0.1, life: [0.55, 0.95], size: [size[0] * small, size[1] * small], grow: 1.6, color, color2, alpha: 0.85, spin: 0.6 }); } };
    switch (kind) {
      case 'stone': grow('slab', n, [0.34, 0.6], 0.2, [0.5, 1], MATTER.physical.color, MATTER.physical.lo, { life: 1.05, travel: 0.16 }); fly('rock', 6 + p.area * 0.35, [3.5, 6.5], [0.08, 0.2], MATTER.physical.color, MATTER.physical.lo); cloud(6 + p.area * 0.4, TINT.dust, TINT.dustLo, [0.55, 0.95]); break;
      case 'root': grow('thorn', n + 2, [0.8, 1.6], 0.13, [0.1, 0.5], '#8fae58', '#2c3d16', { life: burst ? 1 : 1.2, travel: 0.14 }); fly('rock', 5, [2.5, 5], [0.06, 0.15], '#8a7a62', '#3a3024'); cloud(4 + p.area * 0.2, '#b9ae8a', '#6a6248', [0.45, 0.8]); break;
      case 'water': fly('drop', 12 + p.area * 0.5, [4, 7.5], [0.13, 0.3], '#a8def0', '#2d5f78'); for (let i = 0, c = Math.ceil(Math.min(7, 2 + p.area * 0.12) * share); i < c; i++) { const q = spot(p, i * 2 + 1, c * 2); kit.decal({ sprite: SPR.splat, x: q.x, z: q.z, r: 0.35 + 0.3 * ((i * 0.618) % 1), rot: i * 2.4, color: '#e4f4fa', life: 0.55, alpha: 0.7, from: 0.35 }); } /* Schaum liegt als flacher Spritzer, keine Kugeln */ break;
      case 'fire': grow('slab', Math.ceil(n * 0.35), [0.24, 0.42], 0.2, [0.5, 0.9], MATTER.fire.color, MATTER.fire.lo, { life: 0.9 }); fly('rock', 4 + p.area * 0.08, [4, 7.5], [0.07, 0.16], MATTER.fire.color, MATTER.fire.lo, 1.15); cloud(4 + p.area * 0.14, TINT.smoke, TINT.smokeLo, [0.6, 1.05], [1.2, 2.4]);
        for (let i = 0; i < Math.ceil(4 * share); i++) { const q = spot(p, i, 4); kit.emit({ sprite: SPR.streak, n: 4, x: q.x, y: 0.4, z: q.z, r: 0.4, speed: [0.4, 1.8], up: [3, 6.5], gravity: 3, drag: 1.2, life: [0.5, 1], size: [0.14, 0.26], stretch: 1.4, color: core, color2: main, hdr: 2.2 }); } break;
      case 'ice': grow('crystal', n, [0.6, 1.3], 0.2, [0.1, 0.5], MATTER.ice.color, MATTER.ice.lo, { travel: 0.12 }); fly('crystal', 6 + p.area * 0.2, [2.5, 5.5], [0.08, 0.18], MATTER.ice.color, MATTER.ice.lo); cloud(4, '#d2e6f0', '#7fa8c8', [0.5, 0.8]); break;
      case 'void': { // erst stürzt alles nach innen, dann stechen schwarze Zacken
        const c = spot(p, 0, 1, 0), rad = p.shape.k === 'rect' ? 0 : p.shape.r; if (rad && share > 0.5) kit.emit({ sprite: SPR.ash, n: 9, x: c.x, y: 0.5, z: c.z, r: rad * 0.95, rim: true, speed: [-rad * 7, -rad * 5], life: 0.14, size: [0.5, 0.8], stretch: 0.9, color: '#2a0d4c', color2: TINT.ink });
        grow('spike', n + 1, [0.75, 1.5], 0.15, [0.05, 0.5], l.pal === 'fire' ? '#d8743a' : '#7440b4', '#120620', { travel: 0.12, hdr: 1.1 }); fly('splinter', 7 + p.area * 0.25, [2, 5], [0.14, 0.32], '#9a5cff', '#1a0630', 1.2, 8); cloud(4 + p.area * 0.2, '#2a0f48', TINT.ink, [0.5, 0.85]); break; }
      case 'storm': for (let i = 0; i < Math.ceil(5 * share); i++) { const a = spot(p, i, 5), b = spot(p, i + 2, 5); kit.beam(a.x, 0.1, a.z, b.x, 0.5 + Math.random(), b.z, main, 0.1, 0.16 + Math.random() * 0.14, 0.6); } fly('rock', 5, [3, 6], [0.06, 0.14], '#8a8494', '#3a3440'); break;
      case 'rune': grow('crystal', n, [0.45, 0.95], 0.18, [0.1, 0.45], l.pal === 'gold' ? '#f2c25e' : MATTER.arcane.color, l.pal === 'gold' ? '#7a4a12' : MATTER.arcane.lo, { hdr: 1.15 }); fly('crystal', 6 + p.area * 0.2, [2, 5], [0.08, 0.17], l.pal === 'gold' ? '#f2c25e' : MATTER.arcane.color, l.pal === 'gold' ? '#7a4a12' : MATTER.arcane.lo, 1.15, 10); break;
      case 'soul': grow('claw', n, [0.8, 1.25], 0.1, [-0.25, 0.05], MATTER.spirit.color, MATTER.spirit.lo, { life: 1.1, hdr: 1.1 }); for (let i = 0; i < Math.ceil(4 * share); i++) { const q = spot(p, i, 4); kit.emit({ sprite: SPR.flame, n: 2, x: q.x, y: 0.4, z: q.z, r: 0.3, up: [1.8, 3.4], life: [0.45, 0.8], size: [0.4, 0.75], grow: 0.4, color: main, color2: dark, hdr: 1.5 }); } break;
    }
  };
}
