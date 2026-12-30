import { describe, expect, it } from 'vitest';
import type { LevelMap, MapSpec } from '../src/contracts/sim';
import { Pack } from '../src/pack/pack';
import type { Applier, SimHost } from '../src/pack/section';
import * as registry from '../src/sim/registry';

type Data = { n: number };
const applier = (id: string, log: string[], broken = false): Applier<object, SimHost> => ({ shape: { id, title: id, empty: () => ({ n: 0 }), check: (r) => r as object, count: () => 1 }, mount: () => ({ set: (d) => { if (broken) throw new Error('kaputt'); log.push(`${id}=${(d as Data).n}`); }, map: () => void log.push(`${id} Karte`), world: () => void log.push(`${id} Welt`) }) });

describe('Inhaltspaket', () => {
  it('wendet nur gesetzte Abschnitte auf Karten und Welten an', () => {
    const log: string[] = [], p = new Pack<SimHost>({ registry }, [applier('a', log), applier('b', log)], (e) => { throw e; }); p.set('a', { n: 1 }); p.map({} as LevelMap, {} as MapSpec); p.enter({} as never); p.enter(null); p.set('unbekannt', {});
    expect(log).toEqual(['a=1', 'a Karte', 'a Welt']);
  });
  it('Ein fehlerhafter Abschnitt nimmt die anderen nicht mit', () => {
    const log: string[] = [], bad: string[] = [], p = new Pack<SimHost>({ registry }, [applier('a', log, true), applier('b', log), applier('b', log)], (_, id) => void bad.push(id)); p.set('a', { n: 1 }); p.set('b', { n: 2 });
    expect(log).toEqual(['b=2']); expect(bad).toEqual(['b', 'a']);
  });
});
