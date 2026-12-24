/** Kürzel für die Gegner der Wüste: je Art eine Datei mit Werten, Angriffen, Hirn und Verhalten im Licht (`onLit` aus world/beam). */
import type { EffectDef, EnemyDef, HitSpec } from '../../../contracts/defs';
import type { Element, EnemyId } from '../../../contracts/ids';
import type { Actor } from '../../../contracts/sim';
import type { World } from '../../World';
import { Enemies, reg } from '../../registry';
import { blocksShot } from '../../movement';
import { isLit, litSoon, shadedFrom } from '../../world/beam';
import { navOf } from '../nav';

type Row = Omit<EnemyDef, 'id' | 'name' | 'desc' | 'family' | 'role' | 'brain' | 'scale' | 'armor' | 'keep'> & Partial<Pick<EnemyDef, 'scale' | 'armor' | 'keep' | 'brain'>>;
export const enemy = (id: EnemyId, name: string, desc: string, family: EnemyDef['family'], role: EnemyDef['role'], r: Row) => reg(Enemies, { id, name, desc, family, role, brain: id, scale: 1, armor: 8, keep: 1.4, ...r });
export const res = (o: Partial<Record<Element, number>>) => o;
export const cone = (r: number, arc: number, damage: number, o: Partial<HitSpec> = {}): HitSpec => ({ at: 0, shape: { k: 'cone', r, arc }, damage, knockback: 0.4, ...o });
export const circle = (r: number, damage: number, offset = 0, o: Partial<HitSpec> = {}): HitSpec => ({ at: 0, shape: { k: 'circle', r, offset }, damage, knockback: 1.2, ...o });
export const lane = (l: number, w: number, damage: number, o: Partial<HitSpec> = {}): HitSpec => ({ at: 0, shape: { k: 'rect', l, w }, damage, knockback: 0.6, ...o });

/** Hängt eine dauerhafte Eigenschaft an, einmal. */
export function trait(a: Actor, def: EffectDef) { const l = (a.mem.fx ??= []) as { def: EffectDef; value: number }[]; if (!l.some((e) => e.def === def)) l.push({ def, value: 1 }); }
/** So weit reicht eine Lichtbahn von hier: bis zur Wand oder bis zum ersten Windstein, der sie abfängt. */
export function rayLen(w: World, x: number, z: number, dir: number, max: number): number {
  const s = Math.sin(dir), c = Math.cos(dir); let l = 0.6; for (; l < max; l += 0.4) { const px = x + s * l, pz = z + c * l; if (blocksShot(w, px, pz, 0.05) || shadedFrom(w, x, z, px, pz)) break; } return Math.round(Math.min(l, max) * 10) / 10;
}
/** Nächster Platz, der dunkel ist und es gleich noch bleibt; null = hier ist es gut oder nirgends in der Nähe dunkel. Gilt eine Weile, damit nicht jeder Schritt sucht. */
export function darkSpot(w: World, a: Actor, soon = 0.8, far = 8): { x: number; z: number } | null {
  const m = a.mem, now = w.state.time; if (now < (m.darkAt ?? 0)) return (m.darkTo as { x: number; z: number } | null) ?? null; m.darkAt = now + 0.35; m.darkTo = null;
  if (!isLit(w, a.x, a.z) && !litSoon(w, a.x, a.z, soon)) return null; const n = navOf(w);
  for (let r = 1.5; r <= far; r += 1.5) for (let i = 0; i < 12; i++) { const an = (i / 12) * Math.PI * 2 + a.id, x = a.x + Math.sin(an) * r, z = a.z + Math.cos(an) * r; if (n.fits(x, z, a.radius) && !litSoon(w, x, z, soon + r / 5) && n.walkable(a.x, a.z, x, z, a.radius)) return (m.darkTo = { x, z }); } return null;
}
