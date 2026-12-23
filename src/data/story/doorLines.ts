/** Zeilen der acht Wärter hinter den vereisten Türen: beim ersten Mal und danach. Eingehängt in ./bossLines. */
import type { WardenId } from '../../contracts/ids';
import type { BossLine, BossMoments } from './bossLines';
import type { Tone } from '../../contracts/sim';
const l = (tone: Tone, text: string): BossLine => ({ text, tone });
export const DOOR_LINES: Record<WardenId, { first: BossMoments; again: BossMoments }> = {
  mill_warden: {
    first: { intro: [l('threat', 'Ich bin Gunnar, Eintreiber des Fürsten Karhaz. Aus dieser Mühle darf niemand heraus, so lautet mein Befehl!')], phase2: [l('angry', 'Der Boden dreht sich, und ich stehe noch! Versucht das mal!')], phase3: [], death: [l('sad', 'Der Fürst ist gar nicht mehr da? … Dann hätte ich längst aufschließen können.')] },
    again: { intro: [l('threat', 'Der Befehl gilt, bis mir einer das Gegenteil bringt!')], phase2: [l('angry', 'Dreht sich hier alles, oder bin ich das?')], phase3: [], death: [l('happy', 'Ihr könnt sie mitnehmen. Ich schreibe es auf.')] },
  },
  lodge_warden: {
    first: { intro: [l('threat', 'Ich bin Ulf, der Fallensteller. Die Jägerin hat zu viel gesehen, darum bleibt sie hier. Und ihr jetzt auch!')], phase2: [l('angry', 'Ihr kennt meine Fallen noch nicht alle!')], phase3: [], death: [l('sad', 'Sie hat nur gesehen, was wir getan haben. … Dafür hätte ich sie nicht einsperren dürfen.')] },
    again: { intro: [l('threat', 'Passt auf, wo ihr hintretet. Ich habe neue ausgelegt!')], phase2: [l('angry', 'Noch steht ihr? Dann lege ich eben nach!')], phase3: [], death: [l('happy', 'In die eigene Falle getreten. Das geschieht mir recht.')] },
  },
  archive_warden: {
    first: { intro: [l('threat', 'Ich bin Sigmar und lösche hier jedes Licht. Karhaz will nicht, dass jemand liest, was die Schreiber aufgeschrieben haben!')], phase2: [l('angry', 'Macht das Licht aus! Sonst kann man alles lesen!')], phase3: [], death: [l('sad', 'Hundert Jahre im Dunkeln, und ich habe es selbst nie gelesen. … Lest ihr es bitte.')] },
    again: { intro: [l('threat', 'Schon wieder Lampen! Weg damit!')], phase2: [l('angry', 'Ohne Licht findet ihr mich nicht!')], phase3: [], death: [l('happy', 'Lasst die Lampe ruhig an. Ich habe nichts mehr zu verstecken.')] },
  },
  belfry_warden: {
    first: { intro: [l('threat', 'Ich bin Torge und passe auf, dass diese Glocke still bleibt. Der Glöckner hat die Stadt gewarnt, das passiert nicht noch einmal!')], phase2: [l('angry', 'Dann schlage ich sie eben selbst, bis ihr euch nicht mehr rührt!')], phase3: [], death: [l('sad', 'Er wollte die Leute nur warnen. … Wir hätten auf die Glocke hören sollen.')] },
    again: { intro: [l('threat', 'Hört ihr das? Ich auch nicht, ich habe Wachs in den Ohren!')], phase2: [l('angry', 'Noch ein Schlag, und ihr steht still!')], phase3: [], death: [l('happy', 'Läutet sie ruhig. Es muss ja niemand mehr leise sein.')] },
  },
  bath_warden: {
    first: { intro: [l('threat', 'Ich bin Wiebke. Karhaz braucht das Eisen vom Badeofen, und die Kranken bleiben hier, damit niemand davon erzählt!')], phase2: [l('angry', 'Dann eben die Pumpe auf! Wollen doch sehen, wer hier kalte Füße kriegt!')], phase3: [], death: [l('sad', 'Sie haben nur gefroren, und ich habe ihnen den Ofen weggenommen. … Macht ihnen bitte ein Feuer.')] },
    again: { intro: [l('threat', 'Das Wasser ist kälter als gestern. Kommt nur herein!')], phase2: [l('angry', 'Alles unter Wasser! Alles!')], phase3: [], death: [l('happy', 'Dreht den Hahn zu. Ich habe selbst eiskalte Füße.')] },
  },
  boat_warden: {
    first: { intro: [l('threat', 'Ich bin Hakon, der Harpunier. Kein Boot verlässt diesen Steg, und kein Fischer dieses Haus!')], phase2: [l('angry', 'Das Eis trägt mich schon, solange ich nicht zu fest zuschlage!')], phase3: [], death: [l('sad', 'Ich habe ihre Boote zerschlagen, und dann saßen wir alle hier fest. … Helft ihnen, neue zu bauen.')] },
    again: { intro: [l('threat', 'Bleibt vom Eis weg, sonst hole ich euch mit der Leine!')], phase2: [l('angry', 'Es knackt! Aber ich bleibe stehen!')], phase3: [], death: [l('happy', 'Kaltes Wasser. Ich gehe lieber an Land.')] },
  },
  forge_warden: {
    first: { intro: [l('threat', 'Ich bin Sigrun, die Aufseherin. Zweitausend Glieder hat Karhaz bestellt, und vorher macht hier niemand Feierabend!')], phase2: [l('angry', 'Schneller! Alle Hämmer, los!')], phase3: [], death: [l('sad', 'Es fehlten nur noch zwölf Glieder. … Lasst sie weg. Es war genug.')] },
    again: { intro: [l('threat', 'Ihr kommt zu spät zur Arbeit!')], phase2: [l('angry', 'Der Takt stimmt nicht! Noch einmal von vorn!')], phase3: [], death: [l('happy', 'Feierabend. Sagt es den anderen auch.')] },
  },
  kiln_warden: {
    first: { intro: [l('threat', 'Ich bin Egil und hüte den Meiler. Karhaz braucht Holzkohle, also wird hier kein Scheit für euch verbrannt!')], phase2: [l('angry', 'Mehr Rauch! Dann sieht euch wenigstens keiner frieren!')], phase3: [], death: [l('sad', 'Neben mir lag das ganze Holz, und ich habe sie frieren lassen. … Nehmt es. Nehmt alles.')] },
    again: { intro: [l('threat', 'Hustet ihr schon? Das ist erst der Anfang!')], phase2: [l('angry', 'Der Meiler geht nicht aus, solange ich hier bin!')], phase3: [], death: [l('happy', 'Macht die Tür auf. Ich brauche auch mal frische Luft.')] },
  },
};
