/** Zustände eines erledigten Ziels. Getrennt von der Tabelle je Auftrag (./after), die der Kartenbau erst mit den Abschnitten lädt */
import type { PropKind } from '../../contracts/ids';

/** weg (mitgenommen, geschmolzen, Riss zu) · in Trümmern · Kiste offen und leer · umgeworfen am Boden · Feuer aus · Licht, das vorher brannte, erloschen · bleibt stehen */
export type After = 'gone' | 'broken' | 'open' | 'down' | 'out' | 'stays';
/** Trugbilder und falsche Dinge der Spurensuche, sobald man sie geprüft hat: Kisten stehen offen, Risse verschwinden, anderes bleibt als Fehlgriff stehen */
export const falseAfter = (prop: PropKind): After => (prop === 'crate' ? 'open' : prop === 'rift' ? 'gone' : 'stays');
