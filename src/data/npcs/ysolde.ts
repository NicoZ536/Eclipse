/** Ysolde, Archivarin: genau, neugierig, redet schnell. Gibt vor jedem Gebiet einen brauchbaren Rat zum Kampf. Wunsch: ihr Buch zu Ende schreiben. */
import { BOSS_FLAG as B, talk, type NpcDef } from '../story/types';
export const ysolde: NpcDef = {
  id: 'ysolde', name: 'Ysolde', role: 'Archivarin', bye: 'Danke, Ysolde.',
  talks: [
    talk('talk_ysolde_start', {}, {
      a: { tone: 'happy', text: 'Ihr seid die Neuen, sehr gut, ich habe tausend Fragen! Aber erst ich: Ysolde, Archivarin. Ich sammle alles, was man über die Sonne und die Bosse weiß.', options: [['Wofür sammelst du das?', 'book'], ['Was weißt du über den Hohlen Hirsch?', 'stag']] },
      book: { tone: 'happy', text: 'Für ein Buch! Es soll erklären, wie die Sonne verschwunden ist und wie sie zurückkam. Der zweite Teil fehlt noch, den müsst ihr erst erleben.', options: [['Was weißt du über den Hohlen Hirsch?', 'stag']] },
      stag: {
        tone: 'think', text: 'Er rennt immer geradeaus! Stellt euch an den Rand der Lichtung und springt im letzten Moment zur Seite. Dann prallt er dagegen, ist benommen, und ihr könnt zuschlagen.',
        alt: [[B.stag, 'Inzwischen wisst ihr mehr als ich, ihr habt ihn ja besiegt! In meinem Buch steht: Er rennt immer geradeaus, prallt am Rand der Lichtung ab und ist dann benommen.', 'laugh']],
        options: [['Gut zu wissen.']],
      },
    }),
    talk('talk_ysolde_guardian', { needs: [B.stag], until: B.guardian }, {
      a: { tone: 'happy', text: 'Ihr habt den Hirsch besiegt, ich habe schon drei Seiten darüber geschrieben! Als Nächstes kommt Valtheris, richtig? Da habe ich etwas für euch.', options: [['Wer ist der Gefallene Wächter?', 'who'], ['Wie besiegen wir den Wächter?', 'how']] },
      who: { tone: 'neutral', text: 'Der Hauptmann der Stadt! Er hat dem König geschworen, den Splitter zu bewachen. Dann ist er im Kampf gestorben und hat als Toter einfach weitergemacht.', options: [['Und wie besiegen wir ihn?', 'how']] },
      how: { tone: 'think', text: 'Wenn er fast besiegt ist, geht er in die Mitte, und zwei Siegel leuchten auf. Teilt euch auf und haltet beide Siegel. Dann kann er sich ein paar Sekunden lang nicht wehren.', options: [['Das merken wir uns.']] },
    }),
    talk('talk_ysolde_oracle', { needs: [B.guardian], until: B.oracle }, {
      a: { tone: 'happy', text: 'Ihr geht ins Versunkene Heiligtum! Da will ich seit zwanzig Jahren hin. Leider kann ich nicht schwimmen.', options: [['Wer ist das Orakel?', 'who'], ['Wie besiegen wir das Orakel?', 'how']] },
      who: { tone: 'sad', text: 'Eine Frau, die im Wasser die Zukunft sehen konnte. Sie hat alle vor Karhaz gewarnt, und alle haben sie ausgelacht. Dann hat er das Heiligtum überfluten lassen, und sie ist ertrunken.', options: [['Und wie besiegen wir sie?', 'how']] },
      how: { tone: 'think', text: 'Ihre Flutwellen haben immer eine Lücke, stellt euch genau dorthin! Steigt das Wasser, dann lauft in eine Luftblase. Und wenn sie Spiegelbilder ruft: Nur die echte weint.', options: [['Lücke, Luftblase, Tränen. Verstanden.']] },
    }),
    talk('talk_ysolde_tyrant', { needs: [B.oracle], until: B.tyrant }, {
      a: { tone: 'surprised', text: 'Karhaz lebt noch! Ich muss das ganze dritte Kapitel neu schreiben! Entschuldigung. Ihr wollt sicher wissen, wie er kämpft.', options: [['Ja, wie besiegen wir ihn?', 'how'], ['Warum hat er die Sonne angekettet?', 'why']] },
      why: { tone: 'sad', text: 'Wegen seiner Tochter Linn. Sie ist mit sechs Jahren im Winter erfroren. Danach wollte er, dass es nie wieder kalt wird, und hat die Sonne zu sich geholt.', options: [['Und wie besiegen wir ihn?', 'how']] },
      how: { tone: 'think', text: 'Er springt zu seinem Amboss und macht sich einen glühenden Schild. Zerschlagt den, bevor er fertig geschmiedet hat! Und verfolgt euch ein Riss im Boden, dann lauft im Zickzack.', options: [['Das merken wir uns.']] },
    }),
    talk('talk_ysolde_heart', { needs: [B.tyrant], until: B.heart }, {
      a: { tone: 'think', text: 'Über das Herz der Eclipse steht in keinem einzigen Buch etwas. Es war ja noch nie jemand dort! Aber ich habe Brannocs Baupläne der Kette gelesen.', options: [['Was hast du herausgefunden?', 'how']] },
      how: { tone: 'neutral', text: 'Zweierlei! Wird es dunkel, dann bleibt im Licht, sonst verliert ihr Leben. Und wenn zwei Siegel erscheinen, haltet beide fest, damit lockert ihr die Kette.', options: [['Und wenn wir es schaffen?', 'end']] },
      end: { tone: 'laugh', text: 'Dann bekommt mein Buch endlich ein letztes Kapitel! Ach so, und wir haben wieder eine Sonne. Das wäre natürlich auch schön.', options: [['Wir geben unser Bestes.']] },
    }),
    talk('talk_ysolde_after_heart', { needs: [B.heart] }, {
      a: { tone: 'triumph', text: 'Mein Buch ist fertig! Hundert Jahre Dunkelheit auf vierhundert Seiten! Wollt ihr den letzten Satz hören?', options: [['Ja, gern!', 'line'], ['Kommen wir darin vor?', 'you']] },
      line: { tone: 'happy', text: '„Und dann ging die Sonne auf.“ Mehr nicht. An dem Satz habe ich drei Tage gearbeitet.', options: [['Er ist genau richtig.']] },
      you: { tone: 'laugh', text: 'Auf jeder zweiten Seite! Und der letzte Satz heißt: „Und dann ging die Sonne auf.“ Das wart ja auch ihr.', options: [['Er ist genau richtig.']] },
    }),
    talk('talk_ysolde_long_days', { needs: [B.heart], later: 'talk_ysolde_after_heart' }, {
      a: { tone: 'surprised', text: 'Mein Buch ist fertig, und jetzt kommen nachts die Bosse zurück! Wisst ihr, was das bedeutet? Ich brauche einen zweiten Band!', options: [['Was steht im zweiten Band?', 'second']] },
      second: { tone: 'happy', text: 'Wie viel länger die Tage durch jeden eurer Siege werden! Ich messe mit der Sanduhr nach. Gestern waren es elf Minuten.', options: [['Dann sorgen wir für mehr.']] },
    }),
    talk('talk_ysolde_oathstone', { needs: ['event_oathstone'] }, {
      a: { tone: 'happy', text: 'Ihr habt am Schwurstein von Valtheris etwas geschworen? Und? Habt ihr euer Wort gehalten? Ich muss das aufschreiben!', options: [['Ja, haben wir.', 'kept'], ['Schreib lieber nichts auf.', 'broken']] },
      kept: { tone: 'happy', text: 'Wunderbar! An diesem Stein hat auch der Gefallene Wächter geschworen. Und ihr wisst ja, wie genau er es damit genommen hat.', options: [['Etwas zu genau.']] },
      broken: { tone: 'laugh', text: 'Dann schreibe ich: „Sie haben es versucht.“ Das ist nicht gelogen und klingt trotzdem gut.', options: [['Danke, Ysolde.']] },
    }),
  ],
  idle: [
    { tone: 'think', text: 'Lockt den Hohlen Hirsch an den Rand der Lichtung! Rennt er dagegen, ist er kurz benommen.', until: B.stag },
    { tone: 'think', text: 'Denkt beim Gefallenen Wächter an die zwei Siegel! Haltet beide, dann ist er wehrlos.', needs: [B.stag], until: B.guardian },
    { tone: 'think', text: 'Beim Orakel gilt: Stellt euch in die Lücke der Welle. Und nur die echte weint!', needs: [B.guardian], until: B.oracle },
    { tone: 'think', text: 'Karhaz’ glühender Schild muss weg, bevor er am Amboss fertig ist!', needs: [B.oracle], until: B.tyrant },
    { tone: 'think', text: 'Beim Herzen der Eclipse bleibt ihr im Licht, sobald es dunkel wird!', needs: [B.tyrant], until: B.heart },
    { tone: 'happy', text: 'Trefft nasse Gegner mit einem Blitz! Das gibt einen Donnerschlag, der auch alle daneben erwischt.' },
    { tone: 'happy', text: 'Friert einen Gegner ein und schlagt dann schwer zu. Er zerspringt! Ich habe es dreimal nachgeprüft.' },
    { tone: 'neutral', text: 'Bringt mir jede Seite mit, die ihr unterwegs findet. Im Archiv könnt ihr alles noch einmal nachlesen.' },
    { tone: 'laugh', text: 'Habt ihr kurz Zeit? Ich hätte da nur vierzig kleine Fragen.' },
  ],
};
