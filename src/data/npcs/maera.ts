/** Maera, Priesterin: betet zu einer Göttin, die schweigt, und wird ständig von Toten unterbrochen. */
import { BOSS_FLAG as B, talk, type NpcDef } from '../story/types';
export const maera: NpcDef = {
  id: 'maera', name: 'Maera', role: 'Priesterin', bye: 'Grüß die Toten.',
  talks: [
    talk('talk_maera_prolog', { until: B.stag }, {
      a: { text: 'Willkommen am Altar. Er gehört – ja, gleich, ich rede gerade – er gehört einer Göttin, die nicht antwortet. Ich bin Maera. Ich bete trotzdem. Einer muss ja höflich bleiben.', options: [['Mit wem hast du gerade gesprochen?', 'miller'], ['Warum betest du dann noch?', 'pray']] },
      miller: { text: 'Mit einem Müller. Er sucht die Tür nach draußen. Seit der Eclipse finden die Toten nicht mehr zum Licht. Die meisten werden wild davon. Manche kommen zu mir, weil ich zuhöre.', options: [['Sag ihm, wir suchen mit.']] },
      pray: { text: 'Aus Gewohnheit, sagt Brannoc. Aus Trotz, sagt Talla. Ich glaube, ich will ihr nur sagen, dass sie sich ausruhen darf.', options: [['Das klingt müde.']] },
    }),
    talk('talk_maera_stag', { needs: [B.stag] }, {
      a: { text: 'Der Wald ist stiller geworden. Drei Dutzend Verlorene sind an mir vorbeigezogen, auf einem Weg, den es gestern nicht gab. Er endet leider vor einer Wand.', options: [['Was für eine Wand?', 'wall'], ['Haben sie etwas gesagt?', 'said']] },
      wall: { text: 'Dunkel. Groß wie der Himmel. Einer hat sie angefasst. Er sagt, sie fühlt sich an wie ein Rücken.', options: [['Wie ein Rücken?', 'back'], ['Unheimlich.']] },
      back: { text: 'Ich habe auch nachgefragt. Er war Schneider. Der erkennt einen Rücken.', options: [['Dann wird es stimmen.']] },
      said: { text: 'Sie wollten wissen, ob ihr auch wartet. Die Toten erkennen einander sofort. Bei euch waren sie sich nicht einig. Es gab beinahe Streit.', options: [['Wir warten nicht.']] },
    }),
    talk('talk_maera_guardian', { needs: [B.guardian] }, {
      a: { text: 'Neben euch steht ein Soldat aus Valtheris. Nicht umdrehen, er ist schüchtern. Er lässt ausrichten: Der Hauptmann schläft jetzt. Er schnarcht.', options: [['Dank ihm von uns.', 'salute'], ['Warum sehen wir ihn nicht?', 'where']] },
      salute: { text: 'Er grüßt zurück. Mit links. Die andere Hand fehlt ihm, er entschuldigt sich dafür. Er heißt Oswin.', options: [['Wir grüßen auch mit links.']] },
      where: { text: '„Ihr sucht an der falschen Stelle. Er steht genau dort, wo euer Schatten sein müsste.“ Maera sieht auf den Boden. Dann zu euch. Dann zündet sie sehr sorgfältig eine Kerze an.', options: [['Maera?', 'candle'], ['Grüß ihn von uns.']] },
      candle: { text: 'Nichts. Das Licht steht wohl ungünstig.', options: [['Sicher.']] },
    }),
    talk('talk_maera_oracle', { needs: [B.oracle] }, {
      a: { text: '„Das Orakel war aus meinem Orden. Wir haben dieselben Lieder gelernt, nur hundert Jahre auseinander.“ Sie hält eine nasse Kerze, die nicht brennen will. „Hat sie von der Göttin gesprochen?“', options: [['Nur davon, dass die Sonne zugedeckt wurde.', 'hands'], ['Nein. Mit keinem Wort.', 'none']] },
      hands: { text: 'Zugedeckt. Dann hat uns keine Göttin gestraft. Dann war es jemand mit Händen. Ich weiß nicht, ob das besser ist. … Doch. Es ist besser.', options: [['Betest du heute?', 'listen']] },
      none: { text: 'Sie lacht, kurz und ohne Luft. „Hundert Jahre Gebete, und sie stand nicht einmal im Protokoll.“', options: [['Betest du heute trotzdem?', 'listen']] },
      listen: { text: 'Heute höre ich nur zu. Der Müller will mir seit Langem von seinem Rad erzählen, und ich habe immer gesagt: nach der Andacht.', options: [['Dann stören wir nicht.']] },
    }),
    talk('talk_maera_tyrant', { needs: [B.tyrant] }, {
      a: { text: 'Die Toten haben es mir gesagt, alle durcheinander: dass ihr keine Toten seid und keine Lebenden, sondern ein Schatten mit gutem Appetit. Sie waren sehr taktvoll. Für ihre Verhältnisse.', options: [['Macht dir das Angst?', 'fear'], ['Sind wir auch Verlorene?', 'lost']] },
      fear: { text: 'Ich trinke jeden Morgen Tee mit einem Müller, durch den man das Fenster sieht. Nein.', options: [['Was sagen sie noch?', 'step']] },
      lost: { text: 'Verlorene wissen nicht, wohin. Ihr steht jedes Mal auf und geht in dieselbe Richtung. Ihr seid das Gegenteil.', options: [['Was sagen sie noch?', 'step']] },
      step: { text: 'Dass die Wand wirklich ein Rücken ist. Sagt den Zweien da oben, sie müssen sich nicht einmal umdrehen. Nur einen Schritt zur Seite. Einen einzigen, dann sind alle durch.', options: [['Wir richten es aus.']] },
    }),
    talk('talk_maera_soul_home', { needs: ['event_soul_home'] }, {
      a: { text: 'Seit gestern fragt eine weniger nach dem Weg. – Nein, du nicht, du fragst immer noch. – Ihr habt eine Seele an ihr Grab gebracht. Zu Fuß! Das hat seit der Eclipse niemand mehr getan.', options: [['Sie hat ihren Namen wiedererkannt.', 'name'], ['Kommt sie jetzt ins Licht?', 'light']] },
      name: {
        text: 'Namen verlieren sie zuerst. Ich schreibe deshalb alle auf. Der Müller heißt übrigens Hadrich. Er freut sich, wenn man es sagt. Er steht hinter euch.',
        alt: [[B.heart, 'Namen verlieren sie zuerst. Ich schreibe deshalb alle auf. Der Müller hieß Hadrich. Manchmal sage ich es noch in den leeren Raum, aus Gewohnheit.']],
        options: [['Guten Abend, Hadrich.']],
      },
      light: { text: 'Sobald es hell wird. Bis dahin weiß sie, wo sie liegt, und wird nicht wild. Vom Altar aus habe ich das noch nie geschafft.', options: [['Es sind noch viele draußen.']] },
    }),
    talk('talk_maera_soul_taken', { needs: ['event_soul_taken'] }, {
      a: { text: 'Bleibt bitte an der Tür. Die Toten möchten heute nicht neben euch stehen. Ihr habt eine von ihnen verbraucht.', options: [['Wir brauchten die Kraft.', 'need'], ['Kann man das zurückgeben?', 'back']] },
      need: { text: 'Das glaube ich euch. Sie brauchte sie auch.', options: [['Kann man das zurückgeben?', 'back'], ['Wir gehen.']] },
      back: {
        text: 'Nein. Bringt die nächste heim. Und die danach. Ich zähle mit. Tee bekommt ihr trotzdem.',
        alt: [['event_soul_home', 'Nein. Aber eine andere habt ihr heimgebracht, also wisst ihr, wie es geht. Setzt euch. Der Tee wird kalt.']],
        options: [['Danke, Maera.']],
      },
    }),
    talk('talk_maera_heart', { needs: [B.heart] }, {
      a: { text: 'Es ist still am Altar. Maera sitzt davor, die Hände im Schoß. „Sie sind gegangen. Der Müller hat die Tür gefunden. Es war ihm zu hell, er hat geschimpft.“', options: [['Fehlen sie dir?', 'tea'], ['Und die Göttin?', 'goddess']] },
      tea: { text: 'Ich habe heute früh Tee für sechs gekocht. … Gut, dass ihr kommt. Trinkt. Einer von euch muss drei Becher nehmen.', options: [['Wir teilen.']] },
      goddess: { text: 'Schweigt noch immer. Aber es ist eine andere Stille. Wie wenn im Nebenzimmer endlich jemand schläft.', options: [['Dann reden wir leise.']] },
    }),
    talk('talk_maera_night', { needs: [B.heart], later: 'talk_maera_heart' }, {
      a: { text: 'Heute Nacht standen wieder welche vor der Wand. Aber wisst ihr, was neu ist? Sie standen an. In einer Reihe, geduldig. Jemand hat ihnen gesagt, dass es wieder aufgeht.', options: [['Wer hat es ihnen gesagt?', 'oswin'], ['Es geht wieder auf.', 'lantern']] },
      oswin: { text: 'Oswin, der mit der fehlenden Hand. Er war schon fast durch und hat kehrtgemacht. Einer müsse die Reihe ordnen. Weiter hinten stand eine Frau mit einem Paar Strümpfe und hat gelacht und geweint.', options: [['Seine Schwester.', 'sister'], ['Guter Mann.']] },
      sister: { text: 'Sie hat ihm die Strümpfe angezogen, mitten in der Reihe. Alle haben gewartet. Es hat keinen gestört.', options: [['Gut.']] },
      lantern: { text: 'Ich weiß. Ich habe Laternen aufgestellt, damit man das Ende der Reihe findet. Keine Altarkerzen mehr. Laternen.', options: [['Wir halten die Tür auf.']] },
    }),
  ],
  idle: [
    { text: '– nein, links, das andere Links – Verzeihung. Jemand wollte durch die Wand.' },
    { text: 'Wenn euch kalt wird, obwohl kein Wind geht: Das ist Frau Odel. Sie meint es gut.', until: B.heart },
    { text: 'Ich segne euch gern. Es hilft wohl nicht, aber es hat auch noch keinem geschadet.' },
    { text: 'Brannoc hat mir eine Glocke gegossen. Sie klingt wie ein Topf. Ich sage es ihm nicht.' },
    { text: 'Die Toten fragen immer zuerst nach dem Wetter. Ich finde das tröstlich.' },
    { text: 'Der Müller und Frau Odel sind zusammen gegangen. Er hat ihr den Arm gereicht. Sie hat gesagt, das werde auch Zeit.', needs: [B.heart] },
  ],
};
