/**
 * Namensgebendes, das still verloren ging: Eine Szene wollte es hinstellen, es fand keinen Platz oder wurde weggeräumt, und im Raum steht am Ende keines davon.
 * `GEBIET=skychain [SEEDS=7,11] npx vite-node tests/karten.verloren.ts`
 */
import './helpers';
import { MapCanvas } from '../src/sim/world/gen/canvas';
import { generateLevel } from '../src/sim/world/generator';
import { questCases } from './overlap.maps';

const BIG = /^(well|mast|gearwork|crane|chain_pillar|statue|statue_giant|obelisk|monolith|arch|sun_gate|house_ruin|tower_ruin|gatehouse|tent|sail_tent|stilt_hut|smoke_hut|bell_frame|bell_tower|tree_giant|giant_ribs|giant_skull|hearth|stairs|altar|boat_wreck|ship_stern|sea_stack|cask|telescope|drop_hammer|cold_forge|coach|gallows|palanquin|printing_press|wine_press|judge_seat|stage_arch|great_nail|cargo_basket|frozen_fountain|loom|haystack|farmhouse|glass_kiln|chimney|archive_shelf|cage|swing|sundial|candle_wall|figurehead|anchor|sledge|cart|lantern)$/;
let wanted: { kind: string; x: number; z: number }[] = []; const own = MapCanvas.prototype.prop;
MapCanvas.prototype.prop = function (kind, x, z, o) { if (BIG.test(kind) && (o?.scale ?? 1) >= 0.7) wanted.push({ kind, x, z }); return own.call(this, kind, x, z, o); };
for (const seed of process.env.SEEDS?.split(',').map(Number) ?? [7]) for (const c of questCases(seed).filter((q) => q.spec.regionId === process.env.GEBIET)) {
  wanted = []; const m = generateLevel(c.spec);
  for (const r of m.rooms) { const near = (q: { x: number; z: number }, d: number) => Math.hypot(q.x - r.x, q.z - r.z) < d, there = new Set(m.props.filter((p) => near(p, r.r + 3)).map((p) => p.kind as string)); for (const i of m.interactables) if (near(i, r.r + 3)) there.add(String(i.data.look ?? i.kind)); const lost = [...new Set(wanted.filter((q) => near(q, Math.min(r.r, 11)) && !there.has(q.kind)).map((q) => q.kind))].filter((k) => k !== 'lantern' || /atern/.test(r.name)); if (lost.length) console.log(`${c.name.split('@')[0]}${seed === 7 ? '' : ' ' + seed} | ${r.id} ${r.name} | ${lost.join(', ')}`); }
}
