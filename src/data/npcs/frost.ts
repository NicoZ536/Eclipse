/** Was die Bewohner zur Frostkrone sagen: ein Gespräch nach Edda, davor und danach Alltagszeilen. Wird in ./index an die Figuren gehängt. */
import { DOORS_READY, FROST_READY } from '../stages';
import { BOSS_FLAG as B, talk, type NpcDef, type TalkDef, type TalkLine } from '../story/types';

/** Wer Edda als Gast besiegt, bevor er selbst am Herz der Eclipse war, hört davon erst danach: Die Gespräche setzen das Ende voraus. */
const after = { needs: [B.heart, B.nurse] }, rumor = { needs: [B.heart], until: B.nurse };
/** Überall wird es warm, nur am Pass schneit es weiter: Reesa bittet die Helden, sobald sie den ersten Morgen gefeiert haben. */
const WAY = talk('talk_veyra_frostway', { needs: [B.heart, 'talk_veyra_after_heart'], until: B.nurse }, {
  a: { tone: 'think', text: 'Seit die Sonne wieder scheint, wird es überall warm. Nur oben am Pass schneit es weiter, und jeden Morgen liegt der Schnee ein Stück näher bei uns.', options: [['Woran liegt das?', 'edda']] },
  edda: { tone: 'sad', text: 'Dort steht die Frostkrone, die Winterburg von Karhaz. Meine Boten sagen, eine tote Frau löscht da oben jedes Feuer und ruft nach Linn. Das kann nur Edda sein, Linns Amme. Sie war dabei, als das Kind auf dem Pass erfroren ist.', options: [['Und darum wird es dort nicht warm?', 'help']] },
  help: { tone: 'neutral', text: 'Genau. Zündet die Feuer dort oben wieder an und helft Edda, damit sie aufhören kann. Der Schnee ist endlich so weich, dass man durchkommt. Wählt am Portal „Die Frostkrone“.', options: [['Wir sehen nach ihr.']] },
});
const FROST: Record<string, { talk: TalkDef; idle: TalkLine[] }> = {
  veyra: {
    talk: talk('talk_veyra_frost', after, {
      a: { tone: 'happy', text: 'Da seid ihr ja wieder! Setzt euch ans Feuer, ich habe Suppe für euch. Oben am Pass hat es aufgehört zu schneien. Habt ihr Edda gefunden?', options: [['Ja. Sie hat Feuer für Linn gesammelt.', 'fire'], ['Was weißt du über Edda?', 'edda']] },
      edda: { tone: 'sad', text: 'Sie sollte Linn gesund in die Winterburg bringen. Im Schneesturm ist das Kind erfroren, während sie Holz gesucht hat. Das hat sie sich nie verziehen.', options: [['Jetzt hat sie Frieden.', 'fire']] },
      fire: { tone: 'happy', text: 'Hundert Jahre lang hat sie sich um ein Kind gekümmert, das nicht mehr da ist. Jetzt darf sie aufhören, und vor unserer Mauer taut der Schnee. Das habt ihr gut gemacht!', options: [['Sie hat uns Linns Laterne gegeben.', 'lamp']] },
      lamp: { tone: 'surprised', text: 'In der brennt noch Feuer aus der Zeit vor der Dunkelheit, hundert Jahre alt! Zeigt sie Ysolde im Archiv. Dort lernt ihr, wie man sie im Kampf benutzt.', options: [['Das machen wir.']] },
    }),
    idle: [
      { ...rumor, tone: 'neutral', text: 'Bei uns wird es warm, aber oben am Pass schneit es weiter. Seht in der Frostkrone nach, der Winterburg von Karhaz. Ihr könnt sie jetzt am Portal auswählen.' },
      { needs: [B.nurse], tone: 'happy', text: 'Oben in der Frostkrone brennen wieder Lichter. Edda nimmt niemandem mehr das Feuer weg, ich sehe es von hier aus.' },
    ],
  },
  brannoc: {
    talk: talk('talk_brannoc_frost', after, {
      a: { tone: 'surprised', text: 'Diese Laterne hat meine Familie gebaut. Unten ist unser Zeichen. Sie war für Linn, die Tochter von Karhaz, weil sie im Dunkeln Angst hatte.', options: [['Brennt sie deshalb noch immer?', 'fix'], ['Deine Familie hat für Karhaz gearbeitet?', 'linn']] },
      linn: { tone: 'sad', text: 'Ja. Erst haben sie ihm diese Laterne gebaut und nach Linns Tod die Kette für die Sonne. Auf die Laterne bin ich stolz.', options: [['Das kannst du auch sein.', 'fix']] },
      fix: { tone: 'neutral', text: 'Sie ist gut gebaut, die hält noch hundert Jahre. Lernt im Archiv, wie man sie aufstellt. Dann legt ihr sie auf den Platz für Werkzeuge.', options: [['Danke, Brannoc.']] },
    }),
    idle: [{ ...rumor, tone: 'neutral', text: 'Auf dem Pass zur Frostkrone wird es kalt. Zündet jede Feuerschale an, die ihr findet. Wer sich aufwärmt, schlägt härter zu.' }],
  },
  ysolde: {
    talk: talk('talk_ysolde_frost', after, {
      a: { tone: 'happy', text: 'Ich habe es gefunden! Im Burgbuch der Frostkrone steht, wer damals kommen sollte: Linn, ihre Amme Edda und der Kutscher Halvar, im großen Reiseschlitten. Unter „Ankunft“ steht nichts.', options: [['Warum waren sie im Winter unterwegs?', 'why'], ['Was wurde aus Halvar?', 'coach']] },
      why: { tone: 'sad', text: 'Weil bei Karhaz das Brennholz aus war. In der Winterburg lag noch genug, darum hat er Linn dorthin geschickt. Danach wollte er nie wieder einen Winter.', options: [['Dann hat alles auf dem Pass angefangen.', 'lamp']] },
      coach: { tone: 'sad', text: 'Er hat Hilfe geholt und kam zu spät. Danach hat er den Pass jeden Tag freigeräumt, damit so etwas nie wieder passiert. Auch als Toter noch.', options: [['Das wissen wir jetzt.', 'lamp']] },
      lamp: { tone: 'happy', text: 'Das schreibe ich alles auf! Und eure Laterne könnt ihr gleich hier im Archiv lernen. Stellt sie im Kampf auf, dann heilt ihr in ihrem Licht und schlagt härter zu.', options: [['Danke, Ysolde.']] },
    }),
    idle: [{ ...rumor, tone: 'happy', text: 'Mein Rat für die Frostkrone: Edda löscht eure Feuer. Zündet sie sofort wieder an! Wenn sie singt, müssen mehrere zugleich brennen.' }],
  },
  maera: {
    talk: talk('talk_maera_frost', after, {
      a: { tone: 'think', text: 'Seit ihr Karhaz besiegt habt, ist Linn wieder bei ihrem Vater, und beide haben Ruhe. Aber Edda wusste das nicht. Ich habe es ihr heute Nacht erzählt.', options: [['Was hat sie gesagt?', 'sum']] },
      sum: { tone: 'happy', text: 'Erst nichts. Dann hat sie gefragt, ob Linn warme Handschuhe anhatte. Ich habe Ja gesagt, und da hat sie zum ersten Mal gelacht.', options: [['Kommt sie noch öfter?', 'tell'], ['Das ist schön zu hören.']] },
      tell: { tone: 'neutral', text: 'Sie kommt manchmal nachts vorbei, seit ihr sie befreit habt. Sie fragt dann, ob mir kalt ist. Mir ist nicht kalt, ich bin nur müde.', options: [['Schlaf ein bisschen, Maera.']] },
    }),
    idle: [{ ...rumor, tone: 'neutral', text: 'Von der Frostkrone kommt nie eine Seele zu mir. Die Leute dort oben haben vielleicht noch gar nicht gemerkt, dass sie tot sind.' }],
  },
  corvin: {
    talk: talk('talk_corvin_frost', after, {
      a: { tone: 'happy', text: 'Ihr wart bis ganz oben in der Winterburg von Karhaz. Sagt mir bitte, dass ihr das Tafelsilber mitgebracht habt!', options: [['Nein, nur eine Laterne.', 'lamp'], ['Der Tisch war noch für Linn gedeckt.', 'table']] },
      lamp: { tone: 'think', text: 'Eine Kinderlaterne? Die kaufe ich nicht. So etwas behält man, und ich sage das wirklich nicht oft.', options: [['Wir behalten sie.']] },
      table: { tone: 'sad', text: 'Dann lasst ihn so. Ich verkaufe fast alles, aber keinen Teller, der für ein Kind gedeckt war.', options: [['Wir haben ihn stehen lassen.']] },
    }),
    idle: [{ ...rumor, tone: 'laugh', text: 'Der Weg zur Frostkrone ist frei! Wintersilber gibt es nur dort oben. Bringt mir welches mit, ich zahle fast einen fairen Preis.' }],
  },
  talla: {
    talk: talk('talk_talla_frost', after, {
      a: { tone: 'surprised', text: 'Jetzt erzählt endlich in Ruhe! Ihr habt gegen einen Mann mit einer Schneeschaufel gekämpft. Wie habt ihr Halvar besiegt?', options: [['Er ist gegen eine Wand gerannt.', 'wall'], ['Er wollte nur den Weg räumen.', 'road']] },
      wall: { tone: 'laugh', text: 'Großartig! Wer so schwer rennt, kann nicht bremsen. Springt zur Seite und schlagt zu, solange er wackelt. Das üben wir morgen, mit Besen!', options: [['Der Hof wird sauber wie nie.']] },
      road: { tone: 'sad', text: 'Hundert Jahre lang, jeden Tag? Und keiner hat ihm gesagt, dass er Pause machen darf! Ihr macht jetzt auch eine, das ist ein Befehl.', options: [['Zu Befehl, Talla.']] },
    }),
    idle: [{ ...rumor, tone: 'happy', text: 'Auf dem Pass zur Frostkrone nie lange stehen bleiben! Lauft von Feuer zu Feuer, dann bleibt ihr warm und fit!' }],
  },
};
/** Sobald man die Laterne hat, erzählen drei Bewohner von den vereisten Türen; nach der ersten hat Corvin etwas zu fragen. */
const DOORS_TALK: Record<string, TalkDef> = {
  veyra: talk('talk_veyra_doors', { needs: [B.nurse, 'talk_veyra_frost'] }, {
    a: { tone: 'think', text: 'Mit eurer Laterne könnt ihr noch mehr tun. In den alten Gebieten gibt es Türen, die seit hundert Jahren zugefroren sind. Dahinter brennt Licht.', options: [['Wer wohnt dort?', 'who']] },
    who: { tone: 'sad', text: 'Menschen, die Karhaz nicht helfen wollten. Er hat ihnen das Brennholz genommen und sie eingesperrt. Bei Maera war nie eine Seele von dort, also leben sie noch!', options: [['Wie bekommen wir die Türen auf?', 'how']] },
    how: { tone: 'happy', text: 'Mit Linns Laterne, denn nur Feuer aus jener Zeit taut dieses Eis. Achtet unterwegs auf vereiste Türen am Rand der Wege. Wen ihr befreit, der darf bei uns wohnen.', alt: [['chapter_doors', 'Mit Linns Laterne, denn nur Feuer aus jener Zeit taut dieses Eis. Meine Boten haben in der Mühle am Bach Licht gesehen. Fangt dort an: Wählt am Portal unter „Türen“ den Auftrag „Licht in der Mühle“.']], options: [['Wir holen sie heraus.']] },
  }),
  ysolde: talk('talk_ysolde_doors', { needs: [B.nurse, 'talk_ysolde_frost'], until: ['chapter_doors', 'door_lodge'] /* Mit Kapiteln steht das alles in Gunnars Buch (story/chapters/doors) */ }, {
    a: { tone: 'happy', text: 'Ich habe eine Liste gefunden! Acht Häuser, die Karhaz verriegeln ließ: je zwei in den Wäldern, in Valtheris, im Heiligtum und in den Aschelanden.', options: [['Was erwartet uns dort?', 'rule']] },
    rule: { tone: 'neutral', text: 'In jedem steht ein Wärter, und jedes hat eine Eigenart: einen drehenden Boden, Bärenfallen, steigendes Wasser. Lockt den Wärter hinein, dann trifft es ihn selbst!', options: [['Ein guter Rat, danke.']] },
  }),
  corvin: talk('talk_corvin_doors', { needs: ['door_freed', B.nurse, 'talk_corvin_frost'] }, {
    a: { tone: 'think', text: 'Ihr befreit Leute aus dem Eis, höre ich. Hat dort jemand zufällig den Namen Falk erwähnt? Ich frage nur aus geschäftlichen Gründen.', options: [['Wer ist Falk?', 'who']] },
    who: { tone: 'sad', text: 'Meine Familie. Meine Großeltern hießen so, und von den anderen haben wir nie wieder etwas gehört. Falls ihr einen findet: Ich habe hier noch Platz am Tisch.', options: [['Wir fragen jeden, den wir finden.']] },
  }),
};
/** Hängt das Gespräch vor das letzte (es bleibt das letzte) und die Zeilen hinten an. */
export const withFrost = (n: NpcDef): NpcDef => { const f = FROST_READY ? FROST[n.id] : undefined; return f ? { ...n, talks: [...n.talks.slice(0, -1), ...(n.id === 'veyra' ? [WAY] : []), f.talk, ...(DOORS_READY && DOORS_TALK[n.id] ? [DOORS_TALK[n.id]!] : []), n.talks.at(-1)!], idle: [...n.idle, ...f.idle] } : n; };
