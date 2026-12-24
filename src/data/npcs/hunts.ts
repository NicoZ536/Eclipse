/** Gespräche rund ums Jagdbrett: Jorid zeichnet die Hauptleute, Brannoc schmilzt ihre Kettenglieder ein. Wird in ./index an die Figuren gehängt. */
import { HUNTS_READY, LIGHT_READY } from '../stages';
import { talk, type NpcDef, type TalkDef, type TalkLine } from '../story/types';

const HUNT: Record<string, { talks: TalkDef[]; idle: TalkLine[] }> = {
  guest_lodge: {
    talks: [
      talk('talk_jorid_board', { needs: ['talk_guest_lodge'] }, {
        a: { tone: 'happy', text: 'Die ersten Zeichnungen sind fertig! Ich habe sie an das Brett neben der Schmiede gehängt. Es sind Hauptleute von Karhaz, und Reesas Boten haben sie gesehen. Sie leben noch!', options: [['Nach hundert Jahren?', 'link'], ['Und was machen wir mit ihnen?', 'hunt']] },
        link: { tone: 'think', text: 'Ja, durch ihr Kettenglied. In jedem steckt noch ein wenig Sonne, deshalb können sie nicht sterben. Nehmt ihr ihnen das Glied weg, ist es vorbei.', options: [['Wie finden wir sie?', 'hunt']] },
        hunt: { tone: 'neutral', text: 'Wählt am Brett einen aus und reist in sein Gebiet. Dort lest ihr zwei Spuren, dann kennt ihr sein Lager. Er wird fliehen, wenn es eng wird. Lauft ihm nach!', options: [['Wir bringen dir die Glieder.', 'smith']] },
        smith: { tone: 'neutral', text: 'Bringt sie Brannoc, der schmilzt sie ein. Am Brett hängen auch Aufträge von den anderen hier. Eine Jagd und einen Auftrag schafft ihr zugleich.', options: [['Dann sehen wir uns das Brett an.']] },
      }),
      talk('talk_jorid_more', { needs: ['links_3', 'talk_jorid_board'] }, {
        a: { tone: 'happy', text: 'Drei Glieder! Ich habe weitergezeichnet. Vier neue Gesichter hängen am Brett, und diese Nasen sind mir richtig gut gelungen.', options: [['Wer ist dabei?', 'who']] },
        who: { tone: 'angry', text: 'Tjark, der den Takt geschlagen hat, Imke mit ihrem Floß, Bodo mit den Ketten und Selma von der Turmwache. Selma hat auf jeden geschossen, der zu nah kam.', options: [['Wir kümmern uns darum.']] },
      }),
      talk('talk_jorid_last', { needs: ['links_6', 'talk_jorid_more'] }, {
        a: { tone: 'neutral', text: 'Die letzten drei sind fertig. Bei denen musste ich beim Zeichnen Pausen machen. Veit, Hanno und Ottmar haben niemanden geschlagen, sie haben nur gelogen.', options: [['Ist das nicht weniger schlimm?', 'lies']] },
        lies: { tone: 'sad', text: 'Wegen ihrer Lügen sind die Leute geblieben und haben weitergezogen. Hätte einer von ihnen die Wahrheit gesagt, wären alle nach Hause gegangen.', options: [['Dann holen wir auch diese Glieder.']] },
      }),
      talk('talk_jorid_done', { needs: ['links_11', 'talk_jorid_last'] }, {
        a: LIGHT_READY ? { tone: 'surprised', text: 'Elf Glieder. Ich habe alle Zeichnungen abgenommen und ins Feuer gelegt. Eine ist übrig, von Kasimir. Er hat die anderen angeführt.', options: [['Wo ist Kasimir?', 'where'], ['Wie geht es dir jetzt?', 'you']] }
          : { tone: 'surprised', text: 'Elf Glieder. Ich habe alle Zeichnungen vom Brett genommen und ins Feuer gelegt. Sie haben richtig hell gebrannt.', options: [['Wie geht es dir jetzt?', 'you']] },
        you: { tone: 'happy', text: 'Besser. Hundert Jahre lang war ich die Einzige, die es wusste. Jetzt wissen es alle, und die Leute hier hören mir zu.', options: LIGHT_READY ? [['Und wo ist Kasimir?', 'where']] : [['Das freut uns, Jorid.']] },
        // Hinweis auf die nächste Etappe
        ...(LIGHT_READY ? { where: { tone: 'think' as const, text: 'Sein Lager im Wald ist leer, ich war gestern dort. Seine Spur führt nach Süden in die Wüste. Ysolde sagt, dort wohnt die Frau, die Karhaz gezeigt hat, wie man Sonnenlicht einfängt.', options: [['Behalte die Zeichnung noch.']] as [string][] } } : {}),
      }),
    ],
    idle: [
      { needs: ['talk_jorid_board'], until: 'links_1', tone: 'neutral', text: 'Fangt mit Rurik an, der ist im Wald. Er hat damals meinen Hund mitgenommen, Flocke. Wenn bei ihm einer mit grauen Schlappohren läuft, tut ihm bitte nichts.' },
      { needs: ['links_1'], tone: 'happy', text: 'Vor einer Jagd lest ihr am besten beide Spuren. Wer weiß, wie der andere kämpft, hat schon halb gewonnen.' },
      { needs: ['hunt_cap_houndmaster'], tone: 'laugh', text: 'Einer von Ruriks Hunden ist mir gefolgt. Er hat Flockes Ohren. Jetzt schläft er auf meinen Zeichnungen.' },
    ],
  },
  brannoc: {
    talks: [
      talk('talk_brannoc_links', { needs: ['links_1'] }, {
        a: { tone: 'neutral', text: 'Ein Glied von der Kette. Gebt her. Das schmelze ich ein, bevor jemand auf dumme Gedanken kommt.', options: [['Was für Gedanken?', 'why'], ['Was machst du daraus?', 'what']] },
        why: { tone: 'angry', text: 'Mit zwölf Gliedern hat man den Anfang einer neuen Kette. Solange die Hauptleute sie haben, kann es jemand noch einmal versuchen. Das lasse ich nicht zu.', options: [['Und was machst du daraus?', 'what']] },
        what: { tone: 'think', text: 'Einen Barren. Den hänge ich neben das Brett, für jedes Glied einen. Dann sehe ich, wie viel meine Familie noch gutzumachen hat.', options: [['Wir helfen dir dabei.']] },
      }),
      talk('talk_brannoc_links_half', { needs: ['links_6', 'talk_brannoc_links'] }, {
        a: { tone: 'happy', text: 'Sechs Barren hängen da. Gestern hat Ragna gefragt, warum ich beim Schmieden pfeife. Habe ich gar nicht gemerkt.', options: [['Dir geht es besser.', 'good']] },
        good: { tone: 'neutral', text: 'Ja. Mein Urgroßvater hat das Geld genommen und geschwiegen. Ich nehme die Glieder und rede. Ist ein Anfang.', options: [['Ein guter sogar.']] },
      }),
      talk('talk_brannoc_links_all', { needs: ['links_11', 'talk_brannoc_links_half'] }, {
        a: { tone: 'surprised', text: 'Elf Barren. Ich habe zweimal gezählt. Wisst ihr, was ich daraus mache? Eine Glocke. Für Anselm, für den ersten Morgen.', options: [['Aus der Kette für die Sonne wird eine Glocke?', 'bell']] },
        bell: { tone: 'happy', text: LIGHT_READY ? 'Ja. Etwas, worüber sich die Leute freuen, wenn es laut ist. Das zwölfte Glied fehlt noch, das wird der Klöppel. Holt es, wenn ihr so weit seid.' : 'Ja. Etwas, worüber sich die Leute freuen, wenn es laut ist. So eine Glocke gießt man nicht an einem Tag. Aber ich habe Zeit.', alt: [['links_12', 'Ja. Etwas, worüber sich die Leute freuen, wenn es laut ist. Und das zwölfte Glied habt ihr ja auch schon dabei. Das wird der Klöppel.']], options: [['Versprochen, Brannoc.']] },
      }),
    ],
    idle: [{ needs: ['links_1'], tone: 'neutral', text: 'Das Eisen aus der Kette ist gut. Zu gut. Es will beim Schmelzen nicht aufhören zu glühen.' }],
  },
};
export const withHunts = (n: NpcDef): NpcDef => { const h = HUNTS_READY ? HUNT[n.id] : undefined; return h ? { ...n, talks: [...n.talks, ...h.talks], idle: [...n.idle, ...h.idle] } : n; };
/** auch für Prüfungen, solange die Etappe noch nicht freigeschaltet ist */ export { HUNT as HUNT_TALKS };
