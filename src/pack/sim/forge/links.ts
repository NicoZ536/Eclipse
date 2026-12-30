import type * as registry from '../../../sim/registry';
import type { Finding } from '../../section';
import type { Flow } from '../../shape/kit/flow';
import { checkLinks } from '../scripts';

/** Prüft Bausteine, Leitungen und Verweise eines Ablaufs mit denselben Regeln wie ein Skript. */
export const checkFlowLinks = (f: Flow, name: string, r: typeof registry): Finding[] => checkLinks({ id: 'ablauf', name, on: true, scope: { region: 'hub' }, nodes: f.nodes, wires: f.wires, vars: f.vars, places: [], frames: [] }, r).filter((x) => !/kein Ablauf an|folgt nichts/.test(x.text)).map((x) => ({ level: x.level, text: `${name}: ${x.text}` }));
