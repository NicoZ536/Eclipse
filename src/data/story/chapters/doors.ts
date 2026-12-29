/**
 * Vereiste Türen nach der Frostkrone: Gunnars Buch nennt acht Häuser, die letzte Zeile ist geschwärzt. Nur mit eingeschalteter Etappe 2 (./index).
 * Reesas Bitte davor steht in data/npcs/frost, die Gespräche der Geretteten in data/npcs/guests. Kein Bewohner setzt hier eine bestimmte Reihenfolge der sechs mittleren Türen voraus.
 */
import { doneFlag, dueFlag, openFlag } from '../../chapters/flags';
import { talk, type TalkLine } from '../types';
import type { ChapterTalks } from './index';

const done = (door: string) => doneFlag(`doors_${door}`), due = (door: string) => dueFlag(`doors_${door}`), freed = (door: string) => `door_${door}`;
/** Alle Türen außer dem Jägerhaus */ const SEVEN = ['mill', 'archive', 'belfry', 'bath', 'boathouse', 'chainforge', 'kiln'];
const END = freed('lodge');
export const doors: ChapterTalks = {
  veyra: [
    talk('talk_veyra_doors_feast', { needs: [END, 'chapter_doors_done'] }, {
      a: { tone: 'happy', text: 'Ich habe nachgezählt. Acht Türen, vierzehn Menschen. Heute Abend reichen die Teller wieder nicht, und das ist das Schönste, was mir seit hundert Jahren passiert ist.', options: [['Alle sind bei uns.', 'jorid']] },
      jorid: { tone: 'think', text: 'Ja. Nur Jorid setzt sich nie mit dem Rücken zum Tor. Karhaz hat sie nicht wegen Holz eingesperrt, sondern weil sie etwas gesehen hat. Fragt sie danach, aber lasst ihr Zeit.', options: [['Wir reden mit ihr.']] },
    }),
  ],
  ysolde: [
    talk('talk_ysolde_doors_book', { needs: [done('mill')], until: END }, {
      a: { tone: 'happy', text: 'Gunnars Buch ist großartig! Acht Häuser, jedes mit Datum, Summe und einer kleinen Zeichnung vom Schloss. Was ihr aufgetaut habt, streiche ich gleich durch.', options: [['Wohin zuerst?', 'where'], ['Warum ist die letzte Zeile schwarz?', 'black']] },
      where: { tone: 'neutral', text: 'Das entscheidet ihr. Außer der Mühle kann ich sechs Adressen lesen: zwei in Valtheris, zwei im Heiligtum, zwei in den Aschelanden. Ich habe das Buch ans Portal gehängt. Jeder, den ihr befreit, hilft euch bei den nächsten Türen.', options: [['Und die letzte Zeile?', 'black'], ['Dann suchen wir uns eine aus.']] },
      black: { tone: 'think', text: 'Die hat jemand mit Absicht überstrichen. Ein Eintreiber macht so etwas nicht, der ist stolz auf jede Zeile. Holt zuerst die anderen heraus. Vielleicht weiß jemand von ihnen mehr.', alt: [[freed('archive'), 'Die hat Sigmar überstrichen, der Wärter im Archiv, sagt Henrike. Wer dahintersteckt, weiß sie auch nicht. Holt zuerst die anderen heraus, bis dahin finde ich etwas.']], options: [['Gibt es einen Rat für die Wärter?', 'rule']] },
      rule: { tone: 'neutral', text: 'Ja! In jedem Haus gilt eine eigene Regel, und meistens seht ihr sie schon auf dem Weg dorthin. Merkt sie euch und lockt den Wärter in seine eigene Falle. Er ist dann viel leichter zu treffen.', options: [['Das merken wir uns.']] },
    }),
    talk('talk_ysolde_doors_line', { needs: SEVEN.map(done), until: END }, {
      a: { tone: 'surprised', text: 'Ich habe es! Ich habe alles versucht, Milch, Essig, Brannocs Bart. Dann stand eure Laterne hinter der Seite, und plötzlich war die Schrift zu sehen. Ihr Licht geht durch die Tinte!', options: [['Was steht dort?', 'read']] },
      read: { tone: 'think', text: '„Jägerhaus, Verlorene Wälder. Eine Person. Die Zeugin.“ Keine Summe. Sie sollte nichts bezahlen, sie sollte verschwinden. Und bewacht wird sie von Ulf, dem Fallensteller.', options: [['Wie finden wir das Haus?', 'way']] },
      way: { tone: 'neutral', text: 'Jäger ritzen Zeichen ins Holz, für ihre Freunde. Folgt den Tieren, aber seht auf den Boden! Bis das Jägerhaus an der Reihe ist, helft noch denen, die am Portal um etwas gebeten haben.', alt: [[due('lodge'), 'Jäger ritzen Zeichen ins Holz, für ihre Freunde. Folgt den Tieren, aber seht auf den Boden! Das Jägerhaus steht jetzt am Portal zur Wahl.']], options: [['Wir holen sie da raus.']] },
    }),
  ],
  brannoc: [
    talk('talk_brannoc_doors_ragna', { needs: [done('chainforge')], until: END }, {
      a: { tone: 'think', text: 'Ragna steht seit gestern an meinem Amboss. Sie hat meinen Hammer genommen und gesagt, er ist falsch ausbalanciert.', options: [['Und? Ist er das?', 'well']] },
      well: { tone: 'sad', text: 'Ja. Seit dreißig Jahren. Keiner hat sich getraut, es mir zu sagen. Sie hat auch Glieder für die Kette geschmiedet. Es tut gut, wenn man damit nicht der Einzige ist.', options: [['Ihr passt gut zusammen.']] },
    }),
  ],
  talla: [
    talk('talk_talla_doors_smoke', { needs: [done('kiln')], until: END }, {
      a: { tone: 'laugh', text: 'Der Baum, gegen den ich gelaufen bin, ist wieder zu sehen! Er ist riesig! Wie konnte ich den nicht bemerken?', options: [['Es war sehr viel Rauch.', 'finn']] },
      finn: { tone: 'happy', text: 'Der kleine Finn hat mich gefragt, ob er bei mir kämpfen lernen darf. Ich habe gesagt, erst wird gegessen. Dann hat er mich zum Armdrücken herausgefordert. Ich habe verloren! Verratet das keinem!', options: [['Wir schweigen wie ein Grab.']] },
    }),
  ],
  maera: [
    talk('talk_maera_doors_ole', { needs: [done('bath')], until: END }, {
      a: { tone: 'happy', text: 'Ole hustet nicht mehr. Er hat hundert Jahre geschlafen und sagt, er war noch nie so ausgeruht. Ich bin selten neidisch, aber da musste ich kurz hinausgehen.', options: [['Leg dich doch auch hin.', 'bath']] },
      bath: { tone: 'think', text: 'Mirja hat mir ein warmes Bad gemacht. Ich bin darin eingeschlafen. Sie hat alle zehn Minuten nachgesehen, ob ich noch atme. So gut hat lange keiner auf mich aufgepasst.', options: [['Das hast du dir verdient.']] },
    }),
  ],
  corvin: [
    talk('talk_corvin_doors_plates', { needs: [done('mill')], until: END }, {
      a: { tone: 'think', text: 'Eine Frage unter Geschäftsleuten: Wenn ihr weiter Leute mitbringt, wer bezahlt dann die Teller? Ich habe zwölf. Gestern waren wir vierzehn.', options: [['Du verkaufst ihnen doch welche.', 'sell']] },
      sell: { tone: 'laugh', text: 'Das wollte ich. Dann hat mir Bertil ein Brot geschenkt. Noch warm! Wie soll man denn jemandem etwas verkaufen, der einem Brot schenkt? Das ruiniert mich.', options: [['Du hast ihm Teller geschenkt.', 'gift']] },
      gift: { tone: 'neutral', text: 'Geliehen! Auf unbestimmte Zeit, ohne Zinsen. Bringt ruhig noch welche mit. Leute, meine ich. Und Teller, wenn irgendwo welche stehen.', options: [['Wir sehen, was sich machen lässt.']] },
    }),
  ],
};
/** Alltagszeilen, solange das Kapitel läuft */
export const doorsIdle: Record<string, TalkLine[]> = {
  veyra: [
    { needs: [due('mill')], tone: 'neutral', text: 'In der Mühle am Bach brennt Licht, und keiner macht auf. Wählt am Portal unter „Türen“ den ersten Auftrag, dann wissen wir bald, wer dort wohnt.' },
    { needs: [due('lodge')], tone: 'think', text: 'Das Jägerhaus ist die letzte Tür. Passt dort auf, wo ihr hintretet. Ulf legt Fallen, und er ist stolz darauf.' },
    { needs: [openFlag('doors_lodge')], tone: 'neutral', text: 'Bevor ihr zum Jägerhaus geht, helft noch ein, zwei Leuten hier. Ysolde zeichnet solange die Karte ab.' },
    { needs: ['chapter_doors', done('mill')], until: due('lodge'), tone: 'happy', text: 'Jedes Mal, wenn ihr heimkommt, sitzt jemand Neues am Feuer. Ich lege jetzt immer schon Holz nach, bevor ihr da seid.' },
  ],
  talla: [{ needs: ['chapter_doors', done('mill')], tone: 'happy', text: 'Merkt euch: Die Falle, die euch ärgert, ärgert den Wärter doppelt! Lockt ihn hinein und dann drauf!' }],
  brannoc: [{ needs: ['chapter_doors', done('mill')], tone: 'neutral', text: 'Karhaz hat überall Eisen geholt. Auch Türschlösser. Deshalb hat er die Leute einfach einfrieren lassen. War billiger.' }],
  maera: [{ needs: ['chapter_doors'], tone: 'neutral', text: 'Von den vereisten Türen kommt nachts keine Seele zu mir. Darüber bin ich froh. Dann schlafen sie wirklich nur.' }],
  ysolde: [{ needs: ['chapter_doors', done('mill')], until: due('lodge'), tone: 'happy', text: 'Ich schreibe jeden Namen in mein eigenes Buch, gleich neben Gunnars. Seines zählt, was er genommen hat. Meines zählt, wer wieder da ist.' }],
  corvin: [{ needs: ['chapter_doors', done('mill')], tone: 'laugh', text: 'Bertils Brot heißt Klaus. Fragt nicht. Schmeckt aber gut.' }],
};
/** Erster Satz auf der Karte: Was der Trupp hier will, ist nicht der alte Boss, also passt der übliche Satz des Gebiets nicht (sim/world/talk) */
export const doorsArrival: Record<string, TalkLine> = {
  doors_mill: { tone: 'think', text: 'Hört ihr den Bach? Da muss die Mühle sein. Und irgendwo hier liegen die Zahnräder, die Karhaz’ Eintreiber Gunnar herausgerissen hat.' },
  doors_archive: { tone: 'think', text: 'Alle Laternen sind aus, nur unsere brennt noch. Haltet sie fest, falls jemand pustet!' },
  doors_belfry: { tone: 'happy', text: 'So viele Türme! Läuten wir einfach und horchen, welcher antwortet.' },
  doors_bath: { tone: 'threat', text: 'Wer baut Kranken den Ofen ab? Die Teile holen wir uns zurück, alle drei!' },
  doors_boathouse: { tone: 'neutral', text: 'Drei dicke Leinen, und an jeder hängt das Bootshaus. Die schneiden wir durch.' },
  doors_chainforge: { tone: 'think', text: 'Hört ihr das Hämmern? Nach hundert Jahren! Hier hat keiner gesagt, dass Feierabend ist.' },
  doors_kiln: { tone: 'surprised', text: 'Hust! Man sieht die Hand vor Augen nicht. Decken wir erst mal die Meiler zu.' },
  doors_lodge: { tone: 'neutral', text: 'Die letzte Zeile aus Gunnars Buch. Sucht die Zeichen im Holz, und passt auf, wo ihr hintretet!' },
  doors_dough: { tone: 'laugh', text: 'Wir suchen also einen Teig, der auf seinen Namen hört. Bertil, geh vor!' },
  doors_collector: { tone: 'think', text: 'Hier ist etwas Schweres geschleift worden. Vier Beine, eine Lehne. Das war Tallas Bank!' },
  doors_books: { tone: 'happy', text: 'Drei Kisten, hat Henrike versprochen. Hoffentlich weiß sie noch, dass Bücher schwer sind.' },
  doors_night: { tone: 'sad', text: 'So dunkel war es hier nicht einmal, als die Sonne noch fort war. Suchen wir den Riss!' },
  doors_stove: { tone: 'happy', text: 'Endlich ein Auftrag, bei dem es warm wird! Holz holen, Ofen an, und keiner kommt vorbei.' },
  doors_couriers: { tone: 'laugh', text: 'Seid mal still. Da bimmelt doch was! Das sind bestimmt wieder unsere drei Boten.' },
  doors_links: { tone: 'neutral', text: 'Elf Glieder auf drei Haufen. Heute Nacht schläft Ragna gut, dafür sorgen wir.' },
  doors_toys: { tone: 'happy', text: 'Ein Bär, ein Dachs und eine Ente. Wir lassen uns von Finn nicht noch einmal fragen, wo sie sind!' },
};
