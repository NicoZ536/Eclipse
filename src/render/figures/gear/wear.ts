/** Getragene Stücke mit eigener Gestalt an der Figur: löst die Kennungen auf und setzt jedes Teil in seinen Rahmen. */
import type { FigureLook, GearSlot } from '../../../contracts/sim';
import { lookedUp, type ItemLook, type Solid } from '../../../data/items/looks/solids';
import type { V3 } from '../core/rig';
import type { Sculpt, Skin } from '../core/sculpt';
import { armFrame, foreFrame } from '../parts/body';
import { importedFile, importedName } from '../../imported';
import { drawSolids, paintsFor, type Paints } from './forge';
import { BodyFit, type Build, type Limb, type Pin, type Seat } from './frames';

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
export function draw(s: Sculpt, sk: Skin, g: Fitted, items: readonly Solid[], /** mit Umrisshülle, gilt nur für Dateien */ line = true) {
  const { side, spots } = g.look, part = items === side ? '#side' : items === spots?.shoulder ? '#shoulder' : items === spots?.back ? '#back' : '';
  const name = importedName('items', g.id + part), file = name ? importedFile(name) : null;
  s.keep(() => (file ? file.make.drawItem(s, sk, file.data, g.P, line) : drawSolids(s, sk, items, g.P)));
}

/** Körpermaße der Helden mit Modelldatei */
export const BUILDS: Record<'guardian' | 'shade' | 'arcanist' | 'soulcaller', Build> = {
  guardian: { skull: { y: 0.12, z: -0.02 }, crest: 1.2, shoulder: 1.2, chest: 1.3, back: 1.1, chestY: 0.1, apron: 0.13, cloak: 0.08, drape: { lid: { at: 0.27, slope: 0.16, down: 0.3 }, over: 0.05, y: -0.09 } },
  shade: { skull: { y: 0.03, z: -0.01, tilt: 0.28 }, crest: 1.2, shoulder: 1.06, chest: 1.05, back: 0.95, chestY: 0.04, cloak: 0.02 },
  arcanist: { skull: { y: 0.09, z: 0 }, crest: 1.05, shoulder: 1.05, chest: 0.9, back: 0.9, chestY: 0.08, skirt: { hem: 0.07, leg: 0.055, long: true }, cloak: 0.08, drape: { lid: { at: 0.265, slope: 0.2, down: 0.32 }, over: 0.075, under: 0.065 } },
  soulcaller: { skull: { y: 0.15, z: -0.03 }, crest: 1.3, shoulder: 1.08, chest: 1, back: 0.85, chestY: 0.02, skirt: { hem: 0.27, leg: 0.085 }, apron: 0.1, behind: 0.15, cloak: 0, drape: { lid: { at: 0.235, slope: 0.165, down: 0.36 }, over: 0.04, y: -0.08 } },
};
/** Sitz am Körper aus der Datei; null am Bauplankörper, dann gelten dessen feste Ansätze */
export function fitting(s: Sculpt, build: Build): BodyFit | null { return s.worn && new BodyFit(s.worn, s.rig, build); }
/** Zeichnet ein Stück und legt es an. Zierden aus einer Datei sind ein einziges Netz; ihre grobe Umrisshülle stünde in der Spielansicht schwarz neben Zinken und Zacken. Den Tuscherand zieht dort die Nachbearbeitung. */
function fit(s: Sculpt, g: Fitted, items: readonly Solid[], b: BodyFit, at: Limb, side: 1 | -1, seat: () => Seat, wrap = true) { s.keep(() => s.mold(() => draw(s, 'hips', g, items, wrap && at !== 'head' && at !== 'shoulder'), (points) => seat()(points), wrap ? (s.close ? 0.005 : 0.008) : 0, () => b.ready(at, side))); }

