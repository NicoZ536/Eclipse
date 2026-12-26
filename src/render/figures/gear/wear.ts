/** Getragene Stücke mit eigener Gestalt an der Figur: löst die Kennungen auf und setzt jedes Teil in seinen Rahmen. */
import type { FigureLook, GearSlot } from '../../../contracts/sim';
import { lookedUp, type ItemLook, type Solid } from '../../../data/items/looks/solids';
import type { V3 } from '../core/rig';
import type { Sculpt, Skin } from '../core/sculpt';
import { armFrame, foreFrame } from '../parts/body';
import { importedFile, importedName } from '../../imported';
import { drawSolids, paintsFor, type Paints } from './forge';

export interface Fitted { id: string; kind: string; look: ItemLook; P: Paints }
export type Outfit = Partial<Record<GearSlot, Fitted>>;
/** Rüstung richtet ihren Glanz nach der Brust, Waffe und Nebenhand nach der Waffe: Mehr Stufen kennt das Aussehen nicht. */
export function outfit(look: FigureLook): Outfit {
  const out: Outfit = {}; for (const [slot, id] of Object.entries(look.gear ?? {}) as [GearSlot, string][]) { const b = lookedUp(id), l = b?.look?.(); if (b && l) out[slot] = { id, kind: b.kind, look: l, P: paintsFor(l, slot === 'weapon' || slot === 'offhand' ? look.weaponTier : look.armorTier) }; } return out;
}
/** Maße, an denen sich die Klassen unterscheiden */
export interface Fit { /** Helmzier: Maßstab und Lage zur Schädelmitte */ crest?: { k: number; y?: number; z?: number; tilt?: number }; shoulder?: number; /** Brustfläche: Höhe über dem Brustknochen, Tiefe */ chest?: { y: number; z: number; k?: number }; back?: { y: number; z: number; k?: number } }

/** Dateien aus dem Generator, die dieses Aussehen braucht */
export const gearFiles = (look: FigureLook): string[] => Object.values(look.gear ?? {}).flatMap((id) => (id ? ['', '#side', '#shoulder', '#back'].map((part) => importedName('items', id + part)) : [])).filter(Boolean);
/** Zeichnet ein Stück: aus seiner Datei, sonst aus dem Bauplan. Es bleibt auch an Figuren, deren Körper aus einer Datei kommt. */
export function draw(s: Sculpt, sk: Skin, g: Fitted, items: readonly Solid[]) {
  const { side, spots } = g.look, part = items === side ? '#side' : items === spots?.shoulder ? '#shoulder' : items === spots?.back ? '#back' : '';
  const name = importedName('items', g.id + part), file = name ? importedFile(name) : null;
  s.keep(() => (file ? file.make.drawItem(s, sk, file.data, g.P) : drawSolids(s, sk, items, g.P)));
}

const SHOULDER: Skin = () => ['armL', 0.32, 'shL', 0.68];
/** Helmzier; die Grundform der Klasse (Helm, Kapuze, Haar) zeichnet das Modell selbst */
export function wearCrest(s: Sculpt, g: Fitted, f: Fit['crest'] = { k: 1 }) { const c = s.rig.at('head'); s.at([0, c[1] + s.rig.body.head * 0.44 + (f.y ?? 0), c[2] + (f.z ?? 0)], [f.tilt ?? 0, 0, 0], f.k, () => draw(s, 'head', g, g.look.main)); }
export function wearShoulders(s: Sculpt, g: Fitted, k = 1) { const l = g.look.spots?.shoulder; if (l) s.both(() => armFrame(s, () => s.at([0, 0, 0], [0, 0, -0.12], k, () => draw(s, SHOULDER, g, l)))); }
export function wearChest(s: Sculpt, g: Fitted, f: NonNullable<Fit['chest']>) { const y = s.rig.at('chest')[1] + f.y; s.at([0, y, f.z], [-0.12, 0, 0], f.k ?? 1, () => draw(s, 'chest', g, g.look.main)); }
export function wearBack(s: Sculpt, g: Fitted, f: NonNullable<Fit['back']>) { const l = g.look.spots?.back; if (l) s.at([0, s.rig.at('chest')[1] + f.y, f.z], [0, 0, 0], f.k ?? 1, () => draw(s, 'chest', g, l)); }
export function wearGloves(s: Sculpt, g: Fitted, k = 1) { const L = s.rig.body.armL / 0.27; s.both(() => foreFrame(s, () => s.at([0, 0, 0], [0, 0, 0], [k, L, k], () => draw(s, 'foreL', g, g.look.main)))); }
export function wearLegs(s: Sculpt, g: Fitted, k = 1) { const L = s.rig.body.legU / 0.46; s.both(() => s.at(s.rig.at('legL'), [0, 0, 0], [k, L, k], () => draw(s, 'legL', g, g.look.main))); }
export function wearBoots(s: Sculpt, g: Fitted, k = 1) { const L = s.rig.body.legL / 0.45; s.both(() => s.at(s.rig.at('shinL'), [0, 0, 0], [k, L, k], () => draw(s, 'shinL', g, g.look.main))); }
export const isShield = (g: Fitted | undefined): boolean => g?.kind === 'Schildbeschlag';
/** Nebenhand dort, wo man sie von schräg oben sieht: Banner, Mantel und überzähliger Schild auf dem Rücken, Maske am Kopf, Zaubergerät schwebend auf der freien Seite, der Rest am Gürtel. */
export function stow(s: Sculpt, g: Fitted, f: { hip: V3; back: number; /** freie Seite: 1 links, −1 rechts */ float?: 1 | -1; head?: number }) {
  const put = (sk: Skin, at: V3, rot: V3, k: number) => s.at(at, rot, k, () => draw(s, sk, g, g.look.main)), chest = s.rig.at('chest')[1];
  if (isShield(g)) return put('chest', [0, chest - 0.02, f.back - 0.1], [0.12, Math.PI, 0], 0.92);
  if (g.kind === 'Feldzeichen') return put('chest', [0.24, chest + 0.42, f.back - 0.02], [-0.12, 0.25, -0.16], 1.25);
  if (g.kind === 'Rauchmantel') return put(['chest', 'spine'], [0, chest - 0.06, f.back], [0.1, Math.PI, 0], 1.12);
  if (g.kind === 'Maske') { const h = s.rig.at('head'); return put('head', [(f.head ?? 0.16), h[1] + s.rig.body.head * 0.72, h[2] - 0.02], [-0.55, 1.15, 0.15], 0.56); }
  if (f.float) return put('chest', [f.float * 0.5, chest + 0.16, 0.12], [-0.25, f.float * 0.25, 0], 0.72);
  put(() => ['hips', 0.7, f.hip[0] > 0 ? 'legL' : 'legR', 0.3], [f.hip[0], f.hip[1] - 0.16, f.hip[2]], [-0.15, f.hip[0] > 0 ? 0.95 : -0.95, 0], 0.78);
}
/** Waffe in der Hand; `turn` dreht die Breitseite, wie es der Stil der Klasse verlangt */
export const wield = (s: Sculpt, sk: Skin, g: Fitted, items: readonly Solid[], turn: V3 = [0, 0, 0], k = 1) => s.at([0, 0, 0], turn, k, () => draw(s, sk, g, items));
