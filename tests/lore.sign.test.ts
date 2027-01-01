import { expect, it } from 'vitest';
import { LORE } from '../src/data/lore';
it('Unterschriften unter Fundstücken stehen auf einer eigenen Zeile', () => { expect(LORE.filter((l) => /[.!?“] [^.!?“\n]{2,40}$/.test(l.text)).map((l) => `${l.id}: ${l.text.slice(-50)}`)).toEqual([]); });
