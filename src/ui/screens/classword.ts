import type { ClassId } from '../../contracts/ids';
import { Classes } from '../../sim/registry';

/** Klassenname ohne Artikel, mit Trennfuge für schmale Spalten: „Schatten-läufer“ */
export const classWord = (id: ClassId) => (Classes.find(id)?.name ?? '').replace(/^(Der|Die|Das) /, '').replace(/^(Schatten|Seelen)(?=\p{Ll})/u, '$1\u00ad');
