/** Das Land im Morgen: wer um den nächsten Schritt bittet und was der letzte geändert hat. Nur mit eingeschalteter Etappe 8 (./index). Reesas Bitte davor und die Schlussgespräche nach Albrecht stehen in data/npcs/morning. */
import { adoptedFlag, doneFlag, dueFlag } from '../../chapters/flags';
import { BOSS_FLAG as B, talk, type TalkLine } from '../types';
import type { ChapterTalks } from './index';

const done = (step: string) => doneFlag(`morning_${step}`), open = (step: string) => `open_morning_${step}`, due = (step: string) => dueFlag(`morning_${step}`);
/** Wer Albrecht vor diesem Kapitel besiegt hat, hört nichts über Schritte, die er nie gegangen ist. */
const old = adoptedFlag('morningland'), end = [B.steward, old];
export const morningland: ChapterTalks = {
  veyra: [
    talk('talk_veyra_morning_trail', { needs: [due('trail'), 'talk_veyra_morningway'], until: [done('trail'), ...end] }, {
      a: { tone: 'think', text: 'Letzte Nacht sind wieder welche am Hof vorbeigegangen, bestimmt zwanzig. Ganz leise, alle nach Osten. Einer hat mir sogar zugewinkt.', options: [['Hattest du keine Angst?', 'fear']] },
      fear: { tone: 'happy', text: 'Hundert Jahre lang hatte ich Angst vor ihnen. Die hier wollen nur schlafen. Geht ihnen nach und seht euch ihre Lagerplätze an. Dann wissen wir, was sie dort wach hält.', options: [['Wir gehen ihnen nach.']] },
    }),
    talk('talk_veyra_morning_last', { needs: [done('lantern')], until: end }, {
      a: { tone: 'surprised', text: 'Brannoc hat es mir erzählt. Halvar, Edda und Berta stehen im Garten, und jeder von ihnen hat gesagt, er sei schuld an dem, was mit Linn passiert ist.', options: [['Und Albrecht?', 'he']] },
      he: { tone: 'sad', text: 'Der hat sich eingeschlossen. Drei Leute stehen vor seiner Tür und haben den Mut, den er nicht hat. Macht ihm die Fenster auf. Ich glaube, er wartet schon sehr lange darauf.', options: [['Kommst du dann nach?', 'come']] },
      come: { tone: 'happy', text: 'Ich habe schon meinen Mantel herausgelegt. Und alle anderen auch, sogar Corvin. Sobald es im Osten hell wird, gehen wir los.', options: [['Dann beeilen wir uns.']] },
    }),
  ],
  corvin: [
    talk('talk_corvin_morning_looms', { needs: [done('trail')], until: [done('looms'), ...end] }, {
      a: { tone: 'think', text: 'Tücher vor der Sonne, sagt ihr? Ich habe mit dem Fernrohr gezählt. Zweihundertzwölf Stück. Gestern habt ihr dreißig heruntergerissen, heute waren es wieder zweihundertzwölf.', options: [['Jemand webt sie nach?', 'count']] },
      count: { tone: 'surprised', text: 'Dreißig Leintücher in einer Nacht! Dafür braucht man drei Webstühle und jemanden, der niemals Pause macht. So jemanden würde ich sofort einstellen.', options: [['Oder wir halten ihn auf.', 'stop']] },
      stop: { tone: 'laugh', text: 'Ja, gut, oder das. Aber macht die Webstühle nicht kaputt. Haltet sie nur an! Und fragt, was so ein Tuch kosten soll.', options: [['Wir fragen nur, warum.']] },
    }),
    talk('talk_corvin_morning_linen', { needs: [done('witness')], until: end }, {
      a: { tone: 'think', text: 'Mechthild hat mir geschrieben. Sie weiß nicht, wohin mit so vielen Tüchern. Ich könnte sie teuer verkaufen. Ich habe es schon ausgerechnet.', options: [['Und?', 'and']] },
      and: { tone: 'surprised', text: 'Dann habe ich gesehen, worauf die Leute hier schlafen. Stroh! Ich rechne also noch einmal. Sagt keinem, dass ich gezögert habe.', options: [['Kein Wort, Corvin.']] },
    }),
  ],
  ysolde: [
    talk('talk_ysolde_morning_witness', { needs: [done('looms')], until: [done('witness'), ...end] }, {
      a: { tone: 'surprised', text: 'Albrecht hat Mechthild angelogen! Er hat gesagt, dass die Toten im Licht verschwinden. Dabei weiß er ganz genau, dass sie sich nur erinnern.', options: [['Warum lügt er dann?', 'why']] },
      why: { tone: 'think', text: 'Weil er sich selbst nicht erinnern will, glaube ich. Drei Leute von früher haben es getan, und er hat sie eingesperrt. Holt sie heraus! Wer Albrecht kennt, kann uns sagen, was ihn quält.', options: [['Wir holen sie.']] },
    }),
    talk('talk_ysolde_morning_names', { needs: [done('bell')], until: end }, {
      a: { tone: 'happy', text: 'Mein dritter Band wird ganz anders als die ersten beiden. Kein einziger Boss! Nur Namen. Jeder, der im Tal einschläft, bekommt eine Zeile.', options: [['Woher kennst du die Namen?', 'stone']] },
      stone: { tone: 'think', text: 'Sie ritzen sie in Steine, bevor sie sich hinlegen. Manche schreiben dazu, was sie gern gemacht haben: singen, Pfannkuchen backen, einem Hund das Tanzen beibringen.', options: [['Das wird ein schönes Buch.']] },
    }),
  ],
  maera: [
    talk('talk_maera_morning_bell', { needs: [done('witness')], until: [done('bell'), ...end] }, {
      a: { tone: 'think', text: 'Ich habe versucht, sie zu rufen. Einzeln, mit Gebeten, die ganze Nacht. Sie hören mich nicht. Sie laufen im Schatten einfach weiter im Kreis.', options: [['Was hören sie denn?', 'bell']] },
      bell: { tone: 'happy', text: 'Berta hat mich darauf gebracht. Die Glocke der Kapelle hat jeden Morgen geläutet, und dann gab es Frühstück. Das vergisst niemand. Holt Seil und Klöppel, dann läutet ihr sie!', options: [['Frühstück für alle.']] },
    }),
    talk('talk_maera_morning_nap', { needs: [open('nap')], until: [done('nap'), ...end] }, {
      a: { tone: 'think', text: 'Man schläft im Osten so gut wie nirgends sonst, sagen die Toten. Und die haben hundert Jahre Erfahrung. Ich müsste das einmal prüfen. Rein beruflich.', options: [['Du willst mitkommen und schlafen?', 'yes']] },
      yes: { tone: 'happy', text: 'Prüfen! Drei Plätze, von jedem nur ganz kurz. Weckt mich bitte, wenn jemand angreift. Oder wenn es Frühstück gibt.', options: [['Wir passen auf dich auf.']] },
    }),
    talk('talk_maera_morning_sleepless', { needs: [done('lantern')], until: end }, {
      a: { tone: 'happy', text: 'Halvar und Edda sitzen im Garten auf einer Bank. Hundert Jahre lang hat jeder von ihnen allein darüber nachgedacht. Jetzt reden sie miteinander.', options: [['Was hat ihnen geholfen?', 'why']] },
      why: { tone: 'think', text: 'Nichts Besonderes. Es ist nur jemand neben ihnen gegangen. Das merke ich mir. Es ist auch viel weniger anstrengend als Beten.', options: [['Gut gemacht, Maera.']] },
    }),
  ],
  brannoc: [
    talk('talk_brannoc_morning_lantern', { needs: [done('bell')], until: [done('lantern'), ...end] }, {
      a: { tone: 'neutral', text: 'Ich habe die Glocke bis hierher gehört. Guter Ton. Jetzt stehen sie alle da und trauen sich nicht durch den Schatten.', options: [['Können wir ihnen Licht bringen?', 'light']] },
      light: { tone: 'think', text: 'Ja. Mit Linns Laterne. Ich trage sie selbst. Meine Familie hat die Sonne angekettet, also trage ich jetzt ein Stück Licht dorthin, wo sie aufgeht.', options: [['Was sollen wir tun?', 'how']] },
      how: { tone: 'neutral', text: 'Bleibt bei mir im Licht. Allein gehe ich keinen Schritt. Und wenn jemand ein Tuch über die Laterne wirft: weg damit, sofort. Im Dunkeln sehe ich schlechter als Corvins Kunden.', options: [['Wir bleiben bei dir, Brannoc.']] },
    }),
    talk('talk_brannoc_morning_garden', { needs: [done('lantern')], until: end }, {
      a: { tone: 'sad', text: 'Ich habe die Laterne neben ein Blumenbeet gestellt. Da stand ein kleiner Stuhl. Keiner hat etwas gesagt. Edda hat den Stuhl zurechtgerückt.', options: [['Wie geht es dir?', 'you']] },
      you: { tone: 'happy', text: 'Gut. Komisch, aber gut. Ich habe auf dem Rückweg gepfiffen. Das hat mich selbst erschreckt.', options: [['Pfeif ruhig weiter.']] },
    }),
  ],
  talla: [
    talk('talk_talla_morning_hat', { needs: [done('trail')], until: end }, {
      a: { tone: 'laugh', text: 'Na, passt der Sonnenhut? Den habe ich selbst geflochten! Beim ersten hatte ich die Löcher für die Ohren vergessen, beim zweiten waren es drei.', options: [['Er sitzt perfekt.', 'why']] },
      why: { tone: 'happy', text: 'Sonne ist gut für euch, aber nur mit Hut! Und merkt euch: Im Schatten sind die Verlorenen dort stärker als sonst. Also immer schön ins Helle ziehen!', options: [['Machen wir, Talla!']] },
    }),
  ],
};
/** Alltagszeilen, solange das Kapitel läuft: was man im Hof davon merkt */
export const morninglandIdle: Record<string, TalkLine[]> = {
  veyra: [
    { needs: [due('trail')], tone: 'neutral', text: 'Seht euch im Land im Morgen die Lagerplätze der Verlorenen an. Ich möchte wissen, warum sie dort nicht einschlafen.' },
    { needs: [due('looms')], tone: 'neutral', text: 'Im Weberdorf laufen nachts drei Webstühle. Haltet sie an, sonst hängt jeden Morgen alles wieder zu.' },
    { needs: [due('witness')], tone: 'neutral', text: 'Albrecht hat drei Leute eingesperrt, die sich erinnern. Befreit sie, dann erfahren wir mehr über ihn.' },
    { needs: [due('bell')], tone: 'neutral', text: 'Maera braucht die Morgenglocke in der Kapelle. Sucht das Seil und den Klöppel und läutet sie.' },
    { needs: [due('lantern')], tone: 'neutral', text: 'Brannoc wartet mit Linns Laterne auf euch. Geht mit ihm durch das Tal, und bleibt in seinem Licht.' },
    { needs: [due('albrecht')], tone: 'sad', text: 'Albrecht sitzt allein im Wintergarten des Sommerhauses. Macht ihm die Fenster auf, dann ist es geschafft.' },
    { needs: [done('bell')], until: end, tone: 'happy', text: 'Seit die Glocke läutet, werde ich jeden Morgen davon wach, ganz weit weg im Osten. Ich habe noch nie so gern früh aufgestanden.' },
  ],
  corvin: [{ needs: [done('looms')], until: end, tone: 'think', text: 'Zweihundertzwölf Tücher! Ich habe gestern Nacht davon geträumt. Es war ein sehr ordentlicher Traum.' }],
  brannoc: [{ needs: [done('bell')], until: end, tone: 'neutral', text: 'Der Klöppel in der Kapelle war in Leintücher gewickelt. Wer eine Glocke so behandelt, hat Angst vor ihr.' }],
  maera: [{ needs: [done('nap')], until: end, tone: 'happy', text: 'Platz drei, unter dem Apfelbaum. Ich habe ihn mir gemerkt. Falls mich jemand sucht: Bitte nicht suchen.' }, { needs: [done('bell')], until: end, tone: 'laugh', text: 'Die Glocke läutet jetzt jeden Morgen um sechs. Ich habe das selbst so gewollt. Um sechs!' }],
  talla: [{ needs: [done('lantern')], until: end, tone: 'surprised', text: 'Brannoc hat gepfiffen! Unser Brannoc! Ich habe vor Schreck das Übungsschwert fallen lassen.' }],
  ysolde: [{ needs: [done('witness')], until: end, tone: 'think', text: 'Jeden Morgen ein Teller zu viel auf dem Tisch. Das hat mir Berta erzählt, und ich muss die ganze Zeit daran denken.' }],
};
/** Ein Satz beim Betreten, je Auftrag einer: Er sagt, was einen erwartet, und keiner kommt zweimal. */
export const morningArrival: Record<string, TalkLine> = {
  morning_trail: { tone: 'think', text: 'Lauter Fußspuren, und alle gehen nach Osten. Hier hat heute Nacht jemand geschlafen.' },
  morning_looms: { tone: 'surprised', text: 'Hört ihr das Klappern? Drei Webstühle, und keiner macht Pause.' },
  morning_witness: { tone: 'neutral', text: 'Der Hof für das Personal. Hier hat früher ein ganzer Haushalt gefrühstückt.' },
  morning_bell: { tone: 'happy', text: 'Da unten am Bach entlang geht es zur Kapelle. Man sieht schon den leeren Glockenstuhl.' },
  morning_lantern: { tone: 'happy', text: 'Brannoc hat die Laterne schon angezündet. Bleiben wir nah bei ihm, dann bleibt es hell.' },
  morning_albrecht: { tone: 'sad', text: 'Alle Läden sind zu. Er hat uns kommen sehen und trotzdem nicht das Gartentor abgeschlossen.' },
  morning_scarecrow: { tone: 'laugh', text: 'Ein Pfahl, ein Hut und sehr große Fußabdrücke. Die suchen wir wohl.' },
  morning_apples: { tone: 'happy', text: 'Riecht mal! So viele Äpfel. Einen davon darf man bestimmt probieren.' },
  morning_dark: { tone: 'think', text: 'Merkwürdig, hier hängt kein einziges Tuch, und trotzdem ist es stockdunkel.' },
  morning_sleepless: { tone: 'neutral', text: 'Maera geht mit dem Licht voran. Sie gähnt schon, also sollten wir uns beeilen.' },
  morning_beacon: { tone: 'think', text: 'Da hinauf? Mit dem ganzen Holz? Na gut, oben steht wenigstens eine Bank.' },
  morning_bells: { tone: 'hurt', text: 'Klingelingeling! Kein Wunder, dass hier niemand schlafen kann.' },
  morning_names: { tone: 'happy', text: 'So viele Steine, und jeder hat eine andere Handschrift. Ysolde wird begeistert sein.' },
  morning_nap: { tone: 'laugh', text: 'Maera hat ihr eigenes Kissen mitgebracht. Sie meint das wirklich ernst.' },
  morning_glass: { tone: 'think', text: 'Hundert Jahre stehen die Wagen schon hier. „Vorsicht, Glas“ kann man noch lesen.' },
  morning_roses: { tone: 'happy', text: 'Da drüben blüht etwas, mitten im Wald! Passt auf die Dornen auf. Und auf die Bestien.' },
};
