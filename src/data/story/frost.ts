/** Fundstücke und Bild im Feuer zur Frostkrone. Eingehängt in data/lore und data/story/visions. */
import type { LoreDef } from '../lore';
import { BOSS_FLAG as B, talk } from './types';

/** Halvars Fahrtenbuch: der Reihe nach, was mit Linn geschah. */
const PAGES: string[] = [
  'Bei Fürst Karhaz gibt es kein Brennholz mehr, sie heizen schon mit den Stühlen. In seiner Winterburg am Pass liegt noch welches. Ich soll seine Tochter Linn und ihre Amme Edda hinaufbringen.\n\nHalvar, Kutscher',
  'Linn ist sechs und hustet. Sie hält eine kleine Laterne fest, die der Schmied für sie gebaut hat. Alle zehn Minuten fragt sie, ob wir bald da sind. Ich sage jedes Mal Ja.\n\nHalvar, Kutscher',
  'Auf dem Pass hat uns ein Schneesturm erwischt, und der Schlitten steckt fest. Edda sucht Holz für ein Feuer. Ich laufe ins Tal und hole Hilfe. Linn passt so lange auf die Laterne auf.\n\nHalvar, Kutscher',
  'Ich kam mit acht Männern zurück, aber der Pass war zugeschneit. Wir haben die ganze Nacht geschaufelt. Als wir den Schlitten fanden, war Linn erfroren. Edda saß neben ihr und hielt ihre Hand.\n\nHalvar, Kutscher',
  'Ich habe es dem Fürsten gesagt. Er hat lange nichts geantwortet. Dann hat er gesagt: „Es darf nie wieder Winter werden.“ Bald danach hat er eine Kette für die Sonne bestellt.\n\nHalvar, Kutscher',
  'Edda ist oben in der Burg geblieben. Sie trägt jedes Feuer hinaus in den Hof zu dem leeren Schlitten. Ich habe ihr gesagt, dass Linn nicht mehr friert. Sie hat mich nicht gehört.\n\nHalvar, Kutscher',
  'Die Sonne ist fort, und hier hört es nicht mehr auf zu schneien. Ich räume den Pass jetzt jeden Tag. Wenn noch einmal ein Kind hier hinaufmuss, soll der Weg frei sein.\n\nHalvar, Kutscher',
  'Ich glaube, ich bin heute Nacht gestorben. Es hat kaum wehgetan. Aber der Pass ist schon wieder zugeschneit, also stehe ich besser auf und mache weiter.\n\nHalvar, Kutscher',
];
export const FROST_LORE: LoreDef[] = PAGES.map((text, i) => ({ id: `frost_${i + 1}`, region: 'frostcrown', title: `Halvars Fahrtenbuch, ${i === PAGES.length - 1 ? 'letzte Seite' : `Seite ${i + 1}`}`, text }));

export const FROST_VISION = talk('vision_frost', { needs: [B.nurse], title: 'Linns letzte Nacht' }, {
  a: { text: 'Der Splitter im Feuer zeigt euch den Pass vor hundert Jahren. Ein Schlitten steckt im Schnee fest. Darin sitzt Linn, die Tochter von Karhaz, und Edda, ihre Amme, steht auf, um Holz zu suchen.', options: [['Warum waren sie auf dem Pass?', 'why'], ['Was ist dann passiert?', 'end']] },
  why: { text: 'Weil es bei Karhaz kein Brennholz mehr gab. In der Winterburg lag noch welches, darum hat er Linn dorthin geschickt. Es war seine Entscheidung, und das hat er sich nie verziehen.', options: [['Was ist dann passiert?', 'end']] },
  end: { text: 'Der Sturm hat Eddas Spur zugeschneit, und sie fand den Schlitten erst am Morgen wieder. Linn war erfroren. Danach hat Karhaz die Sonne angekettet, damit nie wieder ein Winter kommt.', options: [['Aufstehen.']] },
});
