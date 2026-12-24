/** Worte von Nesrin und Kasimir, den Bossen der Wüste. Eingehängt in ./bossLines. */
import type { Tone } from '../../contracts/sim';
import type { BossLine, BossMoments } from './bossLines';
const l = (tone: Tone, text: string): BossLine => ({ text, tone });
export const LIGHT_LINES: Record<'light_keeper' | 'chain_marshal', { first: BossMoments; again: BossMoments; group?: { first?: Partial<BossMoments>; again?: Partial<BossMoments> } }> = {
  light_keeper: {
    first: {
      intro: [l('sad', 'Ich bin Nesrin, die Lichtwärterin. In meinem Turm brennt das letzte Sonnenlicht. Karhaz hat mich schon einmal bestohlen. Noch einmal passiert das nicht!')],
      phase2: [l('surprised', 'Ihr gebt ja gar nicht auf! Dann drehe ich jetzt den Turm selbst. Stellt euch hinter die Steine!')],
      phase3: [l('sad', 'Diebe wären längst weggelaufen. Wer seid ihr? Ich öffne jetzt die Linse, bleibt in den Schatten!')],
      death: [l('happy', 'Ihr habt gewonnen und das Licht nicht angerührt. Dann seid ihr keine Diebe. Setzt euch zu mir, ich erzähle euch alles.')],
    },
    again: {
      intro: [l('neutral', 'Ich weiß, dass ihr keine Diebe seid. Aber nachts zwingt mich die Kette, den Turm zu verteidigen. Passt auf euch auf!'), l('happy', 'Ihr besucht mich ja schon wieder! Leider zwingt mich die Kette gleich zum Kämpfen. Denkt an die Steine!')],
      phase2: [l('neutral', 'Gleich kommt der große Strahl! Dreht zwei Spiegel auf mich, dann sehe ich nichts mehr!')],
      phase3: [l('surprised', 'Jetzt wird alles hell! Geht mit den Schatten mit!')],
      death: [l('happy', 'Danke, jetzt lässt mich die Kette in Ruhe. Bleibt ihr noch auf einen Tee?'), l('laugh', 'Gut gekämpft! Für heute reicht es meinen alten Knien.')],
    },
    group: { first: { phase2: [l('surprised', 'So viele, und keiner von euch gibt auf! Dann drehe ich jetzt den Turm selbst. Stellt euch hinter die Steine!')] } },
  },
  chain_marshal: {
    first: {
      intro: [l('threat', 'Ich bin Kasimir, der Kettenführer. Elf Hauptleute habt ihr besiegt, mich nicht! Mit dem Licht aus dem Turm schmiede ich Karhaz’ Kette neu!')],
      phase2: [l('angry', 'Mein Glas ist zerbrochen! Aber die Kette habe ich noch, und die reicht für euch!')], phase3: [],
      death: [l('sad', 'Da habt ihr das zwölfte Glied. Karhaz ist tot, und ich weiß gar nicht mehr, für wen ich die Kette bauen wollte.')],
    },
    again: {
      intro: [l('threat', 'Ihr schon wieder! Die Kette hat mich zurückgeholt, und diesmal schmiede ich schneller!'), l('angry', 'Finger weg von meinem Licht! Ich habe es gerade erst wieder eingefangen!')],
      phase2: [l('surprised', 'Nicht noch mehr Licht! Jetzt ist mir schon wieder das Glas geplatzt!')], phase3: [],
      death: [l('sad', 'Morgen fange ich wieder von vorn an. Wie jede Nacht.'), l('hurt', 'Schon gut, ich höre auf. Bis die Kette mich wieder weckt.')],
    },
    group: { first: { intro: [l('threat', 'Ich bin Kasimir, der Kettenführer. Elf Hauptleute habt ihr besiegt, aber da wart ihr immer in der Überzahl! Ich schmiede die Kette trotzdem neu!')] } },
  },
};
