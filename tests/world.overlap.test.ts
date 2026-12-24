import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { table } from '../tools/outlines';
it.runIf(process.env.OUTLINES)('erzeugt die Umrisstabelle neu', () => { writeFileSync('src/data/outlines.ts', table()); }, 1800000);
