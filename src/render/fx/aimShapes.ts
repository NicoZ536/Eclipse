/**
 * Wahre Formen der eigenen Angriffe für die Zielanzeige am Boden. Was eine Fähigkeit als `hits` beschreibt, kommt von dort; Geschosse, Zonen und Sprünge
 * stehen in der Tabelle, weil ihre Maße im Verhalten stecken. `tests/input.zielform.test.ts` wirkt jede Fähigkeit und vergleicht beides.
 */
import type { AbilityDef } from '../../contracts/defs';
import type { Actor, Shape } from '../../contracts/sim';
import { fv } from '../../sim/combat/effects';

/** Ein Stück der Zielfläche. Ohne Angaben liegt es am Helden und zeigt in Zielrichtung. */
export interface AimPart {
  shape: Shape; /** Drehung gegen die Zielrichtung */ turn?: number; /** seitlicher Versatz */ side?: number; /** Vorstoß bis zum Treffer */ ahead?: number;
  /** am Zielpunkt statt am Helden */ at?: boolean; /** endet an der ersten Wand */ stops?: boolean; /** Explosion am Ende der Bahn, m */ burst?: number;
}
/** Geschosse starten so weit vor dem Helden (sim/combat/kit, bolt) */ const MUZZLE = 0.4;
const shot = (range: number, radius: number, o: Partial<AimPart> = {}): AimPart => ({ shape: { k: 'rect', l: range + MUZZLE, w: radius * 2 }, stops: true, ...o });
const disc = (r: number, at = true): AimPart => ({ shape: { k: 'circle', r }, at });
const cone = (r: number, arc: number, ahead = 0): AimPart => ({ shape: { k: 'cone', r, arc }, ahead });
const spread = (n: number, step: number, range: number, radius: number) => Array.from({ length: n }, (_, i) => shot(range, radius, { turn: (i - (n - 1) / 2) * step }));

type Table = Record<string, (a: Actor, /** Flächenzuwachs durch Talente */ g: number) => AimPart[]>;
const TABLE: Table = {
  // Waffen
  staff_l1: () => [shot(12, 0.45)], staff_l2: () => [shot(12, 0.45)], staff_l3: () => [shot(13, 0.5)],
  runefocus_l1: () => [shot(10, 0.35, { side: 0.3 })], runefocus_l2: () => [shot(10, 0.35, { side: -0.3 })], runefocus_l3: () => [shot(10, 0.35, { side: 0.3 })], runefocus_l4: () => spread(3, 0.35, 10, 0.35),
  crystal_l1: () => [shot(10, 0.4, { burst: 1.8 })], crystal_l2: () => [shot(10, 0.4, { burst: 1.8 })], crystal_l3: () => [shot(10, 0.55, { burst: 2.6 })], crystal_h: () => [disc(3)],
  /* zwei Sicheln nebeneinander, 0,45 m versetzt */ shadowblades_h: () => [shot(9, 1)],
  soulstaff_l1: () => [shot(11, 0.35)], soulstaff_l2: () => [shot(11, 0.35)], /* zwei Strahlen nebeneinander */ soulstaff_l3: () => [shot(11, 0.9)],
  cursedbook_l1: () => [shot(10, 0.35)], cursedbook_l2: () => [shot(10, 0.35)], cursedbook_l3: () => spread(2, 0.5, 10, 0.35),
  // Arkanistin
  arcane_missiles: (a) => (fv(a, 'a_lance') ? [shot(13, 0.9)] : [cone(11, 0.7)]), void_rift: (_a, g) => [disc(4.5 * g)], flame_circle: (a, g) => [disc(3.2 * g, !fv(a, 'a_mantle'))], frost_nova: (_a, g) => [disc(4.5 * g)],
  phase_step: (_a, g) => [disc(2.8 * g, false), { shape: { k: 'rect', l: 6.5, w: 0.9 }, stops: true, burst: 0.8 }], sky_tear: (_a, g) => [disc(5 * g)], starfall: (a, g) => [disc((fv(a, 'a_split') ? 5 : 4) * g)],
  // Vernichter und Paladin
  shield_bash: (_a, g) => [cone(2.8 * g, 1.9, 1.4)], earthsplitter: (_a, g) => [{ shape: { k: 'rect', l: 7.5 * g, w: 2.4 * g } }], /* Weg plus halbe Breite des Rempelns */ iron_charge: (_a, g) => [{ shape: { k: 'rect', l: 7.5 + 1.3 * g, w: 2.6 * g }, stops: true }],
  warding_banner: (a, g) => { const own = !!fv(a, 'g_banner_carried'); return [disc(4.5 * g * (own ? 0.75 : 1), !own)]; }, judgement_leap: (_a, g) => [disc(3.5 * g)],
  // Schatten
  deathblades: (_a, g) => [cone(3.6 * g, 2.8, 0.6)], venom_fan: (a, g) => { const n = 5 + fv(a, 's_fan_more'); return spread(n, Math.min(0.2, 1.7 / n), 9, 0.3 * g); }, shadow_snare: (_a, g) => [disc(2.5 * g)],
  // Druidin und Nekromant
  soul_spark: () => [shot(14, 0.4)], spirit_guardian: (_a, g) => [disc(4 * g)], lament: (a, g) => [fv(a, 'c_lament_round') ? disc(5 * g, false) : cone(6 * g, 1.7)], soul_well: (_a, g) => [disc(4.5 * g)], grave_grasp: (_a, g) => [disc(3.2 * g)],
  // Spezialgegenstände
  sp_firebomb: () => [disc(2.9)], sp_smoke: () => [disc(3.6)], sp_frostflask: () => [disc(3.2)], sp_lantern: () => [disc(5)], sp_mirror: () => [{ shape: { k: 'rect', l: 12, w: 2 } }],
};
const grown = (s: Shape, g: number): Shape => (g === 1 ? s : s.k === 'rect' ? { ...s, l: s.l * g, w: s.w * g } : { ...s, r: s.r * g });

/** Teile der Zielfläche. Zielt die Fähigkeit auf einen Einzelnen, bleibt die Liste leer: Dann zeichnet die Anzeige Faden und Marke. */
export function aimParts(d: AbilityDef, a: Actor): AimPart[] {
  const g = 1 + fv(a, `area_${d.id}`) / 100, own = TABLE[d.id]; if (own) return own(a, g); if (d.aim === 'target') return [];
  const out: AimPart[] = [];
  for (const h of d.hits ?? []) {
    const at = h.origin === 'aim', ahead = at || !d.lunge || d.active <= 0 ? 0 : d.lunge * Math.min(1, h.at / d.active), last = out.at(-1);
    // Mehrere Hiebe derselben Form zählen einmal, vom letzten (weitesten) aus
    if (last && last.at === at && JSON.stringify(last.shape) === JSON.stringify(grown(h.shape, g))) last.ahead = ahead; else if (out.length < 3) out.push({ shape: grown(h.shape, g), at, ahead });
  }
  return out.length ? out : [d.aim === 'point' ? disc(2.5) : { shape: { k: 'rect', l: d.range, w: 1 } }];
}
