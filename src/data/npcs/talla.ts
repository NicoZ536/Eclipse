/** Talla, Ausbilderin: laut, herzlich, immer in Bewegung. Kennt Leute an den Füßen. */
import { BOSS_FLAG as B, talk, type NpcDef } from '../story/types';
export const talla: NpcDef = {
  id: 'talla', name: 'Talla', role: 'Ausbilderin', bye: 'Später, Talla.',
  talks: [
    talk('talk_talla_prolog', { until: B.stag }, {
      a: { text: '„Füße! Nein, lasst sie. Das ist … richtig. Das ist sogar sehr richtig.“ Sie räuspert sich. „Talla. Ich bringe Leuten bei, nicht umzufallen. Bei euch fange ich wohl weiter hinten an.“', options: [['Wo haben wir das gelernt?', 'stance'], ['Was kannst du uns zeigen?', 'teach']] },
      stance: { text: 'Das frage ich euch! Meine Großmutter hat Jahre gebraucht, mir diesen Stand beizubringen. Rücken an Rücken, Gewicht nach außen. Außer uns konnte den keiner mehr.', options: [['Jetzt sind wir zu dritt.'], ['Zeig uns etwas Neues.', 'teach']] },
      teach: { text: 'Ausweichen, bevor es wehtut. Schwer zuschlagen, wenn der andere wankt. Und immer wissen, wo der Zweite steht. Die Puppen dort haben Geduld. Ich nicht. Los!', options: [['Los.']] },
    }),
    talk('talk_talla_stag', { needs: [B.stag] }, {
      a: { text: '„Erzählt! Wie ist er angelaufen? Mit gesenktem Kopf?“ Sie stellt es mit zwei Besen nach und rennt gegen den Zaun. „Autsch. Gut. Und ihr?“', options: [['Zur Seite gesprungen.', 'side'], ['Auseinander und wieder zusammen.', 'song']] },
      side: { text: 'Vernünftig! Langweilig, aber vernünftig. Beim nächsten Mal springt ihr so, dass er in den Baum rennt.', options: [['Das merken wir uns.']] },
      song: { text: 'Auseinander und wieder … Moment. Das ist Großmutters Lied. „Einer links und einer rechts, in der Mitte keine Nacht.“ Ich dachte immer, das sei ein Tanz.', options: [['Vielleicht ist es beides.', 'both'], ['Sing es noch einmal.', 'both']] },
      both: { text: 'Talla singt, laut und falsch. Bei der zweiten Zeile setzt ihr beide die Füße, ohne es zu wollen. Sie hört auf zu singen. „Hm“, sagt sie.', options: [['Hm.']] },
    }),
    talk('talk_talla_guardian', { needs: [B.guardian] }, {
      a: { text: 'Großmutter hat unter dem Wächter gedient, am Königstor! Sie sagte, er konnte einen Tag stehen, ohne zu blinzeln. Den Stand hatten sie beide von zweien, die er hinausließ.', options: [['Er kämpfte wie wir.', 'like'], ['Was wurde aus deiner Großmutter?', 'granny']] },
      like: { text: '„Ihr kämpft wie er. Nein, andersherum.“ Sie zählt etwas an den Fingern ab und kommt auf ein Ergebnis, das ihr nicht gefällt. „Egal! Zwanzig Ausfallschritte!“', options: [['Zwanzig.']] },
      granny: { text: 'Ilka? Gestorben im Stehen, mit hundertzwei. Der Tod musste warten, bis der Eintopf durch war.', options: [['Das glauben wir sofort.']] },
    }),
    talk('talk_talla_oracle', { needs: [B.oracle] }, {
      a: { text: 'Talla hält ein vergilbtes Blatt neben euch. Eine Kohlezeichnung: zwei von hinten, Rücken an Rücken. „Kinn höher. Ja, so.“ Sie lässt das Blatt sinken.', options: [['Wer ist das?', 'teachers'], ['Das könnten wir sein.', 'could']] },
      teachers: { text: 'Großmutters Lehrer. Die Gesichter hat sie weggelassen, darum wurde sie gebeten. Aber an die Füße hat keiner gedacht. Füße hat sie immer gut getroffen.', options: [['Und?', 'feet']] },
      could: { text: 'Könntet ihr. Nur ist das Blatt hundert Jahre alt. Und keiner steht zufällig so. Das habe ich geprüft. An allen hier. Sogar an Corvin.', options: [['Und?', 'feet']] },
      feet: { text: '„Ich bin nicht Ysolde, ich lese nicht viel. Aber ich kenne Füße.“ Sie faltet das Blatt sehr klein. „Sagt mir Bescheid, wenn ihr es wisst. Ich will nicht raten.“', options: [['Du erfährst es als Erste.'], ['Wir haben selbst Angst zu raten.', 'fear']] },
      fear: { text: 'Dann ratet beim Laufen. Zu zweit rät es sich besser, und beim Laufen friert man nicht.', options: [['Eine Runde um den Hof.']] },
    }),
    talk('talk_talla_tyrant', { needs: [B.tyrant] }, {
      a: { text: 'Talla sitzt am Boden, das Gesicht in den Händen. Sie lacht, oder fast. „Ich habe euch euren eigenen Stand erklärt. Ich habe ‚Ellbogen höher‘ gesagt. Zu euch!“', options: [['Der Ellbogen war zu tief.', 'elbow'], ['Wir haben ihn vergessen. Du nicht.', 'kept']] },
      elbow: { text: '„War er, oder?“ Sie ist schon wieder auf den Beinen. „Er war zu tief! Ich habe die Zwei verbessert! Oh, Großmutter würde platzen.“', options: [['Noch ein Rat?', 'now']] },
      kept: { text: 'Sie wird still, was bei Talla Arbeit ist. „Dann hat sie ihn mir gegeben, damit ich ihn euch zurückgebe. Gut. Das ist ein guter Grund für so viele blaue Flecken.“', options: [['Noch ein Rat?', 'now']] },
      now: { text: 'Ja. Der Stand hat einen Fehler. Man kann ihn nicht allein verlassen, sonst fällt der andere. Einer muss „jetzt“ sagen. Ich wette, das traut sich da oben keiner. Sagt ihr es.', options: [['Jetzt.', 'good'], ['Das merken wir uns.']] },
      good: { text: 'Genau so. Nur nicht zu mir.', options: [['Zu ihnen.']] },
    }),
    talk('talk_talla_mirror', { needs: ['event_empty_mirror'] }, {
      a: { text: '„Ihr habt gegen euch selbst gekämpft? In einem Spiegel?“ Vor Begeisterung lässt Talla eine Puppe los, die daraufhin umfällt. „Und? Wer war besser?“', options: [['Wir.', 'won'], ['Sie standen genau wie wir.', 'same']] },
      won: { text: 'Knapp, was? Dann wisst ihr jetzt, dass ihr vor dem schweren Schlag zu weit ausholt. Das haben die im Spiegel doch auch gemacht!', options: [['Haben sie.']] },
      same: {
        text: '„Dann hatten sie denselben Lehrer.“ Sie will lachen und lässt es. „Und sonst war niemand im Glas? Ihr auch nicht?“',
        alt: [[B.tyrant, '„Schatten gegen Schatten! Da kommt doch keiner aus dem Takt!“ Sie stellt sofort zwei Puppen voreinander auf. „Eigentlich hättet ihr ewig weiterkämpfen müssen.“']],
        options: [['Merkwürdig, oder?']],
      },
    }),
    talk('talk_talla_hold', { needs: [B.tyrant, 'event_echo_hold'] }, {
      a: { text: 'Schultern runter! Ihr steht da wie zwei Türpfosten. Wer hat euch das beigebracht? Ich nicht!', options: [['Wir haben dem Echo gesagt: „Wir halten.“', 'hold']] },
      hold: { text: 'Den Zweien? Die halten doch schon viel zu gut! Das ist, als würde man einem Betrunkenen einschenken. Nächstes Mal stellt ihr euch dazu und haltet den Mund. Das ist schwerer, ich weiß.', options: [['Besonders für dich.']] },
    }),
    talk('talk_talla_heart', { needs: [B.heart] }, {
      a: { text: '„Ihr habt ‚jetzt‘ gesagt! Habt ihr? Ihr habt!“ Auf dem Übungsplatz stehen acht Kinder in Decken und blinzeln in den Himmel.', options: [['Woher kommen die?', 'smoke'], ['Was bringst du ihnen bei?', 'step']] },
      smoke: { text: 'Aus den Tälern, immer dem Rauch nach. Sie wollten sehen, wo das Licht wohnt. Ich habe gesagt: Füße auseinander.', options: [['Arme Kinder.']] },
      step: { text: 'Den Stand. Aber mit einem Schritt mehr am Ende. Da geht man auseinander und holt Brot.', options: [['Der Schritt hat gefehlt.']] },
    }),
    talk('talk_talla_night', { needs: [B.heart], later: 'talk_talla_heart' }, {
      a: { text: '„Es ist wieder dunkel geworden, und keins der Kinder hat geweint. Eine sagte: Dann üben die da oben wohl auch noch.“ Talla strahlt. „Loslassen ist eine Übung! Natürlich!“', options: [['Wie lange übt man so etwas?', 'long'], ['Dann wollen wir härter trainieren.', 'hard']] },
      long: { text: 'Das mit meinem Ellbogen? Vier Jahre. Und ich hatte Großmutter.', options: [['Sie haben uns.']] },
      hard: { text: '„Endlich sagt es jemand!“ Drei Puppen später lacht sie noch immer. Zwei davon waren neu.', options: [['Noch eine.']] },
    }),
  ],
  idle: [
    { text: 'Zehn Schläge auf die Puppe. Sie hat angefangen.' },
    { text: 'Großmutter sagte: Wer flucht, der atmet. Also flucht ruhig.' },
    { text: 'Ausdauer heißt, dass die anderen zuerst aufhören.' },
    { text: 'Brannoc glaubt, ich merke das mit den Zaunlatten nicht.' },
    { text: 'Wer steht, bekommt Suppe. Wer liegt, auch. Aber wer steht, bekommt sie heiß.' },
    { text: 'Die Kinder nennen die mittlere Puppe Karhaz. Ich habe das weder erlaubt noch verboten.', needs: [B.heart] },
  ],
};
