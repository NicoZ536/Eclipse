/** Wirkungen der Einzelstücke vom Nebelmeer: Netz, Lichtband zwischen Signalfeuern, Flut um den Helden. Die Feuer selbst zeichnet die Fläche `coast_fire`. */
import type { SimEvent } from '../../../contracts/sim';
import { SPR } from '../types';
import { bits, cloud, drops, flakes, sparks, stain, surge, type Tone } from './doors';
import { glint } from './frost';
import { TAU, type Stage } from './util';

type FxEv = Extract<SimEvent, { type: 'fx' }>;
const sin = Math.sin, cos = Math.cos, GISCHT: Tone = ['#eef6f4', '#7fa4a8'], TANG: Tone = ['#9cb060', '#3c5232'], BLEI: Tone = ['#b8bfba', '#3f4a4a'], TAU_GELB = '#d9c08a';
export const SEA_RELIC_FX: Record<string, (st: Stage, e: FxEv) => void> = {
  /** Maschen springen auf und ziehen sich um das Geschoss zusammen */
  net_catch(st, e) {
    const k = st.k, y = 1.15, R = 0.85; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, b = a + 1.9; k.beam(e.x + sin(a) * R, y + cos(a) * R * 0.8, e.z, e.x + sin(b) * R, y + cos(b) * R * 0.8, e.z, TAU_GELB, 0.045, 0.3, 0); }
    k.emit({ sprite: SPR.ring, n: 1, x: e.x, y, z: e.z, life: 0.28, size: 2.1, grow: 0.5, color: TAU_GELB, hdr: 1.3, keep: true }); glint(k, e.x, y, e.z, 1.1, '#fff2d8'); bits(k, e.x, e.z, 6, 0.12, BLEI, { y, dir: e.dir, speed: 4, up: 2.5 }); drops(k, e.x, e.z, 7, 0.18, { y, speed: 3, up: 3 });
  },
  /** Licht läuft auf ganzer Breite von Feuer zu Feuer */
  coast_band(st, e) {
    const k = st.k, X = e.x2 ?? e.x, Z = e.z2 ?? e.z, L = Math.hypot(X - e.x, Z - e.z), d = Math.atan2(X - e.x, Z - e.z), n = Math.max(1, Math.ceil(L / 1.5));
    for (const o of [-1, 1]) k.beam(e.x + cos(d) * o * e.r * 0.55, 0.3, e.z - sin(d) * o * e.r * 0.55, X + cos(d) * o * e.r * 0.55, 0.3, Z - sin(d) * o * e.r * 0.55, '#ffb648', 0.07, 0.42, 0); k.beam(e.x, 1.1, e.z, X, 1.1, Z, '#ffe6b0', 0.13, 0.42, 0);
    for (let i = 0; i <= n; i++) { const t = i / n, x = e.x + (X - e.x) * t, z = e.z + (Z - e.z) * t; k.decal({ sprite: SPR.glow, x, z, r: e.r * 1.25, color: '#ffb648', life: 0.5, hdr: 1.2, alpha: 0.5 }); k.emit({ sprite: SPR.glow, n: 1, x, y: 0.4, z, r: e.r * 0.6, up: [0.8, 1.8], life: [0.35, 0.6], size: [0.1, 0.2], color: '#fff0c4', color2: '#ffb648', hdr: 1.7 }); }
    st.light(e.x + (X - e.x) / 2, 1.2, e.z + (Z - e.z) / 2, '#ffb648', 12, 5 + L / 2, 0.35);
  },
  /** Die Flut steigt aus dem Boden, läuft bis zum Rand und nimmt Tang mit */
  runa_flood(st, e) {
    const k = st.k; surge(st, e.x, e.z, 1, 9, 1.25, e.r * 0.85, 'water', 0.6); st.later(0.12, () => surge(st, e.x, e.z, 0.8, 7, 0.8, e.r * 0.6, 'water', 0.55));
    for (let i = 0; i < 3; i++) k.decal({ sprite: SPR.ring, x: e.x, z: e.z, r: e.r * (1 - i * 0.2), color: '#cfeae8', life: 0.6 + i * 0.12, hdr: 1.3, from: 0.12, form: 0 }); stain(k, e.x, e.z, e.r * 0.85, '#3a6f7c', 1.8, 0.45);
    drops(k, e.x, e.z, 26, 0.28, { speed: 7, up: 6, r: 1.4, rim: true }); cloud(k, e.x, e.z, 10, 0.9, GISCHT, { r: 1.6, speed: 4 }); flakes(k, e.x, e.z, 6, 0.2, TANG, { up: 4, speed: 5 }); sparks(k, e.x, 1.2, e.z, 8, 3, { up: 4 }); k.ctx.shock(e.x, e.z, 0.4);
  },
};
