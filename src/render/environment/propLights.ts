import type { LightPlacement, PropPlacement } from '../../contracts/sim';
import type { Theme } from './theme';

type L = [y: number, color: 'warm' | 'glow' | string, intensity: number, range: number, flicker: number];
const T: Record<string, L> = { campfire: [0.9, 'warm', 26, 13, 0.5], torch: [2, 'warm', 14, 9, 0.5], brazier: [1.5, 'warm', 15, 11, 0.5], lantern: [1.9, 'warm', 9, 7, 0.15], candles: [0.6, 'warm', 5, 5, 0.5], crystal_blue: [0.9, '#4fb8ff', 10, 7, 0.1], crystal_violet: [0.9, '#a85bff', 10, 7, 0.1], rune_stone: [1.2, 'glow', 6, 6, 0.1], rift: [1.4, '#b04bff', 12, 9, 0.35], monolith: [1.6, 'glow', 6, 6, 0.1], eclipse_shard: [1.2, '#b04bff', 9, 8, 0.2], lava_vent: [0.5, '#ff5a1e', 16, 8, 0.4], mushroom_glow: [0.5, 'glow', 5, 5, 0.05], forge_ruin: [1, '#ff6a24', 14, 8, 0.4], altar: [1.2, 'glow', 5, 5, 0.1], charred_tree: [0.8, '#ff5a1e', 4, 4, 0.4], coral: [0.5, 'glow', 3, 4, 0.05], tree_giant: [1.4, 'glow', 5, 6, 0.05] };
/** Der Abgrund leuchtet nur in Koronagold und Magenta (GRAFIKSTIL, Abschnitt 8) */
const CITADEL: Record<string, L> = { crystal_blue: [0.9, '#a898bc', 2, 4, 0.05], crystal_violet: [0.9, '#d04bc8', 7, 6, 0.1] };
/** Standardlicht eines leuchtenden Modells (falls die Karte dort keines setzt). */
export function propLight(p: PropPlacement, t: Theme): LightPlacement | null { const l = (t.id === 'citadel' && CITADEL[p.kind]) || T[p.kind]; if (!l) return null; return { x: p.x + Math.sin(p.rot) * 0.3, z: p.z + Math.cos(p.rot) * 0.3, y: l[0] * p.scale, color: l[1] === 'warm' ? t.warm : l[1] === 'glow' ? t.glow : l[1], intensity: l[2], range: l[3], flicker: l[4] }; }
