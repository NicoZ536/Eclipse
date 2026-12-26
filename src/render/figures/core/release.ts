/** Netze eines Modells samt fernem Netz und Schatten von der Grafikkarte nehmen. Gerechnet bleiben sie; wer sie noch einmal zeichnet, lädt sie neu hoch. */
import type { FigureModel } from '../model';
import { knownShadow } from './shadow';

export const releaseModel = (m: FigureModel) => { for (const g of new Set([m.geometry, m.far, m.solid, m.close, knownShadow(m.solid ?? m.geometry)])) g?.dispose(); };
