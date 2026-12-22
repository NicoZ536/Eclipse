/** Das Ende: Die Wanderer überreden sich selbst. */
import { talk } from './types';
const NOBODY = '', TWO = 'Die Zwei';
export const ENDING = talk('story_ending', { title: 'Das Herz der Eclipse' }, {
  a: { who: NOBODY, text: 'Die Finsternis liegt offen wie ein Mantel. Darin stehen zwei, Rücken an Rücken, die Hände ineinander verwachsen. Sie haben eure Gesichter, nur hundert Jahre müder.', options: [['Näher treten.', 'stop']] },
  stop: { who: TWO, text: '„Nicht näher“, sagt die eine Stimme. „Sie ist noch heiß“, sagt die andere. „Wenn wir loslassen, brennt alles wieder.“', options: [['Sie ist geheilt. Seit vierzig Jahren.', 'healed'], ['Ihr habt genug gehalten.', 'enough']] },
  healed: { who: TWO, text: '„Das hat schon einmal jemand heraufgerufen. Wir dachten, es sei nur unser Wunsch, der da ruft.“ Eine Pause, lang wie ein Winter. „Und das Kind mit der Glut?“', options: [['Es hält sie noch immer warm.', 'shadow']] },
  enough: { who: TWO, text: '„Genug“, wiederholt die eine Stimme, als wäre es ein fremdes Wort. „Und das Kind?“, fragt die andere. „Wir haben ihm gesagt: bald.“', options: [['Es hält die Glut noch immer warm.', 'shadow']] },
  shadow: { who: TWO, text: '„Dann seid ihr unser Schatten.“ Zwei Köpfe wenden sich, zum ersten Mal, nicht ganz bis zu euch. „Wenn wir beiseitetreten: Was wird aus euch?“', options: [['Dann vergehen wir eben.', 'stubborn'], ['Wo Licht ist, gibt es Schatten.', 'laugh']] },
  stubborn: { who: TWO, text: '„Nein“, sagen beide sofort, und es klingt genau wie ihr. „Hier vergeht niemand mehr für jemanden. Das hatten wir schon.“', options: [['Dann vertraut uns.', 'fingers']] },
  laugh: { who: TWO, text: 'Etwas wie ein Lachen, eingerostet. „Das hätte uns auch einfallen können.“', options: [['Ist es ja gerade.', 'fingers']] },
  fingers: { who: NOBODY, text: 'Finger um Finger. Es dauert lange. Am letzten bleiben sie hängen und warten. Keiner will den anderen fallen lassen. Einer muss das Wort sagen.', options: [['„Jetzt.“', 'light']] },
  light: { who: NOBODY, text: 'Licht. Nicht das brennende aus den Geschichten. Ein blasses, kühles, ganz gewöhnliches Morgenlicht. Es fällt auf die Zwei, an ihnen vorbei und auf euch. Ihr seid noch da.', options: [['Wir sind noch da.', 'home']] },
  home: { who: NOBODY, text: '„Wo Licht ist, gibt es Schatten“, sagt ihr, beide zugleich. „Also gibt es uns.“ Weit unten, in einem Hof am Ende aller Straßen, hebt eine alte Frau die Hand vor die Augen.', options: [['Heimgehen.']] },
});
/** Spätere Siege: Ein Griff, der hundert Jahre hielt, öffnet sich nicht beim ersten Mal. */
export const ENDING_AGAIN = talk('ending_again', { title: 'Das Herz der Eclipse' }, {
  a: { who: TWO, text: 'Ihre Hände haben sich im Schlaf wiedergefunden, so fest wie am ersten Tag. „Heute wollten wir allein aufwachen“, sagt die eine Stimme. „Das wollten wir gestern auch“, sagt die andere.', options: [['„Jetzt.“', 'light'], ['Schlecht geträumt?', 'dream']] },
  dream: { who: TWO, text: '„Immer dasselbe. Es brennt, und wir sind nicht da.“ Schon beim Erzählen lockern sich die Finger.', options: [['„Jetzt.“', 'light']] },
  light: { who: NOBODY, text: 'Licht. Ein Griff, der hundert Jahre hielt, öffnet sich nicht beim ersten Mal. Aber diesmal haben sie kürzer gezögert.', options: [['Heimgehen.']] },
});
