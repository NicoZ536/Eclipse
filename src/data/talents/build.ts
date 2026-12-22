/** Bausteine für Talentbäume. */
import type { EffectRef } from '../../contracts/sim';
import type { ClassId } from '../../contracts/ids';
import type { SpecDef, TalentDef } from '../../contracts/defs';
import { Specs, Talents, reg } from '../../sim/registry';

export interface TalentRow {
  id: string; name: string; row: number; col: number; kind: TalentDef['kind']; max?: number; requires?: string[];
  /** {0}, {1} … = Wert des jeweiligen Effekts beim Rang */ text: string;
  /** [Effekt-ID, Wert je Rang] */ fx: [string, number][];
}
/** Registriert eine Spezialisierung samt Talenten. Werte wachsen linear mit dem Rang. */
export function spec(classId: ClassId, s: Omit<SpecDef, 'classId' | 'icon'> & { icon?: string }, rows: TalentRow[]) {
  reg(Specs, { icon: `spec_${s.id}`, ...s, classId });
  reg(Talents, ...rows.map((r): TalentDef => ({
    id: r.id, classId, spec: s.id, name: r.name, icon: `t_${r.id}`, maxRank: r.max ?? 1, row: r.row, col: r.col, requires: r.requires ?? [], kind: r.kind,
    desc: (rank) => r.text.replace(/\{(\d)\}/g, (_, i) => fmt(r.fx[+i]![1] * Math.max(1, rank))),
    effects: (rank): EffectRef[] => (rank > 0 ? r.fx.map(([id, v]) => ({ id, value: v * rank })) : []),
  })));
}
const fmt = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',');
