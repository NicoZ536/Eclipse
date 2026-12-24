/** Effekte der Funde und Ereignisse aus der Wüste am Leuchtturm: Lichtbahnen, Linse, Kasimirs Kette, dazu brennendes Öl und die Glocke in der Zuflucht. */
import type { SimEvent } from '../../../contracts/sim';
import { SPR, type FxKit } from '../types';
import { peal } from './doors';
import type { Stage } from './util';

type FxEv = Extract<SimEvent, { type: 'fx' }>;
type Draw = (st: Stage, e: FxEv) => void;
const DAY = '#ffe2a0', CORE = '#fffbe8', BRASS = '#ffd27a', STEEL = '#b9b4c4', EMBER = '#ff9a3c';
const end = (e: FxEv) => ({ x: e.x2 ?? e.x, z: e.z2 ?? e.z });
/** Punkte in gleichem Abstand auf der Strecke des Ereignisses */
const along = (e: FxEv, gap: number, fn: (x: number, z: number, i: number) => void) => { const q = end(e), d = Math.hypot(q.x - e.x, q.z - e.z), n = Math.max(1, Math.round(d / gap)); for (let i = 0; i <= n; i++) fn(e.x + ((q.x - e.x) * i) / n, e.z + ((q.z - e.z) * i) / n, i); };
/** Lichtbahn: breiter warmer Streifen am Boden, darüber ein heller Kern, Staub glitzert darin */
function lane(k: FxKit, e: FxEv, w: number, life: number, y = 0.9, dust = 1) {
  const q = end(e), d = Math.atan2(q.x - e.x, q.z - e.z), l = Math.hypot(q.x - e.x, q.z - e.z); if (l < 0.3) return;
  k.beam(e.x, y, e.z, q.x, y * 0.75, q.z, DAY, w * 0.7, life, 0); k.beam(e.x, y, e.z, q.x, y * 0.75, q.z, CORE, w * 0.22, life * 0.8, 0); k.lance(e.x, 0.12, e.z, d, l, w, BRASS, life * 1.3, 1.3);
  if (dust) along(e, 1.1 / dust, (x, z) => k.emit({ sprite: SPR.star, n: 1, x, y: 0.7, z, r: w * 0.8, up: [0.2, 0.7], life: [0.35, 0.7], size: [0.1, 0.22], color: DAY, hdr: 1.6 }));
}
const sparks = (k: FxKit, x: number, y: number, z: number, n: number, color = BRASS) => k.emit({ sprite: SPR.streak, n, x, y, z, r: 0.15, speed: [1.5, 4], up: [0.8, 2.6], gravity: 7, life: [0.2, 0.45], size: [0.08, 0.17], stretch: 1.4, color, hdr: 2 });
export const LIGHT_RELIC_FX: Record<string, Draw> = {
  // ---------------------------------------------------------------- Ereignisse
  light_lane({ k }, e) { lane(k, e, e.r, 0.5, 1.4, e.r > 0.4 ? 1 : 0.5); },
  oil_flare(st, e) {
    const k = st.k; k.emit({ sprite: SPR.glow, n: 14, x: e.x, y: 0.4, z: e.z, r: e.r * 0.5, speed: [0.5, 2.2], up: [1.4, 3.8], drag: 1.2, life: [0.35, 0.8], size: [0.35, 0.8], color: '#ffd58a', color2: EMBER, hdr: 1.8 }); sparks(k, e.x, 0.5, e.z, 12, EMBER);
    k.emit({ sprite: SPR.smoke, n: 7, x: e.x, y: 0.9, z: e.z, r: e.r * 0.4, up: [0.9, 1.8], life: [0.8, 1.4], size: [0.5, 0.9], grow: 1.8, color: '#5a4c48', color2: '#2c2428', alpha: 0.6 }); k.decal({ sprite: SPR.splat, x: e.x, z: e.z, r: e.r * 0.9, color: '#2a1a14', life: 4 }); st.light(e.x, 1.2, e.z, EMBER, 30, e.r + 6, 0.5);
  },
  home_bell({ k }, e) { peal(k, e.x, 2.1, e.z, e.r, 3); },
  // ---------------------------------------------------------------- Funde
  /** Zunft der Lampenmacher: Die Spiegel blitzen, dann liegt die Bahn */
  mirror_flash(st, e) { const k = st.k; for (const o of [-0.5, 0, 0.5]) k.emit({ sprite: SPR.star, n: 1, x: e.x + Math.cos(e.dir ?? 0) * o, y: 1.7 - Math.abs(o) * 0.5, z: e.z - Math.sin(e.dir ?? 0) * o, life: 0.3, size: 0.75, color: CORE, hdr: 2.4 }); lane(k, e, e.r, 0.34, 1.3, 1.4); st.light(e.x, 1.5, e.z, DAY, 26, 9, 0.35); },
  /** Nesrins Linse ist voll: ein Ring zieht sich zum Punkt zusammen */
  lens_ready(st, e) { const k = st.k; k.decal({ sprite: SPR.ring, x: e.x, z: e.z, r: e.r * 1.2, color: DAY, life: 0.55, hdr: 1.6, from: 1.5, form: 0 }); k.emit({ sprite: SPR.star, n: 1, x: e.x, y: 1.35, z: e.z, life: 0.5, size: 0.7, color: CORE, hdr: 2.2, spin: 1 }); k.emit({ sprite: SPR.glow, n: 6, x: e.x, y: 1.2, z: e.z, r: 0.7, rim: true, speed: [-1.6, -0.9], life: [0.3, 0.45], size: [0.12, 0.22], color: BRASS, hdr: 1.6 }); },
  lens_beam(st, e) { const k = st.k, q = end(e); lane(k, e, e.r * 0.8, 0.42, 1.15, 1.6); sparks(k, q.x, 0.8, q.z, 9); k.decal({ sprite: SPR.splat, x: q.x, z: q.z, r: 0.8, color: '#3a2216', life: 2.4 }); st.light(e.x, 1.4, e.z, DAY, 30, 10, 0.4); k.ctx.kick(e.dir ?? 0, 0.08); },
  /** Der kreisende Strahl: Jedes Stück bleibt kurz stehen, so entsteht ein Fächer */
  daylight_sweep({ k }, e) { const q = end(e); lane(k, e, e.r * 0.9, 0.3, 1.5, 0.35); k.emit({ sprite: SPR.glow, n: 1, x: q.x, y: 0.5, z: q.z, life: 0.35, size: 0.7, color: DAY, hdr: 1.3 }); },
  chain_bind(st, e) { const k = st.k, q = end(e); LIGHT_RELIC_FX.chain_taut!(st, e); for (const p of [e, q]) { sparks(k, p.x, 0.9, p.z, 8, STEEL); k.decal({ sprite: SPR.ring, x: p.x, z: p.z, r: 0.9, color: BRASS, life: 0.45, hdr: 1.3, from: 0.4, form: 0 }); } },
  /** Kettenglieder zwischen zwei Gegnern; wird alle halbe Sekunde erneuert */
  chain_taut({ k }, e) { const q = end(e); k.beam(e.x, 0.9, e.z, q.x, 0.9, q.z, STEEL, 0.05, 0.55, 0); along(e, 0.42, (x, z, i) => k.emit({ sprite: SPR.ring, n: 1, x, y: 0.9 - (i % 2) * 0.06, z, life: 0.55, size: i % 2 ? 0.16 : 0.24, color: i % 2 ? BRASS : STEEL, hdr: 1, alpha: 0.95, keep: true })); },
};
