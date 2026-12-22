/** Talla, Ausbilderin: laut, herzlich, immer in Bewegung. Kennt Leute an den Füßen. */
import { BOSS_FLAG as B, talk, type NpcDef } from '../story/types';
export const talla: NpcDef = {
  id: 'talla', name: 'Talla', role: 'Ausbilderin', bye: 'Später, Talla.',
  talks: [
    talk('talk_talla_prolog', { until: B.stag }, {
      a: { text: '„Stellt die Füße weiter … nein, halt, bleibt so! Ihr steht ja schon richtig.“ Sie räuspert sich. „Ich bin Talla, ich bringe hier allen das Kämpfen bei. Bei euch kann ich mir die erste Stunde wohl sparen.“', options: [['Wo haben wir das gelernt?', 'stance'], ['Was kannst du uns zeigen?', 'teach']] },
      stance: { text: 'Das frage ich euch! Rücken an Rücken, Gewicht nach außen, für den Stand habe ich bei meiner Großmutter Jahre gebraucht! Und ich dachte, außer mir kann den keiner mehr!', options: [['Wir offenbar schon.'], ['Zeig uns etwas Neues.', 'teach']] },
      teach: { text: 'Weicht aus, bevor es wehtut, und schlagt richtig hart zu, wenn der andere wankt. Und behaltet euch dabei immer im Auge! Da drüben stehen die Puppen, probiert es gleich aus!', options: [['Los!']] },
    }),
    talk('talk_talla_stag', { needs: [B.stag] }, {
      a: { text: '„Erzählt schon! Wie hat der Hirsch angegriffen, mit gesenktem Kopf?“ Sie hält sich zwei Besen als Geweih an die Stirn und rennt gegen den Zaun. „Autsch! Und was habt ihr gemacht?“', options: [['Zur Seite gesprungen.', 'side'], ['Auseinander und wieder zusammen.', 'song']] },
      side: { text: 'Vernünftig! Langweilig, aber vernünftig. Beim nächsten Mal springt ihr so, dass er in den Baum rennt.', options: [['Das merken wir uns.']] },
      song: { text: 'Auseinander und wieder … Moment mal, so geht doch Großmutters Lied! „Einer links und einer rechts, in der Mitte keine Nacht.“ Und ich habe immer gedacht, das ist ein Tanz!', options: [['Vielleicht ist es beides.', 'both'], ['Sing es uns mal vor.', 'both']] },
      both: { text: 'Talla singt laut und falsch. Bei der zweiten Zeile stellt ihr euch Rücken an Rücken, ohne es zu wollen. Sie hört auf zu singen. „Hm“, sagt sie.', options: [['Hm.']] },
    }),
    talk('talk_talla_guardian', { needs: [B.guardian] }, {
      a: { text: 'Meine Großmutter hat am Königstor unter dem Wächter gedient! Einen ganzen Tag konnte der dastehen, ohne zu blinzeln, hat sie erzählt. Und den Kampfstand hatten sie beide von den zwei Leuten, die er damals hinausgelassen hat!', options: [['Er hat gekämpft wie wir.', 'like'], ['Was wurde aus deiner Großmutter?', 'granny']] },
      like: { text: '„Ihr meint, ihr kämpft wie er! Oder … doch er wie ihr?“ Sie zählt etwas an den Fingern ab, und was dabei herauskommt, gefällt ihr nicht. „Egal! Zwanzig Ausfallschritte!“', options: [['Zwanzig.']] },
      granny: { text: 'Ilka? Die ist mit hundertzwei gestorben, und zwar im Stehen! Der Tod musste sogar noch warten, bis ihr Eintopf durch war.', options: [['Das glauben wir sofort.']] },
    }),
    talk('talk_talla_oracle', { needs: [B.oracle] }, {
      a: { text: 'Talla hält ein vergilbtes Blatt neben euch. Jemand hat darauf mit Kohle zwei Leute gezeichnet, Rücken an Rücken. „Nehmt mal das Kinn höher! Ja, genau so.“ Dann lässt sie das Blatt sinken.', options: [['Wer ist das?', 'teachers'], ['Das könnten wir sein.', 'could']] },
      teachers: { text: 'Das sind Großmutters Lehrer! Sie sollte die Gesichter weglassen, darum haben die zwei sie gebeten. Aber an die Füße hat keiner gedacht, und Füße konnte Großmutter richtig gut zeichnen!', options: [['Und?', 'feet']] },
      could: { text: 'Könntet ihr! Nur ist das Blatt hundert Jahre alt. Und zufällig steht so keiner, das habe ich an allen hier ausprobiert. Sogar an Corvin!', options: [['Und?', 'feet']] },
      feet: { text: '„Ich lese nicht viel, dafür haben wir Ysolde. Aber mit Füßen kenne ich mich aus, und eure passen genau auf das Blatt!“ Sie faltet es ganz klein zusammen. „Sagt mir Bescheid, wenn ihr wisst, warum. Ich will nicht raten.“', options: [['Du erfährst es als Erste.'], ['Wir haben selbst Angst zu raten.', 'fear']] },
      fear: { text: 'Dann ratet eben beim Laufen! Zusammen geht das leichter, und warm wird euch dabei auch.', options: [['Eine Runde um den Hof.']] },
    }),
    talk('talk_talla_tyrant', { needs: [B.tyrant] }, {
      a: { text: 'Talla sitzt auf dem Boden, die Hände vor dem Gesicht. Ob sie lacht oder weint, ist schwer zu sagen. „Ich habe euch euren eigenen Stand erklärt! Ich habe ‚Ellbogen höher‘ gesagt, und das ausgerechnet zu euch!“', options: [['Der Ellbogen war zu tief.', 'elbow'], ['Wir haben ihn vergessen. Du nicht.', 'kept']] },
      elbow: { text: '„War er, oder?“ Sie ist schon wieder auf den Beinen. „Er war zu tief! Ich habe die Zwei verbessert! Oh, Großmutter würde platzen.“', options: [['Noch ein Rat?', 'now']] },
      kept: { text: 'Talla ist einen Moment lang still, und das kommt selten vor. „Dann hat Großmutter ihn mir beigebracht, damit ich ihn euch zurückgeben kann. Dafür waren die vielen blauen Flecken also gut!“', options: [['Noch ein Rat?', 'now']] },
      now: { text: 'Ja! Der Stand hat nämlich einen Fehler: Wenn einer einfach weggeht, fällt der andere um. Also muss einer „jetzt“ sagen. Ich wette, da oben traut sich das keiner. Dann sagt ihr es eben!', options: [['Jetzt.', 'good'], ['Das merken wir uns.']] },
      good: { text: 'Genau so! Aber doch nicht zu mir!', options: [['Zu ihnen.']] },
    }),
    talk('talk_talla_mirror', { needs: ['event_empty_mirror'] }, {
      a: { text: '„Ihr habt gegen euch selbst gekämpft? In einem Spiegel?“ Vor Begeisterung lässt Talla eine Puppe los, die daraufhin umfällt. „Und? Wer war besser?“', options: [['Wir.', 'won'], ['Sie standen genau wie wir.', 'same']] },
      won: { text: 'Knapp, was? Dann wisst ihr jetzt, dass ihr vor dem schweren Schlag zu weit ausholt. Das haben die im Spiegel doch auch gemacht!', options: [['Haben sie.']] },
      same: {
        text: '„Dann hatten sie wohl denselben Lehrer!“ Talla lacht, aber nur kurz. „Moment mal. Euer eigenes Spiegelbild habt ihr in dem Glas gar nicht gesehen?“',
        alt: [[B.tyrant, '„Schatten gegen Schatten! Da kommt doch keiner aus dem Takt!“ Sie stellt sofort zwei Puppen voreinander auf. „Eigentlich hättet ihr ewig weiterkämpfen müssen.“']],
        options: [['Merkwürdig, oder?']],
      },
    }),
    talk('talk_talla_hold', { needs: [B.tyrant, 'event_echo_hold'] }, {
      a: { text: 'Schultern runter! Ihr steht ja da wie die Türpfosten! Wer hat euch das beigebracht? Ich nicht!', options: [['Wir haben dem Echo gesagt: „Wir halten.“', 'hold']] },
      hold: { text: 'Zu den Zweien habt ihr das gesagt? Die halten doch sowieso schon viel zu fest! Da könnt ihr auch einem Betrunkenen nachschenken. Nächstes Mal stellt ihr euch einfach dazu und haltet den Mund. Das ist schwer, ich weiß!', options: [['Besonders für dich.']] },
    }),
    talk('talk_talla_heart', { needs: [B.heart] }, {
      a: { text: '„Ihr habt ‚jetzt‘ gesagt, oder? Natürlich habt ihr!“ Auf dem Übungsplatz stehen acht Kinder in Decken und blinzeln in den Himmel.', options: [['Woher kommen die?', 'smoke'], ['Was bringst du ihnen bei?', 'step']] },
      smoke: { text: 'Aus den Tälern, die sind einfach immer dem Rauch nachgelaufen. Sie wollten sehen, wo das Licht wohnt. Da habe ich gesagt: Dann stellt erst mal die Füße auseinander!', options: [['Arme Kinder.']] },
      step: { text: 'Den Stand natürlich! Aber am Ende kommt jetzt noch ein Schritt dazu: Da geht man auseinander und holt sich ein Brot.', options: [['Der Schritt hat gefehlt.']] },
    }),
    talk('talk_talla_night', { needs: [B.heart], later: 'talk_talla_heart' }, {
      a: { text: '„Es ist wieder dunkel geworden, und kein einziges Kind hat geweint! Eins hat gesagt, dann üben die da oben wohl auch noch.“ Talla strahlt. „Loslassen muss man üben! Dass ich da nicht selbst draufgekommen bin!“', options: [['Wie lange übt man so etwas?', 'long'], ['Dann wollen wir härter trainieren.', 'hard']] },
      long: { text: 'Das mit meinem Ellbogen hat vier Jahre gedauert! Und ich hatte immerhin Großmutter.', options: [['Die Zwei haben uns.']] },
      hard: { text: '„Endlich sagt es jemand!“ Drei Puppen später lacht sie noch immer. Zwei davon waren neu.', options: [['Noch eine.']] },
    }),
  ],
  idle: [
    { text: 'Zehn Schläge auf die Puppe. Sie hat angefangen.' },
    { text: 'Großmutter hat immer gesagt: Wer flucht, der atmet auch. Also flucht ruhig!' },
    { text: 'Seid ihr müde? Ich auch nicht! Noch eine Runde, und wer zuerst aufhört, fegt den Hof!' },
    { text: 'Brannoc glaubt, ich merke das mit den Zaunlatten nicht.' },
    { text: 'Nach dem Training gibt es Suppe für alle! Aber nur wer noch steht, kriegt sie heiß!' },
    { text: 'Die Kinder nennen die mittlere Puppe Karhaz. Ich habe das weder erlaubt noch verboten.', needs: [B.heart] },
  ],
};
