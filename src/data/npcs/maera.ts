/** Maera, Priesterin: betet zu einer Göttin, die schweigt, und wird ständig von Toten unterbrochen. */
import { BOSS_FLAG as B, talk, type NpcDef } from '../story/types';
export const maera: NpcDef = {
  id: 'maera', name: 'Maera', role: 'Priesterin', bye: 'Grüß die Toten.',
  talks: [
    talk('talk_maera_prolog', { until: B.stag }, {
      a: { text: 'Willkommen! Ich bin Maera, und das hier ist der Altar – ja, gleich, ich unterhalte mich gerade –, also der Altar der Göttin. Sie antwortet nicht, aber ich bete trotzdem. Alles andere wäre unhöflich.', options: [['Mit wem hast du gerade gesprochen?', 'miller'], ['Warum betest du dann noch?', 'pray']] },
      miller: { text: 'Mit einem Müller, der schon lange tot ist. Er sucht die Tür nach draußen, denn seit der Eclipse finden die Toten nicht mehr ins Licht. Die meisten werden davon wild, aber ein paar kommen zu mir, weil ich ihnen zuhöre.', options: [['Sag ihm, wir suchen mit.']] },
      pray: { text: 'Brannoc meint, aus Gewohnheit, und Talla meint, aus Trotz. Ich glaube, ich möchte der Göttin einfach nur sagen, dass sie sich ausruhen darf.', options: [['Du klingst müde.']] },
    }),
    talk('talk_maera_stag', { needs: [B.stag] }, {
      a: { text: 'Im Wald ist es stiller geworden. Drei Dutzend Verlorene sind hier vorbeigezogen, auf einem Weg, den es gestern noch gar nicht gab. Nur endet er leider vor einer Wand.', options: [['Was für eine Wand?', 'wall'], ['Haben sie etwas gesagt?', 'said']] },
      wall: { text: 'Sie ist dunkel und so groß wie der Himmel. Einer von ihnen hat sie angefasst, und er sagt, sie fühlt sich an wie ein Rücken.', options: [['Wie ein Rücken?', 'back'], ['Unheimlich.']] },
      back: { text: 'Das habe ich ihn auch gefragt. Aber er war Schneider, und ein Schneider erkennt doch einen Rücken.', options: [['Dann wird es stimmen.']] },
      said: { text: 'Sie wollten wissen, ob ihr auch wartet. Normalerweise erkennen die Toten einander sofort, nur bei euch waren sie sich nicht einig. Es hätte beinahe Streit gegeben.', options: [['Wir warten nicht.']] },
    }),
    talk('talk_maera_guardian', { needs: [B.guardian] }, {
      a: { text: 'Neben euch steht ein Soldat aus Valtheris – nein, bitte nicht umdrehen, er ist schüchtern. Ich soll euch ausrichten, dass sein Hauptmann vom Königstor jetzt endlich schläft. Er schnarcht sogar.', options: [['Sag ihm danke.', 'salute'], ['Warum sehen wir ihn nicht?', 'where']] },
      salute: { text: 'Er grüßt euch, und zwar mit links. Die rechte Hand fehlt ihm, dafür möchte er sich entschuldigen. Er heißt übrigens Oswin.', options: [['Wir grüßen auch mit links.']] },
      where: { text: '„Ihr schaut an die falsche Stelle. Er steht genau dort, wo euer Schatten sein müsste.“ Maera sieht auf den Boden und dann zu euch. Auf einmal hat sie es sehr eilig, eine Kerze anzuzünden.', options: [['Maera?', 'candle'], ['Grüß ihn von uns.']] },
      candle: { text: 'Ach, es ist nichts. Das Licht steht hier wohl ungünstig.', options: [['Sicher.']] },
    }),
    talk('talk_maera_oracle', { needs: [B.oracle] }, {
      a: { text: '„Das Orakel war in meinem Orden. Wir haben dieselben Lieder gelernt, nur eben mit hundert Jahren Abstand.“ Sie hält eine nasse Kerze, die nicht brennen will. „Hat es denn etwas von der Göttin erzählt?“', options: [['Nur davon, dass die Sonne zugedeckt wurde.', 'hands'], ['Nein. Mit keinem Wort.', 'none']] },
      hands: { text: 'Zugedeckt, sagt ihr? Dann hat uns gar keine Göttin bestraft, sondern jemand mit Händen. Ich weiß nicht, ob das besser ist … doch, ich glaube, das ist viel besser.', options: [['Betest du heute?', 'listen']] },
      none: { text: 'Sie muss lachen, aber nur kurz. „Da beten wir hundert Jahre lang zu ihr, und dem Orakel ist sie keinen einzigen Satz wert.“', options: [['Betest du heute trotzdem?', 'listen']] },
      listen: { text: 'Nein, heute höre ich nur zu. Der Müller möchte mir schon so lange von seinem Mühlrad erzählen, und ich habe jedes Mal gesagt: nach der Andacht.', options: [['Dann stören wir nicht.']] },
    }),
    talk('talk_maera_tyrant', { needs: [B.tyrant] }, {
      a: { text: 'Die Toten haben es mir erzählt, alle durcheinander: Ihr seid weder tot noch lebendig, sondern ein Schatten, allerdings einer mit gutem Appetit. Für Tote waren sie dabei sehr taktvoll.', options: [['Macht dir das Angst?', 'fear'], ['Sind wir auch Verlorene?', 'lost']] },
      fear: { text: 'Nein, gar nicht. Ich trinke doch jeden Morgen Tee mit einem Müller, durch den ich das Fenster sehen kann.', options: [['Was sagen sie noch?', 'step']] },
      lost: { text: 'Nein, ihr seid das genaue Gegenteil. Verlorene wissen nicht, wohin sie sollen. Ihr steht jedes Mal wieder auf und geht in dieselbe Richtung.', options: [['Was sagen sie noch?', 'step']] },
      step: { text: 'Dass die Wand wirklich ein Rücken ist. Sagt den Zweien da oben bitte, sie müssen sich nicht einmal umdrehen. Ein einziger Schritt zur Seite genügt, dann kommen alle durch.', options: [['Wir richten es aus.']] },
    }),
    talk('talk_maera_soul_home', { needs: ['event_soul_home'] }, {
      a: { text: 'Seit gestern fragt mich eine Seele weniger nach dem Weg – nein, du nicht, du fragst ja immer noch. Ihr habt sie zu ihrem Grab gebracht, und das zu Fuß! Das hat seit der Eclipse niemand mehr getan.', options: [['Sie hat ihren Namen wiedererkannt.', 'name'], ['Kommt sie jetzt ins Licht?', 'light']] },
      name: {
        text: 'Ihren Namen vergessen sie immer zuerst, deshalb schreibe ich alle auf. Der Müller heißt übrigens Hadrich. Er freut sich, wenn man ihn so anspricht – er steht gerade hinter euch.',
        alt: [[B.heart, 'Ihren Namen vergessen sie immer zuerst, deshalb schreibe ich alle auf. Der Müller hieß Hadrich. Manchmal begrüße ich ihn morgens noch, aus reiner Gewohnheit.']],
        options: [['Guten Abend, Hadrich.']],
      },
      light: { text: 'Ja, sobald es hell wird. Bis dahin weiß sie wenigstens, wo sie hingehört, und wird nicht wild. Von hier am Altar aus habe ich das noch nie geschafft.', options: [['Es sind noch viele draußen.']] },
    }),
    talk('talk_maera_soul_taken', { needs: ['event_soul_taken'] }, {
      a: { text: 'Bleibt bitte an der Tür. Die Toten möchten heute nicht neben euch stehen, weil ihr eine von ihnen … nun ja, weil ihr eine Seele verbraucht habt.', options: [['Wir brauchten die Kraft.', 'need'], ['Kann man das zurückgeben?', 'back']] },
      need: { text: 'Das glaube ich euch ja. Aber die Seele hätte sie auch gebraucht.', options: [['Kann man das zurückgeben?', 'back'], ['Wir gehen.']] },
      back: {
        text: 'Nein, das geht nicht. Aber bringt die nächste Seele nach Hause, und die danach auch, ich zähle mit. Tee bekommt ihr trotzdem.',
        alt: [['event_soul_home', 'Nein, das geht leider nicht. Aber eine andere habt ihr nach Hause gebracht, ihr wisst also, wie es geht. Nun kommt schon herein, der Tee wird kalt.']],
        options: [['Danke, Maera.']],
      },
    }),
    talk('talk_maera_heart', { needs: [B.heart] }, {
      a: { text: 'Es ist still am Altar. Maera sitzt davor, die Hände im Schoß. „Sie sind alle gegangen. Der Müller hat endlich seine Tür gefunden, und dann hat er geschimpft, weil es ihm dahinter zu hell war.“', options: [['Fehlen sie dir?', 'tea'], ['Und die Göttin?', 'goddess']] },
      tea: { text: 'Ich habe heute früh aus Versehen Tee für sechs gekocht. … Gut, dass ihr kommt. Trinkt bitte mit, sonst muss ich die ganze Kanne allein leeren.', options: [['Gern.']] },
      goddess: { text: 'Sie antwortet immer noch nicht. Aber es ist eine andere Stille, so als wäre im Nebenzimmer endlich jemand eingeschlafen.', options: [['Dann reden wir leise.']] },
    }),
    talk('talk_maera_night', { needs: [B.heart], later: 'talk_maera_heart' }, {
      a: { text: 'Heute Nacht standen wieder Tote vor der Wand. Aber diesmal haben sie sich ordentlich angestellt und gewartet, einer hinter dem anderen, denn jemand hat ihnen gesagt, dass es wieder aufgeht.', options: [['Wer hat es ihnen gesagt?', 'oswin'], ['Es geht wieder auf.', 'lantern']] },
      oswin: { text: 'Das war Oswin, der Soldat mit der fehlenden Hand. Er war schon fast durch und ist wieder umgekehrt, weil ja jemand die Reihe ordnen muss. Weiter hinten stand eine Frau mit einem Paar Strümpfe, die hat gelacht und geweint.', options: [['Seine Schwester.', 'sister'], ['Guter Mann.']] },
      sister: { text: 'Ja, und sie hat ihm die Strümpfe gleich dort angezogen, mitten in der Reihe. Alle mussten warten, und keiner hat sich beschwert.', options: [['Gut.']] },
      lantern: { text: 'Ich weiß. Ich habe Laternen aufgestellt, damit man auch im Dunkeln das Ende der Reihe findet. Die sind jetzt nützlicher als meine Kerzen am Altar.', options: [['Wir halten die Tür auf.']] },
    }),
  ],
  idle: [
    { text: '– nein, links, das andere Links – Verzeihung. Jemand wollte durch die Wand.' },
    { text: 'Wenn euch kalt wird, obwohl kein Wind geht: Das ist Frau Odel. Sie meint es gut.', until: B.heart },
    { text: 'Ich segne euch gern. Es hilft wohl nicht, aber es hat auch noch keinem geschadet.' },
    { text: 'Brannoc hat mir eine Glocke gegossen. Sie klingt leider wie ein Topf, aber das sage ich ihm nicht.' },
    { text: 'Die Toten fragen immer zuerst nach dem Wetter. Ich finde das tröstlich.' },
    { text: 'Der Müller und Frau Odel sind zusammen gegangen. Er hat ihr den Arm gereicht, und sie hat gesagt, das wurde ja auch Zeit.', needs: [B.heart] },
  ],
};
