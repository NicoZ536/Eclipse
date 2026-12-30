import type { PickItem } from '../../ui/picker';
import type { Port } from '../../../pack/scripting/nodes';
import type { Script } from '../../../pack/shape/scripts';
import type { ScriptingPart } from './game';

/** Was das Fenster in einem eigenen Spiel anders zeigt: andere Ziele, Besitzer statt Gebiet, eigene Vorlagen, keine Orte im Bild von Eclipse */
export interface OwnGame { targets(p: Port): PickItem[]; owners(): PickItem[]; templates: readonly { id: string; title: string; text: string; icon: string; make(): Script }[] }
/** Ist ein eigenes Spiel offen, trägt das Modul `game` hier dessen Bausteine ein; sonst gelten die von Eclipse. */
export const ownBlocks: { open: boolean; part: ScriptingPart | null; game: OwnGame | null; readonly changed: Set<() => void> } = { open: false, part: null, game: null, changed: new Set() };
