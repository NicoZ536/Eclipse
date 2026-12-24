/** Fundstücke und Bild am Feuer zum Land im Morgen. Eingehängt in data/lore und data/story/visions. */
import type { LoreDef } from '../lore';
import { MORNING_READY } from '../stages';
import { BOSS_FLAG as B, talk, type TalkDef } from './types';

/** Albrechts Haushaltsbuch: der letzte Sommer mit Linn, die Abfahrt und warum er es dunkel haben will. */
const PAGES: [when: string, text: string][] = [
  ['Juni', 'Linn ist heute für den Sommer angekommen. Sie ist sechs und die Tochter von Fürst Karhaz. Um neun Uhr ist sie mit Schuhen und Strümpfen in den Mühlbach gesprungen. Ich habe ihr neue Schuhe hingestellt. Albrecht, Haushofmeister'],
  ['August', 'Linn hat mich vor Sonnenaufgang geweckt und an der Hand in den Garten gezogen. Dort haben wir zugesehen, wie es hell wird. Für so etwas gibt es in diesem Buch keine Spalte. Ich schreibe es trotzdem auf. Albrecht, Haushofmeister'],
  ['Winter', 'Linn ist längst wieder zu Hause bei ihrem Vater. Heute schrieb mir Berta, die Köchin in seiner Burg: Das Brennholz geht aus, Linn hustet, und der Fürst braucht meine Hilfe. Ich fahre sofort hin. Albrecht, Haushofmeister'],
  ['die Abfahrt', 'Der Fürst schickt Linn in seine Winterburg am Pass, denn dort gibt es noch Brennholz. Den Tag soll ich bestimmen. Es schneit, und Halvar, der Kutscher, möchte warten. Ich habe gesagt: Fahrt los, das Wetter hält. Albrecht, Haushofmeister'],
  ['die Nachricht', 'Halvar ist zurück. Auf dem Pass kam ein Schneesturm, und Linn ist erfroren. Der Fürst weiß nicht, dass ich gesagt habe, sie sollen fahren. Halvar hat es ihm nicht erzählt. Ich auch nicht. Albrecht, Haushofmeister'],
  ['Frühling', 'Ich bin wieder im Sommerhaus. Sobald morgens die Sonne hereinscheint, sehe ich Linn im Garten und weiß wieder, was ich getan habe. Ich habe alle Läden geschlossen. Im Dunkeln ist es leichter. Albrecht, Haushofmeister'],
  ['letzte Seite', 'Hundert Jahre war es dunkel, und ich hatte alles vergessen, sogar dass ich tot bin. Jetzt scheint die Sonne wieder. Ich habe Mechthild, der Weberin, gesagt, dass die Toten im Licht verschwinden. Das ist gelogen, aber nun webt sie Tücher für das ganze Tal. Albrecht'],
];
export const MORNING_LORE: LoreDef[] = MORNING_READY ? PAGES.map(([when, text], i) => ({ id: `morning_${i + 1}`, region: 'morningland', title: `Albrechts Haushaltsbuch, ${when}`, text })) : [];

/** Der Schlusspunkt aller Etappen: Den Sonnenaufgang mit allen zeigt der Film `m_close`, das Bild am Feuer den letzten, den Linn gesehen hat. */
export const MORNING_VISIONS: TalkDef[] = MORNING_READY ? [talk('vision_sunrise', { needs: [B.heart, B.steward], title: 'Linns Sonnenaufgang' }, {
  a: { text: 'Der Splitter im Feuer zeigt euch das Sommerhaus vor hundert Jahren. Es ist noch dunkel. Ein kleines Mädchen zieht einen sehr großen, sehr verschlafenen Mann an der Hand in den Garten.', options: [['Sind das Linn und Albrecht?', 'child']] },
  child: { text: 'Ja. Linn ist sechs und trägt ihre Laterne. Sie stellt sie neben ein Blumenbeet und sagt: „Die brauchen wir gleich nicht mehr.“', options: [['Und dann?', 'sun']] },
  sun: { text: 'Dann geht die Sonne auf. Linn zählt laut mit, wie lange es dauert, und verzählt sich zweimal. Albrecht lacht. Das hat im ganzen Haus noch nie jemand gehört.', options: [['Und heute?', 'word']] },
  word: { text: 'Heute steht die Laterne wieder neben dem Blumenbeet. Albrecht sitzt davor und sieht jeden Morgen zu, wie es hell wird. Manchmal zählt er dabei leise mit.', options: [['Sitzen bleiben.']] },
})] : [];
