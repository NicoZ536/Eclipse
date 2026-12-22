import type { LightPlacement, PropPlacement } from '../../contracts/sim';
import type { Theme } from './theme';

type L = [y: number, color: 'warm' | 'glow' | string, intensity: number, range: number, flicker: number];
/** Nur Arten ohne eigenes Licht im Generator (LIGHT in sim/world/gen/canvas.ts): Fehlt dort eines, wurde es mit `light: false` bewusst gelöscht. */
const T: Record<string, L> = { rune_stone: [1.2, 'glow', 6, 6, 0.1], monolith: [1.6, 'glow', 6, 6, 0.1], altar: [1.2, 'glow', 5, 5, 0.1], charred_tree: [0.8, '#ff5a1e', 4, 4, 0.4], coral: [0.5, 'glow', 3, 4, 0.05], tree_giant: [1.4, 'glow', 5, 6, 0.05] };
/** Standardlicht eines leuchtenden Modells. */
export function propLight(p: PropPlacement, t: Theme): LightPlacement | null { const l = T[p.kind]; if (!l) return null; return { x: p.x + Math.sin(p.rot) * 0.3, z: p.z + Math.cos(p.rot) * 0.3, y: l[0] * p.scale, color: l[1] === 'warm' ? t.warm : l[1] === 'glow' ? t.glow : l[1], intensity: l[2], range: l[3], flicker: l[4] }; }
