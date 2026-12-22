/** Brannoc, Schmied: grob, wortkarg, duldet keine Haken. Er weiß, warum. */
import { BOSS_FLAG as B, talk, type NpcDef } from '../story/types';
export const brannoc: NpcDef = {
  id: 'brannoc', name: 'Brannoc', role: 'Schmied', bye: 'Wir lassen dich arbeiten.',
  talks: [
    talk('talk_brannoc_prolog', { until: B.stag }, {
      a: { text: 'Zeigt die Waffen. … Hm. Mehr Meinung als Schneide. Ich bin Brannoc, ich mache Dinge ganz. Was draußen bricht, bringt ihr her. Metall auch.', options: [['Schmiedest du alles?', 'all'], ['Warum liegt dein Werkzeug am Boden?', 'floor']] },
      all: { text: 'Klingen, Nägel, Scharniere, Töpfe. Keine Haken.', options: [['Warum keine Haken?', 'floor'], ['Gut zu wissen.']] },
      floor: { text: 'Weil ich keine Haken mache, keine kaufe und nichts an welche hänge. So. Das Eisen ist jetzt kalt, das Thema auch.', options: [['Verstanden.']] },
    }),
    talk('talk_brannoc_stag', { needs: [B.stag] }, {
      a: { text: 'Brannoc dreht ein Stück Geweih im Licht der Esse. „Vom Hirsch. Hohl, aber nicht verrottet. Sauber ausgeräumt. Das hat der selbst getan.“ Er legt es weg, sehr vorsichtig.', options: [['Wer gibt freiwillig sein Herz her?', 'heart'], ['Kannst du etwas daraus machen?', 'make']] },
      heart: { text: 'Einer, der danach schlafen will. Andere behalten ihres und liegen wach.', options: [['Schläfst du?', 'sleep'], ['Gute Nacht, Brannoc.']] },
      sleep: { text: 'Ich schmiede. Das ist fast dasselbe, nur lauter.', options: [['Verstehe.']] },
      make: { text: 'Einen Griff, zwei Knöpfe. Könnte ich. Mache ich nicht. Der hat genug hergegeben.', options: [['Dann lass es liegen.']] },
    }),
    talk('talk_brannoc_guardian', { needs: [B.guardian] }, {
      a: { text: '„Die Rüstung des Wächters. Dritte Nietreihe von oben, eine sitzt schief. Das war mein Lehrjahr.“ Er sagt nicht dazu, wie lange das her sein muss.', options: [['Valtheris fiel vor hundert Jahren.', 'years'], ['Du hast dich gut gehalten.', 'joke']] },
      years: { text: 'Dann wird es wohl stimmen. Seit einem bestimmten Tag sind meine Hände warm. Der Rest von mir ist an dem Tag stehen geblieben. Manche würden das Glück nennen.', options: [['Was für ein Tag?', 'later']] },
      joke: { text: '„Ha.“ Es klingt wie ein Hammer, der danebengeht. „Es gibt Arbeit, nach der man nicht mehr altert. Ich empfehle sie keinem.“', options: [['Was für Arbeit?', 'later']] },
      later: { text: 'Fragt mich, wenn ihr in den Aschelanden wart. Dann muss ich nicht den ersten Satz sagen.', options: [['Das tun wir.']] },
    }),
    talk('talk_brannoc_oracle', { needs: [B.oracle] }, {
      a: { text: 'Er hat an einer Kette gefeilt, Glied um Glied, bis keine mehr da war. „Das Orakel hat also geredet. Hat es gesagt, warum man die Sonne zudecken musste?“', options: [['Nein.', 'no'], ['Weißt du es?', 'yes']] },
      no: { text: 'Er nickt lange. „Höflich von ihm. Das hätte ich dem Ding nicht zugetraut.“', options: [['Brannoc?', 'warn']] },
      yes: { text: 'Ich weiß, wie schwer sie ist. Mehr sage ich heute nicht.', options: [['Wie schwer … die Sonne?', 'warn']] },
      warn: { text: 'Nehmt Wasser mit in die Aschelande. Der Fürst wird euch seinen Haken zeigen wollen, er ist stolz darauf. Seht ihn nicht an, als wäre es gute Arbeit.', options: [['War es gute Arbeit?', 'good'], ['Wir denken daran.']] },
      good: { text: 'Ja. Das ist das Schlimme.', options: [['Wir fragen nicht weiter.']] },
    }),
    talk('talk_brannoc_tyrant', { needs: [B.tyrant] }, {
      a: { text: '„Die Kette war von vielen. Der Haken war von mir.“ Er hält euch die Hände hin, als wolle er sie abgeben. „Der Fürst sagte: Kein Kind erfriert mehr. Ich hatte im Winter davor eins begraben.“', options: [['Du konntest es nicht wissen.', 'spared', 'story_brannoc_spared'], ['Du hättest fragen müssen.', 'blamed', 'story_brannoc_blamed']] },
      spared: { text: '„Ich habe den Haken geschärft. Für einen Eimer schärft man keinen Haken. Ich wusste genug.“ Trotzdem sinken seine Schultern ein Stück.', options: [['Und jetzt?', 'anchor']] },
      blamed: { text: '„Ja.“ Keine Ausrede, nicht einmal eine Pause. „Das hat mir in hundert Jahren keiner gesagt. Danke.“', options: [['Und jetzt?', 'anchor']] },
      anchor: { text: 'Jetzt schleife ich denen die Klingen, die für meinen Haken bezahlt haben. Oder ihrem Schatten, ist mir gleich. Die Zitadelle hängt an Ankern. Zerschlagt sie. Zerschlagt alles, woran etwas hängt.', options: [['Mit deinen Klingen.']] },
    }),
    talk('talk_brannoc_link', { needs: ['event_chain_link'] }, {
      a: { text: 'Ihr hattet ein Glied von der großen Kette in den Händen. Ich rieche das. Stand eine Nummer darauf?', options: [['Was für eine Nummer?', 'number'], ['Wir haben uns nur verbrannt.', 'burns']] },
      number: {
        text: 'Jedes Glied hat eine. Zweitausend Glieder, tausend Leute, und jeder kannte nur seins. So baut man, wenn hinterher keiner etwas gewusst haben soll.',
        alt: [[B.tyrant, 'Jedes Glied hat eine. Zweitausend Glieder, tausend Leute, und jeder kannte nur seins. Der Haken hatte keine. Den gab es einmal. Da wusste ich auch so, welcher meiner war.']],
        options: [['Jetzt ist es eines weniger.']],
      },
      burns: { text: 'Salbe steht im Regal, gelber Topf. Nicht der blaue. Der blaue ist für Achsen.', options: [['Gelb.']] },
    }),
    talk('talk_brannoc_heart', { needs: [B.heart] }, {
      a: { text: 'In der Schmiede hängt ein Topf an der Wand. An einem Haken. „Der erste“, sagt Brannoc. „Er hält einen Topf. Mehr soll er nicht.“', options: [['Ein guter Haken.', 'pot'], ['Was machen deine Hände?', 'hands']] },
      pot: { text: '„Er ist schief.“ Brannoc sieht ihn lange an und lässt ihn hängen.', options: [['Schief hält auch.']] },
      hands: { text: '„Kalt. Heute früh, zum ersten Mal.“ Er reibt sie und grinst, als hätte er etwas geschenkt bekommen. „Und da ist ein graues Haar. Seht ihr es? Da.“', options: [['Es steht dir.']] },
    }),
    talk('talk_brannoc_night', { needs: [B.heart], later: 'talk_brannoc_heart' }, {
      a: { text: 'Heute Nacht war der Himmel wieder zu. Ich lag wach und dachte: So sitzen Haken. Man reißt sie nicht heraus. Man dreht sie, ein Stück, und noch ein Stück.', options: [['Was heißt das für uns?', 'turn']] },
      turn: {
        text: 'Härtere Schneiden, längere Griffe und wiederkommen. Ich halte die Esse heiß.',
        alt: [
          ['story_brannoc_blamed', 'Härtere Schneiden und wiederkommen. Ihr habt gesagt, ich hätte fragen müssen. Also frage ich jetzt, bei jedem Stück: Wofür? Bei euren Klingen weiß ich es.'],
          ['story_brannoc_spared', 'Härtere Schneiden und wiederkommen. Ihr habt gesagt, ich konnte es nicht wissen. Diesmal weiß ich genau, wofür ich schmiede. Fühlt sich anders an. Leichter im Arm.'],
        ],
        options: [['Dann heiz ein.']],
      },
    }),
  ],
  idle: [
    { text: 'Wer hat das hier geschärft? Ihr? Womit, mit Brot?' },
    { text: 'Nicht anlehnen, das ist heiß. Hier ist alles heiß.' },
    { text: 'Talla hat wieder drei Übungsschwerter zerlegt. Ich baue sie inzwischen aus Zaunlatten. Sie merkt es nicht.' },
    { text: 'Corvin wollte mir Kleiderhaken verkaufen. Er hinkt noch.', until: B.heart },
    { text: 'Hört ihr das? Genau. So klingt Stahl, der einverstanden ist.' },
    { text: 'Neun Haken heute. Alle für Töpfe. Ich habe nicht so viele Töpfe.', needs: [B.heart] },
  ],
};
