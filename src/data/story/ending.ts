/** Das Ende: Die Wanderer überreden sich selbst. */
import { talk } from './types';
const NOBODY = '', TWO = 'Die Zwei';
export const ENDING = talk('story_ending', { title: 'Das Herz der Eclipse' }, {
  a: { who: NOBODY, text: 'Die Finsternis öffnet sich wie ein Mantel. Darin stehen zwei Gestalten Rücken an Rücken, und ihre Hände sind ineinander verwachsen. Sie haben eure Gesichter, nur hundert Jahre müder.', options: [['Näher treten.', 'stop']] },
  stop: { who: TWO, text: '„Kommt nicht näher“, sagt die eine Stimme. „Die Sonne ist noch heiß“, sagt die andere. „Wenn wir loslassen, brennt wieder alles.“', options: [['Sie ist seit vierzig Jahren verheilt.', 'healed'], ['Ihr habt genug festgehalten.', 'enough']] },
  healed: { who: TWO, text: '„Das hat schon einmal jemand zu uns heraufgerufen. Wir dachten, wir bilden es uns nur ein, weil wir es so gern glauben wollten.“ Eine Weile sagen beide nichts. „Und das Kind? Hat es die Glut noch?“', options: [['Es hält sie noch immer warm.', 'shadow']] },
  enough: { who: TWO, text: '„Genug“, wiederholt die eine Stimme, als hätte sie das Wort lange nicht gehört. „Und das Kind?“, fragt die andere. „Wir haben ihm doch gesagt, wir kommen bald wieder.“', options: [['Es hält die Glut noch immer warm.', 'shadow']] },
  shadow: { who: TWO, text: '„Dann seid ihr unser Schatten.“ Zum ersten Mal drehen sie die Köpfe ein Stück zu euch um. „Und was wird aus euch, wenn wir hier weggehen?“', options: [['Dann verschwinden wir eben.', 'stubborn'], ['Wo Licht ist, gibt es Schatten.', 'laugh']] },
  stubborn: { who: TWO, text: '„Nein“, sagen beide sofort, und sie klingen genau wie ihr. „Hier opfert sich keiner mehr für irgendwen. Das hatten wir schon.“', options: [['Dann vertraut uns.', 'fingers']] },
  laugh: { who: TWO, text: 'Die beiden lachen, und es klingt ganz eingerostet. „Das hätte uns auch einfallen können.“', options: [['Ist es ja gerade.', 'fingers']] },
  fingers: { who: NOBODY, text: 'Sie lösen einen Finger nach dem anderen, und es dauert lange. Beim letzten zögern sie, weil keiner den anderen fallen lassen will. Einer muss das Wort sagen.', options: [['„Jetzt.“', 'light']] },
  light: { who: NOBODY, text: 'Es wird hell. Das Licht verbrennt nichts, es ist blasses, kühles, ganz gewöhnliches Morgenlicht. Es fällt auf die Zwei, an ihnen vorbei und auf euch. Ihr seid noch da.', options: [['Wir sind noch da.', 'home']] },
  home: { who: NOBODY, text: '„Wo Licht ist, gibt es Schatten“, sagt ihr wie aus einem Mund. „Also gibt es uns.“ Weit unten steht eine alte Frau in ihrem Hof und hält sich die Hand vor die Augen, weil die Sonne sie blendet.', options: [['Heimgehen.']] },
});
/** Spätere Siege: Ein Griff, der hundert Jahre hielt, öffnet sich nicht beim ersten Mal. */
export const ENDING_AGAIN = talk('ending_again', { title: 'Das Herz der Eclipse' }, {
  a: { who: TWO, text: 'Im Schlaf haben sie sich wieder an den Händen gefasst, so fest wie am ersten Tag. „Heute wollten wir von allein loslassen“, sagt die eine Stimme. „Das wollten wir gestern auch“, sagt die andere.', options: [['„Jetzt.“', 'light'], ['Schlecht geträumt?', 'dream']] },
  dream: { who: TWO, text: '„Wir träumen immer dasselbe. Es brennt, und wir sind nicht da.“ Schon beim Erzählen lockern sich ihre Finger.', options: [['„Jetzt.“', 'light']] },
  light: { who: NOBODY, text: 'Es wird hell. Wer hundert Jahre lang festgehalten hat, lernt das Loslassen nicht beim ersten Mal. Aber diesmal haben sie kürzer gezögert.', options: [['Heimgehen.']] },
});
