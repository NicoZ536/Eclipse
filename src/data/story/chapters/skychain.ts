/** Die Kette hinauf: wer um den nächsten Schritt bittet und was der letzte geändert hat. Nur mit eingeschalteter Etappe 5 (./index). Den Auftakt und alles nach Arnulf erzählt data/npcs/chain. */
import { adoptedFlag, doneFlag, dueFlag } from '../../chapters/flags';
import { BOSS_FLAG as B, talk, type TalkLine } from '../types';
import type { ChapterTalks } from './index';

const done = (step: string) => doneFlag(`chain_${step}`), open = (step: string) => `open_chain_${step}`, due = (step: string) => dueFlag(`chain_${step}`), FATHER = 'boss_chain_father';
/** Wer beide Schmiede vor diesem Kapitel besiegt hat, hört nichts über Schritte, die er nie gegangen ist. */
const old = adoptedFlag('skychain');
export const skychain: ChapterTalks = {
  veyra: [
    talk('talk_veyra_chain_sunrise', { needs: [done('frauke')], until: [FATHER, old] }, {
      a: { tone: 'surprised', text: 'Seit ihr oben wart, höre ich nachts nur noch einen Hammer. Vorher waren es zwei. Hat die Schmiedin aufgehört?', options: [['Frauke hat die Sonne aufgehen sehen.', 'one']] },
      one: { tone: 'sad', text: 'Und sie ist nicht heruntergefallen. Aber ihr Vater Arnulf sagt, sie bleibt nur oben, weil er weiterhämmert. Jetzt zweifelt Frauke wieder.', options: [['Dann überzeugen wir sie beide.']] },
    }),
  ],
  brannoc: [
    talk('talk_brannoc_chain_sign', { needs: [done('tracks')], until: [done('frauke'), FATHER, old] }, {
      a: { tone: 'surprised', text: 'Hammer und Sonne. Das ist unser Zeichen. Es hängt über meiner Tür. Woher habt ihr das?', options: [['Es ist in die neuen Glieder geschlagen.', 'kin']] },
      kin: { tone: 'sad', text: 'Dann sind sie noch da oben. Mein Urgroßvater hat die Kette nicht allein gebaut. Sein Bruder Arnulf war dabei, und dessen Tochter Frauke. Er ist gegangen, die beiden sind geblieben. Bei uns hat keiner darüber gesprochen.', options: [['Warum flicken sie die Kette?', 'lie']] },
      lie: { tone: 'think', text: 'Weil Karhaz gesagt hat, ohne Kette fällt die Sonne auf das Land. Die beiden wollen niemandem schaden. Sie wollen alle retten. Das macht es nicht leichter.', options: [['Wie kommen wir an ihnen vorbei?', 'rings']] },
      rings: { tone: 'neutral', text: 'Zuerst zu Frauke. Die Kette zieht sich dort alle paar Sekunden zusammen. An den Gliedern sind Ringe, haltet euch daran fest. Und seid nicht zu grob zu ihr.', options: [['Wir geben uns Mühe.']] },
    }),
    talk('talk_brannoc_chain_home', { needs: [done('letters')], until: [done('home'), FATHER, old] }, {
      a: { tone: 'think', text: 'Hundert Briefe. Ich habe einen gelesen. Darin steht, wie das Wetter war und dass jemand die Katze gefüttert hat. Und am Ende: „Komm heim.“', options: [['Arnulf muss sie bekommen.', 'self']] },
      self: { tone: 'neutral', text: 'Aber euch glaubt er nicht, ihr seid Fremde mit Waffen. Mir vielleicht. Ich habe schon das Zeichen von der Tür genommen. Wir gehen zusammen.', options: [['Du warst noch nie so weit oben.', 'high'], ['Dann los, Brannoc.']] },
      high: { tone: 'happy', text: 'Ich war noch nie höher als mein Vordach. Lauft einfach vor mir, dann sehe ich nicht hinunter.', options: [['Das machen wir.']] },
    }),
    talk('talk_brannoc_chain_nail', { needs: [done('home')], until: [FATHER, old] }, {
      a: { tone: 'sad', text: 'Ich habe gerufen. Er hat mich gehört, das weiß ich. Der Hammer ist kurz stehen geblieben. Dann ging es weiter.', options: [['Er kann vielleicht nicht aufhören.', 'arm']] },
      arm: { tone: 'think', text: 'Frauke sagt: Nachts hebt die Kette seinen Arm, ob er will oder nicht. Und sie selbst hat noch Angst, dass die Sonne fällt. Haltet ihn auf, dann kommen wir dazu, mit Zeichen, Briefen und Broten.', options: [['Wir halten ihn auf.']] },
    }),
  ],
  talla: [
    talk('talk_talla_chain_foreman', { needs: [done('frauke')], until: [done('foreman'), FATHER, old] }, {
      a: { tone: 'angry', text: 'Da oben schreit jeden Abend einer herum! „Ohne Kette fällt die Sonne! Weiterarbeiten!“ Das ist der alte Vorarbeiter. Tot, aber die Stimme ist tadellos.', options: [['Woher hat er den Satz?', 'note']] },
      note: { tone: 'think', text: 'Von einem Zettel! Frauke sagt, den hat ihm Karhaz selbst gegeben. Jeden Abend liest er ihn vor, und jeden Abend glaubt Arnulf ihn wieder. Also holt den Zettel!', options: [['Und den Vorarbeiter?', 'him']] },
      him: { tone: 'laugh', text: 'Der hat hundert Jahre lang keine Pause erlaubt. Gebt ihm eine lange!', options: [['Mit Vergnügen.']] },
    }),
  ],
  ysolde: [
    talk('talk_ysolde_chain_smiths', { needs: ['talk_brannoc_chain_sign'], until: [done('frauke'), FATHER, old] }, {
      a: { tone: 'happy', text: 'Ich habe alles über Frauke herausgesucht! Sie ist schnell, wirft mit Hämmern und zieht an der Kette, damit ihr ihr vor die Füße rutscht.', options: [['Und wie halten wir sie auf?', 'trick']] },
      trick: { tone: 'think', text: 'Mit ihrer eigenen Kette! Wenn sie daran zieht, haltet ihr euch alle an den Ringen fest. Dann reißt es sie selbst um, und ihr könnt zuschlagen.', options: [['Alle zugleich festhalten. Gut!']] },
    }),
    talk('talk_ysolde_chain_letters', { needs: [done('foreman')], until: [done('letters'), FATHER, old] }, {
      a: { tone: 'surprised', text: 'Habt ihr euch den Zettel genau angesehen? Ganz unten, ganz klein: „Raum vier: Post der Familie, nicht zustellen.“ Er hat ihre Briefe versteckt!', options: [['Welche Briefe?', 'year']] },
      year: { tone: 'sad', text: 'Brannocs Urgroßvater hat seinem Bruder sein Leben lang geschrieben. Er hat nie eine Antwort bekommen und gedacht, Arnulf ist ihm böse. Und Arnulf hat gedacht, sein Bruder hat ihn vergessen.', options: [['Wir holen die Post.', 'sign']] },
      sign: { tone: 'think', text: 'Achtet auf das Zeichen der Familie, Hammer und Sonne! Daran erkennt Arnulf, dass die Briefe echt sind. Und bitte nicht knicken.', options: [['Kein Knick, versprochen.']] },
    }),
    talk('talk_ysolde_chain_workshop', { needs: [done('tracks'), 'chapter_skychain'], until: [doneFlag('chain_workshop'), FATHER, old] }, {
      a: { tone: 'think', text: 'Wusstet ihr, dass Karhaz den Schmieden erzählt hat, die Kette sei für eine Brücke? Brannocs Urgroßvater hat nachgemessen. Seine Rechnung liegt bestimmt noch in der alten Werkstatt in Valtheris.', options: [['Sollen wir sie holen?', 'come']] },
      come: { tone: 'happy', text: 'Wir holen sie! Ich komme mit. Im Hof soll nämlich ein Modell der Kette stehen, mit einer kleinen Sonne daran, und ich möchte unbedingt einmal am Hebel ziehen.', options: [['Nur wenn du vorsichtig bist.']] },
    }),
  ],
  maera: [
    talk('talk_maera_chain', { needs: [done('frauke')], until: old }, {
      a: { tone: 'think', text: 'Heute früh war eine junge Frau mit Ruß im Gesicht bei mir. Sie wollte wissen, ob man das merkt, wenn man gestorben ist.', options: [['Das war Frauke. Was hast du gesagt?', 'told']] },
      told: { tone: 'happy', text: 'Dass die meisten es an der Müdigkeit merken. Sie hat gesagt, müde ist sie erst, seit sie schlafen darf. Das verstehe ich so gut.', options: [['Kommt sie wieder?', 'back']] },
      back: { tone: 'neutral', text: 'Bestimmt, sie bringt nächstes Mal ihren Vater mit. Er weiß es nämlich noch nicht. Ich setze schon mal Tee auf.', options: [['Viel Glück dabei, Maera.']] },
    }),
  ],
  corvin: [
    talk('talk_corvin_chain', { needs: [done('tracks')], until: [FATHER, old] }, {
      a: { tone: 'happy', text: 'Ihr wart oben auf der Kette? Dann habt ihr Eisen gesehen, so viel wie in hundert Wagen! Und keiner verkauft es!', options: [['Es hat die Sonne festgehalten, Corvin.', 'hold']] },
      hold: { tone: 'think', text: 'Hat. Jetzt liegt es herum. Na gut, ich lasse es liegen, meine Tomaten brauchen die Sonne nämlich auch. Aber die Nieten! Über Nieten müssen wir noch reden.', options: [['Eine kluge Entscheidung.']] },
    }),
  ],
  tarik: [
    talk('talk_tarik_chain_lanterns', { needs: [open('lanterns')], until: [FATHER, old] }, {
      a: { tone: 'happy', text: 'Ich habe drei neue Laternen gebaut! Doppeltes Glas, dreifacher Docht. Die gehen auch dann nicht aus, wenn man sie in einen Eimer Wasser stellt. Ich habe es probiert, mit der ersten.', options: [['Wofür sind sie?', 'steps']] },
      steps: { tone: 'think', text: 'Für die Kette. Wer nachts herunterkommt, sieht die Stufen nicht. Ein Lampenmacher kann so etwas nicht mit ansehen. Hängt sie ganz oben hin, ich gehe schon mal vor!', options: [['Warte lieber auf uns, Tarik.']] },
    }),
  ],
};
/** Alltagszeilen, solange das Kapitel läuft */
export const skychainIdle: Record<string, TalkLine[]> = {
  veyra: [
    { needs: [due('tracks')], tone: 'neutral', text: 'Am Fuß der Kette liegen neue Glieder. Seht sie euch an, dann wissen wir, wer nachts da oben hämmert.' },
    { needs: [due('frauke')], tone: 'neutral', text: 'Frauke steht an ihrem Amboss, hinter drei Schlössern. Brannoc sagt, haltet euch an den Ringen fest, wenn es rasselt.' },
    { needs: [due('foreman')], tone: 'neutral', text: 'Der Vorarbeiter liest jeden Abend denselben Zettel vor. Holt ihn euch, dann ist oben endlich Ruhe.' },
    { needs: [due('letters')], tone: 'sad', text: 'So viele Briefe, und keiner hat sie zugestellt. Holt die Briefe aus der alten Poststelle, bitte.' },
    { needs: [due('home')], tone: 'happy', text: 'Brannoc hat sich gekämmt! Zum ersten Mal, seit ich ihn kenne. Bringt ihn gut hinauf.' },
    { needs: [due('nail')], tone: 'neutral', text: 'Arnulf steht oben am großen Nagel und hämmert. Haltet ihn auf, dann kommen Frauke und Brannoc dazu.' },
    { needs: [doneFlag('chain_lanterns')], until: [FATHER, old], tone: 'happy', text: 'Tariks Laternen sieht man sogar von meinem Stuhl aus. Drei kleine Lichter mitten im Himmel.' },
  ],
  brannoc: [
    { needs: ['talk_brannoc_chain_sign'], until: [done('home'), FATHER, old], tone: 'neutral', text: 'Auf der Kette zieht es euch alle paar Sekunden weg. Stellt euch an einen Haltering. Die Gegner vergessen das.' },
    { needs: [done('home')], until: [FATHER, old], tone: 'think', text: 'Mein Urgroßvater hat gut geschweißt. Ich habe mir eine Naht abgeschaut. Verratet es keinem.' },
  ],
  talla: [{ needs: [done('foreman')], until: [FATHER, old], tone: 'happy', text: 'Hört ihr das? Nichts! Kein Geschrei! Ich habe geschlafen wie ein Stein, und zwar im Bett!' }],
  ysolde: [
    { needs: [B.keeper], tone: 'think', text: 'Frauke hat oben an der Kette ein Arbeitsbuch geführt. Sieben Seiten müssen es sein. Bringt mir jede, die ihr findet!' },
    { needs: [done('letters')], until: [FATHER, old], tone: 'happy', text: 'Ich lese die Briefe nicht. Ich sortiere sie nur nach Jahren. Und dabei sehe ich eben manchmal hin.' },
  ],
  maera: [{ needs: [doneFlag('chain_crew')], until: [FATHER, old], tone: 'neutral', text: 'Die drei Gesellen haben erst Tee getrunken und dann vierzehn Stunden geschnarcht. Danach waren sie weg. Es war ein friedliches Schnarchen.' }],
  corvin: [{ needs: [doneFlag('chain_rivets')], until: [FATHER, old], tone: 'happy', text: 'Goldfarbene Nieten! Nur heute, nur bei mir! Ich sage immer dazu, dass es Messing ist. Leise.' }],
};
