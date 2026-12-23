/** Zeilen der acht Wärter hinter den vereisten Türen: beim ersten Mal und danach. Eingehängt in ./bossLines. */
import type { WardenId } from '../../contracts/ids';
import type { BossMoment } from './regions';
export const DOOR_LINES: Record<WardenId, Record<'first' | 'again', Record<BossMoment, string[]>>> = {
  mill_warden: {
    first: { intro: ['Ich bin Gunnar, Eintreiber des Fürsten Karhaz. Aus dieser Mühle darf niemand heraus, so lautet mein Befehl!'], phase2: ['Der Boden dreht sich, und ich stehe noch! Versucht das mal!'], phase3: [], death: ['Der Fürst ist gar nicht mehr da? … Dann hätte ich längst aufschließen können.'] },
    again: { intro: ['Der Befehl gilt, bis mir einer das Gegenteil bringt!'], phase2: ['Dreht sich hier alles, oder bin ich das?'], phase3: [], death: ['Ihr könnt sie mitnehmen. Ich schreibe es auf.'] },
  },
  lodge_warden: {
    first: { intro: ['Ich bin Ulf, der Fallensteller. Die Jägerin hat zu viel gesehen, darum bleibt sie hier. Und ihr jetzt auch!'], phase2: ['Ihr kennt meine Fallen noch nicht alle!'], phase3: [], death: ['Sie hat nur gesehen, was wir getan haben. … Dafür hätte ich sie nicht einsperren dürfen.'] },
    again: { intro: ['Passt auf, wo ihr hintretet. Ich habe neue ausgelegt!'], phase2: ['Noch steht ihr? Dann lege ich eben nach!'], phase3: [], death: ['In die eigene Falle getreten. Das geschieht mir recht.'] },
  },
  archive_warden: {
    first: { intro: ['Ich bin Sigmar und lösche hier jedes Licht. Karhaz will nicht, dass jemand liest, was die Schreiber aufgeschrieben haben!'], phase2: ['Macht das Licht aus! Sonst kann man alles lesen!'], phase3: [], death: ['Hundert Jahre im Dunkeln, und ich habe es selbst nie gelesen. … Lest ihr es bitte.'] },
    again: { intro: ['Schon wieder Lampen! Weg damit!'], phase2: ['Ohne Licht findet ihr mich nicht!'], phase3: [], death: ['Lasst die Lampe ruhig an. Ich habe nichts mehr zu verstecken.'] },
  },
  belfry_warden: {
    first: { intro: ['Ich bin Torge und passe auf, dass diese Glocke still bleibt. Der Glöckner hat die Stadt gewarnt, das passiert nicht noch einmal!'], phase2: ['Dann schlage ich sie eben selbst, bis ihr euch nicht mehr rührt!'], phase3: [], death: ['Er wollte die Leute nur warnen. … Wir hätten auf die Glocke hören sollen.'] },
    again: { intro: ['Hört ihr das? Ich auch nicht, ich habe Wachs in den Ohren!'], phase2: ['Noch ein Schlag, und ihr steht still!'], phase3: [], death: ['Läutet sie ruhig. Es muss ja niemand mehr leise sein.'] },
  },
  bath_warden: {
    first: { intro: ['Ich bin Wiebke. Karhaz braucht das Eisen vom Badeofen, und die Kranken bleiben hier, damit niemand davon erzählt!'], phase2: ['Dann eben die Pumpe auf! Wollen doch sehen, wer hier kalte Füße kriegt!'], phase3: [], death: ['Sie haben nur gefroren, und ich habe ihnen den Ofen weggenommen. … Macht ihnen bitte ein Feuer.'] },
    again: { intro: ['Das Wasser ist kälter als gestern. Kommt nur herein!'], phase2: ['Alles unter Wasser! Alles!'], phase3: [], death: ['Dreht den Hahn zu. Ich habe selbst eiskalte Füße.'] },
  },
  boat_warden: {
    first: { intro: ['Ich bin Hakon, der Harpunier. Kein Boot verlässt diesen Steg, und kein Fischer dieses Haus!'], phase2: ['Das Eis trägt mich schon, solange ich nicht zu fest zuschlage!'], phase3: [], death: ['Ich habe ihre Boote zerschlagen, und dann saßen wir alle hier fest. … Helft ihnen, neue zu bauen.'] },
    again: { intro: ['Bleibt vom Eis weg, sonst hole ich euch mit der Leine!'], phase2: ['Es knackt! Aber ich bleibe stehen!'], phase3: [], death: ['Kaltes Wasser. Ich gehe lieber an Land.'] },
  },
  forge_warden: {
    first: { intro: ['Ich bin Sigrun, die Aufseherin. Zweitausend Glieder hat Karhaz bestellt, und vorher macht hier niemand Feierabend!'], phase2: ['Schneller! Alle Hämmer, los!'], phase3: [], death: ['Es fehlten nur noch zwölf Glieder. … Lasst sie weg. Es war genug.'] },
    again: { intro: ['Ihr kommt zu spät zur Arbeit!'], phase2: ['Der Takt stimmt nicht! Noch einmal von vorn!'], phase3: [], death: ['Feierabend. Sagt es den anderen auch.'] },
  },
  kiln_warden: {
    first: { intro: ['Ich bin Egil und hüte den Meiler. Karhaz braucht Holzkohle, also wird hier kein Scheit für euch verbrannt!'], phase2: ['Mehr Rauch! Dann sieht euch wenigstens keiner frieren!'], phase3: [], death: ['Neben mir lag das ganze Holz, und ich habe sie frieren lassen. … Nehmt es. Nehmt alles.'] },
    again: { intro: ['Hustet ihr schon? Das ist erst der Anfang!'], phase2: ['Der Meiler geht nicht aus, solange ich hier bin!'], phase3: [], death: ['Macht die Tür auf. Ich brauche auch mal frische Luft.'] },
  },
};
