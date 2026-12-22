/** Bausteine für Effektmodule. */
import type { EffectDef } from '../../contracts/defs';
import { Effects, reg } from '../../sim/registry';

/** Reine Kennwerte ohne eigenen Haken: Fähigkeiten und Kampfsystem fragen sie mit `fv(actor, id)` ab. */
export const flags = (...ids: string[]) => reg(Effects, ...ids.map((id): EffectDef => ({ id })));
export const effect = (...defs: EffectDef[]) => reg(Effects, ...defs);
