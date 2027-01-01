import type { ClassId } from '../../contracts/ids';
import { Classes } from '../../sim/registry';
import { fold } from '../core/fold';

/** Klassenname ohne Artikel, mit Trennfuge für schmale Spalten: „Schatten-läufer“ */
export const classWord = (id: ClassId) => fold((Classes.find(id)?.name ?? '').replace(/^(Der|Die|Das) /, ''));
