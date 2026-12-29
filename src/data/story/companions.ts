/** Eigene Worte der Begleiter: Aldric pflichtbewusst und knapp, Ilvara weiß alles besser, Renn albert herum, Seraphe sorgt sich. */
import { UNDERCITY_READY } from '../stages';
import type { CompanionId, RegionId } from '../../contracts/ids';
import type { TalkLine } from './types';
export interface CompanionWords {
  /** beim ersten Betreten eines Gebiets */ arrival: Record<RegionId, TalkLine>;
  /** hebt einen Gefallenen auf */ rescue: TalkLine;
  /** der Spieler hat wenig Leben und noch einen Trank */ hurt: TalkLine;
  /** ein neuer Splitter ist gewonnen */ shard: TalkLine;
  /** erster Sieg in einem Gebiet, in dem es keinen Splitter gibt */ won: Partial<Record<RegionId, TalkLine>>;
  /** Kapitänin Runa hat ihr Wort gehalten */ sea: TalkLine;
}
export const COMPANION_LINES: Record<CompanionId, CompanionWords> = {
  c_guardian: {
    arrival: {
      hub: { tone: 'neutral', text: 'Da vorn am Portal steht Reesa. Sie hat uns gerettet, also hören wir uns an, was sie zu sagen hat.' },
      woods: { tone: 'neutral', text: 'Bleibt dicht bei mir. In diesem Nebel verläuft man sich nach drei Schritten.' },
      valtheris: { tone: 'think', text: 'Hier haben Ritter gewohnt. Rechnet hinter jeder Ecke mit einem, der noch kämpft.' },
      sanctum: { tone: 'neutral', text: 'Alles steht unter Wasser. Achtet darauf, wo ihr hintretet, ich gehe voran.' },
      ashlands: { tone: 'neutral', text: 'Der Boden glüht. Bleibt weg von den hellen Rissen.' },
      citadel: { tone: 'threat', text: 'Hier wird die Sonne gefangen gehalten. Ich gehe erst wieder, wenn sie frei ist.' },
      undercity: { tone: 'neutral', text: 'Hier hört uns jeder Schritt. Lauft auf Erde und Moos, dort ist es leiser.' },
      frostcrown: { tone: 'neutral', text: 'Hier friert alles fest, was stehen bleibt. Wir gehen von Feuer zu Feuer.' },
      lightsands: { tone: 'neutral', text: 'Der Strahl vom Leuchtturm verbrennt uns, wenn wir darin stehen bleiben. Wir gehen von Stein zu Stein.' },
      skychain: { tone: 'neutral', text: 'Haltet euch an den Ringen fest, wenn es rasselt. Ich passe auf, dass keiner abrutscht.' },
      mistsea: { tone: 'neutral', text: 'Rudert alle in dieselbe Richtung, dann kommen wir schneller voran. Ich halte Ausschau nach Felsen.' },
      morningland: { tone: 'happy', text: 'Endlich ein Ort, an dem es hell wird. Lockt die Verlorenen ins Licht, dort sind sie schwächer.' },
    },
    rescue: { tone: 'neutral', text: 'Ich stehe vor dir. Gleich bist du wieder auf den Beinen!' },
    hurt: { tone: 'angry', text: 'Du blutest! Hinter mich, und trink einen Trank!' },
    shard: { tone: 'triumph', text: 'Wir haben den Splitter! Gehen wir durch das Portal zurück und zeigen ihn Reesa.' },
    won: { skychain: { tone: 'neutral', text: 'Hundert Jahre auf dem Posten. Davor habe ich Respekt, auch wenn der Befehl eine Lüge war.' }, frostcrown: { tone: 'neutral', text: 'Edda hat jetzt Ruhe. Tragen wir die Laterne nach Hause, bevor uns wieder kalt wird.' }, lightsands: { tone: 'happy', text: 'Nesrin vertraut uns. Bringen wir den Funken sicher zu Reesa.' }, morningland: { tone: 'happy', text: 'Seht nur, das ganze Tal ist hell! Davon müssen wir Reesa erzählen.' } },
    sea: { tone: 'triumph', text: UNDERCITY_READY ? 'Runa hat ihr Wort gehalten, bis zuletzt. Nehmen wir den Schlüssel mit und fahren heim.' : 'Runa hat ihr Wort gehalten, bis zuletzt. Jetzt bringen wir ihre Leute heim.' },
  },
  c_arcanist: {
    arrival: {
      hub: { tone: 'neutral', text: 'Die Frau am Portal heißt Reesa und hat uns gerettet. Fragen wir sie, wo wir hier sind. Ich habe viele Fragen.' },
      woods: { tone: 'think', text: 'Seht ihr, wie die Ranken hinter uns zuwachsen? Jemand will nicht, dass wir den Wald verlassen.' },
      valtheris: { tone: 'think', text: 'Eine ganze Königsstadt, und niemand ist mehr da. Suchen wir das Königstor, dort muss der Wächter stehen.' },
      sanctum: { tone: 'happy', text: 'So viel Wasser! Blitze treffen nasse Gegner besonders hart, falls das jemand noch nicht weiß.' },
      ashlands: { tone: 'surprised', text: 'Karhaz hat die Sonne so nah herangezogen, dass alles verbrannt ist. Das hätte ich ihm vorher sagen können.' },
      citadel: { tone: 'think', text: 'Die Kette hält die Sonne fest. Also zerschlagen wir die Kette, das ist einfach nur logisch.' },
      undercity: { tone: 'think', text: 'Diese Leute sind blind. Läutet eine Glocke, dann laufen sie alle dorthin.' },
      frostcrown: { tone: 'think', text: 'Diese Burg gehörte Karhaz. Zündet die Feuerschalen an! Wer warm ist, schlägt auch härter zu.' },
      lightsands: { tone: 'think', text: 'Seht ihr die Kurbeln? Damit lenkt man das Turmlicht. Verlorene sehen darin nichts mehr und halten weniger aus.' },
      skychain: { tone: 'think', text: 'Die Kette zieht sich alle paar Sekunden zusammen. Wer dann einen Haltering in der Nähe hat, steht sicher.' },
      mistsea: { tone: 'think', text: 'Ebbe und Flut wechseln hier schnell. Bei Ebbe kommen wir zu Fuß über die Sandbänke, bei Flut fährt das Boot darüber.' },
      morningland: { tone: 'think', text: 'Wer im Licht steht, wird langsam geheilt. Die Verlorenen dagegen werden darin müde. Also öffnen wir jeden Laden.' },
    },
    rescue: { tone: 'angry', text: 'Halt still, ich helfe dir auf. Und beim nächsten Mal weichst du aus!' },
    hurt: { tone: 'surprised', text: 'Du hast kaum noch Leben! Dafür trägst du doch Tränke bei dir!' },
    shard: { tone: 'triumph', text: 'Der Splitter gehört uns! Bringen wir ihn zu Reesa, sie weiß, wohin wir als Nächstes müssen.' },
    won: { skychain: { tone: 'think', text: 'Die Sonne konnte nie herunterfallen, das lässt sich ausrechnen. Aber das sage ich ihm lieber morgen.' }, frostcrown: { tone: 'think', text: 'In Linns Laterne brennt hundert Jahre altes Feuer! Die müssen wir Ysolde im Archiv zeigen.' }, lightsands: { tone: 'think', text: 'Echtes Sonnenlicht, hundert Jahre alt! Den Funken muss Reesa sehen. Ysolde natürlich auch.' }, morningland: { tone: 'think', text: 'Albrecht hat zugegeben, was er getan hat. Darum kann er jetzt in der Sonne sitzen. Erzählen wir Reesa davon.' } },
    sea: { tone: 'think', text: UNDERCITY_READY ? 'Ein Schlüssel mit dem Wappen von Valtheris! Danach frage ich Reesa, sobald wir zurück sind.' : 'Hundert Jahre lang hat sie ein Versprechen gehalten. Das muss unbedingt jemand aufschreiben.' },
  },
  c_hunter: {
    arrival: {
      hub: { tone: 'happy', text: 'Siehst du die Frau mit der Laterne am Portal? Das ist Reesa, die hat uns gerettet. Komm, wir sagen Danke!' },
      woods: { tone: 'think', text: 'Ich bin Jäger, ich mag Wälder. Aber in dem hier singt kein einziger Vogel.' },
      valtheris: { tone: 'laugh', text: 'So eine große Stadt, und kein einziges Gasthaus hat offen!' },
      sanctum: { tone: 'sad', text: 'Nasse Füße. Ich hasse nasse Füße.' },
      ashlands: { tone: 'laugh', text: 'Endlich trockene Füße! Nur dass sie jetzt brennen.' },
      citadel: { tone: 'surprised', text: 'Da oben hängt sie, die Sonne, ganz schwarz und in Ketten. Los, die holen wir uns zurück!' },
      undercity: { tone: 'laugh', text: 'Pst! Wer am lautesten ist, trägt heute Abend das Gepäck.' },
      frostcrown: { tone: 'laugh', text: 'Meine Suppe ist schon gefroren! Zünden wir bitte die nächste Feuerschale an?' },
      lightsands: { tone: 'laugh', text: 'Überall Sand! Ich habe ihn schon in den Stiefeln, und gleich bestimmt auch im Brot.' },
      skychain: { tone: 'laugh', text: 'Ich schaue nicht nach unten. Ich schaue nach vorn, da gibt es am Rastplatz etwas zu essen!' },
      mistsea: { tone: 'laugh', text: 'Ein Boot! Ich kann nicht schwimmen, aber ich kann sehr laut rufen. Hoffentlich gibt es drüben Fisch.' },
      morningland: { tone: 'laugh', text: 'Riecht ihr das? Heu und Äpfel! Wir reißen die Tücher herunter, und dann frühstücken wir.' },
    },
    rescue: { tone: 'happy', text: 'Liegen bleiben gilt nicht! Komm, ich zieh dich hoch!' },
    hurt: { tone: 'surprised', text: 'He, du siehst übel aus! Trink schnell was!' },
    shard: { tone: 'triumph', text: 'Splitter eingesackt! Ab nach Hause zu Reesa, und dann gibt es hoffentlich etwas zu essen!' },
    won: { skychain: { tone: 'laugh', text: 'Er hat „Feierabend“ gesagt! Das ist das zweitschönste Wort der Welt, gleich nach „Abendessen“.' }, frostcrown: { tone: 'happy', text: 'Seht mal, es hört auf zu schneien! Kommt, zu Hause gibt es heiße Suppe.' }, lightsands: { tone: 'happy', text: 'Ein Funken Sonne für unterwegs! Ab nach Hause zu Reesa, bevor ich mir die Finger verbrenne!' }, morningland: { tone: 'laugh', text: 'Alle Fenster auf, die Sonne scheint, und ich habe Hunger! Ab nach Hause zu Reesa!' } },
    sea: { tone: 'happy', text: 'Hundert Jahre Nebel, und wir pusten ihn einfach weg! Kommt, die sollen das drüben hören!' },
  },
  c_healer: {
    arrival: {
      hub: { tone: 'happy', text: 'Zum Glück bist du wieder wach. Die Frau am Portal ist Reesa, sie hat uns gerettet. Geh ruhig zu ihr.' },
      woods: { tone: 'think', text: 'Sag mir sofort, wenn dir etwas wehtut. In diesem Nebel sehe ich es vielleicht nicht.' },
      valtheris: { tone: 'sad', text: 'Hier haben einmal so viele Menschen gewohnt. Jetzt laufen manche von ihnen als Verlorene herum.' },
      sanctum: { tone: 'sad', text: 'Früher kamen die Leute zum Beten hierher. Dann hat Karhaz alles überfluten lassen.' },
      ashlands: { tone: 'neutral', text: 'Sag Bescheid, wenn dir schwindlig wird. Mit so einer Hitze ist nicht zu spaßen.' },
      citadel: { tone: 'sad', text: 'Im Herzen der Eclipse stecken zwei Menschen, die das nie wollten. Wir holen sie da heraus.' },
      undercity: { tone: 'sad', text: 'Hier unten hat man Familien eingesperrt und vergessen. Seid leise, sie schlafen schlecht.' },
      frostcrown: { tone: 'sad', text: 'Hier oben ist die kleine Linn erfroren. Bleibt nah am Feuer, ihr alle!' },
      lightsands: { tone: 'neutral', text: 'Wenn euch heiß wird, stellt euch in den Schatten. Dort kühlt ihr in ein paar Sekunden ab.' },
      skychain: { tone: 'sad', text: 'Hier oben arbeiten noch immer Leute, und keiner hat ihnen gesagt, dass sie aufhören dürfen.' },
      mistsea: { tone: 'sad', text: 'Auf diesen Inseln warten Menschen seit hundert Jahren auf ein Zeichen. Zünden wir ihnen die Signalfeuer an!' },
      morningland: { tone: 'happy', text: 'Schau, die Verlorenen legen sich im Licht einfach hin und schlafen. So sollte es überall sein.' },
    },
    rescue: { tone: 'sad', text: 'Ganz ruhig, ich bin bei dir. Gleich geht es wieder.' },
    hurt: { tone: 'surprised', text: 'Du bist schwer verletzt! Geh zurück und nimm einen Trank!' },
    shard: { tone: 'happy', text: 'Wir haben den Splitter, und alle leben noch! Gehen wir nach Hause und zeigen ihn Reesa.' },
    won: { skychain: { tone: 'happy', text: 'Die beiden haben hundert Jahre lang alle beschützt. Jetzt dürfen sie sich endlich ausruhen.' }, frostcrown: { tone: 'sad', text: 'Hundert Jahre hat sie auf Linn aufgepasst. Kommt, wir bringen die Laterne nach Hause.' }, lightsands: { tone: 'happy', text: 'Nesrin ist nicht mehr allein, und wir sind alle noch da. Bringen wir Reesa den Funken!' }, morningland: { tone: 'happy', text: 'Hört ihr das? Die Vögel singen wieder! Reesa freut sich bestimmt, wenn wir ihr davon erzählen.' } },
    sea: { tone: 'happy', text: 'Jetzt können sie alle nach Hause. Kommt, wir erzählen es Reesa.' },
  },
};
