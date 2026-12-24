/** Worte der Bosse. `first` beim ersten Kampf, `again`, sobald alle Spieler ihn schon einmal besiegt haben. */
import type { BossId } from '../../contracts/ids';
import type { Tone } from '../../contracts/sim';
import { FROST_LINES } from './frostLines';
import { LIGHT_LINES } from './lightLines';
import { MORNING_LINES } from './morningLines';
import { UNDER_LINES } from './underLines';
import { DOOR_LINES } from './doorLines';
import { HUNT_LINES } from './huntLines';
import { CHAIN_LINES } from './chainLines';
import { SEA_LINES } from './seaLines';
export interface BossLine { text: string; tone: Tone }
export type BossMoments = { intro: BossLine[]; phase2: BossLine[]; phase3: BossLine[]; death: BossLine[] };
const l = (tone: Tone, text: string): BossLine => ({ text, tone });
/** `group`: Fassung für drei und vier Spieler, wo eine Zeile ihre Zahl nennt */
export const BOSS_LINES: Record<BossId, { first: BossMoments; again: BossMoments; group?: { first?: Partial<BossMoments>; again?: Partial<BossMoments> } }> = {
  hollow_stag: {
    first: {
      intro: [l('threat', 'Ich bin der Hüter dieses Waldes. Ich habe den Splitter verschluckt, damit Karhaz ihn nie bekommt. Auch ihr kriegt ihn nicht!')],
      phase2: [l('hurt', 'Der Splitter brennt in mir! Ich kann nicht mehr klar denken. Lauft weg, solange ihr noch könnt!')],
      phase3: [l('angry', 'Niemand verlässt meinen Wald! Niemand verrät Karhaz, wo der Splitter ist!')],
      death: [l('happy', 'Endlich hört das Brennen auf. Nehmt den Splitter und bringt ihn weit weg von Karhaz. Danke.')],
    },
    again: {
      intro: [l('sad', 'Ihr seid es. Ich will nicht gegen euch kämpfen, aber die Kette der Sonne zwingt mich. Macht es kurz!'), l('threat', 'Die Kette hat mich zurückgeholt. Besiegt mich noch einmal, dann habe ich wieder Ruhe!')],
      phase2: [l('hurt', 'Passt auf, gleich verschwinde ich im Nebel! Ich kann nichts dagegen tun!')],
      phase3: [l('angry', 'Jetzt kommen meine Dornen! Lockt mich hinein, dann hänge ich selbst darin fest!')],
      death: [l('happy', 'Danke. Jetzt habe ich wieder eine Weile Ruhe.'), l('happy', 'Gut gekämpft. Die Wege aus dem Wald sind wieder offen.')],
    },
  },
  fallen_guardian: {
    first: {
      intro: [l('threat', 'Halt, Diebe! Ich bin der Wächter von Valtheris. Ich habe geschworen, den Splitter dieser Stadt zu beschützen!')],
      phase2: [l('angry', 'Für Diebe kämpft ihr gut. Aber an mir ist in hundert Jahren keiner vorbeigekommen!')],
      phase3: [l('hurt', 'Ich habe es dem König geschworen! Ich darf nicht aufhören!')],
      death: [l('sad', 'Jetzt verstehe ich. Ihr wollt den Splitter nicht stehlen, ihr wollt die Sonne retten. Nehmt ihn. Meine Wache ist zu Ende.')],
    },
    again: {
      intro: [l('sad', 'Ich weiß, dass ihr keine Diebe seid. Aber die Kette der Sonne lässt mich nicht los. Verteidigt euch!'), l('threat', 'Ihr schon wieder! Die Kette hat mich geweckt, und ich muss das Tor bewachen. Zieht eure Waffen!')],
      phase2: [l('angry', 'Vorsicht, jetzt werde ich schneller!')],
      phase3: [l('hurt', 'Gleich leuchten zwei Siegel auf! Haltet beide, dann bin ich wehrlos!')],
      death: [l('happy', 'Wachablösung. Danke, jetzt kann ich mich ausruhen.'), l('happy', 'Ihr habt gewonnen, und ich bin froh darüber.')],
    },
  },
  drowned_oracle: {
    first: {
      intro: [l('angry', 'Ich bin das Orakel. Ich habe alle vor Karhaz gewarnt, und keiner hat mir geglaubt. Darum bin ich ertrunken. Ihr seid schuld!')],
      phase2: [l('threat', 'Ihr glaubt mir auch nicht? Dann findet doch heraus, welche von uns die echte ist!')],
      phase3: [l('sad', 'Ich habe hier unten um Hilfe gerufen! Niemand ist gekommen!')],
      death: [l('sad', 'Ihr habt mir zugehört. Dann glaubt mir auch das: Karhaz lebt noch. Ihr findet ihn in den Aschelanden.')],
    },
    again: {
      intro: [l('sad', 'Ich gebe euch keine Schuld mehr. Aber die Kette der Sonne zwingt mich trotzdem zu kämpfen.'), l('threat', 'Ich habe vorhergesehen, dass ihr wiederkommt. Die Kette hält mich fest, also wehrt euch!')],
      phase2: [l('surprised', 'Gleich seht ihr mich mehrmals! Nur die echte weint!')],
      phase3: [l('hurt', 'Ich kann das Wasser nicht aufhalten! Passt auf euch auf!')],
      death: [l('happy', 'Das habe ich vorhergesehen. Diesmal habe ich mich darauf gefreut.'), l('happy', 'Endlich ist es still. Danke, dass ihr mir geglaubt habt.')],
    },
  },
  ash_tyrant: {
    first: {
      intro: [l('threat', 'Ich bin Fürst Karhaz, und die Sonne gehört mir! Meine Tochter Linn ist im Winter erfroren. Einen Winter wird es nie wieder geben!')],
      phase2: [l('angry', 'Ja, die Sonne hat mein Land verbrannt! Aber gefroren hat hier nie wieder jemand!')],
      phase3: [l('angry', 'Ihr wollt mir die Sonne wegnehmen? Dann verbrennt ihr mit mir!')],
      death: [l('sad', 'Linn … ich wollte doch nur, dass kein Kind mehr friert. Nehmt meinen Splitter. Lasst die Sonne frei.')],
    },
    again: {
      intro: [l('sad', 'Ich weiß jetzt, dass ich unrecht hatte. Aber meine eigene Kette lässt mich nicht gehen. Kämpft!'), l('threat', 'Kommt her! Wenn ihr mich besiegt, wird der Tag ein Stück länger. Das hätte Linn gefallen.')],
      phase2: [l('angry', 'Gleich schmiede ich am Amboss! Zerschlagt meinen Schild, bevor ich fertig bin!')],
      phase3: [l('hurt', 'Der ganze Boden wird heiß! Schaut hin, wo ihr steht!')],
      death: [l('happy', 'Gut so. Lasst die Sonne scheinen.'), l('sad', 'Ist es draußen hell? Dann hat es sich gelohnt.')],
    },
  },
  eclipse_heart: {
    first: {
      intro: [l('sad', 'Wir haben die Sonne gehütet. – Karhaz hat uns mit ihr angekettet. – Wir wollen nicht kämpfen! – Aber die Kette zwingt uns!')],
      phase2: [l('hurt', 'Die Kette zieht sich fester! – Gleich wird es dunkel! – Bleibt im Licht!')],
      phase3: [l('surprised', 'Zwei Siegel halten die Kette! – Haltet beide fest, dann kommen wir frei!')],
      death: [l('triumph', 'Die Kette ist gerissen! – Bruder, ich kann meine Hände bewegen! – Wir sind frei!')],
    },
    again: {
      intro: [l('sad', 'Die Kette hat uns wieder gepackt. – Nur für diese Nacht. – Helft ihr uns noch einmal?'), l('happy', 'Da seid ihr ja! – Wir haben gehofft, dass ihr kommt. – Passt auf, die Kette zwingt uns zu kämpfen!')],
      phase2: [l('hurt', 'Gleich wird es dunkel! – Bleibt im Licht!')],
      phase3: [l('surprised', 'Fast geschafft! – Jetzt noch die beiden Siegel!')],
      death: [l('triumph', 'Wieder frei! – Und der Tag ist ein Stück länger geworden!'), l('happy', 'Danke! – Bis die Kette uns wieder holt. – Dann kommt ihr ja.')],
    },
  },
  ...SEA_LINES, ...FROST_LINES, ...LIGHT_LINES, ...MORNING_LINES, ...UNDER_LINES, ...DOOR_LINES, ...HUNT_LINES, ...CHAIN_LINES,
};
