/** Gespräche zum Kapitel der Wüste am Leuchtturm: Wer bittet um den nächsten Schritt, und was hat der letzte verändert? Der Einstieg steht in data/npcs/light.ts, das Ende in story/light.ts. */
import { doneFlag, dueFlag, openFlag } from '../../chapters/flags';
import { BOSS_FLAG as B, talk, type TalkLine } from '../types';
import type { ChapterTalks } from './index';

const OPEN = 'talk_jorid_done';
export const lightsands: ChapterTalks = {
  guest_lodge: [
    talk('talk_jorid_sands_trail', { needs: [dueFlag('sands_trail'), OPEN], until: B.keeper }, {
      a: { tone: 'think', text: 'Eine Zeichnung hängt noch, die von Kasimir. Ich weiß, wo er in der Wüste überall gelagert hat, denn er lagert immer gleich: Zelt nach Süden, Suppe nach Norden.', options: [['Was sollen wir dort suchen?', 'what'], ['Woher weißt du das so genau?', 'know']] },
      know: { tone: 'sad', text: 'Ich habe drei Wochen neben seinem Zelt gesessen, bevor sie mich eingesperrt haben. Da lernt man auch, dass er beim Essen summt.', options: [['Und was sollen wir suchen?', 'what']] },
      what: { tone: 'neutral', text: 'Alles, was verrät, wie er an das Licht im Turm kommen will. Ich habe euch die Lagerplätze aufgezeichnet. Fangt beim Suppentopf an, da sitzt immer jemand.', options: [['So machen wir es.']] },
    }),
    talk('talk_jorid_sands_camp', { needs: [doneFlag('sands_mirrors')], until: [doneFlag('sands_marshal'), B.keeper] }, {
      a: { tone: 'surprised', text: 'Ihr habt sein Lager gefunden? Dann stimmt meine Karte, man muss sie nur umdrehen! Ich hatte es nämlich genau auf der anderen Seite.', options: [['Kommst du mit?', 'come'], ['Wie kämpft Kasimir?', 'how']] },
      come: { tone: 'think', text: 'Nein. Ich habe überlegt, was ich ihm sagen würde, und mir fiel nichts ein. Wenn einem nach hundert Jahren nichts mehr einfällt, ist es wohl gut.', options: [['Wie kämpft er?', 'how']] },
      how: { tone: 'neutral', text: 'Er trägt gestohlenes Licht in einem Glas und schießt damit. Dreht das große Turmlicht auf ihn! Dann wird das Glas zu voll und platzt. Aber zuerst müsst ihr an zwei Wachposten vorbei.', options: [['Wir bringen dir gute Nachrichten.']] },
    }),
    talk('talk_jorid_sands_colors', { needs: [doneFlag('sands_colors')] }, {
      a: { tone: 'happy', text: 'Gelb, Türkis und Rot! Wisst ihr, wie lange ich nur Schwarz hatte? Ich habe heute Morgen eine Stunde lang nur Striche gemacht. Bunte Striche!', options: [['Was malst du als Erstes?', 'first']] },
      first: { tone: 'laugh', text: 'Den Hof, mit allen drin. Brannoc wird rot, das passt. Ihr seid gelb, weil ihr dauernd voller Sand seid. Und Türkis ist die Tür vom Archiv. Ysolde weiß es noch nicht.', options: [['Das wird ihr gefallen. Vielleicht.']] },
    }),
  ],
  veyra: [
    talk('talk_veyra_sands_lampers', { needs: [doneFlag('sands_trail')], until: [doneFlag('sands_lampers'), B.keeper] }, {
      a: { tone: 'think', text: 'Lampenmacher also. Ich habe herumgefragt: Drei von ihnen sind letzte Woche verschwunden, mitten aus ihren Zelten. Ihr Tee stand noch auf dem Tisch.', options: [['Wozu braucht Kasimir sie?', 'why']] },
      why: { tone: 'neutral', text: 'Sonnenlicht läuft aus jedem gewöhnlichen Glas wieder heraus. Nur wer bei Nesrins Schülern gelernt hat, kann Gläser schleifen, die es festhalten. Sind die fertig, kann er den Turm leer räumen.', options: [['Dann beeilen wir uns.', 'go']] },
      go: { tone: 'happy', text: 'Macht das. Ich finde heraus, wo die Käfige stehen. Und wenn ihr die drei gefunden habt, sagt ihnen, dass ich den Tee neu gekocht habe.', options: [['Das richten wir aus.']] },
    }),
    talk('talk_veyra_sands_lamps', { needs: [doneFlag('sands_marshal')], until: [doneFlag('sands_lamps'), B.keeper] }, {
      a: { tone: 'happy', text: 'Kasimir ist besiegt! Damit ist keiner mehr übrig, der die Sonne anketten will. Setzt euch einen Moment. Ich habe Kuchen, und er ist sogar von heute.', options: [['Was ist mit Nesrin?', 'nesrin']] },
      nesrin: { tone: 'think', text: 'Sie ist immer noch da oben und lässt niemanden herein. Ich kann sie verstehen. Alle, die in hundert Jahren zu ihr kamen, wollten etwas haben.', options: [['Und wenn wir ihr etwas bringen?', 'bring']] },
      bring: { tone: 'surprised', text: 'Das ist gut! In Kasimirs Lager stehen drei Lampen, die ihm nicht gehören. Bringt sie Nesrin zurück. Wer Lampen zurückbringt, kann ja kein Dieb sein. Oder?', options: [['Das muss sie doch einsehen.']] },
    }),
  ],
  ysolde: [
    talk('talk_ysolde_sands_mirrors', { needs: [doneFlag('sands_lampers')], until: [doneFlag('sands_mirrors'), B.keeper] }, {
      a: { tone: 'happy', text: 'Die Lampenmacher waren bei mir! Sie haben mir von den großen Spiegeln erzählt. Früher hat Nesrin damit nachts die ganze Karawanenstraße beleuchtet.', options: [['Können wir damit Kasimirs Lager finden?', 'camp']] },
      camp: { tone: 'think', text: 'Genau das habe ich auch gefragt! Ja, wenn die Spiegel voll sind. Dreht mit der Kurbel das Turmlicht auf sie und haltet es dort. Und passt auf, dass niemand davorsteht!', options: [['Was passiert, wenn einer voll ist?', 'full']] },
      full: { tone: 'surprised', text: 'Dann blitzt er einmal, und zwar gewaltig! Verlorene halten das nicht aus. Ihr schon, aber macht lieber die Augen zu. Ich schreibe solange auf, wie viele Sekunden es dauert.', options: [['Wir zählen für dich mit.']] },
    }),
    talk('talk_ysolde_sands_thieves', { needs: [doneFlag('sands_lamps')], until: B.keeper }, {
      a: { tone: 'surprised', text: 'Sie hat euch Diebe genannt? Ihr standet mit ihren gestohlenen Lampen vor ihrer Tür. Mitten in der Nacht. Na ja. Wenn man es so aufschreibt, klingt es wirklich nicht gut.', options: [['Und was machen wir jetzt?', 'now']] },
      now: { tone: 'think', text: 'Noch einmal hingehen. Kasimir hätte die Lampen behalten, das wird ihr irgendwann auffallen. Ihr müsst nur so lange durchhalten, bis sie darüber nachdenkt.', options: [['Und wenn sie nicht nachdenkt?', 'mirror']] },
      mirror: { tone: 'happy', text: 'An ihrem Turm stehen drei Spiegel, und mit Spiegeln kennt ihr euch jetzt aus! Dreht zwei davon auf sie, dann sieht sie nichts mehr. Und wer nichts sieht, muss zuhören.', options: [['So machen wir es, Ysolde.']] },
    }),
  ],
  maera: [
    talk('talk_maera_sands_marshal', { needs: [doneFlag('sands_marshal')], until: B.keeper }, {
      a: { tone: 'think', text: 'Heute Nacht war ein Mann bei mir, der sehr gerade stand. Er wollte wissen, wer hier den Befehl hat.', options: [['Kasimir? Was hast du gesagt?', 'said']] },
      said: { tone: 'happy', text: 'Dass hier niemand Befehle gibt und dass er sich setzen darf. Das hatte ihm wohl noch keiner erlaubt. Er hat dann bis zum Morgen geschlafen, im Sitzen.', options: [['Danke, Maera.']] },
    }),
  ],
  corvin: [
    talk('talk_corvin_sands_scarf', { needs: [doneFlag('sands_lampers')], until: B.keeper }, {
      a: { tone: 'surprised', text: 'Die Lampenmacher haben euch Kopftücher geschenkt? Geschenkt? Ich habe dreißig Stück im Lager und wollte morgen damit anfangen!', options: [['Verkauf sie doch den Händlern.', 'sell']] },
      sell: { tone: 'think', text: 'Gute Idee. „Wüstentücher, wie sie die Helden tragen.“ Darf ich das so auf das Schild schreiben? Ihr bekommt zehn Prozent. Sagen wir fünf.', options: [['Wir haben zehn gehört.']] },
    }),
  ],
};
/** Alltagszeilen, solange ein Schritt ansteht oder nachwirkt */
export const lightsandsIdle: Record<string, TalkLine[]> = {
  veyra: [
    { tone: 'neutral', text: 'Jorid hat Kasimirs alte Lagerplätze aufgezeichnet. Wählt am Portal die Wüste und dort „Kasimirs Spur“.', needs: [dueFlag('sands_trail')] },
    { tone: 'neutral', text: 'Ich weiß jetzt, wo die drei Lampenmacher eingesperrt sind. Holt sie raus, bevor Kasimir seine Gläser bekommt.', needs: [dueFlag('sands_lampers')] },
    { tone: 'neutral', text: 'Die drei großen Spiegel stehen noch, sagen die Lampenmacher. Füllt sie mit Turmlicht, dann seht ihr Kasimirs Lager.', needs: [dueFlag('sands_mirrors')] },
    { tone: 'neutral', text: 'Der Weg zu Kasimirs Lager ist frei. Er ist der letzte Hauptmann. Bringt es zu Ende, und dann kommt gesund zurück.', needs: [dueFlag('sands_marshal')] },
    { tone: 'neutral', text: 'Nesrins drei Lampen stehen noch in der Wüste herum. Bringt sie ihr zurück, dann redet sie vielleicht mit euch.', needs: [dueFlag('sands_lamps')] },
    { tone: 'happy', text: 'Am Rand der Wüste stellen die Leute euch jetzt Lampen hin. Nach jedem Abschnitt, den ihr schafft, kommt eine dazu.', needs: [doneFlag('sands_trail')], until: B.keeper },
  ],
  guest_lodge: [
    { tone: 'think', text: 'Falls ihr in der Wüste etwas Gelbes seht: Ich brauche Farben. Schwarz habe ich genug.', needs: [openFlag('sands_colors')] },
    { tone: 'happy', text: 'Das Bild vom Hof ist fast fertig. Corvin wollte, dass ich seinen Stand größer male. Er ist jetzt sehr klein.', needs: [doneFlag('sands_colors')] },
  ],
  talla: [{ tone: 'laugh', text: 'Neue Übung: Ich leuchte euch mit dem Spiegel ins Gesicht, und ihr weicht aus! Wer blinzelt, holt Wasser!', needs: [doneFlag('sands_mirrors')], until: B.keeper }],
  brannoc: [{ tone: 'neutral', text: 'Die Kurbeln in der Wüste quietschen, sagt Tarik. Nehmt das Öl hier mit. Eine Kurbel, die quietscht, tut mir weh.', needs: [doneFlag('sands_mirrors')], until: B.keeper }],
};
/** Ein Satz beim Betreten, je Auftrag einer: Er sagt, was einen erwartet, und keiner kommt zweimal. */
export const sandsArrival: Record<string, TalkLine> = {
  sands_trail: { tone: 'think', text: 'Da vorn stand ein Zelt, genau wie auf Jorids Zeichnung. Und der Strahl da brennt: Wir gehen von Stein zu Stein!' },
  sands_lampers: { tone: 'threat', text: 'Käfige auf einem Markt! Holen wir die drei heraus, bevor ihre Gläser fertig sind.' },
  sands_mirrors: { tone: 'think', text: 'Hier oben stehen die großen Spiegel. Früher haben sie nachts die ganze Straße hell gemacht.' },
  sands_marshal: { tone: 'threat', text: 'Fahnen, Zelte und irgendwo Suppe. Das ist Kasimirs Lager. Bringen wir es zu Ende!' },
  sands_lamps: { tone: 'neutral', text: 'Drei Lampen und ein Karren. Diesmal bringen wir etwas zurück, das hatte sie hier sicher noch nie.' },
  sands_nesrin: { tone: 'think', text: 'Da ist ihr Turm. Wenn der Strahl kommt, hinter den nächsten Stein! Reden können wir oben.' },
  sands_village: { tone: 'sad', text: 'Leere Häuser, und in jedem steht noch ein Teller auf dem Tisch. Machen wir hier wieder Licht.' },
  sands_polish: { tone: 'laugh', text: 'Tarik läuft schon los, mit dem Lappen vor der Nase. Wir schauen für ihn, wohin er tritt!' },
  sands_well: { tone: 'neutral', text: 'Durst haben hier alle, auch die Verlorenen. Erst das Seil, dann der Eimer, dann der Brunnen!' },
  sands_chains: { tone: 'surprised', text: 'Seht ihr das Kettenglied im Sand? Es ist größer als ein Pferd!' },
  sands_moth: { tone: 'think', text: 'Alle Lampen am Weg sind leer, und überall liegt Flügelstaub. Er war gerade erst hier.' },
  sands_traders: { tone: 'surprised', text: 'Schiffe, mitten im Sand? Und in einem davon beschwert sich jemand. Das sind unsere Händler!' },
  sands_dark: { tone: 'think', text: 'Hier unten kommt nicht einmal der Strahl hin. Dafür wird uns wenigstens nicht heiß.' },
  sands_colors: { tone: 'happy', text: 'So bunt war der Tempel einmal! In den Krügen muss noch Farbe sein.' },
  sands_polishing: { tone: 'happy', text: 'Endlich kühles Wasser! Muscheln suchen wir auch, aber erst einmal die Füße hinein.' },
  sands_handles: { tone: 'happy', text: 'Bäume! Ich hatte fast vergessen, dass es sie gibt. Brannoc will trockenes Holz, kein grünes.' },
};
