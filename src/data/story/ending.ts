/** Das Ende: Die Kette reißt, die beiden Sonnenhüter sind frei, die Sonne geht auf. */
import { doneFlag } from '../chapters/flags';
import { talk } from './types';
const NOBODY = '', KEEPERS = { who: 'Die Sonnenhüter', sound: 'eclipse_heart' };
export const ENDING = talk('story_ending_sunrise', { title: 'Die Sonne ist frei' }, {
  a: { who: NOBODY, text: 'Die Kette reißt. Aus dem Herzen der Eclipse lösen sich zwei Menschen, ein Bruder und seine Schwester. Sie halten sich aneinander fest und sehen euch an.', options: [['Seid ihr verletzt?', 'free']] },
  free: { ...KEEPERS, tone: 'happy', text: '„Nein, nur müde“, sagt der Bruder. „Hundert Jahre lang hat uns die Kette gezwungen, die Sonne festzuhalten“, sagt die Schwester. „Ihr habt uns befreit.“', alt: [[doneFlag('cit_lanterns'), '„Nein, nur müde“, sagt der Bruder. „Wir haben eure Laternen gesehen“, sagt die Schwester. „Da wussten wir, dass jemand kommt. Und jetzt habt ihr uns befreit!“', 'happy']], options: [['Und die Sonne?', 'light']] },
  light: { who: NOBODY, text: 'Hinter den beiden steigt die Sonne auf, erst rot, dann golden. Es wird Tag, zum ersten Mal seit hundert Jahren. Unten im Tal legen sich die Verlorenen hin und schlafen ein.', options: [['Was macht ihr jetzt?', 'home']] },
  home: { ...KEEPERS, tone: 'laugh', text: '„Wir passen wieder auf die Sonne auf, wie früher“, sagt der Bruder. „Nachts zieht die Kette noch an uns“, sagt die Schwester. „Aber jetzt geht nach Hause und seht euch den Morgen an!“', options: [['Das machen wir.']] },
});
/** Spätere Siege, kurz */
export const ENDING_AGAIN = talk('ending_again_sunrise', { title: 'Die Sonne ist wieder frei' }, {
  a: { who: NOBODY, text: 'Die Kette reißt, und die beiden Sonnenhüter sind wieder frei. Die Sonne geht auf, ein Stück früher als beim letzten Mal.', options: [['Geht es euch gut?', 'thanks']] },
  thanks: { ...KEEPERS, tone: 'happy', text: '„Ja, dank euch“, sagt die Schwester. „Die Kette wird mit jedem Mal schwächer, und die Tage werden länger“, sagt der Bruder. „Kommt gut nach Hause!“', options: [['Bis zum nächsten Mal.']] },
});
