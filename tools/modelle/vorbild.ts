/** Das bisherige Modell im Spiel: An ihm misst der Umwandler Skelett, Größe und Dicke der Knochen. */
import '../../src/data/items';
import * as THREE from 'three';
import type { FigureLook } from '../../src/contracts/sim';
import { lookedUp } from '../../src/data/items/looks/solids';
import { THEMES } from '../../src/render/environment/theme';
import { figureModel, kindOf, type FigureKind } from '../../src/render/figures';
import { bipedRig, body } from '../../src/render/figures/core/rig';
import { bakeNow, Sculpt } from '../../src/render/figures/core/sculpt';
import { drawSolids, paintsFor } from '../../src/render/figures/gear/forge';
import type { FigureModel } from '../../src/render/figures/model';
import { HERO_MODELS } from '../../src/render/figures/models';
import { loadAllPacks } from '../../src/render/figures/packs';
import { girl } from '../../src/render/film/cast/girl';
import { karhaz } from '../../src/render/film/cast/karhaz';
import { keeper } from '../../src/render/film/cast/keeper';
import '../../src/render/environment/objects/kinds'; // Modelle der benutzbaren Dinge
import { propGeometry } from '../../src/render/props';
/* Randkulissen (bt_…, bw_… usw.) melden sich dort an */ import '../../src/render/environment/borders';
import { hashString } from '../../src/core/rng';
import { Geo } from '../../src/render/geo/Geo';
import type { Keep } from '../../src/render/imported/format';
import { replacedPoints } from '../../src/render/imported/keep';
import { findDef } from '../../src/render/props';
import { Kit } from '../../src/render/props/kit';
import type { Settings, Vec3 } from './angaben';

export interface Template { geometry: THREE.BufferGeometry; /** nur Figuren */ figure?: FigureModel; triangles: Vec3; least: [number, number]; /** Knochen, die das Spiel weiter selbst zeichnet */ own: string[] }
/** Zieldreiecke nah, Spielansicht, fern je Figurenart; im Spiel kommt die Waffe eines Helden noch dazu */
const FIGURE_GOALS: Record<FigureKind, Vec3> = { hero: [8000, 5400, 3000], mate: [7500, 5000, 3000], ally: [7000, 4000, 2600], foe: [5000, 2600, 1700], giant: [5000, 3000, 2200], boss: [10500, 7500, 4600] };
/** Waffen und schwebende Foki der Helden: Sie wechseln mit der Ausrüstung */
const HERO_WEAPONS = ['wpnR', 'wpnL', 'x_core', 'x_ring', 'x_bit*', 'x_book', 'x_orb', 'x_nock'];
const WEAPON: Record<string, FigureLook['weapon']> = { guardian: 'sword_shield', shade: 'daggers', arcanist: 'staff', soulcaller: 'soulstaff', c_guardian: 'sword_shield', c_arcanist: 'staff', c_hunter: 'bow', c_healer: 'soulstaff' };

/** Darsteller, die nur der Film kennt, mit ihrem Bauplan. Im Spiel stehen sie nicht im Vorrat der Figuren; ihre Datei liegt allein in imported/close. */
export const FILM: Record<string, () => FigureModel> = { film_karhaz: () => karhaz(false, 1), film_linn: () => girl('linn', 1), film_keeper_b: () => keeper(false, 1), film_keeper_s: () => keeper(true, 1) };

export const lookOf = (s: Pick<Settings, 'id' | 'look'>): FigureLook => ({ weapon: WEAPON[s.id.split('@')[0]!] ?? 'none', armorTier: 2, weaponTier: 2, tint: '#5a3fa0', ...s.look });
/** Teil eines Gegenstands: `id`, `id#side`, `id#shoulder`, `id#back` */
export function itemGeometry(id: string): THREE.BufferGeometry {
  const [base = '', part] = id.split('#'), look = lookedUp(base)?.look?.(); if (!look) throw new Error(`Gegenstand ${base} hat kein eigenes Aussehen`);
  const items = part === 'side' ? look.side : part === 'shoulder' ? look.spots?.shoulder : part === 'back' ? look.spots?.back : look.main; if (!items) throw new Error(`Gegenstand ${base} hat kein Teil ${part}`);
  const s = new Sculpt(bipedRig(body({})), 1), g = s.finish({ ao: 0 }); drawSolids(s, 'chest', items, paintsFor(look, 2)); bakeNow(g); return g;
}
/** Bauplan einer Requisite ohne die Teile, die neben dem neuen Modell bleiben */
function remaining(kind: string, variant: number, keep: Keep[]): THREE.BufferGeometry {
  const geo = new Geo(hashString(kind) % 997); findDef(kind)!.build(new Kit(geo, THEMES.woods, hashString(kind) + variant * 101, variant), variant);
  return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(replacedPoints(geo, keep), 3));
}
export async function templateOf(s: Settings): Promise<Template> {
  if (s.kind === 'item') return { geometry: itemGeometry(s.id), triangles: [1400, 800, 400], least: [0, 0], own: [] };
  if (s.kind === 'prop') { const [kind = '', variant = '0'] = s.id.split('/'); return { geometry: s.keep ? remaining(kind, +variant, s.keep) : propGeometry(kind, +variant, THEMES.woods), triangles: [3000, 1500, 700], least: [0, 0], own: [] }; }
  const actor = FILM[s.id]?.();
  if (actor) { bakeNow(actor.geometry); return { geometry: actor.geometry, figure: actor, triangles: FIGURE_GOALS.boss, least: [0.0012, 0.006], own: [] }; }
  await loadAllPacks(); const id = s.id.split('@')[0]!, figure = figureModel(id, lookOf(s), 1), kind = kindOf(id);
  if (figure.key.startsWith('lost') && id !== 'lost') throw new Error(`Figur ${id} gibt es nicht`);
  return { geometry: figure.geometry, figure, triangles: FIGURE_GOALS[kind], least: kind === 'foe' ? [0.003, 0.012] : [0.0012, 0.006], own: id in HERO_MODELS ? HERO_WEAPONS : [] };
}
