/** Was die Bewohner zur Frostkrone sagen: ein Gespräch nach Edda, davor und danach Alltagszeilen. Wird in ./index an die Figuren gehängt. */
import { BOSS_FLAG as B, talk, type NpcDef, type TalkDef, type TalkLine } from '../story/types';

const after = { needs: [B.nurse] }, rumor = { needs: [B.tyrant], until: B.nurse };
const FROST: Record<string, { talk: TalkDef; idle: TalkLine[] }> = {
  veyra: {
    talk: talk('talk_veyra_frost', after, {
      a: { text: 'Ihr wart oben auf dem Pass? Dann zieht erst mal die nassen Stiefel aus, ich habe Suppe auf dem Feuer. Und die Amme, habt ihr sie gefunden?', options: [['Sie hat noch auf das Kind gewartet.', 'wait'], ['Du hast von ihr gewusst?', 'knew']] },
      knew: { text: 'Als ich klein war, hieß es, auf dem Pass singt nachts eine Frau. Die Erwachsenen haben gesagt, das ist nur der Wind, und dann haben sie schnell die Läden zugemacht.', options: [['Es war nicht der Wind.', 'wait']] },
      wait: { text: 'Das kann ich gut verstehen. Man stellt jeden Abend einen Teller hin, weil man denkt, wenn man ihn wegräumt, kommt bestimmt keiner mehr.', options: [['Neben deinem Feuer liegen auch zwei Decken.', 'blankets'], ['Jetzt brennt ein Licht für sie.']] },
      blankets: { text: '„Die liegen da, weil es nachts zieht.“ Veyra faltet eine der Decken neu, obwohl sie schon ordentlich gefaltet war. „So, und jetzt esst, sonst wird die Suppe kalt.“', options: [['Wir essen ja schon.']] },
    }),
    idle: [
      { text: 'Bei klarer Luft sieht man oben am Pass eine Burg. Da schneit es noch immer, schon mein ganzes Leben lang.', until: B.nurse },
      { text: 'In der Burg am Pass ist nachts jetzt ein Fenster hell. Ich schaue jeden Abend nach, ob es noch brennt.', needs: [B.nurse] },
    ],
  },
  brannoc: {
    talk: talk('talk_brannoc_frost', after, {
      a: { text: '„Diese Laterne kenne ich. Die hat mein Meister für das Kinderzimmer gemacht.“ Brannoc dreht sie um und zeigt auf eine Kerbe am Boden. „Da bin ich mit der Feile abgerutscht. Ich war noch Lehrling.“', options: [['Kannst du sie wieder herrichten?', 'fix'], ['Dann hast du Linn gekannt?', 'linn']] },
      fix: { text: 'Kaputt ist da nichts. Sie braucht einen neuen Docht und etwas Öl. Lasst euch im Archiv zeigen, wie man sie aufstellt, dann könnt ihr sie mitnehmen.', options: [['Das machen wir.']] },
      linn: { text: 'Ich habe sie einmal gesehen, beim Abliefern. Sie wollte wissen, ob das Licht auch brennt, wenn sie schläft. Ich habe gesagt, dafür ist es da.', options: [['Es brennt noch immer.', 'fix'], ['Das war eine gute Antwort.', 'fix']] },
    }),
    idle: [{ text: 'Auf dem Pass friert euch das Eisen an den Fingern fest. Zieht Handschuhe an, bevor ihr eine Klinge anfasst.', ...rumor }],
  },
  ysolde: {
    talk: talk('talk_ysolde_frost', after, {
      a: { text: 'Ich habe den Eintrag gefunden: Burg Frostkrone, ein Schlitten, zwei Fahrgäste, ein Kutscher. Unter „Ankunft“ steht nichts. Die Amme hieß Edda, und der Kutscher hieß Halvar.', options: [['Was hat der Kutscher getan?', 'coach'], ['Was steht dort über Linn?', 'linn']] },
      coach: { text: 'Er ist ins Tal gelaufen, um Hilfe zu holen, und hat auf dem Rückweg den Pass freigeräumt. Das ist belegt. Es ist nicht belegt, dass er je damit aufgehört hat.', options: [['Er räumt noch immer.', 'note']] },
      linn: { text: 'Ein einziger Satz: „Linn hat heute allein die Stiefel angezogen, rechts und links vertauscht.“ So etwas trägt man nicht in ein Burgbuch ein. Ich habe es trotzdem nicht gestrichen.', options: [['Gut so.', 'note']] },
      note: { text: 'Ich trage nach: „Der Schlitten wurde gefunden. Ein Licht wurde angelassen.“ Die Anleitung für die Laterne liegt im Archiv bei den Werkzeugen. Ihr könnt sie dort lernen.', options: [['Danke, Ysolde.']] },
    }),
    idle: [{ text: 'Karhaz besaß eine Winterburg am Pass, die Frostkrone. Von dort ist seine Tochter nicht zurückgekehrt. Mehr steht in diesem Band nicht.', ...rumor }],
  },
  maera: {
    talk: talk('talk_maera_frost', after, {
      a: { text: 'Ich habe unter den Toten nach einer Linn gefragt – nein, Herr Müller, nicht Lina, Linn –, und keiner hat sie je gesehen. Erst habe ich mir Sorgen gemacht, und dann habe ich nachgerechnet.', options: [['Was hast du ausgerechnet?', 'sum'], ['Müssen wir uns auch Sorgen machen?', 'sum']] },
      sum: { text: 'Das Kind ist gestorben, als die Sonne noch offen war. Damals sind alle einfach hindurchgegangen. Linn ist also längst dort, wo es warm ist, und nur die Amme sitzt noch hier und wartet auf sie.', options: [['Das müsste ihr jemand sagen.', 'tell'], ['Dann hat Linn es gut.']] },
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
