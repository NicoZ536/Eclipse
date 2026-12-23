/** Begleiter: je Figur eine Datei, gemeinsame Teile in companions_parts.ts. */
import type { Builder } from './index';
import { aldric } from './companions_aldric';
import { ilvara } from './companions_ilvara';
import { renn } from './companions_renn';
import { seraphe } from './companions_seraphe';
export const COMPANIONS: Record<string, Builder> = { c_guardian: aldric, c_arcanist: ilvara, c_hunter: renn, c_healer: seraphe };
