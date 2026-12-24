/** Bilder im Feuer: Der Splitter darin zeigt der Reihe nach, was damals geschah. Erzählstimme, ohne Laut. */
import { doneFlag } from '../chapters/flags';
import { BOSS_FLAG as B, talk, type TalkDef, type TalkLine } from './types';
import { FROST_VISION } from './frost';
import { FROST_READY, LIGHT_READY, CHAIN_READY, SEA_READY, UNDERCITY_READY } from '../stages';
import { LIGHT_VISION } from './light';
import { CHAIN_VISION } from './chain';
import { SEA_VISION } from './sea';
import { MORNING_VISIONS } from './morning';
import { UNDER_VISION } from './under';
export const VISION_TITLE = 'Am Feuer';
export const VISIONS: TalkDef[] = [
  talk('vision_rescue', { title: 'Der Überfall' }, {
    a: { text: 'Ihr setzt euch ans Feuer und denkt an den Überfall zurück. Ihr wart nachts auf der alten Straße unterwegs, als die Verlorenen aus dem Graben kamen. Es waren zu viele.', options: [['Wer hat uns geholfen?', 'veyra']] },
    veyra: { text: 'Reesa. Sie kam mit einer Laterne die Straße entlang. Darin brannte Feuer von hier, und vor diesem Licht liefen die Verlorenen davon. Dann hat sie euch auf ihren Karren gelegt und hierher gebracht.', options: [['Aufstehen.']] },
  }),
  talk('vision_deer', { needs: [B.stag], title: 'Der Hirsch von früher' }, {
    a: { text: 'Der Splitter im Feuer zeigt euch Bilder von früher. Ihr seht den Hirsch, groß und gesund. Er führt zwei verirrte Kinder aus dem Wald.', options: [['Warum hat er den Splitter verschluckt?', 'soldiers']] },
    soldiers: { text: 'Weil Soldaten kamen. Fürst Karhaz hat sie geschickt, um den Splitter zu holen, und der Hirsch wollte ihn verstecken. In derselben Nacht wurde er krank.', options: [['Aufstehen.']] },
  }),
  talk('vision_captain', { needs: [B.guardian], title: 'Der Hauptmann von Valtheris' }, {
    a: { text: 'Im Feuer seht ihr Valtheris, als dort noch Menschen lebten. Der König gibt seinem Hauptmann den Splitter der Stadt und lässt ihn schwören, ihn zu bewachen.', options: [['Was ist dann passiert?', 'fall']] },
    fall: { text: 'Karhaz hat die Stadt angegriffen. Der Hauptmann starb am Königstor. Am nächsten Abend stand er als Toter wieder auf und bewachte den Splitter weiter.', options: [['Aufstehen.']] },
  }),
  talk('vision_warning', { needs: [B.oracle], title: 'Die Warnung' }, {
    a: { text: 'Im Feuer seht ihr das Orakel, als sie noch lebte. Sie steht auf einem Marktplatz und ruft: „Karhaz will die Sonne anketten!“ Die Leute lachen.', options: [['Hat ihr niemand geglaubt?', 'flood']] },
    flood: { text: 'Niemand. Wenige Monate später war die Sonne weg. Dann ließ Karhaz den Damm öffnen, das Heiligtum lief voll Wasser, und das Orakel ertrank.', options: [['Aufstehen.']] },
  }),
  talk('vision_winter', { needs: [B.tyrant], title: 'Karhaz und Linn' }, {
    a: { text: 'Im Feuer seht ihr einen verschneiten Hof. Männer haben ein Kind vom Pass heruntergetragen. Fürst Karhaz kniet im Schnee und hält seine Tochter Linn im Arm. Sie ist erfroren.', options: [['Und dann hat er die Sonne angekettet?', 'chain']] },
    chain: { text: 'Ja. Er ließ eine riesige Kette schmieden und zog die Sonne zu sich heran. Dabei brachen fünf Splitter ab. Einer davon liegt hier im Feuer.', options: [['Aufstehen.']] },
  }),
  talk('vision_keepers', { needs: [B.tyrant], title: 'Die Sonnenhüter' }, {
    a: { text: 'Im Feuer seht ihr einen Bruder und eine Schwester. Sie sind die Sonnenhüter. Jeden Morgen sorgen sie dafür, dass die Sonne pünktlich aufgeht.', options: [['Was hat Karhaz mit ihnen gemacht?', 'caught']] },
    caught: { text: 'Als er die Kette nach der Sonne warf, hielten die beiden die Sonne fest. Die Kette wickelte sich auch um sie. So wurden sie zum Herzen der Eclipse.', options: [['Aufstehen.']] },
  }),
  talk('vision_last_evening', { needs: [doneFlag('cit_anchors')], until: B.heart, title: 'Der letzte Abend' }, {
    a: { text: 'Das Feuer brennt heute heller als sonst. Alle aus dem Hof sitzen darum herum: Reesa, Brannoc, Talla, Maera, Corvin und Ysolde. Keiner geht schlafen.', options: [['Was zeigt uns der Splitter?', 'keepers']] },
    keepers: { text: 'Er zeigt euch die beiden Sonnenhüter. Sie haben gehört, wie die Anker gefallen sind. Die Schwester lächelt, und der Bruder drückt ihre Hand.', options: [['Aufstehen.']] },
  }),
  talk('vision_morning', { needs: [B.heart], title: 'Der erste Morgen' }, {
    a: { text: 'Das Feuer brennt ruhig, und im Osten wird es hell. Alle aus dem Hof stehen an der Mauer und sehen zu, wie die Sonne aufgeht. Keiner sagt etwas.' + (FROST_READY ? ' Nur oben am Pass schneit es weiter.' : ''), options: [['Brauchen wir das Feuer noch?', 'fire']] },
    fire: { text: 'Ja, für die Nächte. Solange die Kette nachts zurückkommt, holt euch der Splitter im Feuer weiter hierher, wenn ihr fallt.', options: [['Aufstehen.']] },
  }),
  talk('vision_feast', { needs: [B.heart, doneFlag('cit_tower')], title: 'Corvins Fest' }, {
    a: { text: 'Am Abend feiert der ganze Hof. Auf der Wiese stehen lange Tische mit Suppe, Kuchen und Tallas hartem Brot. Corvin läuft herum und verlangt von niemandem Geld.', options: [['Und was machen die anderen?', 'all']] },
    all: { text: 'Brannoc tanzt. Ysolde schreibt alles mit. Maera ist am Tisch eingeschlafen. Und Reesa schaut immer wieder nach Osten, ob die Sonne morgen auch wirklich wiederkommt.', options: [['Aufstehen.']] },
  }),
  ...(FROST_READY ? [FROST_VISION] : []), ...(LIGHT_READY ? [LIGHT_VISION] : []), ...(CHAIN_READY ? [CHAIN_VISION] : []), ...(SEA_READY ? [SEA_VISION] : []), ...MORNING_VISIONS,
  ...(UNDERCITY_READY ? [UNDER_VISION] : []),
];
/** Ruheszenen, wenn das Feuer nichts Neues zeigt */
export const REST: TalkLine[] = [
  { text: 'Ihr wärmt euch am Feuer. In der Mitte leuchtet der Splitter der Sonne.' },
  { text: 'Jemand hat einen Topf Suppe ans Feuer gestellt. Sie schmeckt nach Zwiebeln und ist schön heiß.' },
  { text: 'Vor der Mauer streift ein Verlorener vorbei. Er sieht das Feuer und dreht um.' },
  { text: 'Ihr ruht euch aus. Wenn ihr so weit seid, geht zum Portal.' },
  { text: 'Talla hat Brot am Feuer gebacken. Es ist verbrannt, aber alle loben es.', needs: [B.stag] },
  { text: 'Es ist noch hell genug, um ohne Laterne am Feuer zu sitzen. Das gab es hier hundert Jahre lang nicht.', needs: [B.heart] },
];
