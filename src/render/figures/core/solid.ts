/**
 * Das volle Netz einer Figur (`FigureModel.solid`) ist die Vorlage für Schatten und Gruppennetz und erscheint, bis die Nahstufe steht. Es ist so groß wie die beiden Spielnetze zusammen. Gegner anderer Gebiete
 * stehen fertig gerechnet im Vorrat, brauchen es dort aber nicht: Es wird losgelassen und entsteht nach der Ankunft in ihrem Gebiet nebenher neu, Feld für Feld gleich.
 */
import { layDown } from '../../core/rest';
import type { FigureModel } from '../model';
import { tidy } from './order';
import { slimSteps } from './slim';
import { handShadow, knownShadow } from './shadow';
import type { Steps } from './tables';

/** Loslassen, sofern niemand die Figur trägt und das Netz wieder zu bauen ist. Das Schattennetz bleibt und hängt danach am Spielnetz. */
export function dropSolid(m: FigureModel): void {
  const { solid } = m; if (!solid || !m.again || m.worn || !knownShadow(solid)) return;
  handShadow(solid, m.geometry); solid.dispose(); m.solid = undefined;
}
/** Wieder bauen, falls es fehlt */
export function* regainSolid(m: FigureModel): Steps {
  if (m.solid || !m.again) return; const g = yield* m.again(); if (m.solid) return void g.dispose(); // ein anderer war schneller
  yield; yield* tidy(g); yield* slimSteps(g); g.userData.unseen = true; handShadow(m.geometry, g); layDown([g]); m.solid = g;
}
