/** Brannoc, Schmied: grob, wortkarg, duldet keine Haken. Er weiß, warum. */
import { BOSS_FLAG as B, talk, type NpcDef } from '../story/types';
export const brannoc: NpcDef = {
  id: 'brannoc', name: 'Brannoc', role: 'Schmied', bye: 'Wir lassen dich arbeiten.',
  talks: [
    talk('talk_brannoc_prolog', { until: B.stag }, {
      a: { text: 'Zeigt mal eure Waffen. … Damit kriegt ihr kein Brot geschnitten. Ich bin Brannoc, der Schmied. Wenn euch draußen was kaputtgeht, bringt es her, ich mache es wieder ganz. Metall nehme ich auch.', options: [['Schmiedest du alles?', 'all'], ['Warum liegt dein Werkzeug am Boden?', 'floor']] },
      all: { text: 'Klingen, Nägel, Scharniere, Töpfe, was ihr braucht. Nur Haken mache ich nicht.', options: [['Warum keine Haken?', 'floor'], ['Gut zu wissen.']] },
      floor: { text: 'Ich mache keine Haken, ich kaufe keine, und ich hänge auch nichts an einen dran. Darum liegt das Werkzeug unten. Mehr sage ich dazu nicht, mir wird das Eisen kalt.', options: [['Verstanden.']] },
    }),
    talk('talk_brannoc_stag', { needs: [B.stag] }, {
      a: { text: 'Brannoc dreht ein Stück Geweih im Licht der Esse. „Das ist vom Hirsch. Es ist innen hohl, aber da ist nichts verfault. Der hat sich selbst ausgehöhlt.“ Er legt es sehr vorsichtig weg.', options: [['Wer gibt freiwillig sein Herz her?', 'heart'], ['Kannst du etwas daraus machen?', 'make']] },
      heart: { text: 'Einer, der hinterher ruhig schlafen will. Andere haben ihres behalten und liegen jede Nacht wach.', options: [['Schläfst du?', 'sleep'], ['Gute Nacht, Brannoc.']] },
      sleep: { text: 'Kaum. Ich stehe nachts lieber hier und schmiede, dann denke ich nicht so viel.', options: [['Verstehe.']] },
      make: { text: 'Ein Griff und zwei Knöpfe wären drin. Ich mache es aber nicht. Der Hirsch hat schon genug hergegeben.', options: [['Dann lass es liegen.']] },
    }),
    talk('talk_brannoc_guardian', { needs: [B.guardian] }, {
      a: { text: '„An der Rüstung des Wächters sitzt eine Niete schief, dritte Reihe von oben. Die ist von mir, da war ich noch Lehrling.“ Wie lange das her sein muss, sagt er nicht dazu.', options: [['Das muss hundert Jahre her sein.', 'years'], ['Du hast dich gut gehalten.', 'joke']] },
      years: { text: 'Das kommt hin. Seit einem bestimmten Tag werde ich nicht mehr älter, und meine Hände sind immer warm. Manche würden das Glück nennen.', options: [['Was für ein Tag?', 'later']] },
      joke: { text: '„Ha.“ Es klingt wie ein Hammer, der danebengeht. „Es gibt Arbeit, nach der man nicht mehr altert. Ich empfehle sie keinem.“', options: [['Was für Arbeit?', 'later']] },
      later: { text: 'Fragt mich das, wenn ihr in den Aschelanden wart. Dann wisst ihr das meiste schon, und ich muss nicht damit anfangen.', options: [['Das tun wir.']] },
    }),
    talk('talk_brannoc_oracle', { needs: [B.oracle] }, {
      a: { text: 'Brannoc hat eine Kette so lange gefeilt, bis nichts mehr von ihr übrig war. „Das Orakel hat also geredet. Hat es auch gesagt, warum man die Sonne zudecken musste?“', options: [['Nein.', 'no'], ['Weißt du es?', 'yes']] },
      no: { text: 'Er nickt lange. „Dann wollte es mich schonen. Das hätte ich dem Ding nicht zugetraut.“', options: [['Brannoc?', 'warn']] },
      yes: { text: 'Ja. Ich weiß sogar, wie schwer die Sonne ist. Mehr sage ich heute nicht.', options: [['Woher weißt du das?', 'warn']] },
      warn: { text: 'Nehmt genug Wasser mit in die Aschelande. Der Fürst wird euch seinen Haken zeigen wollen, auf den ist er stolz. Sagt ihm bloß nicht, dass das gute Arbeit ist.', options: [['Ist es gute Arbeit?', 'good'], ['Wir denken daran.']] },
      good: { text: 'Ja. Das ist das Schlimme.', options: [['Wir fragen nicht weiter.']] },
    }),
    talk('talk_brannoc_tyrant', { needs: [B.tyrant] }, {
      a: { text: '„An der Kette haben tausend Leute gearbeitet. Den Haken habe ich allein gemacht.“ Er hält euch die Hände hin, als wollte er sie loswerden. „Der Fürst hat gesagt, dann erfriert kein Kind mehr. Ich hatte im Winter davor eins begraben.“', options: [['Du konntest es nicht wissen.', 'spared', 'story_brannoc_spared'], ['Du hättest fragen müssen.', 'blamed', 'story_brannoc_blamed']] },
      spared: { text: '„Ich habe den Haken geschärft. Das macht man nicht, wenn nur ein Eimer dranhängen soll. Ich habe genug gewusst.“ Trotzdem sinken seine Schultern ein Stück.', options: [['Und jetzt?', 'anchor']] },
      blamed: { text: '„Ja.“ Keine Ausrede, nicht einmal eine Pause. „Das hat mir in hundert Jahren keiner gesagt. Danke.“', options: [['Und jetzt?', 'anchor']] },
      anchor: { text: 'Jetzt schärfe ich die Klingen für die Leute, die wegen meinem Haken da oben stehen. Oder für ihren Schatten, das ist mir gleich. Die Zitadelle hängt an Ankern. Zerschlagt sie, und lasst keinen übrig.', options: [['Mit deinen Klingen.']] },
    }),
    talk('talk_brannoc_link', { needs: ['event_chain_link'] }, {
      a: { text: 'Ihr hattet ein Glied von der großen Kette in den Händen, das rieche ich. Stand da eine Nummer drauf?', options: [['Was für eine Nummer?', 'number'], ['Wir haben uns nur verbrannt.', 'burns']] },
      number: {
        text: 'Jedes Glied hat eine. Es waren zweitausend Glieder und tausend Leute, und jeder kannte nur seinen Teil. So baut man, wenn hinterher keiner etwas gewusst haben soll.',
        alt: [[B.tyrant, 'Jedes Glied hat eine. Es waren zweitausend Glieder und tausend Leute, und jeder kannte nur seinen Teil. Nur der Haken hatte keine Nummer. Es gab ja bloß den einen, und von wem der war, wusste ich auch so.']],
        options: [['Jetzt ist es eines weniger.']],
      },
      burns: { text: 'Salbe steht im Regal, gelber Topf. Nicht der blaue. Der blaue ist für Achsen.', options: [['Gelb.']] },
    }),
    talk('talk_brannoc_heart', { needs: [B.heart] }, {
      a: { text: 'In der Schmiede hängt jetzt ein Topf an der Wand, und zwar an einem Haken. „Mein erster seit damals“, sagt Brannoc. „Der soll nur den Topf halten, sonst nichts.“', options: [['Ein guter Haken.', 'pot'], ['Was machen deine Hände?', 'hands']] },
      pot: { text: '„Er ist schief.“ Brannoc sieht ihn lange an und lässt ihn hängen.', options: [['Schief hält auch.']] },
      hands: { text: '„Die sind kalt. Heute früh, zum ersten Mal seit hundert Jahren.“ Er reibt sie und grinst, als hätte er etwas geschenkt bekommen. „Und ein graues Haar habe ich auch. Hier, seht ihr?“', options: [['Es steht dir.']] },
    }),
    talk('talk_brannoc_night', { needs: [B.heart], later: 'talk_brannoc_heart' }, {
      a: { text: 'Heute Nacht war der Himmel wieder zu. Ich habe wach gelegen und an Haken gedacht. Wenn einer festsitzt, darf man nicht daran reißen. Man dreht ihn, immer nur ein Stück, bis er herauskommt.', options: [['Was heißt das für uns?', 'turn']] },
      turn: {
        text: 'Dass ihr noch ein paarmal da hinaufmüsst. Ich mache euch härtere Schneiden und längere Griffe, und die Esse halte ich heiß.',
        alt: [
          ['story_brannoc_blamed', 'Dass ihr noch ein paarmal da hinaufmüsst, mit härteren Schneiden. Ihr habt gesagt, ich hätte fragen müssen. Also frage ich jetzt bei jedem Stück, wofür es ist. Bei euren Klingen weiß ich es.'],
          ['story_brannoc_spared', 'Dass ihr noch ein paarmal da hinaufmüsst, mit härteren Schneiden. Ihr habt gesagt, ich konnte es nicht wissen. Diesmal weiß ich genau, wofür ich schmiede, und das geht mir leichter von der Hand.'],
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
    { text: 'Hört ihr das? So muss Stahl klingen. Wenn er scheppert, könnt ihr ihn wegwerfen.' },
    { text: 'Ich habe heute neun Haken gemacht, alle für Töpfe. So viele Töpfe habe ich gar nicht.', needs: [B.heart] },
  ],
};
