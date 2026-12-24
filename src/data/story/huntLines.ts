/** Zeilen der elf Hauptleute: beim ersten Mal und danach. `phase2` fällt kurz vor der Flucht. Eingehängt in ./bossLines. */
import type { CaptainId } from '../../contracts/ids';
import type { BossLine, BossMoments } from './bossLines';
import type { Tone } from '../../contracts/sim';
const l = (tone: Tone, text: string): BossLine => ({ text, tone });
const set = (first: [Tone, string][], again: [Tone, string][]): { first: BossMoments; again: BossMoments } => { const of = (a: [Tone, string][]): BossMoments => ({ intro: [l(...a[0]!)], phase2: [l(...a[1]!)], phase3: [], death: [l(...a[2]!)] }); return { first: of(first), again: of(again) }; };
export const HUNT_LINES: Record<CaptainId, { first: BossMoments; again: BossMoments }> = {
  cap_houndmaster: set(
    [['threat', 'Ich bin Rurik, der Hundeführer von Karhaz. Meine Hunde haben euch schon lange gerochen. Und das Glied bekommt keiner!'], ['surprised', 'Die beißen ja zurück! Rückzug, meine Lieben!'], ['sad', 'Lasst die Hunde laufen, bitte. … Sie haben nur getan, was ich gesagt habe.']],
    [['threat', 'Meine Hunde erinnern sich an euch!'], ['angry', 'Hierher, alle! Wir gehen!'], ['happy', 'Gebt dem Kleinsten zuerst zu fressen. Er traut sich sonst nicht.']]),
  cap_banner: set(
    [['threat', 'Ich bin Gerlind! Wo diese Fahne steht, gehört das Land Karhaz, und mein Kettenglied steckt ganz oben auf der Spitze!'], ['angry', 'Die Fahne darf nicht fallen! Ich bringe sie weg!'], ['sad', 'Hundert Jahre habe ich sie hochgehalten, und es hat nicht einmal jemand hingeschaut. … Sie war ganz schön schwer.']],
    [['threat', 'Seht her! Die Fahne steht wieder!'], ['angry', 'Nicht anfassen! Die ist geflickt!'], ['happy', 'Macht Decken daraus. Der Stoff ist gut.']]),
  cap_shield: set(
    [['threat', 'Ich bin Baldur. Dieser Schild war das Stadttor von Valtheris. Daran kommt ihr nicht vorbei, und an mein Kettenglied auch nicht!'], ['surprised', 'Von hinten? Das gehört sich nicht! Ich suche mir eine Wand!'], ['sad', 'Ich habe das Tor aufgebrochen, das alle beschützt hat. … Hängt es bitte wieder ein.']],
    [['threat', 'Klopft ruhig an. Es macht keiner auf!'], ['angry', 'Ihr und eure Tricks! Ich gehe!'], ['happy', 'Endlich darf ich das Ding absetzen.']]),
  cap_drummer: set(
    [['threat', 'Ich bin Tjark! Zu meinem Takt haben zweitausend Leute die Kette gezogen. Jetzt seid ihr dran, und eins, und zwei!'], ['surprised', 'Ihr bringt mich aus dem Takt! Ich übe woanders weiter!'], ['sad', 'So still ist es, wenn keiner trommelt. … Ich hätte viel früher aufhören sollen.']],
    [['threat', 'Diesmal spiele ich schneller!'], ['angry', 'Falsch! Alles falsch! Ich gehe!'], ['happy', 'Behaltet die Trommel. Für ein Fest vielleicht.']]),
  cap_ferryman: set(
    [['threat', 'Ich bin Imke, die Flößerin. Ich habe jedes Glied dieser Kette über das Wasser gebracht. Eins gehört mir, und das ist jetzt mein Anker!'], ['angry', 'Zu viele Leute auf meinem Floß! Ich lege ab!'], ['sad', 'Drei Boote habe ich überfahren, weil ich nicht warten wollte. … Peer soll wissen, dass es mir leidtut.']],
    [['threat', 'Wer im Weg steht, wird überfahren!'], ['angry', 'Leinen los! Ich verschwinde!'], ['happy', 'Das Wasser ist ruhig heute. Ich bleibe hier.']]),
  cap_surgeon: set(
    [['threat', 'Doktor Veit, sehr erfreut. Ich habe Karhaz’ Arbeiter wach gehalten. Ihr seht müde aus, möchtet ihr etwas dagegen?'], ['surprised', 'Oh, das blutet. Einen Moment, ich muss mich kurz selbst behandeln!'], ['sad', 'Sie haben um Schlaf gebeten, und ich habe ihnen mehr Medizin gegeben. … Jetzt darf ich wohl schlafen.']],
    [['threat', 'Der Nächste, bitte!'], ['angry', 'Die Sprechstunde ist beendet!'], ['happy', 'Mein Rat als Arzt: Geht früh ins Bett.']]),
  cap_powder: set(
    [['threat', 'Ich bin Alma, ich sprenge Berge! Für Karhaz’ Straße habe ich einen ganzen weggemacht. Haltet euch die Ohren zu!'], ['surprised', 'Das war mein letztes Fass! Nein, warte, dort hinten sind noch welche!'], ['sad', 'Unter dem Berg lag ein Dorf. Ich habe es gewusst und trotzdem gezündet. … Baut dort wieder etwas hin.']],
    [['threat', 'Vorsicht, frisch gefüllt!'], ['angry', 'Dann sprenge ich mich eben hier heraus!'], ['happy', 'Hört ihr das? Nichts! Herrlich.']]),
  cap_chainer: set(
    [['threat', 'Ich bin Bodo. Ich habe vorn an der Kette gezogen, ganz allein für zehn. Dieses Glied habe ich mir verdient!'], ['hurt', 'Aua! Ich gehe jetzt. Und die Kette nehme ich mit!'], ['sad', 'Karhaz hat gesagt, danach muss ich nie wieder arbeiten. … Das hat ja sogar gestimmt.']],
    [['threat', 'Euch binde ich jetzt zusammen!'], ['angry', 'Das ist mir zu anstrengend! Ich gehe!'], ['happy', 'Leicht sind meine Arme. Ganz leicht.']]),
  cap_watcher: set(
    [['threat', 'Selma, Turmwache. Ich beobachte euch schon seit dem Tor. Niemand kommt an die Kette, und niemand bekommt mein Glied!'], ['angry', 'Zu nah! Ihr seid viel zu nah! Ich brauche Abstand!'], ['sad', 'Von oben sahen alle so klein aus, da fiel mir das Schießen leicht. … Von hier unten nicht.']],
    [['threat', 'Ich sehe euch, noch bevor ihr mich seht!'], ['angry', 'Ich wechsle den Turm!'], ['happy', 'Schaut einmal durch mein Fernrohr. Es ist wirklich schön hier.']]),
  cap_twins: set(
    [['threat', 'Hanno, angenehm. Ich habe ganz Valtheris erzählt, die Kette sei für eine Brücke. Welcher von uns lügt euch wohl gerade an?'], ['surprised', 'Ihr habt den Richtigen getroffen? Unverschämt! Wir gehen!'], ['sad', 'Ich habe so vielen etwas vorgespielt, dass ich mein Gesicht nicht mehr kannte. … Das hier ist meins.']],
    [['threat', 'Ich bin der Echte! Nein, ich!'], ['angry', 'Schon wieder erkannt! Das liegt am Hut!'], ['happy', 'Diesmal sage ich die Wahrheit: Gut gekämpft.']]),
  cap_quarter: set(
    [['threat', 'Ich bin Ottmar und verwalte die Vorräte. Es ist nichts da! Kein Holz, kein Pelz und schon gar kein Kettenglied!'], ['surprised', 'Mein Pelz! Der war teuer! Ich habe zum Glück noch welche!'], ['sad', 'Die Kammer war voll, und ich habe allen gesagt, sie sei leer. … Nehmt es. Es reicht für alle.']],
    [['threat', 'Es ist immer noch nichts da!'], ['angry', 'Finger weg! Das ist abgezählt!'], ['happy', 'Mir ist zum ersten Mal kalt. Jetzt weiß ich, wie das war.']]),
};
