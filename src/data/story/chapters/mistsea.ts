/**
 * Gespräche zum Nebelmeer-Kapitel. In der Zuflucht reden Reesa und die anderen über die Inseln, auf Heringsholm Swantje und Onno selbst.
 * Alles endet mit dem Sieg über Runa: Danach wohnen die beiden im Hafen und haben dort ihre eigenen Gespräche (data/npcs/sea).
 */
import { SEA_READY } from '../../stages';
import { doneFlag, dueFlag, openFlag } from '../../chapters/flags';
import { BOSS_FLAG as B, talk, type TalkLine } from '../types';
import type { ChapterTalks } from './index';

const until = B.captain;
const TALKS: ChapterTalks = {
  veyra: [
    talk('talk_veyra_sea_met', { needs: [doneFlag('sea_pilot')], until }, {
      a: { tone: 'happy', text: 'Ihr habt sie gefunden! Ein ganzes Dorf, und einer von ihnen kocht! Warum kommen sie nicht einfach mit euch herüber?', options: [['Ein toter Fischer lässt niemanden hinaus.', 'net']] },
      net: { tone: 'think', text: 'Dann ist er der Erste, um den ihr euch kümmern müsst. Und die anderen Inseln? Swantje sagt doch, auf jeder steht ein Signalfeuer.', options: [['Ja, drei. Und keines brennt.', 'fires']] },
      fires: { tone: 'neutral', text: 'Sobald alle drei brennen, wissen die Leute überall: Jetzt dürfen wir heim. Helft ihnen erst ein bisschen, dann vertrauen sie euch. Was sie brauchen, hängt am Portal.', options: [['Wir fahren wieder hinaus.']] },
    }),
    talk('talk_veyra_sea_bells', { needs: [doneFlag('sea_net')], until }, {
      a: { tone: 'surprised', text: 'Heute Nacht hat auf dem Meer etwas geleuchtet, das sich nicht bewegt hat! War das euer Feuer?', options: [['Das von Heringsholm. Es ist das erste.', 'bells']] },
      bells: { tone: 'think', text: 'Zwei fehlen also noch. Aber wenn der Wind gut steht, höre ich hier Glocken vom Meer. Dem Klang ist gestern ein Boot gefolgt und an den Felsen zerbrochen.', options: [['Wer läutet dort?', 'gesche']] },
      gesche: { tone: 'sad', text: 'Swantje meint, das ist Gesche. Sie wollte immer nur warnen, und keiner hat ihr gesagt, dass es heute umgekehrt ist. Bringt die Glocken zum Schweigen, sobald ihr so weit seid.', options: [['Das machen wir.']] },
    }),
    talk('talk_veyra_sea_beacon', { needs: [doneFlag('sea_keel')], until }, {
      a: { tone: 'happy', text: 'Swantje baut schon! Man hört das Hämmern bis zu mir, und ausnahmsweise ist das ein gutes Hämmern.', options: [['Fehlt nur noch das dritte Feuer.', 'last']] },
      last: { tone: 'neutral', text: 'Es steht ganz oben auf dem Feuerberg und muss lange brennen, damit es auch die Langschläfer sehen. Nehmt trockenes Holz mit. Und rechnet mit Besuch, so ein Feuer lockt Ertrunkene an.', options: [['Wir halten es am Brennen.']] },
    }),
    talk('talk_veyra_sea_runa', { needs: [doneFlag('sea_beacon')], until }, {
      a: { tone: 'happy', text: 'Drei Feuer! Ich habe sie von der Mauer aus gezählt, und dann noch einmal, weil es so schön war. Kommen die Boote jetzt?', options: [['Kapitänin Runa hält sie auf.', 'runa']] },
      runa: { tone: 'sad', text: 'Runa. Ich habe sie als Kind gesehen, sie hat meiner Mutter die Hand gegeben. Sie hat versprochen, dass sie niemanden zu den Toten zurückbringt. Und das glaubt sie noch immer.', options: [['Dann zeigen wir ihr, dass es hell ist.', 'go']] },
      go: { tone: 'neutral', text: 'Genau so. Fahrt zu ihr hinaus, der Nebel vor ihrem Schiff ist weg. Und wenn sie nicht mehr kämpft, sagt ihr einen Gruß von dem Mädchen am Steg.', options: [['Das richten wir aus.']] },
    }),
  ],
  brannoc: [
    talk('talk_brannoc_sea_keel', { needs: [doneFlag('sea_bells')], until }, {
      a: { tone: 'think', text: 'Ihr habt mir ein Stück von einem zerlegten Boot gezeigt. Wer das war, kann mit der Axt umgehen. Jeder Schnitt sitzt.', options: [['Das ist Harm, der tote Bootsmann.', 'harm']] },
      harm: { tone: 'neutral', text: 'Dann hat er einen Befehl und macht ihn ordentlich. So einer hört nicht von selbst auf. Swantje braucht drei gute Balken, und die liegen bei ihm. Passt auf eure Beine auf.', options: [['Machen wir.']] },
    }),
  ],
  maera: [
    talk('talk_maera_sea_net', { needs: [doneFlag('sea_net')], until }, {
      a: { tone: 'think', text: 'Heute Nacht hat es bei mir getropft. Da stand Sönke, klatschnass, zwischen zwei jungen Männern. Das waren seine Söhne. Sie sind damals ertrunken, darum hat er jeden eingefangen.', options: [['Konntest du ihm helfen?', 'sons']] },
      sons: { tone: 'happy', text: 'Das musste ich gar nicht. Die beiden haben geschimpft, weil er sie so lange warten ließ, und dann sind sie zu dritt gegangen. Ich habe danach den Boden gewischt und ein bisschen geweint.', options: [['Das ist gut ausgegangen, Maera.']] },
    }),
  ],
  talla: [
    talk('talk_talla_sea_bells', { needs: [doneFlag('sea_bells')], until }, {
      a: { tone: 'laugh', text: 'Es ist still! Wisst ihr, wie lange ich schon denke, dass ich Glocken im Ohr habe? Ich habe sogar aufgehört, mit dem Helm zu schlafen!', options: [['Das war Gesche vom Glockenriff.', 'gesche']] },
      gesche: { tone: 'happy', text: 'Hundert Jahre läuten, ohne Pause, und das mit den Armen! Schade, dass sie tot ist, die hätte ich sofort in die Mannschaft genommen!', options: [['Sag ihr das besser nicht.']] },
    }),
  ],
  ysolde: [
    talk('talk_ysolde_sea_bottles', { needs: [doneFlag('sea_bottles')], until }, {
      a: { tone: 'surprised', text: 'Drei Briefe von den Inseln! Einer bittet um Mehl. Seit neunundsechzig Jahren! Stellt euch vor, ihr backt gerade und wartet immer noch.', options: [['Reesa hat welches hingeschickt.', 'reply']] },
      reply: { tone: 'happy', text: 'Und ich habe geantwortet! Drei Briefe, jeder in einer eigenen Flasche. Talla sollte sie ins Meer werfen. Zwei sind angekommen, eine hat eine Möwe getroffen. Der Möwe geht es gut.', options: [['Beim nächsten Mal nehmen wir das Boot.']] },
    }),
    talk('talk_ysolde_sea_runa', { needs: [doneFlag('sea_beacon')], until }, {
      a: { tone: 'happy', text: 'Ihr fahrt zu Runa? Dann hört zu, ich habe mit drei Leuten von den Inseln gesprochen! Sie kämpft auf ihrem eigenen Deck, und das kann sie kippen lassen.', options: [['Was machen wir, wenn es kippt?', 'tilt']] },
      tilt: { tone: 'neutral', text: 'Dagegen anlaufen, sonst rutscht ihr mit. Später legt sich Nebel aufs Deck, und nur an den Laternen seht ihr noch etwas. Dort kommt auch sie nicht gern hin. Bleibt also im Licht!', options: [['Im Licht bleiben. Verstanden.']] },
    }),
  ],
  swantje: [
    talk('talk_swantje_sea_net', { needs: [doneFlag('sea_net'), 'talk_swantje_falk'], until }, {
      a: { tone: 'happy', text: 'Ich habe das Feuer selbst angezündet! Meine Augenbrauen wachsen bestimmt nach. Und ich war heute draußen, bis hinter die Boje. Zum ersten Mal in meinem Leben!', options: [['Wie war es?', 'out']] },
      out: { tone: 'laugh', text: 'Nass! Und so weit! Aber vom Riff läutet es, und mein Boot wollte dem Klang ständig nachfahren. Solange die Glocken gehen, kommt hier keiner heil an die Küste.', options: [['Wir kümmern uns um die Glocken.', 'hearts']] },
      hearts: { tone: 'think', text: 'Danke. Falls ihr dabei eine Galionsfigur seht, schaut bitte unter das Kinn. Meine Großmutter Elske hat dort immer ein Herz hineingeschnitzt.', options: [['Wir halten die Augen offen.']] },
    }),
    talk('talk_swantje_sea_hearts', { needs: [doneFlag('sea_hearts')], until }, {
      a: { tone: 'surprised', text: '„Für meinen Bruder in der Stadt.“ Dieses Boot hat sie also gebaut, um ihn zu holen. Und dann hat Harm es ihr zerlegt.', options: [['Sie wollte zurückfahren?', 'back']] },
      back: { tone: 'sad', text: 'Jeden Sommer hat sie davon geredet. Wenn wir heimfahren, kommt dieses Herz vorn an mein Boot. Dann ist sie doch noch angekommen.', options: [['Das gefällt uns.']] },
    }),
    talk('talk_swantje_sea_keel', { needs: [doneFlag('sea_keel')], until }, {
      a: { tone: 'happy', text: 'Elf Boote, und das zwölfte trocknet! In euers habe ich einen neuen Kiel gesetzt. Es fährt jetzt so schnell, dass ich beim Probefahren meinen Hut verloren habe.', options: [['Und Harm?', 'harm']] },
      harm: { tone: 'think', text: 'Er sitzt am Strand und sieht zu. Gestern hat er mir einen Hobel gereicht, ohne ein Wort. Ich glaube, er wollte noch nie etwas kaputt machen.', options: [['Das glauben wir auch.']] },
    }),
  ],
  onno: [
    talk('talk_onno_sea_dill', { needs: [doneFlag('sea_dill')], until }, {
      a: { tone: 'happy', text: 'Hering mit Dill! Das ganze Dorf hat gegessen und keiner hat etwas gesagt. Das ist bei uns das höchste Lob. Nur Fiete hat gefragt, wer das Grüne da hineingeworfen hat.', options: [['Was kochst du morgen?', 'next']] },
      next: { tone: 'think', text: 'Hering mit Dill. Man soll es mit dem Neuen nicht übertreiben.', options: [['Weise, Onno.']] },
    }),
    talk('talk_onno_sea_nephews', { needs: [doneFlag('sea_nephews')], until }, {
      a: { tone: 'laugh', text: 'Meine Neffen erzählen jedem, sie hätten euch gerettet! Ich lasse sie. Der mittlere kann jetzt sogar das Käfigtor nachmachen, wie es quietscht.', options: [['Hauptsache, sie sind wieder da.', 'soup']] },
      soup: { tone: 'happy', text: 'So sehe ich das auch. Ich habe euch eine Kanne Suppe ins Boot gestellt. Sie schmeckt nach Hering, aber sie hilft.', options: [['Danke, Onno.']] },
    }),
  ],
};
const IDLE: Record<string, TalkLine[]> = {
  veyra: [
    { tone: 'neutral', text: 'Drei Lichter fahren da draußen jede Nacht im Kreis. Wählt am Portal „Das Nebelmeer“ und lotst sie heim. Am Steg liegt ein Ruderboot für euch.', needs: [dueFlag('sea_pilot')], until },
    { tone: 'neutral', text: 'Swantje hat Sönke am Netzhof gesehen. Solange er dort steht, kommt auf Heringsholm keiner ans Signalfeuer. Am Portal wartet der Hauptauftrag auf euch.', needs: [dueFlag('sea_net')], until },
    { tone: 'neutral', text: 'Heute Nacht hat es vom Riff wieder geläutet. Bringt die drei Glocken zum Schweigen, bevor das nächste Boot dem Klang folgt.', needs: [dueFlag('sea_bells')], until },
    { tone: 'neutral', text: 'Swantje wartet auf ihre drei Balken vom Wrackstrand. Ohne Holz gibt es keine Boote, und ohne Boote kommt keiner heim.', needs: [dueFlag('sea_keel')], until },
    { tone: 'neutral', text: 'Zwei Feuer brennen, das dritte steht oben auf dem Feuerberg. Zündet es an und lasst es nicht ausgehen, bis es alle gesehen haben.', needs: [dueFlag('sea_beacon')], until },
    { tone: 'neutral', text: 'Der Nebel vor Runas Wacht ist weg. Rudert hinaus und zeigt ihr, dass die Küste wieder sicher ist.', needs: [dueFlag('sea_runa')], until },
  ],
  corvin: [
    { tone: 'think', text: 'Nebelbernstein! Drei Kisten, und keiner passt darauf auf. Rein geschäftlich gesehen sind die Kisten einsam.', needs: [doneFlag('sea_net')], until: [until, doneFlag('sea_amber')] },
    { tone: 'happy', text: 'Der Bernstein verkauft sich großartig! Gut, bisher hat nur einer gefragt. Aber der hat sehr interessiert geschaut.', needs: [doneFlag('sea_amber')] },
  ],
  swantje: [
    { tone: 'neutral', text: 'Elskes Herzen sitzen unter dem Kinn der Galionsfiguren. Am Strand der Holzfrauen liegen noch drei Boote von ihr. Es eilt nicht, sie warten ja schon länger.', needs: [openFlag('sea_hearts')], until },
    { tone: 'happy', text: 'Alle drei Feuer brennen, und jede Familie packt schon. Tante Mette nimmt drei Kisten mit. In zweien ist Hering.', needs: [doneFlag('sea_beacon')], until },
  ],
  onno: [
    { tone: 'happy', text: 'Seit Sönke weg ist, fahren wir wieder zum Fischen hinaus. Gestern habe ich etwas gefangen, das kein Hering war! Ich habe es vorsichtshalber wieder hineingeworfen.', needs: [doneFlag('sea_net')], until },
  ],
};
/** Ohne die Etappe gibt es weder die Merker noch die Bewohner; dann bleibt auch hier alles leer. */
export const mistsea: ChapterTalks = SEA_READY ? TALKS : {}, mistseaIdle: Record<string, TalkLine[]> = SEA_READY ? IDLE : {};
/** Ein Satz beim Betreten, je Auftrag einer: Er sagt, was einen erwartet, und keiner kommt zweimal. */
const ARRIVE: Record<string, TalkLine> = {
  sea_pilot: { tone: 'surprised', text: 'Da draußen, seht ihr sie? Drei Lichter! Rudern wir hin, bevor der Nebel sie wieder verschluckt.' },
  sea_net: { tone: 'think', text: 'Ein Dorf auf Pfählen, und alle Türen sind zu. Vor diesem Sönke haben hier wohl alle Angst.' },
  sea_bells: { tone: 'neutral', text: 'Hört ihr das? Bei jedem Schlag zittert das Wasser. Wenn es laut wird, hinter den nächsten Felsen!' },
  sea_keel: { tone: 'sad', text: 'Lauter zerlegte Boote. Swantje sagt kein Wort, sie zieht nur ihr Seil fester. Holen wir ihr das Holz!' },
  sea_beacon: { tone: 'neutral', text: 'Ganz oben steht die letzte Feuerschale. Ich trage Holz, solange mich keiner dabei angreift.' },
  sea_runa: { tone: 'threat', text: 'Da liegt die „Morgenstern“, und ihre Kanonen zeigen auf uns. Rudert im Zickzack!' },
  sea_nephews: { tone: 'laugh', text: 'Aus dieser Höhle schimpft jemand über das Essen. Das sind eindeutig Onnos Neffen!' },
  sea_bottles: { tone: 'happy', text: 'Seht ihr die hellen Streifen im Wasser? Das ist die Strömung. Dort treiben bestimmt noch mehr Flaschen.' },
  sea_dill: { tone: 'happy', text: 'Onno schnuppert schon. Ich rieche nur Schlamm. Folgen wir lieber seiner Nase!' },
  sea_crab: { tone: 'surprised', text: 'Habt ihr diese Spuren gesehen? Jede Kralle ist so lang wie mein Arm. Und die Krabbe läuft seitwärts!' },
  sea_families: { tone: 'think', text: 'Ein Schrank, eine Großmutter und eine Kiste voller Hühner. Und das alles leise an den Wachen vorbei!' },
  sea_lures: { tone: 'think', text: 'So viele Lichter, und hinter fast keinem wohnt jemand. Traut dem Nebel nicht, und den Laternen auch nicht.' },
  sea_amber: { tone: 'laugh', text: 'Corvin zieht das Boot selbst! Er sagt, Arbeit schadet ihm nicht. Er macht aber ein Gesicht dabei.' },
  sea_dark: { tone: 'threat', text: 'Mitten im Riff ist das Wasser ganz schwarz. Schließen wir die Risse, bevor noch mehr herauskommt!' },
  sea_hearts: { tone: 'surprised', text: 'Lauter Holzfrauen, und alle schauen aufs Meer hinaus. Elskes Herz sitzt unter dem Kinn, hat Swantje gesagt.' },
  sea_sailmakers: { tone: 'neutral', text: 'Überall hängen Tücher zum Trocknen. Wo Stoff ist, können die Segelmacher nicht weit sein.' },
  sea_charts: { tone: 'think', text: 'Hier hängen Seekarten bis unter die Decke, und die Hälfte tropft. Suchen wir die drei, die noch etwas taugen.' },
};
export const seaArrival: Record<string, TalkLine> = SEA_READY ? ARRIVE : {};
