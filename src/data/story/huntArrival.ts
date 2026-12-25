/** Was der Begleiter beim Aufbruch zu einer Jagd sagt. Die Sätze der Gebiete handeln von ihren Bossen und passen hier nicht. */
import type { HuntPick } from '../../contracts/ids';
import type { TalkLine } from './types';

export const HUNT_ARRIVAL: Record<HuntPick, TalkLine> = {
  cap_houndmaster: { tone: 'neutral', text: 'Hört ihr das Bellen? Das sind viele Hunde. Bleiben wir leise.' },
  cap_banner: { tone: 'angry', text: 'Da oben weht eine schwarze Sonne. Diese Fahne holen wir herunter.' },
  cap_shield: { tone: 'surprised', text: 'Wer reißt denn ein ganzes Stadttor heraus? Das muss doch furchtbar schwer sein.' },
  cap_powder: { tone: 'think', text: 'Hier riecht es nach Schießpulver. Achtet darauf, wo ihr hintretet.' },
  cap_drummer: { tone: 'neutral', text: 'Ein Theater, und jemand trommelt. Ich glaube nicht, dass es ein schönes Stück wird.' },
  cap_ferryman: { tone: 'neutral', text: 'Dort drüben liegen ihre Flöße. Weit kann sie nicht sein.' },
  cap_chainer: { tone: 'sad', text: 'Seht euch die Gleise an. Hier haben sie die Kette entlanggezogen, Meter für Meter.' },
  cap_watcher: { tone: 'think', text: 'Hohe Türme und freie Sicht. Sie hat uns bestimmt schon gesehen.' },
  cap_surgeon: { tone: 'sad', text: 'Ein Lazarett, in dem niemand schlafen durfte. So etwas denkt sich nur ein schlechter Arzt aus.' },
  cap_twins: { tone: 'think', text: 'Links sieht es aus wie rechts. Merkt euch gut, wer von uns der Echte ist!' },
  cap_quarter: { tone: 'happy', text: 'Riecht ihr das auch? Hier unten brät jemand Würste!' },
  last_camp: { tone: 'neutral', text: 'Jorid kennt den Weg. Bleiben wir bei ihr, egal was kommt.' },
};
