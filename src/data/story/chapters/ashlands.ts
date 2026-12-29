/** Gespräche zu Kapitel 4: Wer bittet um den nächsten Schritt, und was hat der letzte verändert? Sie enden mit dem Sieg über Karhaz. */
import { adoptedFlag, doneFlag, dueFlag } from '../../chapters/flags';
import { BOSS_FLAG as B, talk, type TalkLine } from '../types';
import type { ChapterTalks } from './index';

const openFlag = (id: string) => `open_${id}`;
export const ashlands: ChapterTalks = {
  veyra: [
    talk('talk_veyra_ash_couriers', { needs: [openFlag('ash_couriers'), 'talk_veyra_after_oracle'], until: B.tyrant }, {
      a: { tone: 'think', text: 'Bevor ihr zu Karhaz geht, brauche ich eure Hilfe. Drei Boten von mir kennen den Weg zu seinem Krater, aber sie sind seit zwei Tagen nicht zurückgekommen.', options: [['Was ist mit ihnen passiert?', 'caged'], ['Finden wir den Weg nicht allein?', 'way']] },
      way: { tone: 'neutral', text: 'Nein. Die Asche hat alle Straßen begraben, und wer falsch abbiegt, läuft in die Glut. Nur meine Boten kennen noch eine sichere Straße.', options: [['Was ist mit ihnen passiert?', 'caged']] },
      caged: { tone: 'sad', text: 'Verlorene haben sie eingesperrt, das hat mir ein Händler erzählt. Nur wo, das weiß ich noch nicht. Ich höre mich um.', options: [['Was machen wir so lange?', 'first']] },
      first: { tone: 'neutral', text: 'Helft den Leuten, die in den Aschelanden gerade Hilfe brauchen. Dabei lernt ihr die Gegend kennen. Sobald ich weiß, wo die Käfige stehen, holt ihr meine Boten.', options: [['So machen wir es.']] },
    }),
    talk('talk_veyra_ash_way', { needs: [doneFlag('ash_couriers')], until: [doneFlag('ash_fires'), B.tyrant, adoptedFlag('ashlands')] }, {
      a: { tone: 'happy', text: 'Meine Boten sind wieder da! Sie haben erst einmal geschlafen, und dann haben sie mir den Weg zum Krater aufgezeichnet. Danke, dass ihr sie geholt habt.', options: [['Können wir jetzt zu Karhaz?', 'fires']] },
      fires: { tone: 'think', text: 'Noch nicht. Rund um den Krater brennen Schmiedefeuer, da kommt niemand durch. Brannoc weiß, woher sie ihre Hitze haben. Redet mit ihm, er wartet schon auf euch.', options: [['Wir gehen gleich zu ihm.']] },
    }),
    talk('talk_veyra_ash_ready', { needs: [doneFlag('ash_fires')], until: [B.tyrant, adoptedFlag('ashlands')] }, {
      a: { tone: 'happy', text: 'Seit hundert Jahren leuchtet der Himmel über den Aschelanden rot. Heute Nacht war er zum ersten Mal dunkel. Ihr habt die Feuer wirklich gelöscht!', options: [['Dann gehen wir jetzt zu Karhaz.', 'go']] },
      go: { tone: 'neutral', text: 'Ja. Er sitzt allein am Krater und hat den vierten Splitter. Fragt vorher Ysolde, wie er kämpft. Und dann kommt gesund zurück, hört ihr?', options: [['Versprochen, Reesa.']] },
    }),
  ],
  brannoc: [
    talk('talk_brannoc_ash_sled', { needs: [doneFlag('ash_couriers'), 'talk_brannoc_confession'], until: [doneFlag('ash_sled'), B.tyrant, adoptedFlag('ashlands')] }, {
      a: { tone: 'think', text: 'Karhaz’ Feuer brennen mit der Hitze der Sonne. Die kommt durch die Kette, denn ein Ende davon liegt in den Aschelanden. Man kann es zerschlagen. Aber am nächsten Morgen ist es wieder ganz.', options: [['Warum wird es wieder ganz?', 'why']] },
      why: { tone: 'sad', text: 'Weil es jemand flickt, in der Schmiede von meinem Urgroßvater. Wo die steht, weiß bei uns keiner mehr. Aber er hat den Ort auf jedes Stück geschrieben, das er gebaut hat.', options: [['Wo finden wir so ein Stück?', 'sled']] },
      sled: { tone: 'neutral', text: 'In Karhaz’ altem Haus. Für Linn, die Tochter von Karhaz, hat mein Urgroßvater einmal einen kleinen Schlitten gebaut. Sie ist mit sechs erfroren. Bringt mir ihre Kisten. Aber vorsichtig.', options: [['Das machen wir.']] },
    }),
    talk('talk_brannoc_ash_smith', { needs: [doneFlag('ash_sled')], until: [doneFlag('ash_smith'), B.tyrant, adoptedFlag('ashlands')] }, {
      a: { tone: 'sad', text: 'Das ist er also, Linns Schlitten. Gute Arbeit. Ich habe ihn neben mein Schmiedefeuer gestellt. Da ist es wenigstens warm.', options: [['Weißt du jetzt, wo die Schmiede ist?', 'place']] },
      place: { tone: 'neutral', text: 'Ja, hinter dem Krater. Und Reesas Boten sagen, dort hämmert es Tag und Nacht. Das muss der Geselle von meinem Urgroßvater sein. Tot ist er längst. Haltet ihn auf.', options: [['Brauchst du etwas aus der Schmiede?', 'hammer'], ['Wir halten ihn auf.']] },
      hammer: { tone: 'think', text: 'Den Hammer von meinem Urgroßvater. Damit hat er die Kette gemacht. Dann kann ich damit auch etwas machen, das sie zerschlägt. Eilig ist es nicht. Aber ich hätte ihn gern.', options: [['Wir suchen danach.']] },
    }),
    talk('talk_brannoc_ash_links', { needs: [doneFlag('ash_smith')], until: [doneFlag('ash_links'), B.tyrant, adoptedFlag('ashlands')] }, {
      a: { tone: 'think', text: 'Es hämmert nicht mehr, sagen die Boten. Dann habt ihr ihn besiegt. Hat er am Ende noch etwas gesagt?', options: [['Dass ihm nie jemand gedankt hat.', 'thanks'], ['Was machen wir jetzt mit der Kette?', 'now']] },
      thanks: { tone: 'sad', text: 'Wofür auch? Die Kette hat allen nur geschadet. Aber hundert Jahre lang hat ihm das keiner gesagt. Ich hoffe, er kann jetzt schlafen.', options: [['Was machen wir jetzt mit der Kette?', 'now']] },
      now: { tone: 'neutral', text: 'Zerschlagt die drei Glieder, die in den Aschelanden liegen. Diesmal flickt sie keiner. Frei ist die Sonne damit nicht, die hängt an der Zitadelle. Aber Karhaz’ Feuer werden kalt.', options: [['Dann los.']] },
    }),
    talk('talk_brannoc_ash_fires', { needs: [doneFlag('ash_links')], until: [doneFlag('ash_fires'), B.tyrant, adoptedFlag('ashlands')] }, {
      a: { tone: 'surprised', text: 'Ihr habt mir ein Stück von der Kette mitgebracht, und es ist kalt. Wisst ihr, wie lange es geglüht hat? Hundert Jahre!', options: [['Sind Karhaz’ Feuer jetzt aus?', 'fires']] },
      fires: { tone: 'neutral', text: 'Nein, aber sie brennen nur noch mit Kohle, wie meins. Und so ein Feuer kann man löschen. Es sind drei. Danach steht zwischen euch und Karhaz nichts mehr.', options: [['Wir löschen sie.']] },
    }),
    talk('talk_brannoc_ash_hammer', { needs: [doneFlag('ash_hammer')], until: B.heart }, {
      a: { tone: 'surprised', text: 'Der Hammer. Ich kenne ihn nur von einem Bild. Da hält mein Urgroßvater ihn im Arm wie ein kleines Kind.', options: [['Wir haben auch einen Zettel von ihm gefunden.', 'note']] },
      note: { tone: 'sad', text: '„So etwas schmiede ich nie wieder.“ Dann hat es ihm also doch leidgetan. Das hat bei uns zu Hause nie jemand erzählt.', options: [['Was machst du jetzt mit dem Hammer?', 'use']] },
      use: { tone: 'happy', text: 'Mit dem Hammer wurde die Kette gebaut. Jetzt schmiede ich damit eure Waffen, bis sie die Kette zerschlagen. Danke. Und nun raus hier, ich habe Ruß im Auge.', options: [['Natürlich. Ruß.']] },
    }),
  ],
  ysolde: [
    talk('talk_ysolde_ash_letter', { needs: [doneFlag('ash_sled')], until: [B.tyrant, adoptedFlag('ashlands')] }, {
      a: { tone: 'surprised', text: 'Ihr habt einen Brief von Karhaz gefunden? Einen echten? Darf ich ihn sehen? Ich wasche mir auch vorher die Hände!', options: [['Hier. Er schreibt über seine Tochter.', 'read']] },
      read: { tone: 'sad', text: '„Es darf nie wieder Winter werden.“ Seht ihr, wie die Schrift zittert? Und in meinem Buch kommt Linn nur in einem einzigen Satz vor. Dabei hat mit ihr alles angefangen.', options: [['Schreibst du es jetzt um?', 'rewrite']] },
      rewrite: { tone: 'think', text: 'Ja, sie bekommt ein eigenes Kapitel, heute noch! Was Karhaz getan hat, bleibt schlimm. Aber wer mein Buch liest, soll wissen, dass er einmal einfach nur ein Vater war.', options: [['Das ist eine gute Idee.']] },
    }),
  ],
  maera: [
    talk('talk_maera_ash_smith', { needs: [doneFlag('ash_smith')], until: [B.tyrant, adoptedFlag('ashlands')] }, {
      a: { tone: 'think', text: 'Der Kettenschmied war heute Nacht bei mir. Seine Seele wollte mir sofort das Fenster reparieren. Dabei klemmt es nur ein bisschen.', options: [['Hat er jetzt Ruhe gefunden?', 'rest']] },
      rest: { tone: 'happy', text: 'Ja. Ich habe ihn das Fenster machen lassen und mich bei ihm bedankt. Das hatte noch nie jemand getan. Danach ist er eingeschlafen. Und das Fenster klemmt nicht mehr.', options: [['Das hast du gut gemacht, Maera.']] },
    }),
  ],
  talla: [
    talk('talk_talla_ash_courier', { needs: [doneFlag('ash_couriers')], until: [B.tyrant, adoptedFlag('ashlands')] }, {
      a: { tone: 'happy', text: 'Einer von Reesas Boten übt jetzt jeden Morgen bei mir! Er sagt, er will nie wieder in einem Käfig sitzen und warten, bis ihn jemand holt!', options: [['Ist er gut?', 'good'], ['Hast du keine Angst um ihn?', 'fear']] },
      good: { tone: 'laugh', text: 'Er hat heute dreimal die Puppe verfehlt und einmal mich getroffen! Aber laufen kann er, da kommt keiner hinterher. Und wer schnell läuft, der lebt lange!', options: [['Dann lernt er bei der Richtigen.']] },
      fear: { tone: 'sad', text: 'Doch, jedes Mal. Ihr wisst, wie es den zwölf vor euch ging. Darum bringe ich ihm zuerst das Weglaufen bei. Zuschlagen kommt später.', options: [['Das ist klug, Talla.']] },
    }),
  ],
  corvin: [
    talk('talk_corvin_ash_tomatoes', { needs: [doneFlag('ash_links')], until: [B.tyrant, adoptedFlag('ashlands')] }, {
      a: { tone: 'think', text: 'Mal rein geschäftlich gefragt: Wenn Karhaz’ Feuer aus sind, wem gehören dann eigentlich die Aschelande?', options: [['Niemandem. Warum fragst du?', 'garden']] },
      garden: { tone: 'happy', text: 'Weil auf Asche alles besonders gut wächst! Ein paar Regentage, ein bisschen Sonne, und ich verkaufe Tomaten. So groß wie euer Kopf!', options: [['Du willst Tomaten anbauen?', 'dream']] },
      dream: { tone: 'neutral', text: 'Verkaufen! Anbauen ist nur der Teil davor. Ich brauche also einen Garten, eine Bank zum Sitzen und eine Sonne. Um die Sonne kümmert ihr euch, ja?', options: [['Wir sind dabei.']] },
    }),
  ],
};
/** Alltagszeilen, solange ein Schritt ansteht oder nachwirkt */
export const ashlandsIdle: Record<string, TalkLine[]> = {
  veyra: [
    { tone: 'neutral', text: 'Ich weiß jetzt, wo meine drei Boten eingesperrt sind. Wählt am Portal die Aschelande und dort „Die Boten in der Asche“.', needs: [dueFlag('ash_couriers')] },
    { tone: 'neutral', text: 'Meine Boten haben Karhaz’ altes Haus gefunden. Dort könnt ihr jetzt nach Linns Schlitten suchen, den Brannoc braucht.', needs: [dueFlag('ash_sled')] },
    { tone: 'neutral', text: 'Der Weg zur alten Schmiede ist frei. Haltet dort den Kettenschmied auf, sonst wird die Kette immer wieder ganz.', needs: [dueFlag('ash_smith')] },
    { tone: 'neutral', text: 'Jetzt ist die Kette dran! Zerschlagt die drei Glieder in den Aschelanden, dann bekommen Karhaz’ Feuer keine Hitze mehr.', needs: [dueFlag('ash_links')] },
    { tone: 'neutral', text: 'Die Feuer am Krater sind schwach geworden. Löscht alle drei, dann ist der Weg zu Karhaz frei.', needs: [dueFlag('ash_fires')] },
  ],
  brannoc: [
    { tone: 'think', text: 'Linns Schlitten steht neben meinem Feuer. Ich habe die Kufen geölt. Warum, weiß ich auch nicht.', needs: [doneFlag('ash_sled')], until: [adoptedFlag('ashlands'), B.heart] },
    { tone: 'neutral', text: 'Der Hammer von meinem Urgroßvater muss noch irgendwo in den Aschelanden liegen. Wenn ihr Zeit habt, sucht danach.', needs: [openFlag('ash_hammer')] },
    { tone: 'happy', text: 'Der Hammer von meinem Urgroßvater liegt gut in der Hand. Besser als meiner. Das sage ich aber nur euch.', needs: [doneFlag('ash_hammer')] },
  ],
};
