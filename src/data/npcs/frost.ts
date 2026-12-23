/** Was die Bewohner zur Frostkrone sagen: ein Gespräch nach Edda, davor und danach Alltagszeilen. Wird in ./index an die Figuren gehängt. */
import { BOSS_FLAG as B, talk, type NpcDef, type TalkDef, type TalkLine } from '../story/types';

const after = { needs: [B.nurse] }, rumor = { needs: [B.tyrant], until: B.nurse };
const FROST: Record<string, { talk: TalkDef; idle: TalkLine[] }> = {
  veyra: {
    talk: talk('talk_veyra_frost', after, {
      a: { text: 'Ihr wart oben auf dem Pass? Setzt euch ans Feuer, ich habe Suppe für euch. Habt ihr Edda getroffen, die Amme von Linn?', options: [['Sie hat Feuer für Linn gesammelt.', 'wait'], ['Du kennst Edda?', 'knew']] },
      knew: { text: 'Nur aus Erzählungen. Sie ist damals Holz holen gegangen, und als sie zurückkam, war Linn erfroren. Das hat sie sich nie verziehen.', options: [['Das ist traurig.', 'wait']] },
      wait: { text: 'Hundert Jahre lang hat sie sich um ein Kind gekümmert, das nicht mehr da ist. Jetzt darf sie aufhören. Das habt ihr gut gemacht.', options: [['Auf dem Pass schneit es immer noch.', 'blankets'], ['Jetzt brennt ein Licht für sie.']] },
      blankets: { text: 'Wenn die Sonne wieder jeden Tag aufgeht, taut auch der Pass. Darauf freue ich mich. Und jetzt esst, sonst wird die Suppe kalt.', options: [['Wir essen ja schon.']] },
    }),
    idle: [
      { text: 'Oben am Pass steht die Winterburg von Karhaz. Dort ist seine Tochter Linn erfroren, und seitdem schneit es da oben ohne Pause.', until: B.nurse },
      { text: 'Edda sammelt kein Feuer mehr. Seitdem brennen oben in der Burg wieder Lichter, ich sehe sie von hier aus.', needs: [B.nurse] },
    ],
  },
  brannoc: {
    talk: talk('talk_brannoc_frost', after, {
      a: { text: '„Diese Laterne hat meine Familie gebaut. Hier unten ist unser Zeichen.“ Brannoc dreht sie um. „Sie war für Linn, die Tochter von Karhaz, weil sie Angst im Dunkeln hatte.“', options: [['Kannst du sie wieder herrichten?', 'fix'], ['Deine Familie hat für Karhaz gearbeitet?', 'linn']] },
      fix: { text: 'Kaputt ist da nichts. Sie braucht einen neuen Docht und etwas Öl. Lasst euch im Archiv zeigen, wie man sie aufstellt, dann könnt ihr sie mitnehmen.', options: [['Das machen wir.']] },
      linn: { text: 'Ja. Erst haben wir ihm diese Laterne gemacht, und nach Linns Tod die Kette für die Sonne. Auf die Laterne bin ich stolz.', options: [['Und sie brennt noch immer.', 'fix'], ['Das kannst du auch sein.', 'fix']] },
    }),
    idle: [{ text: 'Auf dem Pass friert euch das Eisen an den Fingern fest. Zieht Handschuhe an, bevor ihr eine Klinge anfasst.', ...rumor }],
  },
  ysolde: {
    talk: talk('talk_ysolde_frost', after, {
      a: { text: 'Ich habe den Eintrag gefunden: Burg Frostkrone, ein Schlitten, zwei Fahrgäste, ein Kutscher. Unter „Ankunft“ steht nichts. Die Amme hieß Edda, und der Kutscher hieß Halvar.', options: [['Was hat der Kutscher getan?', 'coach'], ['Was steht dort über Linn?', 'linn']] },
      coach: { text: 'Er ist ins Tal gelaufen, um Hilfe zu holen, und hat auf dem Rückweg den Pass freigeräumt. Der Schlitten ist nie gekommen, aber niemand hat es ihm gesagt.', options: [['Er räumt noch immer.', 'note']] },
      linn: { text: 'Linn ist in jener Nacht im Schlitten erfroren, während Edda Holz suchte. Kurz danach hat ihr Vater Karhaz die Kette für die Sonne bestellt. Der Auftrag liegt in demselben Buch.', options: [['Dann hat alles auf dem Pass angefangen.', 'note']] },
      note: { text: 'Ich trage nach: „Der Schlitten wurde gefunden. Ein Licht wurde angelassen.“ Die Anleitung für die Laterne liegt im Archiv bei den Werkzeugen. Ihr könnt sie dort lernen.', options: [['Danke, Ysolde.']] },
    }),
    idle: [{ text: 'Karhaz besaß eine Winterburg am Pass, die Frostkrone. Auf dem Weg dorthin ist seine Tochter Linn erfroren. Edda, ihre Amme, wird seitdem auf dem Pass gesehen.', ...rumor }],
  },
  maera: {
    talk: talk('talk_maera_frost', after, {
      a: { text: 'Ich habe unter den Toten nach einer Linn gefragt – nein, Herr Müller, nicht Lina, Linn –, und keiner hat sie je gesehen. Erst habe ich mir Sorgen gemacht, und dann habe ich nachgerechnet.', options: [['Was hast du ausgerechnet?', 'sum'], ['Müssen wir uns auch Sorgen machen?', 'sum']] },
      sum: { text: 'Linn ist gestorben, bevor Karhaz die Sonne angekettet hat. Damals sind die Toten noch nicht wieder aufgestanden. Linn hat also längst ihre Ruhe, und nur Edda hat das nicht gewusst.', options: [['Das müsste ihr jemand sagen.', 'tell'], ['Dann hat Linn es gut.']] },
      tell: { text: 'Das mache ich, sobald sie hier vorbeikommt. Ich habe ihr schon einen Stuhl hingestellt – den mit dem Kissen, ja, Ihren, Herr Müller, Sie sitzen doch sowieso nie.', options: [['Das wird sie freuen.']] },
    }),
    idle: [{ text: 'Vom Pass kommt nie einer zu mir an den Altar. Ich glaube, die da oben haben noch gar nicht gemerkt, dass sie gestorben sind.', ...rumor }],
  },
  corvin: {
    talk: talk('talk_corvin_frost', after, {
      a: { text: 'Ihr wart in der Frostkrone, in der reichsten Burg im ganzen Land? Dann sagt mir bitte, dass ihr das Tafelsilber mitgebracht habt!', options: [['Nur eine Laterne.', 'lamp'], ['Der Tisch war noch gedeckt.', 'table']] },
      lamp: { text: '„Eine Laterne.“ Corvin atmet tief durch und schreibt es auf. „Nein, behaltet sie lieber. So etwas kann ich nicht verkaufen, da fragen die Leute nach der Geschichte dazu.“', options: [['Und die ist traurig.']] },
      table: { text: '„Noch gedeckt?“ Er legt den Stift weg. „Dann lasst ihn so. Ich verkaufe ja fast alles, aber keinen Teller, der für jemanden bestimmt ist.“', options: [['Wir haben ihn so gelassen.']] },
    }),
    idle: [{ text: 'Der Weg zur Frostkrone soll wieder frei sein. Nehmt Feuerholz mit! Ich verkaufe zufällig welches.', ...rumor }],
  },
  talla: {
    talk: talk('talk_talla_frost', after, {
      a: { text: 'Ihr habt gegen einen Mann mit einer Schneeschaufel gekämpft? Zeigt mal! Hat er sie oben angefasst oder in der Mitte?', options: [['In der Mitte.', 'grip'], ['Er wollte nur den Weg räumen.', 'road']] },
      grip: { text: 'Talla schnappt sich den Besen und schiebt damit eine Puppe quer über den Hof. „Das ist ja großartig, da kommt keiner mehr an mich heran! Morgen üben wir alle mit Besen!“', options: [['Der Hof wird sauber wie nie.']] },
      road: { text: '„Hundert Jahre lang denselben Weg?“ Talla lässt den Besen sinken. „Und keiner hat ihm gesagt, dass er mal Pause machen darf! Das sage ich hier ab heute öfter. Erinnert mich bitte daran!“', options: [['Talla, mach mal Pause.']] },
    }),
    idle: [{ text: 'Auf dem Pass frieren euch die Füße fest, wenn ihr zu lange steht! Also lauft von Feuer zu Feuer, das ist sowieso das beste Training!', ...rumor }],
  },
};
/** Hängt das Gespräch vor das letzte (es bleibt das letzte) und die Zeilen hinten an. */
export const withFrost = (n: NpcDef): NpcDef => { const f = FROST[n.id]; return f ? { ...n, talks: [...n.talks.slice(0, -1), f.talk, n.talks.at(-1)!], idle: [...n.idle, ...f.idle] } : n; };
