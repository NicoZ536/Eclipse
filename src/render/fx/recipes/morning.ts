/** Land im Morgen: Tuch fällt, Laden schlägt auf, ein Platz wird verhängt, ein Verlorener legt sich hin. Leinen und Licht, nichts knallt. */
import type { SimEvent } from '../../../contracts/sim';
import { SPR, type FxKit } from '../types';
import { cloud, flakes, shreds, STAUB, type Tone } from './doors';
import { rnd, TAU, type Stage } from './util';

type FxEv = Extract<SimEvent, { type: 'fx' }>;
const TUCH: Tone = ['#efe5cf', '#a79fb0'], HOLZ: Tone = ['#96a2ba', '#454e68'], GOLD = '#ffd27a', LICHT = '#fff0c4', sin = Math.sin, cos = Math.cos;
/** Stäubchen, die im neuen Licht aufleuchten und langsam steigen */
const dustlight = (k: FxKit, x: number, z: number, r: number, n: number, delay = 0) => k.emit({ sprite: SPR.glow, n, x, y: 0.4, z, r, delay: [delay, delay + 0.5], speed: [0, 0.3], up: [0.3, 1.1], life: [1.1, 2], size: [0.06, 0.13], color: LICHT, color2: GOLD, hdr: 1.6 });
/** Ein Lichtring läuft hinaus: So weit reicht der neue helle Platz */
const spread = (k: FxKit, x: number, z: number, r: number, life = 0.8) => k.decal({ sprite: SPR.ring, x, z, r, color: GOLD, life, hdr: 1.4, from: 0.12, form: 0 });

export const MORNING_FX: Record<string, (st: Stage, e: FxEv) => void> = {
  /** Der Stoff reißt oben ab, fällt mit Wucht und wirft Staub auf; dann ist es hell */
  cloth_torn(st, e) {
    const k = st.k, { x, z } = e; flakes(k, x, z, 5, 0.26, TUCH, { y: 2.3, r: 1, speed: 1.6, up: 1.4 }); shreds(k, x, z, 6, 0.2, ['#c7a768', '#6a5638'], { y: 2.5, r: 1, speed: 2.4, up: 2 });
    st.later(0.38, () => { cloud(k, x, z, 12, 1.05, STAUB, { r: 1, speed: 3, up: 0.7, life: 0.9 }); k.ctx.shake(x, z, 0.1); }); st.later(0.16, () => { k.ctx.lights.flash(x, 2, z, LICHT, 30, 11, 0.7); spread(k, x, z, 5.5); k.pillar(x, z, 6, 1.7, GOLD, 0.7, 1.2); }); dustlight(k, x, z, 3.6, 22, 0.3);
  },
  /** Beide Flügel schlagen gegen die Wand, Farbe blättert ab, Licht schießt hinaus */
  shutter_open(st, e) {
    const k = st.k, { x, z } = e, zone = st.s?.state.zones.find((q) => q.look === 'daylight_beam' && Math.hypot(q.x - x, q.z - z) < 0.5), d = zone?.rot ?? e.dir; flakes(k, x, z, 8, 0.12, HOLZ, { y: 1.5, r: 0.9, speed: 2.6, up: 2.2 }); st.later(0.14, () => { cloud(k, x, z, 6, 0.6, STAUB, { y: 1.4, r: 1, speed: 1.6 }); k.ctx.shake(x, z, 0.08); k.ctx.lights.flash(x, 1.6, z, LICHT, 30, 11, 0.7); });
    if (d === undefined) { dustlight(k, x, z, 2.4, 14); return; } const fx = sin(d), fz = cos(d); for (const o of [-1.1, 0, 1.1]) k.lance(x + fz * o, 0.5 + Math.abs(o) * 0.2, z - fx * o, d, 9, 0.34, GOLD, 0.45, 1.3); for (let i = 1; i < 5; i++) dustlight(k, x + fx * i * 2.4, z + fz * i * 2.4, 1.5, 5, i * 0.08);
  },
  /** Ein Gegner verhängt den Platz: Der Rand zieht sich zusammen, der Stoff fährt hoch. Eine Naht zeigt, wer es war */
  cover_closed(st, e) {
    const k = st.k, { x, z } = e; k.decal({ sprite: SPR.ring, x, z, r: 4.6, color: '#6d7898', life: 0.6, from: 1, alpha: 0.8, form: 0 }); k.emit({ sprite: SPR.ash, n: 12, x, y: 0.4, z, r: 3.4, rim: true, speed: [-5, -3], up: [0.3, 1.2], drag: 1.2, life: [0.45, 0.7], size: [0.16, 0.3], color: '#8f9cba', color2: '#3a3450', spin: 2 }); flakes(k, x, z, 4, 0.2, TUCH, { y: 1, r: 0.8, speed: 1, up: 4 }); k.emit({ sprite: SPR.smoke, n: 8, x, y: 0.5, z, r: 1, rim: true, up: [0.8, 2.2], life: [0.5, 0.8], size: [0.6, 1], grow: 1.4, color: '#7d86a4', color2: '#3a3450', alpha: 0.7 });
    if (e.x2 !== undefined && e.z2 !== undefined) k.beam(e.x2, 1.6, e.z2, x, 2, z, '#c8cfe0', 0.05, 0.45);
  },
  /** Ein Verlorener erinnert sich, legt sich hin und schläft. Kein Blitz, kein Knall: Licht steigt still auf, ein paar Blüten bleiben zurück */
  laid_to_rest(st, e) {
    const k = st.k, { x, z } = e, a = rnd(0, TAU); k.decal({ sprite: SPR.soft, x, z, r: 1.5, color: LICHT, life: 2.6, alpha: 0.55, from: 0.5, add: 0.6 }); k.decal({ sprite: SPR.ring, x, z, r: 1.35, color: GOLD, life: 2.4, alpha: 0.7, from: 0.7, form: 0 }); k.pillar(x, z, 5.5, 0.75, LICHT, 2, 0.95);
    for (let i = 0; i < 4; i++) st.later(0.2 + i * 0.34, () => k.emit({ sprite: SPR.glow, n: 4, x, y: 0.25, z, r: 0.6, speed: [0, 0.08], up: [0.5, 1], life: [1.6, 2.4], size: [0.08, 0.16], color: LICHT, color2: GOLD, hdr: 1.5 }));
    k.emit({ sprite: SPR.leaf, n: 7, x, y: 1.7, z, r: 0.8, delay: [0.3, 1], speed: [0.05, 0.35], up: [-0.1, 0.2], gravity: 0.5, life: [1.7, 2.6], size: [0.11, 0.18], color: '#f6eed8', color2: '#e8c878', spin: 1.2 }); st.later(0.5, () => k.decal({ sprite: SPR.star, x: x + sin(a) * 0.3, z: z + cos(a) * 0.3, r: 0.42, color: '#f4e6b8', life: 2.6, alpha: 0.7, from: 0.6 })); k.ctx.lights.flash(x, 1.4, z, LICHT, 7, 6, 2);
  },
};
