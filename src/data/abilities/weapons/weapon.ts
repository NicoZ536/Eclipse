/** Baukasten für Waffen: leichte Kette und schwerer Angriff. */
import type { AbilityCtx, AbilityDef, HitSpec } from '../../../contracts/defs';
import type { AnimClip, ClassId, Element, WeaponType } from '../../../contracts/ids';
import { ability } from '../build';

export interface Swing {
  /** Ausholen, Treffer, Ausklang */ t: [number, number, number];
  anim: AnimClip;
  hits?: HitSpec[];
  lunge?: number;
  move?: number;
  commit?: number;
  tags?: string[];
  element?: Element;
  range?: number;
  /** Fächer der Geschosse zur Seite, rad */ fan?: number;
  fire?(c: AbilityCtx): void;
  tick?(c: AbilityCtx): void;
}
export interface Weapon {
  type: WeaponType;
  cls: ClassId;
  range: number;
  element?: Element;
  ranged?: boolean;
  chain: Swing[];
  heavy: Swing & { name: string; desc: string; stamina?: number; cooldown?: number; armored?: boolean; aim?: AbilityDef['aim'] };
}

/** Baut aus der knappen Beschreibung die Fähigkeiten `<typ>_l1..n` und `<typ>_h`. */
export function weapon(d: Weapon): AbilityDef[] {
  const kind = d.ranged ? ['ranged'] : ['melee'],
    last = d.chain.length - 1;
  const base = (s: Swing): Partial<AbilityDef> => ({
    classId: d.cls,
    weapon: d.type,
    element: s.element ?? d.element ?? 'physical',
    windup: s.t[0],
    active: s.t[1],
    recover: s.t[2],
    anim: s.anim,
    hits: s.hits,
    lunge: s.lunge,
    move: s.move ?? (d.ranged ? 0.45 : 0.25),
    range: s.range ?? d.range,
    commit: s.commit,
    fan: s.fan,
    onActive: s.fire,
    onTick: s.tick,
    onEnd: s.tick,
    energy: 0,
    hasted: true,
  });
  return [
    ...d.chain.map((s, i) =>
      ability({
        ...base(s),
        id: `${d.type}_l${i + 1}`,
        name: 'Angriff',
        desc: 'Leichter Angriff.',
        icon: `w_${d.type}`,
        slot: 'light',
        cooldown: 0,
        commit: s.commit ?? (i === last ? 0.12 : 0),
        next: `${d.type}_l${i === last ? 1 : i + 2}`,
        tags: ['light', ...kind, ...(i === last ? ['finisher'] : []), ...(s.tags ?? [])],
      }),
    ),
    ability({
      ...base(d.heavy),
      id: `${d.type}_h`,
      name: d.heavy.name,
      desc: d.heavy.desc,
      icon: `h_${d.type}`,
      slot: 'heavy',
      cooldown: d.heavy.cooldown ?? 0.5,
      stamina: d.heavy.stamina ?? 22,
      armored: d.heavy.armored,
      aim: d.heavy.aim ?? 'direction',
      commit: 0.08,
      tags: ['heavy', ...kind, ...(d.heavy.tags ?? [])],
    }),
  ];
}
