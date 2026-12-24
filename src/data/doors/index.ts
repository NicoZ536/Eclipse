/** Vereiste Türen: was hinter jeder liegt. Regel und Kampf stehen in sim/world/doors, Raum und Szene in sim/world/gen/annex. */
import type { DoorId, MiniBossId, RegionId } from '../../contracts/ids';
import type { Tone } from '../../contracts/sim';

/** Schalter der Etappe: Türen, Gespräche und Aufgaben erscheinen zusammen oder gar nicht. */
export { DOORS_READY } from '../stages';
export interface DoorDef {
  id: DoorId; region: RegionId; name: string;
  /** Wärter aus Karhaz' Truppe */ warden: MiniBossId;
  /** Warum die Tür zu ist, in höchstens zwei Sätzen */ text: string;
  /** Die Regel des Ortes in einem Satz: steht vor dem Eintreten im Angebot */ rule: string;
  /** Wer hier im Eis schläft */ sleepers: string[];
}
/** Alle Türen, je Gebiet zwei. */
export const DOORS: Record<DoorId, DoorDef> = {
  mill: { id: 'mill', warden: 'mill_warden', region: 'woods', name: 'Die Mühle am Bach', text: 'Der Müller hat sein Mahlwerk nicht hergegeben. Karhaz’ Leute haben ihn mit seiner Familie eingesperrt und das Brennholz mitgenommen.', rule: 'Der Boden dreht sich und trägt alle mit.', sleepers: ['Bertil, der Müller', 'Svea, seine Tochter'] },
  lodge: { id: 'lodge', warden: 'lodge_warden', region: 'woods', name: 'Das Jägerhaus', text: 'Hier wohnt Jorid, eine Jägerin. Sie hat gesehen, wer die Befehle gab, darum hat man sie eingesperrt.', rule: 'Im Boden liegen Bärenfallen. Sie schnappen bei jedem zu, auch beim Wärter.', sleepers: ['Jorid, die Jägerin'] },
  archive: { id: 'archive', warden: 'archive_warden', region: 'valtheris', name: 'Das Archiv ohne Licht', text: 'Die Schreiber wollten den Auftrag für die Kette nicht verschwinden lassen. Karhaz’ Leute haben sie eingeschlossen.', rule: 'Im Dunkeln ist der Wärter nicht zu treffen. Entzündet Lampen und lockt ihn ins Licht.', sleepers: ['Henrike, die Schreiberin', 'Tilo, ihr Lehrling'] },
  belfry: { id: 'belfry', warden: 'belfry_warden', region: 'valtheris', name: 'Der stille Glockenturm', text: 'Der Glöckner hat die Stadt vor den Soldaten gewarnt. Zur Strafe hat man ihn in seinem Turm eingesperrt.', rule: 'Wenn die Glocke schlägt, erstarrt jeder, der nicht auf einer Strohmatte steht.', sleepers: ['Anselm, der Glöckner'] },
  bath: { id: 'bath', warden: 'bath_warden', region: 'sanctum', name: 'Das Badehaus', text: 'Hier haben sich Kranke am warmen Wasser gewärmt. Karhaz’ Leute haben den Ofen abgebaut und die Tür verriegelt.', rule: 'Das eiskalte Wasser steigt und fällt. Bei Flut ist man nur auf den Podesten sicher.', sleepers: ['Mirja, die Bademeisterin', 'Ole, ein Kranker'] },
  boathouse: { id: 'boathouse', warden: 'boat_warden', region: 'sanctum', name: 'Das Bootshaus', text: 'Die Fischer wollten mit ihren Familien fliehen. Karhaz’ Leute haben die Boote zerschlagen und sie eingesperrt.', rule: 'Der Boden ist Eis. Schwere Schläge brechen Löcher hinein, auch unter dem Wärter.', sleepers: ['Peer, der Fischer', 'Lone, seine Frau'] },
  chainforge: { id: 'chainforge', warden: 'forge_warden', region: 'ashlands', name: 'Die Kettenschmiede', text: 'Hier wurden Glieder für die Kette geschmiedet. Als die Schmiede aufhören wollten, hat man sie eingesperrt.', rule: 'Fallhämmer schlagen im Takt auf den Boden. Lockt die Wärterin darunter.', sleepers: ['Ragna, die Schmiedin', 'Kasper, der Geselle'] },
  kiln: { id: 'kiln', warden: 'kiln_warden', region: 'ashlands', name: 'Die Köhlerhütte', text: 'Die Köhler haben Holzkohle für die Kette geliefert, bis nichts mehr für sie selbst übrig war. Dann hat man die Tür zugemacht.', rule: 'Rauch füllt den Raum und nimmt die Luft. Tretet die Blasebälge, dann zieht er ab.', sleepers: ['Bruna, die Köhlerin', 'Finn, ihr Enkel'] },
};
/** Was jemand aus der Gruppe sagt, wenn zum ersten Mal eine vereiste Tür zu sehen ist: vor der Frostkrone und mit Linns Laterne */
export const DOOR_SIGHT: Record<'before' | 'lantern', { tone: Tone; text: string }> = {
  before: { tone: 'surprised', text: 'Seht mal, eine zugefrorene Tür! Dahinter brennt Licht. Wer wohnt denn da drin?' },
  lantern: { tone: 'surprised', text: 'Linns Laterne wird ganz warm! Halten wir sie an die vereiste Tür, dann taut das Eis.' },
};
export const doorsOf = (region: RegionId): DoorDef[] => Object.values(DOORS).filter((d) => d.region === region);
