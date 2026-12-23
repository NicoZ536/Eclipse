/** Kapitel 3: vom überfluteten Eingang bis zum offenen Tor des Orakels, dazu Maeras Bruder und Tallas alte Schüler. */
import { doneFlag, dueFlag } from '../../chapters/flags';
import { BOSS_FLAG as B, talk } from '../types';
import type { ChapterTalks } from './index';

const done = (step: string) => doneFlag(`sanctum_${step}`);
export const sanctum: ChapterTalks = {
  brannoc: [
    talk('talk_brannoc_sluices', { needs: [dueFlag('sanctum_sluices')], until: [done('sluices'), B.oracle] }, {
      a: { tone: 'think', text: 'Die Treppe ins Heiligtum steht unter Wasser, richtig? Ysolde hat mir einen alten Bauplan gezeigt. Es gibt drei Schleusen, durch die das Wasser ablaufen kann.', options: [['Wie gehen die Schleusen auf?', 'how']] },
      how: { tone: 'neutral', text: 'Ihr zieht an der Kette, dann hebt sich ein Tor. Die Ketten hat seit hundert Jahren keiner bewegt. Zieht langsam, sonst reißen sie.', options: [['Mit Ketten kennst du dich ja aus.', 'chains'], ['Wir ziehen ganz langsam.']] },
      chains: { tone: 'sad', text: 'Leider. Aber diese hier sind nicht von meiner Familie. Die hier sind für etwas Gutes da.', options: [['Dann machen wir sie auf.']] },
    }),
  ],
  maera: [
    talk('talk_maera_stairs', { needs: [done('sluices')], until: [done('brother'), B.oracle] }, {
      a: { tone: 'surprised', text: 'Die Treppe ist frei? Dann könnt ihr nach meinem Bruder sehen! Joren ist vor elf Jahren gestorben, und ein toter Soldat hat mir erzählt, dass er diese Treppe hinuntergegangen ist.', options: [['Woran erkennen wir ihn?', 'scarf']] },
      scarf: { tone: 'laugh', text: 'An seinem roten Schal. Den habe ich gestrickt, und er ist schrecklich geworden. Überall gehen Fäden ab. Die Seele des Soldaten zeigt euch den Weg, und ihr achtet auf rote Wolle.', options: [['Möchtest du mitkommen?', 'come']] },
      come: { tone: 'sad', text: 'Sehr gern, aber unten steht das Wasser noch zu hoch, und kämpfen kann ich nicht. Findet bitte heraus, wie es Joren geht. Und bringt mir die Seele heil zurück!', options: [['Das machen wir.']] },
    }),
    talk('talk_maera_found', { needs: [done('brother')], until: [done('priest'), B.oracle] }, {
      a: { tone: 'surprised', text: 'Ihr habt Joren gefunden? Sagt schon, was macht er?', options: [['Er sitzt auf der Treppe und tut niemandem etwas.', 'waits']] },
      waits: { tone: 'sad', text: 'Das sieht ihm ähnlich. Er saß schon als Kind auf jeder Treppe im Weg. Ich will zu ihm, aber das Orakel lässt das Wasser dort unten immer wieder steigen.', options: [['Dann müssen wir zuerst zum Orakel.', 'priest']] },
      priest: { tone: 'think', text: 'Ja. Nur steht vor ihr der tote Oberpriester mit seiner Tempelwache. Er hat sie damals ausgelacht, und aus Scham lässt er jetzt niemanden zu ihr. Besiegt ihn, dann findet auch er Ruhe.', options: [['Das machen wir.']] },
    }),
  ],
  ysolde: [
    talk('talk_ysolde_notebooks', { needs: [done('priest')], until: [done('notebooks'), B.oracle] }, {
      a: { tone: 'happy', text: 'Der Oberpriester ist besiegt, also kommt ihr jetzt in die Zimmer der Schüler! Dort hat Elin gewohnt. Sie hat beim Orakel gelernt und alles aufgeschrieben, wirklich alles!', options: [['Wobei helfen uns ihre Hefte?', 'why']] },
      why: { tone: 'think', text: 'Das Orakel sitzt hinter einem Tor, und nur ihre Schüler wussten, wie es aufgeht. Einzelne Seiten von Elin liegen überall herum, aber ich brauche die ganzen Hefte. Sie liegen in den Truhen der Schüler, nehmt also den Karren mit.', options: [['Wir suchen sie.']] },
    }),
    talk('talk_ysolde_bells', { needs: [done('notebooks')], until: [done('bells'), B.oracle] }, {
      a: { tone: 'sad', text: 'Ich habe Elins Hefte gelesen. Das Orakel hat alle Schüler vor der Flut hinausgeschickt und ist selbst beim Splitter geblieben. Elin hat sie rufen hören, aber niemand hat sich hinuntergetraut.', options: [['Darum gibt sie allen die Schuld.', 'sorry']] },
      sorry: { tone: 'sad', text: 'Ja. Auf der letzten Seite schreibt Elin, dass es ihr leidtut. Richtet ihr das dem Orakel aus, wenn sie euch zuhört?', options: [['Ja. Und wie kommen wir zu ihr?', 'bells']] },
      bells: { tone: 'happy', text: 'Mit drei Glocken! Früher läuteten sie, wenn Besuch kam, und das Tor ging auf. Nach der letzten müsst ihr aber rennen, denn das hören auch alle Ertrunkenen.', options: [['Verstanden.']] },
    }),
  ],
  veyra: [
    talk('talk_veyra_bells', { needs: [done('bells')], until: B.oracle }, {
      a: { tone: 'happy', text: 'Die Glocken haben wir bis hierher gehört! Als Kind habe ich sie oft läuten hören und längst vergessen, wie schön das klingt. Jetzt ist das Tor des Orakels offen.', options: [['Gibt sie uns den Splitter freiwillig?', 'fight']] },
      fight: { tone: 'sad', text: 'Das glaube ich nicht. Sie ist seit hundert Jahren wütend, weil ihr niemand geglaubt hat. Kämpft, wenn es sein muss, aber hört ihr zu. Das hat noch nie jemand getan.', options: [['Das machen wir.']] },
    }),
  ],
  talla: [
    talk('talk_talla_weapons', { needs: ['open_sanctum_talla'], until: [done('talla'), B.oracle] }, {
      a: { tone: 'sad', text: 'Ihr geht doch jetzt ins Heiligtum. Drei von meinen früheren Schülern sind dort gestorben: Jonna, Pell und Oda. Ihre Waffen müssen da noch liegen.', options: [['Sollen wir sie dir bringen?', 'hang']] },
      hang: { tone: 'neutral', text: 'Ja, bitte! Ich will sie über den Sandplatz hängen. Dann sieht jeder, der bei mir übt, dass es die drei gegeben hat.', options: [['Wir bringen sie dir.']] },
    }),
    talk('talk_talla_home', { needs: [done('talla')] }, {
      a: { tone: 'happy', text: 'Jonnas Schwert, Pells Bogen und Odas Axt! Ihr habt wirklich alle drei gefunden! Kommt mit, ich habe sie gleich aufgehängt.', options: [['Hängt das Schwert nicht etwas schief?', 'crooked']] },
      crooked: { tone: 'laugh', text: 'Doch! Jonna hat auch nie gerade gestanden, also bleibt das so. Danke euch. Jetzt sind sie wenigstens wieder zu Hause.', options: [['Das haben wir gern gemacht.']] },
    }),
  ],
};
