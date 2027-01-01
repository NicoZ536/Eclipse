import { expect, it } from 'vitest';
import { LORE } from '../src/data/lore';
it('Unterschriften unter Fundstücken stehen auf einer eigenen Zeile', () => { for (const l of LORE) expect(/[.!?“] [^.!?“\n]{2,40}$/.test(l.text), `${l.id}: ${l.text.slice(-50)}`).toBe(false); });