const SHOULDER: Skin = () => ['armL', 0.32, 'shL', 0.68];
/** Helmzier; die Grundform der Klasse (Helm, Kapuze, Haar) zeichnet das Modell selbst */
export function wearCrest(s: Sculpt, g: Fitted, b: BodyFit | null, f: Fit['crest'] = { k: 1 }) { if (b) return fit(s, g, g.look.main, b, 'head', 1, () => b.dome('head', 1, b.build.crest)); const c = s.rig.at('head'); s.at([0, c[1] + s.rig.body.head * 0.44 + (f.y ?? 0), c[2] + (f.z ?? 0)], [f.tilt ?? 0, 0, 0], f.k, () => draw(s, 'head', g, g.look.main)); }
export function wearShoulders(s: Sculpt, g: Fitted, b: BodyFit | null, k = 1) { const l = g.look.spots?.shoulder; if (!l) return; if (b) return s.both((side) => fit(s, g, l, b, 'shoulder', side, () => b.dome('shoulder', side, b.build.shoulder))); s.both(() => armFrame(s, () => s.at([0, 0, 0], [0, 0, -0.12], k, () => draw(s, SHOULDER, g, l)))); }
export function wearChest(s: Sculpt, g: Fitted, b: BodyFit | null, f: NonNullable<Fit['chest']>) { if (b) return fit(s, g, g.look.main, b, 'trunk', 1, () => b.front(b.build.chest)); const y = s.rig.at('chest')[1] + f.y; s.at([0, y, f.z], [-0.12, 0, 0], f.k ?? 1, () => draw(s, 'chest', g, g.look.main)); }
export function wearBack(s: Sculpt, g: Fitted, b: BodyFit | null, f: NonNullable<Fit['back']>) { const l = g.look.spots?.back; if (!l) return; if (b) return fit(s, g, l, b, 'trunk', 1, () => { const { drape: d, chestY, back, cloak } = b.build; return b.pin({ limb: 'trunk', angle: Math.PI, y: chestY + 0.06 + (d?.y ?? 0), k: back, off: cloak, ...(d ? { lean: Math.atan(d.lid.slope) * 0.5, past: { at: d.lid.at + d.over, slope: d.lid.slope } } : {}) }); }, false); s.at([0, s.rig.at('chest')[1] + f.y, f.z], [0, 0, 0], f.k ?? 1, () => draw(s, 'chest', g, l)); }
/** Arm, Bein, Fuß: links gezeichnet, rechts gespiegelt; am Bauplankörper im Rahmen des Glieds */
function limb(s: Sculpt, g: Fitted, b: BodyFit | null, at: Limb & ('fore' | 'thigh' | 'shin'), plain: () => void) { if (b) s.both((side) => fit(s, g, g.look.main, b, at, side, () => b.tube(at, side, at !== 'fore' && !!importedName('items', g.id) && !!importedFile(importedName('items', g.id))))); else s.both(plain); }
export function wearGloves(s: Sculpt, g: Fitted, b: BodyFit | null, k = 1) { const L = s.rig.body.armL / 0.27; limb(s, g, b, 'fore', () => foreFrame(s, () => s.at([0, 0, 0], [0, 0, 0], [k, L, k], () => draw(s, 'foreL', g, g.look.main)))); }
export function wearLegs(s: Sculpt, g: Fitted, b: BodyFit | null, k = 1) { const L = s.rig.body.legU / 0.46; limb(s, g, b, 'thigh', () => s.at(s.rig.at('legL'), [0, 0, 0], [k, L, k], () => draw(s, 'legL', g, g.look.main))); }
export function wearBoots(s: Sculpt, g: Fitted, b: BodyFit | null, k = 1) { const L = s.rig.body.legL / 0.45; limb(s, g, b, 'shin', () => s.at(s.rig.at('shinL'), [0, 0, 0], [k, L, k], () => draw(s, 'shinL', g, g.look.main))); }
/** Umhang als Nebenhand: Die Kapuze ist für Zeichen und Boden rund gebaut, auf dem Rücken liegt sie flach. Schalenden setzen so weit hinter ihm an (m) */
const CLOAK_FLAT = 0.42;
export const cloakDepth = (g: Fitted | undefined): number => (g?.kind === 'Rauchmantel' ? 0.13 : 0);
export const isShield = (g: Fitted | undefined): boolean => g?.kind === 'Schildbeschlag';
/** Nebenhand dort, wo man sie von schräg oben sieht: Banner, Mantel und überzähliger Schild auf dem Rücken, Maske am Kopf, Zaubergerät schwebend auf der freien Seite, der Rest am Gürtel. */
export function stow(s: Sculpt, g: Fitted, b: BodyFit | null, f: { hip: V3; back: number; /** freie Seite: 1 links, −1 rechts */ float?: 1 | -1; head?: number; /** Winkel ab vorn, an dem Beutel und Laternen hängen */ hang?: number; /** so weit rückt der Schild hinaus, weil unter ihm noch ein Rückenstück sitzt (m) */ over?: number; /** hinter dem Kopf steht schon etwas: Das Feldzeichen lehnt seitlich daran vorbei */ aside?: boolean }) {
  if (b) {
    const rigid = (o: Pin) => fit(s, g, g.look.main, b, o.limb, o.side ?? 1, () => b.pin(o), false), back = b.build.cloak, side = f.hip[0] > 0 ? 1 : -1;
    if (isShield(g)) return rigid({ limb: 'trunk', angle: Math.PI, y: 0.04, k: 0.92, turn: Math.PI, lean: 0.22, off: back + (f.over ?? 0), ...(s.rig.has('capeb0') ? { on: 'capeb0' } : {}) });
    if (g.kind === 'Feldzeichen') return rigid({ limb: 'trunk', ...(f.aside ? { angle: 2.1, y: 0.22, roll: -0.5, off: back + 0.05 } : { angle: 2.5, y: 0.3, roll: -0.16, off: back }), k: 1.25, turn: 0.25, lean: -0.12 });
    // Netze aus einer Datei sitzen starr: Gebogen klafften ihre Kanten. Die Baupläne folgen dem Rücken, mit Innenseite, denn neben Armen und Beinen sieht man sie von vorn
    if (g.kind === 'Rauchmantel') return importedName('items', g.id) ? rigid({ limb: 'trunk', angle: Math.PI, y: 0, k: 1.05, turn: Math.PI, lean: 0.1, off: back }) : fit(s, g, g.look.main, b, 'trunk', 1, () => b.back({ y: -0.04, k: 1.05, flat: CLOAK_FLAT, off: back, top: 0.16 }), false);
    if (g.kind === 'Maske') return rigid({ limb: 'head', angle: 1.3, y: 0.05, k: 0.56, turn: 1.3, lean: -0.2 });
    if (f.float) { const free = f.float; return fit(s, g, g.look.main, b, 'trunk', 1, () => b.float([free * 0.6, 0.12, 0.2], { k: 0.72, turn: free * 0.25, lean: -0.25 }), false); }
    const hang = () => rigid({ limb: 'thigh', side, angle: f.hang ?? 1.15, y: -0.12, k: 0.78, turn: 0.95 }); return side > 0 ? hang() : s.right(hang);
  }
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
