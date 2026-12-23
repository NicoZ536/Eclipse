/** Kapitel 3: vom überfluteten Eingang bis zum offenen Tor des Orakels, dazu Maeras Bruder und Tallas alte Schüler. Aufbau der Gespräche wie in valtheris.ts. */
import { adoptedFlag, doneFlag, dueFlag, openFlag } from '../../chapters/flags';
import { BOSS_FLAG as B, talk, type TalkLine } from '../types';
import type { ChapterTalks } from './index';

const done = (step: string) => doneFlag(`sanctum_${step}`), open = (step: string) => openFlag(`sanctum_${step}`), due = (step: string) => dueFlag(`sanctum_${step}`);
export const sanctum: ChapterTalks = {
  veyra: [
    talk('talk_veyra_flood', { needs: ['talk_veyra_after_guardian', open('sluices')] }, {
      a: { tone: 'think', text: 'Ganz hinunter ins Heiligtum kommt ihr noch nicht. Hinter dem Eingang führt eine große Treppe zum Orakel, und die steht unter Wasser.', options: [['Können wir das Wasser ablassen?', 'plan']] },
      plan: { tone: 'neutral', text: 'Darüber zerbrechen sich Brannoc und Ysolde gerade den Kopf. Helft bis dahin den Leuten, die oben im Heiligtum etwas brauchen. Ihre Aufträge hängen am Portal.', options: [['Dann fangen wir oben an.']] },
    }),
    talk('talk_veyra_bells', { needs: [done('bells')], until: [B.oracle, adoptedFlag('sanctum')] }, {
      a: { tone: 'happy', text: 'Die Glocken haben wir bis hierher gehört! Als Kind habe ich sie oft läuten hören und ganz vergessen, wie schön das klingt. Jetzt ist das Tor des Orakels offen.', options: [['Gibt sie uns den Splitter freiwillig?', 'fight']] },
      fight: { tone: 'sad', text: 'Das glaube ich nicht. Sie ist seit hundert Jahren wütend, weil ihr niemand geglaubt hat. Kämpft, wenn es sein muss, aber hört ihr zu. Das hat noch nie jemand getan.', options: [['Wir hören ihr zu.']] },
    }),
  ],
  brannoc: [
    talk('talk_brannoc_sluices', { needs: [due('sluices')] }, {
      a: { tone: 'think', text: 'Es geht um die Treppe im Heiligtum, die unter Wasser steht. Ysolde hat mir einen alten Bauplan gezeigt. Es gibt drei Schleusen, durch die das Wasser ablaufen kann.', options: [['Wie gehen die Schleusen auf?', 'how']] },
      how: { tone: 'neutral', text: 'Ihr zieht an der Kette, dann hebt sich ein Tor. Die Ketten hat seit hundert Jahren keiner bewegt. Zieht langsam, sonst reißen sie.', options: [['Mit Ketten kennst du dich ja aus.', 'chains'], ['Wir ziehen ganz langsam.']] },
      chains: { tone: 'sad', text: 'Leider. Aber diese hier sind nicht von meiner Familie. Und sie sind für etwas Gutes da.', options: [['Dann ziehen wir daran.']] },
    }),
  ],
  maera: [
    talk('talk_maera_stairs', { needs: [done('sluices'), open('brother')] }, {
      a: { tone: 'surprised', text: 'Die Treppe ist frei? Dann könnt ihr nach meinem Bruder sehen! Joren ist vor elf Jahren gestorben, und ein toter Soldat hat mir erzählt, dass er diese Treppe hinuntergegangen ist.', options: [['Woran erkennen wir ihn?', 'scarf'], ['Möchtest du mitkommen?', 'come']] },
      scarf: { tone: 'laugh', text: 'An seinem roten Schal. Den habe ich gestrickt, und er ist schrecklich geworden. Überall gehen Fäden ab. Wo rote Wolle hängt, war Joren.', options: [['Möchtest du mitkommen?', 'come']] },
      come: { tone: 'sad', text: 'Sehr gern, aber ganz unten steht noch Wasser, und kämpfen kann ich nicht. Ich frage die Seele des Soldaten, ob sie euch hinführt. Sie ist sehr schüchtern, das kann dauern.', options: [['Lass ihr ruhig Zeit.']] },
    }),
    talk('talk_maera_guide', { needs: [due('brother')] }, {
      a: { tone: 'happy', text: 'Die Seele des Soldaten traut sich! Sie hat meinen Bruder Joren auf der großen Treppe im Heiligtum gesehen und führt euch zu ihm.', options: [['Worauf müssen wir achten?', 'care']] },
      care: { tone: 'neutral', text: 'Bleibt dicht bei ihr, sonst bekommt sie Angst und wartet. Achtet auf rote Wolle, die ist von Jorens Schal. Und bringt mir die Seele bitte heil zurück, sie hat genug mitgemacht.', options: [['Wir passen auf sie auf.']] },
    }),
    talk('talk_maera_found', { needs: [done('brother'), open('priest')] }, {
      a: { tone: 'surprised', text: 'Ihr habt Joren gefunden? Sagt schon, was macht er?', options: [['Er sitzt unten an der Treppe, ganz friedlich.', 'waits']] },
      waits: { tone: 'sad', text: 'Das sieht ihm ähnlich. Er saß schon als Kind auf jeder Treppe im Weg. Ich will zu ihm, aber das Orakel lässt das Wasser dort unten immer wieder steigen.', options: [['Dann müssen wir zuerst zum Orakel.', 'priest']] },
      priest: { tone: 'think', text: 'Ja. Nur steht vor ihr der tote Oberpriester mit seiner Tempelwache. Er hat sie damals ausgelacht und schämt sich dafür. Ich höre mich bei den Seelen um, wie man ihn besiegt.', options: [['Und wir helfen so lange den anderen.']] },
    }),
    talk('talk_maera_priest', { needs: [due('priest')] }, {
      a: { tone: 'think', text: 'Die Seelen haben mir vom Oberpriester erzählt. Als das Orakel vor der Flut warnte, hat er gelacht und ist sitzen geblieben. Jetzt lässt er aus Scham niemanden mehr zu ihr.', options: [['Wie besiegen wir ihn?', 'how']] },
      how: { tone: 'neutral', text: 'Lockt ihn von seinen Wasserbecken weg, denn die brechen auf. Zwischen den Flutringen ist Platz, bleibt dort stehen. Und seid nicht böse auf ihn. Das ist er selbst schon genug.', options: [['Wir bringen ihm Ruhe.']] },
    }),
  ],
  ysolde: [
    talk('talk_ysolde_notebooks', { needs: [done('priest'), open('notebooks')] }, {
      a: { tone: 'happy', text: 'Der Oberpriester ist besiegt, also kommt ihr jetzt in die Zimmer der Schüler! Dort hat Elin gewohnt. Sie hat beim Orakel gelernt und alles aufgeschrieben, wirklich alles!', options: [['Wobei helfen uns ihre Hefte?', 'why']] },
      why: { tone: 'think', text: 'Das Orakel sitzt hinter einem Tor, und nur ihre Schüler wussten, wie es aufgeht. Ich zeichne euch einen Plan, wo die Zimmer liegen. Das dauert etwas, ich zeichne sehr schlecht.', options: [['Wir warten gern auf den Plan.']] },
    }),
    talk('talk_ysolde_rooms', { needs: [due('notebooks')] }, {
      a: { tone: 'happy', text: 'Der Plan ist fertig! Hier sind die Zimmer, in denen die Schüler des Orakels gewohnt haben. Das da ist ein Bett und kein Fisch.', options: [['Und wo sind Elins Hefte?', 'trunks']] },
      trunks: { tone: 'think', text: 'In den Truhen der Schüler. Es sind drei, und ich weiß leider nicht, welche Elins Truhe war. Ladet also alle auf den Karren. In einem Heft muss stehen, wie das Tor des Orakels aufgeht!', options: [['Wir bringen dir alle drei.']] },
    }),
    talk('talk_ysolde_bells', { needs: [done('notebooks'), open('bells')] }, {
      a: { tone: 'sad', text: 'Ich lese gerade Elins Hefte. Das Orakel hat alle Schüler vor der Flut hinausgeschickt und ist selbst beim Splitter geblieben. Elin hat sie rufen hören, aber niemand hat sich hinuntergetraut.', options: [['Darum gibt sie allen die Schuld.', 'sorry']] },
      sorry: { tone: 'sad', text: 'Ja. Auf der letzten Seite schreibt Elin, dass es ihr leidtut. Richtet ihr das dem Orakel aus, wenn sie euch zuhört?', options: [['Ja. Steht dort auch, wie ihr Tor aufgeht?', 'wet']] },
      wet: { tone: 'think', text: 'Etwas mit Glocken! Aber gerade diese Seiten sind nass und kleben zusammen. Ich trockne sie über dem Feuer, und wenn ihr wiederkommt, weiß ich mehr.', options: [['Nicht zu nah ans Feuer!']] },
    }),
    talk('talk_ysolde_ring', { needs: [due('bells')] }, {
      a: { tone: 'triumph', text: 'Elins Seiten sind trocken, und nur eine ist ein bisschen angebrannt! Früher läuteten drei Glocken, wenn das Orakel Besuch bekam. Dann ging ihr Tor auf.', options: [['Also läuten wir sie noch einmal.', 'run']] },
      run: { tone: 'think', text: 'Genau! Verlorene bewachen jede Glocke, aber sind sie besiegt, läutet sie. Nach der dritten müsst ihr rennen, denn das hören auch alle Ertrunkenen.', options: [['Rennen können wir.']] },
    }),
  ],
  talla: [
    talk('talk_talla_weapons', { needs: [openFlag('sanctum_talla')] }, {
      a: { tone: 'sad', text: 'Ihr geht doch jetzt ins Heiligtum. Drei von meinen früheren Schülern sind dort gestorben: Jonna, Pell und Oda. Ihre Waffen müssen da noch liegen.', options: [['Sollen wir sie dir bringen?', 'hang']] },
      hang: { tone: 'neutral', text: 'Ja, bitte! Ich will sie über den Sandplatz hängen. Dann sieht jeder, der bei mir übt, dass es die drei gegeben hat.', options: [['Wir suchen danach.']] },
    }),
    talk('talk_talla_home', { needs: [doneFlag('sanctum_talla')] }, {
      a: { tone: 'happy', text: 'Jonnas Schwert, Pells Bogen und Odas Axt! Ihr habt wirklich alle drei gefunden! Kommt mit, ich habe sie gleich aufgehängt.', options: [['Hängt das Schwert nicht etwas schief?', 'crooked']] },
      crooked: { tone: 'laugh', text: 'Doch! Jonna hat auch nie gerade gestanden, also bleibt das so. Danke euch. Jetzt sind sie wenigstens wieder zu Hause.', options: [['Da gehören sie auch hin.']] },
    }),
  ],
};
/** Reesas Alltagszeilen, sobald ein Schritt ansteht */
export const sanctumIdle: Record<string, TalkLine[]> = {
  veyra: [
    { tone: 'neutral', text: 'Öffnet im Heiligtum die drei Schleusen, dann läuft das Wasser ab, und die große Treppe wird frei.', needs: [due('sluices')] },
    { tone: 'neutral', text: 'Bei Maera wartet eine Seele, die weiß, wo Joren ist. Begleitet sie ins Heiligtum und passt gut auf sie auf.', needs: [due('brother')] },
    { tone: 'neutral', text: 'Unten an der Treppe im Heiligtum steht der Oberpriester. An ihm müsst ihr vorbei, wenn ihr zum Orakel wollt.', needs: [due('priest')] },
    { tone: 'neutral', text: 'Ysolde braucht die drei Truhen aus den Zimmern der Schüler im Heiligtum. Der Karren steht schon bereit.', needs: [due('notebooks')] },
    { tone: 'neutral', text: 'Läutet im Heiligtum die drei Glocken, dann öffnet sich das Tor des Orakels. Und nach der letzten rennt ihr!', needs: [due('bells')] },
  ],
};
