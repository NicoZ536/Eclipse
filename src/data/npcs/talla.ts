/** Talla, Ausbilderin: laut, herzlich, lobt gern. Wunsch: dass niemand mehr stirbt, den sie ausgebildet hat. */
import { BOSS_FLAG as B, talk, type NpcDef } from '../story/types';
export const talla: NpcDef = {
  id: 'talla', name: 'Talla', role: 'Ausbilderin', bye: 'Bis dann, Talla!',
  talks: [
    talk('talk_talla_start', {}, {
      a: { tone: 'happy', text: 'Da sind ja unsere Neuen! Ich bin Talla, ich bilde hier alle aus. Reesa sagt, ihr habt euch gegen Dutzende Verlorene auf einmal gewehrt!', options: [['Was können wir bei dir lernen?', 'learn'], ['Wir haben aber verloren.', 'lost']] },
      lost: { tone: 'laugh', text: 'Na und? Ihr steht hier und atmet, also war es ein guter Kampf! Den Rest bringe ich euch bei.', options: [['Was denn zum Beispiel?', 'learn']] },
      learn: { tone: 'happy', text: 'Schlagen, Blocken und vor allem Ausweichen! An den Puppen auf dem Sandplatz könnt ihr alles gefahrlos üben. Bei mir könnt ihr auch euren Begleiter wählen.', options: [['Das probieren wir aus.']] },
    }),
    talk('talk_talla_after_stag', { needs: [B.stag] }, {
      a: { tone: 'triumph', text: 'Ihr habt den Hohlen Hirsch besiegt! Kommt her, lasst euch drücken! Und jetzt ehrlich: Wie oft hat er euch umgerannt?', options: [['Öfter, als uns lieb ist.', 'often'], ['Kein einziges Mal.', 'never']] },
      never: { tone: 'laugh', text: 'Angeber! Aber genau so will ich meine Leute hören!', options: [['Hast du noch einen Rat für uns?', 'often']] },
      often: { tone: 'neutral', text: 'Merkt euch: Weicht zur Seite aus und nicht nach hinten, und zwar erst im letzten Moment. Dann geht der Schlag daneben, und ihr könnt sofort zurückschlagen.', options: [['Das üben wir.']] },
    }),
    talk('talk_talla_after_guardian', { needs: [B.guardian] }, {
      a: { tone: 'happy', text: 'Ihr seid wieder da, und zwar alle! Wisst ihr, wie viel mir das bedeutet? Von den zwölf Leuten, die ich vor euch ausgebildet habe, lebt keiner mehr.', options: [['Das tut uns leid. Was ist passiert?', 'dead']] },
      dead: { tone: 'sad', text: 'Sie sind losgezogen, um die Splitter zu holen, und keiner kam zurück. Das Feuer holt nur euch, weil es euch schon einmal gerettet hat. Darum traue ich mich überhaupt noch, jemanden auszubilden.', options: [['Wir kommen immer zurück.', 'promise']] },
      promise: { tone: 'happy', text: 'Das wollte ich hören! So, genug geheult. Ab auf den Sandplatz!', options: [['Jawohl!']] },
    }),
    talk('talk_talla_after_oracle', { needs: [B.oracle], until: B.tyrant }, {
      a: { tone: 'think', text: 'Karhaz lebt also noch. Jetzt mal ganz ehrlich: Habt ihr Angst vor ihm?', options: [['Ja, ein bisschen.', 'scared'], ['Nein.', 'brave']] },
      scared: { tone: 'happy', text: 'Sehr gut! Wer Angst hat, passt auf. Karhaz schwingt einen riesigen Hammer und holt dafür weit aus. Wartet den Schlag ab, weicht aus, und dann haut drauf!', options: [['Danke, Talla.']] },
      brave: { tone: 'laugh', text: 'Ha! Dann passt wenigstens auf seinen Hammer auf. Er holt damit weit aus. Wartet den Schlag ab, weicht aus, und dann haut drauf!', options: [['Danke, Talla.']] },
    }),
    talk('talk_talla_after_tyrant', { needs: [B.tyrant], until: B.heart }, {
      a: { tone: 'laugh', text: 'Ihr habt den Mann besiegt, der die Sonne geklaut hat! Ich habe es schon allen im Hof erzählt. Zweimal!', options: [['Jetzt kommt die Zitadelle.', 'ready']] },
      ready: { tone: 'neutral', text: 'Ich weiß. Prüft vorher, ob ihr noch freie Talentpunkte habt, und übt an den Puppen, bis jeder Schlag sitzt. Und dann holt uns die Sonne!', options: [['Das machen wir!']] },
    }),
    talk('talk_talla_after_heart', { needs: [B.heart] }, {
      a: { tone: 'triumph', text: 'Die Sonne! Ihr habt die Sonne zurückgeholt! Und wer hat euch ausgebildet? Ich! Ich platze gleich vor Stolz!', options: [['Ohne dich hätten wir das nicht geschafft.', 'wish']] },
      wish: { tone: 'sad', text: 'Hört auf, sonst heule ich wieder. Seit ihr hier seid, ist niemand mehr gestorben, den ich ausgebildet habe. Das war alles, was ich je wollte.', options: [['Und dabei bleibt es auch.']] },
    }),
    talk('talk_talla_long_days', { needs: [B.heart], later: 'talk_talla_after_heart' }, {
      a: { tone: 'happy', text: 'Bald kommen neue Schüler zu mir! Sie wollen alle so werden wie ihr. Was soll ich ihnen von euch ausrichten?', options: [['Sie sollen rechtzeitig ausweichen.', 'dodge'], ['Sie sollen nie allein losgehen.', 'together']] },
      dodge: { tone: 'laugh', text: 'Das sage ich seit zwanzig Jahren! Aber wenn es von euch kommt, hören sie vielleicht mal zu.', options: [['Viel Glück!']] },
      together: { tone: 'happy', text: 'Sehr gut! Das male ich ganz groß an die Wand vom Sandplatz.', options: [['Viel Glück!']] },
    }),
    talk('talk_talla_mirror', { needs: ['event_empty_mirror'] }, {
      a: { tone: 'surprised', text: 'Stimmt das? Ihr habt gegen einen Schatten gekämpft, der genau wie ihr aussah?', options: [['Ja, und wir haben gewonnen.', 'won']] },
      won: { tone: 'laugh', text: 'Gegen euch selbst gewonnen! Heißt das jetzt, ihr seid besser als ihr? Egal, ich bin stolz auf euch!', options: [['Danke, Talla!']] },
    }),
  ],
  idle: [
    { tone: 'happy', text: 'Die Puppen schlagen nicht zurück! Probiert ruhig jeden Angriff aus!' },
    { tone: 'neutral', text: 'Haltet eure Ausdauer im Blick! Ohne Ausdauer könnt ihr nicht mehr ausweichen.' },
    { tone: 'neutral', text: 'Liegt ein Freund am Boden? Dann geht hin und helft ihm auf! Zu zweit gewinnt man, allein nicht.' },
    { tone: 'neutral', text: 'Rote Fläche am Boden? Sofort raus da! Gleich schlägt dort etwas ein.' },
    { tone: 'laugh', text: 'Ich habe gestern Brot gebacken. Es ist so hart, dass ihr damit üben könnt.' },
    { tone: 'happy', text: 'Üben bei Sonnenschein! Hättet ihr das vor einem Jahr geglaubt?', needs: [B.heart] },
  ],
};
