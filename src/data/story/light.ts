/** Die Wüste am Leuchtturm: Fundstücke, Bild im Feuer, Nesrins Geschichte nach dem Sieg und Zwischenrufe unterwegs. Eingehängt in data/lore, ./visions und sim/world/talk. */
import type { CompanionId } from '../../contracts/ids';
import type { LoreDef } from '../lore';
import { BOSS_FLAG as B, talk, type TalkLine } from './types';

/** Der Reihe nach: wie aus einem warmen Zimmer für Linn die Kette wurde. Karhaz’ Briefe, die beiden Bauzeichnungen, Nesrins Tagebuch. */
const PAGES: [title: string, text: string][] = [
  ['Brief an Nesrin, Blatt 1', 'Verehrte Nesrin, man sagt, in Eurem Leuchtturm sei es auch im Winter warm. Meine Tochter Linn friert jede Nacht, und das Brennholz wird knapp. Könnt Ihr mir zeigen, wie man Sonnenlicht in ein Zimmer holt?\n\nKarhaz'],
  ['Brief an Nesrin, Blatt 2', 'Euer Brief ist da, und ich habe ihn Linn vorgelesen. Sie will wissen, ob man das Licht auch anfassen kann. Den Spiegel für ihr Zimmer bestelle ich noch heute beim Glasmacher. Ich danke Euch von Herzen.\n\nKarhaz'],
  ['Bauzeichnung: Linns Zimmer', 'Ein Spiegel am Fenster fängt die Sonne ein. Ein zweiter an der Decke wirft das Licht auf das Bett. So bleibt es bis zum Abend warm. Bitte das Glas jeden Tag putzen!\n\nGezeichnet für Karhaz und seine Tochter Linn, Nesrin'],
  ['Brief an Nesrin, Blatt 3', 'Der Glasmacher braucht noch zwei Wochen, und unser Brennholz ist verbraucht. In meiner Winterburg liegt noch welches, darum schicke ich Linn mit ihrer Amme dorthin. Wenn sie zurückkommt, ist ihr Zimmer fertig.\n\nKarhaz'],
  ['Brief an Nesrin, Blatt 4', 'Linn ist auf dem Weg in die Winterburg erfroren. Drei Tage später kam das Glas. Sagt mir eines, Nesrin: Wie viele Spiegel braucht man, damit es nie wieder Winter wird?\n\nKarhaz'],
  ['Nesrins Tagebuch, Seite 1', 'Karhaz hat mir eine neue Zeichnung geschickt, mit zweihundert Spiegeln und einer Kette. Er will die Sonne festbinden. Ich habe ihm geschrieben, dass dann alle anderen im Dunkeln sitzen. Er hat nicht geantwortet.\n\nNesrin'],
  ['Bauzeichnung: die Kette', 'Zweihundert Spiegel werfen Sonnenlicht in das heiße Eisen. Nur so kann ein Kettenglied die Sonne festhalten. Zwölf Hauptleute ziehen die Kette hinauf, und jeder behält ein Glied als Lohn.\n\nKarhaz, nach den Plänen von Nesrin'],
  ['Nesrins Tagebuch, Seite 2', 'Heute Mittag ist es dunkel geworden, und es wird nicht mehr hell. Ich konnte noch ein wenig Sonnenlicht in den Turm holen. Mehr gibt es nicht mehr. Ohne meine Zeichnungen wäre das nie passiert.\n\nNesrin'],
  ['Nesrins Tagebuch, Seite 3', 'Heute standen Männer von Karhaz vor dem Turm und wollten auch dieses letzte Licht. Ich habe den Strahl auf sie gerichtet, bis sie weggelaufen sind. Ab jetzt lasse ich niemanden mehr herein, egal was er erzählt.\n\nNesrin'],
  ['Nesrins Tagebuch, letzte Seite', 'Hundert Jahre sind vorbei. Heute hat mir Tarik, der junge Lampenmacher, Suppe gebracht. Er sagt, dass nicht jeder ein Dieb ist, der zum Turm kommt. Vielleicht hat er recht. Aber wie soll ich das von hier oben erkennen?\n\nNesrin'],
];
export const LIGHT_LORE: LoreDef[] = PAGES.map(([title, text], i) => ({ id: `light_${i + 1}`, region: 'lightsands', title, text }));

export const LIGHT_VISION = talk('vision_light', { needs: [B.keeper], title: 'Ein warmes Zimmer' }, {
  a: { text: 'Der Splitter im Feuer zeigt euch den Leuchtturm vor hundert Jahren. Nesrin, die Lichtwärterin, stellt einen Spiegel ans Fenster, und das Zimmer wird warm. Dann zeichnet sie alles auf und schickt es Fürst Karhaz.', options: [['Wusste sie, was er vorhat?', 'knew']] },
  knew: { text: 'Nein, und er selbst wusste es auch noch nicht. Er wollte nur, dass seine Tochter Linn nicht mehr friert. Erst nach Linns Tod hat er aus Nesrins Zeichnungen die Kette für die Sonne gemacht.', options: [['Aufstehen.']] },
});

