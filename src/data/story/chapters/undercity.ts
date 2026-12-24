/** Die Unterstadt nach dem Nebelmeer: wer um den nächsten Schritt bittet und was der letzte geändert hat. Nur mit eingeschalteter Etappe 7 (./index). Nach Osric übernehmen die Gespräche in data/npcs/under. */
import { adoptedFlag, doneFlag, dueFlag } from '../../chapters/flags';
import { BOSS_FLAG as B, talk, type TalkLine } from '../types';
import type { ChapterTalks } from './index';

const done = (step: string) => doneFlag(`cellar_${step}`), open = (step: string) => `open_cellar_${step}`, due = (step: string) => dueFlag(`cellar_${step}`);
/** Wer Osric vor diesem Kapitel besiegt hat, hört nichts über Schritte, die er nie gegangen ist. */
const old = adoptedFlag('undercity');
export const undercity: ChapterTalks = {
  maera: [
    talk('talk_maera_cellar_knocks', { needs: [due('knocks'), 'talk_ysolde_underway'], until: [done('knocks'), B.osric, old] }, {
      a: { tone: 'think', text: 'Ich habe euch doch von dem Klopfen erzählt, nachts, von ganz tief unten. Dreimal kurz, dann Pause. Mäuse zählen nicht bis drei.', options: [['Du meinst, da ist noch jemand?', 'knock']] },
      knock: { tone: 'neutral', text: 'Ich hoffe es. Durch die Keller laufen alte Wasserrohre. Klopft an drei Stellen dreimal dagegen und wartet, ob es zurückklopft. Und geht auf Erde und Moos, dann hört euch sonst keiner.', options: [['Dreimal klopfen. Verstanden.']] },
    }),
    talk('talk_maera_cellar_oven', { needs: [done('bell')], until: [done('oven'), B.osric, old] }, {
      a: { tone: 'think', text: 'Die Hälfte kommt, wenn ihr läutet. Die andere Hälfte schläft weiter. Ich kenne das. Mich weckt eine Glocke auch nicht, aber Frühstück schon.', options: [['Frühstück? Dort unten?', 'bread']] },
      bread: { tone: 'happy', text: 'Gretas Ofen steht noch. Ich habe zwei Säcke Mehl durch die Kellerluken geworfen, allerdings durch die falschen. Findet sie, heizt den Ofen an und lasst ihn nicht ausgehen!', options: [['Es gibt also frisches Brot.', 'smell'], ['Wir backen.']] },
      smell: { tone: 'happy', text: 'Seit hundert Jahren das erste. Wer davon nicht aufwacht, den hole ich selbst.', options: [['Wir backen.']] },
    }),
  ],
  talla: [
    talk('talk_talla_cellar_crier', { needs: [done('knocks')], until: [done('crier'), B.osric, old] }, {
      a: { tone: 'surprised', text: 'Da unten lebt noch wer? Na ja, nicht ganz, aber ihr wisst schon! Und warum kommen die nicht einfach her, wenn es klopft?', options: [['Jemand ruft, sie sollen unten bleiben.', 'crier']] },
      crier: { tone: 'angry', text: 'Wenzel, der Ausrufer! Ein Mann, eine Stimme, kein Aus-Knopf! Damals hat er alle in den Keller geschickt, weil es dort sicher sei. Er ruft es heute noch, und die Braven gehorchen.', options: [['Dann bringen wir ihn zum Schweigen.', 'tip']] },
      tip: { tone: 'happy', text: 'Reißt erst seine Aushänge ab, dann kommt er selbst! Und wenn er brüllt: Steht still! Dann laufen seine Zuhörer zu ihm und nicht zu euch.', options: [['Stillstehen. Ausgerechnet von dir.']] },
    }),
    talk('talk_talla_cellar_awake', { needs: [done('oven')], until: [B.osric, old] }, {
      a: { tone: 'laugh', text: 'Ich habe heute mit verbundenen Augen trainiert, damit ich weiß, wie das für die Leute dort unten ist! Drei Schritte, dann stand da ein Fass.', options: [['Und das Fass?', 'barrel']] },
      barrel: { tone: 'neutral', text: 'Steht noch. Ich nicht so. Im Ernst: Die gehen seit hundert Jahren so herum und fallen nicht um. Vor denen habe ich Respekt!', options: [['Wir auch, Talla.']] },
    }),
  ],
  ysolde: [
    talk('talk_ysolde_cellar_bell', { needs: [done('crier')], until: [done('bell'), B.osric, old] }, {
      a: { tone: 'happy', text: 'Ihr habt mir eine Seite aus einem Backbuch mitgebracht! Von Greta, der Bäckerin. Sie hat dort unten für alle sechzig gekocht und mittags mit einer Handglocke geläutet.', options: [['Und auf die Glocke haben alle gehört?', 'bell']] },
      bell: { tone: 'think', text: 'Immer! Diesem Klang würden sie heute noch folgen, sogar blind. Leider hat sie jetzt jemand, der gar nicht mehr aufhört zu läuten. Die Leute nennen ihn den Dauerläuter.', options: [['Den finden wir. Man hört ihn ja.']] },
    }),
    talk('talk_ysolde_cellar_osric', { needs: [done('walk')], until: [B.osric, old] }, {
      a: { tone: 'surprised', text: 'Alle stehen vor der großen Tür? Dann fehlt nur noch einer: Osric, der Ratsherr. Er hat damals abgeschlossen. Später ist er selbst hinuntergegangen und hält seitdem zu.', options: [['Warum macht er nicht auf?', 'fear']] },
      fear: { tone: 'sad', text: 'Er glaubt, sie wollen sich rächen. Dabei will Greta nur wissen, ob ihr Laden noch steht. Wenn er „Ruhe im Saal!“ ruft, bleibt sofort stehen! Er hört nur, was sich bewegt.', options: [['Und die Tür?', 'door']] },
      door: { tone: 'think', text: 'Läutet die Glocken im Saal, dann drücken die Leute von der anderen Seite mit. Sechzig gegen einen, das hält kein Ratsherr aus.', options: [['Dann schließen wir jetzt auf.']] },
    }),
  ],
  veyra: [
    talk('talk_veyra_cellar_walk', { needs: [done('oven')], until: [done('walk'), B.osric, old] }, {
      a: { tone: 'happy', text: 'Riecht ihr das auch? Der ganze Hof hat heute Morgen Hunger bekommen. Und unten sind jetzt wirklich alle wach?', options: [['Ja. Aber sie sehen nichts.', 'lead']] },
      lead: { tone: 'think', text: 'Dann führt ihr sie. Nehmt Gretas Glocke. Wer sie trägt, läutet beim Laufen, und die Leute gehen dem Klang nach. Wenn ihr stehen bleibt, warten sie.', options: [['Und die Verlorenen?', 'foes'], ['Wir holen sie alle.']] },
      foes: { tone: 'neutral', text: 'Die hören die Glocke leider auch. Läutet eine von den großen Glocken an der Wand, dann laufen sie dorthin. Und lasst niemanden zurück. Das ist ihnen schon einmal passiert.', options: [['Wir holen sie alle.']] },
    }),
  ],
  brannoc: [
    talk('talk_brannoc_cellar_locks', { needs: [open('locks')], until: [B.osric, old] }, {
      a: { tone: 'think', text: 'In den Kellern sind drei Schlösser von meinem Urgroßvater. Ich habe nur seine Zeichnungen. Gesehen habe ich noch keines.', options: [['Willst du mitkommen?', 'come']] },
      come: { tone: 'happy', text: 'Wenn ihr so fragt. Der Werkzeugkasten ist schon gepackt. Seit Dienstag. Ich fasse auch nichts an.', options: [['Natürlich nicht, Brannoc.']] },
    }),
    talk('talk_brannoc_cellar_after', { needs: [done('locks')], until: [B.osric, old] }, {
      a: { tone: 'think', text: 'Gutes Handwerk. Alle drei. Aber wisst ihr, was mich stört? Man kann sie nur von einer Seite aufmachen.', options: [['Und die Leute waren auf der anderen.', 'side']] },
      side: { tone: 'sad', text: 'Ja. Er hat das bestimmt nicht so gemeint. Er hat bloß nicht gefragt. Ich frage ab jetzt.', options: [['Das ist eine gute Regel.']] },
    }),
  ],
  corvin: [
    talk('talk_corvin_cellar_map', { needs: [done('crier')], until: [B.osric, old] }, {
      a: { tone: 'think', text: 'Rein aus Neugier: Habt ihr dort unten zufällig drei Leute mit Schatzkarten getroffen? Mit sehr ähnlichen Schatzkarten?', options: [['Hast du ihnen die verkauft?', 'sold']] },
      sold: { tone: 'surprised', text: 'Verkauft ist so ein hartes Wort! Ich habe ihnen Hoffnung vermietet. Außerdem gibt es dort unten wirklich etwas Wertvolles. Ich hatte nur nicht gewusst, dass es Leute sind.', options: [['Das war fast schön, Corvin.']] },
    }),
  ],
};
/** Alltagszeilen, solange das Kapitel läuft: was man im Hof von unten merkt */
export const undercityIdle: Record<string, TalkLine[]> = {
  veyra: [
    { needs: [due('knocks')], tone: 'neutral', text: 'Klopft unten an die alten Rohre, sagt Maera. Wenn jemand zurückklopft, wissen wir, dass wir uns beeilen müssen.' },
    { needs: [due('crier')], tone: 'neutral', text: 'Wenzel ruft noch immer, dass alle im Keller bleiben sollen. Solange man ihn hört, traut sich dort unten niemand heraus.' },
    { needs: [due('bell')], tone: 'neutral', text: 'Der Dauerläuter hat Gretas Essensglocke. Geht einfach dorthin, wo es am lautesten ist.' },
    { needs: [due('oven')], tone: 'happy', text: 'Maera hat Mehl in den Keller geworfen, und jetzt soll Gretas Ofen wieder an. Bringt uns ein Brot mit, ja?' },
    { needs: [due('walk')], tone: 'neutral', text: 'Die Leute sind wach. Holt sie mit Gretas Glocke ab und bringt sie zur großen Kellertür.' },
    { needs: [due('osric')], tone: 'sad', text: 'Sechzig Leute stehen vor der großen Tür, und Osric hält sie zu. Geht zu ihm. Ich glaube, er wartet auch schon lange.' },
    { needs: [done('knocks')], until: [B.osric, old], tone: 'think', text: 'Ich lege nachts manchmal das Ohr auf den Boden. Seit ihr geklopft habt, klopft es dort unten viel fröhlicher.' },
  ],
  maera: [{ needs: [done('oven')], until: [B.osric, old], tone: 'happy', text: 'Greta hat ausrichten lassen, das Mehl sei zu grob gewesen. Sie ist also richtig wach.' }],
  talla: [{ needs: [done('crier')], until: [B.osric, old], tone: 'laugh', text: 'Seit Wenzel still ist, bin ich wieder die Lauteste weit und breit. So gehört sich das!' }],
  ysolde: [{ needs: [done('bell')], until: [B.osric, old], tone: 'happy', text: 'Ich habe Gretas Glocke nur einmal ausprobiert. Corvin stand sofort mit einem Teller da.' }],
  corvin: [{ needs: [done('walk')], until: [B.osric, old], tone: 'think', text: 'Sechzig Leute ohne Schuhe, ohne Hut und ohne Frühstück. Ich rechne gerade und komme auf nichts. Die kriegen das umsonst.' }],
};
