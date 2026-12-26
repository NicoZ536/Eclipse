/**
 * Namen fremder Knochen und was sie bedeuten. Hier wird ergänzt, wenn ein Generator andere Namen vergibt; für ein einzelnes Modell genügt `skeleton.bones` in dessen Angaben.
 * Namen sind nur ein Hinweis: Welches Glied eine Kette wirklich ist, entscheidet ihre Lage (zuordnung.ts).
 */
import { Q4 } from '../../src/render/figures/anim/quad';
import { B } from '../../src/render/figures/core/rig';

/** `fore` = Arme oder Vorderbeine, `hind` = Beine oder Hinterbeine; `loose` = bewegt sich mit seinem Elternknochen (Finger zählen zur Hand, Ohren zum Kopf) */
export type Part = 'trunk' | 'head' | 'tail' | 'fore' | 'hind' | 'loose';
export type Side = 'L' | 'R';
export type Kind = 'biped' | 'quad';
export interface Meaning { part: Part; side?: Side; /** Spielknochen ohne Seite, wenn der Name ihn genau nennt */ role?: string }

/** Verglichen wird ohne Vorsatz (`tripo::`, `mixamorig:`), klein geschrieben und ohne Seitenangabe; der erste Treffer gilt. Rollen gelten nur für Zweibeiner. */
const NAMES: [pattern: RegExp, part: Part, role?: string][] = [
  // Tripo: Beinpaare zählen von vorn
  [/^0_*limb/, 'fore'], [/^1_*limb/, 'hind'],
  // Mixamo, Tripo für Menschen, übliche Namen
  [/^(root|armature|hips?|pelvis|cog|spine|waist|torso|chest|upperchest|abdomen)/, 'trunk'],
  [/^neck/, 'head', 'neck'], [/^head(top)?_?end/, 'loose'], [/^head$/, 'head', 'head'], [/^head/, 'head'],
  [/^tail/, 'tail'],
  [/(thumb|index|middle|ring|pinky|finger)/, 'loose'], [/twist/, 'loose'], [/^(jaw|eye|ear|hair|beard|cape|cloak|skirt|weapon|prop)/, 'loose'],
  [/(clavicle|collar|shoulder)/, 'fore', 'sh'], [/(fore_?arm|lower_?arm|elbow)/, 'fore', 'fore'], [/(upper_?arm|^arm)/, 'fore', 'arm'], [/(hand|wrist)/, 'fore', 'hand'],
  [/(up_?leg|upper_?leg|thigh)/, 'hind', 'leg'], [/(calf|shin|knee|lower_?leg|^leg)/, 'hind', 'shin'], [/toe/, 'hind', 'toe'], [/(foot|ankle)/, 'hind', 'foot'],
];
const SIDES: [RegExp, Side][] = [[/left|(^|[_.\s-])l(?=[_.\s-]|$)/, 'L'], [/right|(^|[_.\s-])r(?=[_.\s-]|$)/, 'R']];

/** Bedeutung eines Namens; null, wenn er nichts sagt (`bone_12`) */
export function meaningOf(name: string, kind: Kind): Meaning | null {
  let bare = name.replace(/^.*[:|]/, '').toLowerCase(), side: Side | undefined;
  for (const [pattern, s] of SIDES) if (pattern.test(bare)) { side = s; bare = bare.replace(pattern, '').replace(/^[_.\s-]+|[_.\s-]+$/g, ''); break; }
  const hit = NAMES.find(([pattern]) => pattern.test(bare)); if (!hit) return null;
  const [, part, role] = hit; return { part, ...(side ? { side } : {}), ...(role && kind === 'biped' ? { role } : {}) };
}

/** Glieder je Körperbau: Spielknochen von der Wurzel zur Spitze, ohne Seite. Der erste Eintrag ist das Gelenk am Rumpf. */
export const LIMBS: Record<Kind, Record<'fore' | 'hind', { bones: [string, string, string]; name: string; parent: string }>> = {
  biped: { fore: { bones: ['arm', 'fore', 'hand'], name: 'Arm', parent: 'chest' }, hind: { bones: ['leg', 'shin', 'foot'], name: 'Bein', parent: 'hips' } },
  quad: { fore: { bones: ['frontU', 'frontM', 'frontF'], name: 'Vorderbein', parent: 'chest' }, hind: { bones: ['backU', 'backM', 'backF'], name: 'Hinterbein', parent: 'hips' } },
};
/** `frontU` + `L` → `frontLU`, `arm` + `L` → `armL` */
export const sided = (bone: string, side: Side): string => (/^(front|back)[UMF]$/.test(bone) ? bone.slice(0, -1) + side + bone.slice(-1) : bone + side);
/** derselbe Knochen der Gegenseite */
export const mirrored = (bone: string): string => bone.replace(/^(front|back)([LR])(?=[UMF]$)/, (_, p: string, s: string) => p + (s === 'L' ? 'R' : 'L')).replace(/^((?:sh|arm|fore|hand|wpn|leg|shin|foot|toe))([LR])$/, (_, p: string, s: string) => p + (s === 'L' ? 'R' : 'L'));
/** Beine auf der Seite, auf der sie stehen: In den bisherigen Vierbeinern hängen die rechten Beine zum Teil an den linken Knochen. `x` = Lage quer, links positiv */
export const onItsSide = (bone: string, x: number): string => { const leg = /^(front|back)([LR])[UMF]$/.exec(bone); return leg && (x > 0) !== (leg[2] === 'L') ? mirrored(bone) : bone; };
/** alle Spielknochen eines Glieds, samt Schulter, Zehen und Waffenknochen */
export function limbBones(kind: Kind, pair: 'fore' | 'hind', side: Side): string[] {
  const list = LIMBS[kind][pair].bones.map((b) => sided(b, side)); if (kind === 'quad') return list;
  return pair === 'fore' ? ['sh' + side, ...list] : [...list, 'toe' + side];
}
/** So viele Knochen am Anfang des Skeletts bewegt der Löser selbst; danach kommen Tuch, Schwanz und bewegte Teile. */
export const coreCount = (kind: Kind): number => (kind === 'quad' ? Q4.COUNT : B.COUNT);
/** Bedeutung eines Spielknochens, für Zuordnungen von Hand */
export function meaningOfBone(bone: string): Meaning {
  const quad = /^(front|back)([LR])([UMF])$/.exec(bone); if (quad) return { part: quad[1] === 'front' ? 'fore' : 'hind', side: quad[2] as Side, role: quad[1]! + quad[3]! };
  const limb = /^(sh|arm|fore|hand|leg|shin|foot|toe)([LR])$/.exec(bone); if (limb) return { part: /^(sh|arm|fore|hand)$/.test(limb[1]!) ? 'fore' : 'hind', side: limb[2] as Side, role: limb[1]! };
  if (/^(neck2?|head|jaw)$/.test(bone)) return { part: 'head', role: bone };
  return bone.startsWith('tail') ? { part: 'tail', role: bone } : { part: 'trunk', role: bone };
}
