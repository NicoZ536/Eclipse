/** Worte von Osric und Wenzel, den Bossen der Unterstadt. Eingehängt in ./bossLines. */
import type { Tone } from '../../contracts/sim';
import type { BossLine, BossMoments } from './bossLines';
const l = (tone: Tone, text: string): BossLine => ({ text, tone });
export const UNDER_LINES: Record<'councilman' | 'town_crier', { first: BossMoments; again: BossMoments }> = {
  councilman: {
    first: {
      intro: [l('threat', 'Ich bin Osric vom Rat der Stadt. Diese Tür bleibt zu! Wenn die Leute herauskommen, bringen sie mich um.')],
      phase2: [l('surprised', 'Hört ihr das? Sie haben die Glocken gehört. Sie drücken gegen die Tür!')],
      phase3: [l('hurt', 'Ja, ich habe abgeschlossen! Sechzig Leute waren noch unten, und ich habe den Schlüssel umgedreht!')],
      death: [l('sad', 'Sie gehen einfach an mir vorbei. Keiner schlägt mich. Hier sind alle Namen, ich habe sie aufgeschrieben.')],
    },
    again: {
      intro: [l('sad', 'Die Kette der Sonne hat mich geweckt, und schon halte ich wieder die Tür zu. Läutet die Glocken, dann muss ich loslassen!'), l('threat', 'Ihr seid es. Ich will die Tür aufmachen, aber die Kette lässt mich nicht!')],
      phase2: [l('surprised', 'Gleich geht die Tür auf! Läutet eine Glocke, dann laufen sie dorthin!')],
      phase3: [l('hurt', 'Ich schließe mich gleich ein! Läutet mehrere Glocken, sonst komme ich nicht heraus!')],
      death: [l('happy', 'Danke. Die Tür ist offen, und ich kann nach oben gehen.'), l('happy', 'Oben ist es hell. Das hätte ich ihnen vor hundert Jahren sagen sollen.')],
    },
  },
  town_crier: {
    first: {
      intro: [l('threat', 'Hört, ihr Leute! Ich bin Wenzel, der Ausrufer! Alle sofort in den Keller, dort ist es sicher!')],
      phase2: [l('angry', 'Warum hört ihr nicht? Ich muss wohl noch lauter rufen!')], phase3: [],
      death: [l('sad', 'Im Keller war es gar nicht sicher, oder? Das habe ich nicht gewusst. Wirklich nicht.')],
    },
    again: {
      intro: [l('sad', 'Die Kette der Sonne weckt mich, und dann muss ich rufen. Stellt euch still hin, dann hören sie nur noch mich!'), l('threat', 'Hört, ihr Leute! Alle in den Keller! Es tut mir leid, ich kann nicht aufhören!')],
      phase2: [l('surprised', 'Jetzt wird es laut! Lauft zwischen den Schallwellen hindurch!')], phase3: [],
      death: [l('happy', 'Endlich Ruhe. Danke euch.')],
    },
  },
};