const NESRIN = { who: 'Nesrin', sound: 'light_keeper' };
/** Nesrins Wahrheit, gleich nach dem ersten Sieg */
export const LIGHT_TRUTH = talk('story_nesrin_truth', { title: 'Nesrins Geschichte' }, {
  a: { ...NESRIN, tone: 'sad', text: 'Setzt euch zu mir. Vor hundert Jahren hat Karhaz mir geschrieben. Seine Tochter Linn fror jede Nacht, und er wollte ein warmes Zimmer für sie.', options: [['Und du hast ihm geholfen?', 'help']] },
  help: { ...NESRIN, tone: 'sad', text: 'Ja. Ich habe ihm gezeigt, wie man Sonnenlicht mit Spiegeln einfängt. Aber bevor das Zimmer fertig war, ist Linn erfroren. Danach hat er mit meinen Zeichnungen die Sonne angekettet.', options: [['Das konntest du nicht wissen.', 'guilt'], ['Welches Licht brennt oben im Turm?', 'light']] },
  guilt: { ...NESRIN, tone: 'think', text: 'Nein. Aber seitdem habe ich keinem Fremden mehr geglaubt, hundert Jahre lang. Euch auch nicht, und das tut mir leid.', options: [['Welches Licht brennt oben im Turm?', 'light']] },
  light: { ...NESRIN, tone: 'happy', text: 'Das letzte Sonnenlicht von damals. Nehmt einen Funken davon mit nach Hause! Und aus meinem besten Glas schleife ich euch einen Handspiegel. Damit könnt ihr selbst Licht auf eure Gegner werfen.', options: [['Danke, Nesrin.']] },
});

export type LightCall = 'beam' | 'crank' | 'marshal' | 'tower';
type Calls = Record<LightCall, TalkLine>;
/** Zwischenrufe, je Anlass höchstens einmal im Lauf: Der Strahl kommt, die Kurbel ist gedreht, Kasimirs Lager, der Fuß des Turms. */
export const LIGHT_CALLS: Record<CompanionId | 'hero', Calls> = {
  hero: {
    beam: { tone: 'surprised', text: 'Der Strahl kommt! Schnell hinter einen Stein!' }, crank: { tone: 'happy', text: 'Das Licht kommt! Darin sehen sie uns nicht mehr.' },
    marshal: { tone: 'think', text: 'Überall Soldaten und Ketten. Das muss Kasimirs Lager sein.' }, tower: { tone: 'surprised', text: 'Da oben wohnt also Nesrin, die Lichtwärterin.' },
  },
  c_guardian: {
    beam: { tone: 'threat', text: 'Der Strahl kommt! In den Schatten, sofort!' }, crank: { tone: 'triumph', text: 'Jetzt sind sie geblendet. Angriff!' },
    marshal: { tone: 'neutral', text: 'Das ist Kasimirs Lager. Lockt ihn ins große Turmlicht, dort ist er verwundbar.' }, tower: { tone: 'neutral', text: 'Nesrin beschützt nur, was ihr anvertraut ist. Ich würde es genauso machen.' },
  },
  c_arcanist: {
    beam: { tone: 'surprised', text: 'Gleich wird es hier sehr hell und sehr heiß. Hinter den Stein, bitte!' }, crank: { tone: 'happy', text: 'Sehr gut! Geblendete Gegner erleiden mehr Schaden. Das habe ich doch gesagt.' },
    marshal: { tone: 'think', text: 'Kasimir trägt sein Licht in einem Glas. Zu viel Licht, und das Glas platzt. Das ist einfache Physik.' }, tower: { tone: 'think', text: 'Hier hat Karhaz gelernt, wie man Sonnenlicht einfängt. Und dann hat er es falsch benutzt.' },
  },
  c_hunter: {
    beam: { tone: 'surprised', text: 'Achtung, der Strahl! Ich will nicht gegrillt werden!' }, crank: { tone: 'laugh', text: 'Licht an! Jetzt laufen sie gegen die Wände!' },
    marshal: { tone: 'think', text: 'Hier riecht es nach Eintopf. Kasimir hat Vorräte, und wir haben Hunger. Das passt doch!' }, tower: { tone: 'surprised', text: 'So viele Stufen! Ich hoffe, Nesrin kommt zu uns herunter.' },
  },
  c_healer: {
    beam: { tone: 'surprised', text: 'Der Strahl kommt! Bitte alle in den Schatten!' }, crank: { tone: 'happy', text: 'Das Licht hilft uns. Aber bleibt selbst nicht zu lange darin stehen!' },
    marshal: { tone: 'sad', text: 'Kasimir hat so viele Menschen zur Arbeit an der Kette gezwungen. Passt gut auf euch auf.' }, tower: { tone: 'sad', text: 'Nesrin war hundert Jahre lang allein hier. Kein Wunder, dass sie niemandem mehr traut.' },
  },
};
