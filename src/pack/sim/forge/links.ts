import type * as registry from '../../../sim/registry';
import type { Finding } from '../../section';
import type { Flow } from '../../shape/kit/flow';
import { checkLinks } from '../scripts';

/** Prüft Bausteine, Leitungen und Verweise eines Ablaufs mit denselben Regeln wie ein Skript. */
export const checkFlowLinks = (f: Flow, name: string, r: typeof registry): Finding[] => { const /** Kampfereignisse gehören zu Abläufen und zu keiner Blaupause: Genau hier wirken sie. */ here = new Set(f.nodes.filter((n) => n.type.startsWith('k_')).map((n) => n.id)); return checkLinks({ id: 'ablauf', name, on: true, scope: { region: 'hub' }, nodes: f.nodes, wires: f.wires, vars: f.vars, places: [], frames: [] }, r).filter((x) => !/kein Ablauf an|folgt nichts/.test(x.text) && !(x.node && here.has(x.node) && /andere Art von Blaupause/.test(x.text))).map((x) => ({ level: x.level, text: `${name}: ${x.text}` })); };
