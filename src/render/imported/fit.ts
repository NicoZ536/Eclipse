/** Körpermaße eines Modells: Die Datei nennt die Gelenke, die anders sitzen als im Bauplan der Figur. Bewegungen, Füße und Griffe rechnen danach mit den Längen des Modells. */
import type * as THREE from 'three';
import { B, type Rig, type V3 } from '../figures/core/rig';
import type { FigureModel } from '../figures/model';

/** Kette, die nur das Modell braucht (Bart, Mähne, Rock einer neuen Vorlage). Gelenke `name0` … stehen in `bones` und `pos`, die Spitze in `tips` */
export interface OwnChain { name: string; parent: string; count: number; hair?: boolean; stiff?: number; gravity?: number; drag?: number; pad?: number; collide?: boolean; radial?: V3; side?: string; onto?: string }
export interface Fit {
  chains?: OwnChain[]; /** Ketten des Bauplans, zu denen das Modell kein hängendes Teil hat */ idle?: string[];
  /** Ruhelage (m) der Knochen, die sich anders verschieben als ihr Elternknochen; alle übrigen gehen mit ihm */ bones: string[]; pos: number[];
  /** Spitzen von Ketten, die sich anders verschieben als ihr letzter Knochen */ tips?: Record<string, V3>;
  /** Halbmesser (m) von Schenkel, Unterschenkel und Fuß unter hängendem Stoff: Rock und Mantel weichen ihnen aus */ legs?: [number, number, number];
  /** Länge der Füße vorn und hinten (Vierbeiner) */ hoof?: [number, number];
}

/** Setzt das Skelett auf die Maße des Modells; liefert die Verschiebung je Knochen (x, y, z). */
export function fitRig(rig: Rig, fit: Fit): Float64Array {
  if (fit.idle) { const was = rig.chains, kept = was.filter((c) => !fit.idle!.includes(c.name)); rig.chains = kept.map((c) => ({ ...c, side: c.side < 0 ? -1 : kept.indexOf(was[c.side]!) })); }
  for (const { name, parent, count, ...o } of fit.chains ?? []) {
    if (rig.has(name + 0)) continue; const joint = (i: number): V3 => { const at = fit.bones.indexOf(name + i) * 3; return [fit.pos[at]!, fit.pos[at + 1]!, fit.pos[at + 2]!]; };
    rig.chain(name, parent, [...Array.from({ length: count }, (_, i) => joint(i)), fit.tips![name]!], o);
  }
  const was = Float64Array.from(rig.pos), shift = new Float64Array(was.length), given = new Map(fit.bones.map((name, i) => [name, i]));
  rig.names.forEach((name, b) => {
    const own = given.get(name), parent = rig.parent[b]!;
    for (let k = 0; k < 3; k++) {
      const by = own !== undefined ? fit.pos[own * 3 + k]! - was[b * 3 + k]! : parent >= 0 ? shift[parent * 3 + k]! : 0;
      shift[b * 3 + k] = by; rig.pos[b * 3 + k] = was[b * 3 + k]! + by;
    }
  });
  for (const c of rig.chains) { const last = (c.first + c.count - 1) * 3; c.tip = fit.tips?.[c.name] ?? (c.tip.map((v, k) => v + shift[last + k]!) as V3); }
  if (rig.kind === 'biped') measure(rig);
  return shift;
}
/** Körpermaße aus den Gelenken, die Umkehrung von `bipedRig` */
function measure(rig: Rig): void {
  const at = (n: string) => rig.at(n), far = (a: string, b: string) => Math.hypot(...at(a).map((v, k) => v - at(b)[k]!)), hipH = at('legL')[1], spine = (at('spine')[1] - hipH) / 0.55, chestY = at('chest')[1];
  rig.body = {
    ...rig.body, hipH, hipW: at('legL')[0], spine, chest: (chestY - hipH - spine) / 0.6, neckH: at('neck')[1] - chestY, neck: at('head')[1] - at('neck')[1], shW: at('armL')[0], shH: at('armL')[1] - chestY,
    armU: far('armL', 'foreL'), armL: far('foreL', 'handL'), legU: far('legL', 'shinL'), legL: far('shinL', 'footL'), ankle: at('footL')[1], foot: (at('toeL')[2] - at('footL')[2]) / 0.62,
  };
}
/** Bringt Skelett und Beinlängen einer frisch gebauten Figur auf die Maße der Datei. */
export function fitModel(m: FigureModel, fit: Fit): Float64Array {
  const shift = fitRig(m.rig, fit);
  if (fit.legs && m.rig.kind === 'biped') {
    const [leg, shin, foot] = fit.legs, bones = [[B.legL, B.shinL, leg], [B.legR, B.shinR, leg], [B.shinL, B.footL, shin], [B.shinR, B.footR, shin], [B.footL, B.toeL, foot], [B.footR, B.toeR, foot]] as const, k = m.rig.body.shW / 0.205;
    const trunk = m.capsules ?? [{ a: B.hips, b: B.chest, r: 0.12 * k }, { a: B.chest, b: B.neck, r: 0.13 * k }];
    m.capsules = [...trunk.filter((c) => !bones.some(([a, b]) => a === c.a && b === c.b)), ...bones.map(([a, b, r]) => ({ a, b, r }))];
  }
  if (m.quad) {
    const { spec } = m.quad, leg = (name: string, hoof: number): V3 => { const [u, k, f] = ['U', 'M', 'F'].map((p) => m.rig.at(name + p)) as [V3, V3, V3]; return [u[1] - k[1], k[1] - f[1], hoof]; };
    m.quad = { ...m.quad, spec: { ...spec, front: leg('frontL', fit.hoof?.[0] ?? spec.front[2]), back: leg('backL', fit.hoof?.[1] ?? spec.back[2]) } };
  }
  return shift;
}
/** Zieht mit, was der Bauplan an das Skelett gezeichnet hat (Waffe, angelegte Ausrüstung). */
export function shiftMesh(g: THREE.BufferGeometry, shift: Float64Array): void {
  const at = g.getAttribute('position') as THREE.BufferAttribute | undefined, bone = g.getAttribute('skinIndex'), weight = g.getAttribute('skinWeight'); if (!at) return;
  for (let v = 0; v < at.count; v++) for (let k = 0; k < 3; k++) {
    let by = 0; for (let s = 0; s < 4; s++) by += weight.getComponent(v, s) * shift[bone.getComponent(v, s) * 3 + k]!;
    at.setComponent(v, k, at.getComponent(v, k) + by);
  }
  at.needsUpdate = true;
}
